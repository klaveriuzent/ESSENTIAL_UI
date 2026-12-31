using System.Linq.Expressions;
using System.Reflection;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization;
using EssentialUI.Blazor;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Forms;
using Microsoft.AspNetCore.Components.Web;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.JSInterop;

// Renders each component to HTML and checks the markup. Exit code 1 when a check fails.
var failures = new List<string>();
var passed = 0;

await using var renderer = new HtmlRenderer(new NoServices(), NullLoggerFactory.Instance);

async Task<string> Render<T>(Dictionary<string, object?> parameters) where T : IComponent =>
    await renderer.Dispatcher.InvokeAsync(async () =>
        (await renderer.RenderComponentAsync<T>(ParameterView.FromDictionary(parameters))).ToHtmlString());

RenderFragment Text(string text) => builder => builder.AddContent(0, text);

void Check(string name, bool ok, string html)
{
    if (ok) passed++;
    else failures.Add($"{name}\n    {html}");
}

// ---------- EuiButton
var html = await Render<EuiButton>(new() { ["Type"] = ButtonType.Primary, ["ChildContent"] = Text("Save") });
Check("button: tag, typed type, content", html == "<eui-button type=\"primary\">Save</eui-button>", html);

html = await Render<EuiButton>(new() { ["Danger"] = true, ["Loading"] = false, ["Size"] = EuiSize.Small, ["HtmlType"] = ButtonHtmlType.Submit, ["ChildContent"] = Text("Delete") });
Check("button: true booleans present, false left out, enums as attribute values",
    html.Contains(" danger") && !html.Contains("loading") && html.Contains("size=\"small\"") && html.Contains("html-type=\"submit\""), html);

html = await Render<EuiButton>(new() { ["Icon"] = "plus", ["AriaLabel"] = "Add", ["Shape"] = ButtonShape.Circle, ["Variant"] = ButtonVariant.Filled, ["Color"] = "#7c3aed" });
Check("button: icon, aria-label, shape, variant, CSS color",
    html.Contains("icon=\"plus\"") && html.Contains("aria-label=\"Add\"") && html.Contains("shape=\"circle\"") && html.Contains("variant=\"filled\"") && html.Contains("color=\"#7c3aed\""), html);

html = await Render<EuiButton>(new()
{
    ["Class"] = "w-full",
    ["ClassNames"] = new Dictionary<string, string> { ["icon"] = "text-danger" },
    ["Styles"] = new Dictionary<string, IReadOnlyDictionary<string, string>> { ["label"] = new Dictionary<string, string> { ["letter-spacing"] = "1px" } },
    ["ChildContent"] = Text("Go"),
});
Check("button: class, class-names and styles as JSON attributes",
    html.Contains("class=\"w-full\"") && html.Contains("class-names=\"{&quot;icon&quot;:&quot;text-danger&quot;}\"") && html.Contains("styles=\"{&quot;label&quot;:{&quot;letter-spacing&quot;:&quot;1px&quot;}}\""), html);

html = await Render<EuiButton>(new() { ["id"] = "save", ["data-test"] = "x", ["title"] = "from attributes", ["Title"] = "typed", ["ChildContent"] = Text("A") });
Check("button: other attributes pass through; a typed parameter wins over the same attribute",
    html.Contains("id=\"save\"") && html.Contains("data-test=\"x\"") && html.Contains("title=\"typed\"") && !html.Contains("from attributes"), html);

html = await Render<EuiButton>(new() { ["Href"] = "/orders", ["Target"] = "_blank", ["Disabled"] = true, ["ChildContent"] = Text("Orders") });
Check("button: link", html.Contains("href=\"/orders\"") && html.Contains("target=\"_blank\"") && html.Contains(" disabled"), html);

html = await Render<EuiButton>(new() { ["OnClick"] = EventCallback.Factory.Create<MouseEventArgs>(new object(), () => { }), ["ChildContent"] = Text("Click") });
Check("button: an event handler is not written into static HTML", html == "<eui-button>Click</eui-button>", html);

// ---------- EuiConfigProvider
html = await Render<EuiConfigProvider>(new()
{
    ["Theme"] = new EuiTheme { Primary = "#7c3aed", BorderRadius = 8, Spacing = 3.5 },
    ["Components"] = new JsonObject { ["Button"] = new JsonObject { ["shape"] = "round" } },
    ["ComponentSize"] = EuiSize.Large,
    ["ChildContent"] = Text("inside"),
});
Check("config provider: theme, components, component size",
    html.StartsWith("<eui-config-provider ") && html.Contains("theme=\"{&quot;primary&quot;:&quot;#7c3aed&quot;,&quot;borderRadius&quot;:8,&quot;spacing&quot;:3.5}\"")
    && html.Contains("components=\"{&quot;Button&quot;:{&quot;shape&quot;:&quot;round&quot;}}\"") && html.Contains("component-size=\"large\"") && html.EndsWith(">inside</eui-config-provider>"), html);

EventCallback<T> Cb<T>(Action<T> action) => EventCallback.Factory.Create(new object(), action);
EventCallback CbNone(Action action) => EventCallback.Factory.Create(new object(), action);
const string Q = "&quot;";
string J(string json) => json.Replace("\"", Q); // JSON as it appears inside an HTML attribute

// ---------- EuiTag / EuiCheckableTag
html = await Render<EuiTag>(new() { ["Color"] = "success", ["Variant"] = TagVariant.Solid, ["Shape"] = TagShape.Round, ["Icon"] = "star", ["Closable"] = true, ["CloseIcon"] = "x", ["ChildContent"] = Text("Approved") });
Check("tag: typed attributes", html.StartsWith("<eui-tag ") && html.Contains("color=\"success\"") && html.Contains("variant=\"solid\"") && html.Contains("shape=\"round\"") && html.Contains("icon=\"star\"") && html.Contains(" closable") && html.Contains("close-icon=\"x\"") && html.Contains(">Approved</eui-tag>"), html);

html = await Render<EuiTag>(new() { ["Bordered"] = false, ["IconContent"] = Text("*"), ["CloseIconContent"] = Text("del"), ["Locale"] = new JsonObject { ["close"] = "Hapus" } });
Check("tag: bordered=false written, slots, locale JSON",
    html.Contains("bordered=\"false\"") && html.Contains("<span slot=\"icon\">*</span>") && html.Contains("<span slot=\"close-icon\">del</span>") && html.Contains($"locale=\"{J("{\"close\":\"Hapus\"}")}\""), html);

html = await Render<EuiTag>(new() { ["OnClose"] = CbNone(() => { }), ["ChildContent"] = Text("Office chairs") });
Check("tag: OnClose bound, static HTML has no handler or prevent-default", html == "<eui-tag>Office chairs</eui-tag>", html);

html = await Render<EuiCheckableTag>(new() { ["Checked"] = true, ["CheckedChanged"] = Cb<bool>(_ => { }), ["Icon"] = "check", ["ChildContent"] = Text("Printer toner") });
Check("checkable tag: checked, icon", html == "<eui-checkable-tag checked icon=\"check\">Printer toner</eui-checkable-tag>", html);

// ---------- EuiBadge
html = await Render<EuiBadge>(new() { ["Count"] = 5, ["OverflowCount"] = 99, ["ShowZero"] = true, ["Color"] = "success", ["ChildContent"] = Text("Inbox") });
Check("badge: count number, overflow, show-zero", html.Contains("count=\"5\"") && html.Contains("overflow-count=\"99\"") && html.Contains(" show-zero") && html.Contains(">Inbox</eui-badge>"), html);
html = await Render<EuiBadge>(new() { ["CountText"] = "123", ["Count"] = 9 });
Check("badge: count text as a JSON string (stays text), wins over count", html.Contains($"count=\"{Q}123{Q}\"") && !html.Contains("count=\"9\""), html);
html = await Render<EuiBadge>(new() { ["Dot"] = true, ["Title"] = "New", ["CountContent"] = Text("!") });
Check("badge: dot, title, count slot", html.Contains(" dot") && html.Contains("title=\"New\"") && html.Contains("<span slot=\"count\">!</span>"), html);

// ---------- EuiAlert
html = await Render<EuiAlert>(new() { ["Type"] = AlertType.Warning, ["Message"] = "Budget almost used up", ["Description"] = "92%", ["ShowIcon"] = false, ["Variant"] = AlertVariant.Soft, ["Banner"] = true, ["Closable"] = true });
Check("alert: typed attributes, show-icon=false",
    html.Contains("type=\"warning\"") && html.Contains("message=\"Budget almost used up\"") && html.Contains("description=\"92%\"") && html.Contains("show-icon=\"false\"") && html.Contains("variant=\"soft\"") && html.Contains(" banner") && html.Contains(" closable"), html);
html = await Render<EuiAlert>(new() { ["MessageContent"] = Text("M"), ["DescriptionContent"] = Text("D"), ["Action"] = Text("A"), ["IconContent"] = Text("I"), ["OnClose"] = CbNone(() => { }), ["OnAfterClose"] = CbNone(() => { }) });
Check("alert: slots in order; callbacks do not break static render",
    html == "<eui-alert><span slot=\"message\">M</span><span slot=\"description\">D</span><span slot=\"action\">A</span><span slot=\"icon\">I</span></eui-alert>", html);
html = await Render<EuiAlert>(new() { ["Message"] = "Note", ["Role"] = "", ["ReturnFocus"] = "#next" });
Check("alert: empty role is written (no role), return-focus selector", html.Contains("role=\"\"") && html.Contains("return-focus=\"#next\""), html);

// ---------- EuiCard
html = await Render<EuiCard>(new()
{
    ["Title"] = "Purchase request PR-0012",
    ["Variant"] = CardVariant.Outlined,
    ["Size"] = CardSize.Small,
    ["Tools"] = new[] { CardTool.Collapse, CardTool.Reload, CardTool.Close },
    ["ToolLabels"] = new CardToolLabels { Collapse = "Lipat" },
    ["Extra"] = Text("Open"),
    ["TitleContent"] = Text("T"),
    ["ChildContent"] = Text("Office chairs, 12 pcs, for CV Beta Mandiri."),
    ["Actions"] = (RenderFragment)(b => { b.OpenElement(0, "button"); b.AddAttribute(1, "slot", "actions"); b.AddContent(2, "Approve"); b.CloseElement(); }),
});
Check("card: attributes, tools JSON, slots, actions as is",
    html.Contains("title=\"Purchase request PR-0012\"") && html.Contains("variant=\"outlined\"") && html.Contains("size=\"small\"")
    && html.Contains($"tools=\"{J("[\"collapse\",\"reload\",\"close\"]")}\"") && html.Contains($"tool-labels=\"{J("{\"collapse\":\"Lipat\"}")}\"")
    && html.Contains("><span slot=\"title\">T</span><span slot=\"extra\">Open</span>Office chairs, 12 pcs, for CV Beta Mandiri.<button slot=\"actions\">Approve</button></eui-card>"), html);
html = await Render<EuiCard>(new() { ["Collapsed"] = false, ["CollapsedChanged"] = Cb<bool>(_ => { }) });
Check("card: bound collapsed=false is written (controlled)", html.Contains("collapsed=\"false\""), html);
html = await Render<EuiCard>(new() { ["Collapsed"] = false, ["DefaultCollapsed"] = true });
Check("card: unbound collapsed=false is left out (uncontrolled)", !html.Contains("collapsed=") && html.Contains(" default-collapsed"), html);

// ---------- EuiTabs
RenderFragment Panes(params (string Key, string Text)[] panes) => b =>
{
    var seq = 0;
    foreach (var (key, text) in panes)
    {
        b.OpenComponent<EuiTabPane>(seq++);
        b.AddAttribute(seq++, "Key", key);
        b.AddAttribute(seq++, "ChildContent", Text(text));
        b.CloseComponent();
    }
};
html = await Render<EuiTabs>(new()
{
    ["Items"] = new[] { new TabItem("general", "General"), new TabItem("items", "Items") { Icon = "list", Disabled = true, Closable = false, PanelClass = "p-4" } },
    ["ActiveKey"] = "items",
    ["Type"] = TabsType.EditableCard,
    ["TabPosition"] = TabPosition.Left,
    ["Size"] = EuiSize.Small,
    ["Indicator"] = new TabsIndicator { Hidden = true },
    ["Extra"] = Text("Export"),
    ["ChildContent"] = Panes(("general", "Requester"), ("items", "Office chairs")),
});
Check("tabs: items JSON, enums, indicator false, panes and extra slot",
    html.Contains($"items=\"{J("[{\"key\":\"general\",\"label\":\"General\"},{\"key\":\"items\",\"label\":\"Items\",\"icon\":\"list\",\"disabled\":true,\"closable\":false,\"classNames\":{\"panel\":\"p-4\"}}]")}\"")
    && html.Contains("active-key=\"items\"") && html.Contains("type=\"editable-card\"") && html.Contains("tab-position=\"left\"") && html.Contains("size=\"small\"") && html.Contains("indicator=\"false\"")
    && html.Contains("<div slot=\"general\">Requester</div><div slot=\"items\">Office chairs</div><span slot=\"extra\">Export</span></eui-tabs>"), html);
