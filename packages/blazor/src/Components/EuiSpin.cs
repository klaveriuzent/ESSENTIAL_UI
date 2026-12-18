using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Spin (<c>&lt;eui-spin&gt;</c>): a loading indicator, on its own or covering the content it wraps.
/// <code>
/// &lt;EuiSpin /&gt;
/// &lt;EuiSpin Spinning="loading" Tip="Loading orders" Delay="300"&gt;&lt;EuiTable ... /&gt;&lt;/EuiSpin&gt;
/// &lt;EuiSpin Fullscreen Spinning="saving" Tip="Saving" /&gt;
/// </code>
/// Parts for <see cref="EuiComponentBase.ClassNames"/>: root, indicator, tip, mask, container.
/// </summary>
public sealed class EuiSpin : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-spin";

    /// <summary>Loading. Default: true.</summary>
    [Parameter] public bool Spinning { get; set; } = true;

    /// <summary>Size. Default: <see cref="SpinSize.Default"/>.</summary>
    [Parameter] public SpinSize? Size { get; set; }

    /// <summary>Text below the indicator (when wrapping content or fullscreen); also its screen reader name.</summary>
    [Parameter] public string? Tip { get; set; }

    /// <summary>Milliseconds to wait before showing, so quick loads never flash the spinner.</summary>
    [Parameter] public int? Delay { get; set; }

    /// <summary>A dark layer over the whole page.</summary>
    [Parameter] public bool Fullscreen { get; set; }

    /// <summary>Texts, e.g. <c>{ "loading": "Memuat" }</c>.</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <summary>A custom indicator (rendered as <c>&lt;span slot="indicator"&gt;</c>).</summary>
    [Parameter] public RenderFragment? IndicatorContent { get; set; }

    /// <summary>Any content for the tip (rendered as <c>&lt;span slot="tip"&gt;</c>).</summary>
    [Parameter] public RenderFragment? TipContent { get; set; }

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        if (!Spinning) a.AddState("spinning", false);
        a.Add("size", Size);
        a.Add("tip", Tip);
        a.Add("delay", Delay);
        a.Add("fullscreen", Fullscreen);
        a.AddJson("locale", Locale);
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
        builder.AddContent(0, ChildContent);
        AddSlot(builder, 1, "indicator", IndicatorContent);
        AddSlot(builder, 2, "tip", TipContent);
    }
}
