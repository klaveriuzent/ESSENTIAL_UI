using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Breadcrumb (<c>&lt;eui-breadcrumb&gt;</c>): where the page sits in the app. The links are plain
/// <c>&lt;a href&gt;</c>, so Blazor's router handles app-relative hrefs as usual.
/// <code>
/// &lt;EuiBreadcrumb Items="trail" /&gt;
/// @code {
///     BreadcrumbItem[] trail = [new("Home") { Href = "/", Icon = "house" }, new("Purchasing") { Href = "purchasing" }, new("PR-2026-0012")];
/// }
/// </code>
/// With <see cref="OnNavigate"/> bound the browser does not follow the link: the app decides (e.g.
/// <c>Nav.NavigateTo(e.Href)</c>). An item with a <see cref="BreadcrumbItem.Menu"/> opens a dropdown
/// of sibling pages; <see cref="OnMenuSelect"/> gets the pick. The last item is the current page
/// (<c>aria-current="page"</c>). Parts: root, list, item, link, current, text, separator.
/// </summary>
public sealed class EuiBreadcrumb : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-breadcrumb";

    /// <summary>The trail; the last item is the current page.</summary>
    [Parameter] public IReadOnlyList<BreadcrumbItem>? Items { get; set; }

    /// <summary>The divider text, e.g. "/". Default: a small chevron.</summary>
    [Parameter] public string? Separator { get; set; }

    /// <summary>Longest trail shown: beyond it the middle items fold into a "…" button that shows them again (the first item and the last <c>MaxItems - 1</c> stay). Default: no limit.</summary>
    [Parameter] public int? MaxItems { get; set; }

    /// <summary>Texts, e.g. <c>{ "label": "Jejak navigasi" }</c> (the nav's accessible name; also <c>menu</c>, <c>expand</c>).</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <summary>A link was clicked (not with a modifier key). When bound, the browser does not follow it.</summary>
    [Parameter] public EventCallback<BreadcrumbNavigateEventArgs> OnNavigate { get; set; }

    /// <summary>An entry of an item's menu was picked.</summary>
    [Parameter] public EventCallback<BreadcrumbMenuSelectEventArgs> OnMenuSelect { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euinavigate", "euiselect"];

    /// <inheritdoc />
    protected override IEnumerable<string> PreventDefaultEvents => OnNavigate.HasDelegate ? ["euinavigate"] : [];

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        if (Items is { Count: > 0 })
        {
            var items = new JsonArray();
            foreach (var item in Items) items.Add((JsonNode)item.ToJson());
            a.AddJson("items", items);
        }
        a.Add("separator", Separator);
        a.Add("max-items", MaxItems);
        a.AddJson("locale", Locale);
        if (OnNavigate.HasDelegate)
        {
            AddHandler(a, "euinavigate", e => OnNavigate.InvokeAsync(new BreadcrumbNavigateEventArgs(
                EuiDetail.Str(e.Detail, "href") ?? "", EuiDetail.Int(e.Detail, "index") ?? -1, EuiDetail.Str(e.Detail, "key"), EuiDetail.Str(e.Detail, "title") ?? "")));
        }
        if (OnMenuSelect.HasDelegate)
        {
            AddHandler(a, "euiselect", e =>
            {
                var path = EuiDetail.TryGet(e.Detail, "keyPath", out var p) ? EuiDetail.Strings(p) : [];
                return OnMenuSelect.InvokeAsync(new BreadcrumbMenuSelectEventArgs(EuiDetail.Int(e.Detail, "index") ?? -1, EuiDetail.Str(e.Detail, "key") ?? "", path));
            });
        }
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
    }
}

/// <summary>One item of <see cref="EuiBreadcrumb"/>.</summary>
/// <param name="Title">The text.</param>
public sealed record BreadcrumbItem(string Title)
{
    /// <summary>Link URL; the last item is never a link.</summary>
    public string? Href { get; init; }

    /// <summary>Path segment, joined with the ones before it into <c>#/a/b</c> when there is no <see cref="Href"/>.</summary>
    public string? Path { get; init; }

    /// <summary>A built-in icon name before the title, e.g. "house".</summary>
    public string? Icon { get; init; }

    /// <summary>Unique key, sent back by the events.</summary>
    public string? Key { get; init; }

    /// <summary>This item's divider text.</summary>
    public string? Separator { get; init; }

    /// <summary>Extra classes on this item.</summary>
    public string? Class { get; init; }

    /// <summary>A menu of sibling pages: the title opens it, or a chevron button next to the link when there is an <see cref="Href"/>.</summary>
    public IReadOnlyList<DropdownItem>? Menu { get; init; }

    /// <summary>The item as the JSON the element reads.</summary>
    public JsonObject ToJson()
    {
        var o = new JsonObject { ["title"] = Title };
        if (Href is not null) o["href"] = Href;
        if (Path is not null) o["path"] = Path;
        if (Icon is not null) o["icon"] = Icon;
        if (Key is not null) o["key"] = Key;
        if (Separator is not null) o["separator"] = Separator;
        if (Class is not null) o["className"] = Class;
        if (Menu is { Count: > 0 })
        {
            var list = new JsonArray();
            foreach (var m in Menu) list.Add((JsonNode)m.ToJson());
            o["menu"] = list;
        }
        return o;
    }
}

/// <summary>A link of an <see cref="EuiBreadcrumb"/> was clicked.</summary>
/// <param name="Href">The link.</param>
/// <param name="Index">The item's position.</param>
/// <param name="Key">The item's key, when it has one.</param>
/// <param name="Title">The item's text.</param>
public sealed record BreadcrumbNavigateEventArgs(string Href, int Index, string? Key, string Title);

/// <summary>An entry of a breadcrumb item's menu was picked.</summary>
/// <param name="Index">The breadcrumb item whose menu it was.</param>
/// <param name="Key">The menu entry's key.</param>
/// <param name="KeyPath">Keys from the entry up to the top of the menu.</param>
public sealed record BreadcrumbMenuSelectEventArgs(int Index, string Key, IReadOnlyList<string> KeyPath);
