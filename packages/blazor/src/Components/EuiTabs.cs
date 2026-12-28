using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Tabs (<c>&lt;eui-tabs&gt;</c>). The tab bar comes from <see cref="Items"/>; the panel content of each
/// tab is an <see cref="EuiTabPane"/> with the same key inside the component (it renders
/// <c>&lt;div slot="key"&gt;</c>). Every panel is in the page (inactive ones are hidden), so fields keep
/// their values and are posted with their form, also on statically rendered pages.
/// <code>
/// &lt;EuiTabs Items="tabs" @bind-ActiveKey="active"&gt;
///     &lt;EuiTabPane Key="general"&gt;Requester, cost center, ...&lt;/EuiTabPane&gt;
///     &lt;EuiTabPane Key="items"&gt;Office chairs, printer toner, ...&lt;/EuiTabPane&gt;
///     &lt;Extra&gt;&lt;EuiButton Size="EuiSize.Small"&gt;Export&lt;/EuiButton&gt;&lt;/Extra&gt;
/// &lt;/EuiTabs&gt;
/// @code {
///     string active = "general";
///     TabItem[] tabs = [new("general", "General"), new("items", "Items") { Icon = "list" }];
/// }
/// </code>
/// With <see cref="ActiveKey"/> set the tabs are controlled: they show that key and report clicks
/// through <see cref="ActiveKeyChanged"/>. Item keys named <c>extra</c>, <c>extra-left</c> or
/// <c>extra-right</c> are not available (they are slot names).
/// Parts: root, nav, list, item, tab, indicator, extra, add, remove, panels, panel.
/// </summary>
public sealed class EuiTabs : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-tabs";

    /// <summary>The tabs, in order.</summary>
    [Parameter, EditorRequired] public IReadOnlyList<TabItem>? Items { get; set; }

    /// <summary>The active tab (controlled). Null: the tabs keep their own state.</summary>
    [Parameter] public string? ActiveKey { get; set; }

    /// <summary>Another tab was chosen: its key (for <c>@bind-ActiveKey</c>).</summary>
    [Parameter] public EventCallback<string> ActiveKeyChanged { get; set; }

    /// <summary>The first active tab (uncontrolled). Default: the first enabled item.</summary>
    [Parameter] public string? DefaultActiveKey { get; set; }

    /// <summary>Look of the tab bar. Default: <see cref="TabsType.Pills"/>.</summary>
    [Parameter] public TabsType? Type { get; set; }

    /// <summary>Size. Default: middle.</summary>
    [Parameter] public EuiSize? Size { get; set; }

    /// <summary>Side of the tab bar. Default: top.</summary>
    [Parameter] public TabPosition? TabPosition { get; set; }

    /// <summary>Centers the tabs.</summary>
    [Parameter] public bool Centered { get; set; }

    /// <summary>Hides the + button of <see cref="TabsType.EditableCard"/>.</summary>
    [Parameter] public bool HideAdd { get; set; }

    /// <summary>Takes the content of inactive panels out of the page (it is kept, with what was typed, and comes back when its tab is chosen again).</summary>
    [Parameter] public bool DestroyOnHidden { get; set; }

    /// <summary>The active-tab indicator: size, alignment, or hidden.</summary>
    [Parameter] public TabsIndicator? Indicator { get; set; }

    /// <summary>Texts, e.g. <c>{ "add": "Tambah", "close": "Tutup", "tab": "Tab", "scrollBack": "...", "scrollForward": "...", "error": "...", "dirty": "..." }</c>.</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <summary>Content right of the tab bar (rendered as <c>&lt;span slot="extra"&gt;</c>).</summary>
    [Parameter] public RenderFragment? Extra { get; set; }

    /// <summary>Content left of the tab bar (rendered as <c>&lt;span slot="extra-left"&gt;</c>).</summary>
    [Parameter] public RenderFragment? ExtraLeft { get; set; }

    /// <summary>Another tab was chosen.</summary>
    [Parameter] public EventCallback<TabsChangeEventArgs> OnChange { get; set; }

    /// <summary>An enabled tab was clicked (also the active one): its key.</summary>
    [Parameter] public EventCallback<string> OnTabClick { get; set; }

    /// <summary>The + or × of an editable tab bar was pressed (or Delete on a tab); the app adds or removes the item. Focus then goes to the active tab, or the + button when no tab is left.</summary>
    [Parameter] public EventCallback<TabsEditEventArgs> OnEdit { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euichange", "euitabclick", "euiedit"];

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        if (Items is not null)
        {
            var items = new JsonArray();
            foreach (var item in Items) items.Add((JsonNode)item.ToJson());
            a.AddJson("items", items);
        }
        a.Add("active-key", ActiveKey);
        a.Add("default-active-key", DefaultActiveKey);
        a.Add("type", Type);
        a.Add("size", Size);
        a.Add("tab-position", TabPosition);
        a.Add("centered", Centered);
        a.Add("hide-add", HideAdd);
        a.Add("destroy-on-hidden", DestroyOnHidden);
        a.AddJson("indicator", Indicator?.ToJson());
        a.AddJson("locale", Locale);
        if (ActiveKeyChanged.HasDelegate || OnChange.HasDelegate) AddHandler(a, "euichange", HandleChange);
        if (OnTabClick.HasDelegate)
            AddHandler(a, "euitabclick", e => EuiDetail.Str(e.Detail, "key") is { } key ? OnTabClick.InvokeAsync(key) : Task.CompletedTask);
        if (OnEdit.HasDelegate) AddHandler(a, "euiedit", HandleEdit);
    }

    private async Task HandleChange(EuiEventArgs e)
    {
        if (EuiDetail.Str(e.Detail, "activeKey") is not { } key) return;
        await ActiveKeyChanged.InvokeAsync(key);
        await OnChange.InvokeAsync(new TabsChangeEventArgs(key));
    }

    private Task HandleEdit(EuiEventArgs e)
    {
        var action = EuiEnum.FromAttribute<TabsEditAction>(EuiDetail.Str(e.Detail, "action"));
        return action is TabsEditAction act ? OnEdit.InvokeAsync(new TabsEditEventArgs(EuiDetail.Str(e.Detail, "targetKey"), act)) : Task.CompletedTask;
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
        builder.AddContent(0, ChildContent);
        AddSlot(builder, 1, "extra", Extra);
        AddSlot(builder, 2, "extra-left", ExtraLeft);
    }
}