html = await Render<EuiTabs>(new() { ["Items"] = Array.Empty<TabItem>(), ["Indicator"] = new TabsIndicator { Size = 24, Align = TabsIndicatorAlign.Start } });
Check("tabs: indicator object", html.Contains($"indicator=\"{J("{\"size\":24,\"align\":\"start\"}")}\""), html);
html = await Render<EuiTabs>(new() { ["Items"] = new[] { new TabItem("a", "A") { Status = TabItemStatus.Error }, new TabItem("b", "B") { Disabled = true, DisabledReason = "Auditor only" } } });
Check("tabs: status and disabled reason",
    html.Contains($"items=\"{J("[{\"key\":\"a\",\"label\":\"A\",\"status\":\"error\"},{\"key\":\"b\",\"label\":\"B\",\"disabled\":true,\"disabledReason\":\"Auditor only\"}]")}\""), html);

// ---------- EuiDatePicker / EuiRangePicker
html = await Render<EuiDatePicker>(new() { ["Value"] = null, ["ValueChanged"] = Cb<string?>(_ => { }), ["Name"] = "deliveryDate", ["Picker"] = DatePickerMode.Month, ["AllowClear"] = false, ["Status"] = FieldStatus.Error, ["Variant"] = FieldVariant.Filled, ["Required"] = true });
Check("date picker: bound null writes value=\"\", enums, allow-clear=false",
    html.Contains("value=\"\"") && html.Contains("name=\"deliveryDate\"") && html.Contains("picker=\"month\"") && html.Contains("allow-clear=\"false\"") && html.Contains("status=\"error\"") && html.Contains("variant=\"filled\"") && html.Contains(" required"), html);
html = await Render<EuiDatePicker>(new() { ["DefaultValue"] = "2026-03-15", ["PopupStyle"] = new Dictionary<string, string> { ["z-index"] = "2000" }, ["Footer"] = Text("Weekdays only") });
Check("date picker: unbound has no value, default-value, popup-style JSON, footer slot",
    !html.Contains(" value=") && html.Contains("default-value=\"2026-03-15\"") && html.Contains($"popup-style=\"{J("{\"z-index\":\"2000\"}")}\"") && html.Contains("<div slot=\"footer\">Weekdays only</div>"), html);
html = await Render<EuiRangePicker>(new()
{
    ["Value"] = new DateRange("2026-01-01", "2026-01-31"),
    ["Presets"] = new[] { RangePreset.Of(RangePresetName.Last7Days), new RangePreset("Q1 2026", new DateRange("2026-01-01", "2026-03-31")) },
    ["StartPlaceholder"] = "Mulai",
    ["EndPlaceholder"] = "Selesai",
});
Check("range picker: value JSON, mixed presets, placeholder JSON",
    html.Contains($"value=\"{J("[\"2026-01-01\",\"2026-01-31\"]")}\"") && html.Contains($"presets=\"{J("[\"last7Days\",{\"label\":\"Q1 2026\",\"value\":[\"2026-01-01\",\"2026-03-31\"]}]")}\"")
    && html.Contains($"placeholder=\"{J("[\"Mulai\",\"Selesai\"]")}\""), html);
html = await Render<EuiRangePicker>(new() { ["ValueChanged"] = Cb<DateRange?>(_ => { }), ["ShowPresets"] = true });
Check("range picker: bound null writes value=\"null\", presets flag", html.Contains("value=\"null\"") && html.Contains(" presets"), html);

// ---------- EuiTable<TItem>
var orders = new[] { new Order("PO-001", "PT Alfa Jaya", 3000m), new Order("PO-002", "CV \"Beta\" Mandiri", 1250.5m) };
var columns = new[]
{
    new TableColumn("Number", "no") { Sorter = true, Fixed = ColumnFixed.Left, Width = "120" },
    new TableColumn("Vendor", "vendor") { Filters = [new("PT Alfa Jaya", "PT Alfa Jaya")], Ellipsis = true },
    new TableColumn("Amount", "amount") { Align = ColumnAlign.Right, DefaultSortOrder = SortOrder.Descend },
};
html = await Render<EuiTable<Order>>(new()
{
    ["DataSource"] = orders,
    ["ItemTypeInfo"] = TestJson.Default.Order,
    ["Columns"] = columns,
    ["RowKey"] = "no",
    ["SelectionType"] = TableSelectionType.Checkbox,
    ["SelectedRowKeys"] = new[] { "PO-002" },
    ["Pagination"] = new TablePagination { PageSize = 5, Variant = PaginationVariant.Pills, Align = PaginationAlign.Center },
    ["Scroll"] = new TableScroll { X = "max-content", Y = "400" },
    ["Size"] = EuiSize.Middle,
    ["Variant"] = TableVariant.Clean,
    ["Striped"] = true,
    ["TitleContent"] = Text("Orders"),
});
Check("table: rows through the source-generated type info (escaped quotes)",
    html.Contains($"data-source=\"{J("[{\"no\":\"PO-001\",\"vendor\":\"PT Alfa Jaya\",\"amount\":3000},{\"no\":\"PO-002\",\"vendor\":\"CV \\u0022Beta\\u0022 Mandiri\",\"amount\":1250.5}]")}\""), html);
Check("table: columns JSON",
    html.Contains($"columns=\"{J("[{\"title\":\"Number\",\"dataIndex\":\"no\",\"width\":120,\"fixed\":\"left\",\"sorter\":true},{\"title\":\"Vendor\",\"dataIndex\":\"vendor\",\"filters\":[{\"text\":\"PT Alfa Jaya\",\"value\":\"PT Alfa Jaya\"}],\"ellipsis\":true},{\"title\":\"Amount\",\"dataIndex\":\"amount\",\"align\":\"right\",\"defaultSortOrder\":\"descend\"}]")}\""), html);
Check("table: row key, selection, pagination, scroll, enums, title slot",
    html.Contains("row-key=\"no\"") && html.Contains($"row-selection=\"{J("{\"type\":\"checkbox\",\"selectedRowKeys\":[\"PO-002\"]}")}\"")
    && html.Contains($"pagination=\"{J("{\"pageSize\":5,\"variant\":\"pills\",\"align\":\"center\"}")}\"") && html.Contains($"scroll=\"{J("{\"x\":\"max-content\",\"y\":400}")}\"")
    && html.Contains("size=\"middle\"") && html.Contains("variant=\"clean\"") && html.Contains(" striped") && html.Contains("<div slot=\"title\">Orders</div>"), html);

var numbered = new JsonObject[] { new() { ["id"] = 7, ["item"] = "Printer toner" }, new() { ["id"] = 8, ["item"] = "Office chairs" } };
html = await Render<EuiTable<JsonObject>>(new()
{
    ["DataSource"] = numbered,
    ["Columns"] = new[] { new TableColumn("Item", "item") },
    ["RowKey"] = "id",
    ["SelectedRowKeys"] = new[] { "8" },
    ["SelectedRowKeysChanged"] = Cb<IReadOnlyList<string>>(_ => { }),
    ["ShowPagination"] = false,
});
Check("table: JsonObject rows need no type info; numeric keys written as numbers; pagination=false",
    html.Contains($"data-source=\"{J("[{\"id\":7,\"item\":\"Printer toner\"},{\"id\":8,\"item\":\"Office chairs\"}]")}\"")
    && html.Contains($"row-selection=\"{J("{\"selectedRowKeys\":[8]}")}\"") && html.Contains("pagination=\"false\""), html);

var entities = new[] { new PurchaseOrderEntity("PO-001", "PT Alfa Jaya", 3000m, 2100m, "Negotiated 30% margin") };
html = await Render<EuiTable<Order>>(new()
{
    ["DataSource"] = entities.Select(p => new Order(p.No, p.Vendor, p.Amount)),
    ["ItemTypeInfo"] = TestJson.Default.Order,
    ["Columns"] = columns,
    ["RowKey"] = "no",
});
Check("table: only the view model's fields reach the page (no cost or internal note)",
    html.Contains($"data-source=\"{J("[{\"no\":\"PO-001\",\"vendor\":\"PT Alfa Jaya\",\"amount\":3000}]")}\"") && !html.Contains("2100") && !html.Contains("margin") && !html.Contains("cost"), html);

string? tableError = null;
try { await Render<EuiTable<Order>>(new() { ["DataSource"] = orders, ["Columns"] = columns }); }
catch (InvalidOperationException e) { tableError = e.Message; }
Check("table: a custom row type without ItemTypeInfo fails with a clear message", tableError?.Contains("ItemTypeInfo is required for Order") == true, tableError ?? "no error");

// ---------- EuiModal / EuiDrawer
html = await Render<EuiModal>(new()
{
    ["Open"] = true,
    ["Title"] = "Approve request",
    ["OkText"] = "Approve",
    ["OkType"] = ButtonType.Dashed,
    ["ConfirmLoading"] = true,
    ["Width"] = "640",
    ["Closable"] = false,
    ["MaskClosable"] = false,
    ["Variant"] = ModalVariant.Classic,
    ["OkButtonProps"] = new ModalButtonProps { Danger = true, Icon = "check" },
    ["ZIndex"] = 1200,
    ["OnOk"] = CbNone(() => { }),
    ["OpenChanged"] = Cb<bool>(_ => { }),
    ["ChildContent"] = Text("Approve purchase request PR-0012 for office chairs?"),
    ["FooterContent"] = Text("F"),
});
Check("modal: attributes, width number, closable=false, button props JSON, footer slot; callbacks keep static render clean",
    html.StartsWith("<eui-modal open ") && html.Contains("title=\"Approve request\"") && html.Contains("ok-text=\"Approve\"") && html.Contains("ok-type=\"dashed\"") && html.Contains(" confirm-loading")
    && html.Contains("width=\"640\"") && html.Contains("closable=\"false\"") && html.Contains("mask-closable=\"false\"") && html.Contains("variant=\"classic\"") && html.Contains("z-index=\"1200\"")
    && html.Contains($"ok-button-props=\"{J("{\"danger\":true,\"icon\":\"check\"}")}\"") && html.EndsWith("Approve purchase request PR-0012 for office chairs?<div slot=\"footer\">F</div></eui-modal>")
    && !html.Contains("__internal"), html);
html = await Render<EuiModal>(new() { ["HideFooter"] = true, ["Width"] = "80%", ["CloseIcon"] = "false" });
Check("modal: footer=null, CSS width as JSON text, close-icon JSON",
    html.Contains("footer=\"null\"") && html.Contains($"width=\"{Q}80%{Q}\"") && html.Contains($"close-icon=\"{Q}false{Q}\"") && !html.Contains(" open"), html);
html = await Render<EuiModal>(new() { ["Footer"] = "Read only" });
Check("modal: text footer as JSON string", html.Contains($"footer=\"{Q}Read only{Q}\""), html);

html = await Render<EuiDrawer>(new()
{
    ["Open"] = true,
    ["Title"] = "Vendor details",
    ["Placement"] = DrawerPlacement.Left,
    ["Size"] = DrawerSize.Large,
    ["Height"] = "50vh",
    ["Mask"] = false,
    ["Keyboard"] = false,
    ["Extra"] = "x",
    ["ExtraContent"] = Text("Edit"),
    ["FooterContent"] = Text("F"),
    ["OnClose"] = Cb<DrawerCloseEventArgs>(_ => { }),
    ["ChildContent"] = Text("CV Beta Mandiri"),
});
Check("drawer: attributes and slots",
    html.StartsWith("<eui-drawer open ") && html.Contains("placement=\"left\"") && html.Contains("size=\"large\"") && html.Contains($"height=\"{Q}50vh{Q}\"") && html.Contains("mask=\"false\"")
    && html.Contains("keyboard=\"false\"") && html.Contains("extra=\"x\"") && html.EndsWith(">CV Beta Mandiri<span slot=\"extra\">Edit</span><div slot=\"footer\">F</div></eui-drawer>"), html);

// ---------- Input family
html = await Render<EuiInput>(new() { ["ValueChanged"] = Cb<string>(_ => { }), ["Name"] = "vendor", ["Placeholder"] = "Vendor name", ["AllowClear"] = true, ["ShowCount"] = true, ["MaxLength"] = 40, ["Prefix"] = "Rp", ["AddonAfter"] = ".co.id", ["Size"] = EuiSize.Large, ["Status"] = FieldStatus.Warning, ["ReadOnly"] = true });
Check("input: bound null writes value=\"\", attributes",
    html.StartsWith("<eui-input ") && html.Contains("value=\"\"") && html.Contains("name=\"vendor\"") && html.Contains(" allow-clear") && html.Contains(" show-count") && html.Contains("maxlength=\"40\"")
    && html.Contains("prefix=\"Rp\"") && html.Contains("addon-after=\".co.id\"") && html.Contains("size=\"large\"") && html.Contains("status=\"warning\"") && html.Contains(" readonly"), html);
