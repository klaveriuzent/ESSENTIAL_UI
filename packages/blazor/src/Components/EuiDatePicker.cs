using System.Linq.Expressions;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Forms;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Shared parameters of <see cref="EuiDatePicker"/> and <see cref="EuiRangePicker"/>. Inside an
/// <c>EditForm</c>, <c>@bind-Value</c> also names the field: a change validates it, and while it has
/// validation messages the picker shows <c>status="error"</c>.
/// </summary>
public abstract class EuiPickerBase : EuiComponentBase, IDisposable
{
    /// <summary>Follows the bound field of the surrounding <c>EditForm</c>.</summary>
    private protected readonly EuiFieldValidation Validation;

    /// <summary>Creates the picker.</summary>
    protected EuiPickerBase() => Validation = new(() => _ = InvokeAsync(StateHasChanged));

    /// <summary>The <c>EditForm</c>'s edit context, if any.</summary>
    [CascadingParameter] private protected EditContext? CascadedEditContext { get; set; }

    /// <summary>Stops listening to the edit context.</summary>
    public void Dispose()
    {
        Validation.Dispose();
        GC.SuppressFinalize(this);
    }

    /// <summary>Earliest date that can be picked, 'YYYY-MM-DD'.</summary>
    [Parameter] public string? Min { get; set; }

    /// <summary>Latest date that can be picked, 'YYYY-MM-DD'.</summary>
    [Parameter] public string? Max { get; set; }

    /// <summary>Shows the clear button (default true); false hides it.</summary>
    [Parameter] public bool? AllowClear { get; set; }

    /// <summary>Size. Default: middle, or the provider's size.</summary>
    [Parameter] public EuiSize? Size { get; set; }

    /// <summary>Validation status.</summary>
    [Parameter] public FieldStatus? Status { get; set; }

    /// <summary>Disabled.</summary>
    [Parameter] public bool Disabled { get; set; }

    /// <summary>Look.</summary>
    [Parameter] public FieldVariant? Variant { get; set; }

    /// <summary>Classes on the popup (alias of the popup part).</summary>
    [Parameter] public string? PopupClassName { get; set; }

    /// <summary>Inline style of the popup: CSS property to value.</summary>
    [Parameter] public IReadOnlyDictionary<string, string>? PopupStyle { get; set; }

    /// <summary>Texts of the picker (month names, "Today", ...).</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <summary>Form field name: hidden inputs carry the value for a native form post.</summary>
    [Parameter] public string? Name { get; set; }

    /// <summary>Blocks submitting the form while empty.</summary>
    [Parameter] public bool Required { get; set; }

    /// <summary>The id of the form the hidden inputs belong to.</summary>
    [Parameter] public string? Form { get; set; }

    /// <summary>Accessible name of the input.</summary>
    [Parameter] public string? AriaLabel { get; set; }

    /// <summary>Content at the bottom of the calendar (rendered as <c>&lt;div slot="footer"&gt;</c>).</summary>
    [Parameter] public RenderFragment? Footer { get; set; }

    /// <summary>The calendar opened (true) or closed (false).</summary>
    [Parameter] public EventCallback<bool> OnOpenChange { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euichange", "euiopenchange"];

    /// <summary>Adds the shared attributes.</summary>
    protected void AddPickerAttributes(EuiAttributes a)
    {
        a.Add("min", Min);
        a.Add("max", Max);
        a.AddState("allow-clear", AllowClear);
        a.Add("size", Size);
        a.Add("status", Validation.Invalid ? FieldStatus.Error : Status);
        a.Add("disabled", Disabled);
        a.Add("variant", Variant);
        a.Add("popup-class-name", PopupClassName);
        a.AddJson("popup-style", PopupStyle);
        a.AddJson("locale", Locale);
        a.Add("name", Name);
        a.Add("required", Required);
        a.Add("form", Form);
        a.Add("aria-label", AriaLabel);
        if (OnOpenChange.HasDelegate)
            AddHandler(a, "euiopenchange", e => EuiDetail.Bool(e.Detail, "open") is bool v ? OnOpenChange.InvokeAsync(v) : Task.CompletedTask);
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
        builder.AddContent(0, ChildContent);
        AddSlot(builder, 1, "footer", Footer, "div");
    }
}

/// <summary>
/// Date picker (<c>&lt;eui-date-picker&gt;</c>). Values are plain strings, as the element and a native form
/// post use them: date 'YYYY-MM-DD', month 'YYYY-MM', week 'YYYY-Www', time 'HH:mm', show-time
/// 'YYYY-MM-DDTHH:mm'. Use <c>@bind-Value</c> (or <see cref="DefaultValue"/> on static pages).
/// <code>
/// &lt;EuiDatePicker @bind-Value="deliveryDate" Name="deliveryDate" Min="2026-01-01" Required /&gt;
/// &lt;EuiDatePicker Picker="DatePickerMode.Month" @bind-Value="period" /&gt;
/// @code { string? deliveryDate = "2026-03-15"; string? period; }
/// </code>
/// With <see cref="ValueChanged"/> bound the value is always written (empty when null), so the
/// app's value drives the picker; without it <see cref="Value"/> is only written when not null.
/// Parts: root, input, suffix, clear, popup, header, body, weekday, cell, extra, footer.
/// </summary>
public sealed class EuiDatePicker : EuiPickerBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-date-picker";

