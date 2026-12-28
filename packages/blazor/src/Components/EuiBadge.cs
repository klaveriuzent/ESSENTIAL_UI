using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Badge (<c>&lt;eui-badge&gt;</c>): a count or dot on the top-right corner of its content, or on its own
/// without content.
/// <code>
/// &lt;EuiBadge Count="5"&gt;&lt;EuiButton Icon="bell" AriaLabel="Notifications" /&gt;&lt;/EuiBadge&gt;
/// &lt;EuiBadge Count="120" OverflowCount="99" /&gt;
/// &lt;EuiBadge CountText="New" Color="success" /&gt;
/// &lt;EuiBadge Dot Color="success"&gt;&lt;span&gt;Approvals&lt;/span&gt;&lt;/EuiBadge&gt;
/// </code>
/// Parts: root, indicator, count, dot. No events.
/// </summary>
public sealed class EuiBadge : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-badge";

    /// <summary>The number to show; hidden at 0 unless <see cref="ShowZero"/>.</summary>
    [Parameter] public int? Count { get; set; }

    /// <summary>A short text instead of a number (e.g. <c>New</c>); wins over <see cref="Count"/>.</summary>
    [Parameter] public string? CountText { get; set; }

    /// <summary>A dot instead of the count.</summary>
    [Parameter] public bool Dot { get; set; }

    /// <summary>Theme or preset name, or any CSS color. Default: danger.</summary>
    [Parameter] public string? Color { get; set; }

    /// <summary>Counts above this show as <c>99+</c>. Default: 99.</summary>
    [Parameter] public int? OverflowCount { get; set; }

    /// <summary>Shows a count of 0.</summary>
    [Parameter] public bool ShowZero { get; set; }

    /// <summary>Tooltip of the count or dot.</summary>
    [Parameter] public string? Title { get; set; }

    /// <summary>What screen readers hear instead of the bare number or dot (e.g. <c>5 unread messages</c>).
    /// Default: the locale text (<c>5 new</c>, <c>New items</c>).</summary>
    [Parameter] public string? Label { get; set; }

    /// <summary>Any content as the count (rendered as <c>&lt;span slot="count"&gt;</c>).</summary>
    [Parameter] public RenderFragment? CountContent { get; set; }

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        if (CountText is not null) a.AddJsonString("count", CountText);
        else a.Add("count", Count);
        a.Add("dot", Dot);
        a.Add("color", Color);
        a.Add("overflow-count", OverflowCount);
        a.Add("show-zero", ShowZero);
        a.Add("title", Title);
        a.Add("label", Label);
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
        builder.AddContent(0, ChildContent);
        AddSlot(builder, 1, "count", CountContent);
    }
}
