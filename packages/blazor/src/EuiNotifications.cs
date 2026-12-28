using System.Collections.Concurrent;
using System.Text.Json.Nodes;
using Microsoft.JSInterop;

namespace EssentialUI.Blazor;

/// <summary>
/// Notification cards in a corner of the screen (the Web Components' <c>notification</c> functions).
/// Registered by <see cref="EuiServiceCollectionExtensions.AddEssentialUI"/>; inject it:
/// <code>
/// @inject IEuiNotifications Notifications
/// async Task Approved()
/// {
///     var card = await Notifications.OpenAsync(new()
///     {
///         Type = NotificationType.Success,
///         Message = "PO approved",
///         Description = "PO-2026-0012 was approved.",
///         Duration = 0,
///         Actions = [new("View") { Type = ButtonType.Primary, OnClick = () => { Nav.NavigateTo("/po/0012"); return Task.CompletedTask; } }],
///     });
///     // later: await card.UpdateAsync(new() { Message = "Sent to the vendor" }); await card.CloseAsync();
/// }
/// </code>
/// It runs in the browser through JavaScript, so it works in interactive render modes only (not
/// while prerendering or on static pages). Texts are shown as text, never as HTML.
/// </summary>
public interface IEuiNotifications
{
    /// <summary>
    /// Shows a notification (one with the same <see cref="NotificationOptions.Key"/> is updated in
    /// place) and returns its handle once it is on its way.
    /// </summary>
    Task<EuiNotificationHandle> OpenAsync(NotificationOptions options);

    /// <summary>Closes every notification, or the one with <paramref name="key"/>.</summary>
    Task DestroyAsync(string? key = null);

    /// <summary>Settings for the notifications shown from now on (corner, distances, default duration, ...).</summary>
    Task ConfigAsync(NotificationDefaults defaults);
}

/// <summary>Content, place and timing of a notification of <see cref="IEuiNotifications"/>.</summary>
public sealed record NotificationOptions
{
    /// <summary>Kind: its icon and top strip color. Null: no icon (unless <see cref="Icon"/>).</summary>
    public NotificationType? Type { get; init; }
    /// <summary>The title.</summary>
    public string? Message { get; init; }
    /// <summary>The explanation below the title.</summary>
    public string? Description { get; init; }
    /// <summary>Seconds before it closes; 0 keeps it open until closed. Default: 10 for info and success; errors, warnings and cards with actions stay until closed.</summary>
    public double? Duration { get; init; }
    /// <summary>Screen corner. Default: top right.</summary>
    public NotificationPlacement? Placement { get; init; }
    /// <summary>A notification with the same key is updated in place.</summary>
    public string? Key { get; init; }
    /// <summary>A built-in icon name replacing the type's icon, e.g. "bell".</summary>
    public string? Icon { get; init; }
    /// <summary>Shows the close button. Default: true.</summary>
    public bool Closable { get; init; } = true;
    /// <summary>A built-in icon name for the close button.</summary>
    public string? CloseIcon { get; init; }
    /// <summary>The pointer over the card or focus inside it holds the timer. Default: true.</summary>
    public bool? PauseOnHover { get; init; }
    /// <summary>A bar along the bottom edge that shrinks until the card closes.</summary>
    public bool? ShowProgress { get; init; }
    /// <summary>Classes on the card.</summary>
    public string? Class { get; init; }
    /// <summary>Buttons below the content.</summary>
    public IReadOnlyList<NotificationAction>? Actions { get; init; }
    /// <summary>Called when the card itself is clicked (not its buttons).</summary>
    public Func<Task>? OnClick { get; init; }

    /// <summary>The options as the JSON the notification functions read (the callbacks stay in .NET).</summary>
    public JsonObject ToJson()
    {
        var o = new JsonObject();
        if (Message is not null) o["message"] = Message;
        if (Description is not null) o["description"] = Description;
        if (Duration is double d) o["duration"] = d;
        if (Placement is { } p) o["placement"] = EuiEnum.ToAttribute(p);
        if (Key is not null) o["key"] = Key;
        if (Icon is not null) o["icon"] = Icon;
        if (!Closable) o["closable"] = false;
        if (CloseIcon is not null) o["closeIcon"] = CloseIcon;
        if (PauseOnHover is bool h) o["pauseOnHover"] = h;
        if (ShowProgress is bool s) o["showProgress"] = s;
        if (Class is not null) o["className"] = Class;
        if (Actions is { Count: > 0 })
        {
            var list = new JsonArray();
            foreach (var a in Actions) list.Add((JsonNode)a.ToJson());
            o["actions"] = list;
        }
        if (OnClick is not null) o["clickable"] = true;
        return o;
    }
}