html = await Render<EuiInput>(new() { ["Value"] = "PT Alfa Jaya", ["PrefixContent"] = Text("P"), ["AddonBeforeContent"] = Text("B") });
Check("input: one-way value, slots", html == "<eui-input value=\"PT Alfa Jaya\"><span slot=\"prefix\">P</span><span slot=\"addon-before\">B</span></eui-input>", html);
html = await Render<EuiInputPassword>(new() { ["VisibilityToggle"] = false, ["Required"] = true });
Check("password: tag, visibility-toggle=false", html == "<eui-input-password required visibility-toggle=\"false\"></eui-input-password>", html);
html = await Render<EuiInputSearch>(new() { ["EnterButtonText"] = "Search", ["Loading"] = true, ["OnSearch"] = Cb<string>(_ => { }) });
Check("search: enter-button text, loading", html == "<eui-input-search enter-button=\"Search\" loading></eui-input-search>", html);
html = await Render<EuiInputSearch>(new() { ["EnterButton"] = true });
Check("search: enter-button flag", html == "<eui-input-search enter-button></eui-input-search>", html);
html = await Render<EuiTextarea>(new() { ["Rows"] = 3, ["MinRows"] = 2, ["MaxRows"] = 6 });
Check("textarea: rows, auto-size JSON", html == $"<eui-textarea rows=\"3\" auto-size=\"{J("{\"minRows\":2,\"maxRows\":6}")}\"></eui-textarea>", html);
html = await Render<EuiTextarea>(new() { ["AutoSize"] = true });
Check("textarea: auto-size flag", html == "<eui-textarea auto-size></eui-textarea>", html);

// ---------- EuiSelect<TOption>
var vendors = new[] { new SelectOption("alfa", "PT Alfa Jaya"), new SelectOption("beta", "CV Beta Mandiri") { Disabled = true }, SelectOption.Group("Supplies", [new("toner", "Printer toner")]) };
html = await Render<EuiSelect<SelectOption>>(new() { ["Options"] = vendors, ["Value"] = "123", ["Name"] = "vendor", ["AllowClear"] = true, ["ShowSearch"] = true, ["FilterOption"] = false, ["Variant"] = FieldVariant.Underlined });
Check("select: SelectOption JSON without type info (groups, disabled), value as JSON string",
    html.Contains($"options=\"{J("[{\"value\":\"alfa\",\"label\":\"PT Alfa Jaya\"},{\"value\":\"beta\",\"label\":\"CV Beta Mandiri\",\"disabled\":true},{\"label\":\"Supplies\",\"options\":[{\"value\":\"toner\",\"label\":\"Printer toner\"}]}]")}\"")
    && html.Contains($"value=\"{Q}123{Q}\"") && html.Contains("name=\"vendor\"") && html.Contains(" allow-clear") && html.Contains(" show-search") && html.Contains("filter-option=\"false\"") && html.Contains("variant=\"underlined\""), html);
html = await Render<EuiSelect<SelectOption>>(new() { ["Multiple"] = true, ["Values"] = new[] { "chair", "toner" }, ["ValuesChanged"] = Cb<IReadOnlyList<string>>(_ => { }) });
Check("select: multiple mode, value array", html.Contains("mode=\"multiple\"") && html.Contains($"value=\"{J("[\"chair\",\"toner\"]")}\""), html);
html = await Render<EuiSelect<SelectOption>>(new() { ["ValueChanged"] = Cb<string?>(_ => { }) });
Check("select: bound null writes value=\"null\"", html == "<eui-select value=\"null\"></eui-select>", html);
html = await Render<EuiSelect<Item>>(new()
{
    ["Options"] = new[] { new Item("chair", "Office chairs", "pcs"), new Item("toner", "Printer toner", "box") },
    ["OptionTypeInfo"] = TestJson.Default.Item,
    ["Columns"] = new[] { new SelectColumn("Item", "label") { Width = 200 }, new SelectColumn("Unit", "unit") { Align = ColumnAlign.Center } },
});
Check("select: own option type through its type info, columns JSON",
    html.Contains($"options=\"{J("[{\"value\":\"chair\",\"label\":\"Office chairs\",\"unit\":\"pcs\"},{\"value\":\"toner\",\"label\":\"Printer toner\",\"unit\":\"box\"}]")}\"")
    && html.Contains($"columns=\"{J("[{\"dataIndex\":\"label\",\"title\":\"Item\",\"width\":200},{\"dataIndex\":\"unit\",\"title\":\"Unit\",\"align\":\"center\"}]")}\""), html);

// ---------- EuiBackground
html = await Render<EuiBackground>(new()
{
    ["Variant"] = BackgroundVariant.Aurora, ["Colors"] = new[] { "primary", "#7c3aed" }, ["Fade"] = BackgroundFade.Edges,
    ["Opacity"] = 0.4, ["Animated"] = true, ["Speed"] = 1.5, ["GrainStrength"] = 0.2, ["ChildContent"] = Text("Portal"),
});
Check("background: variant, colors, fade, numbers, grain strength, content",
    html.StartsWith("<eui-background ") && html.Contains("variant=\"aurora\"") && html.Contains("colors=\"" + J("[\"primary\",\"#7c3aed\"]") + "\"")
    && html.Contains("fade=\"edges\"") && html.Contains("opacity=\"0.4\"") && html.Contains(" animated") && html.Contains("speed=\"1.5\"")
    && html.Contains("grain=\"0.2\"") && html.EndsWith(">Portal</eui-background>"), html);

html = await Render<EuiBackground>(new() { ["Grain"] = true });
Check("background: defaults stay out; a bare grain", html == "<eui-background grain></eui-background>", html);

// ---------- EuiRibbon
html = await Render<EuiRibbon>(new() { ["Text"] = "New", ["Color"] = "success", ["Placement"] = RibbonPlacement.Start, ["ChildContent"] = Text("Card") });
Check("ribbon: text, color, placement, content", html == "<eui-ribbon text=\"New\" color=\"success\" placement=\"start\">Card</eui-ribbon>", html);

html = await Render<EuiRibbon>(new() { ["TextContent"] = Text("v0.6.0") });
Check("ribbon: text content in slot=text", html.Contains("<span slot=\"text\">v0.6.0</span>") && !html.Contains("placement"), html);

// ---------- EuiCompare
html = await Render<EuiCompare>(new()
{
    ["Value"] = 37.5, ["DefaultValue"] = 20.0, ["Layout"] = CompareLayout.Vertical, ["Trigger"] = CompareTrigger.Hover, ["Step"] = 5.0,
    ["BeforeLabel"] = "2024", ["AfterLabel"] = "2026", ["Height"] = "360px",
    ["BeforeContent"] = Text("Old"), ["AfterContent"] = Text("New"),
});
Check("compare: value, layout, trigger, step, labels, height, before/after slots",
    html.StartsWith("<eui-compare ") && html.Contains("value=\"37.5\"") && html.Contains("default-value=\"20\"") && html.Contains("layout=\"vertical\"")
    && html.Contains("trigger=\"hover\"") && html.Contains("step=\"5\"") && html.Contains("before-label=\"2024\"") && html.Contains("after-label=\"2026\"")
    && html.Contains("height=") && html.Contains("<div slot=\"before\">Old</div>") && html.Contains("<div slot=\"after\">New</div>"), html);

html = await Render<EuiCompare>(new());
Check("compare: defaults stay out", html == "<eui-compare></eui-compare>", html);

// ---------- EuiAnchor
html = await Render<EuiAnchor>(new()
{
    ["Items"] = new[] { new AnchorItem("#vendor", "Vendor"), new AnchorItem("#items", "Items") { Children = [new AnchorItem("#tax", "Tax") { Key = "t" }] } },
    ["Direction"] = AnchorDirection.Horizontal, ["Affix"] = false, ["AffixTop"] = 64, ["TargetOffset"] = 80, ["Bounds"] = 10,
    ["Container"] = "#main", ["Replace"] = true, ["UpdateHash"] = false,
});
Check("anchor: items JSON with children, direction, affix, numbers, container, replace, update-hash",
    html.StartsWith("<eui-anchor ") && html.Contains("items=\"" + J("[{\"href\":\"#vendor\",\"title\":\"Vendor\"},{\"href\":\"#items\",\"title\":\"Items\",\"children\":[{\"href\":\"#tax\",\"title\":\"Tax\",\"key\":\"t\"}]}]") + "\"")
    && html.Contains("direction=\"horizontal\"") && html.Contains("affix=\"false\"") && html.Contains("affix-top=\"64\"") && html.Contains("target-offset=\"80\"")
    && html.Contains("bounds=\"10\"") && html.Contains("container=\"#main\"") && html.Contains(" replace") && html.Contains("update-hash=\"false\""), html);

html = await Render<EuiAnchor>(new());
Check("anchor: defaults stay out", html == "<eui-anchor></eui-anchor>", html);

// ---------- EuiCodeBlock
html = await Render<EuiCodeBlock>(new()
{
    ["Language"] = "razor", ["Title"] = "Order.razor", ["Code"] = "<EuiButton>Save</EuiButton>", ["LineNumbers"] = true,
    ["HighlightLines"] = "2, 4-5", ["Wrap"] = true, ["MaxHeight"] = "320px", ["Variant"] = CodeBlockVariant.Light, ["Copyable"] = false,
});
Check("code-block: code as an attribute (escaped), language, title, numbers, highlight, wrap, height, variant, no copy",
    html.StartsWith("<eui-code-block ") && html.Contains("code=\"&lt;EuiButton&gt;Save&lt;/EuiButton&gt;\"") && html.Contains("language=\"razor\"")
    && html.Contains("title=\"Order.razor\"") && html.Contains(" line-numbers") && html.Contains("highlight-lines=\"2, 4-5\"") && html.Contains(" wrap")
    && html.Contains("max-height=\"" + J("\"320px\"") + "\"") && html.Contains("variant=\"light\"") && html.Contains("copyable=\"false\""), html);

html = await Render<EuiCodeBlock>(new()
{
    ["Items"] = new[] { new CodeBlockItem("html", "HTML", "<b>x</b>") { Language = "html" }, new CodeBlockItem("cs", "Blazor", "var a = 1;") },
    ["ActiveKey"] = "cs", ["FirstLineNumber"] = 10,
});
Check("code-block: items JSON, active key, first line number",
    html.Contains("items=\"" + J("[{\"key\":\"html\",\"label\":\"HTML\",\"code\":\"\\u003Cb\\u003Ex\\u003C/b\\u003E\",\"language\":\"html\"},{\"key\":\"cs\",\"label\":\"Blazor\",\"code\":\"var a = 1;\"}]") + "\"")
    && html.Contains("active-key=\"cs\"") && html.Contains("line-numbers=\"10\""), html);

html = await Render<EuiCodeBlock>(new() { ["Code"] = "x" });
Check("code-block: defaults stay out", html == "<eui-code-block code=\"x\"></eui-code-block>", html);

// ---------- EuiChat / EuiConversations
html = await Render<EuiChat>(new()
{
    ["Title"] = "Rina Wati", ["CurrentUser"] = "Admin Demo", ["Attachment"] = true, ["Accept"] = "image/*", ["Typing"] = new[] { "Rina Wati" },
    ["HasMore"] = true, ["UnreadFrom"] = "2", ["AllowReply"] = false, ["Height"] = "100%", ["HideAvatar"] = true,
    ["Messages"] = new[]
    {
        new ChatMessage("1", "Rina Wati", "Hello") { Time = new DateTimeOffset(2026, 12, 9, 8, 30, 0, TimeSpan.Zero), AuthorAvatar = "/r.png" },
        new ChatMessage("2", "Admin Demo", "Hi") { Status = ChatMessageStatus.Read, ReplyTo = "1", Attachments = [new ChatAttachment("po.pdf", "/po.pdf", "1 MB")] },
        new ChatMessage("3", Content: "Rina joined") { System = true },
    },
    ["Extra"] = Text("call"),
});
Check("chat: messages, people, flags and the extra slot",
    html.StartsWith("<eui-chat ") && html.Contains("current-user=\"" + J("\"Admin Demo\"") + "\"") && html.Contains("title=\"Rina Wati\"")
    && html.Contains(J("{\"key\":\"1\",\"author\":{\"name\":\"Rina Wati\",\"src\":\"/r.png\"},\"content\":\"Hello\",\"time\":\"2026-12-09T08:30:00.0000000"))
    && html.Contains(J("{\"key\":\"2\",\"author\":\"Admin Demo\",\"content\":\"Hi\",\"status\":\"read\",\"replyTo\":\"1\",\"attachments\":[{\"name\":\"po.pdf\",\"url\":\"/po.pdf\",\"size\":\"1 MB\"}]}"))
    && html.Contains(J("{\"key\":\"3\",\"type\":\"system\",\"content\":\"Rina joined\"}"))
    && html.Contains("attachment=\"" + J("{\"accept\":\"image/*\"}") + "\"") && html.Contains("typing=\"" + J("[\"Rina Wati\"]") + "\"")
    && html.Contains(" has-more") && html.Contains("unread-from=\"2\"") && html.Contains("allow-reply=\"false\"") && html.Contains("allow-retry=\"false\"") && html.Contains("height=\"" + J("\"100%\"") + "\"")
    && html.Contains("avatar=\"false\"") && html.Contains("<span slot=\"extra\">call</span>"), html);

