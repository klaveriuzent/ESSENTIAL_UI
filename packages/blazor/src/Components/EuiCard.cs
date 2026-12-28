using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Card (<c>&lt;eui-card&gt;</c>): a panel with a header (title, extra content, tools), a body and an
/// action bar.
/// <code>
/// &lt;EuiCard Title="Purchase request PR-0012" Variant="CardVariant.Outlined"
///          Tools="[CardTool.Collapse, CardTool.Reload]" @bind-Collapsed="folded" OnReload="Reload" Loading="loading"&gt;
///     &lt;Extra&gt;&lt;a href="/pr/12"&gt;Open&lt;/a&gt;&lt;/Extra&gt;
///     &lt;ChildContent&gt;Office chairs, 12 pcs, for CV Beta Mandiri.&lt;/ChildContent&gt;
///     &lt;Actions&gt;
///         &lt;EuiButton slot="actions" Type="ButtonType.Text"&gt;Approve&lt;/EuiButton&gt;
///         &lt;EuiButton slot="actions" Type="ButtonType.Text" Danger&gt;Reject&lt;/EuiButton&gt;
///     &lt;/Actions&gt;
/// &lt;/EuiCard&gt;
/// </code>
/// <see cref="Actions"/>: every top-level element in it must carry <c>slot="actions"</c> (each one
/// becomes its own cell of the action bar, filling the cell); do not wrap them in one element.
/// Collapse: with <c>@bind-Collapsed</c> the card is controlled and only reports clicks through
/// <see cref="CollapsedChanged"/>; otherwise it folds by itself (<see cref="DefaultCollapsed"/> to start folded).
/// Reload: the element's promise-based waiting is not available from .NET: set <see cref="Loading"/>
/// while <see cref="OnReload"/> works.
/// Close: without <see cref="OnClose"/> the close tool removes the card by itself; with it bound the
/// card stays and the app removes it.
/// Parts: root, header, title, extra, tools, body, actions, action.
/// </summary>
public sealed class EuiCard : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-card";

    /// <summary>The title text.</summary>
    [Parameter] public string? Title { get; set; }

    /// <summary>Heading level of the title for screen readers (1-6, default 3; 0 = not a heading). The look stays the same.</summary>
    [Parameter] public int? HeadingLevel { get; set; }

    /// <summary>Makes the whole card a link: the title becomes a link stretched over the card.</summary>
    [Parameter] public string? Href { get; set; }

    /// <summary>Where the <see cref="Href"/> link opens, e.g. <c>_blank</c>.</summary>
    [Parameter] public string? Target { get; set; }

    /// <summary>Look.</summary>
    [Parameter] public CardVariant? Variant { get; set; }

    /// <summary>Theme name or CSS color of the filled / accent looks. Default: primary.</summary>
    [Parameter] public string? Color { get; set; }

    /// <summary>Border on or off; null keeps the look's default.</summary>
    [Parameter] public bool? Bordered { get; set; }

    /// <summary>Size. Default: <see cref="CardSize.Default"/>.</summary>
    [Parameter] public CardSize? Size { get; set; }

    /// <summary>Shows a loading placeholder instead of the body.</summary>
    [Parameter] public bool Loading { get; set; }

    /// <summary>Lifts on hover; use it only for cards that can be clicked (see <see cref="Href"/>).</summary>
    [Parameter] public bool Hoverable { get; set; }

    /// <summary>Tool buttons in the header, in order.</summary>
    [Parameter] public IReadOnlyList<CardTool>? Tools { get; set; }

    /// <summary>
    /// Folded, controlled: with <c>@bind-Collapsed</c> (or <see cref="CollapsedChanged"/>) the card shows
    /// this value and only reports clicks. Without a binding, true keeps it folded and false lets the
    /// card fold by itself.
    /// </summary>
    [Parameter] public bool Collapsed { get; set; }

    /// <summary>The collapse tool was pressed: the new value (for <c>@bind-Collapsed</c>).</summary>
    [Parameter] public EventCallback<bool> CollapsedChanged { get; set; }

    /// <summary>Starts folded (uncontrolled).</summary>
    [Parameter] public bool DefaultCollapsed { get; set; }

    /// <summary>Screen reader names of the tool buttons.</summary>
    [Parameter] public CardToolLabels? ToolLabels { get; set; }

    /// <summary>Any title content (rendered as <c>&lt;span slot="title"&gt;</c>).</summary>
    [Parameter] public RenderFragment? TitleContent { get; set; }

    /// <summary>Content right of the header (rendered as <c>&lt;span slot="extra"&gt;</c>).</summary>
    [Parameter] public RenderFragment? Extra { get; set; }

    /// <summary>The action bar: each top-level element needs <c>slot="actions"</c> (rendered as is).</summary>
    [Parameter] public RenderFragment? Actions { get; set; }

    /// <summary>The reload tool was pressed.</summary>
    [Parameter] public EventCallback OnReload { get; set; }

    /// <summary>The close tool was pressed. When bound, the card stays and the app removes it.</summary>
    [Parameter] public EventCallback OnClose { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euicollapse", "euireload", "euiclose"];

    /// <inheritdoc />
    protected override IEnumerable<string> PreventDefaultEvents => OnClose.HasDelegate ? ["euiclose"] : [];

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        a.Add("title", Title);
        a.Add("heading-level", HeadingLevel);
        a.Add("href", Href);
        a.Add("target", Target);
        a.Add("variant", Variant);
        a.Add("color", Color);
        a.AddState("bordered", Bordered);
        a.Add("size", Size);
        a.Add("loading", Loading);
        a.Add("hoverable", Hoverable);
        if (Tools is not null) a.AddJson("tools", Tools.Select(t => EuiEnum.ToAttribute(t)));
        a.AddState("collapsed", CollapsedChanged.HasDelegate || Collapsed ? Collapsed : null);
        a.Add("default-collapsed", DefaultCollapsed);
        a.AddJson("tool-labels", ToolLabels?.ToJson());
        if (CollapsedChanged.HasDelegate)
            AddHandler(a, "euicollapse", e => EuiDetail.Bool(e.Detail, "collapsed") is bool v ? CollapsedChanged.InvokeAsync(v) : Task.CompletedTask);
        if (OnReload.HasDelegate) AddHandler(a, "euireload", _ => OnReload.InvokeAsync());
        if (OnClose.HasDelegate) AddHandler(a, "euiclose", _ => OnClose.InvokeAsync());
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
        AddSlot(builder, 0, "title", TitleContent);
        AddSlot(builder, 1, "extra", Extra);
        builder.AddContent(2, ChildContent);
        builder.AddContent(3, Actions);
    }
}

