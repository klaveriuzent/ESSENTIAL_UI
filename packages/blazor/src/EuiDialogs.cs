using System.Collections.Concurrent;
using System.Text.Json.Nodes;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.JSInterop;

namespace EssentialUI.Blazor;

/// <summary>
/// Confirm and message dialogs opened from code, awaited for the answer. Register it once with
/// <see cref="EuiServiceCollectionExtensions.AddEssentialUI"/>, then inject it:
/// <code>
/// // Program.cs
/// builder.Services.AddEssentialUI();
///
/// @inject IEuiDialogs Dialogs
/// async Task Delete()
/// {
///     if (!await Dialogs.ConfirmAsync("Delete PR-0012?", "The request and its items are removed.")) return;
///     await Api.DeleteAsync("PR-0012");
///     await Dialogs.SuccessAsync("Deleted");
/// }
/// </code>
/// It runs in the browser through JavaScript, so it works in interactive render modes only (not
/// while prerendering or on static pages). Texts are shown as text, never as HTML.
/// </summary>
public interface IEuiDialogs
{
    /// <summary>
    /// Opens a dialog and waits until it closes: true for OK, false for Cancel or Esc (Esc is OK when
    /// the dialog has no Cancel button). Cancelling <paramref name="cancellationToken"/> closes the
    /// dialog and throws <see cref="OperationCanceledException"/>.
    /// </summary>
    Task<bool> ShowAsync(DialogType type, DialogOptions options, CancellationToken cancellationToken = default);
}

/// <summary>Texts and look of a dialog of <see cref="IEuiDialogs"/>.</summary>
public sealed record DialogOptions
{
    /// <summary>The title.</summary>
    public string? Title { get; init; }
    /// <summary>The text under the title.</summary>
    public string? Content { get; init; }
    /// <summary>A built-in icon by name instead of the type's icon.</summary>
    public string? Icon { get; init; }
    /// <summary>Text of the OK button. Default: from the locale.</summary>
    public string? OkText { get; init; }
    /// <summary>Text of the Cancel button. Default: from the locale.</summary>
    public string? CancelText { get; init; }
    /// <summary>Kind of the OK button. Default: primary.</summary>
    public ButtonType? OkType { get; init; }
    /// <summary>A red OK button (e.g. for deleting).</summary>
    public bool OkDanger { get; init; }
    /// <summary>Also a Cancel button (info, success, warning and error have OK only).</summary>
    public bool OkCancel { get; init; }
    /// <summary>Width: pixels (<c>480</c>) or a CSS size. Default: 416.</summary>
    public string? Width { get; init; }
    /// <summary>Layout.</summary>
    public ModalVariant? Variant { get; init; }
    /// <summary>Esc closes (default true).</summary>
    public bool? Keyboard { get; init; }
    /// <summary>Classes on the dialog.</summary>
    public string? Class { get; init; }

    /// <summary>The options as the JSON the dialog function reads.</summary>
    public JsonObject ToJson()
    {
        var o = new JsonObject();
        if (Title is not null) o["title"] = Title;
        if (Content is not null) o["content"] = Content;
        if (Icon is not null) o["icon"] = Icon;
        if (OkText is not null) o["okText"] = OkText;
        if (CancelText is not null) o["cancelText"] = CancelText;
        if (OkType is ButtonType t) o["okType"] = EuiEnum.ToAttribute(t);
        if (OkDanger) o["okButtonDanger"] = true;
        if (OkCancel) o["okCancel"] = true;
        if (EuiJson.NumberOrText(Width) is { } w) o["width"] = w;
        if (Variant is ModalVariant v) o["variant"] = EuiEnum.ToAttribute(v);
        if (Keyboard is bool k) o["keyboard"] = k;
        if (Class is not null) o["className"] = Class;
        return o;
    }
}

/// <summary>Short forms of <see cref="IEuiDialogs.ShowAsync"/>.</summary>
public static class EuiDialogsExtensions
{
    /// <summary>A question with OK and Cancel: true for OK.</summary>
    public static Task<bool> ConfirmAsync(this IEuiDialogs dialogs, string title, string? content = null, CancellationToken cancellationToken = default) =>
        dialogs.ShowAsync(DialogType.Confirm, new() { Title = title, Content = content }, cancellationToken);

    /// <summary>Information with OK; completes when it closes.</summary>
    public static Task<bool> InfoAsync(this IEuiDialogs dialogs, string title, string? content = null, CancellationToken cancellationToken = default) =>
        dialogs.ShowAsync(DialogType.Info, new() { Title = title, Content = content }, cancellationToken);

