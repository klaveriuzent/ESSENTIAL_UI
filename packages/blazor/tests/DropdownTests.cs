using EssentialUI.Blazor;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Web;

/// <summary>Render and event tests of EuiDropdown and EuiDropdownButton.</summary>
static class DropdownTests
{
    public static async Task Run(HtmlRenderer renderer, Action<string, bool, string> check)
    {
        async Task<string> Render<T>(Dictionary<string, object?> parameters) where T : IComponent =>
            await renderer.Dispatcher.InvokeAsync(async () =>
                (await renderer.RenderComponentAsync<T>(ParameterView.FromDictionary(parameters))).ToHtmlString());
        RenderFragment Text(string text) => b => b.AddContent(0, text);
        EventCallback<T> Cb<T>(Action<T> action) => EventCallback.Factory.Create(new object(), action);
        const string Q = "&quot;";

        DropdownItem[] menu =
        [
            new("edit", "Edit") { Icon = "pencil", Extra = "F2" },
            DropdownItem.Divider(),
            DropdownItem.Group("Share", [new("mail", "Mail") { Disabled = true }]),
            new("more", "More") { Children = [new("pdf", "Export PDF")] },
            new("delete", "Delete") { Danger = true },
        ];

        // ---------- static HTML
        var html = await Render<EuiDropdown>(new() { ["Menu"] = menu, ["Trigger"] = DropdownTrigger.ContextMenu, ["Placement"] = DropdownPlacement.TopRight, ["Arrow"] = true, ["ChildContent"] = Text("Row") });
        check("dropdown: menu as JSON (divider, group, submenu), typed trigger / placement, arrow, trigger content",
            html.Contains($"menu=\"[{{{Q}key{Q}:{Q}edit{Q},{Q}label{Q}:{Q}Edit{Q},{Q}icon{Q}:{Q}pencil{Q},{Q}extra{Q}:{Q}F2{Q}}},{{{Q}type{Q}:{Q}divider{Q}}},"
                + $"{{{Q}type{Q}:{Q}group{Q},{Q}label{Q}:{Q}Share{Q},{Q}children{Q}:[{{{Q}key{Q}:{Q}mail{Q},{Q}label{Q}:{Q}Mail{Q},{Q}disabled{Q}:true}}]}},"
                + $"{{{Q}key{Q}:{Q}more{Q},{Q}label{Q}:{Q}More{Q},{Q}children{Q}:[{{{Q}key{Q}:{Q}pdf{Q},{Q}label{Q}:{Q}Export PDF{Q}}}]}},"
                + $"{{{Q}key{Q}:{Q}delete{Q},{Q}label{Q}:{Q}Delete{Q},{Q}danger{Q}:true}}]\"")
            && html.Contains("trigger=\"contextMenu\"") && html.Contains("placement=\"topRight\"") && html.Contains(" arrow") && html.StartsWith("<eui-dropdown ") && html.EndsWith(">Row</eui-dropdown>"), html);

        html = await Render<EuiDropdown>(new() { ["Selectable"] = true, ["Multiple"] = true, ["KeepOpen"] = true, ["DefaultSelectedKeys"] = new[] { "edit" }, ["PopupClassName"] = "w-60", ["Disabled"] = true });
        check("dropdown: selection flags, default keys, popup class, disabled",
            html == $"<eui-dropdown disabled selectable multiple default-selected-keys=\"[{Q}edit{Q}]\" keep-open popup-class-name=\"w-60\"></eui-dropdown>", html);

        html = await Render<EuiDropdown>(new() { ["OpenChanged"] = Cb<bool>(_ => { }), ["SelectedKeysChanged"] = Cb<IReadOnlyList<string>>(_ => { }) });
        check("dropdown: bound open and selected keys are always written (controlled)", html == "<eui-dropdown open=\"false\" selected-keys=\"[]\"></eui-dropdown>", html);

        html = await Render<EuiDropdownButton>(new() { ["Menu"] = new[] { new DropdownItem("copy", "Copy") }, ["Type"] = ButtonType.Primary, ["Danger"] = true, ["Size"] = EuiSize.Small, ["Loading"] = true, ["Icon"] = "more-horizontal", ["Class"] = "ml-2", ["ChildContent"] = Text("Approve") });
        check("dropdown button: button look, arrow icon, class, content",
            html.StartsWith("<eui-dropdown-button ") && html.Contains("type=\"primary\"") && html.Contains(" danger") && html.Contains("size=\"small\"") && html.Contains(" loading")
            && html.Contains("icon=\"more-horizontal\"") && html.Contains("class=\"ml-2\"") && html.EndsWith(">Approve</eui-dropdown-button>"), html);

        // ---------- interactive
        var r = new CaptureRenderer();
        DropdownSelectEventArgs? picked = null;
        await r.Render<EuiDropdown>(new() { ["Menu"] = menu, ["OnSelect"] = Cb<DropdownSelectEventArgs>(e => picked = e) });
        await r.Fire("oneuiselect", "{\"key\":\"pdf\",\"keyPath\":[\"pdf\",\"more\"],\"item\":{\"key\":\"pdf\",\"label\":\"forged\"},\"selectedKeys\":[],\"selected\":false}");
        check("events: OnSelect with key path and the server's own item (not the browser's copy); select stopped at the element",
            picked is { Key: "pdf", KeyPath: ["pdf", "more"], Selected: false, Item.Label: "Export PDF" } && r.Attributes.ContainsKey("__internal_stopPropagation_euiselect"), picked?.ToString() ?? "null");
        await r.Fire("oneuiselect", "{\"key\":\"mail\",\"keyPath\":[\"mail\"],\"selectedKeys\":[],\"selected\":false}");
        check("events: an item inside a group is found", picked?.Item?.Label == "Mail", picked?.ToString() ?? "null");
        r.Dispose();

        r = new CaptureRenderer();
        IReadOnlyList<string>? keys = null;
        var open = true;
        await r.Render<EuiDropdown>(new() { ["Menu"] = menu, ["Multiple"] = true, ["SelectedKeys"] = new[] { "edit" }, ["SelectedKeysChanged"] = Cb<IReadOnlyList<string>>(v => keys = v), ["Open"] = true, ["OpenChanged"] = Cb<bool>(v => open = v) });
        await r.Fire("oneuiselect", "{\"key\":\"delete\",\"keyPath\":[\"delete\"],\"selectedKeys\":[\"edit\",\"delete\"],\"selected\":true}");
        await r.Fire("oneuiopenchange", "{\"open\":false}");
        check("events: @bind-SelectedKeys and @bind-Open", keys is ["edit", "delete"] && !open, $"{string.Join(",", keys ?? [])} {open}");
        r.Dispose();

        r = new CaptureRenderer();
        var clicks = 0;
        await r.Render<EuiDropdownButton>(new() { ["Menu"] = menu, ["OnClick"] = Cb<MouseEventArgs>(_ => clicks++) });
        check("events: dropdown button OnClick is the element's click", r.Handlers.ContainsKey("onclick") && clicks == 0, string.Join(",", r.Handlers.Keys));
        r.Dispose();
    }
}
