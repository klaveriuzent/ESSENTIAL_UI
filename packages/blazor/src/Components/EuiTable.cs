using System.Globalization;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization.Metadata;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;
using Microsoft.JSInterop;

namespace EssentialUI.Blazor;

/// <summary>
/// Table (<c>&lt;eui-table&gt;</c>) of your own row type. Sorting, filtering and paging happen in the
/// browser. The rows are written as a JSON attribute with the source-generated
/// <see cref="ItemTypeInfo"/> (no reflection, so it is safe with trimming and AOT).
/// <para>
/// Security: every property of <typeparamref name="TItem"/> is written into the page (the HTML and
/// the browser's memory). Pass a view model with only the displayed fields; cost prices, internal
/// notes and other sensitive fields must not be in it. The rows in <see cref="OnSelectionChange"/> /
/// <see cref="OnRowClick"/> are the server-side objects of <see cref="DataSource"/>, found by
/// <see cref="RowKey"/> (the browser's copy of a row is never trusted; unknown keys are dropped), and so
/// is the row of <see cref="OnExpand"/>.
/// </para>
/// <code>
/// &lt;EuiTable DataSource="orders" ItemTypeInfo="AppJson.Default.Order" Columns="columns" RowKey="no"
///           SelectionType="TableSelectionType.Checkbox" @bind-SelectedRowKeys="selected" /&gt;
/// @code {
///     record Order(string No, string Vendor, decimal Amount);
///     TableColumn[] columns =
///     [
///         new("Number", "no") { Sorter = true },
///         new("Vendor", "vendor") { Filters = [new("PT Alfa Jaya", "PT Alfa Jaya"), new("CV Beta Mandiri", "CV Beta Mandiri")] },
///         new("Amount", "amount") { Align = ColumnAlign.Right },
///     ];
///     IReadOnlyList&lt;string&gt; selected = [];
/// }
/// // in the app: [JsonSourceGenerationOptions(PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
/// //             [JsonSerializable(typeof(Order))] partial class AppJson : JsonSerializerContext { }
/// </code>
/// <see cref="TableColumn.DataIndex"/> names the JSON property, so it follows the context's naming
/// policy (camelCase above). For loosely shaped data use <c>TItem</c> = <see cref="JsonObject"/>
/// (no type info needed). Row keys are handled as text; numeric keys in the data are written back as
/// numbers for <see cref="SelectedRowKeys"/>.
/// The rows and columns are turned into JSON on every render, so a list changed in place shows up
/// by itself. For large lists set <see cref="CacheData"/>: then they are written only when a new
/// <see cref="DataSource"/> or <see cref="Columns"/> object arrives, or after <see cref="Refresh"/>.
/// Not available from .NET (JavaScript functions in the element): column render / custom sorter /
/// onFilter / onCell, rowKey as a function, onRow, getCheckboxProps, showTotal. Instead of a render
/// function, give a column a template: <c>new TableColumn&lt;Order&gt;("Vendor", "vendor") { CellTemplate = o =&gt; @&lt;b&gt;@o.Vendor&lt;/b&gt; }</c>,
/// and <see cref="ExpandedRowTemplate"/> for expandable rows. Templates are rendered for the rows on
/// the current page only (all filtered rows while the table is sorted).
/// Parts: root, title, container, scroll, table, thead, header-row, header-cell, sorter, filter,
/// tbody, row, cell, selection, expand, expanded-row, expanded-cell, summary, empty, footer, loading, pagination.
/// </summary>
/// <typeparam name="TItem">The row type.</typeparam>
public sealed class EuiTable<TItem> : EuiComponentBase
{
    private HashSet<string>? _numericKeys;
    // the rows of the current DataSource by key text: events resolve rows here, never from the browser's copy
    private Dictionary<string, TItem>? _rowsByKey;
    // the JSON of the rows and columns, kept until the parameters they came from change
    private object? _dataFor;
    private object? _infoFor;
    private string? _rowKeyFor;
    private string? _dataJson;
    private bool _stale;
    private IReadOnlyList<TableColumn>? _columnsFor;
    private IReadOnlyDictionary<string, int>? _widthsFor;
    private string? _columnsJson;
    // every row of the current DataSource with its key and JSON, in order (for the templates' rows)
    private List<(string Key, TItem Item, JsonObject Row)>? _rowList;
    // the browser's paging / filter / sort state, from its change events (null: none seen yet)
    private int? _page;
    private int? _pageSize;
    private IReadOnlyDictionary<string, IReadOnlyList<string>>? _filters;
    private bool? _sorted;

    /// <inheritdoc />
    protected override string TagName => "eui-table";

    /// <summary>The rows.</summary>
    [Parameter] public IEnumerable<TItem>? DataSource { get; set; }

    /// <summary>
    /// Reuse the rows' and columns' JSON while the same <see cref="DataSource"/> and <see cref="Columns"/>
    /// objects are passed (faster for large lists when the parent re-renders often). A list changed in
    /// place then shows only after a new list or <see cref="Refresh"/>. Default false: written on every render.
    /// </summary>
    [Parameter] public bool CacheData { get; set; }

    /// <summary>
    /// Source-generated JSON type info of <typeparamref name="TItem"/>, e.g.
    /// <c>AppJson.Default.Order</c>. Not needed for <see cref="JsonNode"/> / <see cref="JsonObject"/>
    /// rows; required for any other row type.
    /// </summary>
    [Parameter] public JsonTypeInfo<TItem>? ItemTypeInfo { get; set; }