html = await Render<EuiConversations>(new()
{
    ["Items"] = new[] { new ConversationItem("rina", "Rina Wati") { Description = "Quote", Unread = 2, Pinned = true, Online = true } },
    ["ActiveKey"] = "rina", ["ShowSearch"] = true, ["Title"] = "Chats",
});
Check("conversations: items, active key, search",
    html.StartsWith("<eui-conversations ") && html.Contains(J("[{\"key\":\"rina\",\"title\":\"Rina Wati\",\"description\":\"Quote\",\"unread\":2,\"pinned\":true,\"online\":true}]"))
    && html.Contains("active-key=\"rina\"") && html.Contains(" show-search") && html.Contains("title=\"Chats\""), html);

{
    var r = new CaptureRenderer();
    ChatSendEventArgs? sent = null; string? retried = null; var more = 0;
    await r.Render<EuiChat>(new() { ["OnSend"] = Cb<ChatSendEventArgs>(v => sent = v), ["OnRetry"] = Cb<string>(v => retried = v), ["OnLoadMore"] = CbNone(() => more++) });
    await r.Fire("oneuisend", "{\"text\":\"Hello\",\"replyTo\":\"1\",\"fileNames\":[\"a.pdf\",\"b.png\"],\"files\":[{}]}");
    await r.Fire("oneuiretry", "{\"key\":\"7\",\"message\":{}}");
    await r.Fire("oneuiloadmore", "{}");
    Check("events: chat OnSend (text, reply, file names), OnRetry, OnLoadMore",
        sent is { Text: "Hello", ReplyTo: "1", FileNames: ["a.pdf", "b.png"] } && retried == "7" && more == 1, $"{sent} {retried} {more}");
    r.Dispose();

    r = new CaptureRenderer();
    string? picked = null; string? query = null;
    await r.Render<EuiConversations>(new() { ["Items"] = Array.Empty<ConversationItem>(), ["ActiveKeyChanged"] = Cb<string>(v => picked = v), ["OnSearch"] = Cb<string>(v => query = v) });
    await r.Fire("oneuichange", "{\"activeKey\":\"rina\",\"item\":{}}");
    await r.Fire("oneuisearch", "{\"value\":\"ri\"}");
    Check("events: conversations ActiveKeyChanged, OnSearch", picked == "rina" && query == "ri", $"{picked} {query}");
    r.Dispose();
}

// ---------- interactive: events, binding, prevent-default, stop-propagation
{
    var r = new CaptureRenderer();
    var closed = 0;
    await r.Render<EuiTag>(new() { ["OnClose"] = CbNone(() => closed++), ["Closable"] = true });
    Check("events: tag OnClose cancels the element's default and stops at the element",
        r.Attributes.ContainsKey("__internal_preventDefault_euiclose") && r.Attributes.ContainsKey("__internal_stopPropagation_euiclose"), string.Join(",", r.Attributes.Keys));
    await r.Fire("oneuiclose", "{\"event\":{}}");
    await r.Fire("oneuiclose", "null", isCustom: false);
    Check("events: tag close calls OnClose (native events of the same name ignored)", closed == 1, closed.ToString());
    r.Dispose();

    r = new CaptureRenderer();
    await r.Render<EuiTag>(new() { ["Closable"] = true });
    Check("events: tag without OnClose lets the element close by itself", !r.Attributes.ContainsKey("__internal_preventDefault_euiclose") && !r.Handlers.ContainsKey("oneuiclose"), string.Join(",", r.Attributes.Keys));
    r.Dispose();

    r = new CaptureRenderer();
    bool? toggled = null;
    await r.Render<EuiCheckableTag>(new() { ["Checked"] = false, ["CheckedChanged"] = Cb<bool>(v => toggled = v) });
    await r.Fire("oneuichange", "{\"checked\":true}");
    Check("events: checkable tag CheckedChanged, change prevented", toggled == true && r.Attributes.ContainsKey("__internal_preventDefault_euichange"), toggled?.ToString() ?? "null");
    r.Dispose();

    r = new CaptureRenderer();
    string? activeKey = null; TabsEditEventArgs? edit = null; string? clicked = null;
    await r.Render<EuiTabs>(new() { ["Items"] = new[] { new TabItem("a", "A") }, ["ActiveKeyChanged"] = Cb<string>(v => activeKey = v), ["OnEdit"] = Cb<TabsEditEventArgs>(v => edit = v), ["OnTabClick"] = Cb<string>(v => clicked = v) });
    await r.Fire("oneuichange", "{\"value\":\"from a nested field\"}");
    await r.Fire("oneuichange", "{\"activeKey\":\"items\"}");
    await r.Fire("oneuiedit", "{\"action\":\"remove\",\"targetKey\":\"a\"}");
    await r.Fire("oneuitabclick", "{\"key\":\"a\"}");
    Check("events: tabs ActiveKeyChanged (other details ignored), OnEdit, OnTabClick",
        activeKey == "items" && edit == new TabsEditEventArgs("a", TabsEditAction.Remove) && clicked == "a" && !r.Attributes.ContainsKey("__internal_preventDefault_euichange"), $"{activeKey} {edit} {clicked}");
    r.Dispose();

    r = new CaptureRenderer();
    string? date = "x"; DateChangeEventArgs? dateArgs = null; bool? opened = null;
    await r.Render<EuiDatePicker>(new() { ["ValueChanged"] = Cb<string?>(v => date = v), ["OnChange"] = Cb<DateChangeEventArgs>(v => dateArgs = v), ["OnOpenChange"] = Cb<bool>(v => opened = v) });
    await r.Fire("oneuichange", "{\"value\":\"2026-03-15\",\"dateString\":\"15/03/2026\"}");
    await r.Fire("oneuiopenchange", "{\"open\":true}");
    var dateOk = date == "2026-03-15" && dateArgs == new DateChangeEventArgs("2026-03-15", "15/03/2026") && opened == true;
    await r.Fire("oneuichange", "{\"value\":null,\"dateString\":\"\"}");
    Check("events: date picker ValueChanged / OnChange / OnOpenChange, clear gives null", dateOk && date is null, $"{date} {dateArgs} {opened}");
    r.Dispose();

    r = new CaptureRenderer();
    DateRange? range = null;
    await r.Render<EuiRangePicker>(new() { ["ValueChanged"] = Cb<DateRange?>(v => range = v) });
    await r.Fire("oneuichange", "{\"value\":[\"2026-01-01\",\"2026-01-31\"],\"dateStrings\":[\"2026-01-01\",\"2026-01-31\"]}");
    Check("events: range picker ValueChanged", range == new DateRange("2026-01-01", "2026-01-31"), range?.ToString() ?? "null");
    r.Dispose();

    r = new CaptureRenderer();
    IReadOnlyList<string>? keys = null; TableSelectionChangeEventArgs<Order>? sel = null; TableChangeEventArgs? change = null; TableRowClickEventArgs<Order>? rowClick = null;
    await r.Render<EuiTable<Order>>(new()
    {
        ["DataSource"] = orders, ["ItemTypeInfo"] = TestJson.Default.Order, ["Columns"] = columns, ["RowKey"] = "no",
        ["SelectedRowKeysChanged"] = Cb<IReadOnlyList<string>>(v => keys = v),
        ["OnSelectionChange"] = Cb<TableSelectionChangeEventArgs<Order>>(v => sel = v),
        ["OnChange"] = Cb<TableChangeEventArgs>(v => change = v),
        ["OnRowClick"] = Cb<TableRowClickEventArgs<Order>>(v => rowClick = v),
    });
    // forged details: the browser's row copies say amount 1 / another vendor, and a key that is not in the data
    await r.Fire("oneuiselectionchange", "{\"selectedRowKeys\":[\"PO-001\",\"PO-999\"],\"selectedRows\":[{\"no\":\"PO-001\",\"vendor\":\"PT Alfa Jaya\",\"amount\":1}]}");
    await r.Fire("oneuichange", "{\"pagination\":{\"current\":2,\"pageSize\":5},\"filters\":{\"vendor\":[\"PT Alfa Jaya\"],\"no\":null},\"sorter\":{\"columnKey\":\"amount\",\"field\":\"amount\",\"order\":\"descend\"}}");
    await r.Fire("oneuirowclick", "{\"record\":{\"no\":\"PO-002\",\"vendor\":\"Someone else\",\"amount\":1},\"index\":1,\"event\":{\"isTrusted\":true}}");
    var rowClicks = 0;
    var unknownClick = rowClick;
    await r.Fire("oneuirowclick", "{\"record\":{\"no\":\"PO-999\"},\"index\":0}");
    rowClicks += ReferenceEquals(unknownClick, rowClick) ? 0 : 1;
    Check("events: table rows come from the server's DataSource by key (forged copies and unknown keys ignored); change (page, filters, sorter); row click",
        keys is ["PO-001", "PO-999"] && sel?.SelectedRows is [var picked] && ReferenceEquals(picked, orders[0]) && rowClicks == 0
        && ReferenceEquals(rowClick?.Record, orders[1])
        && change is { Current: 2, PageSize: 5, Sorter: { ColumnKey: "amount", Order: SortOrder.Descend } } && change.Filters.Count == 1 && change.Filters["vendor"] is ["PT Alfa Jaya"]
        && rowClick is { Record.No: "PO-002", Index: 1 }, $"{keys?.Count} {sel} {change} {rowClick}");
    r.Dispose();

    r = new CaptureRenderer();
    var okCount = 0; var open = true; ModalCancelEventArgs? cancel = null;
    await r.Render<EuiModal>(new() { ["Open"] = true, ["OnOk"] = CbNone(() => okCount++), ["OpenChanged"] = Cb<bool>(v => open = v), ["OnCancel"] = Cb<ModalCancelEventArgs>(v => cancel = v) });
    var prevented = r.Attributes.ContainsKey("__internal_preventDefault_euiok") && r.Attributes.ContainsKey("__internal_preventDefault_euicancel");
    await r.Fire("oneuiok", "{\"originalEvent\":{}}");
    var stillOpen = open;
    await r.Fire("oneuicancel", "{\"trigger\":\"escape\",\"originalEvent\":{}}");
    Check("events: modal OK calls OnOk only (the app closes it); cancel calls OnCancel(trigger) then OpenChanged(false)",
        prevented && okCount == 1 && stillOpen && cancel == new ModalCancelEventArgs(ModalCancelTrigger.Escape) && !open, $"{prevented} {okCount} {stillOpen} {cancel} {open}");
    r.Dispose();

    r = new CaptureRenderer();
    open = true;
    await r.Render<EuiModal>(new() { ["Open"] = true, ["OpenChanged"] = Cb<bool>(v => open = v) });
    await r.Fire("oneuiok", "{}");
    Check("events: modal with only @bind-Open closes on OK through OpenChanged", !open, open.ToString());
    r.Dispose();

    r = new CaptureRenderer();
    await r.Render<EuiModal>(new() { ["Open"] = true });
    Check("events: modal without callbacks closes by itself (no prevent-default)", !r.Attributes.Keys.Any(k => k.StartsWith("__internal_preventDefault")), string.Join(",", r.Attributes.Keys));
    r.Dispose();

    r = new CaptureRenderer();
    open = true; DrawerCloseEventArgs? drawerClose = null; bool? afterOpen = null;
    await r.Render<EuiDrawer>(new() { ["Open"] = true, ["OpenChanged"] = Cb<bool>(v => open = v), ["OnClose"] = Cb<DrawerCloseEventArgs>(v => drawerClose = v), ["OnAfterOpenChange"] = Cb<bool>(v => afterOpen = v) });
    await r.Fire("oneuiclose", "{\"trigger\":\"mask\"}");
    await r.Fire("oneuiafteropenchange", "{\"open\":false}");
    Check("events: drawer close prevented, OnClose(trigger), OpenChanged(false), OnAfterOpenChange",
        r.Attributes.ContainsKey("__internal_preventDefault_euiclose") && drawerClose == new DrawerCloseEventArgs(DrawerCloseTrigger.Mask) && !open && afterOpen == false, $"{drawerClose} {open} {afterOpen}");
    r.Dispose();

    r = new CaptureRenderer();
    var collapsed = false; var reloads = 0;
    await r.Render<EuiCard>(new() { ["Collapsed"] = false, ["CollapsedChanged"] = Cb<bool>(v => collapsed = v), ["OnReload"] = CbNone(() => reloads++) });
    await r.Fire("oneuicollapse", "{\"collapsed\":true}");
    await r.Fire("oneuireload", "{}");
    Check("events: card CollapsedChanged, OnReload", collapsed && reloads == 1, $"{collapsed} {reloads}");
    r.Dispose();

    // input: per-keystroke binding; echoes of earlier keystrokes do not overwrite newer typing
    r = new CaptureRenderer();
    string? typed = null; string? committed = null; string? entered = null; string? searched = null;
    var inputParams = new Dictionary<string, object?> { ["Value"] = "", ["ValueChanged"] = Cb<string>(v => typed = v), ["OnChange"] = Cb<string>(v => committed = v), ["OnPressEnter"] = Cb<string>(v => entered = v), ["OnSearch"] = Cb<string>(v => searched = v) };
    await r.Render<EuiInputSearch>(inputParams);
    await r.Fire("oneuiinput", "{\"value\":\"a\"}");
    await r.Fire("oneuiinput", "{\"value\":\"ab\"}");
    var bindOk = typed == "ab";
    inputParams["Value"] = "a"; // the app's echo of the first keystroke arrives late
    await r.Render<EuiInputSearch>(inputParams);
    var echoKept = r.Attributes["value"] as string == "ab";
    inputParams["Value"] = "ab";
    await r.Render<EuiInputSearch>(inputParams);
    var caughtUp = r.Attributes["value"] as string == "ab";
    inputParams["Value"] = ""; // the app clears the field
    await r.Render<EuiInputSearch>(inputParams);
    var cleared = r.Attributes["value"] as string == "";
    await r.Fire("oneuichange", "{\"value\":\"ab\"}");
    await r.Fire("oneuipressenter", "{\"value\":\"ab\"}");
    await r.Fire("oneuisearch", "{\"value\":\"PO-001\"}");
    Check("events: input binds per keystroke, late echoes keep newer text, app value replaces it; change / press-enter / search",
        bindOk && echoKept && caughtUp && cleared && committed == "ab" && entered == "ab" && searched == "PO-001", $"{typed} {echoKept} {caughtUp} {cleared} {committed} {entered} {searched}");
    r.Dispose();

    r = new CaptureRenderer();
    typed = null;
    await r.Render<EuiTextarea>(new() { ["Value"] = "", ["ValueChanged"] = Cb<string>(v => typed = v), ["BindOn"] = FieldBindEvent.Change });
    var noInputHandler = !r.Handlers.ContainsKey("oneuiinput");
    await r.Fire("oneuichange", "{\"value\":\"Kirim pagi\"}");
    Check("events: textarea BindOn=Change binds on the change event only", noInputHandler && typed == "Kirim pagi", $"{noInputHandler} {typed}");
    r.Dispose();

    r = new CaptureRenderer();
    string? one = null; IReadOnlyList<string>? many = null; SelectChangeEventArgs<Item>? selChange = null; string? search = null;
    await r.Render<EuiSelect<Item>>(new() { ["Options"] = new[] { new Item("chair", "Office chairs", "pcs") }, ["OptionTypeInfo"] = TestJson.Default.Item, ["ValueChanged"] = Cb<string?>(v => one = v), ["OnChange"] = Cb<SelectChangeEventArgs<Item>>(v => selChange = v), ["OnSearch"] = Cb<string>(v => search = v) });
    await r.Fire("oneuichange", "{\"value\":\"chair\",\"option\":{\"value\":\"chair\",\"label\":\"Office chairs\",\"unit\":\"pcs\"}}");
    await r.Fire("oneuisearch", "{\"value\":\"of\"}");
    var singleOk = one == "chair" && selChange?.Options is [{ Unit: "pcs" }] && search == "of";
    await r.Fire("oneuichange", "{\"value\":\"forged\",\"option\":{\"value\":\"forged\",\"label\":\"x\",\"unit\":\"x\"}}");
    singleOk &= one == "forged" && selChange?.Options.Count == 0;
    r.Dispose();
    r = new CaptureRenderer();
    await r.Render<EuiSelect<SelectOption>>(new() { ["Multiple"] = true, ["ValuesChanged"] = Cb<IReadOnlyList<string>>(v => many = v) });
    await r.Fire("oneuichange", "{\"value\":[\"chair\",7],\"option\":[]}");
    Check("events: select single (option read back as Item), search, multiple (numbers as text)", singleOk && many is ["chair", "7"], $"{one} {selChange} {search} {many?.Count}");
    r.Dispose();
}

