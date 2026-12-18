using System.Globalization;
using System.Linq.Expressions;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Forms;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>How <see cref="EuiInputNumber"/> shows its number while it is not focused.</summary>
public enum InputNumberFormat
{
    /// <summary>The plain number, e.g. <c>1250000.5</c>.</summary>
    None,
    /// <summary>Digits grouped by thousands, e.g. <c>1.250.000,5</c> (see <see cref="EuiInputNumber.GroupSeparator"/>).</summary>
    Thousands,
}

/// <summary>
/// Number input (<c>&lt;eui-input-number&gt;</c>): typing, ArrowUp / ArrowDown and − / + buttons, clamped
/// to <see cref="Min"/> / <see cref="Max"/> and rounded to <see cref="Precision"/>. Use <c>@bind-Value</c>
/// (a <c>decimal?</c>; null when empty).
/// <code>
/// &lt;EuiInputNumber @bind-Value="qty" Name="qty" Min="1" Max="99" /&gt;
/// &lt;EuiInputNumber @bind-Value="price" Step="0.5" Precision="2" AddonBefore="Rp" ControlsLayout="InputNumberControlsLayout.Stacked" /&gt;
/// </code>
/// The native input inside carries the name and the number as text, so a plain form post sends it.
/// Echoes of numbers the element reported do not overwrite newer typing while a server round trip is
/// under way. Inside an <c>EditForm</c> a field with validation messages shows <c>status="error"</c>.
/// <see cref="Format"/> groups the digits while the field is not focused (the formatter / parser
/// JavaScript functions are not available from .NET); a form post then sends the plain number.
/// Parts: root, box, input, prefix, decrease, increase, controls, addon-before, addon-after.
/// </summary>
public sealed class EuiInputNumber : EuiComponentBase, IDisposable
{
    private readonly EuiFieldValidation _validation;
    // numbers the element reported that the app has not yet sent back (oldest first)
    private readonly List<decimal?> _pending = [];
    private decimal? _appValue;
    private bool _written;
    private decimal? _writtenValue;

    /// <summary>Creates the input.</summary>
    public EuiInputNumber() => _validation = new(() => _ = InvokeAsync(StateHasChanged));

    /// <inheritdoc />
    protected override string TagName => "eui-input-number";

    /// <summary>The number; null is empty.</summary>
    [Parameter] public decimal? Value { get; set; }

    /// <summary>The number changed (for <c>@bind-Value</c>).</summary>
    [Parameter] public EventCallback<decimal?> ValueChanged { get; set; }

    /// <summary>The bound field (set by <c>@bind-Value</c>), for validation inside an <c>EditForm</c>.</summary>
    [Parameter] public Expression<Func<decimal?>>? ValueExpression { get; set; }

    [CascadingParameter] private EditContext? CascadedEditContext { get; set; }

    /// <summary>The starting number (uncontrolled).</summary>
    [Parameter] public decimal? DefaultValue { get; set; }

    /// <summary>Lowest value.</summary>
    [Parameter] public decimal? Min { get; set; }

    /// <summary>Highest value.</summary>
    [Parameter] public decimal? Max { get; set; }

    /// <summary>Increment of the buttons and arrow keys. Default: 1.</summary>
    [Parameter] public decimal? Step { get; set; }

    /// <summary>Decimal places.</summary>
    [Parameter] public int? Precision { get; set; }

    /// <summary>How the number is shown while the field is not focused. Default: <see cref="InputNumberFormat.None"/>.</summary>
    [Parameter] public InputNumberFormat? Format { get; set; }

    /// <summary>Thousands separator of <see cref="InputNumberFormat.Thousands"/>. Default: the locale's, else <c>.</c>.</summary>
    [Parameter] public string? GroupSeparator { get; set; }

    /// <summary>Decimal separator of <see cref="InputNumberFormat.Thousands"/> (also while typing). Default: the locale's, else <c>,</c>.</summary>
    [Parameter] public string? DecimalSeparator { get; set; }

    /// <summary>Shows the step buttons (default true); false hides them.</summary>
    [Parameter] public bool? Controls { get; set; }

    /// <summary>Where the step buttons are. Default: <see cref="InputNumberControlsLayout.Sides"/>.</summary>
    [Parameter] public InputNumberControlsLayout? ControlsLayout { get; set; }

    /// <summary>Placeholder text.</summary>
    [Parameter] public string? Placeholder { get; set; }

    /// <summary>Form field name.</summary>
    [Parameter] public string? Name { get; set; }

    /// <summary>Required (native validation).</summary>
    [Parameter] public bool Required { get; set; }

    /// <summary>Disabled.</summary>
    [Parameter] public bool Disabled { get; set; }

    /// <summary>Read-only.</summary>
    [Parameter] public bool ReadOnly { get; set; }

    /// <summary>The id of the form the field belongs to.</summary>
    [Parameter] public string? Form { get; set; }

    /// <summary>Size. Default: middle, or the provider's size.</summary>
    [Parameter] public EuiSize? Size { get; set; }