    /// <summary>The value; null is empty.</summary>
    [Parameter] public string? Value { get; set; }

    /// <summary>A date was picked, typed or cleared: the new value (for <c>@bind-Value</c>).</summary>
    [Parameter] public EventCallback<string?> ValueChanged { get; set; }

    /// <summary>The bound field (set by <c>@bind-Value</c>), for validation inside an <c>EditForm</c>.</summary>
    [Parameter] public Expression<Func<string?>>? ValueExpression { get; set; }

    /// <summary>The first value (uncontrolled).</summary>
    [Parameter] public string? DefaultValue { get; set; }

    /// <summary>What is picked. Default: <see cref="DatePickerMode.Date"/>.</summary>
    [Parameter] public DatePickerMode? Picker { get; set; }

    /// <summary>Date and time ('YYYY-MM-DDTHH:mm').</summary>
    [Parameter] public bool ShowTime { get; set; }

    /// <summary>Placeholder text.</summary>
    [Parameter] public string? Placeholder { get; set; }

    /// <summary>The value changed: value and the shown text.</summary>
    [Parameter] public EventCallback<DateChangeEventArgs> OnChange { get; set; }

    /// <inheritdoc />
    protected override void OnParametersSet() => Validation.Update(CascadedEditContext, ValueExpression);

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        a.AddRaw("value", ValueChanged.HasDelegate ? Value ?? "" : Value);
        a.Add("default-value", DefaultValue);
        a.Add("picker", Picker);
        a.Add("show-time", ShowTime);
        a.Add("placeholder", Placeholder);
        AddPickerAttributes(a);
        if (ValueChanged.HasDelegate || OnChange.HasDelegate) AddHandler(a, "euichange", HandleChange);
    }

    private async Task HandleChange(EuiEventArgs e)
    {
        if (!EuiDetail.TryGet(e.Detail, "value", out _)) return;
        var value = EuiDetail.Str(e.Detail, "value");
        await ValueChanged.InvokeAsync(value);
        Validation.NotifyChanged();
        await OnChange.InvokeAsync(new DateChangeEventArgs(value, EuiDetail.Str(e.Detail, "dateString") ?? ""));
    }
}

