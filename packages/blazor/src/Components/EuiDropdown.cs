using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Web;

namespace EssentialUI.Blazor;

/// <summary>
/// Dropdown (<c>&lt;eui-dropdown&gt;</c>): a menu that opens from the content it wraps (hover, click or right click).
/// <code>
/// &lt;EuiDropdown Menu="actions" Trigger="DropdownTrigger.Click" OnSelect="Run"&gt;
///     &lt;EuiButton&gt;Actions&lt;/EuiButton&gt;
/// &lt;/EuiDropdown&gt;
/// @code {
///     DropdownItem[] actions = [new("edit", "Edit") { Icon = "pencil" }, DropdownItem.Divider(), new("delete", "Delete") { Danger = true }];
///     void Run(DropdownSelectEventArgs e) { /* e.Key, e.KeyPath, e.Item */ }
/// }
/// </code>
/// Without <see cref="EuiDropdownBase.OpenChanged"/> the menu opens and closes by itself; with <c>@bind-Open</c> the
/// bound value alone decides. <see cref="EuiDropdownBase.Selectable"/> / <see cref="EuiDropdownBase.Multiple"/> keep picked
/// items highlighted (<c>@bind-SelectedKeys</c>). Keyboard: arrows, Home / End, typing, Enter / Space,
/// ArrowRight / ArrowLeft for submenus, Esc (focus goes back to the trigger).
/// Parts for <see cref="EuiComponentBase.ClassNames"/>: root, popup, arrow, menu, item, label, extra, divider, group, group-title.
/// </summary>
public sealed class EuiDropdown : EuiDropdownBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-dropdown";
}

/// <summary>
/// Dropdown button (<c>&lt;eui-dropdown-button&gt;</c>): a split button, the main action
/// (<see cref="EuiComponentBase.ChildContent"/>, <see cref="OnClick"/>) with an arrow button that opens the menu.
/// <code>
/// &lt;EuiDropdownButton Type="ButtonType.Primary" Menu="more" OnClick="Approve" OnSelect="Run"&gt;Approve&lt;/EuiDropdownButton&gt;
/// </code>
/// Trigger defaults to click, placement to bottom right. <see cref="EuiComponentBase.Class"/> / <see cref="EuiComponentBase.Style"/>
/// go to the button group, <see cref="EuiComponentBase.ClassNames"/> to the menu parts.
/// </summary>
public sealed class EuiDropdownButton : EuiDropdownBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-dropdown-button";

    /// <summary>Kind of both buttons. Default: <see cref="ButtonType.Default"/>.</summary>
    [Parameter] public ButtonType? Type { get; set; }

    /// <summary>Red buttons.</summary>
    [Parameter] public bool Danger { get; set; }

    /// <summary>Size. Default: middle, or the provider's size.</summary>
    [Parameter] public EuiSize? Size { get; set; }

    /// <summary>A spinner on the main button; its clicks are ignored.</summary>
    [Parameter] public bool Loading { get; set; }

    /// <summary>Built-in icon name of the arrow button. Default: <c>chevron-down</c>.</summary>
    [Parameter] public string? Icon { get; set; }

    /// <summary>Texts: <c>{ "more": "..." }</c>, the arrow button's accessible name.</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <summary>The main button was clicked (not the arrow, not the menu).</summary>
    [Parameter] public EventCallback<MouseEventArgs> OnClick { get; set; }

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        base.AddAttributes(a);
        a.Add("type", Type);
        a.Add("danger", Danger);
        a.Add("size", Size);
        a.Add("loading", Loading);
        a.Add("icon", Icon);
        a.AddJson("locale", Locale);
        a.AddEvent("onclick", OnClick);
    }
}

/// <summary>What <see cref="EuiDropdown"/> and <see cref="EuiDropdownButton"/> share: the menu, how it opens, selection and the events.</summary>
public abstract class EuiDropdownBase : EuiComponentBase
{
    private protected EuiDropdownBase() { }

    /// <summary>The menu items (<see cref="DropdownItem.Divider"/> and <see cref="DropdownItem.Group"/> for lines and titled groups).</summary>
    [Parameter] public IReadOnlyList<DropdownItem>? Menu { get; set; }