    /// <summary>The columns.</summary>
    [Parameter, EditorRequired] public IReadOnlyList<TableColumn>? Columns { get; set; }

    /// <summary>The JSON property that identifies a row. Default: <c>key</c>.</summary>
    [Parameter] public string? RowKey { get; set; }

    /// <summary>Pager settings.</summary>
    [Parameter] public TablePagination? Pagination { get; set; }

    /// <summary>False shows every row without a pager.</summary>
    [Parameter] public bool? ShowPagination { get; set; }

    /// <summary>Adds a selection column (checkboxes or radio buttons).</summary>
    [Parameter] public TableSelectionType? SelectionType { get; set; }

    /// <summary>The selected row keys (controlled with <c>@bind-SelectedRowKeys</c>).</summary>
    [Parameter] public IReadOnlyList<string>? SelectedRowKeys { get; set; }

    /// <summary>The selection changed: the new keys (for <c>@bind-SelectedRowKeys</c>).</summary>
    [Parameter] public EventCallback<IReadOnlyList<string>> SelectedRowKeysChanged { get; set; }

    /// <summary>The first selection (uncontrolled).</summary>
    [Parameter] public IReadOnlyList<string>? DefaultSelectedRowKeys { get; set; }

    /// <summary>Shows that data is loading: placeholder rows while there are no rows yet, a spinner over the rows otherwise.</summary>
    [Parameter] public bool Loading { get; set; }

    /// <summary>
    /// The data could not be loaded: the body shows "The data could not be loaded" and a Reload button
    /// (firing <see cref="OnRetry"/>) instead of the rows; filters and sorting stay.
    /// </summary>
    [Parameter] public bool Error { get; set; }

    /// <summary>The reason shown under the title of the error state; setting it also turns <see cref="Error"/> on.</summary>
    [Parameter] public string? ErrorMessage { get; set; }

    /// <summary>The Reload button of the error state was pressed: load the data again.</summary>
    [Parameter] public EventCallback OnRetry { get; set; }

    /// <summary>Row height. Default: large.</summary>
    [Parameter] public EuiSize? Size { get; set; }

    /// <summary>Borders around every cell.</summary>
    [Parameter] public bool Bordered { get; set; }

    /// <summary>Tinted every other row.</summary>
    [Parameter] public bool Striped { get; set; }

    /// <summary>Look. Default: <see cref="TableVariant.Filled"/>.</summary>
    [Parameter] public TableVariant? Variant { get; set; }

    /// <summary>Scrolling: a width to scroll sideways, a height that caps the body (the header stays on top).</summary>
    [Parameter] public TableScroll? Scroll { get; set; }

    /// <summary>Texts, e.g. <c>{ "emptyText": "Belum ada data" }</c>.</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <summary>Classes on every row.</summary>
    [Parameter] public string? RowClassName { get; set; }

    /// <summary>Text above the table.</summary>
    [Parameter] public string? Title { get; set; }

    /// <summary>Text below the table.</summary>
    [Parameter] public string? Footer { get; set; }

    /// <summary>Any content above the table (rendered as <c>&lt;div slot="title"&gt;</c>).</summary>
    [Parameter] public RenderFragment? TitleContent { get; set; }

    /// <summary>Any content below the table (rendered as <c>&lt;div slot="footer"&gt;</c>).</summary>
    [Parameter] public RenderFragment? FooterContent { get; set; }

    /// <summary>
    /// The content shown under a row when it is expanded; adds an expand button to each row. Rendered
    /// as <c>&lt;div slot="expanded-{key}"&gt;</c> for the rows on the current page.
    /// </summary>
    [Parameter] public RenderFragment<TItem>? ExpandedRowTemplate { get; set; }

    /// <summary>A click anywhere on the row expands it (with <see cref="ExpandedRowTemplate"/>).</summary>
    [Parameter] public bool ExpandRowByClick { get; set; }

    /// <summary>The rows expanded at the start (with <see cref="ExpandedRowTemplate"/>).</summary>
    [Parameter] public IReadOnlyList<string>? DefaultExpandedRowKeys { get; set; }

    /// <summary>The expanded rows (controlled with <c>@bind-ExpandedRowKeys</c>; with <see cref="ExpandedRowTemplate"/>).</summary>
    [Parameter] public IReadOnlyList<string>? ExpandedRowKeys { get; set; }

    /// <summary>A row was expanded or collapsed: the new expanded keys (for <c>@bind-ExpandedRowKeys</c>).</summary>
    [Parameter] public EventCallback<IReadOnlyList<string>> ExpandedRowKeysChanged { get; set; }

    /// <summary>A row was expanded or collapsed: the matching row of <see cref="DataSource"/> (found by key; nothing fires for an unknown key).</summary>
    [Parameter] public EventCallback<TableExpandEventArgs<TItem>> OnExpand { get; set; }

    /// <summary>Summary cells under the rows (e.g. totals), one row; count the selection / expand columns when using <see cref="TableSummaryCell.ColSpan"/>.</summary>
    [Parameter] public IReadOnlyList<TableSummaryCell>? Summary { get; set; }

    /// <summary>Any content in one full-width summary cell under the rows (rendered as <c>&lt;div slot="summary"&gt;</c>).</summary>
    [Parameter] public RenderFragment? SummaryContent { get; set; }

    /// <summary>Columns can be resized by dragging (or with the arrow keys on) the right edge of their title; see also <see cref="TableColumn.Resizable"/>.</summary>
    [Parameter] public bool Resizable { get; set; }

