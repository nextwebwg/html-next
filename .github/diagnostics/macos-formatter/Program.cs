using System.Reflection;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Xml.Linq;
using HtmlNext;
using HtmlNext.Tests;

var fixtureDir = Path.Combine(args[0], "packages/html-next-dotnet/tests/fixtures");
var settings = new JsonSerializerOptions { WriteIndented = true, Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping };

var nativeType = typeof(HtmlNextCompiler).Assembly.GetType("HtmlNext.IcuFormatters", throwOnError: true)!;
var formatter = nativeType.GetProperty("Available", BindingFlags.Static | BindingFlags.NonPublic)!.GetValue(null)!;
var handle = (nint)nativeType.GetField("library", BindingFlags.Instance | BindingFlags.NonPublic)!.GetValue(formatter)!;
var suffix = (string)nativeType.GetField("suffix", BindingFlags.Instance | BindingFlags.NonPublic)!.GetValue(formatter)!;
var nativeVersionEntry = NativeLibrary.GetExport(handle, "u_getVersion" + suffix);
var version = new byte[4];
Marshal.GetDelegateForFunctionPointer<NativeVersion>(nativeVersionEntry)(version);
var versionKey = $"macos-icu-{version[0]}.{version[1]}";
Native.DlAddr(nativeVersionEntry, out var libraryInfo);
var dateCases = new[] { """options {"month":"narrow","weekday":"narrow"}""", """options {"weekday":"long","era":"short","year":"numeric","month":"long","day":"numeric"}""" };
var durationCases = new[] { "ar-EG narrow format", "ar-EG narrow formatParts", "ar-EG short format", "ar-EG short formatParts", "en-US narrow format", "en-US narrow formatParts" };

object Observe(string name, JsonElement fixture, bool duration)
{
    var operation = fixture.GetProperty("operation").GetString()!;
    var type = fixture.GetProperty("inputType").GetString()!;
    var typed = !duration || type == "duration";
    var value = fixture.GetProperty("value");
    var expression = operation + "(" + (typed ? "$value" : value.GetRawText());
    if (fixture.GetProperty("formatter").ValueKind != JsonValueKind.Null) expression += ", " + fixture.GetProperty("formatter").GetRawText();
    expression += ", " + fixture.GetProperty("options").GetRawText() + ", " + fixture.GetProperty("locale").GetRawText() + ")";
    var declarations = typed ? "<defs><prop name=\"value\" type=\"" + type + "\">Value.</prop></defs>" : "";
    var parts = operation == "formatParts";
    var body = parts ? "<output><span $each=\"part of " + System.Net.WebUtility.HtmlEncode(expression) + "\">{$part.type}:{$part.value}" + (duration ? ":{$part.unit}" : "") + "</span></output>"
        : "<output>{" + expression + "}</output>";
    var template = HtmlNextCompiler.Compile("<template component=\"x-probe\">" + declarations + body + "</template>", name);
    var input = new Dictionary<string, object?> { ["value"] = value };
    var rendered = template.Render(input);
    using var stream = new StringWriter();
    template.Write(stream, input);
    var selected = fixture.GetProperty("expected");
    var overrideUsed = fixture.TryGetProperty("platformExpected", out var overrides) && overrides.TryGetProperty(versionKey, out selected);
    if (!overrideUsed) selected = fixture.GetProperty("expected");
    string? xunitFailure = null;
    try
    {
        if (duration) new DurationFormattingTests().MatchesDurationRecordsOptionsAndStructuredParts(name, fixture);
        else new DateFormattingTests().MatchesCivilValueAndNativeDateFormatterBehavior(name, fixture);
    }
    catch (Xunit.Sdk.XunitException error) { xunitFailure = error.Message; }
    return new { name, expression, overrideUsed, selected = selected.Clone(), rendered, streamed = stream.ToString(), equalRenderAndWrite = rendered == stream.ToString(), xunitPassed = xunitFailure is null, xunitFailure };
}

var rows = new List<object>();
foreach (var (file, cases, duration) in new[] { ("duration", durationCases, true), ("date", dateCases, false) })
{
    using var document = JsonDocument.Parse(File.ReadAllText(Path.Combine(fixtureDir, file + "-formatting.json")));
    foreach (var name in cases)
        rows.Add(Observe(name, document.RootElement.EnumerateArray().Single(row => row.GetProperty("name").GetString() == name), duration));
}
string? rangeFailure = null;
try { new DurationFormattingTests().DurationRangesRemainInvalid(); }
catch (Xunit.Sdk.XunitException error) { rangeFailure = error.Message; }
Console.WriteLine(JsonSerializer.Serialize(new {
    framework = RuntimeInformation.FrameworkDescription, architecture = RuntimeInformation.ProcessArchitecture.ToString(),
    version = Environment.Version.ToString(), dylib = Marshal.PtrToStringUTF8(libraryInfo.File),
    nativeIcuVersion = string.Join(".", version), versionKey, rows, durationRangesRemainInvalid = rangeFailure is null, rangeFailure,
}, settings));

[UnmanagedFunctionPointer(CallingConvention.Cdecl)]
delegate void NativeVersion([Out] byte[] version);
static class Native
{
    [StructLayout(LayoutKind.Sequential)] public struct DlInfo { public nint File; public nint Base; public nint Symbol; public nint Address; }
    [DllImport("/usr/lib/libSystem.B.dylib", EntryPoint = "dladdr")] public static extern int DlAddr(nint address, out DlInfo info);
}