    /// <summary>How the menu opens.</summary>
    [Parameter] public DropdownTrigger? Trigger { get; set; }

    /// <summary>Where the menu sits.</summary>
    [Parameter] public DropdownPlacement? Placement { get; set; }

    /// <summary>A small pointer to the trigger.</summary>
    [Parameter] public bool Arrow { get; set; }

    /// <summary>Open state; with <c>@bind-Open</c> the bound value alone decides.</summary>
    [Parameter] public bool Open { get; set; }

    /// <summary>The menu asked to open or close: the new value (for <c>@bind-Open</c>).</summary>
    [Parameter] public EventCallback<bool> OpenChanged { get; set; }

    /// <summary>The menu never opens.</summary>
    [Parameter] public bool Disabled { get; set; }

    /// <summary>The picked item stays highlighted.</summary>
    [Parameter] public bool Selectable { get; set; }

    /// <summary>Several items stay highlighted; picking one again removes it.</summary>
    [Parameter] public bool Multiple { get; set; }

    /// <summary>The highlighted keys; with <c>@bind-SelectedKeys</c> the bound value alone decides.</summary>
    [Parameter] public IReadOnlyList<string>? SelectedKeys { get; set; }

    /// <summary>The highlighted keys changed (for <c>@bind-SelectedKeys</c>).</summary>
    [Parameter] public EventCallback<IReadOnlyList<string>> SelectedKeysChanged { get; set; }

    /// <summary>The first highlighted keys (uncontrolled).</summary>
    [Parameter] public IReadOnlyList<string>? DefaultSelectedKeys { get; set; }

    /// <summary>Picking an item does not close the menu.</summary>
    [Parameter] public bool KeepOpen { get; set; }

    /// <summary>Classes on the popup (alias of the popup part).</summary>
    [Parameter] public string? PopupClassName { get; set; }

    /// <summary>An item was picked: its key, the key path and the item of <see cref="Menu"/>.</summary>
    [Parameter] public EventCallback<DropdownSelectEventArgs> OnSelect { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euiselect", "euiopenchange"];

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        if (Menu is not null)
        {
            var list = new JsonArray();
            foreach (var item in Menu) list.Add((JsonNode)item.ToJson());
            a.AddJson("menu", list);
        }
        a.Add("trigger", Trigger);
        a.Add("placement", Placement);
        a.Add("arrow", Arrow);
        // bound: always written, so the element is controlled; one-way: only true forces it open
        if (OpenChanged.HasDelegate) a.AddState("open", Open);
        else a.Add("open", Open);
        a.Add("disabled", Disabled);
        a.Add("selectable", Selectable);
        a.Add("multiple", Multiple);
        if (SelectedKeys is not null || SelectedKeysChanged.HasDelegate) a.AddJson("selected-keys", SelectedKeys ?? []);
        a.AddJson("default-selected-keys", DefaultSelectedKeys);
        a.Add("keep-open", KeepOpen);
        a.Add("popup-class-name", PopupClassName);
        if (OpenChanged.HasDelegate)
            AddHandler(a, "euiopenchange", e => EuiDetail.Bool(e.Detail, "open") is bool v && v != Open ? OpenChanged.InvokeAsync(v) : Task.CompletedTask);
        if (OnSelect.HasDelegate || SelectedKeysChanged.HasDelegate) AddHandler(a, "euiselect", HandleSelect);
    }

    private async Task HandleSelect(EuiEventArgs e)
    {
        if (EuiDetail.Str(e.Detail, "key") is not { } key) return;
        var path = EuiDetail.TryGet(e.Detail, "keyPath", out var p) ? EuiDetail.Strings(p) : [key];
        var keys = EuiDetail.TryGet(e.Detail, "selectedKeys", out var k) ? EuiDetail.Strings(k) : [];
        if ((Selectable || Multiple) && SelectedKeysChanged.HasDelegate) await SelectedKeysChanged.InvokeAsync(keys);
        if (OnSelect.HasDelegate)
            await OnSelect.InvokeAsync(new DropdownSelectEventArgs(key, path, keys, EuiDetail.Bool(e.Detail, "selected") ?? false, Find(Menu, path)));
    }

