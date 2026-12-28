using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Alert (<c>&lt;eui-alert&gt;</c>): a message box with an optional description, action and × button.
/// <code>
/// &lt;EuiAlert Type="AlertType.Success" Message="Purchase order sent to PT Alfa Jaya" ShowIcon /&gt;
/// &lt;EuiAlert Type="AlertType.Warning" Message="Budget almost used up" Closable&gt;
///     &lt;DescriptionContent&gt;Office chairs: &lt;b&gt;92%&lt;/b&gt; of the yearly budget.&lt;/DescriptionContent&gt;
///     &lt;Action&gt;&lt;EuiButton Size="EuiSize.Small"&gt;Details&lt;/EuiButton&gt;&lt;/Action&gt;
/// &lt;/EuiAlert&gt;
/// </code>
/// Closing: without <see cref="OnClose"/> the × makes the alert shrink away by itself and
/// <see cref="OnAfterClose"/> fires after the animation. With <see cref="OnClose"/> bound the element
/// keeps the alert and the app hides it (e.g. <c>@if (showAlert)</c>).
/// Parts: root, box, icon, content, message, description, action, close.
/// </summary>
public sealed class EuiAlert : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-alert";

    /// <summary>Kind. Default: info (warning for a <see cref="Banner"/>).</summary>
    [Parameter] public AlertType? Type { get; set; }

    /// <summary>The message text.</summary>
    [Parameter] public string? Message { get; set; }

    /// <summary>The description text under the message.</summary>
    [Parameter] public string? Description { get; set; }

    /// <summary>Shows the type's icon; null keeps the default (on). A hidden type prefix ("Warning:") is read before the message either way.</summary>
    [Parameter] public bool? ShowIcon { get; set; }

    /// <summary>A built-in icon by name instead of the type's icon.</summary>
    [Parameter] public string? Icon { get; set; }

    /// <summary>Shows a × button.</summary>
    [Parameter] public bool Closable { get; set; }

    /// <summary>A built-in icon by name for the × button; <c>false</c> hides it even when closable.</summary>
    [Parameter] public string? CloseIcon { get; set; }

    /// <summary>Full-width bar at the top of a page, without border radius.</summary>
    [Parameter] public bool Banner { get; set; }

    /// <summary>Look.</summary>
    [Parameter] public AlertVariant? Variant { get; set; }

    /// <summary>ARIA role of the message box. Null: <c>alert</c> for errors, <c>status</c> otherwise; an empty string: no role (a note that is part of the page from the start).</summary>
    [Parameter] public string? Role { get; set; }

    /// <summary>CSS selector of the element that gets the keyboard focus after the × closes the alert, or <c>false</c> to leave the focus alone. Default: the next focusable element.</summary>
    [Parameter] public string? ReturnFocus { get; set; }

    /// <summary>Texts, e.g. <c>{ "close": "Tutup pesan", "error": "Galat:" }</c>.</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <summary>Any message content (rendered as <c>&lt;span slot="message"&gt;</c>). Plain <see cref="EuiComponentBase.ChildContent"/> also goes to the message.</summary>
    [Parameter] public RenderFragment? MessageContent { get; set; }

    /// <summary>Any description content (rendered as <c>&lt;span slot="description"&gt;</c>).</summary>
    [Parameter] public RenderFragment? DescriptionContent { get; set; }

    /// <summary>Content on the end side, e.g. a button (rendered as <c>&lt;span slot="action"&gt;</c>).</summary>
    [Parameter] public RenderFragment? Action { get; set; }

    /// <summary>Any icon content (rendered as <c>&lt;span slot="icon"&gt;</c>).</summary>
    [Parameter] public RenderFragment? IconContent { get; set; }

    /// <summary>Any content for the × button (rendered as <c>&lt;span slot="close-icon"&gt;</c>).</summary>
    [Parameter] public RenderFragment? CloseIconContent { get; set; }

    /// <summary>The × was pressed. When bound, the alert stays and the app hides it.</summary>
    [Parameter] public EventCallback OnClose { get; set; }

    /// <summary>The close animation has finished (only when the alert closed itself, i.e. <see cref="OnClose"/> is not bound).</summary>
    [Parameter] public EventCallback OnAfterClose { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euiclose", "euiafterclose"];

    /// <inheritdoc />
    protected override IEnumerable<string> PreventDefaultEvents => OnClose.HasDelegate ? ["euiclose"] : [];

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        a.Add("type", Type);
        a.Add("message", Message);
        a.Add("description", Description);
        a.AddState("show-icon", ShowIcon);
        a.Add("icon", Icon);
        a.Add("closable", Closable);
        a.Add("close-icon", CloseIcon);
        a.Add("banner", Banner);
        a.Add("variant", Variant);
        a.AddRaw("role", Role);
        a.Add("return-focus", ReturnFocus);
        a.AddJson("locale", Locale);
        if (OnClose.HasDelegate) AddHandler(a, "euiclose", _ => OnClose.InvokeAsync());
        if (OnAfterClose.HasDelegate) AddHandler(a, "euiafterclose", _ => OnAfterClose.InvokeAsync());
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
        builder.AddContent(0, ChildContent);
        AddSlot(builder, 1, "message", MessageContent);
        AddSlot(builder, 2, "description", DescriptionContent);
        AddSlot(builder, 3, "action", Action);
        AddSlot(builder, 4, "icon", IconContent);
        AddSlot(builder, 5, "close-icon", CloseIconContent);
    }
}
