using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Popover (<c>&lt;eui-popover&gt;</c>): a card-like bubble with a title and content next to the content it wraps.
/// <code>
/// &lt;EuiPopover Title="PR-0012" Trigger="PopoverTrigger.Click" @bind-Open="details"&gt;
///     &lt;Content&gt;Office chairs, 12 units &lt;a href="/requests/12"&gt;Open&lt;/a&gt;&lt;/Content&gt;
///     &lt;ChildContent&gt;&lt;EuiButton&gt;Details&lt;/EuiButton&gt;&lt;/ChildContent&gt;
/// &lt;/EuiPopover&gt;
/// </code>
/// Without <see cref="OpenChanged"/> the element opens and closes by itself (<see cref="Open"/> true
/// keeps it open). With <c>@bind-Open</c> the bound value alone decides. The bubble renders into
/// &lt;body&gt; and closes on Esc (and, for a click trigger, a click outside); opened by a click with
/// focusable content it is a dialog that takes focus and gives it back when it closes. Tab from the open
/// trigger reaches the bubble; use a click trigger for links or buttons inside (hover only warns in development).
/// Parts for <see cref="EuiComponentBase.ClassNames"/>: root (the bubble), arrow, title, content.
/// </summary>
public sealed class EuiPopover : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-popover";

    /// <summary>The title as text.</summary>
    [Parameter] public string? Title { get; set; }

    /// <summary>Any title content (rendered as <c>&lt;span slot="title"&gt;</c>).</summary>
    [Parameter] public RenderFragment? TitleContent { get; set; }

    /// <summary>The content of the bubble (rendered as <c>&lt;div slot="content"&gt;</c>). No title and no content: nothing shows.</summary>
    [Parameter] public RenderFragment? Content { get; set; }

    /// <summary>Where the bubble shows. Default: <see cref="TooltipPlacement.Top"/>.</summary>
    [Parameter] public TooltipPlacement? Placement { get; set; }

    /// <summary>How it opens. Default: <see cref="PopoverTrigger.Hover"/> (also on keyboard focus).</summary>
    [Parameter] public PopoverTrigger? Trigger { get; set; }

    /// <summary>Open state; with <c>@bind-Open</c> the bound value alone decides.</summary>
    [Parameter] public bool Open { get; set; }

    /// <summary>The popover asked to open or close: the new value (for <c>@bind-Open</c>).</summary>
    [Parameter] public EventCallback<bool> OpenChanged { get; set; }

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
        AddSlot(builder, 2, "content", Content, "div");
    }
}