    /// <summary>Look.</summary>
    [Parameter] public FieldVariant? Variant { get; set; }

    /// <summary>Validation status.</summary>
    [Parameter] public FieldStatus? Status { get; set; }

    /// <summary>Text inside the box, before the number.</summary>
    [Parameter] public string? Prefix { get; set; }

    /// <summary>Text outside the box, before it (e.g. <c>Rp</c>).</summary>
    [Parameter] public string? AddonBefore { get; set; }

    /// <summary>Text outside the box, after it (e.g. <c>pcs</c>).</summary>
    [Parameter] public string? AddonAfter { get; set; }

    /// <summary>Any prefix content (rendered as <c>&lt;span slot="prefix"&gt;</c>).</summary>
    [Parameter] public RenderFragment? PrefixContent { get; set; }

    /// <summary>Any content before the box (rendered as <c>&lt;span slot="addon-before"&gt;</c>).</summary>
    [Parameter] public RenderFragment? AddonBeforeContent { get; set; }

    /// <summary>Any content after the box (rendered as <c>&lt;span slot="addon-after"&gt;</c>).</summary>
    [Parameter] public RenderFragment? AddonAfterContent { get; set; }

    /// <summary>Accessible name.</summary>
    [Parameter] public string? AriaLabel { get; set; }

    /// <summary>Id of the element that names the field.</summary>
    [Parameter] public string? AriaLabelledBy { get; set; }

    /// <summary>Id of the element that describes the field.</summary>
    [Parameter] public string? AriaDescribedBy { get; set; }

    /// <summary>Texts, e.g. <c>{ "increase": "Tambah", "decrease": "Kurangi" }</c>.</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <summary>The number changed (whether or not <see cref="ValueChanged"/> is bound).</summary>
    [Parameter] public EventCallback<decimal?> OnChange { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euichange"];

    /// <inheritdoc />
    protected override void OnParametersSet() => _validation.Update(CascadedEditContext, ValueExpression);

    /// <summary>Stops listening to the edit context.</summary>
    public void Dispose() => _validation.Dispose();

    private static string? Num(decimal? n) => n?.ToString(CultureInfo.InvariantCulture);

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        if (ValueChanged.HasDelegate) a.AddRaw("value", Num(ValueToWrite()) ?? "");
        else a.Add("value", Num(Value));
        a.Add("default-value", Num(DefaultValue));
        a.Add("min", Num(Min));
        a.Add("max", Num(Max));
        a.Add("step", Num(Step));
        a.Add("precision", Precision);
        a.Add("format", Format);
        a.Add("group-separator", GroupSeparator);
        a.Add("decimal-separator", DecimalSeparator);
        a.AddState("controls", Controls);
        a.Add("controls-layout", ControlsLayout);
        a.Add("placeholder", Placeholder);
        a.Add("name", Name);
        a.Add("required", Required);
        a.Add("disabled", Disabled);
        a.Add("readonly", ReadOnly);
        a.Add("form", Form);
        a.Add("size", Size);
        a.Add("variant", Variant);
        a.Add("status", _validation.Invalid ? FieldStatus.Error : Status);
        a.Add("prefix", Prefix);
        a.Add("addon-before", AddonBefore);
        a.Add("addon-after", AddonAfter);
        a.Add("aria-label", AriaLabel);
        a.Add("aria-labelledby", AriaLabelledBy);
        a.Add("aria-describedby", AriaDescribedBy);
        a.AddJson("locale", Locale);
        if (ValueChanged.HasDelegate || OnChange.HasDelegate) AddHandler(a, "euichange", HandleChange);
    }

    /// <summary>
    /// The value attribute while bound: an app value that echoes a number the element reported writes
    /// the latest reported number (the element already shows it); any other app value replaces it.
    /// </summary>
    private decimal? ValueToWrite()
    {
        if (_written && Value == _appValue) return _writtenValue;
        _appValue = Value;
        _written = true;
        var at = _pending.IndexOf(Value);
        if (at < 0)
        {
            _pending.Clear();
            return _writtenValue = Value;
        }
        _writtenValue = _pending[^1];
        _pending.RemoveRange(0, at + 1);
        return _writtenValue;
    }

    private async Task HandleChange(EuiEventArgs e)
    {
        if (!EuiDetail.TryGet(e.Detail, "value", out var raw)) return;
        decimal? value = raw.ValueKind == JsonValueKind.Number && raw.TryGetDecimal(out var d) ? d : null;
        if (raw.ValueKind is not (JsonValueKind.Number or JsonValueKind.Null)) return;
        if (ValueChanged.HasDelegate)
        {
            if (_pending.Count > 32) _pending.RemoveAt(0);
            _pending.Add(value);
            await ValueChanged.InvokeAsync(value);
            _validation.NotifyChanged();
        }
        await OnChange.InvokeAsync(value);
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
        builder.AddContent(0, ChildContent);
        AddSlot(builder, 1, "prefix", PrefixContent);
        AddSlot(builder, 2, "addon-before", AddonBeforeContent);
        AddSlot(builder, 3, "addon-after", AddonAfterContent);
    }
}