/// <summary>A button below the content of a notification.</summary>
/// <param name="Label">The button text.</param>
public sealed record NotificationAction(string Label)
{
    /// <summary>Button look. Default: plain.</summary>
    public ButtonType? Type { get; init; }
    /// <summary>Red button.</summary>
    public bool Danger { get; init; }
    /// <summary>Closes the card after the click. Default: true.</summary>
    public bool CloseOnClick { get; init; } = true;
    /// <summary>Called when the button is clicked.</summary>
    public Func<Task>? OnClick { get; init; }

    /// <summary>The button as the JSON the notification functions read.</summary>
    public JsonObject ToJson()
    {
        var o = new JsonObject { ["label"] = Label };
        if (Type is { } t) o["type"] = EuiEnum.ToAttribute(t);
        if (Danger) o["danger"] = true;
        if (!CloseOnClick) o["closeOnClick"] = false;
        return o;
    }
}

/// <summary>Settings of <see cref="IEuiNotifications.ConfigAsync"/>; null keeps the current value.</summary>
public sealed record NotificationDefaults
{
    /// <summary>Default screen corner.</summary>
    public NotificationPlacement? Placement { get; init; }
    /// <summary>Distance from the top for top corners (px). Default: 24.</summary>
    public int? Top { get; init; }
    /// <summary>Distance from the bottom for bottom corners (px). Default: 24.</summary>
    public int? Bottom { get; init; }
    /// <summary>Default seconds before an info or success card closes (errors, warnings and cards with actions stay). Default: 10.</summary>
    public double? Duration { get; init; }
    /// <summary>Most cards shown at once (the oldest that close by themselves go first); 0 = no limit. Default: 5.</summary>
    public int? MaxCount { get; init; }
    /// <summary>Default of <see cref="NotificationOptions.PauseOnHover"/>.</summary>
    public bool? PauseOnHover { get; init; }
    /// <summary>Default of <see cref="NotificationOptions.ShowProgress"/>.</summary>
    public bool? ShowProgress { get; init; }
    /// <summary>The close button's accessible name, e.g. "Tutup" (else the configured locale's).</summary>
    public string? CloseLabel { get; init; }

    /// <summary>The settings as the JSON notification.config() reads.</summary>
    public JsonObject ToJson()
    {
        var o = new JsonObject();
        if (Placement is { } p) o["placement"] = EuiEnum.ToAttribute(p);
        if (Top is int t) o["top"] = t;
        if (Bottom is int b) o["bottom"] = b;
        if (Duration is double d) o["duration"] = d;
        if (MaxCount is int m) o["maxCount"] = m;
        if (PauseOnHover is bool h) o["pauseOnHover"] = h;
        if (ShowProgress is bool s) o["showProgress"] = s;
        if (CloseLabel is not null) o["locale"] = new JsonObject { ["close"] = CloseLabel };
        return o;
    }
}

/// <summary>A shown notification: update it in place, close it early, or wait until it has closed.</summary>
public sealed class EuiNotificationHandle
{
    private readonly Func<Task> _close;
    private readonly Func<NotificationOptions, Task> _update;

    internal EuiNotificationHandle(string id, Task<bool> closed, Func<Task> close, Func<NotificationOptions, Task> update)
    {
        Id = id;
        Closed = closed;
        _close = close;
        _update = update;
    }

    /// <summary>The notification's id in the browser.</summary>
    public string Id { get; }

    /// <summary>Completes (true) when the notification has closed; cancelled when the session ends first.</summary>
    public Task<bool> Closed { get; }

    /// <summary>Closes the notification now.</summary>
    public Task CloseAsync() => _close();

    /// <summary>Replaces its content in place (same card, same key); its timer starts again.</summary>
    public Task UpdateAsync(NotificationOptions options) => _update(options);
}

/// <summary>Short forms of <see cref="IEuiNotifications.OpenAsync"/>.</summary>
public static class EuiNotificationsExtensions
{
    /// <summary>A green check notification.</summary>
    public static Task<EuiNotificationHandle> SuccessAsync(this IEuiNotifications notifications, string message, string? description = null, double? duration = null) =>
        notifications.OpenAsync(new() { Type = NotificationType.Success, Message = message, Description = description, Duration = duration });

    /// <summary>A blue info notification.</summary>
    public static Task<EuiNotificationHandle> InfoAsync(this IEuiNotifications notifications, string message, string? description = null, double? duration = null) =>
        notifications.OpenAsync(new() { Type = NotificationType.Info, Message = message, Description = description, Duration = duration });

    /// <summary>A yellow warning notification.</summary>
    public static Task<EuiNotificationHandle> WarningAsync(this IEuiNotifications notifications, string message, string? description = null, double? duration = null) =>
        notifications.OpenAsync(new() { Type = NotificationType.Warning, Message = message, Description = description, Duration = duration });

    /// <summary>A red error notification.</summary>
    public static Task<EuiNotificationHandle> ErrorAsync(this IEuiNotifications notifications, string message, string? description = null, double? duration = null) =>
        notifications.OpenAsync(new() { Type = NotificationType.Error, Message = message, Description = description, Duration = duration });
}

