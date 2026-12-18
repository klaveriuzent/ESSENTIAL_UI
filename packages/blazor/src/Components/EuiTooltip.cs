using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Tooltip (<c>&lt;eui-tooltip&gt;</c>): a small hint shown on hover / keyboard focus of the content it wraps.
/// <code>
/// &lt;EuiTooltip Title="Approve this request"&gt;&lt;EuiButton Type="ButtonType.Primary"&gt;Approve&lt;/EuiButton&gt;&lt;/EuiTooltip&gt;
/// &lt;EuiTooltip Placement="TooltipPlacement.Bottom" Color="danger" @bind-Open="hint"&gt;
///     &lt;TitleContent&gt;Budget &lt;b&gt;92%&lt;/b&gt; used&lt;/TitleContent&gt;
///     &lt;ChildContent&gt;&lt;span&gt;Budget&lt;/span&gt;&lt;/ChildContent&gt;
/// &lt;/EuiTooltip&gt;
/// </code>
/// Without <see cref="OpenChanged"/> the element opens and closes by itself (<see cref="Open"/> true
/// keeps it open). With <c>@bind-Open</c> the bound value alone decides. The bubble renders into
/// &lt;body&gt;, links the wrapped element with aria-describedby and closes on Esc.
/// Parts for <see cref="EuiComponentBase.ClassNames"/>: root (the bubble), arrow.
/// </summary>
public sealed class EuiTooltip : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-tooltip";

    /// <summary>The hint as text; empty = no tooltip (unless <see cref="TitleContent"/> is given).</summary>
    [Parameter] public string? Title { get; set; }

    /// <summary>Any content for the hint (rendered as <c>&lt;span slot="title"&gt;</c>).</summary>
    [Parameter] public RenderFragment? TitleContent { get; set; }

    /// <summary>Where the hint shows. Default: <see cref="TooltipPlacement.Top"/>.</summary>
    [Parameter] public TooltipPlacement? Placement { get; set; }

    /// <summary>How it opens. Default: <see cref="TooltipTrigger.Hover"/> (also on keyboard focus).</summary>
    [Parameter] public TooltipTrigger? Trigger { get; set; }

    /// <summary>Open state; with <c>@bind-Open</c> the bound value alone decides.</summary>
    [Parameter] public bool Open { get; set; }

    /// <summary>The tooltip asked to open or close: the new value (for <c>@bind-Open</c>).</summary>
    [Parameter] public EventCallback<bool> OpenChanged { get; set; }

    /// <summary>Theme color name (primary, success, danger, warning, info, secondary) or any CSS color.</summary>
    [Parameter] public string? Color { get; set; }

    /// <summary>Shows the arrow; null keeps the default (true).</summary>
    [Parameter] public bool? Arrow { get; set; }

    /// <summary>Seconds before it opens on hover. Default 0.1.</summary>
    [Parameter] public double? MouseEnterDelay { get; set; }

    /// <summary>Seconds before it closes when the pointer leaves. Default 0.1.</summary>
    [Parameter] public double? MouseLeaveDelay { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euiopenchange"];

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        a.Add("title", Title);
        a.Add("placement", Placement);
        a.Add("trigger", Trigger);
        // bound: always written, so the element is controlled; one-way: only true forces it open
        if (OpenChanged.HasDelegate) a.AddState("open", Open);
        else a.Add("open", Open);
        a.Add("color", Color);
        a.AddState("arrow", Arrow);
        a.Add("mouse-enter-delay", MouseEnterDelay);
        a.Add("mouse-leave-delay", MouseLeaveDelay);
        if (OpenChanged.HasDelegate)
            AddHandler(a, "euiopenchange", e => EuiDetail.Bool(e.Detail, "open") is bool v && v != Open ? OpenChanged.InvokeAsync(v) : Task.CompletedTask);
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
        builder.AddContent(0, ChildContent);
        AddSlot(builder, 1, "title", TitleContent);
    }
}
