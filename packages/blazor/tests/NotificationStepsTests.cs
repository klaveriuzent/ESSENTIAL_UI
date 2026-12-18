using System.Text.Json.Nodes;
using EssentialUI.Blazor;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Web;
using Microsoft.JSInterop;

/// <summary>Render and event tests of EuiSteps and EuiBreadcrumb, and the IEuiNotifications service.</summary>
static class NotificationStepsTests
{
    public static async Task Run(HtmlRenderer renderer, Action<string, bool, string> check)
    {
        async Task<string> Render<T>(Dictionary<string, object?> parameters) where T : IComponent =>
            await renderer.Dispatcher.InvokeAsync(async () =>
                (await renderer.RenderComponentAsync<T>(ParameterView.FromDictionary(parameters))).ToHtmlString());
        EventCallback<T> Cb<T>(Action<T> action) => EventCallback.Factory.Create(new object(), action);
        const string Q = "&quot;";
        string J(string json) => json.Replace("\"", Q);

        // ---------- EuiSteps: static HTML
        StepItem[] steps = [new("Request"), new("Approval") { Description = "Manager", SubTitle = "2 days", Status = StepStatus.Error }, new("Order") { Icon = "truck", Disabled = true, Key = "o", Class = "w-40" }];
        var html = await Render<EuiSteps>(new()
        {
            ["Items"] = steps, ["Current"] = 1, ["Status"] = StepStatus.Finish, ["Direction"] = StepsDirection.Vertical, ["LabelPlacement"] = StepsLabelPlacement.Vertical,
            ["Size"] = StepsSize.Small, ["ProgressDot"] = true, ["Type"] = StepsType.Numbered, ["StepLabel"] = "Langkah {n}", ["Initial"] = 2, ["Responsive"] = false, ["Percent"] = 40.5,
        });
        check("steps: items JSON and typed attributes",
            html.StartsWith("<eui-steps ") && html.Contains($"items=\"{J("[{\"title\":\"Request\"},{\"title\":\"Approval\",\"subTitle\":\"2 days\",\"description\":\"Manager\",\"status\":\"error\"},{\"title\":\"Order\",\"key\":\"o\",\"icon\":\"truck\",\"disabled\":true,\"className\":\"w-40\"}]")}\"")
            && html.Contains("current=\"1\"") && html.Contains("status=\"finish\"") && html.Contains("direction=\"vertical\"") && html.Contains("label-placement=\"vertical\"") && html.Contains("size=\"small\"")
            && html.Contains(" progress-dot") && html.Contains("type=\"numbered\"") && html.Contains("step-label=\"Langkah {n}\"") && html.Contains("initial=\"2\"") && html.Contains("responsive=\"false\"")
            && html.Contains("percent=\"40.5\"") && !html.Contains("clickable") && html.EndsWith("></eui-steps>"), html);

        html = await Render<EuiSteps>(new() { ["Items"] = steps, ["CurrentChanged"] = Cb<int>(_ => { }) });
        check("steps: bound current makes them clickable", html.Contains(" clickable") && html.Contains("current=\"0\""), html);
        html = await Render<EuiSteps>(new() { ["Items"] = steps, ["OnChange"] = Cb<int>(_ => { }), ["Clickable"] = false });
        check("steps: Clickable=false wins", !html.Contains("clickable"), html);

        // ---------- EuiSteps: events
        var r = new CaptureRenderer();
        int? bound = null, changed = null;
        await r.Render<EuiSteps>(new() { ["Items"] = steps, ["Current"] = 0, ["CurrentChanged"] = Cb<int>(v => bound = v), ["OnChange"] = Cb<int>(v => changed = v) });
        var prevented = r.Attributes.ContainsKey("__internal_preventDefault_euichange") && r.Attributes.ContainsKey("__internal_stopPropagation_euichange");
        await r.Fire("oneuichange", "{\"current\":2}");
        check("events: steps @bind-Current (change prevented) and OnChange", prevented && bound == 2 && changed == 2, $"{prevented} {bound} {changed}");
        r.Dispose();

        r = new CaptureRenderer();
        changed = null;
        await r.Render<EuiSteps>(new() { ["Items"] = steps, ["OnChange"] = Cb<int>(v => changed = v) });
        var notPrevented = !r.Attributes.ContainsKey("__internal_preventDefault_euichange");
        await r.Fire("oneuichange", "{\"current\":1}");
        check("events: steps OnChange alone lets the element move", notPrevented && changed == 1, $"{notPrevented} {changed}");
        r.Dispose();

        // ---------- EuiBreadcrumb
        BreadcrumbItem[] trail =
        [
            new("Home") { Href = "/", Icon = "house" },
            new("Reports") { Path = "reports", Key = "r", Separator = ">", Class = "font-bold", Menu = [new("sales", "Sales"), new("stock", "Stock")] },
            new("PR-2026-0012"),
        ];
        html = await Render<EuiBreadcrumb>(new() { ["Items"] = trail, ["Separator"] = "/", ["Locale"] = new JsonObject { ["label"] = "Jejak" } });
        check("breadcrumb: items JSON (menu as dropdown items), separator, locale",
            html.StartsWith("<eui-breadcrumb ") && html.Contains($"items=\"{J("[{\"title\":\"Home\",\"href\":\"/\",\"icon\":\"house\"},{\"title\":\"Reports\",\"path\":\"reports\",\"key\":\"r\",\"separator\":\"\\u003E\",\"className\":\"font-bold\",\"menu\":[{\"key\":\"sales\",\"label\":\"Sales\"},{\"key\":\"stock\",\"label\":\"Stock\"}]},{\"title\":\"PR-2026-0012\"}]")}\"")
            && html.Contains("separator=\"/\"") && html.Contains($"locale=\"{J("{\"label\":\"Jejak\"}")}\""), html);

