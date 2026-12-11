using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json;

namespace HtmlNext.Tests;

internal static class MacIcuFixtureProfile
{
    private static readonly Lazy<(string Icu, string? Build)> Current = new(Read);

    [DllImport("/usr/lib/libicucore.A.dylib", EntryPoint = "u_getVersion", CallingConvention = CallingConvention.Cdecl)]
    private static extern void GetMacIcuVersion([Out] byte[] version);

    [DllImport("/usr/lib/libSystem.B.dylib", EntryPoint = "sysctlbyname", CallingConvention = CallingConvention.Cdecl)]
    private static extern int ReadSysctl(string name, [Out] byte[] value, ref nuint length, nint newValue, nuint newLength);

    internal static bool TryGetExpected(JsonElement platforms, out JsonElement expected)
    {
        var (icu, build) = Current.Value;
        return TryGetExpected(platforms, icu, build, out expected);
    }

    internal static bool TryGetExpected(JsonElement platforms, string icu, string? build, out JsonElement expected)
    {
        // Both measured hosted builds have identical ICU data for these fixtures.
        var profileBuild = icu == "macos-icu-78.1" && build == "25G342" ? "25G332" : build;
        return (profileBuild is not null && platforms.TryGetProperty($"{icu}-{profileBuild}", out expected))
            || platforms.TryGetProperty(icu, out expected);
    }

    private static (string Icu, string? Build) Read()
    {
        var version = new byte[4];
        GetMacIcuVersion(version);
        var build = new byte[64];
        nuint length = (nuint)build.Length;
        // Apple's locale data can vary between OS builds with the same published ICU version.
        var status = ReadSysctl("kern.osversion", build, ref length, 0, 0);
        var buildName = status == 0 && length > 1 && length <= (nuint)build.Length && build[(int)length - 1] == 0
            ? Encoding.ASCII.GetString(build, 0, (int)length - 1)
            : null;
        return ($"macos-icu-{version[0]}.{version[1]}", buildName);
    }
}
