using System.Text.Json;
using HtmlNext;
using Xunit;

namespace HtmlNext.Tests;

public sealed class DateFormattingTests
{
    public static IEnumerable<object[]> Cases()
    {
        using var document = JsonDocument.Parse(File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "fixtures/date-formatting.json")));
        foreach (var item in document.RootElement.EnumerateArray()) yield return [item.GetProperty("name").GetString()!, item.Clone()];
    }

    [Theory]
    [MemberData(nameof(Cases))]
    public void MatchesCivilValueAndNativeDateFormatterBehavior(string name, JsonElement fixture)
    {
        var operation = fixture.GetProperty("operation").GetString()!;
        var expression = operation + "($value";
        if (operation == "formatRange") expression += ", $end";
        if (fixture.GetProperty("formatter").ValueKind != JsonValueKind.Null) expression += ", " + fixture.GetProperty("formatter").GetRawText();
        expression += ", " + fixture.GetProperty("options").GetRawText() + ", " + fixture.GetProperty("locale").GetRawText() + ")";
        var type = fixture.GetProperty("inputType").GetString()!;
        var declarations = "<defs><prop name=\"value\" type=\"" + type + "\">Value.</prop>"
            + (operation == "formatRange" ? "<prop name=\"end\" type=\"" + type + "\">End.</prop>" : "") + "</defs>";
        var parts = operation == "formatParts";
        var body = parts ? "<output><span $each=\"part of " + expression.Replace("\"", "&quot;") + "\">{$part.type}:{$part.value}</span></output>"
            : "<output>{" + expression + "}</output>";
        var template = HtmlNextCompiler.Compile("<template component=\"x-date\">" + declarations + body + "</template>", name);
        var input = new Dictionary<string, object?> { ["value"] = fixture.GetProperty("value") };
        if (operation == "formatRange") input["end"] = fixture.GetProperty("end");
        var expectedValue = fixture.GetProperty("expected");
        if (fixture.TryGetProperty("platformExpected", out var platforms)
            && ((OperatingSystem.IsMacOS() && MacIcuFixtureProfile.TryGetExpected(platforms, out var platform))
                || WindowsIcuFixtureProfile.TryGetExpected(platforms, out platform))) expectedValue = platform;
        var expected = "<output>" + (expectedValue.ValueKind == JsonValueKind.Null ? "" : parts
            ? string.Concat(expectedValue.EnumerateArray().Select(part => "<span>" + part.GetProperty("type").GetString() + ":" + part.GetProperty("value").GetString() + "</span>"))
            : expectedValue.GetString()) + "</output>";
        Assert.Equal(expected, template.Render(input));
        using var writer = new StringWriter(); template.Write(writer, input);
        Assert.Equal(expected, writer.ToString());
    }

    [Theory]
    [InlineData(1709166900000L, "en-US", "hourCycle: 'h23'", "00")]
    [InlineData(1709166900000L, "en-US", "hourCycle: 'h24'", "24")]
    [InlineData(1709179500000L, "en-US-u-hc-h24", "hourCycle: 'h23', hour12: true", "04")]
    public void KeepsTheRequestedStyledClockHourPart(long instant, string locale, string options, string hour)
    {
        var expression = "formatParts($value, 'time', { timeStyle: 'medium', timeZone: 'UTC', " + options + " }, '" + locale + "')";
        var template = HtmlNextCompiler.Compile("<template component=\"x-clock\"><defs><prop name=\"value\" type=\"number\">Value.</prop></defs>"
            + "<output>{" + expression + "[0].type}:{" + expression + "[0].value}</output></template>");
        var input = new { value = instant };
        Assert.Equal("<output>hour:" + hour + "</output>", template.Render(input));
    }
}