        r = new CaptureRenderer();
        BreadcrumbNavigateEventArgs? nav = null;
        BreadcrumbMenuSelectEventArgs? picked = null;
        await r.Render<EuiBreadcrumb>(new() { ["Items"] = trail, ["OnNavigate"] = Cb<BreadcrumbNavigateEventArgs>(v => nav = v), ["OnMenuSelect"] = Cb<BreadcrumbMenuSelectEventArgs>(v => picked = v) });
        var navPrevented = r.Attributes.ContainsKey("__internal_preventDefault_euinavigate") && r.Attributes.ContainsKey("__internal_stopPropagation_euiselect");
        await r.Fire("oneuinavigate", "{\"href\":\"/\",\"index\":0,\"title\":\"Home\"}");
        await r.Fire("oneuiselect", "{\"index\":1,\"key\":\"stock\",\"keyPath\":[\"stock\"]}");
        check("events: breadcrumb OnNavigate (link prevented, the app navigates) and OnMenuSelect",
            navPrevented && nav == new BreadcrumbNavigateEventArgs("/", 0, null, "Home") && picked is { Index: 1, Key: "stock", KeyPath: ["stock"] }, $"{navPrevented} {nav} {picked}");
        r.Dispose();

        r = new CaptureRenderer();
        await r.Render<EuiBreadcrumb>(new() { ["Items"] = trail });
        check("events: breadcrumb without OnNavigate leaves links to the browser / router", !r.Attributes.ContainsKey("__internal_preventDefault_euinavigate") && !r.Handlers.ContainsKey("oneuinavigate"), string.Join(",", r.Attributes.Keys));
        r.Dispose();

