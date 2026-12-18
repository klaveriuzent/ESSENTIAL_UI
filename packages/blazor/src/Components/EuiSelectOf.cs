using System.Globalization;
using System.Linq.Expressions;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Forms;

namespace EssentialUI.Blazor;

/// <summary>
/// Typed select (<c>&lt;eui-select&gt;</c>): <see cref="EuiSelect{TOption}"/> with values of type
/// <typeparamref name="TValue"/> instead of text, e.g. an <c>int</c> id, a <see cref="Guid"/> or an enum.
/// Use <c>@bind-Value</c> for one value, or <see cref="EuiSelectBase{TOption}.Multiple"/> with <c>@bind-Values</c>.
/// <code>
/// &lt;EuiSelectOf Options="vendors" @bind-Value="vendorId" AllowClear /&gt;
/// &lt;EuiSelectOf Options="statuses" Multiple @bind-Values="statuses" /&gt;
/// @code {
///     SelectOption[] vendors = [new("12", "PT Alfa Jaya"), new("15", "CV Beta Mandiri")];
///     SelectOption[] statuses = [new("Draft", "Draft"), new("Approved", "Approved")];
///     int? vendorId; IReadOnlyList&lt;OrderStatus&gt; statuses = [];
/// }
/// </code>
/// Values are written as text and read back without reflection (trim and AOT safe): <c>string</c>,
/// <c>int</c>, <c>long</c>, <c>short</c>, <c>byte</c>, <c>decimal</c>, <c>double</c>, <see cref="Guid"/>
/// and enums (by name, as <c>ToString()</c> writes them; numbers also read), and their nullable forms.
/// Numbers use the invariant culture ("12.5"). The option values must be the same text (a JSON number in
/// an option of your own type compares equal to its text). Other types: give <see cref="ParseValue"/>
/// and <see cref="FormatValue"/>.
/// Use a nullable <typeparamref name="TValue"/> (<c>int?</c>) for "nothing chosen": with <c>int</c>,
/// clearing sets 0. A value from the browser that cannot be read is dropped.
/// Inside an <c>EditForm</c>, <c>@bind-Value</c> / <c>@bind-Values</c> name the field, as with
/// <see cref="EuiSelect{TOption}"/>. Everything else (options, columns, search, form field, events)
/// is the same as <see cref="EuiSelect{TOption}"/>; <see cref="EuiSelectBase{TOption}.OnChange"/>
/// gives the values as text.
/// </summary>
/// <typeparam name="TOption">The option type.</typeparam>
/// <typeparam name="TValue">The value type.</typeparam>
public sealed class EuiSelectOf<TOption, TValue> : EuiSelectBase<TOption>
{
    /// <summary>The chosen value (single mode); null is none (without a binding also the default of a non-nullable type, e.g. 0).</summary>
    [Parameter] public TValue? Value { get; set; }

    /// <summary>The value changed (single mode), for <c>@bind-Value</c>.</summary>
    [Parameter] public EventCallback<TValue?> ValueChanged { get; set; }

    /// <summary>The chosen values (<see cref="EuiSelectBase{TOption}.Multiple"/>).</summary>
    [Parameter] public IReadOnlyList<TValue>? Values { get; set; }

    /// <summary>The values changed (<see cref="EuiSelectBase{TOption}.Multiple"/>), for <c>@bind-Values</c>.</summary>
    [Parameter] public EventCallback<IReadOnlyList<TValue>> ValuesChanged { get; set; }

    /// <summary>The bound field (set by <c>@bind-Value</c>), for validation inside an <c>EditForm</c>.</summary>
    [Parameter] public Expression<Func<TValue?>>? ValueExpression { get; set; }

    /// <summary>The bound field (set by <c>@bind-Values</c>), for validation inside an <c>EditForm</c>.</summary>
    [Parameter] public Expression<Func<IReadOnlyList<TValue>>>? ValuesExpression { get; set; }

    /// <summary>The first value (uncontrolled, single mode); null or the default of the type (0) is none.</summary>
    [Parameter] public TValue? DefaultValue { get; set; }

    /// <summary>The first values (uncontrolled, <see cref="EuiSelectBase{TOption}.Multiple"/>).</summary>
    [Parameter] public IReadOnlyList<TValue>? DefaultValues { get; set; }

    /// <summary>Reads a value from its text, for types not read by default; throw <see cref="FormatException"/> for text it cannot read.</summary>
    [Parameter] public Func<string, TValue>? ParseValue { get; set; }

    /// <summary>Writes a value as text, for types not written by default. Default: invariant <c>ToString()</c>.</summary>
    [Parameter] public Func<TValue, string>? FormatValue { get; set; }