// ---------- EditForm: the bound field is validated on change and shows status="error" while invalid
{
    var model = new FormModel();
    var ctx = new EditContext(model);
    var messages = new ValidationMessageStore(ctx);
    RenderFragment Field<T>(Dictionary<string, object?> parameters) where T : IComponent => b =>
    {
        b.OpenComponent<T>(0);
        b.AddMultipleAttributes(1, parameters!);
        b.CloseComponent();
    };
    Dictionary<string, object?> InForm(RenderFragment field) => new() { ["Value"] = ctx, ["IsFixed"] = false, ["ChildContent"] = field };

    messages.Add(new FieldIdentifier(model, nameof(FormModel.Vendor)), "Vendor is required");
    messages.Add(new FieldIdentifier(model, nameof(FormModel.Delivery)), "Pick a date");
    messages.Add(new FieldIdentifier(model, nameof(FormModel.Period)), "Pick a period");
    html = await Render<CascadingValue<EditContext>>(InForm(b =>
    {
        Field<EuiInput>(new() { ["Value"] = model.Vendor, ["ValueChanged"] = Cb<string>(v => model.Vendor = v), ["ValueExpression"] = (Expression<Func<string?>>)(() => model.Vendor), ["Status"] = FieldStatus.Warning })(b);
        Field<EuiTextarea>(new() { ["Value"] = model.Note, ["ValueChanged"] = Cb<string>(v => model.Note = v), ["ValueExpression"] = (Expression<Func<string?>>)(() => model.Note), ["Status"] = FieldStatus.Warning })(b);
        Field<EuiSelect<SelectOption>>(new() { ["Value"] = model.Vendor, ["ValueChanged"] = Cb<string?>(v => model.Vendor = v), ["ValueExpression"] = (Expression<Func<string?>>)(() => model.Vendor) })(b);
        Field<EuiDatePicker>(new() { ["Value"] = model.Delivery, ["ValueChanged"] = Cb<string?>(v => model.Delivery = v), ["ValueExpression"] = (Expression<Func<string?>>)(() => model.Delivery) })(b);
        Field<EuiRangePicker>(new() { ["Value"] = model.Period, ["ValueChanged"] = Cb<DateRange?>(v => model.Period = v), ["ValueExpression"] = (Expression<Func<DateRange?>>)(() => model.Period) })(b);
    }));
    Check("edit form: fields with messages show status=\"error\" (over their own status); a valid field keeps its own status",
        html == "<eui-input value=\"\" status=\"error\"></eui-input><eui-textarea value=\"\" status=\"warning\"></eui-textarea><eui-select value=\"null\" status=\"error\"></eui-select>"
        + "<eui-date-picker value=\"\" status=\"error\"></eui-date-picker><eui-range-picker value=\"null\" status=\"error\"></eui-range-picker>", html);
    html = await Render<EuiInput>(new() { ["Value"] = "x", ["ValueExpression"] = (Expression<Func<string?>>)(() => model.Vendor) });
    Check("edit form: without an EditForm the expression changes nothing", html == "<eui-input value=\"x\"></eui-input>", html);
    // a new form for the interactive checks (the static renderer above keeps its components alive)
    ctx = new EditContext(model);
    messages = new ValidationMessageStore(ctx);
    var r = new CaptureRenderer();
    var changed = new List<string>();
    ctx.OnFieldChanged += (_, e) => changed.Add(e.FieldIdentifier.FieldName);
    await r.Render<CascadingValue<EditContext>>(InForm(b =>
    {
        Field<EuiInput>(new() { ["Value"] = model.Vendor, ["ValueChanged"] = Cb<string>(v => model.Vendor = v), ["ValueExpression"] = (Expression<Func<string?>>)(() => model.Vendor) })(b);
    }));
    var validBefore = !r.Attributes.ContainsKey("status");
    await r.Fire("oneuiinput", "{\"value\":\"PT Alfa Jaya\"}");
    var notified = changed is ["Vendor"] && model.Vendor == "PT Alfa Jaya";
    await r.Dispatcher.InvokeAsync(() => { messages.Add(new FieldIdentifier(model, nameof(FormModel.Vendor)), "Unknown vendor"); ctx.NotifyValidationStateChanged(); });
    var shownError = r.Attributes.TryGetValue("status", out var st) && st as string == "error";
    await r.Dispatcher.InvokeAsync(() => { messages.Clear(); ctx.NotifyValidationStateChanged(); });
    var cleared = !r.Attributes.ContainsKey("status");
    r.Dispose();
    var handlerField = typeof(EditContext).GetField(nameof(EditContext.OnValidationStateChanged), BindingFlags.Instance | BindingFlags.NonPublic);
    var handlers = handlerField?.GetValue(ctx) as Delegate;
    Check("edit form: input change notifies the field; validation state re-renders status; dispose unsubscribes",
        validBefore && notified && shownError && cleared && handlerField is not null && handlers is null, $"{validBefore} {notified} {shownError} {cleared} {handlerField} {handlers?.GetInvocationList().Length}");

    r = new CaptureRenderer();
    changed.Clear();
    await r.Render<CascadingValue<EditContext>>(InForm(b =>
    {
        Field<EuiSelect<SelectOption>>(new() { ["Multiple"] = true, ["Values"] = model.Items, ["ValuesChanged"] = Cb<IReadOnlyList<string>>(v => model.Items = v), ["ValuesExpression"] = (Expression<Func<IReadOnlyList<string>>>)(() => model.Items) })(b);
    }));
    await r.Fire("oneuichange", "{\"value\":[\"chair\"]}");
    Check("edit form: select @bind-Values notifies its field", changed is ["Items"] && model.Items is ["chair"], string.Join(",", changed));
    r.Dispose();

    r = new CaptureRenderer();
    changed.Clear();
    await r.Render<CascadingValue<EditContext>>(InForm(b =>
    {
        Field<EuiDatePicker>(new() { ["Value"] = model.Delivery, ["ValueChanged"] = Cb<string?>(v => model.Delivery = v), ["ValueExpression"] = (Expression<Func<string?>>)(() => model.Delivery) })(b);
        Field<EuiRangePicker>(new() { ["Value"] = model.Period, ["ValueChanged"] = Cb<DateRange?>(v => model.Period = v), ["ValueExpression"] = (Expression<Func<DateRange?>>)(() => model.Period) })(b);
    }));
    await r.Fire("oneuichange", "{\"value\":[\"2026-01-01\",\"2026-01-31\"],\"dateStrings\":[]}"); // the range picker's handler (last one wins)
    Check("edit form: range picker change notifies its field", changed is ["Period"] && model.Period == new DateRange("2026-01-01", "2026-01-31"), string.Join(",", changed));
    r.Dispose();
}