    /// <summary>A success message with OK; completes when it closes.</summary>
    public static Task<bool> SuccessAsync(this IEuiDialogs dialogs, string title, string? content = null, CancellationToken cancellationToken = default) =>
        dialogs.ShowAsync(DialogType.Success, new() { Title = title, Content = content }, cancellationToken);

    /// <summary>A warning with OK; completes when it closes.</summary>
    public static Task<bool> WarningAsync(this IEuiDialogs dialogs, string title, string? content = null, CancellationToken cancellationToken = default) =>
        dialogs.ShowAsync(DialogType.Warning, new() { Title = title, Content = content }, cancellationToken);

    /// <summary>An error message with OK; completes when it closes.</summary>
    public static Task<bool> ErrorAsync(this IEuiDialogs dialogs, string title, string? content = null, CancellationToken cancellationToken = default) =>
        dialogs.ShowAsync(DialogType.Error, new() { Title = title, Content = content }, cancellationToken);
}

/// <summary>Registers the ESSENTIAL UI services.</summary>
public static class EuiServiceCollectionExtensions
{
    /// <summary>Adds <see cref="IEuiDialogs"/>, <see cref="IEuiMessages"/>, <see cref="IEuiNotifications"/> and <see cref="IEuiDarkMode"/> (one per user session: a circuit, or the WebAssembly app).</summary>
    public static IServiceCollection AddEssentialUI(this IServiceCollection services)
    {
        services.TryAddScoped<IEuiDialogs, EuiDialogs>();
        services.TryAddScoped<IEuiMessages, EuiMessages>();
        services.TryAddScoped<IEuiNotifications, EuiNotifications>();
        services.TryAddScoped<IEuiDarkMode, EuiDarkMode>();
        return services;
    }
}

/// <summary>
/// <see cref="IEuiDialogs"/> over the element's dialog functions, called through the library's
/// JavaScript module. Disposing it (the end of the session) closes the dialogs it still has open.
/// </summary>
internal sealed class EuiDialogs(IJSRuntime js) : IEuiDialogs, IAsyncDisposable
{
    internal const string ModulePath = "./_content/Klaveriuzent.EssentialUI.Blazor/Klaveriuzent.EssentialUI.Blazor.lib.module.js";

    private readonly ConcurrentDictionary<string, byte> _open = new(StringComparer.Ordinal);
    private Task<IJSObjectReference>? _module;
    private bool _disposed;

    public async Task<bool> ShowAsync(DialogType type, DialogOptions options, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(options);
        ObjectDisposedException.ThrowIf(_disposed, this);
        cancellationToken.ThrowIfCancellationRequested();
        var module = await ModuleAsync();
        var id = Guid.NewGuid().ToString("N");
        _open[id] = 0;
        try
        {
            await using var closeOnCancel = cancellationToken.Register(() => _ = CloseAsync(module, id));
            // the token also turns off the default interop timeout: the user may take their time
            var ok = await module.InvokeAsync<bool>("openDialog", cancellationToken, id, EuiEnum.ToAttribute(type), options.ToJson().ToJsonString());
            cancellationToken.ThrowIfCancellationRequested(); // closed by the cancel itself
            return ok;
        }
        finally
        {
            _open.TryRemove(id, out _);
        }
    }

    private async Task<IJSObjectReference> ModuleAsync()
    {
        try
        {
            return await (_module ??= js.InvokeAsync<IJSObjectReference>("import", ModulePath).AsTask());
        }
        catch
        {
            _module = null; // e.g. called while prerendering: try again next time
            throw;
        }
    }

    private static async Task CloseAsync(IJSObjectReference module, string id)
    {
        try
        {
            await module.InvokeVoidAsync("closeDialog", id);
        }
        catch (Exception e) when (e is JSDisconnectedException or JSException or OperationCanceledException or ObjectDisposedException)
        {
            // the page is gone (and its dialogs with it), or the dialog closed already
        }
    }

    public async ValueTask DisposeAsync()
    {
        if (_disposed) return;
        _disposed = true;
        if (_module is not { } task) return;
        try
        {
            var module = await task;
            foreach (var id in _open.Keys) await CloseAsync(module, id);
            await module.DisposeAsync();
        }
        catch (Exception e) when (e is JSDisconnectedException or JSException or OperationCanceledException or InvalidOperationException)
        {
            // the page is gone, or the module never loaded
        }
    }
}
