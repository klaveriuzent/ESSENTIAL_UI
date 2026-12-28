using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Background (<c>&lt;eui-background&gt;</c>): a decorative background behind its content: a dot, grid, line,
/// plus or wave pattern, stars, a gradient, a glow from the top (spotlight), soft color spots (mesh) or
/// slowly moving blurred spots (aurora).
/// <code>
/// &lt;EuiBackground Variant="BackgroundVariant.Grid" Fade="BackgroundFade.Edges" class="block min-h-64 rounded-lg"&gt;
///     &lt;h2&gt;Purchasing portal&lt;/h2&gt;
/// &lt;/EuiBackground&gt;
/// &lt;EuiBackground Variant="BackgroundVariant.Aurora" Animated Grain Colors="[&quot;primary&quot;, &quot;purple&quot;]" /&gt;
/// </code>
/// Plain CSS only: nothing is loaded, the layers ignore the mouse and are hidden from screen readers,
/// movement stops when the OS asks for reduced motion, and colors that are not plain colors are ignored.
/// Movement next to content needs a visible pause button on the page: bind it to <see cref="Paused"/>.
/// The layers clip to the root's corners; the root does not clip. Hidden in forced colors and in print.
/// Parts: root, layer, paint, grain, scrim. No events.
/// </summary>
public sealed class EuiBackground : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-background";

    /// <summary>Kind of background. Default: dots.</summary>
    [Parameter] public BackgroundVariant? Variant { get; set; }

    /// <summary>Theme names (primary, info, ...), preset names (blue, purple, ...) or CSS colors.</summary>
    [Parameter] public IReadOnlyList<string>? Colors { get; set; }

    /// <summary>Pattern spacing in px (dots, grid, lines, plus, waves, stars). Default: 20 (lines 12, plus 24, stars 240).</summary>
    [Parameter] public double? Size { get; set; }

    /// <summary>Strength of the background, 0 to 1. Default: 1; a colored pattern 0.5; spotlight 0.45; mesh 0.6; aurora 0.5.</summary>
    [Parameter] public double? Opacity { get; set; }

    /// <summary>Where the background fades out. Default: none.</summary>
    [Parameter] public BackgroundFade? Fade { get; set; }

    /// <summary>Fine noise over the colors.</summary>
    [Parameter] public bool Grain { get; set; }

    /// <summary>Strength of the grain, 0 to 1 (turns it on). Default: 0.35.</summary>
    [Parameter] public double? GrainStrength { get; set; }

    /// <summary>Slow movement (stars twinkle, gradient, spotlight, mesh, aurora). Stops when the OS asks for reduced motion.</summary>
    [Parameter] public bool Animated { get; set; }

    /// <summary>Holds the movement where it is; turning it off goes on from there. Bind it to a pause button.</summary>
    [Parameter] public bool Paused { get; set; }

    /// <summary>A dark veil above the colors so light text on it stays readable.</summary>
    [Parameter] public bool Scrim { get; set; }

    /// <summary>Strength of the scrim, 0 to 1 (turns it on). Default: 0.4.</summary>
    [Parameter] public double? ScrimStrength { get; set; }

    /// <summary>Speed of the movement; 2 = twice as fast. Default: 1.</summary>
    [Parameter] public double? Speed { get; set; }

    /// <summary>Direction in degrees (gradient, lines). Default: 135 (lines 45).</summary>
    [Parameter] public double? Angle { get; set; }

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        a.Add("variant", Variant);
        if (Colors is { Count: > 0 }) a.AddJson("colors", Colors);
        a.Add("size", Size);
        a.Add("opacity", Opacity);
        a.Add("fade", Fade);
        if (GrainStrength is double g) a.Add("grain", g);
        else a.Add("grain", Grain);
        a.Add("animated", Animated);
        a.Add("paused", Paused);
        if (ScrimStrength is double s) a.Add("scrim", s);
        else a.Add("scrim", Scrim);
        a.Add("speed", Speed);
        a.Add("angle", Angle);
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder) => builder.AddContent(0, ChildContent);
}