    /// <summary>
    /// Column widths in pixels by column key, over <see cref="TableColumn.Width"/> (bind with
    /// <c>@bind-ColumnWidths</c> to keep the user's widths, e.g. saved per user and passed back next time).
    /// Double-clicking a column's edge returns it to this width.
    /// </summary>
    [Parameter] public IReadOnlyDictionary<string, int>? ColumnWidths { get; set; }

    /// <summary>A column was resized: <see cref="ColumnWidths"/> with its new width (for <c>@bind-ColumnWidths</c>).</summary>
    [Parameter] public EventCallback<IReadOnlyDictionary<string, int>> ColumnWidthsChanged { get; set; }

    /// <summary>A column was resized by the user: its key, the new width and the matching <see cref="Columns"/> entry.</summary>
    [Parameter] public EventCallback<TableColumnResizeEventArgs> OnColumnResize { get; set; }

    /// <summary>Accessible name of the &lt;table&gt;.</summary>
    [Parameter] public string? AriaLabel { get; set; }

    /// <summary>Id of the element that names the &lt;table&gt;.</summary>
    [Parameter] public string? AriaLabelledBy { get; set; }

    /// <summary>A page change, a sort or a confirmed filter.</summary>
    [Parameter] public EventCallback<TableChangeEventArgs> OnChange { get; set; }

    /// <summary>The selection changed: keys and the matching rows of <see cref="DataSource"/> (found by key).</summary>
    [Parameter] public EventCallback<TableSelectionChangeEventArgs<TItem>> OnSelectionChange { get; set; }

    /// <summary>A row was clicked: the matching row of <see cref="DataSource"/> (found by key; nothing fires for an unknown key).</summary>
    [Parameter] public EventCallback<TableRowClickEventArgs<TItem>> OnRowClick { get; set; }

    /// <summary>
    /// Virtual scrolling: only the rows in view (plus <see cref="VirtualOverscan"/> above and below) are
    /// drawn, for tens of thousands of rows (usually with <c>ShowPagination="false"</c>). It needs a
    /// vertical scroll height (<see cref="TableScroll"/> Y; 480 px when missing).
    /// </summary>
    [Parameter] public bool Virtual { get; set; }

    /// <summary>With <see cref="Virtual"/>: the first guess of a row's height in pixels (rows are measured once shown).</summary>
    [Parameter] public int? VirtualRowHeight { get; set; }

    /// <summary>With <see cref="Virtual"/>: rows drawn above and below the ones in view (the element's default: 8).</summary>
    [Parameter] public int? VirtualOverscan { get; set; }

    // resolved only when needed (ExportAsync): a table renders without IJSRuntime (prerendering, tests)
    [Inject] private IServiceProvider Services { get; set; } = default!;

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euichange", "euiselectionchange", "euirowclick", "euiexpand", "euicolumnresize", "euiretry"];

