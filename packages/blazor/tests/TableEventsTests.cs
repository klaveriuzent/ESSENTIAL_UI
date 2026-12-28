using EssentialUI.Blazor;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Web;
using Microsoft.Extensions.Logging.Abstractions;

/// <summary>EuiTable: OnExpand / @bind-ExpandedRowKeys, OnColumnResize / @bind-ColumnWidths, ExportAsync, Virtual, rendering without IJSRuntime.</summary>
static class TableEventsTests
{
    public static async Task Run(HtmlRenderer renderer, Action<string, bool, string> check)
    {
        EventCallback<T> Cb<T>(Action<T> action) => EventCallback.Factory.Create(new object(), action);
        const string Q = "&quot;";
        var orders = new[] { new Order("PO-101", "PT Alfa Jaya", 3000m), new Order("PO-102", "CV Beta Mandiri", 1250.5m) };
        TableColumn[] columns = [new("Number", "no"), new("Vendor", "vendor") { Key = "v", Width = "160" }, new("Amount", "amount")];
        RenderFragment<Order> details = o => b => b.AddContent(0, $"Notes of {o.No}");

        // a host that renders one table and keeps a reference to it
        EuiTable<Order>? table = null;
        RenderFragment Table(Dictionary<string, object?> parameters) => b =>
        {
            b.OpenComponent<EuiTable<Order>>(0);
            foreach (var (name, value) in parameters) b.AddComponentParameter(1, name, value);
            b.AddComponentReferenceCapture(2, t => table = (EuiTable<Order>)t);
            b.CloseComponent();
        };
        Dictionary<string, object?> Base() => new() { ["DataSource"] = orders, ["ItemTypeInfo"] = TestJson.Default.Order, ["Columns"] = columns, ["RowKey"] = "no" };

        // ---------- static HTML: controlled expanded keys, persisted column widths
        var p = Base();
        p["ExpandedRowTemplate"] = details;
        p["ExpandedRowKeys"] = new[] { "PO-102" };
        p["ColumnWidths"] = new Dictionary<string, int> { ["v"] = 240, ["amount"] = 120, ["gone"] = 90 };
        var html = await renderer.Dispatcher.InvokeAsync(async () =>
            (await renderer.RenderComponentAsync<EuiTable<Order>>(ParameterView.FromDictionary(p))).ToHtmlString());
        check("table: ExpandedRowKeys written as the controlled expandable.expandedRowKeys",
            html.Contains($"expandable=\"{{{Q}expandedRowKeys{Q}:[{Q}PO-102{Q}]}}\""), html);
        check("table: ColumnWidths override the columns' widths by column key (unknown keys ignored)",
            html.Contains($"{Q}key{Q}:{Q}v{Q},{Q}width{Q}:240") && html.Contains($"{Q}dataIndex{Q}:{Q}amount{Q},{Q}width{Q}:120") && !html.Contains("90"), html);

        // ---------- error state: a bare attribute, or the reason as a JSON string (so "404" stays text)
        p = Base();
        p["Error"] = true;
        html = await renderer.Dispatcher.InvokeAsync(async () =>
            (await renderer.RenderComponentAsync<EuiTable<Order>>(ParameterView.FromDictionary(p))).ToHtmlString());
        check("table: Error writes a bare error attribute", html.Contains(" error ") || html.Contains(" error>"), html);
        p = Base();
        p["ErrorMessage"] = "404";
        html = await renderer.Dispatcher.InvokeAsync(async () =>
            (await renderer.RenderComponentAsync<EuiTable<Order>>(ParameterView.FromDictionary(p))).ToHtmlString());
        check("table: ErrorMessage is written as a JSON string", html.Contains($"error=\"{Q}404{Q}\""), html);

        // ---------- ExportAsync while prerendering / on a static page: a clear error
        var host = new Dictionary<string, object?> { ["ChildContent"] = Table(Base()) };
        await renderer.Dispatcher.InvokeAsync(() => renderer.RenderComponentAsync<Host>(ParameterView.FromDictionary(host)));
        string? error = null;
        try
        {
            await table!.ExportAsync(TableExportFormat.Csv, "orders");
        }
        catch (InvalidOperationException e)
        {
            error = e.Message;
        }
        check("table export: throws InvalidOperationException before it runs interactively", error?.Contains("interactive render mode") == true, error ?? "no error");

        // ---------- interactive: expand events
        var r = new CaptureRenderer();
        IReadOnlyList<string>? expandedKeys = null;
        TableExpandEventArgs<Order>? expand = null;
        var expands = 0;
        p = Base();
        p["ExpandedRowTemplate"] = details;
        p["ExpandedRowKeysChanged"] = Cb<IReadOnlyList<string>>(v => expandedKeys = v);
        p["OnExpand"] = Cb<TableExpandEventArgs<Order>>(v => { expand = v; expands++; });
        await r.Render<Host>(new() { ["ChildContent"] = Table(p) });
        var bound = r.Attributes.TryGetValue("expandable", out var exp) && exp as string == "{\"expandedRowKeys\":[]}";
        // the browser's copy says another vendor: the event hands out the server's row
        await r.Fire("oneuiexpand", "{\"expanded\":true,\"record\":{\"no\":\"PO-102\",\"vendor\":\"Someone else\",\"amount\":1},\"expandedRowKeys\":[\"PO-102\"]}");
        check("table expand: bound keys written empty; OnExpand gets the server's row, key, state; @bind-ExpandedRowKeys updated",
            bound && expandedKeys is ["PO-102"] && expand is { Key: "PO-102", Expanded: true, ExpandedRowKeys: ["PO-102"] } && ReferenceEquals(expand.Record, orders[1]),
            $"{bound} {exp} {expand}");
        await r.Fire("oneuiexpand", "{\"expanded\":false,\"record\":{\"no\":\"PO-102\"},\"expandedRowKeys\":[]}");
        var collapsed = expand is { Expanded: false } && expandedKeys is [];
        await r.Fire("oneuiexpand", "{\"expanded\":true,\"record\":{\"no\":\"PO-999\"},\"expandedRowKeys\":[\"PO-999\"]}");
        check("table expand: collapse; an unknown key fires no OnExpand", collapsed && expands == 2 && expandedKeys is ["PO-999"], $"{collapsed} {expands} {expand}");

        // ---------- interactive: column resize
        IReadOnlyDictionary<string, int>? widths = null;
        TableColumnResizeEventArgs? resize = null;
        var resizes = 0;
        p = Base();
        p["Resizable"] = true;
        p["ColumnWidths"] = new Dictionary<string, int> { ["amount"] = 100 };
        p["ColumnWidthsChanged"] = Cb<IReadOnlyDictionary<string, int>>(v => widths = v);
        p["OnColumnResize"] = Cb<TableColumnResizeEventArgs>(v => { resize = v; resizes++; });
        await r.Render<Host>(new() { ["ChildContent"] = Table(p) });
        await r.Fire("oneuicolumnresize", "{\"column\":{\"title\":\"Vendor\",\"dataIndex\":\"vendor\",\"key\":\"v\",\"width\":160},\"width\":212}");
        check("table resize: OnColumnResize gets the column key, width and the app's column; @bind-ColumnWidths keeps the other widths",
            resize is { ColumnKey: "v", Width: 212 } && ReferenceEquals(resize.Column, columns[1]) && widths is { Count: 2 } && widths["v"] == 212 && widths["amount"] == 100,
            $"{resize} {widths?.Count}");
        await r.Fire("oneuicolumnresize", "{\"column\":{\"dataIndex\":\"amount\"},\"width\":150}");
        var byIndex = resize is { ColumnKey: "amount", Width: 150 };
        await r.Fire("oneuicolumnresize", "{\"column\":{\"dataIndex\":\"cost\"},\"width\":150}");
        await r.Fire("oneuicolumnresize", "{\"column\":{\"dataIndex\":\"amount\"},\"width\":-5}");
        check("table resize: a column without a key is found by its data index; unknown columns and bad widths are ignored", byIndex && resizes == 2, $"{byIndex} {resizes}");

        // ---------- interactive: export through the library's module
        var module = r.Services.Js.Module;
        module.Calls.Clear();
        await r.Dispatcher.InvokeAsync(() => table!.ExportAsync(TableExportFormat.Xlsx, "orders-2026", new() { SheetName = "Orders", Separator = ";" }));
        await r.Dispatcher.InvokeAsync(() => table!.ExportAsync());
        var call = module.Calls.FirstOrDefault(c => c.Name == "exportTable");
        check("table export: calls exportTable(element, format, name, options) in the library's module, then lets the module go",
            r.Services.Js.Imported == EuiDialogs.ModulePath && call.Args is [ElementReference el, "xlsx", "orders-2026", "{\"separator\":\";\",\"sheetName\":\"Orders\"}"] && el.Id == table!.Element.Id
            && module.Calls.Where(c => c.Name == "exportTable").Last().Args is [_, "csv", "table", "{}"] && module.Disposed,
            string.Join(" | ", module.Calls.Select(c => $"{c.Name}({string.Join(", ", c.Args)})")));
        r.Dispose();

        // ---------- column resize: a column with neither key nor data index is reported by its col-{index} key
        TableColumn[] withActions = [.. columns, new("Actions")];
        r = new CaptureRenderer();
        widths = null;
        resize = null;
        p = Base();
        p["Columns"] = withActions;
        p["Resizable"] = true;
        p["ColumnWidthsChanged"] = Cb<IReadOnlyDictionary<string, int>>(v => widths = v);
        p["OnColumnResize"] = Cb<TableColumnResizeEventArgs>(v => resize = v);
        await r.Render<Host>(new() { ["ChildContent"] = Table(p) });
        var keyed = r.Attributes.TryGetValue("columns", out var colsJson) && colsJson is string cj && cj.Contains("{\"title\":\"Actions\",\"key\":\"col-3\"}") && !cj.Contains("\"key\":\"col-0\"");
        await r.Fire("oneuicolumnresize", "{\"column\":{\"title\":\"Actions\",\"key\":\"col-3\"},\"width\":96}");
        check("table resize: a column without key / data index gets its col-{index} key written and its resize reported",
            keyed && resize is { ColumnKey: "col-3", Width: 96 } && ReferenceEquals(resize.Column, withActions[3]) && widths is { Count: 1 } && widths["col-3"] == 96,
            $"{keyed} {colsJson} {resize} {widths?.Count}");
        p = Base();
        p["Columns"] = withActions;
        p["ColumnWidths"] = new Dictionary<string, int> { ["col-3"] = 96 };
        html = await renderer.Dispatcher.InvokeAsync(async () =>
            (await renderer.RenderComponentAsync<EuiTable<Order>>(ParameterView.FromDictionary(p))).ToHtmlString());
        check("table resize: ColumnWidths by col-{index} key are written back", html.Contains($"{Q}title{Q}:{Q}Actions{Q},{Q}key{Q}:{Q}col-3{Q},{Q}width{Q}:96"), html);
        r.Dispose();

        // ---------- Virtual: the element's virtual prop (bare, or { rowHeight, overscan })
        async Task<string> Static(Action<Dictionary<string, object?>> set)
        {
            var d = Base();
            set(d);
            return await renderer.Dispatcher.InvokeAsync(async () =>
                (await renderer.RenderComponentAsync<EuiTable<Order>>(ParameterView.FromDictionary(d))).ToHtmlString());
        }
        var bare = await Static(d => { d["Virtual"] = true; d["ShowPagination"] = false; });
        var both = await Static(d => { d["Virtual"] = true; d["VirtualRowHeight"] = 40; d["VirtualOverscan"] = 4; });
        var overscan = await Static(d => { d["Virtual"] = true; d["VirtualOverscan"] = 12; });
        var off = await Static(d => d["VirtualRowHeight"] = 40);
        check("table virtual: bare attribute; { rowHeight, overscan } when set; nothing without Virtual",
            bare.Contains(" virtual") && !bare.Contains("virtual=") && bare.Contains("pagination=\"false\"")
            && both.Contains($"virtual=\"{{{Q}rowHeight{Q}:40,{Q}overscan{Q}:4}}\"") && overscan.Contains($"virtual=\"{{{Q}overscan{Q}:12}}\"") && !off.Contains("virtual"),
            $"{bare} | {both} | {overscan} | {off}");

        // ---------- no IJSRuntime in the services (an app's own test renderer, prerendering): the table still renders
        await using (var plainRenderer = new HtmlRenderer(new NoJsServices(), NullLoggerFactory.Instance))
        {
            string? noJsHtml = null;
            string? noJsError = null;
            try
            {
                noJsHtml = await plainRenderer.Dispatcher.InvokeAsync(async () =>
                    (await plainRenderer.RenderComponentAsync<EuiTable<Order>>(ParameterView.FromDictionary(Base()))).ToHtmlString());
            }
            catch (Exception e)
            {
                noJsError = e.Message;
            }
            check("table: renders without IJSRuntime registered", noJsHtml?.StartsWith("<eui-table ") == true && noJsHtml.Contains("PO-101"), noJsError ?? noJsHtml ?? "");
        }
        r = new CaptureRenderer(new NoJsServices());
        table = null;
        await r.Render<Host>(new() { ["ChildContent"] = Table(Base()) });
        error = null;
        try
        {
            await r.Dispatcher.InvokeAsync(() => table!.ExportAsync());
        }
        catch (InvalidOperationException e)
        {
            error = e.Message;
        }
        check("table export: without IJSRuntime a clear InvalidOperationException (interactive render)", table is not null && error?.Contains("IJSRuntime") == true, error ?? "no error");
        r.Dispose();
    }
}