// ---------- EuiSelectOf<TOption, TValue>: typed values as option text and back
{
    var ids = new[] { new SelectOption("12", "PT Alfa Jaya"), new SelectOption("15", "CV Beta Mandiri") };
    html = await Render<EuiSelectOf<SelectOption, int?>>(new() { ["Options"] = ids, ["Value"] = (int?)12, ["ValueChanged"] = Cb<int?>(_ => { }) });
    var intOk = html.Contains($"value=\"{Q}12{Q}\"");
    html = await Render<EuiSelectOf<SelectOption, int?>>(new() { ["Value"] = (int?)null, ["ValueChanged"] = Cb<int?>(_ => { }) });
    intOk &= html == "<eui-select value=\"null\"></eui-select>";
    html = await Render<EuiSelectOf<SelectOption, decimal>>(new() { ["DefaultValue"] = 12.5m });
    intOk &= html == $"<eui-select default-value=\"{Q}12.5{Q}\"></eui-select>";
    var g1 = Guid.Parse("6f9619ff-8b86-d011-b42d-00c04fc964ff");
    html = await Render<EuiSelectOf<SelectOption, Guid>>(new() { ["Multiple"] = true, ["Values"] = new[] { g1 }, ["ValuesChanged"] = Cb<IReadOnlyList<Guid>>(_ => { }) });
    var guidOk = html.Contains($"value=\"{J("[\"6f9619ff-8b86-d011-b42d-00c04fc964ff\"]")}\"");
    html = await Render<EuiSelectOf<SelectOption, OrderStatus>>(new() { ["Multiple"] = true, ["DefaultValues"] = new[] { OrderStatus.Approved, OrderStatus.Draft } });
    var enumOk = html.Contains($"default-value=\"{J("[\"Approved\",\"Draft\"]")}\"") && html.Contains("mode=\"multiple\"");
    Check("select of: int?, decimal (invariant), Guid and enum values written as option text; bound null writes value=\"null\"", intOk && guidOk && enumOk, $"{intOk} {guidOk} {enumOk} {html}");

    var r = new CaptureRenderer();
    int? vendorId = 1; var calls = 0;
    await r.Render<EuiSelectOf<SelectOption, int?>>(new() { ["Options"] = ids, ["Value"] = vendorId, ["ValueChanged"] = Cb<int?>(v => { vendorId = v; calls++; }) });
    await r.Fire("oneuichange", "{\"value\":\"15\"}");
    var picked = vendorId == 15;
    await r.Fire("oneuichange", "{\"value\":12}"); // a number from an option of an own type
    picked &= vendorId == 12;
    await r.Fire("oneuichange", "{\"value\":null}");
    var cleared = vendorId is null;
    await r.Fire("oneuichange", "{\"value\":\"forged\"}");
    Check("select of: single value read back as int?; clear gives null; text that is no int is dropped (null)", picked && cleared && vendorId is null && calls == 4, $"{picked} {cleared} {vendorId} {calls}");
    r.Dispose();

    r = new CaptureRenderer();
    IReadOnlyList<OrderStatus>? statuses = null;
    await r.Render<EuiSelectOf<SelectOption, OrderStatus>>(new() { ["Multiple"] = true, ["Values"] = Array.Empty<OrderStatus>(), ["ValuesChanged"] = Cb<IReadOnlyList<OrderStatus>>(v => statuses = v) });
    await r.Fire("oneuichange", "{\"value\":[\"Approved\",\"Unknown\",\"Draft\"]}");
    var enumsRead = statuses is [OrderStatus.Approved, OrderStatus.Draft];
    r.Dispose();
    r = new CaptureRenderer();
    IReadOnlyList<long>? longs = null; Guid? guid = null;
    await r.Render<EuiSelectOf<SelectOption, long>>(new() { ["Multiple"] = true, ["ValuesChanged"] = Cb<IReadOnlyList<long>>(v => longs = v) });
    await r.Fire("oneuichange", "{\"value\":[\"9000000000\",7]}");
    r.Dispose();
    r = new CaptureRenderer();
    await r.Render<EuiSelectOf<SelectOption, Guid?>>(new() { ["ValueChanged"] = Cb<Guid?>(v => guid = v) });
    await r.Fire("oneuichange", "{\"value\":\"6f9619ff-8b86-d011-b42d-00c04fc964ff\"}");
    Check("select of: multiple enums by name (unknown names dropped), longs, Guid?", enumsRead && longs is [9000000000L, 7L] && guid == g1, $"{enumsRead} {longs?.Count} {guid}");
    r.Dispose();

    r = new CaptureRenderer();
    DateOnly? day = null;
    var dayParams = new Dictionary<string, object?>
    {
        ["Value"] = new DateOnly(2026, 1, 31),
        ["ValueChanged"] = Cb<DateOnly>(v => day = v),
        ["ParseValue"] = (Func<string, DateOnly>)(s => DateOnly.ParseExact(s, "yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture)),
        ["FormatValue"] = (Func<DateOnly, string>)(d => d.ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture)),
    };
    await r.Render<EuiSelectOf<SelectOption, DateOnly>>(dayParams);
    var written = r.Attributes.TryGetValue("value", out var dv) && dv as string == "\"2026-01-31\"";
    await r.Fire("oneuichange", "{\"value\":\"2026-02-01\"}");
    var read = day == new DateOnly(2026, 2, 1);
    r.Dispose();
    string? error = null;
    try { await Render<EuiSelectOf<SelectOption, DateOnly>>(new() { ["Value"] = new DateOnly(2026, 1, 31) }); }
    catch (InvalidOperationException ex) { error = ex.Message; }
    Check("select of: own types through ParseValue / FormatValue; without them a clear error", written && read && error?.Contains("ParseValue") == true, $"{written} {read} {error}");
}

// ---------- EuiSelectOf in an EditForm: the typed field is validated on change and shows status="error"
{
    var model = new FormModel();
    var ctx = new EditContext(model);
    var messages = new ValidationMessageStore(ctx);
    var changed = new List<string>();
    ctx.OnFieldChanged += (_, e) => changed.Add(e.FieldIdentifier.FieldName);
    RenderFragment SelectOf(Dictionary<string, object?> parameters, bool multiple) => b =>
    {
        if (multiple) b.OpenComponent<EuiSelectOf<SelectOption, OrderStatus>>(0);
        else b.OpenComponent<EuiSelectOf<SelectOption, int?>>(0);
        b.AddMultipleAttributes(1, parameters!);
        b.CloseComponent();
    };
    var r = new CaptureRenderer();
    await r.Render<CascadingValue<EditContext>>(new()
    {
        ["Value"] = ctx, ["IsFixed"] = false,
        ["ChildContent"] = SelectOf(new() { ["Value"] = model.VendorId, ["ValueChanged"] = Cb<int?>(v => model.VendorId = v), ["ValueExpression"] = (Expression<Func<int?>>)(() => model.VendorId), ["Status"] = FieldStatus.Warning }, false),
    });
    var ownStatus = r.Attributes.TryGetValue("status", out var s0) && s0 as string == "warning";
    await r.Fire("oneuichange", "{\"value\":\"15\"}");
    var notified = changed is ["VendorId"] && model.VendorId == 15;
    await r.Dispatcher.InvokeAsync(() => { messages.Add(new FieldIdentifier(model, nameof(FormModel.VendorId)), "Vendor is blocked"); ctx.NotifyValidationStateChanged(); });
    var shownError = r.Attributes.TryGetValue("status", out var s1) && s1 as string == "error";
    r.Dispose();

    changed.Clear();
    r = new CaptureRenderer();
    await r.Render<CascadingValue<EditContext>>(new()
    {
        ["Value"] = ctx, ["IsFixed"] = false,
        ["ChildContent"] = SelectOf(new() { ["Multiple"] = true, ["Values"] = model.Statuses, ["ValuesChanged"] = Cb<IReadOnlyList<OrderStatus>>(v => model.Statuses = v), ["ValuesExpression"] = (Expression<Func<IReadOnlyList<OrderStatus>>>)(() => model.Statuses) }, true),
    });
    await r.Fire("oneuichange", "{\"value\":[\"Approved\"]}");
    var many = changed is ["Statuses"] && model.Statuses is [OrderStatus.Approved];
    r.Dispose();
    Check("edit form: EuiSelectOf @bind-Value / @bind-Values notify their typed field; messages show status=\"error\"", ownStatus && notified && shownError && many, $"{ownStatus} {notified} {shownError} {many}");
}

// ---------- table: rows are written on every render by default; with CacheData only when the data changes
{
    var r0 = new CaptureRenderer();
    var plain = new CountingRows(orders);
    RenderFragment Plain() => b =>
    {
        b.OpenComponent<EuiTable<Order>>(0);
        b.AddComponentParameter(1, "DataSource", plain);
        b.AddComponentParameter(2, "ItemTypeInfo", TestJson.Default.Order);
        b.AddComponentParameter(3, "Columns", columns);
        b.AddComponentParameter(4, "RowKey", "no");
        b.CloseComponent();
    };
    await r0.Render<Host>(new() { ["ChildContent"] = Plain() });
    plain.Rows.Add(new Order("PO-009", "PT Gamma Sentosa", 500m)); // changed in place
    await r0.Render<Host>(new() { ["ChildContent"] = Plain() });
    Check("table: without CacheData a list changed in place shows on the next render", plain.Enumerations == 2 && (r0.Attributes["data-source"] as string)!.Contains("PO-009"), $"{plain.Enumerations}");
    r0.Dispose();
}
{
    var r = new CaptureRenderer();
    var data = new CountingRows(orders);
    EuiTable<Order>? table = null;
    RenderFragment TableOf(IEnumerable<Order> rows, IReadOnlyList<TableColumn> cols) => b =>
    {
        b.OpenComponent<EuiTable<Order>>(0);
        b.AddComponentParameter(1, "DataSource", rows);
        b.AddComponentParameter(2, "ItemTypeInfo", TestJson.Default.Order);
        b.AddComponentParameter(3, "Columns", cols);
        b.AddComponentParameter(4, "RowKey", "no");
        b.AddComponentParameter(5, "CacheData", true);
        b.AddComponentReferenceCapture(6, c => table = (EuiTable<Order>)c);
        b.CloseComponent();
    };
    await r.Render<Host>(new() { ["ChildContent"] = TableOf(data, columns) });
    await r.Render<Host>(new() { ["ChildContent"] = TableOf(data, columns) }); // a parent re-render, same data
    var once = data.Enumerations == 1;
    data.Rows.Add(new Order("PO-003", "PT Gamma Sentosa", 500m)); // changed in place: not seen until Refresh
    await r.Render<Host>(new() { ["ChildContent"] = TableOf(data, columns) });
    var stillOnce = data.Enumerations == 1 && !(r.Attributes["data-source"] as string)!.Contains("PO-003");
    await r.Dispatcher.InvokeAsync(() => table!.Refresh());
    var refreshed = data.Enumerations == 2 && (r.Attributes["data-source"] as string)!.Contains("PO-003");
    var other = new CountingRows(orders);
    await r.Render<Host>(new() { ["ChildContent"] = TableOf(other, [new TableColumn("Vendor", "vendor")]) });
    var newData = other.Enumerations == 1 && !(r.Attributes["data-source"] as string)!.Contains("PO-003") && (r.Attributes["columns"] as string) == "[{\"title\":\"Vendor\",\"dataIndex\":\"vendor\"}]";
    Check("table: with CacheData the same DataSource is not serialized again on re-render; Refresh and a new list or columns are", once && stillOnce && refreshed && newData, $"{once} {stillOnce} {refreshed} {newData}");
    r.Dispose();
}

// ---------- modal / drawer: one-way Open acts only when its value changes
{
    var r = new CaptureRenderer();
    await r.Render<EuiModal>(new() { ["Open"] = true });
    var openAtFirst = r.Attributes.ContainsKey("open");
    await r.Fire("oneuiopenchange", "{\"open\":false}"); // closed by itself (OK / × / Esc without callbacks)
    var followed = !r.Attributes.ContainsKey("open");
    await r.Render<EuiModal>(new() { ["Open"] = true, ["Title"] = "x" }); // the parent re-renders, Open still true
    var stayedClosed = !r.Attributes.ContainsKey("open");
    await r.Render<EuiModal>(new() { ["Open"] = true });
    stayedClosed &= !r.Attributes.ContainsKey("open");
    await r.Render<EuiModal>(new() { ["Open"] = false });
    await r.Render<EuiModal>(new() { ["Open"] = true }); // the app opens it again: false -> true
    Check("modal: one-way Open follows a self-close, a re-render with the same Open does not reopen it, false -> true does",
        openAtFirst && followed && stayedClosed && r.Attributes.ContainsKey("open"), $"{openAtFirst} {followed} {stayedClosed}");
    r.Dispose();

    r = new CaptureRenderer();
    await r.Render<EuiModal>(new() { ["Open"] = false });
    await r.Fire("oneuiopenchange", "{\"open\":true}"); // opened from script
    var selfOpened = r.Attributes.ContainsKey("open");
    await r.Render<EuiModal>(new() { ["Open"] = false, ["Title"] = "x" });
    var keptOpen = r.Attributes.ContainsKey("open");
    await r.Render<EuiModal>(new() { ["Open"] = true });
    await r.Render<EuiModal>(new() { ["Open"] = false }); // true -> false closes it
    Check("modal: a re-render with the same Open keeps a self-open; a change to false closes it",
        selfOpened && keptOpen && !r.Attributes.ContainsKey("open"), $"{selfOpened} {keptOpen}");
    r.Dispose();

    r = new CaptureRenderer();
    var open = true;
    await r.Render<EuiModal>(new() { ["Open"] = true, ["OpenChanged"] = Cb<bool>(v => open = v) });
    await r.Fire("oneuiopenchange", "{\"open\":false}"); // e.g. close() from script
    Check("modal: a self-close raises OpenChanged(false)", !open && !r.Attributes.ContainsKey("open"), open.ToString());
    r.Dispose();

    r = new CaptureRenderer();
    var drawerParams = new Dictionary<string, object?> { ["Open"] = true };
    await r.Render<EuiDrawer>(drawerParams);
    await r.Fire("oneuiopenchange", "{\"open\":false}");
    followed = !r.Attributes.ContainsKey("open");
    await r.Render<EuiDrawer>(drawerParams); // the parent re-renders, Open still true
    stayedClosed = !r.Attributes.ContainsKey("open");
    await r.Render<EuiDrawer>(new() { ["Open"] = false });
    await r.Render<EuiDrawer>(drawerParams);
    Check("drawer: one-way Open follows a self-close, a re-render with the same Open does not reopen it, false -> true does",
        followed && stayedClosed && r.Attributes.ContainsKey("open"), $"{followed} {stayedClosed}");
    r.Dispose();
}