    private JsonTypeInfo<TItem> TypeInfo => EuiJson.Resolve(ItemTypeInfo, nameof(ItemTypeInfo));

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        a.AddRaw("data-source", DataSourceJson());
        if (!CacheData || !ReferenceEquals(Columns, _columnsFor) || !ReferenceEquals(ColumnWidths, _widthsFor))
        {
            _columnsFor = Columns;
            _widthsFor = ColumnWidths;
            _columnsJson = null;
            if (Columns is not null)
            {
                var cols = new JsonArray();
                for (var i = 0; i < Columns.Count; i++)
                {
                    var o = Columns[i].ToJson();
                    // a column without a key or data index gets its key (col-{index}) written, the same
                    // key the element gives it, so its events (column-resize) say which column it is
                    if (Columns[i] is { Key: null, DataIndex: null, DataPath: null }) o["key"] = Columns[i].ElementKey(i);
                    if (ColumnWidths is not null && ColumnWidths.TryGetValue(Columns[i].ElementKey(i), out var w)) o["width"] = w;
                    cols.Add((JsonNode)o);
                }
                _columnsJson = cols.ToJsonString();
            }
        }
        a.AddRaw("columns", _columnsJson);
        a.Add("row-key", RowKey);
        if (ShowPagination == false) a.AddRaw("pagination", "false");
        else a.AddJson("pagination", Pagination?.ToJson());
        a.AddJson("row-selection", RowSelectionJson());
        a.Add("loading", Loading);
        if (!string.IsNullOrEmpty(ErrorMessage)) a.AddJsonString("error", ErrorMessage);
        else a.Add("error", Error);
        a.Add("size", Size);
        a.Add("bordered", Bordered);
        a.Add("striped", Striped);
        a.Add("variant", Variant);
        a.AddJson("scroll", Scroll?.ToJson());
        a.AddJson("locale", Locale);
        a.Add("row-class-name", RowClassName);
        a.Add("title", Title);
        a.Add("footer", Footer);
        a.Add("aria-label", AriaLabel);
        a.Add("aria-labelledby", AriaLabelledBy);
        if (ExpandedRowTemplate is not null)
        {
            var exp = new JsonObject();
            if (ExpandRowByClick) exp["expandRowByClick"] = true;
            if (DefaultExpandedRowKeys is not null) exp["defaultExpandedRowKeys"] = Keys(DefaultExpandedRowKeys);
            if (ExpandedRowKeysChanged.HasDelegate || ExpandedRowKeys is not null) exp["expandedRowKeys"] = Keys(ExpandedRowKeys ?? []);
            a.AddJson("expandable", exp);
        }
        if (Summary is not null)
        {
            var cells = new JsonArray();
            foreach (var c in Summary) cells.Add((JsonNode)c.ToJson());
            a.AddJson("summary", cells);
        }
        a.Add("resizable", Resizable);
        if (Virtual)
        {
            if (VirtualRowHeight is null && VirtualOverscan is null) a.Add("virtual", true);
            else
            {
                var v = new JsonObject();
                if (VirtualRowHeight is int h) v["rowHeight"] = h;
                if (VirtualOverscan is int n) v["overscan"] = n;
                a.AddJson("virtual", v);
            }
        }
        // the templates follow the browser's page: its change events are needed even without OnChange
        if (OnChange.HasDelegate || HasTemplates) AddHandler(a, "euichange", HandleChange);
        if (SelectedRowKeysChanged.HasDelegate || OnSelectionChange.HasDelegate) AddHandler(a, "euiselectionchange", HandleSelection);
        if (OnRowClick.HasDelegate)
        {
            // rows act as buttons: pointer, keyboard focus, Enter / Space fire the click
            a.Add("clickable-rows", true);
            AddHandler(a, "euirowclick", HandleRowClick);
        }
        if (ExpandedRowKeysChanged.HasDelegate || OnExpand.HasDelegate) AddHandler(a, "euiexpand", HandleExpand);
        if (ColumnWidthsChanged.HasDelegate || OnColumnResize.HasDelegate) AddHandler(a, "euicolumnresize", HandleColumnResize);
        if (OnRetry.HasDelegate) AddHandler(a, "euiretry", _ => OnRetry.InvokeAsync());
    }

    /// <summary>
    /// The rows as JSON, written on every render. With <see cref="CacheData"/> it is written again only
    /// when <see cref="DataSource"/> (the reference), <see cref="ItemTypeInfo"/> or <see cref="RowKey"/>
    /// changed, or after <see cref="Refresh"/>: other re-renders (e.g. of the parent) reuse it.
    /// </summary>
    private string? DataSourceJson()
    {
        if (CacheData && ReferenceEquals(DataSource, _dataFor) && ReferenceEquals(ItemTypeInfo, _infoFor) && RowKey == _rowKeyFor && !_stale) return _dataJson;
        _dataFor = DataSource;
        _infoFor = ItemTypeInfo;
        _rowKeyFor = RowKey;
        _stale = false;
        _dataJson = null;
        _numericKeys = null;
        _rowsByKey = null;
        _rowList = null;
        if (DataSource is null) return null;
        var rowKey = string.IsNullOrEmpty(RowKey) ? "key" : RowKey;
        var info = TypeInfo;
        var rows = new JsonArray();
        _rowsByKey = new(StringComparer.Ordinal);
        _rowList = [];
        foreach (var item in DataSource)
        {
            var row = JsonSerializer.SerializeToNode(item, info);
            rows.Add(row);
            if (row is not JsonObject o || o[rowKey] is not JsonValue key || EuiJson.KeyText(key) is not { } text) continue;
            _rowsByKey.TryAdd(text, item);
            _rowList.Add((text, item, o));
            if (key.GetValueKind() == JsonValueKind.Number) (_numericKeys ??= new(StringComparer.Ordinal)).Add(text);
        }
        return _dataJson = rows.ToJsonString();
    }

    /// <summary>
    /// Writes the rows and columns again and re-renders. With <see cref="CacheData"/>, call it after
    /// changing <see cref="DataSource"/> or <see cref="Columns"/> in place (a new list or array is picked up by itself).
    /// </summary>
    public void Refresh()
    {
        _stale = true;
        _columnsFor = null;
        _ = InvokeAsync(StateHasChanged);
    }

    private JsonObject? RowSelectionJson()
    {
        var controlled = SelectedRowKeysChanged.HasDelegate || SelectedRowKeys is not null;
        if (SelectionType is null && !controlled && DefaultSelectedRowKeys is null) return null;
        var o = new JsonObject();
        if (SelectionType is TableSelectionType t) o["type"] = EuiEnum.ToAttribute(t);
        if (controlled) o["selectedRowKeys"] = Keys(SelectedRowKeys ?? []);
        if (DefaultSelectedRowKeys is not null) o["defaultSelectedRowKeys"] = Keys(DefaultSelectedRowKeys);
        return o;
    }

    /// <summary>The keys as JSON, numbers where the data's keys are numbers (the element compares them exactly).</summary>
    private JsonArray Keys(IEnumerable<string> keys)
    {
        var a = new JsonArray();
        foreach (var k in keys)
            a.Add((JsonNode)(_numericKeys?.Contains(k) == true && double.TryParse(k, NumberStyles.Float, CultureInfo.InvariantCulture, out var n) ? JsonValue.Create(n) : JsonValue.Create(k)));
        return a;
    }

    private Task HandleChange(EuiEventArgs e)
    {
        if (!EuiDetail.TryGet(e.Detail, "pagination", out var pg)) return Task.CompletedTask;
        var filters = new Dictionary<string, IReadOnlyList<string>>(StringComparer.Ordinal);
        if (EuiDetail.TryGet(e.Detail, "filters", out var f) && f.ValueKind == JsonValueKind.Object)
            foreach (var p in f.EnumerateObject())
                if (p.Value.ValueKind == JsonValueKind.Array) filters[p.Name] = EuiDetail.Strings(p.Value);
        TableSorter? sorter = null;
        if (EuiDetail.TryGet(e.Detail, "sorter", out var s) && EuiEnum.FromAttribute<SortOrder>(EuiDetail.Str(s, "order")) is SortOrder order)
            sorter = new TableSorter(EuiDetail.Str(s, "columnKey"), EuiDetail.Str(s, "field"), order);
        var args = new TableChangeEventArgs(EuiDetail.Int(pg, "current") ?? 1, EuiDetail.Int(pg, "pageSize") ?? 10, filters, sorter);
        // remembered for the templates' rows (the component renders again after this event)
        _page = args.Current;
        _pageSize = args.PageSize;
        _filters = filters;
        _sorted = sorter is not null;
        return OnChange.HasDelegate ? OnChange.InvokeAsync(args) : Task.CompletedTask;
    }

    /// <summary>The columns with a <see cref="TableColumn{TItem}.CellTemplate"/>, with the element's column key.</summary>
    private List<(string Key, RenderFragment<TItem> Template)> CellTemplates()
    {
        var list = new List<(string, RenderFragment<TItem>)>();
        if (Columns is null) return list;
        for (var i = 0; i < Columns.Count; i++)
            if (Columns[i] is TableColumn<TItem> { CellTemplate: { } t, Hidden: false } c) list.Add((c.ElementKey(i), t));
        return list;
    }

    private bool HasTemplates => ExpandedRowTemplate is not null || Columns?.Any(c => c is TableColumn<TItem> { CellTemplate: not null }) == true;

    /// <summary>
    /// The rows the browser shows on its current page, worked out the same way (filters, then the page),
    /// so templates are rendered only for them. While the table is sorted the order is the browser's
    /// (it compares text by its language rules): then every filtered row gets its templates.
    /// </summary>
    private IEnumerable<(string Key, TItem Item)> PageRows()
    {
        if (_rowList is null || Columns is null) return [];
        var filters = _filters;
        if (filters is null)
        {
            var seed = new Dictionary<string, IReadOnlyList<string>>(StringComparer.Ordinal);
            for (var i = 0; i < Columns.Count; i++)
                if (Columns[i] is { DefaultFilteredValue: { } v, Hidden: false } c) seed[c.ElementKey(i)] = v;
            filters = seed;
        }
        var tests = new List<(TableColumn Column, IReadOnlyList<string> Values)>();
        for (var i = 0; i < Columns.Count; i++)
            if (Columns[i] is { Filters: not null, Hidden: false } c && filters.TryGetValue(c.ElementKey(i), out var chosen) && chosen.Count > 0) tests.Add((c, chosen));
        var rows = _rowList.Where(r => tests.All(t => t.Column.ValueIn(r.Row) is JsonValue v && v.GetValueKind() == JsonValueKind.String && t.Values.Contains(v.GetValue<string>())));
        var sorted = _sorted ?? Columns.Any(c => c.DefaultSortOrder is not null && !c.Hidden);
        if (ShowPagination != false && !sorted)
        {
            var size = Math.Max(1, Pagination?.PageSize ?? _pageSize ?? Pagination?.DefaultPageSize ?? 10);
            var list = rows.ToList();
            var pages = Math.Max(1, (list.Count + size - 1) / size);
            var current = Math.Clamp(Pagination?.Current ?? _page ?? Pagination?.DefaultCurrent ?? 1, 1, pages);
            rows = list.Skip((current - 1) * size).Take(size);
        }
        return rows.Select(r => (r.Key, r.Item));
    }

    private async Task HandleSelection(EuiEventArgs e)
    {
        if (!EuiDetail.TryGet(e.Detail, "selectedRowKeys", out var k)) return;
        var keys = EuiDetail.Strings(k);
        await SelectedRowKeysChanged.InvokeAsync(keys);
        if (OnSelectionChange.HasDelegate)
        {
            await OnSelectionChange.InvokeAsync(new TableSelectionChangeEventArgs<TItem>(keys, RowsOf(keys)));
        }
    }

    private Task HandleRowClick(EuiEventArgs e)
    {
        var rowKey = string.IsNullOrEmpty(RowKey) ? "key" : RowKey;
        if (!EuiDetail.TryGet(e.Detail, "record", out var r) || EuiDetail.Str(r, rowKey) is not { } key || RowsOf([key]) is not [var record]) return Task.CompletedTask;
        return OnRowClick.InvokeAsync(new TableRowClickEventArgs<TItem>(record, EuiDetail.Int(e.Detail, "index") ?? -1));
    }

    private async Task HandleExpand(EuiEventArgs e)
    {
        if (!EuiDetail.TryGet(e.Detail, "expandedRowKeys", out var k)) return;
        var keys = EuiDetail.Strings(k);
        await ExpandedRowKeysChanged.InvokeAsync(keys);
        var rowKey = string.IsNullOrEmpty(RowKey) ? "key" : RowKey;
        if (OnExpand.HasDelegate && EuiDetail.TryGet(e.Detail, "record", out var r) && EuiDetail.Str(r, rowKey) is { } key && RowsOf([key]) is [var record])
            await OnExpand.InvokeAsync(new TableExpandEventArgs<TItem>(record, key, keys.Contains(key), keys));
    }

    private async Task HandleColumnResize(EuiEventArgs e)
    {
        if (Columns is null || EuiDetail.Int(e.Detail, "width") is not int width || width <= 0 || !EuiDetail.TryGet(e.Detail, "column", out var c)) return;
        // the element's column key: key, else the data index (a path joined with dots); a column with
        // neither has its col-{index} key written into the columns JSON (AddAttributes)
        var key = EuiDetail.Str(c, "key")
            ?? (EuiDetail.TryGet(c, "dataIndex", out var di) && di.ValueKind == JsonValueKind.Array ? string.Join('.', EuiDetail.Strings(di)) : EuiDetail.Str(c, "dataIndex"));
        TableColumn? column = null;
        for (var i = 0; i < Columns.Count && column is null; i++)
            if (!Columns[i].Hidden && Columns[i].ElementKey(i) == key) column = Columns[i];
        if (key is null || column is null) return; // not one of this table's columns
        if (ColumnWidthsChanged.HasDelegate)
        {
            var widths = ColumnWidths is null ? new Dictionary<string, int>(StringComparer.Ordinal) : new Dictionary<string, int>(ColumnWidths, StringComparer.Ordinal);
            widths[key] = width;
            await ColumnWidthsChanged.InvokeAsync(widths);
        }
        await OnColumnResize.InvokeAsync(new TableColumnResizeEventArgs(key, width, column));
    }

    /// <summary>
    /// Downloads the filtered, sorted rows (every page, the visible columns) as a CSV or Excel file,
    /// made in the browser by the element. Interactive render modes only: while prerendering or on a
    /// static page it throws <see cref="InvalidOperationException"/>; call it from an event (e.g. a button click).
    /// </summary>
    /// <param name="format">CSV or Excel (xlsx).</param>
    /// <param name="fileName">The file name without the extension.</param>
    /// <param name="options">CSV separator, sheet name.</param>
    public async Task ExportAsync(TableExportFormat format = TableExportFormat.Csv, string fileName = "table", TableExportOptions? options = null)
    {
        ArgumentException.ThrowIfNullOrEmpty(fileName);
        if (!IsInteractive || string.IsNullOrEmpty(Element.Id))
            throw new InvalidOperationException("EuiTable.ExportAsync runs in the browser: call it in an interactive render mode after the table has rendered (e.g. from a button click), not while prerendering or on a static page.");
        if (Services.GetService(typeof(IJSRuntime)) is not IJSRuntime js)
            throw new InvalidOperationException("EuiTable.ExportAsync needs IJSRuntime, which this app's services do not provide.");
        var module = await js.InvokeAsync<IJSObjectReference>("import", EuiDialogs.ModulePath);
        try
        {
            await module.InvokeVoidAsync("exportTable", Element, EuiEnum.ToAttribute(format), fileName, (options ?? new()).ToJson().ToJsonString());
        }
        finally
        {
            await module.DisposeAsync();
        }
    }

    /// <summary>
    /// The rows of the current <see cref="DataSource"/> with these keys, in key order; keys not in the
    /// data are left out. Event details come from the browser (and can be forged in Server / Auto
    /// render modes), so events hand out these server-side objects, never the browser's copies.
    /// </summary>
    internal IReadOnlyList<TItem> RowsOf(IEnumerable<string> keys)
    {
        var list = new List<TItem>();
        if (_rowsByKey is null) return list;
        foreach (var k in keys)
            if (_rowsByKey.TryGetValue(k, out var item)) list.Add(item);
        return list;
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
        builder.AddContent(0, ChildContent);
        AddSlot(builder, 1, "title", TitleContent, "div");
        AddSlot(builder, 2, "footer", FooterContent, "div");
        AddSlot(builder, 3, "summary", SummaryContent, "div");
        builder.OpenRegion(4);
        var cells = CellTemplates();
        if (cells.Count > 0 || ExpandedRowTemplate is not null)
        {
            foreach (var (key, item) in PageRows())
            {
                foreach (var (col, template) in cells) AddRowSlot(builder, 0, $"cell-{key}-{col}", template, item);
                if (ExpandedRowTemplate is not null) AddRowSlot(builder, 3, $"expanded-{key}", ExpandedRowTemplate, item);
            }
        }
        builder.CloseRegion();
    }

    /// <summary>
    /// A <c>&lt;div slot="name"&gt;</c> with a row's template, keyed by its slot name: when the page
    /// changes, Blazor moves or removes that element instead of renaming another row's slot.
    /// </summary>
    private static void AddRowSlot(RenderTreeBuilder builder, int sequence, string slot, RenderFragment<TItem> template, TItem item)
    {
        builder.OpenElement(sequence, "div");
        builder.SetKey(slot);
        builder.AddAttribute(sequence + 1, "slot", slot);
        builder.AddContent(sequence + 2, template, item);
        builder.CloseElement();
    }
}

