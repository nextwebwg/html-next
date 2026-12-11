using System.Globalization;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace HtmlNext.Tests;

internal static class WindowsIcuFixtureProfile
{
    private const string Key = "windows-system-icu-72.1.0.4-cldr42";

    // The two hosted captures used the same System32 DLL and public ICU metadata.
    internal sealed record Identity(string ModuleSha256, string Icu, string? Data, string? Cldr,
        string Unicode, string? TimeZones, int SortVersion, Guid SortId);

    private static readonly Identity Measured = new(
        "2a6a05f37da87d9faad3da6917706a53e669b77a51885e79e1fbb9412f7405db",
        "72.1.0.4", "72.1.0.0", "42.0.0.0", "15.1.0.0", "2022g",
        31129, new Guid("00007999-0000-0000-0000-00000000007f"));
    private static readonly Lazy<Identity?> Current = new(Read);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, EntryPoint = "GetModuleFileNameW", ExactSpelling = true)]
    private static extern uint GetModuleFileName(nint module, StringBuilder path, int size);

    [UnmanagedFunctionPointer(CallingConvention.Cdecl)]
    private delegate void Version([Out] byte[] version);

    [UnmanagedFunctionPointer(CallingConvention.Cdecl)]
    private delegate void VersionWithStatus([Out] byte[] version, ref int status);

    [UnmanagedFunctionPointer(CallingConvention.Cdecl)]
    private delegate nint TimeZoneVersion(ref int status);

    internal static bool TryGetExpected(JsonElement platforms, out JsonElement expected) =>
        TryGetExpected(platforms, OperatingSystem.IsWindows() ? Current.Value : null, out expected);

    internal static bool TryGetExpected(JsonElement platforms, Identity? identity, out JsonElement expected)
    {
        expected = default;
        return identity == Measured && platforms.TryGetProperty(Key, out expected);
    }

    private static Identity? Read()
    {
        // Load by the same name as IcuFormatters and check the resolved file, not an OS build label.
        if (AppContext.GetData("System.Globalization.AppLocalIcu") is not null
            || !string.IsNullOrEmpty(Environment.GetEnvironmentVariable("DOTNET_SYSTEM_GLOBALIZATION_APPLOCALICU"))
            || !NativeLibrary.TryLoad("icu.dll", out var library)) return null;
        try
        {
            var buffer = new StringBuilder(512);
            var length = GetModuleFileName(library, buffer, buffer.Capacity);
            if (length == 0 || length >= buffer.Capacity) return null;
            var path = buffer.ToString();
            if (!string.Equals(path, Path.Combine(Environment.SystemDirectory, "icu.dll"), StringComparison.OrdinalIgnoreCase)) return null;
            using var file = File.OpenRead(path);
            var digest = Convert.ToHexStringLower(SHA256.HashData(file));
            if (digest != Measured.ModuleSha256) return null;
            var sort = CultureInfo.InvariantCulture.CompareInfo.Version;
            var status = 0;
            var zones = Symbol<TimeZoneVersion>(library, "ucal_getTZDataVersion")(ref status);
            return new(digest, ReadVersion(library, "u_getVersion"), ReadDataVersion(library, "u_getDataVersion"),
                ReadDataVersion(library, "ulocdata_getCLDRVersion"), ReadVersion(library, "u_getUnicodeVersion"),
                status <= 0 ? Marshal.PtrToStringAnsi(zones) : null, sort.FullVersion, sort.SortId);
        }
        catch (Exception error) when (error is EntryPointNotFoundException or IOException or UnauthorizedAccessException)
        {
            return null;
        }
        finally { NativeLibrary.Free(library); }
    }

    private static T Symbol<T>(nint library, string export) where T : Delegate =>
        Marshal.GetDelegateForFunctionPointer<T>(NativeLibrary.GetExport(library, export));

    private static string ReadVersion(nint library, string export)
    {
        var version = new byte[4];
        Symbol<Version>(library, export)(version);
        return string.Join('.', version);
    }

    private static string? ReadDataVersion(nint library, string export)
    {
        var version = new byte[4];
        var status = 0;
        Symbol<VersionWithStatus>(library, export)(version, ref status);
        return status <= 0 ? string.Join('.', version) : null;
    }
}