/// <summary>
/// <see cref="IEuiNotifications"/> over the element's notification functions, called through the
/// library's JavaScript module. Button and card clicks come back through a .NET object reference.
/// Disposing it (the end of the session) closes the notifications it still shows.
/// </summary>
internal sealed class EuiNotifications(IJSRuntime js) : IEuiNotifications, IAsyncDisposable
{
    // ends the pending "closed" calls at the end of the session; also turns off the interop timeout,
    // since a notification with duration 0 may stay for long
    private readonly CancellationTokenSource _session = new();
    // the options of the notifications on screen, by id: their callbacks
    private readonly ConcurrentDictionary<string, NotificationOptions> _open = new(StringComparer.Ordinal);
    private Task<IJSObjectReference>? _module;
    private DotNetObjectReference<EuiNotifications>? _self;
    private bool _disposed;

    public async Task<EuiNotificationHandle> OpenAsync(NotificationOptions options)
    {
        ArgumentNullException.ThrowIfNull(options);
        ObjectDisposedException.ThrowIf(_disposed, this);
        var module = await ModuleAsync();
        var id = Guid.NewGuid().ToString("N");
        _open[id] = options;
        _self ??= DotNetObjectReference.Create(this);
        var closed = module.InvokeAsync<bool>("openNotification", _session.Token, id, TypeOf(options), options.ToJson().ToJsonString(), _self).AsTask();
        _ = closed.ContinueWith(done => _open.TryRemove(id, out _), CancellationToken.None, TaskContinuationOptions.ExecuteSynchronously, TaskScheduler.Default);
        return new EuiNotificationHandle(id, closed, () => CallAsync(module, "closeNotification", id), next => UpdateAsync(module, id, options, next));
    }

    private async Task UpdateAsync(IJSObjectReference module, string id, NotificationOptions first, NotificationOptions next)
    {
        ArgumentNullException.ThrowIfNull(next);
        ObjectDisposedException.ThrowIf(_disposed, this);
        if (!_open.ContainsKey(id)) return; // closed already
        // the card keeps its key; a missing type keeps the first one
        var options = next with { Key = first.Key, Type = next.Type ?? first.Type };
        _open[id] = options;
        try
        {
            await module.InvokeVoidAsync("updateNotification", id, TypeOf(options), options.ToJson().ToJsonString(), _self);
        }
        catch (Exception e) when (e is JSDisconnectedException or JSException or OperationCanceledException or ObjectDisposedException)
        {
            // the page is gone, or the card closed already
        }
    }

    public async Task DestroyAsync(string? key = null)
    {
        ObjectDisposedException.ThrowIf(_disposed, this);
        await CallAsync(await ModuleAsync(), "destroyNotifications", key);
    }

    public async Task ConfigAsync(NotificationDefaults defaults)
    {
        ArgumentNullException.ThrowIfNull(defaults);
        ObjectDisposedException.ThrowIf(_disposed, this);
        await CallAsync(await ModuleAsync(), "configureNotifications", defaults.ToJson().ToJsonString());
    }

    /// <summary>A button of a card was clicked (called from the browser).</summary>
    [JSInvokable]
    public Task OnNotificationAction(string id, int index) =>
        _open.TryGetValue(id, out var o) && o.Actions is { } actions && index >= 0 && index < actions.Count && actions[index].OnClick is { } click ? click() : Task.CompletedTask;

    /// <summary>A card was clicked (called from the browser).</summary>
    [JSInvokable]
    public Task OnNotificationClick(string id) =>
        _open.TryGetValue(id, out var o) && o.OnClick is { } click ? click() : Task.CompletedTask;

    private static string TypeOf(NotificationOptions options) => options.Type is { } t ? EuiEnum.ToAttribute(t) : "";

    private async Task<IJSObjectReference> ModuleAsync()
    {
        try
        {
            return await (_module ??= js.InvokeAsync<IJSObjectReference>("import", EuiDialogs.ModulePath).AsTask());
        }
        catch
        {
            _module = null; // e.g. called while prerendering: try again next time
            throw;
        }
    }

    private static async Task CallAsync(IJSObjectReference module, string name, string? arg)
    {
        try
        {
            await module.InvokeVoidAsync(name, arg);
        }
        catch (Exception e) when (e is JSDisconnectedException or JSException or OperationCanceledException or ObjectDisposedException)
        {
            // the page is gone (and its notifications with it), or the card closed already
        }
    }

    public async ValueTask DisposeAsync()
    {
        if (_disposed) return;
        _disposed = true;
        _session.Cancel();
        _session.Dispose();
        _open.Clear();
        try
        {
            if (_module is { } task)
            {
                var module = await task;
                await CallAsync(module, "destroyNotifications", null);
                await module.DisposeAsync();
            }
        }
        catch (Exception e) when (e is JSDisconnectedException or JSException or OperationCanceledException or InvalidOperationException)
        {
            // the page is gone, or the module never loaded
        }
        finally
        {
            _self?.Dispose();
        }
    }
}