/// <summary>
/// A column of <see cref="EuiTable{TItem}"/> with a <see cref="CellTemplate"/>: the cell shows the
/// template instead of the value (rendered as <c>&lt;div slot="cell-{rowKey}-{columnKey}"&gt;</c>).
/// </summary>
/// <typeparam name="TItem">The row type (the same as the table's).</typeparam>
/// <param name="Title">Header text.</param>
/// <param name="DataIndex">The JSON property (still used for sorting and filtering).</param>
public sealed record TableColumn<TItem>(string? Title = null, string? DataIndex = null) : TableColumn(Title, DataIndex)
{
    /// <summary>The content of a cell, from its row: <c>o =&gt; @&lt;b&gt;@o.Vendor&lt;/b&gt;</c>.</summary>
    public RenderFragment<TItem>? CellTemplate { get; init; }
}

/// <summary>A column of <see cref="EuiTable{TItem}"/>; <see cref="TableColumn{TItem}"/> adds a cell template.</summary>
/// <param name="Title">Header text.</param>
/// <param name="DataIndex">The JSON property shown in the column.</param>
public record TableColumn(string? Title = null, string? DataIndex = null)
{
    /// <summary>A nested property path instead of <see cref="DataIndex"/>, e.g. <c>["vendor", "name"]</c>.</summary>
    public IReadOnlyList<string>? DataPath { get; init; }
    /// <summary>Unique key (default: the data index).</summary>
    public string? Key { get; init; }
    /// <summary>Width: pixels (<c>120</c>) or a CSS size.</summary>
    public string? Width { get; init; }
    /// <summary>Text alignment.</summary>
    public ColumnAlign? Align { get; init; }
    /// <summary>Sticks to a side while scrolling sideways.</summary>
    public ColumnFixed? Fixed { get; init; }
    /// <summary>Sortable (compares the values).</summary>
    public bool Sorter { get; init; }
    /// <summary>The first sort.</summary>
    public SortOrder? DefaultSortOrder { get; init; }
    /// <summary>Filter choices; a row matches when its value equals a chosen value.</summary>
    public IReadOnlyList<TableFilter>? Filters { get; init; }
    /// <summary>The first chosen filter values.</summary>
    public IReadOnlyList<string>? DefaultFilteredValue { get; init; }
    /// <summary>Cuts long text with an ellipsis.</summary>
    public bool Ellipsis { get; init; }
    /// <summary>Classes on the column's cells.</summary>
    public string? Class { get; init; }
    /// <summary>Leaves the column out.</summary>
    public bool Hidden { get; init; }
    /// <summary>Resizable or not, overriding the table's <c>Resizable</c>.</summary>
    public bool? Resizable { get; init; }
    /// <summary>Narrowest width in pixels when resized. Default: 48.</summary>
    public int? MinWidth { get; init; }

