using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;

namespace EssentialUI.Blazor;

/// <summary>A page or page size the user chose in <see cref="EuiPagination"/>.</summary>
/// <param name="Current">The page (1-based).</param>
/// <param name="PageSize">Items per page.</param>
public sealed record PaginationChangeEventArgs(int Current, int PageSize);

/// <summary>
/// Pagination (<c>&lt;eui-pagination&gt;</c>): page buttons, with an optional page size select and
/// "Go to" field. Use <c>@bind-Current</c> (and <c>@bind-PageSize</c>).
/// <code>
/// &lt;EuiPagination @bind-Current="page" @bind-PageSize="size" Total="230" ShowSizeChanger ShowQuickJumper /&gt;
/// </code>
/// With <see cref="CurrentChanged"/> or <see cref="PageSizeChanged"/> bound the element does not move by
/// itself: the bound values drive it. Without them it moves on its own, and a new
/// <see cref="Current"/> value moves it there.
/// <see cref="ShowTotalTemplate"/> (filled in by the element) or <see cref="ShowTotal"/> (run in .NET) shows the item count.
/// Not available: itemRender (it replaces buttons the element makes in the browser, page by page).
/// Parts: root, total, prev, next, item, item-active, jump, simple, page-of, size-changer, quick-jumper.
/// </summary>
public sealed class EuiPagination : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-pagination";

    /// <summary>The page (1-based). Default: 1.</summary>
    [Parameter] public int Current { get; set; } = 1;

    /// <summary>The user chose a page: the new value (for <c>@bind-Current</c>).</summary>
    [Parameter] public EventCallback<int> CurrentChanged { get; set; }

    /// <summary>Items per page. Default: 10.</summary>
    [Parameter] public int PageSize { get; set; } = 10;

    /// <summary>The user chose a page size: the new value (for <c>@bind-PageSize</c>).</summary>
    [Parameter] public EventCallback<int> PageSizeChanged { get; set; }

    /// <summary>Number of items.</summary>
    [Parameter] public int Total { get; set; }

    /// <summary>Page size select; null shows it when there are more than 50 items.</summary>
    [Parameter] public bool? ShowSizeChanger { get; set; }

    /// <summary>Page size choices. Default: 10, 20, 50, 100.</summary>
    [Parameter] public IReadOnlyList<int>? PageSizeOptions { get; set; }

    /// <summary>A "Go to" field.</summary>
    [Parameter] public bool ShowQuickJumper { get; set; }

    /// <summary>The compact "&lt; 3 / 12 &gt;" form.</summary>
    [Parameter] public bool Simple { get; set; }

    /// <summary>Look.</summary>
    [Parameter] public PaginationVariant? Variant { get; set; }

    /// <summary>Size.</summary>
    [Parameter] public PaginationSize? Size { get; set; }

    /// <summary>Horizontal place. Default: end.</summary>
    [Parameter] public PaginationAlign? Align { get; set; }

    /// <summary>Hidden when there is only one page.</summary>
    [Parameter] public bool HideOnSinglePage { get; set; }

    /// <summary>Disabled.</summary>
    [Parameter] public bool Disabled { get; set; }

    /// <summary>The item count text as a template: <c>{from}</c>, <c>{to}</c> and <c>{total}</c> are filled in, e.g. <c>"{from}-{to} of {total} items"</c>; <c>"true"</c> uses the locale's text ("1–10 of 230").</summary>
    [Parameter] public string? ShowTotalTemplate { get; set; }

    /// <summary>
    /// The item count text, made in .NET from the total and the range shown (1-based, inclusive), e.g.
    /// <c>(total, range) =&gt; $"{range.From}-{range.To} of {total}"</c>. Wins over <see cref="ShowTotalTemplate"/>.
    /// </summary>
    [Parameter] public Func<int, (int From, int To), string>? ShowTotal { get; set; }

    /// <summary>Texts, e.g. <c>{ "jumpTo": "Ke", "itemsPerPage": "/ halaman" }</c>.</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <summary>A page or page size was chosen.</summary>
    [Parameter] public EventCallback<PaginationChangeEventArgs> OnChange { get; set; }

    /// <summary>The page size select changed (<see cref="OnChange"/> follows).</summary>
    [Parameter] public EventCallback<PaginationChangeEventArgs> OnShowSizeChange { get; set; }

    private bool Bound => CurrentChanged.HasDelegate || PageSizeChanged.HasDelegate;

    // the page and size the element moved to by itself (not bound), for ShowTotal; null: the parameters
    private int? _page;
    private int? _size;
    private int _seenCurrent = int.MinValue;
    private int _seenSize = int.MinValue;

    /// <inheritdoc />
    protected override void OnParametersSet()
    {
        if (Current != _seenCurrent) (_seenCurrent, _page) = (Current, null);
        if (PageSize != _seenSize) (_seenSize, _size) = (PageSize, null);
    }

    /// <summary>The text of <see cref="ShowTotal"/> for the page shown.</summary>
    private string? TotalText()
    {
        if (ShowTotal is null) return null;
        var size = Math.Max(1, _size ?? PageSize);
        var count = Math.Max(1, (Total + size - 1) / size);
        var page = Math.Clamp(_page ?? Current, 1, count);
        var from = Total == 0 ? 0 : (page - 1) * size + 1;
        return ShowTotal(Total, (from, Math.Min(page * size, Total)));
    }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euichange", "euishowsizechange"];

    /// <inheritdoc />
    protected override IEnumerable<string> PreventDefaultEvents => Bound ? ["euichange"] : [];

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        a.Add("current", Current);
        a.Add("page-size", PageSize);
        a.Add("total", Total);
        a.AddState("show-size-changer", ShowSizeChanger);
        if (PageSizeOptions is not null)
        {
            var list = new JsonArray();
            foreach (var n in PageSizeOptions) list.Add((JsonNode)JsonValue.Create(n));
            a.AddJson("page-size-options", list);
        }
        a.Add("show-quick-jumper", ShowQuickJumper);
        a.Add("simple", Simple);
        a.Add("variant", Variant);
        a.Add("size", Size);
        a.Add("align", Align);
        a.Add("hide-on-single-page", HideOnSinglePage);
        a.Add("disabled", Disabled);
        a.AddJson("locale", Locale);
        a.Add("show-total", TotalText() ?? ShowTotalTemplate);
        if (Bound || OnChange.HasDelegate || ShowTotal is not null) AddHandler(a, "euichange", HandleChange);
        if (OnShowSizeChange.HasDelegate)
            AddHandler(a, "euishowsizechange", e => Read(e) is { } args ? OnShowSizeChange.InvokeAsync(args) : Task.CompletedTask);
    }

    private static PaginationChangeEventArgs? Read(EuiEventArgs e) =>
        EuiDetail.Int(e.Detail, "current") is int c && EuiDetail.Int(e.Detail, "pageSize") is int s ? new(c, s) : null;

    private async Task HandleChange(EuiEventArgs e)
    {
        if (Read(e) is not { } args) return;
        if (!Bound) (_page, _size) = (args.Current, args.PageSize);
        if (args.PageSize != PageSize) await PageSizeChanged.InvokeAsync(args.PageSize);
        if (args.Current != Current) await CurrentChanged.InvokeAsync(args.Current);
        await OnChange.InvokeAsync(args);
    }
}
