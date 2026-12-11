"""Read-only interval capability check using the earlier public native probe helper."""
import argparse
import ctypes
import hashlib
import importlib.util
import json
import os
import pathlib
import sys
import zipfile


ARCHIVE_HASH = "ad67e8b8b3d519eaf15d4969a32814cf6e34b81d730f4074b424c69a4ea34cf1"
DLLS = {
    "icudt72.dll": "81639a4c9f64823b96efa065563d543d39c15219c74963474ee1b38683b14943",
    "icuuc72.dll": "f5321b0e75d75eb6de4470239072b4e954857956f394198e016d2a9fd010c041",
    "icuin72.dll": "f0724ecc0fc1338b10373ac1352fc03177d955f9f9871a12bc734f1e8807ea95",
}
CALENDAR_RANGE = "udtitvfmt_formatCalendarToResult"
UDATE_RANGE = "udtitvfmt_formatToResult"
CASE_SPAN = 0x1005
DATE_FIELDS = {
    0: "era", 1: "year", 2: "month", 3: "day", 4: "hour", 5: "hour", 6: "minute", 7: "second",
    8: "fractionalSecond", 9: "weekday", 14: "dayPeriod", 15: "hour", 16: "hour", 17: "timeZoneName",
    18: "year", 19: "weekday", 20: "year", 23: "timeZoneName", 24: "timeZoneName", 25: "weekday",
    26: "month", 29: "timeZoneName", 30: "yearName", 31: "timeZoneName", 32: "timeZoneName",
    33: "timeZoneName", 34: "relatedYear", 35: "dayPeriod", 36: "dayPeriod",
}


def load_helper(path):
    spec = importlib.util.spec_from_file_location("native", path)
    native = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(native)
    return native


class Exports:
    """Resolve exports only among the libraries of one ICU distribution."""

    def __init__(self, libraries):
        self.libraries = libraries

    def __getattr__(self, name):
        for library in reversed(self.libraries):
            symbol = getattr(library, name, None)
            if symbol is not None:
                return symbol
        raise AttributeError(name)


def path_and_hash(native, lib, expected_file=None):
    actual = native.module_path(lib)
    if expected_file is not None and not actual.samefile(expected_file):
        raise RuntimeError(f"Expected {expected_file} but loaded {actual}")
    return {"path": str(actual), "bytes": actual.stat().st_size, "sha256": native.sha256(actual)}


def prepare_candidate(native, archive, dest):
    if native.sha256(archive) != ARCHIVE_HASH:
        raise RuntimeError("Candidate archive hash differs from the inspected package")
    with zipfile.ZipFile(archive) as package:
        for name, digest in DLLS.items():
            target = dest / name
            target.write_bytes(package.read("runtimes/win-x64/native/" + name))
            if native.sha256(target) != digest:
                raise RuntimeError(f"Candidate DLL hash differs for {name}")
    loaded = [ctypes.CDLL(str(dest / name)) for name in DLLS]
    files = [path_and_hash(native, dll, dest / name) for name, dll in zip(DLLS, loaded)]
    # The helper's binding and status code checks work for a single handle or this
    # group of verified libraries. Every calendar and formatter here comes from it.
    candidate = native.Icu.__new__(native.Icu)
    candidate.dll = Exports(loaded)
    candidate.suffix = "_72"
    return candidate, files


