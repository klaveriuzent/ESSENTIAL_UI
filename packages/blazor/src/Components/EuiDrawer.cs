using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Drawer (<c>&lt;eui-drawer&gt;</c>): a panel that slides in from a side. Use <c>@bind-Open</c>.
/// <code>
/// &lt;EuiDrawer @bind-Open="open" Title="Vendor details" Size="DrawerSize.Large"&gt;
///     &lt;ExtraContent&gt;&lt;EuiButton Type="ButtonType.Primary"&gt;Edit&lt;/EuiButton&gt;&lt;/ExtraContent&gt;
///     &lt;ChildContent&gt;CV Beta Mandiri, office chairs and printer toner.&lt;/ChildContent&gt;
/// &lt;/EuiDrawer&gt;
/// </code>
/// Who closes it: without callbacks the × / mask / Esc close the drawer by itself. When
/// <see cref="OnClose"/> or <see cref="OpenChanged"/> is bound the element does not close by itself:
/// it calls <see cref="OnClose"/> and then <see cref="OpenChanged"/>(false) (with only
/// <see cref="OnClose"/> the app closes it by setting <see cref="Open"/> to false).
/// When the element closes itself, the component follows (and raises <see cref="OpenChanged"/>). Like
/// any parameter, a one-way <see cref="Open"/> (without <c>@bind-Open</c>) acts only when its value
/// changes: false to true opens the drawer; re-renders of the parent with the same value do not open
/// it again after the user closed it.
/// The overlay renders into &lt;body&gt;: put a form inside the drawer rather than around it.
/// Parts: root, mask, header, close, title, extra, body, footer.
/// </summary>
public sealed class EuiDrawer : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-drawer";

    /// <summary>Shown.</summary>
    [Parameter] public bool Open { get; set; }

    // the Open value of the last parameter set: only a change of it opens or closes the element
    private bool? _lastOpen;

    /// <summary>The drawer asked to open or close: the new value (for <c>@bind-Open</c>).</summary>
    [Parameter] public EventCallback<bool> OpenChanged { get; set; }

    /// <summary>The title text.</summary>
    [Parameter] public string? Title { get; set; }

    /// <summary>Side it slides in from. Default: right.</summary>
    [Parameter] public DrawerPlacement? Placement { get; set; }

    /// <summary>Preset size. Default: <see cref="DrawerSize.Default"/> (378 px).</summary>
    [Parameter] public DrawerSize? Size { get; set; }

    /// <summary>Width (left / right): pixels or a CSS size; wins over <see cref="Size"/>.</summary>
    [Parameter] public string? Width { get; set; }

    /// <summary>Height (top / bottom): pixels or a CSS size; wins over <see cref="Size"/>.</summary>
    [Parameter] public string? Height { get; set; }

    /// <summary>Text right of the title.</summary>
    [Parameter] public string? Extra { get; set; }

    /// <summary>Footer text.</summary>
    [Parameter] public string? Footer { get; set; }

    /// <summary>Shows the × button (default true); false hides it.</summary>
    [Parameter] public bool? Closable { get; set; }

    /// <summary>A built-in icon by name for the × button.</summary>
    [Parameter] public string? CloseIcon { get; set; }

    /// <summary>Shows the dark mask (default true). Without it the page stays usable.</summary>
    [Parameter] public bool? Mask { get; set; }

    /// <summary>A click on the mask closes (default true).</summary>
    [Parameter] public bool? MaskClosable { get; set; }

    /// <summary>Esc closes (default true).</summary>
    [Parameter] public bool? Keyboard { get; set; }

    /// <summary>
    /// The content holds unsaved changes (e.g. an edited form): a click on the mask does nothing, and
    /// × and Esc first ask "Discard changes?"; <see cref="OnClose"/> runs only when the user discards.
    /// </summary>
    [Parameter] public bool Dirty { get; set; }

    /// <summary>Takes the content out of the page while closed.</summary>
    [Parameter] public bool DestroyOnHidden { get; set; }

    /// <summary>Stack order. Default: 1000.</summary>
    [Parameter] public int? ZIndex { get; set; }

    /// <summary>Texts, e.g. <c>{ "close": "Tutup" }</c>.</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <summary>Any title content (rendered as <c>&lt;span slot="title"&gt;</c>).</summary>
    [Parameter] public RenderFragment? TitleContent { get; set; }

    /// <summary>Any content right of the title (rendered as <c>&lt;span slot="extra"&gt;</c>).</summary>
    [Parameter] public RenderFragment? ExtraContent { get; set; }

    /// <summary>Any footer content (rendered as <c>&lt;div slot="footer"&gt;</c>).</summary>
    [Parameter] public RenderFragment? FooterContent { get; set; }

    /// <summary>Any content for the × button (rendered as <c>&lt;span slot="close-icon"&gt;</c>).</summary>
    [Parameter] public RenderFragment? CloseIconContent { get; set; }

    /// <summary>×, mask or Esc. When bound, the element does not close by itself.</summary>
    [Parameter] public EventCallback<DrawerCloseEventArgs> OnClose { get; set; }

    /// <summary>The open or close animation has finished: the open state.</summary>
    [Parameter] public EventCallback<bool> OnAfterOpenChange { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euiclose", "euiopenchange", "euiafteropenchange"];

    /// <inheritdoc />
    protected override IEnumerable<string> PreventDefaultEvents => OnClose.HasDelegate || OpenChanged.HasDelegate ? ["euiclose"] : [];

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
        a.Add("placement", Placement);
        a.Add("size", Size);
        a.AddJson("width", EuiJson.NumberOrText(Width));
        a.AddJson("height", EuiJson.NumberOrText(Height));
        a.Add("extra", Extra);
        a.Add("footer", Footer);
        a.AddState("closable", Closable);
        a.AddJsonString("close-icon", CloseIcon);
        a.AddState("mask", Mask);
        a.AddState("mask-closable", MaskClosable);
        a.AddState("keyboard", Keyboard);
        a.Add("dirty", Dirty);
        a.Add("destroy-on-hidden", DestroyOnHidden);
        a.Add("z-index", ZIndex);
        a.AddJson("locale", Locale);
        if (OnClose.HasDelegate || OpenChanged.HasDelegate) AddHandler(a, "euiclose", HandleClose);
        AddHandler(a, "euiopenchange", HandleOpenChange);
        if (OnAfterOpenChange.HasDelegate)
            AddHandler(a, "euiafteropenchange", e => EuiDetail.Bool(e.Detail, "open") is bool v ? OnAfterOpenChange.InvokeAsync(v) : Task.CompletedTask);
    }

    // the element opened or closed itself: follow it (a later change of Open opens or closes it again)
    private Task HandleOpenChange(EuiEventArgs e)
    {
        if (EuiDetail.Bool(e.Detail, "open") is not bool v) return Task.CompletedTask;
        _open = v;
        return v != Open ? OpenChanged.InvokeAsync(v) : Task.CompletedTask;
    }

    private async Task HandleClose(EuiEventArgs e)
    {
        var trigger = EuiEnum.FromAttribute<DrawerCloseTrigger>(EuiDetail.Str(e.Detail, "trigger")) ?? DrawerCloseTrigger.Close;
        await OnClose.InvokeAsync(new DrawerCloseEventArgs(trigger));
        await OpenChanged.InvokeAsync(false);
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
        builder.AddContent(0, ChildContent);
        AddSlot(builder, 1, "title", TitleContent);
        AddSlot(builder, 2, "extra", ExtraContent);
        AddSlot(builder, 3, "footer", FooterContent, "div");
        AddSlot(builder, 4, "close-icon", CloseIconContent);
    }
}

/// <summary>The drawer was asked to close.</summary>
/// <param name="Trigger">What asked: ×, mask or Esc.</param>
public sealed record DrawerCloseEventArgs(DrawerCloseTrigger Trigger);
