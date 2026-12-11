import collections
import html
import json
import pathlib
import re
import sys
import xml.etree.ElementTree as ET


PROFILE = "windows-system-icu-72.1.0.4-cldr42"
HASH = "2a6a05f37da87d9faad3da6917706a53e669b77a51885e79e1fbb9412f7405db"
MISSING = "udtitvfmt_formatCalendarToResult"
TUPLE = dict(ModuleSha256=HASH, Icu="72.1.0.4", Data="72.1.0.0", Cldr="42.0.0.0",
             Unicode="15.1.0.0", TimeZones="2022g", SortVersion=31129,
             SortId="00007999-0000-0000-0000-00000000007f")
ATT = "WINDOWS_ICU_ATTESTATION "
GROUPS = {"DateFormattingTests": "date", "DurationFormattingTests": "duration",
          "NamePluralFormattingTests": "name-plural"}
ROW = re.compile(r'HtmlNext\.Tests\.(\w+)\.\w+\(name: ("(?:\\.|[^"\\])*"), fixture:')


def emit(kind, data):
    print("QUAL " + json.dumps({"kind": kind, **data}, ensure_ascii=True), flush=True)


def try_json(scratch, name):
    path = scratch / name
    return json.loads(path.read_text(encoding="utf-8-sig")) if path.exists() else {}


def read_trx(path):
    if not path.exists():
        return {}, [], None, [], 0
    rows, extra, attestation, other = {}, [], None, []
    results = ET.parse(path).findall(".//{*}UnitTestResult")
    for result in results:
        name = result.attrib["testName"]
        error = result.findtext("./{*}Output/{*}ErrorInfo/{*}Message")
        value = {"outcome": result.attrib["outcome"], "error": error}
        match = ROW.match(name)
        if match and match[1] in GROUPS:
            key = GROUPS[match[1]], json.loads(match[2])
            if key in rows:
                raise ValueError(f"Duplicate xUnit fixture {key}")
            rows[key] = value
        elif "KeepsTheRequestedStyledClockHourPart" in name:
            extra.append({"name": name, **value})
        elif "RecordSelectorAndRendererInTheTestProcess" in name:
            trace = result.findtext("./{*}Output/{*}StdOut") or ""
            attestation = next((json.loads(line.split(ATT, 1)[1]) for line in trace.splitlines() if ATT in line), None)
        elif value["outcome"] != "Passed":
            other.append({"name": name[:180], **value})
    return rows, extra, attestation, other, len(results)


def expected_html(group, fixture, expected):
    def escape(value):
        return html.escape(value, quote=False)
    if isinstance(expected, list):
        parts = (
            escape(part["type"] + ":" + part["value"] + (":" + part.get("unit", "") if group == "duration" else ""))
            for part in expected
        )
        return "<output>" + "".join(f"<span>{part}</span>" for part in parts) + "</output>"
    return "<output>" + escape(expected or "") + "</output>"


def main():
    manifest = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
    scratch = pathlib.Path(sys.argv[2])
    managed = try_json(scratch, "managed.json")
    native = try_json(scratch, "native.json")
    node = try_json(scratch, "node.json")
    runtime_rows = {(row["group"], row["name"]): row for row in managed.pop("cases", [])}
    native_rows = {(row["group"], row["name"]): row["result"] for row in native.pop("cases", [])}
    emit("identity", {"managed": managed, "native": native, "node": node})
    try:
        rows, extra, att, other, total = read_trx(scratch / "xunit.trx")
    except (ET.ParseError, ValueError) as error:
        emit("xunit-ingestion-error", {"error": str(error)})
        rows, extra, att, other, total = {}, [], None, [], 0
    emit("xunit-identity", {"attestation": att, "count": total})
    if not att or not att.get("windows"):
        att = {}
    modules = [att.get("selectorResolution"), att.get("rendererModule"), managed.get("activeFile")]
    from_xunit_path = (att.get("expectedPath") or "").lower()
    same_module = bool(from_xunit_path) and all(
        module and module["path"].lower() == from_xunit_path and module["sha256"].lower() == HASH for module in modules
    )
    versions = {key: item.get("value") for key, item in native.get("versions", {}).items()}
    expected_versions = {"u_getVersion": TUPLE["Icu"], "u_getDataVersion": TUPLE["Data"],
                         "ulocdata_getCLDRVersion": TUPLE["Cldr"], "u_getUnicodeVersion": TUPLE["Unicode"],
                         "ucal_getTZDataVersion": TUPLE["TimeZones"]}
    measured = (same_module and att.get("selected") is True and att.get("selectorTuple") == TUPLE
                and versions == expected_versions and native.get("sha256") == HASH
                and att.get("runtime") == managed.get("runtime")
                and managed.get("FullVersion") == TUPLE["SortVersion"] and managed.get("SortId") == TUPLE["SortId"]
                and managed.get("dotnetUsesIcu") is True and managed.get("exports", {}).get(MISSING) is False)

    counts = collections.Counter()
    healthy = collections.Counter()
    requested = set()
    for entry in manifest:
        group, fixture = entry["group"], entry["fixture"]
        key = group, fixture["name"]
        requested.add(key)
        xunit = rows.get(key, {})
        replay = runtime_rows.get(key, {})
        raw = native_rows.get(key, {})
        good = {}
        expected = fixture.get("expected")
        for lane in entry["lanes"]:
            counts[lane] += 1
            if lane == "ranges":
                good[lane] = (xunit.get("outcome") == "Failed" and MISSING in (xunit.get("error") or "")
                              and MISSING in (replay.get("error") or "")
                              and raw.get("range", {}).get(MISSING, {}).get("export") is False)
            else:
                if lane == "profile":
                    expected = fixture["platformExpected"][PROFILE]
                    expected_render = expected_html(group, fixture, expected)
                else:
                    expected_render = replay.get("expected")
                good[lane] = (xunit.get("outcome") == "Passed" and expected_render is not None
                              and replay.get("render") == replay.get("write") == expected_render and not replay.get("error"))
            healthy[lane] += good[lane]
        emit("case", {"group": group, "name": key[1], "lanes": entry["lanes"], "matched": good,
                      "expected": expected, "xunit": xunit, "managed": replay, "systemNative": raw})

    for extra_case in extra:
        emit("parts-control", extra_case)
    other.extend({"group": group, "name": name, **row}
                 for (group, name), row in rows.items() if (group, name) not in requested and row["outcome"] != "Passed")
    for result in other[:20]:
        emit("other-failure", result)
    expected_counts = {"profile": 28, "controls": 20, "clock": 12, "ranges": 12}
    all_match = (measured and counts == expected_counts and healthy == expected_counts and len(extra) == 3
                 and all(row["outcome"] == "Passed" for row in extra) and not other)
    emit("summary", {"measuredCohort": measured, "counts": counts, "matched": healthy,
                     "partsPassed": sum(row["outcome"] == "Passed" for row in extra), "otherFailureCount": len(other),
                     "matchedExpectedDelta": all_match})
    return 0 if all_match else 1


if __name__ == "__main__":
    sys.exit(main())