    // the item of the server's own Menu at this key path (top level last), never the browser's copy
    private static DropdownItem? Find(IReadOnlyList<DropdownItem>? items, IReadOnlyList<string> path)
    {
        for (var i = path.Count - 1; i >= 0 && items is not null; i--)
        {
            DropdownItem? found = null;
            foreach (var item in items)
            {
                if (item.IsDivider) continue;
                // the items of a group sit on the same level
                IReadOnlyList<DropdownItem> candidates = item.IsGroup ? item.Children ?? [] : [item];
                foreach (var c in candidates)
                    if (!c.IsDivider && !c.IsGroup && string.Equals(c.Key, path[i], StringComparison.Ordinal)) found ??= c;
            }
            if (found is null) return null;
            if (i == 0) return found;
            items = found.Children;
        }
        return null;
    }
}

/// <summary>
/// An item of a dropdown menu: a clickable item (a submenu when it has <see cref="Children"/>), a line
/// (<see cref="Divider"/>) or a titled group (<see cref="Group"/>).
/// </summary>
/// <param name="Key">Unique key, sent back by <see cref="EuiDropdownBase.OnSelect"/>.</param>
/// <param name="Label">The text shown.</param>
public sealed record DropdownItem(string Key, string? Label = null)
{
    /// <summary>A built-in icon name, e.g. <c>pencil</c>.</summary>
    public string? Icon { get; init; }

    /// <summary>Small text on the right, e.g. a shortcut.</summary>
    public string? Extra { get; init; }

    /// <summary>Cannot be picked.</summary>
    public bool Disabled { get; init; }

    /// <summary>Why a disabled item cannot be picked: small text under it, also read by screen readers.</summary>
    public string? DisabledReason { get; init; }

    /// <summary>Red text, for actions that delete or cannot be undone.</summary>
    public bool Danger { get; init; }

    /// <summary>A submenu (or, for a group, its items).</summary>
    public IReadOnlyList<DropdownItem>? Children { get; init; }

    /// <summary>A line between items.</summary>
    public bool IsDivider { get; init; }

    /// <summary>A titled group of <see cref="Children"/>.</summary>
    public bool IsGroup { get; init; }

    /// <summary>A line between items.</summary>
    public static DropdownItem Divider() => new("") { IsDivider = true };

    /// <summary>Items under a title.</summary>
    public static DropdownItem Group(string label, IReadOnlyList<DropdownItem> items) => new("", label) { IsGroup = true, Children = items };

    /// <summary>The item as the JSON the element reads.</summary>
    public JsonObject ToJson()
    {
        if (IsDivider) return new JsonObject { ["type"] = "divider" };
        var o = new JsonObject();
        if (IsGroup) o["type"] = "group";
        else o["key"] = Key;
        if (Label is not null) o["label"] = Label;
        if (!IsGroup)
        {
            if (Icon is not null) o["icon"] = Icon;
            if (Extra is not null) o["extra"] = Extra;
            if (Danger) o["danger"] = true;
            if (Disabled) o["disabled"] = true;
            if (Disabled && !string.IsNullOrEmpty(DisabledReason)) o["disabledReason"] = DisabledReason;
        }
        if (Children is { Count: > 0 })
        {
            var list = new JsonArray();
            foreach (var c in Children) list.Add((JsonNode)c.ToJson());
            o["children"] = list;
        }
        return o;
    }
}

/// <summary>A dropdown item was picked.</summary>
/// <param name="Key">The item's key.</param>
/// <param name="KeyPath">Keys from the item up to the top level (the submenus around it).</param>
/// <param name="SelectedKeys">The highlighted keys after the pick (unchanged when the menu is not selectable).</param>
/// <param name="Selected">The item is highlighted now.</param>
/// <param name="Item">The matching item of the component's own <c>Menu</c>, found on the server.</param>
public sealed record DropdownSelectEventArgs(string Key, IReadOnlyList<string> KeyPath, IReadOnlyList<string> SelectedKeys, bool Selected, DropdownItem? Item);