    /// <inheritdoc />
    protected override void OnParametersSet()
    {
        if (ParseValue is null && !EuiValueText.Supported<TValue>())
            throw new InvalidOperationException($"{nameof(EuiSelectOf<TOption, TValue>)}: values of type {typeof(TValue).Name} cannot be read by default; give {nameof(ParseValue)} and {nameof(FormatValue)}.");
        base.OnParametersSet();
    }

    private protected override void UpdateValidation(EditContext? context)
    {
        if (Multiple) Validation.Update(context, ValuesExpression);
        else Validation.Update(context, ValueExpression);
    }

    private string? Text(TValue? value) => value is null ? null : FormatValue is { } format ? format(value) : EuiValueText.Format(value);

    private List<string> Texts(IReadOnlyList<TValue> values)
    {
        var list = new List<string>(values.Count);
        foreach (var v in values)
            if (Text(v) is { } t) list.Add(t);
        return list;
    }

    private bool TryParse(string text, out TValue value)
    {
        if (ParseValue is null) return EuiValueText.TryParse(text, out value);
        try
        {
            value = ParseValue(text);
            return true;
        }
        catch (FormatException)
        {
            value = default!;
            return false;
        }
    }

    private protected override void AddValueAttributes(EuiAttributes a)
    {
        if (Multiple)
        {
            if (Values is not null || ValuesChanged.HasDelegate) a.AddJson("value", Values is null ? [] : Texts(Values));
            if (DefaultValues is not null) a.AddJson("default-value", Texts(DefaultValues));
        }
        else
        {
            // with a binding the value is always written; without one, the default of a non-nullable type (0) is no value
            var bound = ValueChanged.HasDelegate;
            if ((bound || !EqualityComparer<TValue>.Default.Equals(Value!, default!)) && Text(Value) is { } text) a.AddJsonString("value", text);
            else if (bound) a.AddRaw("value", "null");
            if (!EqualityComparer<TValue>.Default.Equals(DefaultValue!, default!)) a.AddJsonString("default-value", Text(DefaultValue));
        }
    }

    private protected override bool BindsValue => ValueChanged.HasDelegate || ValuesChanged.HasDelegate;

    private protected override Task RaiseValueChanged(IReadOnlyList<string> values)
    {
        var typed = new List<TValue>(values.Count);
        foreach (var v in values)
            if (TryParse(v, out var t)) typed.Add(t);
        return Multiple ? ValuesChanged.InvokeAsync(typed) : ValueChanged.InvokeAsync(typed.Count > 0 ? typed[0] : default);
    }
}

/// <summary>Values as option text and back, by type without reflection (trim and AOT safe).</summary>
internal static class EuiValueText
{
    private static Type Plain<T>() => Nullable.GetUnderlyingType(typeof(T)) ?? typeof(T);

    /// <summary>Whether <typeparamref name="T"/> is read by <see cref="TryParse{T}"/>.</summary>
    public static bool Supported<T>()
    {
        var t = Plain<T>();
        return t == typeof(string) || t == typeof(int) || t == typeof(long) || t == typeof(short) || t == typeof(byte)
            || t == typeof(decimal) || t == typeof(double) || t == typeof(Guid) || t.IsEnum;
    }

    /// <summary>The value as text: enums by name, numbers in the invariant culture.</summary>
    public static string? Format<T>(T value) => value switch
    {
        null => null,
        string s => s,
        Enum e => e.ToString(),
        IFormattable f => f.ToString(null, CultureInfo.InvariantCulture),
        _ => value.ToString(),
    };

    /// <summary>Reads a value of a supported type from its text.</summary>
    public static bool TryParse<T>(string text, out T value)
    {
        var t = Plain<T>();
        var inv = CultureInfo.InvariantCulture;
        object? v = null;
        if (t == typeof(string)) v = text;
        else if (t == typeof(int)) { if (int.TryParse(text, NumberStyles.Integer, inv, out var x)) v = x; }
        else if (t == typeof(long)) { if (long.TryParse(text, NumberStyles.Integer, inv, out var x)) v = x; }
        else if (t == typeof(short)) { if (short.TryParse(text, NumberStyles.Integer, inv, out var x)) v = x; }
        else if (t == typeof(byte)) { if (byte.TryParse(text, NumberStyles.Integer, inv, out var x)) v = x; }
        else if (t == typeof(decimal)) { if (decimal.TryParse(text, NumberStyles.Number, inv, out var x)) v = x; }
        else if (t == typeof(double)) { if (double.TryParse(text, NumberStyles.Float, inv, out var x)) v = x; }
        else if (t == typeof(Guid)) { if (Guid.TryParse(text, out var x)) v = x; }
        else if (t.IsEnum) { if (Enum.TryParse(t, text, false, out var x)) v = x; }
        if (v is null)
        {
            value = default!;
            return false;
        }
        value = (T)v;
        return true;
    }
}