/// <summary>
/// Range picker (<c>&lt;eui-range-picker&gt;</c>): two typed inputs and a two-month calendar with quick
/// ranges. The value is a <see cref="DateRange"/> of 'YYYY-MM-DD' strings, or null.
/// <code>
/// &lt;EuiRangePicker @bind-Value="period" Name="period" ShowPresets /&gt;
/// &lt;EuiRangePicker Presets="[RangePreset.Of(RangePresetName.ThisMonth), new RangePreset(&quot;Q1 2026&quot;, new(&quot;2026-01-01&quot;, &quot;2026-03-31&quot;))]" /&gt;
/// @code { DateRange? period = new("2026-01-01", "2026-01-31"); }
/// </code>
/// A native form post sends <c>name=START&amp;name=END</c> (bind to <c>string[]</c>). With
/// <see cref="ValueChanged"/> bound the value is always written (<c>null</c> when empty).
/// Parts: root, input, separator, suffix, clear, popup, presets, preset, panel, header, body, weekday, cell, extra, footer.
/// </summary>
public sealed class EuiRangePicker : EuiPickerBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-range-picker";

    /// <summary>The range; null is empty.</summary>
    [Parameter] public DateRange? Value { get; set; }

    /// <summary>A range was picked, typed or cleared: the new value (for <c>@bind-Value</c>).</summary>
    [Parameter] public EventCallback<DateRange?> ValueChanged { get; set; }

    /// <summary>The bound field (set by <c>@bind-Value</c>), for validation inside an <c>EditForm</c>.</summary>
    [Parameter] public Expression<Func<DateRange?>>? ValueExpression { get; set; }

    /// <summary>The first value (uncontrolled).</summary>
    [Parameter] public DateRange? DefaultValue { get; set; }

    /// <summary>Shows the common quick ranges (when <see cref="Presets"/> is not given).</summary>
    [Parameter] public bool ShowPresets { get; set; }

    /// <summary>Quick ranges: built-in names and own ranges, in order.</summary>
    [Parameter] public IReadOnlyList<RangePreset>? Presets { get; set; }

    /// <summary>Placeholder of the start input.</summary>
    [Parameter] public string? StartPlaceholder { get; set; }

    /// <summary>Placeholder of the end input.</summary>
    [Parameter] public string? EndPlaceholder { get; set; }

    /// <summary>The range changed.</summary>
    [Parameter] public EventCallback<RangeChangeEventArgs> OnChange { get; set; }

    /// <inheritdoc />
    protected override void OnParametersSet() => Validation.Update(CascadedEditContext, ValueExpression);

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        if (Value is DateRange v) a.AddJson("value", v.ToJson());
        else if (ValueChanged.HasDelegate) a.AddRaw("value", "null");
        if (DefaultValue is DateRange d) a.AddJson("default-value", d.ToJson());
        if (Presets is not null)
        {
            var list = new JsonArray();
            foreach (var p in Presets) list.Add((JsonNode)p.ToJson());
            a.AddJson("presets", list);
        }
        else a.Add("presets", ShowPresets);
        if (StartPlaceholder is not null || EndPlaceholder is not null)
            a.AddJson("placeholder", new[] { StartPlaceholder ?? "", EndPlaceholder ?? "" });
        AddPickerAttributes(a);
        if (ValueChanged.HasDelegate || OnChange.HasDelegate) AddHandler(a, "euichange", HandleChange);
    }

    private async Task HandleChange(EuiEventArgs e)
    {
        if (!EuiDetail.TryGet(e.Detail, "value", out var raw)) return;
        var parts = EuiDetail.Strings(raw);
        DateRange? value = parts.Count == 2 ? new DateRange(parts[0], parts[1]) : null;
        var texts = EuiDetail.TryGet(e.Detail, "dateStrings", out var ds) ? EuiDetail.Strings(ds) : [];
        await ValueChanged.InvokeAsync(value);
        Validation.NotifyChanged();
        await OnChange.InvokeAsync(new RangeChangeEventArgs(value, texts.Count > 0 ? texts[0] : "", texts.Count > 1 ? texts[1] : ""));
    }
}

/// <summary>A date range, both ends as 'YYYY-MM-DD'.</summary>
/// <param name="Start">First day.</param>
/// <param name="End">Last day.</param>
public readonly record struct DateRange(string Start, string End)
{
    /// <summary>The range as the JSON array the element reads.</summary>
    public JsonArray ToJson() => new(JsonValue.Create(Start), JsonValue.Create(End));
}

/// <summary>A quick range of <see cref="EuiRangePicker"/>: a built-in name, or an own label and range.</summary>
public sealed record RangePreset
{
    /// <summary>An own quick range.</summary>
    /// <param name="label">The button text.</param>
    /// <param name="range">The range it picks.</param>
    public RangePreset(string label, DateRange range)
    {
        Label = label;
        Range = range;
    }

    private RangePreset(RangePresetName name) => Name = name;

    /// <summary>A built-in quick range (its text comes from the locale).</summary>
    public static RangePreset Of(RangePresetName name) => new(name);

    /// <summary>The built-in range, or null for an own one.</summary>
    public RangePresetName? Name { get; }

    /// <summary>The button text of an own range.</summary>
    public string? Label { get; }

    /// <summary>The range of an own preset.</summary>
    public DateRange? Range { get; }

    /// <summary>The preset as the JSON the element reads.</summary>
    public JsonNode ToJson() => Name is RangePresetName n
        ? JsonValue.Create(EuiEnum.ToAttribute(n))
        : new JsonObject { ["label"] = Label, ["value"] = Range?.ToJson() };
}

/// <summary>The date picker's value changed.</summary>
/// <param name="Value">The new value; null when cleared.</param>
/// <param name="DateString">The value as shown in the input.</param>
public sealed record DateChangeEventArgs(string? Value, string DateString);

/// <summary>The range picker's value changed.</summary>
/// <param name="Value">The new range; null when cleared.</param>
/// <param name="StartString">The start as shown ("" when cleared).</param>
/// <param name="EndString">The end as shown ("" when cleared).</param>
public sealed record RangeChangeEventArgs(DateRange? Value, string StartString, string EndString);
