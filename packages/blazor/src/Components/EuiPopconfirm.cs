using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Popconfirm (<c>&lt;eui-popconfirm&gt;</c>): a small confirmation bubble next to the button it wraps, opened by a click.
/// <code>
/// &lt;EuiPopconfirm Title="Delete this draft?" Description="PR-0012 will be removed." OkText="Delete"
///                OkButtonProps="new() { Danger = true }" OnConfirm="DeleteAsync"&gt;
///     &lt;EuiButton Danger&gt;Delete&lt;/EuiButton&gt;
/// &lt;/EuiPopconfirm&gt;
/// @code {
///     async Task DeleteAsync() =&gt; await Api.DeleteDraftAsync("PR-0012");
/// }
/// </code>
/// <see cref="OnConfirm"/> runs on OK with the OK button loading; the bubble closes when it completes
/// (an exception keeps it open and shows the locale's "try again" text, role="alert"; OK can be pressed
/// again). While it runs, Esc and a press outside do not close the bubble. <see cref="OnCancel"/> runs on
/// Cancel, Esc and a press outside. Focus moves to the Cancel button on opening (so Enter never runs the
/// action by accident) and back to the wrapped element on closing. Name the action in
/// <see cref="OkText"/> ("Delete PO-0001"). Like any parameter, a one-way
/// <see cref="Open"/> acts only when its value changes.
/// Parts: root (the bubble), arrow, body, icon, title, description, buttons.
/// </summary>
public sealed class EuiPopconfirm : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-popconfirm";

    /// <summary>The question.</summary>
    [Parameter] public string? Title { get; set; }

    /// <summary>Any title content (rendered as <c>&lt;span slot="title"&gt;</c>).</summary>
    [Parameter] public RenderFragment? TitleContent { get; set; }

    /// <summary>Explanation under the question.</summary>
    [Parameter] public string? Description { get; set; }

    /// <summary>Any description content (rendered as <c>&lt;span slot="description"&gt;</c>).</summary>
    [Parameter] public RenderFragment? DescriptionContent { get; set; }

    /// <summary>Text of the OK button; name the action, e.g. "Delete PO-0001". Default: from the locale.</summary>
    [Parameter] public string? OkText { get; set; }

    /// <summary>Text of the Cancel button. Default: from the locale.</summary>
    [Parameter] public string? CancelText { get; set; }

    /// <summary>Kind of the OK button. Default: primary.</summary>
    [Parameter] public ButtonType? OkType { get; set; }

    /// <summary>Parameters of the OK button (<c>Danger = true</c> also turns the icon red).</summary>
    [Parameter] public ModalButtonProps? OkButtonProps { get; set; }

    /// <summary>Parameters of the Cancel button.</summary>
    [Parameter] public ModalButtonProps? CancelButtonProps { get; set; }

    /// <summary>A built-in icon by name instead of the alert circle.</summary>
    [Parameter] public string? Icon { get; set; }

    /// <summary>No icon.</summary>
    [Parameter] public bool HideIcon { get; set; }

    /// <summary>Any icon content (rendered as <c>&lt;span slot="icon"&gt;</c>).</summary>
    [Parameter] public RenderFragment? IconContent { get; set; }

    /// <summary>Shows the Cancel button (default true).</summary>
    [Parameter] public bool? ShowCancel { get; set; }

    /// <summary>Where the bubble shows. Default: <see cref="TooltipPlacement.Top"/>.</summary>
    [Parameter] public TooltipPlacement? Placement { get; set; }

    /// <summary>Shows the arrow; null keeps the default (true).</summary>
    [Parameter] public bool? Arrow { get; set; }

    /// <summary>A click does not open it.</summary>
    [Parameter] public bool Disabled { get; set; }

    /// <summary>Texts, e.g. <c>{ "okText": "Ya", "cancelText": "Batal" }</c>.</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <summary>Shown.</summary>
    [Parameter] public bool Open { get; set; }

    /// <summary>The bubble opened or closed: the new value (for <c>@bind-Open</c>).</summary>
    [Parameter] public EventCallback<bool> OpenChanged { get; set; }

    /// <summary>OK was pressed. The OK button spins until the task completes, then the bubble closes; an exception keeps it open.</summary>
    [Parameter] public Func<Task>? OnConfirm { get; set; }

    /// <summary>Cancel, Esc or a press outside (the bubble closes).</summary>
    [Parameter] public EventCallback OnCancel { get; set; }

    // the Open value of the last parameter set: only a change of it opens or closes the element
    private bool? _lastOpen;
    // what the element shows (when this component drives it): the app's Open when it changes, else what the element did
    private bool _open;
    // OnConfirm is running
    private bool _loading;
    // the last OnConfirm threw: the bubble shows the "try again" text
    private bool _failed;

    // the element follows this component's state when the app takes part (OK work, or @bind-Open)
    private bool Controlled => OnConfirm is not null || OpenChanged.HasDelegate;

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euiconfirm", "euicancel", "euiopenchange"];

    /// <inheritdoc />
    protected override IEnumerable<string> PreventDefaultEvents => OnConfirm is not null ? ["euiconfirm"] : [];

    /// <inheritdoc />
    protected override void OnParametersSet()
    {
        if (_lastOpen != Open) _open = Open;
        _lastOpen = Open;
    }

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        a.Add("title", Title);
        a.Add("description", Description);
        a.Add("ok-text", OkText);
        a.Add("cancel-text", CancelText);
        a.Add("ok-type", OkType);
        var ok = OkButtonProps?.ToJson();
        if (_loading) (ok ??= new JsonObject())["loading"] = true;
        a.AddJson("ok-button-props", ok);
        a.AddJson("cancel-button-props", CancelButtonProps?.ToJson());
        if (HideIcon) a.AddRaw("icon", "false");
        else a.AddJsonString("icon", Icon);
        a.AddState("show-cancel", ShowCancel);
        a.Add("placement", Placement);
        a.AddState("arrow", Arrow);
        a.Add("disabled", Disabled);
        a.AddJson("locale", Locale);
        if (_failed) a.AddRaw("error", "true");
        if (Controlled) a.AddState("open", _open);
        else a.Add("open", Open);
        if (Controlled) AddHandler(a, "euiopenchange", HandleOpenChange);
        if (OnConfirm is not null) AddHandler(a, "euiconfirm", HandleConfirm);
        if (OnCancel.HasDelegate) AddHandler(a, "euicancel", _ => OnCancel.InvokeAsync());
    }

    // the element asked to open or close: follow it
    private Task HandleOpenChange(EuiEventArgs e)
    {
        if (EuiDetail.Bool(e.Detail, "open") is not bool v) return Task.CompletedTask;
        _open = v;
        if (v) _failed = false;
        return v != Open ? OpenChanged.InvokeAsync(v) : Task.CompletedTask;
    }

    private async Task HandleConfirm(EuiEventArgs e)
    {
        if (OnConfirm is null || _loading) return;
        _loading = true;
        _failed = false;
        StateHasChanged();
        try
        {
            await OnConfirm();
            _open = false;
        }
        catch (Exception)
        {
            // the bubble stays open and says so; OK can be pressed again
            _failed = true;
            return;
        }
        finally
        {
            _loading = false;
        }
        if (Open) await OpenChanged.InvokeAsync(false);
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
        builder.AddContent(0, ChildContent);
        AddSlot(builder, 1, "title", TitleContent);
        AddSlot(builder, 2, "description", DescriptionContent);
        AddSlot(builder, 3, "icon", IconContent);
    }
}