/// <summary>Screen reader names of the card's tool buttons.</summary>
public sealed record CardToolLabels
{
    /// <summary>Collapse button while unfolded.</summary>
    public string? Collapse { get; init; }
    /// <summary>Collapse button while folded.</summary>
    public string? Expand { get; init; }
    /// <summary>Maximize button.</summary>
    public string? Maximize { get; init; }
    /// <summary>Maximize button while maximized.</summary>
    public string? Restore { get; init; }
    /// <summary>Reload button.</summary>
    public string? Reload { get; init; }
    /// <summary>Close button.</summary>
    public string? Close { get; init; }
    /// <summary>Screen reader text while the body loads.</summary>
    public string? Loading { get; init; }
    /// <summary>Message when a reload fails.</summary>
    public string? ReloadFailed { get; init; }
    /// <summary>Retry button after a failed reload.</summary>
    public string? Retry { get; init; }

    /// <summary>The labels as the JSON the element reads.</summary>
    public JsonObject ToJson()
    {
        var o = new JsonObject();
        void Put(string key, string? value)
        {
            if (value is not null) o[key] = value;
        }
        Put("collapse", Collapse);
        Put("expand", Expand);
        Put("maximize", Maximize);
        Put("restore", Restore);
        Put("reload", Reload);
        Put("close", Close);
        Put("loading", Loading);
        Put("reloadFailed", ReloadFailed);
        Put("retry", Retry);
        return o;
    }
}
