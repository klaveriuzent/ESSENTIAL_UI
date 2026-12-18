using EssentialUI.Blazor;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Web;

/// <summary>Render and event tests of EuiPopover and EuiPopconfirm.</summary>
static class PopoverTests
{
    public static async Task Run(HtmlRenderer renderer, Action<string, bool, string> check)
    {
        async Task<string> Render<T>(Dictionary<string, object?> parameters) where T : IComponent =>
            await renderer.Dispatcher.InvokeAsync(async () =>
                (await renderer.RenderComponentAsync<T>(ParameterView.FromDictionary(parameters))).ToHtmlString());
        RenderFragment Text(string text) => b => b.AddContent(0, text);
        EventCallback<T> Cb<T>(Action<T> action) => EventCallback.Factory.Create(new object(), action);
        const string Q = "&quot;";

        // ---------- static HTML
        var html = await Render<EuiPopover>(new()
        {
            ["Title"] = "PR-0012", ["Placement"] = TooltipPlacement.BottomLeft, ["Trigger"] = PopoverTrigger.ContextMenu, ["Arrow"] = false, ["MouseLeaveDelay"] = 0.3,
            ["TitleContent"] = Text("Rich"), ["Content"] = Text("Office chairs"), ["ChildContent"] = Text("Details"),
        });
        check("popover: typed attributes, title and content slots",
            html.StartsWith("<eui-popover ") && html.Contains("title=\"PR-0012\"") && html.Contains("placement=\"bottomLeft\"") && html.Contains("trigger=\"contextMenu\"") && html.Contains("arrow=\"false\"")
            && html.Contains("mouse-leave-delay=\"0.3\"") && !html.Contains("open") && html.EndsWith(">Details<span slot=\"title\">Rich</span><div slot=\"content\">Office chairs</div></eui-popover>"), html);
        html = await Render<EuiPopover>(new() { ["Open"] = false, ["OpenChanged"] = Cb<bool>(_ => { }) });
        check("popover: @bind-Open writes open=\"false\" (controlled)", html == "<eui-popover open=\"false\"></eui-popover>", html);

        html = await Render<EuiPopconfirm>(new()
        {
            ["Title"] = "Delete this draft?", ["Description"] = "PR-0012 will be removed.", ["OkText"] = "Delete", ["CancelText"] = "Keep", ["OkType"] = ButtonType.Default,
            ["OkButtonProps"] = new ModalButtonProps { Danger = true }, ["Icon"] = "trash-2", ["ShowCancel"] = false, ["Placement"] = TooltipPlacement.Right, ["Disabled"] = true,
            ["DescriptionContent"] = Text("More"), ["ChildContent"] = Text("Delete"),
        });
        check("popconfirm: typed attributes, description slot",
            html.Contains("title=\"Delete this draft?\"") && html.Contains("description=\"PR-0012 will be removed.\"") && html.Contains("ok-text=\"Delete\"") && html.Contains("cancel-text=\"Keep\"")
            && html.Contains("ok-type=\"default\"") && html.Contains($"ok-button-props=\"{{{Q}danger{Q}:true}}\"") && html.Contains($"icon=\"{Q}trash-2{Q}\"") && html.Contains("show-cancel=\"false\"")
            && html.Contains("placement=\"right\"") && html.Contains(" disabled") && !html.Contains("open") && html.EndsWith(">Delete<span slot=\"description\">More</span></eui-popconfirm>"), html);
        html = await Render<EuiPopconfirm>(new() { ["HideIcon"] = true });
        check("popconfirm: no icon", html == "<eui-popconfirm icon=\"false\"></eui-popconfirm>", html);

        // ---------- interactive
        var r = new CaptureRenderer();
        bool? popOpen = null;
        await r.Render<EuiPopover>(new() { ["Content"] = Text("x"), ["Open"] = false, ["OpenChanged"] = Cb<bool>(v => popOpen = v) });
        await r.Fire("oneuiopenchange", "{\"open\":true}");
        check("events: popover OpenChanged, open-change stopped", popOpen == true && r.Attributes.ContainsKey("__internal_stopPropagation_euiopenchange"), popOpen?.ToString() ?? "null");
        r.Dispose();

        r = new CaptureRenderer();
        var gate = new TaskCompletionSource();
        var confirmed = 0;
        var cancelled = 0;
        await r.Render<EuiPopconfirm>(new()
        {
            ["Title"] = "Approve?",
            ["OnConfirm"] = (Func<Task>)(async () => { confirmed++; await gate.Task; }),
            ["OnCancel"] = EventCallback.Factory.Create(new object(), () => cancelled++),
        });
        var prevented = r.Attributes.ContainsKey("__internal_preventDefault_euiconfirm");
        var closedAtStart = Equals(r.Attributes.GetValueOrDefault("open"), "false");
        await r.Fire("oneuiopenchange", "{\"open\":true}");
        var opened = Equals(r.Attributes.GetValueOrDefault("open"), true);
        var running = r.Fire("oneuiconfirm", "{\"originalEvent\":{}}");
        var loading = r.Attributes.GetValueOrDefault("ok-button-props") as string == "{\"loading\":true}";
        gate.SetResult();
        await running;
        var closed = Equals(r.Attributes.GetValueOrDefault("open"), "false") && !r.Attributes.ContainsKey("ok-button-props");
        await r.Fire("oneuicancel", "{\"originalEvent\":{}}");
        check("events: popconfirm OnConfirm (confirm prevented, controlled open, OK loading while it runs, closes after), OnCancel",
            prevented && closedAtStart && opened && loading && closed && confirmed == 1 && cancelled == 1,
            $"{prevented} {closedAtStart} {opened} {loading} {closed} {confirmed} {cancelled} {string.Join(",", r.Attributes.Keys)}");
        r.Dispose();

        r = new CaptureRenderer();
        await r.Render<EuiPopconfirm>(new() { ["Title"] = "x" });
        check("events: popconfirm without callbacks opens and closes by itself",
            !r.Attributes.ContainsKey("open") && !r.Attributes.ContainsKey("__internal_preventDefault_euiconfirm") && !r.Handlers.ContainsKey("oneuiopenchange"), string.Join(",", r.Attributes.Keys));
        r.Dispose();
    }
}
