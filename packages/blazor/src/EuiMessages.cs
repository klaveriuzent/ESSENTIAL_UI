using System.Text.Json.Nodes;
using Microsoft.JSInterop;

namespace EssentialUI.Blazor;

/// <summary>
/// Short messages at the top of the page (the Web Components' <c>message</c> functions): they close by
/// themselves after a reading time and hold while pointed at or focused; errors stay until closed. Each
/// has a close button, Escape inside it closes it and F8 moves focus to the newest one. Registered by <see cref="EuiServiceCollectionExtensions.AddEssentialUI"/>; inject it:
/// <code>
/// @inject IEuiMessages Messages
/// async Task Save()
/// {
///     var saving = await Messages.LoadingAsync("Saving...", duration: 0);
///     await Api.SaveAsync();
///     await saving.CloseAsync();
///     await Messages.SuccessAsync("Purchase order sent");
/// }
/// </code>
/// It runs in the browser through JavaScript, so it works in interactive render modes only (not
/// while prerendering or on static pages). Content is shown as text, never as HTML.
/// </summary>
public interface IEuiMessages
{
    /// <summary>
    /// Shows a message (a message with the same <see cref="MessageOptions.Key"/> is updated in place)
    /// and returns its handle once it is on its way.
    /// </summary>
    Task<EuiMessageHandle> ShowAsync(MessageType type, MessageOptions options);

    /// <summary>Closes every message, or the one with <paramref name="key"/>.</summary>
    Task DestroyAsync(string? key = null);
}

/// <summary>Content and timing of a message of <see cref="IEuiMessages"/>.</summary>
public sealed record MessageOptions
{
    /// <summary>The text.</summary>
    public string? Content { get; init; }
    /// <summary>
    /// Seconds before it closes; 0 keeps it open until closed. Default: long enough to read the text
    /// (at least 10); an error stays until closed.
    /// </summary>
    public double? Duration { get; init; }
    /// <summary>A message with the same key is updated in place (e.g. "Saving..." becomes "Saved").</summary>
    public string? Key { get; init; }
    /// <summary>Classes on the message.</summary>
    public string? Class { get; init; }

    /// <summary>The options as the JSON the message functions read.</summary>
    public JsonObject ToJson()
    {
        var o = new JsonObject();
        if (Content is not null) o["content"] = Content;
        if (Duration is double d) o["duration"] = d;
        if (Key is not null) o["key"] = Key;
        if (Class is not null) o["className"] = Class;
        return o;
    }
}

/// <summary>A shown message: close it early, or wait until it has closed.</summary>
public sealed class EuiMessageHandle
{
    private readonly Func<Task> _close;

    internal EuiMessageHandle(string id, Task<bool> closed, Func<Task> close)
    {
        Id = id;
        Closed = closed;
        _close = close;
    }

    /// <summary>The message's id in the browser.</summary>
    public string Id { get; }

    /// <summary>Completes (true) when the message has closed; cancelled when the session ends first.</summary>
    public Task<bool> Closed { get; }

    /// <summary>Closes the message now.</summary>
    public Task CloseAsync() => _close();
}

/// <summary>Short forms of <see cref="IEuiMessages.ShowAsync"/>.</summary>
public static class EuiMessagesExtensions
{
    /// <summary>A green check message.</summary>
    public static Task<EuiMessageHandle> SuccessAsync(this IEuiMessages messages, string content, double? duration = null) =>
        messages.ShowAsync(MessageType.Success, new() { Content = content, Duration = duration });

    /// <summary>A blue info message.</summary>
    public static Task<EuiMessageHandle> InfoAsync(this IEuiMessages messages, string content, double? duration = null) =>
        messages.ShowAsync(MessageType.Info, new() { Content = content, Duration = duration });

    /// <summary>A yellow warning message.</summary>
    public static Task<EuiMessageHandle> WarningAsync(this IEuiMessages messages, string content, double? duration = null) =>
        messages.ShowAsync(MessageType.Warning, new() { Content = content, Duration = duration });

    /// <summary>A red error message.</summary>
    public static Task<EuiMessageHandle> ErrorAsync(this IEuiMessages messages, string content, double? duration = null) =>
        messages.ShowAsync(MessageType.Error, new() { Content = content, Duration = duration });

    /// <summary>A spinner message; pass duration 0 and close it with the handle.</summary>
    public static Task<EuiMessageHandle> LoadingAsync(this IEuiMessages messages, string content, double? duration = null) =>
        messages.ShowAsync(MessageType.Loading, new() { Content = content, Duration = duration });
}

/// <summary>
/// <see cref="IEuiMessages"/> over the element's message functions, called through the library's
/// JavaScript module. Disposing it (the end of the session) closes the messages it still shows.
/// </summary>
internal sealed class EuiMessages(IJSRuntime js) : IEuiMessages, IAsyncDisposable
{
    // ends the pending "closed" calls at the end of the session; also turns off the interop timeout,
    // since a message with duration 0 may stay for long
    private readonly CancellationTokenSource _session = new();
    private Task<IJSObjectReference>? _module;
    private bool _disposed;

    public async Task<EuiMessageHandle> ShowAsync(MessageType type, MessageOptions options)
    {
        ArgumentNullException.ThrowIfNull(options);
        ObjectDisposedException.ThrowIf(_disposed, this);
        var module = await ModuleAsync();
        var id = Guid.NewGuid().ToString("N");
        var closed = module.InvokeAsync<bool>("openMessage", _session.Token, id, EuiEnum.ToAttribute(type), options.ToJson().ToJsonString()).AsTask();
        return new EuiMessageHandle(id, closed, () => CallAsync(module, "closeMessage", id));
    }

    public async Task DestroyAsync(string? key = null)
    {
        ObjectDisposedException.ThrowIf(_disposed, this);
        await CallAsync(await ModuleAsync(), "destroyMessages", key);
    }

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
            // the page is gone (and its messages with it), or the message closed already
        }
    }

    public async ValueTask DisposeAsync()
    {
        if (_disposed) return;
        _disposed = true;
        _session.Cancel();
        _session.Dispose();
        if (_module is not { } task) return;
        try
        {
            var module = await task;
            await CallAsync(module, "destroyMessages", null);
            await module.DisposeAsync();
        }
        catch (Exception e) when (e is JSDisconnectedException or JSException or OperationCanceledException or InvalidOperationException)
        {
            // the page is gone, or the module never loaded
        }
    }
}
