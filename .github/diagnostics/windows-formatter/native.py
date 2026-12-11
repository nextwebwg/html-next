"""Independent ICU C API probes against the module identified by the renderer."""
import ctypes as C
import datetime as dt
import functools
import hashlib
import json
import pathlib
import re
import sys
from contextlib import ExitStack, contextmanager

P, I, D, B, S, U = C.c_void_p, C.c_int32, C.c_double, C.c_int8, C.c_char_p, C.c_uint16
out = C.POINTER(I)
CAPACITY = 4096


def wide(text):
    return (U * (len(text.encode("utf-16-le")) // 2 + 1)).from_buffer_copy(text.encode("utf-16-le") + b"\0\0")


def utf16(pointer, length):
    return C.string_at(pointer, length * 2).decode("utf-16-le")


def module_path(dll):
    get_path = C.WinDLL("kernel32", use_last_error=True).GetModuleFileNameW
    get_path.argtypes = (P, C.c_wchar_p, C.c_uint32)
    get_path.restype = C.c_uint32
    buffer = C.create_unicode_buffer(32768)
    if not 0 < get_path(dll._handle, buffer, len(buffer)) < len(buffer):
        raise C.WinError(C.get_last_error())
    return pathlib.Path(buffer.value)


def sha256(path):
    with path.open("rb") as data:
        return hashlib.file_digest(data, "sha256").hexdigest()


def check(name, status):
    if status.value > 0:
        raise ValueError(f"{name}: UErrorCode {status.value}")


class Icu:
    def __init__(self, path, suffix):
        self.dll = C.CDLL(path)
        self.suffix = suffix

    @functools.lru_cache
    def fn(self, name, result, *args):
        func = getattr(self.dll, name + self.suffix)
        func.restype = result
        func.argtypes = args
        return func

    def has(self, name):
        return hasattr(self.dll, name + self.suffix)

    def call(self, name, result, types, *args):
        status = I()
        value = self.fn(name, result, *types, out)(*args, C.byref(status))
        check(name, status)
        return value, status.value

    @contextmanager
    def handle(self, name, close, types=(), *args):
        pointer, status = self.call(name, P, types, *args)
        if not pointer:
            raise ValueError(f"{name} returned null")
        try:
            yield pointer, status
        finally:
            self.fn(close, None, P)(pointer)

    def text(self, name, types, *args, allow_empty_illegal=False):
        result = (U * CAPACITY)()
        status = I()
        length = self.fn(name, I, *types, P, I, out)(*args, result, CAPACITY, C.byref(status))
        if allow_empty_illegal and not length and status.value == 1:
            return "", status.value
        check(name, status)
        if not 0 <= length < CAPACITY:
            raise ValueError(f"{name} returned length {length}")
        return utf16(result, length), status.value

    def formatted_value(self, name, result):
        value, status = self.call(name, P, (P,), result)
        length = I()
        pointer, _ = self.call("ufmtval_getString", P, (P, out), value, C.byref(length))
        fields = []
        with self.handle("ucfpos_open", "ucfpos_close") as (position, _):
            while self.call("ufmtval_nextPosition", B, (P, P), value, position)[0]:
                category, _ = self.call("ucfpos_getCategory", I, (P,), position)
                field, _ = self.call("ucfpos_getField", I, (P,), position)
                start, end = I(), I()
                self.call("ucfpos_getIndexes", None, (P, out, out), position, C.byref(start), C.byref(end))
                fields.append([category, field, start.value, end.value])
        return dict(text=utf16(pointer, length.value), status=status, fields=fields)

    def versions(self):
        result = {}
        for name in ("u_getVersion", "u_getUnicodeVersion", "u_getDataVersion", "ulocdata_getCLDRVersion", "ucal_getTZDataVersion"):
            try:
                if not self.has(name):
                    result[name] = {"export": False}
                elif name == "ucal_getTZDataVersion":
                    value, status = self.call(name, S, ())
                    result[name] = {"value": value.decode("ascii"), "status": status}
                else:
                    buf = (C.c_uint8 * 4)()
                    status = 0
                    if name in ("u_getVersion", "u_getUnicodeVersion"):
                        self.fn(name, None, P)(buf)
                    else:
                        _, status = self.call(name, None, (P,), buf)
                    result[name] = {"value": ".".join(str(n) for n in buf), "status": status}
            except (ValueError, AttributeError) as error:
                result[name] = {"error": str(error)}
        return result

    def locale(self, tag):
        buffer = C.create_string_buffer(256)
        parsed = I()
        _, status = self.call("uloc_forLanguageTag", I, (S, P, I, out), tag.encode(), buffer, len(buffer), C.byref(parsed))
        if parsed.value != len(tag):
            raise ValueError(f"Partially parsed locale {tag}")
        return buffer.value, status

    def keyword(self, locale, key, value):
        buffer = C.create_string_buffer(locale, 256)
        _, status = self.call("uloc_setKeywordValue", I, (S, S, P, I), key, value, buffer, len(buffer))
        return buffer.value, status


def epoch(value):
    if isinstance(value, int):
        return value
    if ":" not in value:
        value += "T00:00:00"
    if "T" not in value:
        value = "1970-01-01T" + value
    year, rest = value.split("-", 1)
    # Shift by complete 400-year cycles so Python can represent year 10000.
    cycles = (int(year) - 1) // 400
    base = dt.datetime.fromisoformat(f"{int(year) - cycles * 400:04d}-{rest.rstrip('Z')}").replace(tzinfo=dt.timezone.utc)
    return base.timestamp() * 1000 + cycles * 146097 * 86400000


def date_case(icu, case):
    options = case["options"]
    locale, locale_status = icu.locale(case["locale"])
    if "hourCycle" in options:
        locale, locale_status = icu.keyword(locale, b"hours", options["hourCycle"].encode())
    style = {"full": 0, "long": 1, "medium": 2, "short": 3}
    kind = case["formatter"] or {"date": "date", "time": "time"}.get(case["inputType"], "dateTime")
    date_style = style[options.get("dateStyle", "medium")] if kind != "time" and ("timeStyle" not in options or "dateStyle" in options) else -1
    time_style = style[options.get("timeStyle", "medium")] if kind != "date" else -1
    millis = epoch(case["value"])
    zone = wide("UTC")
    result = dict(locale=locale.decode(), localeStatus=locale_status, epoch=millis)
    with icu.handle("udat_open", "udat_close", (I, I, S, P, I, P, I), time_style, date_style, locale, zone, 3, None, 0) as (formatter, open_status):
        buffer = (U * CAPACITY)()
        length, _ = icu.call("udat_toPattern", I, (P, B, P, I), formatter, 0, buffer, CAPACITY)
        pattern = utf16(buffer, length)
        skeleton, _ = icu.text("udatpg_getSkeleton", (P, P, I), None, buffer, length)
        result.update(stylePattern=pattern, styleSkeleton=skeleton, openStatus=open_status)
        with icu.handle("udatpg_open", "udatpg_close", (S,), locale) as (generator, _):
            def best(value):
                return icu.text("udatpg_getBestPatternWithOptions", (P, P, I, I), generator, wide(value), len(value), 1 << 11)
            if "hour12" in options:
                skeleton = re.sub("[hHKkj]", "h" if options["hour12"] else "H", skeleton)
                pattern, match_status = best(skeleton)
                result.update(rebuiltPattern=pattern, rebuiltStatus=match_status)
                icu.fn("udat_applyPattern", None, P, B, P, I)(formatter, 0, wide(pattern), len(pattern))
            elif "hourCycle" in options:
                symbol = dict(h11="K", h12="h", h23="H", h24="k")[options["hourCycle"]]
                explicit = re.sub("[hHKkj]", symbol, skeleton)
                result["explicitCandidate"] = {"skeleton": explicit, "patternAndStatus": best(explicit)}
                if icu.has("udatpg_getDefaultHourCycle"):
                    result["nativeCycle"] = icu.call("udatpg_getDefaultHourCycle", I, (P,), generator)
        calendar = icu.fn("udat_getCalendar", P, P)(formatter)
        with icu.handle("ucal_clone", "ucal_close", (P,), calendar) as (clone, _):
            cal_type, _ = icu.call("ucal_getType", S, (P,), clone)
            if cal_type == b"gregorian":
                icu.call("ucal_setGregorianChange", None, (P, D), clone, -8.64e15)
                icu.fn("udat_setCalendar", None, P, P)(formatter, clone)
            with icu.handle("ufieldpositer_open", "ufieldpositer_close") as (positions, _):
                length, read_status = icu.call("udat_formatForFields", I, (P, D, P, I, P), formatter, millis, buffer, CAPACITY, positions)
                fields = []
                next_field = icu.fn("ufieldpositer_next", I, P, out, out)
                start, end = I(), I()
                while (field := next_field(positions, C.byref(start), C.byref(end))) >= 0:
                    fields.append([field, start.value, end.value])
                result.update(text=utf16(buffer, length), fields=fields, formatStatus=read_status)
            if "end" in case:
                result["range"] = date_range(icu, locale, skeleton, zone, clone, millis, epoch(case["end"]))
            if "explicitCandidate" in result:
                candidate = result["explicitCandidate"]
                pattern = candidate["patternAndStatus"][0]
                icu.fn("udat_applyPattern", None, P, B, P, I)(formatter, 0, wide(pattern), len(pattern))
                for label, instant in (("noon", millis), ("midnight", millis - 12 * 3600000)):
                    length, _ = icu.call("udat_formatForFields", I, (P, D, P, I, P), formatter, instant, buffer, CAPACITY, None)
                    candidate[label] = utf16(buffer, length)
    return result


def date_range(icu, locale, skeleton, zone, calendar, first, last):
    results = {}
    with icu.handle("udtitvfmt_open", "udtitvfmt_close", (S, P, I, P, I),
                    locale, wide(skeleton), len(skeleton), zone, 3) as (formatter, _):
        for name in ("udtitvfmt_formatCalendarToResult", "udtitvfmt_formatToResult", "udtitvfmt_format"):
            if not icu.has(name):
                results[name] = {"export": False}
                continue
            try:
                if name == "udtitvfmt_format":
                    buffer = (U * CAPACITY)()
                    length, status = icu.call(name, I, (P, D, D, P, I, P), formatter, first, last, buffer, CAPACITY, None)
                    results[name] = dict(text=utf16(buffer, length), status=status)
                    continue
                with icu.handle("udtitvfmt_openResult", "udtitvfmt_closeResult") as (result, _):
                    if name == "udtitvfmt_formatCalendarToResult":
                        with ExitStack() as stack:
                            ends = []
                            for millis in (first, last):
                                clone, _ = stack.enter_context(icu.handle("ucal_clone", "ucal_close", (P,), calendar))
                                icu.call("ucal_setMillis", None, (P, D), clone, millis)
                                ends.append(clone)
                            _, status = icu.call(name, None, (P, P, P, P), formatter, *ends, result)
                    else:
                        _, status = icu.call(name, None, (P, D, D, P), formatter, first, last, result)
                    results[name] = dict(icu.formatted_value("udtitvfmt_resultAsValue", result), formatStatus=status)
            except (ValueError, AttributeError) as error:
                results[name] = {"error": str(error)}
    return results


def name_plural_case(icu, case):
    options = case["options"]
    locale, _ = icu.locale(case["locale"])
    kind = options.get("type", "cardinal")
    value = case["value"]
    if case["formatter"] == "plural":
        with ExitStack() as stack:
            rules, _ = stack.enter_context(icu.handle("uplrules_openForType", "uplrules_close", (S, I), locale, int(kind == "ordinal")))
            _, formatted = number(icu, stack, locale, "integer-width/*0 .###", value)
            category, status = icu.text("uplrules_selectFormatted", (P, P), rules, formatted)
            written = icu.formatted_value("unumf_resultAsValue", formatted)["text"]
            return dict(category=category, status=status, number=written, text=options["forms"][category].replace("#", written))
    if kind not in ("calendar", "language", "region"):
        return {"managedOnly": "Invalid options are rejected before native lookup"}
    contexts = (I * 3)(int(options.get("languageDisplay", "dialect") == "dialect"),
                       0x200 if options.get("style", "long") == "long" else 0x201,
                       0x301 if options.get("fallback") == "none" else 0x300)
    with icu.handle("uldn_openForContext", "uldn_close", (S, P, I), locale, contexts, len(contexts)) as (names, open_status):
        effective_locale = icu.fn("uldn_getLocale", S, P)(names) if icu.has("uldn_getLocale") else None
        if kind == "calendar":
            code = "gregorian" if value == "gregory" else value
            text, status = icu.text("uldn_keyValueDisplayName", (P, S, S), names, b"calendar", code.encode(), allow_empty_illegal=True)
        else:
            code = value
            export = "uldn_regionDisplayName"
            if kind == "language":
                export = "uldn_localeDisplayName"
                source, _ = icu.locale(value)
                tag = C.create_string_buffer(256)
                icu.call("uloc_toLanguageTag", I, (S, P, I, B), source, tag, len(tag), 1)
                normalized, _ = icu.locale(tag.value.decode())
                code = normalized.decode()
            text, status = icu.text(export, (P, S), names, code.encode(), allow_empty_illegal=True)
    return dict(code=code, contexts=list(contexts), effectiveLocale=effective_locale.decode() if effective_locale else None,
                openStatus=open_status, status=status, text=text)


def number(icu, stack, locale, skeleton, value, decimal=False):
    formatter, _ = stack.enter_context(icu.handle("unumf_openForSkeletonAndLocale", "unumf_close", (P, I, S),
                                                  wide(skeleton), len(skeleton), locale))
    result, _ = stack.enter_context(icu.handle("unumf_openResult", "unumf_closeResult"))
    if decimal:
        digits = str(value).encode()
        _, status = icu.call("unumf_formatDecimal", None, (P, S, I, P), formatter, digits, len(digits), result)
    else:
        _, status = icu.call("unumf_formatDouble", None, (P, D, P), formatter, value, result)
    return status, result


def duration_case(icu, case):
    style = case["options"]["style"]
    locale, _ = icu.locale(case["locale"])
    if style == "digital":
        return {"managedOnly": "Digital control uses its separate clock composition path"}
    width = {"long": "full-name", "short": "short", "narrow": "narrow"}[style]
    units = {}
    for i, (plural, value) in enumerate(case["value"].items()):
        name = plural[:-1]
        sign = "auto" if i == 0 else "never"
        skeleton = f"sign-{sign} group-auto measure-unit/duration-{name} unit-width-{width} integer-width/*0 .###"
        with ExitStack() as stack:
            status, result = number(icu, stack, locale, skeleton, value, decimal=True)
            units[name] = dict(icu.formatted_value("unumf_resultAsValue", result), skeleton=skeleton, formatStatus=status)
    texts = [wide(unit["text"]) for unit in units.values()]
    lengths = (I * len(texts))(*(len(value) - 1 for value in texts))
    pointers = (P * len(texts))(*(C.addressof(value) for value in texts))
    count = len(texts)
    with ExitStack() as stack:
        formatter, open_status = stack.enter_context(icu.handle("ulistfmt_openForType", "ulistfmt_close", (S, I, I),
                                                             locale, 2, {"long": 0, "short": 1, "narrow": 2}[style]))
        result, _ = stack.enter_context(icu.handle("ulistfmt_openResult", "ulistfmt_closeResult"))
        _, status = icu.call("ulistfmt_formatStringsToResult", None, (P, P, P, I, P), formatter, pointers, lengths, count, result)
        return dict(icu.formatted_value("ulistfmt_resultAsValue", result), units=units, listOpenStatus=open_status, listFormatStatus=status)


def main():
    manifest, managed_file, output_file = map(pathlib.Path, sys.argv[1:4])
    managed = json.loads(managed_file.read_text(encoding="utf-8"))
    path, suffix = managed["activePath"], managed["suffix"]
    if not path:
        raise SystemExit("Managed formatter did not identify an ICU module")
    icu = Icu(path, suffix)
    file = module_path(icu.dll) if sys.platform == "win32" else pathlib.Path(path)
    digest = sha256(file) if file.is_file() else None
    if sys.platform == "win32" and (not digest or digest != managed["activeFile"]["sha256"].lower()):
        raise SystemExit("Native and managed ICU module identities differ")
    versions = icu.versions()
    alternatives = {}
    for system in managed.get("windowsSystemDlls") or ():
        system_file = pathlib.Path(system["path"])
        if not system["exists"] or system_file.name.lower() not in ("icu.dll", "icuin.dll"):
            continue
        try:
            candidate = C.CDLL(str(system_file))
            major = versions.get("u_getVersion", {}).get("value", "").split(".")[0]
            names = ["udtitvfmt_formatCalendarToResult", "udtitvfmt_formatToResult", "udtitvfmt_format"]
            if major:
                names += [name + "_" + major for name in names]
            alternatives[system_file.name] = dict(loadedPath=str(module_path(candidate)),
                                                   exports={name: hasattr(candidate, name) for name in names})
        except OSError as error:
            alternatives[system_file.name] = {"error": str(error)}
    functions = {"date": date_case, "name-plural": name_plural_case, "duration": duration_case}
    records = []
    for entry in json.loads(manifest.read_text(encoding="utf-8")):
        kind, case = entry["group"], entry["fixture"]
        try:
            result = functions[kind](icu, case)
        except (ValueError, AttributeError) as error:
            result = {"error": str(error)}
        records.append(dict(group=kind, name=case["name"], result=result))
    output_file.write_text(json.dumps(dict(path=str(file), sha256=digest, suffix=suffix, versions=versions,
                                          intervalExports=alternatives, cases=records)), encoding="utf-8")
    print(f"Direct native probe recorded {len(records)} cases against {path}")


if __name__ == "__main__":
    main()
