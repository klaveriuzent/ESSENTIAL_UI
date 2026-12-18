using System.Linq.Expressions;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Forms;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Shared parameters of the text fields (<see cref="EuiInput"/>, <see cref="EuiInputPassword"/>,
/// <see cref="EuiInputSearch"/>, <see cref="EuiTextarea"/>). The native field inside carries
/// name / value / required / ..., so a plain form post sends the text and native validation works.
/// <para>
/// <c>@bind-Value</c> updates on every keystroke by default (the element's <c>input</c> event, like
/// <c>@bind:event="oninput"</c>); set <see cref="BindOn"/> to <see cref="FieldBindEvent.Change"/> to
/// update when the value is committed (blur after editing, or clear). Echoes of what the user typed
/// do not overwrite newer typing while a server round trip is under way; a different value set by the
/// app (e.g. clearing the field) replaces the text.
/// </para>
/// <para>
/// Inside an <c>EditForm</c>, <c>@bind-Value</c> also names the field: a change validates it, and
/// while it has validation messages the field shows <c>status="error"</c> (the inner input gets
/// <c>aria-invalid</c>).
/// </para>
/// </summary>
public abstract class EuiFieldBase : EuiComponentBase, IDisposable
{
    // values the element reported that the app has not yet sent back (oldest first)
    private readonly List<string> _pending = [];
    private readonly EuiFieldValidation _validation;

    /// <summary>Creates the field.</summary>
    protected EuiFieldBase() => _validation = new(() => _ = InvokeAsync(StateHasChanged));

    /// <summary>The text.</summary>
    [Parameter] public string? Value { get; set; }

    /// <summary>The text changed (per <see cref="BindOn"/>): the new text (for <c>@bind-Value</c>).</summary>
    [Parameter] public EventCallback<string> ValueChanged { get; set; }

    /// <summary>The bound field (set by <c>@bind-Value</c>), for validation inside an <c>EditForm</c>.</summary>
    [Parameter] public Expression<Func<string?>>? ValueExpression { get; set; }

    [CascadingParameter] private EditContext? CascadedEditContext { get; set; }

    /// <summary>When <see cref="ValueChanged"/> fires. Default: <see cref="FieldBindEvent.Input"/> (every keystroke).</summary>
    [Parameter] public FieldBindEvent BindOn { get; set; }

    /// <summary>The starting text (uncontrolled).</summary>
    [Parameter] public string? DefaultValue { get; set; }

    /// <summary>Form field name.</summary>
    [Parameter] public string? Name { get; set; }

    /// <summary>Placeholder text.</summary>
    [Parameter] public string? Placeholder { get; set; }

    /// <summary>Required (native validation).</summary>
    [Parameter] public bool Required { get; set; }

    /// <summary>Disabled.</summary>
    [Parameter] public bool Disabled { get; set; }

    /// <summary>Read-only.</summary>
    [Parameter] public bool ReadOnly { get; set; }

    /// <summary>Maximum number of characters.</summary>
    [Parameter] public int? MaxLength { get; set; }

    /// <summary>Native autocomplete hint, e.g. <c>off</c>, <c>email</c>.</summary>
    [Parameter] public string? AutoComplete { get; set; }

    /// <summary>The id of the form the field belongs to.</summary>
    [Parameter] public string? Form { get; set; }

    /// <summary>Size. Default: middle, or the provider's size.</summary>
    [Parameter] public EuiSize? Size { get; set; }

    /// <summary>Look.</summary>
    [Parameter] public FieldVariant? Variant { get; set; }

    /// <summary>Validation status.</summary>
    [Parameter] public FieldStatus? Status { get; set; }

    /// <summary>Shows the character count (with <see cref="MaxLength"/>: count / max).</summary>
    [Parameter] public bool ShowCount { get; set; }

    /// <summary>Accessible name.</summary>
    [Parameter] public string? AriaLabel { get; set; }

    /// <summary>Id of the element that names the field.</summary>
    [Parameter] public string? AriaLabelledBy { get; set; }

    /// <summary>Id of the element that describes the field (e.g. a help text).</summary>
    [Parameter] public string? AriaDescribedBy { get; set; }

    /// <summary>Texts of the field.</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <summary>Every keystroke and clear: the text (whatever <see cref="BindOn"/> is).</summary>
    [Parameter] public EventCallback<string> OnInput { get; set; }

    /// <summary>The text was committed (blur after editing, or clear): the text.</summary>
    [Parameter] public EventCallback<string> OnChange { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euiinput", "euichange"];

    /// <inheritdoc />
    protected override void OnParametersSet() => _validation.Update(CascadedEditContext, ValueExpression);

    /// <summary>Stops listening to the edit context.</summary>
    public void Dispose()
    {
        _validation.Dispose();
        GC.SuppressFinalize(this);
    }

    /// <summary>Adds the shared attributes and handlers.</summary>
    protected void AddFieldAttributes(EuiAttributes a)
    {
        a.AddRaw("value", ValueChanged.HasDelegate ? ValueToWrite() : Value);
        a.Add("default-value", DefaultValue);
        a.Add("name", Name);
        a.Add("placeholder", Placeholder);
        a.Add("required", Required);
        a.Add("disabled", Disabled);
        a.Add("readonly", ReadOnly);
        a.Add("maxlength", MaxLength);
        a.Add("autocomplete", AutoComplete);
        a.Add("form", Form);
        a.Add("size", Size);
        a.Add("variant", Variant);
        a.Add("status", _validation.Invalid ? FieldStatus.Error : Status);
        a.Add("show-count", ShowCount);
        a.Add("aria-label", AriaLabel);
        a.Add("aria-labelledby", AriaLabelledBy);
        a.Add("aria-describedby", AriaDescribedBy);
        a.AddJson("locale", Locale);
        var bindInput = ValueChanged.HasDelegate && BindOn == FieldBindEvent.Input;
        var bindChange = ValueChanged.HasDelegate && BindOn == FieldBindEvent.Change;
        if (bindInput || OnInput.HasDelegate) AddHandler(a, "euiinput", e => Handle(e, bindInput, OnInput));
        if (bindChange || OnChange.HasDelegate) AddHandler(a, "euichange", e => Handle(e, bindChange, OnChange));
    }

    /// <summary>
    /// The value attribute. While the app's value is unchanged, what was written stays (a re-render
    /// does not undo typing). A new app value that is an echo of a value the element reported earlier
    /// writes the latest reported value instead (the element already shows it, so newer typing is kept
    /// while a server round trip is under way); any other new app value replaces the text.
    /// </summary>
    private string ValueToWrite()
    {
        var value = Value ?? "";
        if (_written is not null && value == _appValue) return _written;
        _appValue = value;
        var at = _pending.IndexOf(value);
        if (at < 0)
        {
            _pending.Clear();
            return _written = value;
        }
        _written = _pending[^1];
        _pending.RemoveRange(0, at + 1);
        return _written;
    }

    private string? _appValue;
    private string? _written;

    private async Task Handle(EuiEventArgs e, bool bind, EventCallback<string> callback)
    {
        if (EuiDetail.Str(e.Detail, "value") is not { } value) return;
        if (bind)
        {
            if (_pending.Count > 32) _pending.RemoveAt(0);
            _pending.Add(value);
            await ValueChanged.InvokeAsync(value);
            _validation.NotifyChanged();
        }
        await callback.InvokeAsync(value);
    }

    /// <summary>Raises <paramref name="callback"/> with the <c>value</c> of the event detail.</summary>
    protected static Task Raise(EuiEventArgs e, EventCallback<string> callback) =>
        EuiDetail.Str(e.Detail, "value") is { } v ? callback.InvokeAsync(v) : Task.CompletedTask;
}

/// <summary>Shared parameters of <see cref="EuiInput"/>, <see cref="EuiInputPassword"/> and <see cref="EuiInputSearch"/>.</summary>
public abstract class EuiInputBase : EuiFieldBase
{
    /// <summary>Native input type, e.g. <c>email</c>, <c>tel</c>, <c>number</c>. Default: text.</summary>
    [Parameter] public string? Type { get; set; }

    /// <summary>Virtual keyboard hint, e.g. <c>numeric</c>.</summary>
    [Parameter] public string? InputMode { get; set; }

    /// <summary>Native validation pattern (a regular expression).</summary>
    [Parameter] public string? Pattern { get; set; }

    /// <summary>Text inside the box, before the input.</summary>
    [Parameter] public string? Prefix { get; set; }

    /// <summary>Text inside the box, after the input.</summary>
    [Parameter] public string? Suffix { get; set; }

    /// <summary>Text outside the box, before it (e.g. <c>https://</c>).</summary>
    [Parameter] public string? AddonBefore { get; set; }

    /// <summary>Text outside the box, after it (e.g. <c>.co.id</c>).</summary>
    [Parameter] public string? AddonAfter { get; set; }

    /// <summary>Shows a clear button while there is text.</summary>
    [Parameter] public bool AllowClear { get; set; }

    /// <summary>Any prefix content (rendered as <c>&lt;span slot="prefix"&gt;</c>).</summary>
    [Parameter] public RenderFragment? PrefixContent { get; set; }

    /// <summary>Any suffix content (rendered as <c>&lt;span slot="suffix"&gt;</c>).</summary>
    [Parameter] public RenderFragment? SuffixContent { get; set; }

    /// <summary>Any content before the box (rendered as <c>&lt;span slot="addon-before"&gt;</c>).</summary>
    [Parameter] public RenderFragment? AddonBeforeContent { get; set; }

    /// <summary>Any content after the box (rendered as <c>&lt;span slot="addon-after"&gt;</c>).</summary>
    [Parameter] public RenderFragment? AddonAfterContent { get; set; }

    /// <summary>Enter was pressed in the input: the text.</summary>
    [Parameter] public EventCallback<string> OnPressEnter { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euiinput", "euichange", "euipressenter"];

    /// <summary>Adds the attributes of the input members.</summary>
    protected void AddInputAttributes(EuiAttributes a)
    {
        AddFieldAttributes(a);
        a.Add("type", Type);
        a.Add("inputmode", InputMode);
        a.Add("pattern", Pattern);
        a.Add("prefix", Prefix);
        a.Add("suffix", Suffix);
        a.Add("addon-before", AddonBefore);
        a.Add("addon-after", AddonAfter);
        a.Add("allow-clear", AllowClear);
        if (OnPressEnter.HasDelegate) AddHandler(a, "euipressenter", e => Raise(e, OnPressEnter));
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
        builder.AddContent(0, ChildContent);
        AddSlot(builder, 1, "prefix", PrefixContent);
        AddSlot(builder, 2, "suffix", SuffixContent);
        AddSlot(builder, 3, "addon-before", AddonBeforeContent);
        AddSlot(builder, 4, "addon-after", AddonAfterContent);
    }
}

/// <summary>
/// Text input (<c>&lt;eui-input&gt;</c>).
/// <code>
/// &lt;EuiInput @bind-Value="vendor" Name="vendor" Placeholder="Vendor name" AllowClear ShowCount MaxLength="40" /&gt;
/// &lt;EuiInput AddonBefore="https://" AddonAfter=".co.id" Name="site" /&gt;
/// &lt;EuiInput @bind-Value="note" BindOn="FieldBindEvent.Change" /&gt;
/// </code>
/// <c>id</c> (as an attribute) moves to the inner input, so <c>&lt;label for&gt;</c> points at it.
/// Parts: root, box, input, prefix, suffix, clear, count, addon-before, addon-after.
/// </summary>
public sealed class EuiInput : EuiInputBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-input";

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a) => AddInputAttributes(a);
}

/// <summary>
/// Password input (<c>&lt;eui-input-password&gt;</c>) with a show / hide button.
/// <code>
/// &lt;EuiInputPassword @bind-Value="password" Name="password" Required /&gt;
/// </code>
/// Parts: those of <see cref="EuiInput"/> plus toggle.
/// </summary>
public sealed class EuiInputPassword : EuiInputBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-input-password";

    /// <summary>Shows the show / hide button (default true); false hides it.</summary>
    [Parameter] public bool? VisibilityToggle { get; set; }

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        AddInputAttributes(a);
        a.AddState("visibility-toggle", VisibilityToggle);
    }
}

