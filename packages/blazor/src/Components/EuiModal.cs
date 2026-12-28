using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Modal dialog (<c>&lt;eui-modal&gt;</c>). Use <c>@bind-Open</c>; for an OK that saves, bind
/// <see cref="OnOk"/>, set <see cref="ConfirmLoading"/> while saving and then close.
/// <code>
/// &lt;EuiModal @bind-Open="open" Title="Approve request" OkText="Approve" OnOk="Approve" ConfirmLoading="saving"&gt;
///     Approve purchase request PR-0012 for office chairs?
/// &lt;/EuiModal&gt;
/// @code {
///     bool open, saving;
///     async Task Approve()
///     {
///         saving = true;
///         await Api.ApproveAsync("PR-0012");
///         saving = false;
///         open = false;
///     }
/// }
/// </code>
/// Who closes it: the element closes by itself on OK / Cancel / × / mask / Esc only when no callback
/// is bound. When <see cref="OnOk"/> is bound, OK only calls it (the app closes the modal); when only
/// <see cref="OpenChanged"/> is bound, OK closes through it. When <see cref="OnCancel"/> or
/// <see cref="OpenChanged"/> is bound, a cancel calls <see cref="OnCancel"/> and then
/// <see cref="OpenChanged"/>(false); with only <see cref="OnCancel"/> the app closes it.
/// When the element closes itself, the component follows (and raises <see cref="OpenChanged"/>). Like
/// any parameter, a one-way <see cref="Open"/> (without <c>@bind-Open</c>) acts only when its value
/// changes: false to true opens the modal; re-renders of the parent with the same value do not open
/// it again after the user closed it.
/// The overlay renders into &lt;body&gt;: content inside an open modal is no longer inside a
/// surrounding &lt;form&gt;; put the form inside the modal (or give fields a <c>form</c> attribute).
/// Parts: root, mask, wrapper, header, title, close, body, footer.
/// </summary>
public sealed class EuiModal : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-modal";

    /// <summary>Shown.</summary>
    [Parameter] public bool Open { get; set; }

    // the Open value of the last parameter set: only a change of it opens or closes the element
    private bool? _lastOpen;

    /// <summary>The modal asked to open or close (OK, cancel, ×, mask, Esc): the new value (for <c>@bind-Open</c>).</summary>
    [Parameter] public EventCallback<bool> OpenChanged { get; set; }

    /// <summary>The title text.</summary>
    [Parameter] public string? Title { get; set; }

    /// <summary>Text of the OK button. Default: from the locale.</summary>
    [Parameter] public string? OkText { get; set; }

    /// <summary>Text of the Cancel button. Default: from the locale.</summary>
    [Parameter] public string? CancelText { get; set; }

    /// <summary>Kind of the OK button. Default: primary.</summary>
    [Parameter] public ButtonType? OkType { get; set; }

    /// <summary>Spinner on the OK button while the app saves.</summary>
    [Parameter] public bool ConfirmLoading { get; set; }

    /// <summary>A text footer instead of the OK / Cancel buttons.</summary>
    [Parameter] public string? Footer { get; set; }

    /// <summary>No footer at all.</summary>
    [Parameter] public bool HideFooter { get; set; }

    /// <summary>Width: pixels (<c>640</c>) or a CSS size (<c>80%</c>). Default: 520.</summary>
    [Parameter] public string? Width { get; set; }

    /// <summary>Centered vertically.</summary>
    [Parameter] public bool Centered { get; set; }

    /// <summary>Shows the × button (default true); false hides it.</summary>
    [Parameter] public bool? Closable { get; set; }

    /// <summary>A built-in icon by name for the × button.</summary>
    [Parameter] public string? CloseIcon { get; set; }

    /// <summary>Shows the dark mask (default true).</summary>
    [Parameter] public bool? Mask { get; set; }

    /// <summary>A click on the mask cancels (default true).</summary>
    [Parameter] public bool? MaskClosable { get; set; }

    /// <summary>Esc cancels (default true).</summary>
    [Parameter] public bool? Keyboard { get; set; }

    /// <summary>
    /// The content holds unsaved changes (e.g. an edited form): a click on the mask does nothing, and
    /// Cancel, × and Esc first ask "Discard changes?"; <see cref="OnCancel"/> runs only when the user discards.
    /// </summary>
    [Parameter] public bool Dirty { get; set; }

    /// <summary>Takes the content out of the page while closed.</summary>
    [Parameter] public bool DestroyOnHidden { get; set; }

    /// <summary>Parameters of the OK button.</summary>
    [Parameter] public ModalButtonProps? OkButtonProps { get; set; }

    /// <summary>Parameters of the Cancel button.</summary>
    [Parameter] public ModalButtonProps? CancelButtonProps { get; set; }

    /// <summary>Stack order. Default: 1000.</summary>
    [Parameter] public int? ZIndex { get; set; }

    /// <summary>Layout. Default: <see cref="ModalVariant.Sectioned"/>.</summary>
    [Parameter] public ModalVariant? Variant { get; set; }

    /// <summary>Texts, e.g. <c>{ "okText": "Simpan", "cancelText": "Batal", "close": "Tutup" }</c>.</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <summary>Any title content (rendered as <c>&lt;span slot="title"&gt;</c>).</summary>
    [Parameter] public RenderFragment? TitleContent { get; set; }

    /// <summary>Any footer content instead of the buttons (rendered as <c>&lt;div slot="footer"&gt;</c>).</summary>
    [Parameter] public RenderFragment? FooterContent { get; set; }

    /// <summary>Any content for the × button (rendered as <c>&lt;span slot="close-icon"&gt;</c>).</summary>
    [Parameter] public RenderFragment? CloseIconContent { get; set; }

    /// <summary>The OK button was pressed. When bound, the modal stays open until the app closes it.</summary>
    [Parameter] public EventCallback OnOk { get; set; }

    /// <summary>Cancel, ×, mask or Esc. When bound, the element does not close by itself.</summary>
    [Parameter] public EventCallback<ModalCancelEventArgs> OnCancel { get; set; }

    /// <summary>The close animation has finished.</summary>
    [Parameter] public EventCallback OnAfterClose { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euiok", "euicancel", "euiopenchange", "euiafterclose"];

    /// <inheritdoc />
    protected override IEnumerable<string> PreventDefaultEvents
    {
        get
        {
            if (OnOk.HasDelegate || OpenChanged.HasDelegate) yield return "euiok";
            if (OnCancel.HasDelegate || OpenChanged.HasDelegate) yield return "euicancel";
        }
    }

    // what the element shows: the app's Open when it changes, else what the element did itself
    private bool _open;

    /// <inheritdoc />
    protected override void OnParametersSet()
    {
        if (_lastOpen != Open) _open = Open;
        _lastOpen = Open;
    }

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        a.Add("open", _open);
        a.Add("title", Title);
        a.Add("ok-text", OkText);
        a.Add("cancel-text", CancelText);
        a.Add("ok-type", OkType);
        a.Add("confirm-loading", ConfirmLoading);
        if (HideFooter) a.AddRaw("footer", "null");
        else a.AddJsonString("footer", Footer);
        a.AddJson("width", EuiJson.NumberOrText(Width));
        a.Add("centered", Centered);
        a.AddState("closable", Closable);
        a.AddJsonString("close-icon", CloseIcon);
        a.AddState("mask", Mask);
        a.AddState("mask-closable", MaskClosable);
        a.AddState("keyboard", Keyboard);
        a.Add("dirty", Dirty);
        a.Add("destroy-on-hidden", DestroyOnHidden);
        a.AddJson("ok-button-props", OkButtonProps?.ToJson());
        a.AddJson("cancel-button-props", CancelButtonProps?.ToJson());
        a.Add("z-index", ZIndex);
        a.Add("variant", Variant);
        a.AddJson("locale", Locale);
        if (OnOk.HasDelegate || OpenChanged.HasDelegate) AddHandler(a, "euiok", HandleOk);
        if (OnCancel.HasDelegate || OpenChanged.HasDelegate) AddHandler(a, "euicancel", HandleCancel);
        AddHandler(a, "euiopenchange", HandleOpenChange);
        if (OnAfterClose.HasDelegate) AddHandler(a, "euiafterclose", _ => OnAfterClose.InvokeAsync());
    }

    // the element opened or closed itself: follow it (a later change of Open opens or closes it again)
    private Task HandleOpenChange(EuiEventArgs e)
    {
        if (EuiDetail.Bool(e.Detail, "open") is not bool v) return Task.CompletedTask;
        _open = v;
        return v != Open ? OpenChanged.InvokeAsync(v) : Task.CompletedTask;
    }

    private Task HandleOk(EuiEventArgs e) => OnOk.HasDelegate ? OnOk.InvokeAsync() : OpenChanged.InvokeAsync(false);

    private async Task HandleCancel(EuiEventArgs e)
    {
        var trigger = EuiEnum.FromAttribute<ModalCancelTrigger>(EuiDetail.Str(e.Detail, "trigger")) ?? ModalCancelTrigger.Cancel;
        await OnCancel.InvokeAsync(new ModalCancelEventArgs(trigger));
        await OpenChanged.InvokeAsync(false);
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
        builder.AddContent(0, ChildContent);
        AddSlot(builder, 1, "title", TitleContent);
        AddSlot(builder, 2, "footer", FooterContent, "div");
        AddSlot(builder, 3, "close-icon", CloseIconContent);
    }
}

/// <summary>Parameters of a modal's OK or Cancel button.</summary>
public sealed record ModalButtonProps
{
    /// <summary>Kind of button.</summary>
    public ButtonType? Type { get; init; }
    /// <summary>Red version.</summary>
    public bool Danger { get; init; }
    /// <summary>Disabled.</summary>
    public bool Disabled { get; init; }
    /// <summary>A built-in icon by name.</summary>
    public string? Icon { get; init; }
    /// <summary>Extra classes.</summary>
    public string? Class { get; init; }

    /// <summary>The parameters as the JSON the element reads.</summary>
    public JsonObject ToJson()
    {
        var o = new JsonObject();
        if (Type is ButtonType t) o["type"] = EuiEnum.ToAttribute(t);
        if (Danger) o["danger"] = true;
        if (Disabled) o["disabled"] = true;
        if (Icon is not null) o["icon"] = Icon;
        if (Class is not null) o["className"] = Class;
        return o;
    }
}

/// <summary>The modal was asked to close without OK.</summary>
/// <param name="Trigger">What asked: Cancel button, ×, mask or Esc.</param>
public sealed record ModalCancelEventArgs(ModalCancelTrigger Trigger);
