using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// CodeBlock (<c>&lt;eui-code-block&gt;</c>): code with colors and a copy button; several languages go in tabs.
/// <code>
/// &lt;EuiCodeBlock Language="csharp" Title="Program.cs" Code="@snippet" LineNumbers HighlightLines="2, 4-5" /&gt;
/// &lt;EuiCodeBlock Items="samples" @bind-ActiveKey="tab" OnCopied="Copied" /&gt;
/// @code {
///     CodeBlockItem[] samples = [new("html", "HTML", "&lt;eui-button&gt;Save&lt;/eui-button&gt;") { Language = "html" }];
/// }
/// </code>
/// The code is always shown as text: nothing in it runs. Colors come from a small built-in highlighter for
/// js, ts, jsx, tsx, html, xml, vue, razor, css, json, csharp and bash.
/// Parts: root, header, title, tabs, tab, copy, body, line, lineNumber, status.
/// </summary>
public sealed class EuiCodeBlock : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-code-block";

    /// <summary>The code (one language). Ignored when <see cref="Items"/> is given.</summary>
    [Parameter] public string? Code { get; set; }

    /// <summary>Language for the colors (js, ts, html, razor, css, json, csharp, bash, ...).</summary>
    [Parameter] public string? Language { get; set; }

    /// <summary>Text in the header, e.g. a file name.</summary>
    [Parameter] public string? Title { get; set; }

    /// <summary>Several versions of the code, one tab each.</summary>
    [Parameter] public IReadOnlyList<CodeBlockItem>? Items { get; set; }

    /// <summary>The open tab (for <c>@bind-ActiveKey</c>).</summary>
    [Parameter] public string? ActiveKey { get; set; }

    /// <summary>A tab was picked: its key.</summary>
    [Parameter] public EventCallback<string> ActiveKeyChanged { get; set; }

    /// <summary>The tab open at first. Default: the first item.</summary>
    [Parameter] public string? DefaultActiveKey { get; set; }

    /// <summary>Copy button. Default: true.</summary>
    [Parameter] public bool? Copyable { get; set; }

    /// <summary>Line numbers.</summary>
    [Parameter] public bool LineNumbers { get; set; }

    /// <summary>Number of the first line (turns line numbers on).</summary>
    [Parameter] public int? FirstLineNumber { get; set; }

    /// <summary>Lines to highlight (1-based), e.g. <c>"2, 4-6"</c>.</summary>
    [Parameter] public string? HighlightLines { get; set; }

    /// <summary>Long lines always wrap instead of scrolling sideways. Not set: they wrap on narrow screens (under 640 px) only.</summary>
    [Parameter] public bool Wrap { get; set; }

    /// <summary>Height limit, any CSS length (<c>320px</c>, <c>50vh</c>); taller code scrolls.</summary>
    [Parameter] public string? MaxHeight { get; set; }

    /// <summary>Dark panel (default) or the page surface (dark in dark mode).</summary>
    [Parameter] public CodeBlockVariant? Variant { get; set; }

    /// <summary>Texts, e.g. <c>{ "copy": "Salin kode", "copied": "Tersalin" }</c>.</summary>
    [Parameter] public System.Text.Json.Nodes.JsonObject? Locale { get; set; }

    /// <summary>The code was copied: the text and the open tab's key.</summary>
    [Parameter] public EventCallback<CodeBlockCopiedEventArgs> OnCopied { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euichange", "euicopied"];

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        a.Add("code", Code);
        a.Add("language", Language);
        a.Add("title", Title);
        if (Items is { Count: > 0 })
        {
            var items = new System.Text.Json.Nodes.JsonArray();
            foreach (var item in Items) items.Add((System.Text.Json.Nodes.JsonNode)item.ToJson());
            a.AddJson("items", items);
        }
        a.Add("active-key", ActiveKey);
        a.Add("default-active-key", DefaultActiveKey);
        a.AddState("copyable", Copyable);
        if (FirstLineNumber is int first) a.Add("line-numbers", first);
        else a.Add("line-numbers", LineNumbers);
        a.Add("highlight-lines", HighlightLines);
        a.Add("wrap", Wrap);
        a.AddJsonString("max-height", MaxHeight);
        a.Add("variant", Variant);
        a.AddJson("locale", Locale);
        if (ActiveKeyChanged.HasDelegate)
            AddHandler(a, "euichange", e => EuiDetail.Str(e.Detail, "activeKey") is { } key ? ActiveKeyChanged.InvokeAsync(key) : Task.CompletedTask);
        if (OnCopied.HasDelegate)
            AddHandler(a, "euicopied", e => OnCopied.InvokeAsync(new CodeBlockCopiedEventArgs(EuiDetail.Str(e.Detail, "text") ?? "", EuiDetail.Str(e.Detail, "key"))));
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
    }
}

/// <summary>One tab of <see cref="EuiCodeBlock"/>.</summary>
/// <param name="Key">Unique key.</param>
/// <param name="Label">Tab text, e.g. "Blazor".</param>
/// <param name="Code">The code.</param>
public sealed record CodeBlockItem(string Key, string Label, string Code)
{
    /// <summary>Language for the colors. Default: the CodeBlock's language.</summary>
    public string? Language { get; init; }

    /// <summary>The item as the JSON the element reads.</summary>
    public System.Text.Json.Nodes.JsonObject ToJson()
    {
        var o = new System.Text.Json.Nodes.JsonObject { ["key"] = Key, ["label"] = Label, ["code"] = Code };
        if (Language is not null) o["language"] = Language;
        return o;
    }
}

/// <summary>The code of an <see cref="EuiCodeBlock"/> was copied.</summary>
/// <param name="Text">The copied code.</param>
/// <param name="Key">Key of the open tab, if there are tabs.</param>
public sealed record CodeBlockCopiedEventArgs(string Text, string? Key);
