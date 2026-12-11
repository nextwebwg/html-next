using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Xunit;
using Xunit.Abstractions;

namespace HtmlNext.Tests;

public sealed class WindowsIcuDiagnostic(ITestOutputHelper output)
{
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, EntryPoint = "GetModuleFileNameW", ExactSpelling = true)]
    private static extern uint GetModuleFileName(nint module, StringBuilder path, int size);

    [Fact]
    public void RecordSelectorAndRendererInTheTestProcess()
    {
        if (!OperatingSystem.IsWindows())
        {
            output.WriteLine("WINDOWS_ICU_ATTESTATION " + JsonSerializer.Serialize(new { windows = false }));
            return;
        }

        using var profiles = JsonDocument.Parse("""{"windows-system-icu-72.1.0.4-cldr42":true}""");
        var selected = WindowsIcuFixtureProfile.TryGetExpected(profiles.RootElement, out _);
        var currentField = typeof(WindowsIcuFixtureProfile).GetField("Current", BindingFlags.NonPublic | BindingFlags.Static)!;
        var current = (Lazy<WindowsIcuFixtureProfile.Identity?>)currentField.GetValue(null)!;
        var type = typeof(HtmlNextCompiler).Assembly.GetType("HtmlNext.IcuFormatters", throwOnError: true)!;
        var renderer = type.GetProperty("Available", BindingFlags.NonPublic | BindingFlags.Static)!.GetValue(null);
        var handle = renderer is null ? 0 : (nint)type.GetField("library", BindingFlags.NonPublic | BindingFlags.Instance)!.GetValue(renderer)!;
        object? resolved = null;
        if (NativeLibrary.TryLoad("icu.dll", out nint selectedHandle))
        {
            try { resolved = ModuleIdentity(selectedHandle); }
            finally { NativeLibrary.Free(selectedHandle); }
        }
        output.WriteLine("WINDOWS_ICU_ATTESTATION " + JsonSerializer.Serialize(new
        {
            windows = true, runtime = RuntimeInformation.FrameworkDescription, selected, selectorTuple = current.Value,
            selectorResolution = resolved, rendererModule = ModuleIdentity(handle),
            expectedPath = Path.Combine(Environment.SystemDirectory, "icu.dll")
        }));
    }

    private static object? ModuleIdentity(nint handle)
    {
        if (handle == 0) return null;
        var buffer = new StringBuilder(32768);
        var length = GetModuleFileName(handle, buffer, buffer.Capacity);
        if (length == 0 || length >= buffer.Capacity) return null;
        var path = buffer.ToString();
        using var file = File.OpenRead(path);
        return new { path, sha256 = Convert.ToHexStringLower(SHA256.HashData(file)),
            hasCalendarInterval = NativeLibrary.TryGetExport(handle, "udtitvfmt_formatCalendarToResult", out _) };
    }
}
