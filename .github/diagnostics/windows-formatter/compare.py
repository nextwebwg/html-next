"""Report full managed values, exact hosted excerpts, and direct ICU comparisons."""
import collections
import html
import json
import pathlib
import re
import sys

DATE_FIELDS = {0: "era", 1: "year", 2: "month", 3: "day", 4: "hour", 5: "hour",
               6: "minute", 7: "second", 8: "fractionalSecond", 9: "weekday",
               14: "dayPeriod", 15: "hour", 16: "hour", 17: "timeZoneName",
               18: "year", 19: "weekday", 20: "year", 23: "timeZoneName",
               24: "timeZoneName", 25: "weekday", 26: "month", 29: "timeZoneName",
               30: "yearName", 31: "timeZoneName", 32: "timeZoneName", 33: "timeZoneName",
               34: "relatedYear", 35: "dayPeriod", 36: "dayPeriod"}
NUMBER_FIELDS = {0: "integer", 1: "fraction", 2: "decimal", 6: "group",
                 7: "currency", 8: "percentSign", 11: "unit", 12: "compact"}


def structured(text, fields, names):
    # ICU indexes UTF-16 instead of Unicode scalars.
    encoded = text.encode("utf-16-le")
    result = []
    cursor = 0
    for field, start, end in sorted(fields, key=lambda item: (item[1], item[2])):
        if start < cursor:
            raise ValueError(f"Unexpected overlapping fields in {text!r}")
        if start > cursor:
            result.append(("literal", encoded[2 * cursor:2 * start].decode("utf-16-le")))
        result.append((names.get(field, "literal"), encoded[2 * start:2 * end].decode("utf-16-le")))
        cursor = end
    if cursor * 2 < len(encoded):
        result.append(("literal", encoded[2 * cursor:].decode("utf-16-le")))
    return result


def strip_zone(parts):
    return [part for i, part in enumerate(parts)
            if part[0] != "timeZoneName" and not (
                part[0] == "literal" and re.fullmatch(r"[\s(),]*", part[1])
                and ((i > 0 and parts[i - 1][0] == "timeZoneName")
                     or (i + 1 < len(parts) and parts[i + 1][0] == "timeZoneName")))]


def output(value):
    return f"<output>{html.escape(value, quote=False)}</output>"


def part_output(parts):
    return "<output>" + "".join(f"<span>{html.escape(':'.join(part), quote=False)}</span>" for part in parts) + "</output>"


def date_output(case, raw):
    value = case["value"]
    civil = isinstance(value, str) and not value.endswith("Z")
    text = raw["text"]
    fields = raw["fields"]
    if case["operation"] == "formatRange":
        interval = raw["range"]["udtitvfmt_formatCalendarToResult"]
        if interval.get("export") is False or "error" in interval:
            return None
        if any(category == 0x1005 for category, *_ in interval["fields"]):
            if not civil:
                return output(interval["text"])
            parts = structured(interval["text"], [field for group, *field in interval["fields"] if group == 1], DATE_FIELDS)
            return output("".join(value for _, value in strip_zone(parts)))
    parts = structured(text, fields, DATE_FIELDS)
    if case["operation"] == "formatParts":
        return part_output(strip_zone(parts) if civil else parts)
    if civil and any(kind == "timeZoneName" for kind, _ in parts):
        return output("".join(value for _, value in strip_zone(parts)))
    return output(text.replace("\u202f", " ").replace("\u2009", " "))


def duration_output(case, raw):
    if case["operation"] == "format":
        return output(raw["text"])
    # List spans report the original input index independently of the number fields.
    item_spans = [field for group, *field in raw["fields"] if group == 0x1003]
    list_parts = structured(raw["text"], item_spans, {})
    units = list(raw["units"].items())
    unit_spans = {start: index for index, start, _ in item_spans}
    parts = []
    offset = 0
    for _, text in list_parts:
        if offset in unit_spans:
            name, unit = units[unit_spans[offset]]
            parts.extend((*part, name) for part in structured(unit["text"],
                         [field for category, *field in unit["fields"] if category == 2], NUMBER_FIELDS))
        else:
            parts.append(("literal", text, ""))
        offset += len(text.encode("utf-16-le")) // 2
    return part_output(parts)


def native_output(group, case, raw):
    if "error" in raw or raw.get("managedOnly"):
        return None
    if group == "date":
        return date_output(case, raw)
    if group == "duration":
        return duration_output(case, raw)
    return output(raw["text"] or ("fallback" if case.get("status") == "absent" else case["value"]))


def hosted_excerpt_matches(actual, excerpt):
    if actual is None or excerpt is None:
        return None
    fragment = excerpt.removeprefix("···").removesuffix("···").strip('"')
    if not excerpt.startswith("···") and not excerpt.endswith("···"):
        return actual == fragment
    if not excerpt.startswith("···"):
        return actual.startswith(fragment)
    if not excerpt.endswith("···"):
        return actual.endswith(fragment)
    return fragment in actual


def main(paths):
    manifest, managed, native, node = [json.loads(pathlib.Path(path).read_text(encoding="utf-8")) for path in paths]
    managed_cases = {(case["group"], case["name"]): case for case in managed.pop("cases")}
    native_cases = {(case["group"], case["name"]): case["result"] for case in native.pop("cases")}
    if len(manifest) != 64 or len(managed_cases) != 64 or managed_cases.keys() != native_cases.keys():
        raise ValueError("Expected 64 distinct and matching managed/native case keys")
    print(json.dumps({"identity": {"node": node, "dotnet": managed, "native": native}}, ensure_ascii=True))
    counts = collections.Counter()
    for entry in manifest:
        group, case = entry["group"], entry["fixture"]
        key = group, case["name"]
        rendered, raw = managed_cases[key], native_cases[key]
        comparison_error = None
        try:
            expected_from_native = native_output(group, case, raw)
        except (ValueError, KeyError) as error:
            comparison_error = str(error)
            expected_from_native = None
        actual = rendered["render"]
        missing = raw.get("range", {}).get("udtitvfmt_formatCalendarToResult", {}).get("export") is False
        matches = expected_from_native == actual if expected_from_native is not None else (
            bool(rendered["error"] and "udtitvfmt_formatCalendarToResult" in rendered["error"]) if missing else None)
        counts["nativeAgreements"] += matches is True
        counts["nativeDisagreements"] += matches is False
        counts["managedOnlyOrNativeError"] += matches is None
        counts["renderWriteDisagreements"] += actual != rendered["write"]
        counts["managedDiffersFromBaseFixture"] += actual != rendered["expected"]
        print(json.dumps(dict(group=group, name=case["name"], role=entry["role"],
                              fixtureExpected=case["expected"], managed=rendered, native=raw,
                              nativeRendererEquivalent=expected_from_native, managedAgreesWithNative=matches,
                              comparisonError=comparison_error,
                              hostedActualExcerpt=entry.get("actualLog"),
                              matchesHostedActualExcerpt=hosted_excerpt_matches(actual, entry.get("actualLog"))), ensure_ascii=True))
    print(json.dumps({"summary": counts}, ensure_ascii=True))


if __name__ == "__main__":
    main(sys.argv[1:])