/// <summary>
/// The panel content of one tab of <see cref="EuiTabs"/>: renders <c>&lt;div slot="Key"&gt;</c> with the
/// content. Put it directly inside <see cref="EuiTabs"/>.
/// </summary>
public sealed class EuiTabPane : ComponentBase
{
    /// <summary>The key of the <see cref="TabItem"/> this content belongs to.</summary>
    [Parameter, EditorRequired] public string Key { get; set; } = "";

    /// <summary>The panel content.</summary>
    [Parameter] public RenderFragment? ChildContent { get; set; }

    /// <summary>Any other attribute (<c>class</c>, <c>id</c>, <c>data-*</c>) goes to the <c>&lt;div&gt;</c>.</summary>
    [Parameter(CaptureUnmatchedValues = true)]
    public IReadOnlyDictionary<string, object>? AdditionalAttributes { get; set; }

    /// <inheritdoc />
    protected override void BuildRenderTree(RenderTreeBuilder builder)
    {
        builder.OpenElement(0, "div");
        builder.AddMultipleAttributes(1, AdditionalAttributes);
        builder.AddAttribute(2, "slot", Key);
        builder.AddContent(3, ChildContent);
        builder.CloseElement();
    }
}

/// <summary>One tab of <see cref="EuiTabs"/>.</summary>
/// <param name="Key">Unique key; the <see cref="EuiTabPane"/> with this key is its panel.</param>
/// <param name="Label">The tab text.</param>
public sealed record TabItem(string Key, string? Label = null)
{
    /// <summary>A built-in icon by name before the label.</summary>
    public string? Icon { get; init; }
    /// <summary>Cannot be chosen (the tab stays readable to screen readers).</summary>
    public bool Disabled { get; init; }
    /// <summary>Why the tab is disabled: shown on hover and read by screen readers.</summary>
    public string? DisabledReason { get; init; }
    /// <summary>A dot on the tab for errors or unsaved changes in its panel (screen readers hear it too).</summary>
    public TabItemStatus? Status { get; init; }
    /// <summary>Shows a × on an editable tab bar (default true there); false hides it.</summary>
    public bool? Closable { get; init; }
    /// <summary>Plain-text panel content, used when there is no <see cref="EuiTabPane"/> for the key.</summary>
    public string? Text { get; init; }
    /// <summary>Classes on the tab button.</summary>
    public string? TabClass { get; init; }
    /// <summary>Classes on the panel.</summary>
    public string? PanelClass { get; init; }

    /// <summary>The item as the JSON the element reads.</summary>
    public JsonObject ToJson()
    {
        var o = new JsonObject { ["key"] = Key };
        if (Label is not null) o["label"] = Label;
        if (Icon is not null) o["icon"] = Icon;
        if (Disabled) o["disabled"] = true;
        if (DisabledReason is not null) o["disabledReason"] = DisabledReason;
        if (Status is TabItemStatus st) o["status"] = EuiEnum.ToAttribute(st);
        if (Closable is bool c) o["closable"] = c;
        if (Text is not null) o["children"] = Text;
        if (TabClass is not null || PanelClass is not null)
        {
            var cn = new JsonObject();
            if (TabClass is not null) cn["tab"] = TabClass;
            if (PanelClass is not null) cn["panel"] = PanelClass;
            o["classNames"] = cn;
        }
        return o;
    }
}

/// <summary>A mark on a tab of <see cref="EuiTabs"/> for its panel's content.</summary>
public enum TabItemStatus
{
    /// <summary>The panel has errors (red dot).</summary>
    Error,
    /// <summary>The panel has changes not saved yet (amber dot).</summary>
    Dirty,
}

/// <summary>The active-tab indicator of <see cref="EuiTabs"/>.</summary>
public sealed record TabsIndicator
{
    /// <summary>Hides the indicator.</summary>
    public bool Hidden { get; init; }
    /// <summary>Length in pixels.</summary>
    public double? Size { get; init; }
    /// <summary>Place along the tab.</summary>
    public TabsIndicatorAlign? Align { get; init; }

    /// <summary>The indicator as the JSON the element reads (<c>false</c> when hidden).</summary>
    public JsonNode ToJson()
    {
        if (Hidden) return JsonValue.Create(false);
        var o = new JsonObject();
        if (Size is double s) o["size"] = s;
        if (Align is TabsIndicatorAlign a) o["align"] = EuiEnum.ToAttribute(a);
        return o;
    }
}

/// <summary>Another tab was chosen.</summary>
/// <param name="ActiveKey">The key of the new active tab.</param>
public sealed record TabsChangeEventArgs(string ActiveKey);

/// <summary>The + or × of an editable tab bar was pressed.</summary>
/// <param name="TargetKey">The tab whose × was pressed; null for the + button.</param>
/// <param name="Action">Add or remove.</param>
public sealed record TabsEditEventArgs(string? TargetKey, TabsEditAction Action);