// ---------- IEuiDialogs: JavaScript calls, answer, cancel, cleanup
{
    var js = new FakeJs();
    var dialogs = new EuiDialogs(js);
    var answer = dialogs.ShowAsync(DialogType.Confirm, new DialogOptions { Title = "Delete PR-0012?", Content = "<b>x</b>", OkDanger = true, OkText = "Delete", Width = "480" });
    var call = js.Module.Calls.Single();
    var configOk = js.Imported == EuiDialogs.ModulePath && call.Name == "openDialog" && (string)call.Args[1]! == "confirm"
        && (string)call.Args[2]! == "{\"title\":\"Delete PR-0012?\",\"content\":\"\\u003Cb\\u003Ex\\u003C/b\\u003E\",\"okText\":\"Delete\",\"okButtonDanger\":true,\"width\":480}";
    js.Module.Answers[(string)call.Args[0]!].SetResult(true);
    var okAnswer = await answer;
    var info = dialogs.InfoAsync("Saved");
    js.Module.Answers[(string)js.Module.Calls[^1].Args[0]!].SetResult(true);
    var infoOk = await info && (string)js.Module.Calls[^1].Args[1]! == "info" && js.Module.Calls[^1].Args[2] as string == "{\"title\":\"Saved\"}";
    Check("dialogs: openDialog with type and JSON options (text, never HTML), OK answers true, module imported once",
        configOk && okAnswer && infoOk && js.Imports == 1, $"{js.Imported} {call.Name} {string.Join(" | ", call.Args)}");

    using var cts = new CancellationTokenSource();
    var cancelled = dialogs.ConfirmAsync("Leave the page?", cancellationToken: cts.Token);
    var cancelId = (string)js.Module.Calls[^1].Args[0]!;
    cts.Cancel();
    var threw = false;
    try { await cancelled; } catch (OperationCanceledException) { threw = true; }
    var closedOnCancel = js.Module.Calls.Any(c => c.Name == "closeDialog" && (string)c.Args[0]! == cancelId);

    var pending = dialogs.WarningAsync("Budget almost used up");
    var pendingId = (string)js.Module.Calls[^1].Args[0]!;
    await dialogs.DisposeAsync();
    var closedOnDispose = js.Module.Calls.Any(c => c.Name == "closeDialog" && (string)c.Args[0]! == pendingId) && js.Module.Disposed;
    var disposedThrows = false;
    try { await dialogs.InfoAsync("x"); } catch (ObjectDisposedException) { disposedThrows = true; }
    Check("dialogs: cancel closes the dialog and throws; dispose closes open dialogs and the module",
        threw && closedOnCancel && closedOnDispose && disposedThrows, $"{threw} {closedOnCancel} {closedOnDispose} {disposedThrows}");

    var services = new Microsoft.Extensions.DependencyInjection.ServiceCollection().AddEssentialUI();
    Check("dialogs: AddEssentialUI registers IEuiDialogs per session",
        services.Single(s => s.ServiceType == typeof(IEuiDialogs)) is { Lifetime: Microsoft.Extensions.DependencyInjection.ServiceLifetime.Scoped, ImplementationType: var t } && t == typeof(EuiDialogs), services.Count.ToString());
}

// ---------- EuiTooltip / EuiSpin / EuiEmpty / EuiPagination / IEuiMessages
{
    html = await Render<EuiTooltip>(new() { ["Title"] = "Approve this request", ["Placement"] = TooltipPlacement.BottomLeft, ["Trigger"] = TooltipTrigger.Click, ["Color"] = "danger", ["Arrow"] = false, ["MouseEnterDelay"] = 0.5, ["TitleContent"] = Text("Rich"), ["ChildContent"] = Text("Approve") });
    Check("tooltip: typed attributes, title slot, no open when one-way false",
        html.StartsWith("<eui-tooltip ") && html.Contains("title=\"Approve this request\"") && html.Contains("placement=\"bottomLeft\"") && html.Contains("trigger=\"click\"") && html.Contains("color=\"danger\"")
        && html.Contains("arrow=\"false\"") && html.Contains("mouse-enter-delay=\"0.5\"") && !html.Contains("open") && html.Contains(">Approve<span slot=\"title\">Rich</span></eui-tooltip>"), html);
    html = await Render<EuiTooltip>(new() { ["Open"] = false, ["OpenChanged"] = Cb<bool>(_ => { }) });
    Check("tooltip: @bind-Open writes open=\"false\" (controlled)", html == "<eui-tooltip open=\"false\"></eui-tooltip>", html);

    html = await Render<EuiSpin>(new() { ["Spinning"] = false, ["Size"] = SpinSize.Large, ["Tip"] = "Loading orders", ["Delay"] = 300, ["Fullscreen"] = true, ["Locale"] = new JsonObject { ["loading"] = "Memuat" }, ["IndicatorContent"] = Text("*"), ["ChildContent"] = Text("Orders") });
    Check("spin: spinning=false, size, tip, delay, fullscreen, locale, indicator slot",
        html.Contains("spinning=\"false\"") && html.Contains("size=\"large\"") && html.Contains("tip=\"Loading orders\"") && html.Contains("delay=\"300\"") && html.Contains(" fullscreen") && html.Contains($"locale=\"{J("{\"loading\":\"Memuat\"}")}\"") && html.Contains(">Orders<span slot=\"indicator\">*</span></eui-spin>"), html);
    html = await Render<EuiSpin>(new());
    Check("spin: defaults write nothing", html == "<eui-spin></eui-spin>", html);

    html = await Render<EuiEmpty>(new() { ["Image"] = EmptyImage.Simple, ["Description"] = "123", ["ChildContent"] = Text("Add") });
    Check("empty: preset image, description as JSON text, footer", html == $"<eui-empty image=\"simple\" description=\"{Q}123{Q}\">Add</eui-empty>", html);
    html = await Render<EuiEmpty>(new() { ["ImageUrl"] = "/img/empty.png", ["HideDescription"] = true, ["ImageStyle"] = new Dictionary<string, string> { ["height"] = "60px" } });
    Check("empty: image URL, description hidden, image style JSON",
        html.Contains($"image=\"{Q}/img/empty.png{Q}\"") && html.Contains("description=\"false\"") && html.Contains($"image-style=\"{J("{\"height\":\"60px\"}")}\""), html);
    html = await Render<EuiEmpty>(new() { ["Image"] = EmptyImage.None });
    Check("empty: no picture", html == "<eui-empty image=\"false\"></eui-empty>", html);

    html = await Render<EuiPagination>(new() { ["Current"] = 3, ["PageSize"] = 20, ["Total"] = 230, ["ShowSizeChanger"] = true, ["PageSizeOptions"] = new[] { 20, 50 }, ["ShowQuickJumper"] = true, ["Variant"] = PaginationVariant.Pills, ["Size"] = PaginationSize.Small, ["Align"] = PaginationAlign.Center, ["HideOnSinglePage"] = true, ["Disabled"] = true });
    Check("pagination: typed attributes",
        html.Contains("current=\"3\"") && html.Contains("page-size=\"20\"") && html.Contains("total=\"230\"") && html.Contains(" show-size-changer") && html.Contains($"page-size-options=\"{J("[20,50]")}\"")
        && html.Contains(" show-quick-jumper") && html.Contains("variant=\"pills\"") && html.Contains("size=\"small\"") && html.Contains("align=\"center\"") && html.Contains(" hide-on-single-page") && html.Contains(" disabled"), html);

    var r = new CaptureRenderer();
    int? page = null; int? size = null; PaginationChangeEventArgs? changed = null; PaginationChangeEventArgs? sized = null;
    await r.Render<EuiPagination>(new() { ["Current"] = 1, ["CurrentChanged"] = Cb<int>(v => page = v), ["PageSizeChanged"] = Cb<int>(v => size = v), ["OnChange"] = Cb<PaginationChangeEventArgs>(v => changed = v), ["OnShowSizeChange"] = Cb<PaginationChangeEventArgs>(v => sized = v) });
    var prevented = r.Attributes.ContainsKey("__internal_preventDefault_euichange") && r.Attributes.ContainsKey("__internal_stopPropagation_euishowsizechange");
    await r.Fire("oneuishowsizechange", "{\"current\":1,\"pageSize\":50}");
    await r.Fire("oneuichange", "{\"current\":2,\"pageSize\":50}");
    Check("events: pagination @bind-Current / @bind-PageSize (change prevented), OnChange, OnShowSizeChange",
        prevented && page == 2 && size == 50 && changed == new PaginationChangeEventArgs(2, 50) && sized == new PaginationChangeEventArgs(1, 50), $"{prevented} {page} {size} {changed} {sized}");
    r.Dispose();

    r = new CaptureRenderer();
    await r.Render<EuiPagination>(new() { ["Total"] = 50 });
    Check("events: pagination without bindings moves by itself", !r.Attributes.ContainsKey("__internal_preventDefault_euichange") && !r.Handlers.ContainsKey("oneuichange"), string.Join(",", r.Attributes.Keys));
    r.Dispose();

    r = new CaptureRenderer();
    bool? tipOpen = null;
    await r.Render<EuiTooltip>(new() { ["Title"] = "x", ["Open"] = false, ["OpenChanged"] = Cb<bool>(v => tipOpen = v) });
    await r.Fire("oneuiopenchange", "{\"open\":true}");
    Check("events: tooltip OpenChanged", tipOpen == true, tipOpen?.ToString() ?? "null");
    r.Dispose();

    var js = new FakeJs();
    var messages = new EuiMessages(js);
    var handle = await messages.SuccessAsync("<b>Sent</b>", duration: 0);
    var open = js.Module.Calls.Single();
    var openOk = js.Imported == EuiDialogs.ModulePath && open.Name == "openMessage" && (string)open.Args[0]! == handle.Id && (string)open.Args[1]! == "success"
        && (string)open.Args[2]! == "{\"content\":\"\\u003Cb\\u003ESent\\u003C/b\\u003E\",\"duration\":0}";
    await handle.CloseAsync();
    await messages.ShowAsync(MessageType.Loading, new MessageOptions { Content = "Saving", Key = "save", Class = "mt-4" });
    var keyed = js.Module.Calls[^1].Args[1] as string == "loading" && js.Module.Calls[^1].Args[2] as string == "{\"content\":\"Saving\",\"key\":\"save\",\"className\":\"mt-4\"}";
    await messages.DestroyAsync("save");
    var calls = string.Join(",", js.Module.Calls.Select(c => c.Name));
    await messages.DisposeAsync();
    var disposedThrows = false;
    try { await messages.InfoAsync("x"); } catch (ObjectDisposedException) { disposedThrows = true; }
    Check("messages: openMessage with type and JSON (text, never HTML), close by id, destroy, dispose",
        openOk && keyed && calls == "openMessage,closeMessage,openMessage,destroyMessages" && js.Module.Calls.Any(c => c.Name == "closeMessage" && (string)c.Args[0]! == handle.Id) && js.Module.Disposed && disposedThrows && js.Imports == 1,
        $"{calls} {string.Join(" | ", open.Args)}");

    var registered = new Microsoft.Extensions.DependencyInjection.ServiceCollection().AddEssentialUI();
    Check("messages: AddEssentialUI registers IEuiMessages per session",
        registered.Single(s => s.ServiceType == typeof(IEuiMessages)) is { Lifetime: Microsoft.Extensions.DependencyInjection.ServiceLifetime.Scoped, ImplementationType: var mt } && mt == typeof(EuiMessages), registered.Count.ToString());
}

// ---------- IEuiDarkMode: calls the module's setDarkMode / isDarkMode, which lib.module.js exports
{
    var js = new FakeJs();
    var darkMode = new EuiDarkMode(js);
    await darkMode.SetAsync(true);
    var dark = await darkMode.IsDarkAsync();
    var set = js.Module.Calls.FirstOrDefault(c => c.Name == "setDarkMode");
    await darkMode.DisposeAsync();
    var module = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "lib.module.js"));
    var services = new Microsoft.Extensions.DependencyInjection.ServiceCollection().AddEssentialUI();
    Check("dark mode: SetAsync / IsDarkAsync call the module, AddEssentialUI registers IEuiDarkMode",
        js.Imported == EuiDialogs.ModulePath && set.Args is [true, null] && !dark && js.Module.Calls.Any(c => c.Name == "isDarkMode") && js.Module.Disposed
        && module.Contains("export function setDarkMode(dark, from)") && module.Contains("export function isDarkMode()")
        && services.Single(s => s.ServiceType == typeof(IEuiDarkMode)) is { Lifetime: Microsoft.Extensions.DependencyInjection.ServiceLifetime.Scoped, ImplementationType: var t } && t == typeof(EuiDarkMode),
        string.Join(",", js.Module.Calls.Select(c => c.Name)));
}

