using System.Diagnostics;
using System.Globalization;
using System.Net;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Xml.Linq;
using HtmlNext;

using var cases = JsonDocument.Parse(File.ReadAllText(args[0]));
var sort = CultureInfo.InvariantCulture.CompareInfo.Version;
int sortIdVersion = BitConverter.ToInt32(sort.SortId.ToByteArray());
bool dotnetUsesIcu = sortIdVersion != 0 && sortIdVersion == sort.FullVersion;
var zoneMapping = TimeZoneInfo.TryConvertIanaIdToWindowsId("America/New_York", out string? windowsZone);
var before = IcuModules();
var type = typeof(HtmlNextCompiler).Assembly.GetType("HtmlNext.IcuFormatters", throwOnError: true)!;
const BindingFlags instance = BindingFlags.Instance | BindingFlags.NonPublic;
var icu = type.GetProperty("Available", BindingFlags.Static | BindingFlags.NonPublic)!.GetValue(null);
var handle = icu is null ? 0 : (nint)type.GetField("library", instance)!.GetValue(icu)!;
var suffix = icu is null ? null : (string)type.GetField("suffix", instance)!.GetValue(icu)!;
string? activePath = null;
if (handle != 0)
{
    if (OperatingSystem.IsWindows())
    {
        var buffer = new StringBuilder(32768);
        uint length = Windows.GetModuleFileName(handle, buffer, buffer.Capacity);
        if (length == 0 || length >= buffer.Capacity) throw new InvalidOperationException("Cannot identify formatter DLL");
        activePath = buffer.ToString();
    }
    else if (OperatingSystem.IsMacOS()) activePath = "/usr/lib/libicucore.A.dylib";
}
var globalizationOverridesPresent = new[] { "USENLS", "APPLOCALICU", "INVARIANT", "PREDEFINED_CULTURES_ONLY" }
    .ToDictionary(name => name, name => Environment.GetEnvironmentVariable("DOTNET_SYSTEM_GLOBALIZATION_" + name) is not null);
var nls = OperatingSystem.IsWindows() ? Windows.NlsVersion("en-US") : null;
string[] exportNames = ["u_getVersion", "u_getDataVersion", "u_getUnicodeVersion", "ulocdata_getCLDRVersion", "ucal_getTZDataVersion",
    "udat_open", "udat_toPattern", "udat_formatForFields", "udatpg_getSkeleton", "udatpg_getDefaultHourCycle",
    "udatpg_getBestPatternWithOptions", "ucal_setGregorianChange", "ufieldpositer_next", "udtitvfmt_open",
    "udtitvfmt_openResult", "udtitvfmt_formatCalendarToResult", "udtitvfmt_formatToResult", "udtitvfmt_format",
    "udtitvfmt_resultAsValue", "udtitvfmt_closeResult", "udtitvfmt_close", "ufmtval_nextPosition",
    "uloc_forLanguageTag", "uloc_setKeywordValue", "uldn_openForContext", "uldn_getLocale", "uldn_localeDisplayName",
    "uldn_keyValueDisplayName", "uplrules_selectFormatted", "unumf_formatDecimal", "ulistfmt_formatStringsToResult"];
var windowsSystemDlls = OperatingSystem.IsWindows()
    ? new[] { "icu.dll", "icuuc.dll", "icuin.dll", "icudt.dll" }.Select(name => FileIdentity(Path.Combine(Environment.SystemDirectory, name)))
    : null;
var records = cases.RootElement.EnumerateArray().Select(RunCase).ToArray();
var output = new
{
    runtime = RuntimeInformation.FrameworkDescription, os = RuntimeInformation.OSDescription,
    architecture = RuntimeInformation.ProcessArchitecture.ToString(),
    runtimeVersion = Environment.Version.ToString(), dotnetUsesIcu, sort.FullVersion, sort.SortId,
    zoneMapping, windowsZone, nls, globalizationOverridesPresent, culture = CultureInfo.CurrentCulture.Name,
    uiCulture = CultureInfo.CurrentUICulture.Name, timezone = TimeZoneInfo.Local.Id,
    formatterAssembly = FileIdentity(typeof(HtmlNextCompiler).Assembly.Location),
    before, after = IcuModules(), windowsSystemDlls, activePath, suffix,
    activeFile = activePath is null ? null : FileIdentity(activePath),
    exports = exportNames.ToDictionary(name => name, name => handle != 0 && NativeLibrary.TryGetExport(handle, name + suffix, out _)),
    cases = records
};
File.WriteAllText(args[1], JsonSerializer.Serialize(output));
Console.WriteLine($"Managed formatter recorded {records.Length} cases using {activePath ?? "(no handle path)"} and {RuntimeInformation.FrameworkDescription}");