/// <summary>
/// Search input (<c>&lt;eui-input-search&gt;</c>): Enter or the search button fires <see cref="OnSearch"/>.
/// <code>
/// &lt;EuiInputSearch EnterButtonText="Search" Placeholder="Order number" OnSearch="Find" Loading="searching" /&gt;
/// </code>
/// Parts: those of <see cref="EuiInput"/> plus search.
/// </summary>
public sealed class EuiInputSearch : EuiInputBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-input-search";

    /// <summary>A primary search button after the box (with an icon) instead of the icon inside it.</summary>
    [Parameter] public bool EnterButton { get; set; }

    /// <summary>Text of the search button (implies <see cref="EnterButton"/>).</summary>
    [Parameter] public string? EnterButtonText { get; set; }

    /// <summary>Any content for the search button (rendered as <c>&lt;span slot="enter-button"&gt;</c>).</summary>
    [Parameter] public RenderFragment? EnterButtonContent { get; set; }

    /// <summary>Shows a spinner on the search button.</summary>
    [Parameter] public bool Loading { get; set; }

    /// <summary>Enter or the search button: the text.</summary>
    [Parameter] public EventCallback<string> OnSearch { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euiinput", "euichange", "euipressenter", "euisearch"];

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        AddInputAttributes(a);
        if (!string.IsNullOrEmpty(EnterButtonText)) a.Add("enter-button", EnterButtonText);
        else a.Add("enter-button", EnterButton);
        a.Add("loading", Loading);
        if (OnSearch.HasDelegate) AddHandler(a, "euisearch", e => Raise(e, OnSearch));
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
        base.BuildContent(builder);
        AddSlot(builder, 5, "enter-button", EnterButtonContent);
    }
}