    /// <summary>The column's key in the element: <see cref="Key"/>, else the data index (a path joined with dots), else <c>col-{index}</c>.</summary>
    internal string ElementKey(int index) => Key ?? (DataPath is not null ? string.Join('.', DataPath) : DataIndex) ?? $"col-{index.ToString(CultureInfo.InvariantCulture)}";

    /// <summary>The row's value of this column (its data index or path), or null.</summary>
    internal JsonNode? ValueIn(JsonObject row)
    {
        if (DataPath is null) return DataIndex is null ? null : row[DataIndex];
        JsonNode? node = row;
        foreach (var part in DataPath) node = node is JsonObject o ? o[part] : null;
        return node;
    }

    /// <summary>The column as the JSON the element reads.</summary>
    public JsonObject ToJson()
    {
        var o = new JsonObject();
        if (Title is not null) o["title"] = Title;
        if (DataPath is not null) o["dataIndex"] = EuiJson.Strings(DataPath);
        else if (DataIndex is not null) o["dataIndex"] = DataIndex;
        if (Key is not null) o["key"] = Key;
        if (EuiJson.NumberOrText(Width) is { } w) o["width"] = w;
        if (Align is ColumnAlign a) o["align"] = EuiEnum.ToAttribute(a);
        if (Fixed is ColumnFixed f) o["fixed"] = EuiEnum.ToAttribute(f);
        if (Sorter) o["sorter"] = true;
        if (DefaultSortOrder is SortOrder s) o["defaultSortOrder"] = EuiEnum.ToAttribute(s);
        if (Filters is not null)
        {
            var list = new JsonArray();
            foreach (var x in Filters) list.Add((JsonNode)new JsonObject { ["text"] = x.Text, ["value"] = x.Value });
            o["filters"] = list;
        }
        if (DefaultFilteredValue is not null) o["defaultFilteredValue"] = EuiJson.Strings(DefaultFilteredValue);
        if (Ellipsis) o["ellipsis"] = true;
        if (Class is not null) o["className"] = Class;
        if (Hidden) o["hidden"] = true;
        if (Resizable is bool r) o["resizable"] = r;
        if (MinWidth is int m) o["minWidth"] = m;
        return o;
    }
}

