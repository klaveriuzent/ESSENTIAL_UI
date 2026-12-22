using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;

namespace EssentialUI.Blazor;

/// <summary>
/// Light / dark mode of the whole page (the <c>dark</c> class on <c>&lt;html&gt;</c>), switched with an
/// animation: the new look spreads in a circle from the button that was pressed. Registered by
/// <see cref="EuiServiceCollectionExtensions.AddEssentialUI"/>; inject it:
/// <code>
/// @inject IEuiDarkMode DarkMode
/// &lt;button @ref="toggle" @onclick="Toggle"&gt;Dark mode&lt;/button&gt;
/// @code {
///     ElementReference toggle;
///     async Task Toggle() =&gt; await DarkMode.SetAsync(!await DarkMode.IsDarkAsync(), toggle);
/// }
/// </code>
/// Browsers without view transitions, and the system "reduce motion" setting, switch at once. It runs in
/// the browser through JavaScript, so it works in interactive render modes only.
/// </summary>
public interface IEuiDarkMode
{
    /// <summary>Whether the page is in dark mode now.</summary>
    Task<bool> IsDarkAsync();

    /// <summary>
    /// Turns dark mode on or off; the circle starts from <paramref name="from"/> (e.g. the switch button),
    /// or the middle of the window. Completes when the animation has ended.
    /// </summary>
    Task SetAsync(bool dark, ElementReference? from = null);
}

/// <summary><see cref="IEuiDarkMode"/> over the library's JavaScript module.</summary>
internal sealed class EuiDarkMode(IJSRuntime js) : IEuiDarkMode, IAsyncDisposable
{
    private Task<IJSObjectReference>? _module;

    public async Task<bool> IsDarkAsync() => await (await ModuleAsync()).InvokeAsync<bool>("isDarkMode");

    public async Task SetAsync(bool dark, ElementReference? from = null) =>
        await (await ModuleAsync()).InvokeVoidAsync("setDarkMode", dark, from);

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

    public async ValueTask DisposeAsync()
    {
        if (_module is not { } task) return;
        try
        {
            await (await task).DisposeAsync();
        }
        catch (Exception e) when (e is JSDisconnectedException or JSException or OperationCanceledException or InvalidOperationException)
        {
            // the page is gone already
        }
    }
}