/// <summary>
/// Multi-line text (<c>&lt;eui-textarea&gt;</c>).
/// <code>
/// &lt;EuiTextarea @bind-Value="note" Name="note" Rows="3" ShowCount MaxLength="200" /&gt;
/// &lt;EuiTextarea @bind-Value="note" AutoSize MinRows="2" MaxRows="6" /&gt;
/// </code>
/// Parts: root, textarea, count.
/// </summary>
public sealed class EuiTextarea : EuiFieldBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-textarea";

    /// <summary>Visible rows. Default: 4.</summary>
    [Parameter] public int? Rows { get; set; }

    /// <summary>Grows with the content (limited by <see cref="MinRows"/> / <see cref="MaxRows"/>).</summary>
    [Parameter] public bool AutoSize { get; set; }

    /// <summary>Fewest rows while growing (implies <see cref="AutoSize"/>).</summary>
    [Parameter] public int? MinRows { get; set; }

    /// <summary>Most rows while growing (implies <see cref="AutoSize"/>).</summary>
    [Parameter] public int? MaxRows { get; set; }

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        AddFieldAttributes(a);
        a.Add("rows", Rows);
        if (MinRows is not null || MaxRows is not null)
        {
            var o = new JsonObject();
            if (MinRows is int min) o["minRows"] = min;
            if (MaxRows is int max) o["maxRows"] = max;
            a.AddJson("auto-size", o);
        }
        else a.Add("auto-size", AutoSize);
    }
}