/// <summary>A summary cell of <see cref="EuiTable{TItem}"/> (e.g. a total under its column).</summary>
/// <param name="Content">The text.</param>
public sealed record TableSummaryCell(string? Content = null)
{
    /// <summary>Columns it spans (count the selection / expand columns too).</summary>
    public int? ColSpan { get; init; }
    /// <summary>Text alignment.</summary>
    public ColumnAlign? Align { get; init; }
    /// <summary>Classes on the cell.</summary>
    public string? Class { get; init; }

    /// <summary>The cell as the JSON the element reads.</summary>
    public JsonObject ToJson()
    {
        var o = new JsonObject();
        if (Content is not null) o["content"] = Content;
        if (ColSpan is int c) o["colSpan"] = c;
        if (Align is ColumnAlign a) o["align"] = EuiEnum.ToAttribute(a);
        if (Class is not null) o["className"] = Class;
        return o;
    }
}

/// <summary>A filter choice of a <see cref="TableColumn"/>.</summary>
/// <param name="Text">The label in the filter menu.</param>
/// <param name="Value">The value a row's cell must equal (compared as text values in the data).</param>
public sealed record TableFilter(string Text, string Value);

/// <summary>Pager settings of <see cref="EuiTable{TItem}"/>.</summary>
public sealed record TablePagination
{
    /// <summary>The page (controlled: update it in <see cref="EuiTable{TItem}.OnChange"/>).</summary>
    public int? Current { get; init; }
    /// <summary>The first page (uncontrolled).</summary>
    public int? DefaultCurrent { get; init; }
    /// <summary>Rows per page (controlled).</summary>
    public int? PageSize { get; init; }
    /// <summary>Rows per page at first. Default: 10.</summary>
    public int? DefaultPageSize { get; init; }
    /// <summary>Look of the pager.</summary>
    public PaginationVariant? Variant { get; init; }
    /// <summary>Size of the pager.</summary>
    public PaginationSize? Size { get; init; }
    /// <summary>Place of the pager.</summary>
    public PaginationAlign? Align { get; init; }
    /// <summary>Hides the pager when there is one page.</summary>
    public bool HideOnSinglePage { get; init; }
    /// <summary>Disables the pager.</summary>
    public bool Disabled { get; init; }
    /// <summary>Classes on the pager.</summary>
    public string? Class { get; init; }
    /// <summary>Texts of the pager.</summary>
    public JsonObject? Locale { get; init; }

