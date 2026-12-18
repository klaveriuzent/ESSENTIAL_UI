using System.Globalization;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization.Metadata;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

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
/// <see cref="RowKey"/> (the browser's copy of a row is never trusted; unknown keys are dropped).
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
/// onFilter / onCell, rowKey as a function, onRow, getCheckboxProps, showTotal.
/// Parts: root, title, container, scroll, table, thead, header-row, header-cell, sorter, filter,
/// tbody, row, cell, selection, empty, footer, loading, pagination.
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
    private string? _columnsJson;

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

    /// <summary>Shows a loading overlay.</summary>
    [Parameter] public bool Loading { get; set; }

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

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euichange", "euiselectionchange", "euirowclick"];

    private JsonTypeInfo<TItem> TypeInfo => EuiJson.Resolve(ItemTypeInfo, nameof(ItemTypeInfo));

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        a.AddRaw("data-source", DataSourceJson());
        if (!CacheData || !ReferenceEquals(Columns, _columnsFor))
        {
            _columnsFor = Columns;
            _columnsJson = null;
            if (Columns is not null)
            {
                var cols = new JsonArray();
                foreach (var c in Columns) cols.Add((JsonNode)c.ToJson());
                _columnsJson = cols.ToJsonString();
            }
        }
        a.AddRaw("columns", _columnsJson);
        a.Add("row-key", RowKey);
        if (ShowPagination == false) a.AddRaw("pagination", "false");
        else a.AddJson("pagination", Pagination?.ToJson());
        a.AddJson("row-selection", RowSelectionJson());
        a.Add("loading", Loading);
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
        if (OnChange.HasDelegate) AddHandler(a, "euichange", HandleChange);
        if (SelectedRowKeysChanged.HasDelegate || OnSelectionChange.HasDelegate) AddHandler(a, "euiselectionchange", HandleSelection);
        if (OnRowClick.HasDelegate) AddHandler(a, "euirowclick", HandleRowClick);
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
        if (DataSource is null) return null;
        var rowKey = string.IsNullOrEmpty(RowKey) ? "key" : RowKey;
        var info = TypeInfo;
        var rows = new JsonArray();
        _rowsByKey = new(StringComparer.Ordinal);
        foreach (var item in DataSource)
        {
            var row = JsonSerializer.SerializeToNode(item, info);
            rows.Add(row);
            if (row is not JsonObject o || o[rowKey] is not JsonValue key || EuiJson.KeyText(key) is not { } text) continue;
            _rowsByKey.TryAdd(text, item);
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
        return OnChange.InvokeAsync(new TableChangeEventArgs(EuiDetail.Int(pg, "current") ?? 1, EuiDetail.Int(pg, "pageSize") ?? 10, filters, sorter));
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
    }
}

/// <summary>A column of <see cref="EuiTable{TItem}"/>.</summary>
/// <param name="Title">Header text.</param>
/// <param name="DataIndex">The JSON property shown in the column.</param>
public sealed record TableColumn(string? Title = null, string? DataIndex = null)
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

/// <summary>A row was clicked.</summary>
/// <typeparam name="TItem">The row type.</typeparam>
/// <param name="Record">The row: the table's own <c>DataSource</c> object with the clicked key.</param>
/// <param name="Index">Its index in the current page.</param>
public sealed record TableRowClickEventArgs<TItem>(TItem Record, int Index);