def with_spans(record):
    for result in record.values():
        if "fields" not in result:
            continue
        text = result["text"].encode("utf-16-le")
        result["spans"] = [
            {
                "source": ("startRange", "endRange")[source],
                "start": start,
                "end": end,
                "text": text[2 * start:2 * end].decode("utf-16-le"),
            }
            for category, source, start, end in result["fields"]
            if category == CASE_SPAN
        ]
        fields = [(field, start, end) for category, field, start, end in result["fields"] if category == 1]
        spans = result["spans"]
        limits = {0, len(text) // 2}
        for _, start, end in fields:
            limits.update((start, end))
        for span in spans:
            limits.update((span["start"], span["end"]))
        ordered = sorted(limits)
        parts = []
        for start, end in zip(ordered, ordered[1:]):
            field = next((f for f, a, b in fields if a <= start and end <= b), None)
            source = next((span["source"] for span in spans if span["start"] <= start and end <= span["end"]), "shared")
            parts.append({"type": DATE_FIELDS.get(field, "literal"), "source": source,
                          "value": text[2 * start:2 * end].decode("utf-16-le")})
        result["parts"] = parts
    return record


def sentinel(native, icu, name, locale, zone, skeleton, start, end):
    P, I, S = native.P, native.I, native.S
    zone_argument = native.wide(zone)
    with icu.handle("ucal_open", "ucal_close", (P, I, S, I),
                    zone_argument, len(zone), locale, 0) as (calendar, _):
        kind, _ = icu.call("ucal_getType", S, (P,), calendar)
        if kind == b"gregorian":
            icu.call("ucal_setGregorianChange", None, (P, native.D), calendar, -8.64e15)
        first = native.epoch(start)
        last = native.epoch(end)
        outputs = native.date_range(icu, locale, skeleton, zone_argument, calendar, first, last)
        return {"name": name, "calendar": kind.decode(), "locale": locale.decode(),
                "zone": zone, "skeleton": skeleton, "first": first, "last": last,
                "range": with_spans(outputs)}


def inspect_backend(native, icu, files, manifest):
    exports = {key: icu.has(key) for key in (CALENDAR_RANGE, UDATE_RANGE, "udtitvfmt_format",
                                           "ucal_setGregorianChange", "ufmtval_nextPosition")}
    cases = []
    for case in manifest:
        observed = native.date_case(icu, case)
        cases.append({"name": case["name"], "fixtureExpected": case["expected"],
                      "range": with_spans(observed["range"])})
    controls = (
        ("historic weekdays", b"en_US", "UTC", "yMMMEd", "0001-01-01", "0001-01-03"),
        ("reversed across spring-forward", b"en_GB", "America/New_York", "yMMMdHmz", 1710055800000, 1710052200000),
        ("collapsed at minute resolution", b"fr_FR", "Europe/Paris", "yMMMdHm", 1709210096789, 1709210096790),
        ("Japanese calendar change", b"ja_JP@calendar=japanese", "Asia/Tokyo", "GyMMMd", "2019-04-30T05:00:00Z", "2019-05-01T05:00:00Z"),
    )
    return {"files": files, "exports": exports, "icu": icu.versions(),
            "cases": cases, "controls": [sentinel(native, icu, *item) for item in controls]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("native_helper", type=pathlib.Path)
    parser.add_argument("range_fixtures", type=pathlib.Path)
    parser.add_argument("--package", type=pathlib.Path)
    parser.add_argument("--scratch", type=pathlib.Path)
    parser.add_argument("--apple-control", action="store_true")
    args = parser.parse_args()
    native = load_helper(args.native_helper)
    manifest = json.loads(args.range_fixtures.read_text(encoding="utf-8"))
    assert len(manifest) == 12 and all(fixture["operation"] == "formatRange" for fixture in manifest)
    if args.apple_control:
        path = "/usr/lib/libicucore.A.dylib"
        result = {"apple": inspect_backend(native, native.Icu(path, ""), [{"path": path}], manifest)}
    else:
        if sys.platform != "win32" or ctypes.sizeof(ctypes.c_void_p) != 8 or args.package is None or args.scratch is None:
            parser.error("Use the Windows x64 cohort with the exact --package artifact and --scratch directory")
        if os.environ.get("PROCESSOR_ARCHITECTURE") != "AMD64":
            parser.error("Use an AMD64 Python process")
        system = native.Icu("icu.dll", "")
        result = {"system": inspect_backend(native, system, [path_and_hash(native, system.dll)], manifest)}
        # The caller removes the extracted files after this process releases the DLLs.
        dest = args.scratch.resolve() / "candidate-native"
        dest.mkdir()
        with os.add_dll_directory(str(dest)):
            candidate, files = prepare_candidate(native, args.package, dest)
            result["candidate"] = inspect_backend(native, candidate, files, manifest)
        result["candidate"]["archive"] = {"bytes": args.package.stat().st_size, "sha256": ARCHIVE_HASH}
    print(json.dumps(result, indent=2, ensure_ascii=True))


if __name__ == "__main__":
    main()