        // ---------- IEuiNotifications
        var js = new NotifyJs();
        var notifications = new EuiNotifications(js);
        var viewed = 0; var clicked = 0;
        var handle = await notifications.OpenAsync(new()
        {
            Type = NotificationType.Warning, Message = "<b>Budget</b>", Description = "92% used", Duration = 0, Placement = NotificationPlacement.BottomLeft, Key = "budget",
            Icon = "bell", Closable = false, PauseOnHover = false, ShowProgress = true, Class = "w-80",
            Actions = [new("View") { Type = ButtonType.Primary, OnClick = () => { viewed++; return Task.CompletedTask; } }, new("Later") { Danger = true, CloseOnClick = false }],
            OnClick = () => { clicked++; return Task.CompletedTask; },
        });
        var open = js.Module.Calls[0];
        var openOk = js.Imported == "./_content/Klaveriuzent.EssentialUI.Blazor/Klaveriuzent.EssentialUI.Blazor.lib.module.js" && open.Name == "openNotification" && (string)open.Args[0]! == handle.Id && (string)open.Args[1]! == "warning"
            && (string)open.Args[2]! == "{\"message\":\"\\u003Cb\\u003EBudget\\u003C/b\\u003E\",\"description\":\"92% used\",\"duration\":0,\"placement\":\"bottomLeft\",\"key\":\"budget\",\"icon\":\"bell\",\"closable\":false,"
                + "\"pauseOnHover\":false,\"showProgress\":true,\"className\":\"w-80\",\"actions\":[{\"label\":\"View\",\"type\":\"primary\"},{\"label\":\"Later\",\"danger\":true,\"closeOnClick\":false}],\"clickable\":true}"
            && open.Args[3] is DotNetObjectReference<EuiNotifications>;
        await notifications.OnNotificationAction(handle.Id, 0);
        await notifications.OnNotificationAction(handle.Id, 1); // no callback
        await notifications.OnNotificationAction(handle.Id, 9); // out of range
        await notifications.OnNotificationClick(handle.Id);
        await handle.UpdateAsync(new() { Message = "Budget used up" });
        var update = js.Module.Calls[^1];
        var updateOk = update.Name == "updateNotification" && (string)update.Args[0]! == handle.Id && (string)update.Args[1]! == "warning" && (string)update.Args[2]! == "{\"message\":\"Budget used up\",\"key\":\"budget\"}";
        await notifications.OnNotificationAction(handle.Id, 0); // the update has no actions
        await handle.CloseAsync();
        js.Module.Answers[handle.Id].SetResult(true);
        var closed = await handle.Closed;
        await notifications.OnNotificationClick(handle.Id); // gone
        var second = await notifications.SuccessAsync("Saved", "PR-0012", 3);
        var successOk = js.Module.Calls[^1] is { Name: "openNotification" } s && (string)s.Args[1]! == "success" && (string)s.Args[2]! == "{\"message\":\"Saved\",\"description\":\"PR-0012\",\"duration\":3}";
        await notifications.OpenAsync(new() { Message = "Plain" });
        var plainOk = (string)js.Module.Calls[^1].Args[1]! == "";
        await notifications.ConfigAsync(new() { Placement = NotificationPlacement.Top, Top = 64, MaxCount = 3, ShowProgress = true, CloseLabel = "Tutup" });
        var configOk = js.Module.Calls[^1] is { Name: "configureNotifications" } c && (string)c.Args[0]! == "{\"placement\":\"top\",\"top\":64,\"maxCount\":3,\"showProgress\":true,\"locale\":{\"close\":\"Tutup\"}}";
        await notifications.DestroyAsync("budget");
        var calls = string.Join(",", js.Module.Calls.Select(x => x.Name));
        await notifications.DisposeAsync();
        await Task.WhenAny(second.Closed, Task.Delay(1000));
        var cancelled = second.Closed.IsCompleted && !second.Closed.IsCompletedSuccessfully;
        var disposedThrows = false;
        try { await notifications.InfoAsync("x"); } catch (ObjectDisposedException) { disposedThrows = true; }
        check("notifications: openNotification with type and JSON (text, never HTML), action / card callbacks, update in place, close, config, destroy, dispose",
            openOk && viewed == 1 && clicked == 1 && updateOk && closed && successOk && plainOk && configOk
            && calls == "openNotification,updateNotification,closeNotification,openNotification,openNotification,configureNotifications,destroyNotifications"
            && js.Module.Disposed && js.Module.Calls[^1].Name == "destroyNotifications" && cancelled && disposedThrows && js.Imports == 1,
            $"{openOk} {viewed} {clicked} {updateOk} {closed} {successOk} {plainOk} {configOk} {calls} {cancelled} | {string.Join(" | ", open.Args)}");

        var registered = new Microsoft.Extensions.DependencyInjection.ServiceCollection().AddEssentialUI();
        check("notifications: AddEssentialUI registers IEuiNotifications per session",
            registered.Single(x => x.ServiceType == typeof(IEuiNotifications)) is { Lifetime: Microsoft.Extensions.DependencyInjection.ServiceLifetime.Scoped, ImplementationType: var t } && t == typeof(EuiNotifications), registered.Count.ToString());
    }
}

/// <summary>The browser side of IEuiNotifications: records the calls; a notification stays open until the test answers.</summary>
sealed class NotifyJs : IJSRuntime
{
    public NotifyModule Module { get; } = new();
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

sealed class NotifyModule : IJSObjectReference
{
    public List<(string Name, object?[] Args)> Calls { get; } = [];
    public Dictionary<string, TaskCompletionSource<bool>> Answers { get; } = [];
    public bool Disposed { get; private set; }

    public ValueTask<TValue> InvokeAsync<TValue>(string identifier, object?[]? args) => InvokeAsync<TValue>(identifier, CancellationToken.None, args);

    public ValueTask<TValue> InvokeAsync<TValue>(string identifier, CancellationToken cancellationToken, object?[]? args)
    {
        args ??= [];
        Calls.Add((identifier, args));
        if (identifier == "openNotification")
        {
            var answer = Answers[(string)args[0]!] = new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
            return new ValueTask<TValue>(answer.Task.WaitAsync(cancellationToken).ContinueWith(t => (TValue)(object)t.GetAwaiter().GetResult(), TaskScheduler.Default));
        }
        return ValueTask.FromResult(default(TValue)!);
    }

    public ValueTask DisposeAsync()
    {
        Disposed = true;
        return ValueTask.CompletedTask;
    }
}