// ---------- registered events: EuiEvents.cs and the JavaScript initializer list the same names
{
    var csNames = typeof(EssentialUI.Blazor.EventHandlers).GetCustomAttributes<EventHandlerAttribute>().Select(a => a.AttributeName).OrderBy(n => n).ToArray();
    var js = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "lib.module.js"));
    var list = js[(js.IndexOf("const EVENTS = [", StringComparison.Ordinal) + 16)..];
    list = list[..list.IndexOf(']')];
    var jsNames = list.Split(',').Select(s => "oneui" + s.Trim().Trim('\'').Replace("-", "")).OrderBy(n => n).ToArray();
    Check("events: EuiEvents.cs and lib.module.js EVENTS match", csNames.SequenceEqual(jsNames), $"cs: {string.Join(",", csNames)} js: {string.Join(",", jsNames)}");
}

// ---------- enums: every value of every public enum maps to a distinct attribute value, and back
{
    var toAttribute = typeof(EuiEnum).GetMethod(nameof(EuiEnum.ToAttribute))!;
    var fromAttribute = typeof(EuiEnum).GetMethod(nameof(EuiEnum.FromAttribute))!;
    var problems = new List<string>();
    var enumTypes = typeof(EuiEnum).Assembly.GetExportedTypes().Where(t => t.IsEnum).ToArray();
    foreach (var t in enumTypes)
    {
        var seen = new HashSet<string>();
        foreach (var v in Enum.GetValues(t))
        {
            string attr;
            try { attr = (string)toAttribute.MakeGenericMethod(t).Invoke(null, [v])!; }
            catch (TargetInvocationException) { problems.Add($"{t.Name}.{v}: no mapping"); continue; }
            if (attr.Length == 0 || !seen.Add(attr)) problems.Add($"{t.Name}.{v}: '{attr}' empty or repeated");
            var back = fromAttribute.MakeGenericMethod(t).Invoke(null, [attr]);
            if (!Equals(back, v)) problems.Add($"{t.Name}.{v}: '{attr}' reads back as {back}");
        }
    }
    Check($"enums: all {enumTypes.Length} enums map every value to a distinct attribute value and back", problems.Count == 0 && enumTypes.Length >= 30, string.Join("; ", problems));
}

// ---------- EuiTable: cell / expanded-row templates for the rows on the page, summary, resizable
{
    var three = new[] { new Order("PO-001", "PT Alfa Jaya", 3000m), new Order("PO-002", "CV Beta Mandiri", 1250m), new Order("PO-003", "PT Alfa Jaya", 2000m) };
    RenderFragment<Order> bold = o => b => { b.OpenElement(0, "b"); b.AddContent(1, o.Vendor); b.CloseElement(); };
    RenderFragment<Order> notes = o => b => b.AddContent(0, $"Notes {o.No}");
    TableColumn[] templated = [new TableColumn("Number", "no"), new TableColumn<Order>("Vendor", "vendor") { CellTemplate = bold, Filters = [new("PT Alfa Jaya", "PT Alfa Jaya")] }];
    Dictionary<string, object?> Params(TableColumn[] cols, TablePagination? pg = null) => new()
    {
        ["DataSource"] = three, ["ItemTypeInfo"] = TestJson.Default.Order, ["Columns"] = cols, ["RowKey"] = "no",
        ["Pagination"] = pg ?? new TablePagination { PageSize = 2 },
    };

    var p = Params(templated);
    p["ExpandedRowTemplate"] = notes;
    p["ExpandRowByClick"] = true;
    p["DefaultExpandedRowKeys"] = new[] { "PO-002" };
    html = await Render<EuiTable<Order>>(p);
    Check("table templates: a keyed <div slot=\"cell-{key}-{column}\"> per row on the first page; expanded-row template; expandable JSON",
        html.Contains("<div slot=\"cell-PO-001-vendor\"><b>PT Alfa Jaya</b></div>") && html.Contains("<div slot=\"cell-PO-002-vendor\"><b>CV Beta Mandiri</b></div>")
        && !html.Contains("cell-PO-003") && html.Contains("<div slot=\"expanded-PO-001\">Notes PO-001</div>") && !html.Contains("cell-PO-001-no")
        && html.Contains($"expandable=\"{J("{\"expandRowByClick\":true,\"defaultExpandedRowKeys\":[\"PO-002\"]}")}\""), html);

    html = await Render<EuiTable<Order>>(Params(templated, new TablePagination { PageSize = 2, Current = 2 }));
    Check("table templates: a controlled page", html.Contains("cell-PO-003-vendor") && !html.Contains("cell-PO-001") && !html.Contains("expandable="), html);

    TableColumn[] filtered = [new TableColumn("Number", "no"), new TableColumn<Order>("Vendor", "vendor") { CellTemplate = bold, Filters = [new("PT Alfa Jaya", "PT Alfa Jaya")], DefaultFilteredValue = ["PT Alfa Jaya"] }];
    html = await Render<EuiTable<Order>>(Params(filtered));
    Check("table templates: the default filter applies before paging", html.Contains("cell-PO-001-vendor") && html.Contains("cell-PO-003-vendor") && !html.Contains("cell-PO-002"), html);

    TableColumn[] sorted = [new TableColumn("Number", "no") { DefaultSortOrder = SortOrder.Descend }, new TableColumn<Order>("Vendor", "vendor") { CellTemplate = bold }];
    html = await Render<EuiTable<Order>>(Params(sorted));
    Check("table templates: sorted in the browser, so every row gets its templates", html.Contains("cell-PO-001-vendor") && html.Contains("cell-PO-002-vendor") && html.Contains("cell-PO-003-vendor"), html);

    TableColumn[] keyed = [new TableColumn<Order>("Vendor") { Key = "v", DataPath = ["vendor"], CellTemplate = bold, Resizable = false, MinWidth = 80 }];
    p = Params(keyed);
    p["ShowPagination"] = false;
    p["Resizable"] = true;
    p["Summary"] = new[] { new TableSummaryCell("Total") { ColSpan = 1, Align = ColumnAlign.Right, Class = "font-bold" } };
    p["SummaryContent"] = Text("Prices include VAT");
    html = await Render<EuiTable<Order>>(p);
    Check("table: column key for slots, resizable, column resizable / minWidth, summary JSON and slot",
        html.Contains("cell-PO-003-v\"") && html.Contains(" resizable") && html.Contains(J("\"resizable\":false,\"minWidth\":80"))
        && html.Contains($"summary=\"{J("[{\"content\":\"Total\",\"colSpan\":1,\"align\":\"right\",\"className\":\"font-bold\"}]")}\"")
        && html.Contains("<div slot=\"summary\">Prices include VAT</div>"), html);

    var r = new CaptureRenderer();
    await r.Render<EuiTable<Order>>(Params(templated));
    var subscribed = r.Handlers.ContainsKey("oneuichange");
    await r.Fire("oneuichange", "{\"pagination\":{\"current\":2,\"pageSize\":2},\"filters\":{},\"sorter\":{}}");
    Check("table templates: the browser's page change (no OnChange needed) moves the templates to that page's rows",
        subscribed && r.Attributes.TryGetValue("slot", out var slot) && slot as string == "cell-PO-003-vendor", $"{subscribed} {(r.Attributes.TryGetValue("slot", out var s2) ? s2 : null)}");
    r.Dispose();
}

// ---------- checkbox, radio, switch, input number (ChoiceTests.cs)
await ChoiceTests.Run(renderer, Check);
await ParityTests.Run(renderer, Check);
await PopoverTests.Run(renderer, Check);

// ---------- table: expand, column resize, export (TableEventsTests.cs)
await TableEventsTests.Run(renderer, Check);
await DropdownTests.Run(renderer, Check);
await FormTests.Run(renderer, Check);
await NotificationStepsTests.Run(renderer, Check);

Console.WriteLine($"{passed} passed, {failures.Count} failed");
foreach (var f in failures) Console.WriteLine($"FAIL {f}");
return failures.Count == 0 ? 0 : 1;

/// <summary>The components need no services, but the JavaScript runtime EuiTable injects (for ExportAsync; records the calls).</summary>
/// <summary>Services without IJSRuntime (only IServiceProvider itself, as any DI container gives).</summary>
sealed class NoJsServices : IServiceProvider
{
    public object? GetService(Type serviceType) => serviceType == typeof(IServiceProvider) ? this : null;
}

sealed class NoServices : IServiceProvider
{
    public FakeJs Js { get; } = new();
    public object? GetService(Type serviceType) => serviceType == typeof(IJSRuntime) ? Js : serviceType == typeof(IServiceProvider) ? this : null;
}

/// <summary>A row view model: only the fields the table shows.</summary>
record Order(string No, string Vendor, decimal Amount);

/// <summary>The full record behind it, with fields that must never reach the page.</summary>
record PurchaseOrderEntity(string No, string Vendor, decimal Amount, decimal Cost, string InternalNote);

/// <summary>An option type of the app's own, shown with columns.</summary>
record Item(string Value, string Label, string Unit);

/// <summary>The model of an EditForm.</summary>
sealed class FormModel
{
    public string? Vendor { get; set; }
    public string? Note { get; set; }
    public string? Delivery { get; set; }
    public DateRange? Period { get; set; }
    public IReadOnlyList<string> Items { get; set; } = [];
    public int? VendorId { get; set; }
    public IReadOnlyList<OrderStatus> Statuses { get; set; } = [];
}

/// <summary>An enum value of a typed select.</summary>
enum OrderStatus { Draft, Approved, Rejected }

/// <summary>Rows that count how often they are read.</summary>
sealed class CountingRows(IEnumerable<Order> rows) : IEnumerable<Order>
{
    public List<Order> Rows { get; } = [.. rows];
    public int Enumerations { get; private set; }
    public IEnumerator<Order> GetEnumerator()
    {
        Enumerations++;
        return Rows.GetEnumerator();
    }
    System.Collections.IEnumerator System.Collections.IEnumerable.GetEnumerator() => GetEnumerator();
}

/// <summary>A parent that renders its content, to re-render children as an app page would.</summary>
sealed class Host : ComponentBase
{
    [Parameter] public RenderFragment? ChildContent { get; set; }
    protected override void BuildRenderTree(Microsoft.AspNetCore.Components.Rendering.RenderTreeBuilder builder) => builder.AddContent(0, ChildContent);
}

/// <summary>The browser side of IEuiDialogs: records the calls, answers when the test says.</summary>
sealed class FakeJs : IJSRuntime
{
    public FakeModule Module { get; } = new();
    public string? Imported { get; private set; }
    public int Imports { get; private set; }

    public ValueTask<TValue> InvokeAsync<TValue>(string identifier, object?[]? args) => InvokeAsync<TValue>(identifier, CancellationToken.None, args);

    public ValueTask<TValue> InvokeAsync<TValue>(string identifier, CancellationToken cancellationToken, object?[]? args)
    {
        if (identifier != "import") throw new InvalidOperationException(identifier);
        Imported = args?[0] as string;
        Imports++;
        return ValueTask.FromResult((TValue)(object)Module);
    }
}

sealed class FakeModule : IJSObjectReference
{
    public List<(string Name, object?[] Args)> Calls { get; } = [];
    public Dictionary<string, TaskCompletionSource<bool>> Answers { get; } = [];
    public bool Disposed { get; private set; }

    public ValueTask<TValue> InvokeAsync<TValue>(string identifier, object?[]? args) => InvokeAsync<TValue>(identifier, CancellationToken.None, args);

    public ValueTask<TValue> InvokeAsync<TValue>(string identifier, CancellationToken cancellationToken, object?[]? args)
    {
        args ??= [];
        Calls.Add((identifier, args));
        if (identifier == "openDialog")
        {
            var answer = Answers[(string)args[0]!] = new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
            return new ValueTask<TValue>(answer.Task.WaitAsync(cancellationToken).ContinueWith(t => (TValue)(object)t.GetAwaiter().GetResult(), TaskScheduler.Default));
        }
        if (identifier == "closeDialog" && Answers.TryGetValue((string)args[0]!, out var open)) open.TrySetResult(false);
        return ValueTask.FromResult(default(TValue)!);
    }

    public ValueTask DisposeAsync()
    {
        Disposed = true;
        return ValueTask.CompletedTask;
    }
}

[JsonSourceGenerationOptions(PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
[JsonSerializable(typeof(Order))]
[JsonSerializable(typeof(Item))]
partial class TestJson : JsonSerializerContext
{
}