static object? FileIdentity(string path)
{
    if (!File.Exists(path)) return new { path, exists = false };
    using var file = File.OpenRead(path);
    var version = FileVersionInfo.GetVersionInfo(path);
    return new { path, exists = true, version.FileVersion, version.ProductVersion, sha256 = Convert.ToHexString(SHA256.HashData(file)) };
}

static object? IcuModules()
{
    if (!OperatingSystem.IsWindows()) return null;
    using var process = Process.GetCurrentProcess();
    return process.Modules.Cast<ProcessModule>()
        .Where(module => module.ModuleName.StartsWith("icu", StringComparison.OrdinalIgnoreCase))
        .Select(module => FileIdentity(module.FileName)).ToArray();
}

static object RunCase(JsonElement entry)
{
    var group = entry.GetProperty("group").GetString();
    var item = entry.GetProperty("fixture");
    var name = item.GetProperty("name").GetString()!;
    var kind = item.GetProperty("inputType").GetString();
    string operation = item.TryGetProperty("operation", out var op) ? op.GetString()! : "format";
    bool date = group == "date";
    bool duration = group == "duration";
    bool bind = !duration || kind == "duration";
    string expression = operation + "(" + (bind ? "$value" : item.GetProperty("value").GetRawText());
    if (operation == "formatRange") expression += ", $end";
    var formatter = item.GetProperty("formatter");
    if (formatter.ValueKind != JsonValueKind.Null) expression += ", " + formatter.GetRawText();
    expression += ", " + item.GetProperty("options").GetRawText() + ", " + item.GetProperty("locale").GetRawText() + ")";
    if (group == "name-plural") expression = "default(" + expression + ", 'fallback')";
    string declarations = bind ? $"<defs><prop name=\"value\" type=\"{kind}\">Value.</prop>"
        + (operation == "formatRange" ? $"<prop name=\"end\" type=\"{kind}\">End.</prop>" : "") + "</defs>" : "";
    string body = operation == "formatParts"
        ? "<span $each=\"part of " + WebUtility.HtmlEncode(expression) + "\">{$part.type}:{$part.value}" + (duration ? ":{$part.unit}" : "") + "</span>"
        : "{" + (date || duration ? expression : WebUtility.HtmlEncode(expression)) + "}";
    var expected = item.GetProperty("expected");
    var status = item.TryGetProperty("status", out var statusElement) ? statusElement.GetString() : null;
    var expectedOutput = new XElement("output", new XText(""));
    if (operation == "formatParts" && expected.ValueKind == JsonValueKind.Array)
        expectedOutput.Add(expected.EnumerateArray().Select(part => new XElement("span",
            part.GetProperty("type").GetString() + ":" + part.GetProperty("value").GetString()
            + (duration ? ":" + (part.TryGetProperty("unit", out var unit) ? unit.GetString() : "") : ""))));
    else if (status == "absent") expectedOutput.Add("fallback");
    else if (status != "invalid" && expected.ValueKind != JsonValueKind.Null) expectedOutput.Add(expected.GetString());
    string? render = null;
    string? write = null;
    try
    {
        var template = HtmlNextCompiler.Compile($"<template component=\"x-probe\">{declarations}<output>{body}</output></template>", name);
        var input = new Dictionary<string, object?> { ["value"] = item.GetProperty("value") };
        if (operation == "formatRange") input.Add("end", item.GetProperty("end"));
        render = template.Render(input);
        using var writer = new StringWriter();
        template.Write(writer, input);
        write = writer.ToString();
        return new { group, name, expected = expectedOutput.ToString(SaveOptions.DisableFormatting), render, write, error = (string?)null };
    }
    catch (Exception error)
    {
        return new { group, name, expected = expectedOutput.ToString(SaveOptions.DisableFormatting), render, write,
            error = error.GetType().FullName + ": " + error.Message };
    }
}

internal static class Windows
{
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, EntryPoint = "GetModuleFileNameW", ExactSpelling = true)]
    internal static extern uint GetModuleFileName(nint module, StringBuilder path, int size);

    [StructLayout(LayoutKind.Sequential)]
    private struct NlsVersionInfo
    {
        public uint Size, NlsVersion, DefinedVersion, EffectiveId;
        public Guid CustomVersion;
    }

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, ExactSpelling = true, SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool GetNLSVersionEx(uint function, string locale, ref NlsVersionInfo info);

    internal static object NlsVersion(string locale)
    {
        var info = new NlsVersionInfo { Size = (uint)Marshal.SizeOf<NlsVersionInfo>() };
        bool ok = GetNLSVersionEx(1, locale, ref info);
        return new { locale, ok, error = ok ? 0 : Marshal.GetLastWin32Error(), info.NlsVersion, info.DefinedVersion, info.EffectiveId, info.CustomVersion };
    }
}
