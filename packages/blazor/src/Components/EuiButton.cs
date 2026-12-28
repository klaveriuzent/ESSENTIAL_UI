using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Web;

namespace EssentialUI.Blazor;

/// <summary>
/// Button (<c>&lt;eui-button&gt;</c>). The root part is a native button (or a link with <see cref="Href"/>),
/// so it submits forms, takes focus and reads well in screen readers.
/// <code>
/// &lt;EuiButton Type="ButtonType.Primary" Icon="plus" OnClick="Create"&gt;New request&lt;/EuiButton&gt;
/// &lt;EuiButton HtmlType="ButtonHtmlType.Submit" Loading="saving"&gt;Save&lt;/EuiButton&gt;
/// </code>
/// Parts for <see cref="EuiComponentBase.ClassNames"/>: root, icon, label, spinner, hold.
/// </summary>
public sealed class EuiButton : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-button";

    /// <summary>Kind of button (older API). Default: <see cref="ButtonType.Default"/>.</summary>
    [Parameter] public ButtonType? Type { get; set; }

    /// <summary>Red version of the type.</summary>
    [Parameter] public bool Danger { get; set; }

    /// <summary>Look; wins over <see cref="Type"/>.</summary>
    [Parameter] public ButtonVariant? Variant { get; set; }

    /// <summary>Color for <see cref="Variant"/>: default, primary, danger, success, warning, or any CSS color such as <c>#7c3aed</c>.</summary>
    [Parameter] public string? Color { get; set; }

    /// <summary>Size. Default: middle, or the provider's size.</summary>
    [Parameter] public EuiSize? Size { get; set; }

    /// <summary>A built-in icon by name, e.g. <c>plus</c>, <c>chevron-down</c>.</summary>
    [Parameter] public string? Icon { get; set; }

    /// <summary>Shape.</summary>
    [Parameter] public ButtonShape? Shape { get; set; }

    /// <summary>Shows a spinner and ignores clicks (a submit button does not submit).</summary>
    [Parameter] public bool Loading { get; set; }

    /// <summary>Disabled.</summary>
    [Parameter] public bool Disabled { get; set; }

    /// <summary>
    /// Why the button is disabled. With <see cref="Disabled"/>, the button stays focusable (aria-disabled),
    /// screen readers read the reason and it shows on hover. Clicks still do nothing.
    /// </summary>
    [Parameter] public string? DisabledReason { get; set; }

    /// <summary>Full width.</summary>
    [Parameter] public bool Block { get; set; }

    /// <summary>Native type of the inner button. Default: <see cref="ButtonHtmlType.Button"/>.</summary>
    [Parameter] public ButtonHtmlType? HtmlType { get; set; }

    /// <summary>
    /// Press and hold before <see cref="OnClick"/> runs, for an action that is hard to undo: a fill grows
    /// across the button while held, letting go early does not click. A number is the duration in ms
    /// (<c>Hold="1000"</c>); <see cref="ButtonHold"/> sets the direction, color, release, text and vibration.
    /// </summary>
    [Parameter] public ButtonHold? Hold { get; set; }

    /// <summary>Holding started.</summary>
    [Parameter] public EventCallback OnHoldStart { get; set; }

    /// <summary>Let go before the end; the percent reached.</summary>
    [Parameter] public EventCallback<int> OnHoldCancel { get; set; }

    /// <summary>The percent (0 to 100) changed while holding or running back.</summary>
    [Parameter] public EventCallback<int> OnHoldProgress { get; set; }

    /// <summary>Renders a link instead of a button.</summary>
    [Parameter] public string? Href { get; set; }

    /// <summary>Link target, e.g. <c>_blank</c>.</summary>
    [Parameter] public string? Target { get; set; }

    /// <summary>Name sent with the form when this submit button is used.</summary>
    [Parameter] public string? Name { get; set; }

    /// <summary>Value sent with the form when this submit button is used.</summary>
    [Parameter] public string? Value { get; set; }

    /// <summary>Accessible name, needed for icon-only buttons.</summary>
    [Parameter] public string? AriaLabel { get; set; }

    /// <summary>Tooltip text.</summary>
    [Parameter] public string? Title { get; set; }

    /// <summary>Clicked (not while <see cref="Loading"/> or <see cref="Disabled"/>).</summary>
    [Parameter] public EventCallback<MouseEventArgs> OnClick { get; set; }

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        a.Add("type", Type);
        a.Add("danger", Danger);
        a.Add("variant", Variant);
        a.Add("color", Color);
        a.Add("size", Size);
        a.Add("icon", Icon);
        a.Add("shape", Shape);
        a.Add("loading", Loading);
        a.Add("disabled", Disabled);
        a.Add("disabled-reason", DisabledReason);
        a.Add("block", Block);
        a.Add("html-type", HtmlType);
        a.AddJson("hold", Hold?.ToJson());
        a.Add("href", Href);
        a.Add("target", Target);
        a.Add("name", Name);
        a.Add("value", Value);
        a.Add("aria-label", AriaLabel);
        a.Add("title", Title);
        a.AddEvent("onclick", OnClick);
        if (OnHoldStart.HasDelegate) AddHandler(a, "euiholdstart", _ => OnHoldStart.InvokeAsync());
        if (OnHoldCancel.HasDelegate) AddHandler(a, "euiholdcancel", e => OnHoldCancel.InvokeAsync(EuiDetail.Int(e.Detail, "percent") ?? 0));
        if (OnHoldProgress.HasDelegate) AddHandler(a, "euiholdprogress", e => OnHoldProgress.InvokeAsync(EuiDetail.Int(e.Detail, "percent") ?? 0));
    }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euiholdstart", "euiholdcancel", "euiholdprogress"];
}

/// <summary>
/// Settings of a press-and-hold <see cref="EuiButton"/>. A number converts to one, as its duration:
/// <c>Hold="1500"</c>.
/// </summary>
public sealed class ButtonHold
{
    /// <summary>How long to hold, in ms. Default: 1000.</summary>
    public int? Duration { get; init; }

    /// <summary>Which way the fill grows. Default: <see cref="HoldDirection.Right"/>.</summary>
    public HoldDirection? Direction { get; init; }

    /// <summary>Fill color, any CSS color. Default: the text color at 25%.</summary>
    public string? Color { get; init; }

    /// <summary>Letting go early. Default: <see cref="HoldRelease.Reset"/>.</summary>
    public HoldRelease? Release { get; init; }

    /// <summary>Label while held; {percent} and {seconds} are filled in, e.g. <c>Hold… {seconds}s</c>.</summary>
    public string? HoldingText { get; init; }

    /// <summary>Short vibration when the hold completes, where the device supports it. Default: true.</summary>
    public bool? Vibrate { get; init; }

    /// <summary>A hold of this many ms.</summary>
    public static implicit operator ButtonHold(int duration) => new() { Duration = duration };

    internal JsonNode ToJson()
    {
        var o = new JsonObject();
        if (Duration is int d) o["duration"] = d;
        if (Direction is HoldDirection dir) o["direction"] = EuiEnum.ToAttribute(dir);
        if (Color is { Length: > 0 } c) o["color"] = c;
        if (Release is HoldRelease r) o["release"] = EuiEnum.ToAttribute(r);
        if (HoldingText is { Length: > 0 } t) o["holdingText"] = t;
        if (Vibrate is bool v) o["vibrate"] = v;
        return o;
    }
}