    /// <summary>The settings as the JSON the element reads.</summary>
    public JsonObject ToJson()
    {
        var o = new JsonObject();
        if (Current is int c) o["current"] = c;
        if (DefaultCurrent is int dc) o["defaultCurrent"] = dc;
        if (PageSize is int ps) o["pageSize"] = ps;
        if (DefaultPageSize is int dps) o["defaultPageSize"] = dps;
        if (Variant is PaginationVariant v) o["variant"] = EuiEnum.ToAttribute(v);
        if (Size is PaginationSize s) o["size"] = EuiEnum.ToAttribute(s);
        if (Align is PaginationAlign a) o["align"] = EuiEnum.ToAttribute(a);
        if (HideOnSinglePage) o["hideOnSinglePage"] = true;
        if (Disabled) o["disabled"] = true;
        if (Class is not null) o["className"] = Class;
        if (Locale is not null) o["locale"] = Locale.DeepClone();
        return o;
    }
}

/// <summary>Scrolling of <see cref="EuiTable{TItem}"/>.</summary>
public sealed record TableScroll
{
    /// <summary>Width of the scrolled table: pixels (<c>1200</c>), a CSS size (<c>max-content</c>), or <c>true</c> (fit the content).</summary>
    public string? X { get; init; }
    /// <summary>Height of the body in pixels or a CSS size; the header stays on top.</summary>
    public string? Y { get; init; }

    /// <summary>The settings as the JSON the element reads.</summary>
    public JsonObject ToJson()
    {
        var o = new JsonObject();
        if (X == "true") o["x"] = true;
        else if (EuiJson.NumberOrText(X) is { } x) o["x"] = x;
        if (EuiJson.NumberOrText(Y) is { } y) o["y"] = y;
        return o;
    }
}

/// <summary>A page change, a sort or a confirmed filter.</summary>
/// <param name="Current">The page.</param>
/// <param name="PageSize">Rows per page.</param>
/// <param name="Filters">Chosen filter values per column key (columns without a filter choice are left out).</param>
/// <param name="Sorter">The sort, or null when not sorted.</param>
public sealed record TableChangeEventArgs(int Current, int PageSize, IReadOnlyDictionary<string, IReadOnlyList<string>> Filters, TableSorter? Sorter);

/// <summary>The sort of a table.</summary>
/// <param name="ColumnKey">The key of the sorted column.</param>
/// <param name="Field">Its data index (null for a path).</param>
/// <param name="Order">The direction.</param>
public sealed record TableSorter(string? ColumnKey, string? Field, SortOrder Order);

/// <summary>The selection of a table changed.</summary>
/// <typeparam name="TItem">The row type.</typeparam>
/// <param name="SelectedRowKeys">The selected keys, as text.</param>
/// <param name="SelectedRows">The selected rows: the table's own <c>DataSource</c> objects with these keys (keys not in the data are left out).</param>
public sealed record TableSelectionChangeEventArgs<TItem>(IReadOnlyList<string> SelectedRowKeys, IReadOnlyList<TItem> SelectedRows);

/// <summary>A row was expanded or collapsed.</summary>
/// <typeparam name="TItem">The row type.</typeparam>
/// <param name="Record">The row: the table's own <c>DataSource</c> object with that key.</param>
/// <param name="Key">Its key, as text.</param>
/// <param name="Expanded">True when it is now expanded.</param>
/// <param name="ExpandedRowKeys">Every expanded key now, as text.</param>
public sealed record TableExpandEventArgs<TItem>(TItem Record, string Key, bool Expanded, IReadOnlyList<string> ExpandedRowKeys);

/// <summary>A column was resized by the user.</summary>
/// <param name="ColumnKey">The column's key (its <c>Key</c>, else its data index).</param>
/// <param name="Width">The new width in pixels.</param>
/// <param name="Column">The matching entry of the table's <c>Columns</c>.</param>
public sealed record TableColumnResizeEventArgs(string ColumnKey, int Width, TableColumn Column);

/// <summary>Options of <see cref="EuiTable{TItem}.ExportAsync"/>.</summary>
public sealed record TableExportOptions
{
    /// <summary>CSV separator, e.g. <c>;</c> for spreadsheet apps set to Indonesian. Default: <c>,</c>.</summary>
    public string? Separator { get; init; }
    /// <summary>Name of the Excel sheet. Default: Sheet1.</summary>
    public string? SheetName { get; init; }

    /// <summary>The options as the JSON the element's <c>exportFile</c> reads.</summary>
    public JsonObject ToJson()
    {
        var o = new JsonObject();
        if (Separator is not null) o["separator"] = Separator;
        if (SheetName is not null) o["sheetName"] = SheetName;
        return o;
    }
}

/// <summary>A row was clicked.</summary>
/// <typeparam name="TItem">The row type.</typeparam>
/// <param name="Record">The row: the table's own <c>DataSource</c> object with the clicked key.</param>
/// <param name="Index">Its index in the current page.</param>
public sealed record TableRowClickEventArgs<TItem>(TItem Record, int Index);
