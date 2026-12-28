using System.Linq.Expressions;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Forms;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>An option of <see cref="EuiCheckboxGroup"/> or <see cref="EuiRadioGroup"/>.</summary>
/// <param name="Value">The value chosen with the option.</param>
/// <param name="Label">The text shown.</param>
public sealed record ChoiceOption(string Value, string Label)
{
    /// <summary>Cannot be chosen.</summary>
    public bool Disabled { get; init; }

    /// <summary>Short text under the label (read with the option).</summary>
    public string? Description { get; init; }

    /// <summary>Why the option is disabled: shown under the label while it is disabled.</summary>
    public string? DisabledReason { get; init; }

    /// <summary>The options as the JSON the elements read.</summary>
    internal static JsonArray ToJson(IEnumerable<ChoiceOption> options)
    {
        var list = new JsonArray();
        foreach (var o in options)
        {
            var node = new JsonObject { ["label"] = o.Label, ["value"] = o.Value };
            if (o.Disabled) node["disabled"] = true;
            if (!string.IsNullOrEmpty(o.Description)) node["description"] = o.Description;
            if (!string.IsNullOrEmpty(o.DisabledReason)) node["disabledReason"] = o.DisabledReason;
            list.Add((JsonNode)node);
        }
        return list;
    }
}

/// <summary>
/// Shared parameters of the on / off components (<see cref="EuiCheckbox"/>, <see cref="EuiRadio"/>,
/// <see cref="EuiSwitch"/>). Use <c>@bind-Checked</c>: with <see cref="CheckedChanged"/> bound the element
/// does not change by itself (prevent-default), the app's <see cref="Checked"/> drives it. Inside an
/// <c>EditForm</c>, <c>@bind-Checked</c> also names the field: a change validates it.
/// </summary>
public abstract class EuiCheckedBase : EuiComponentBase, IDisposable
{
    private protected readonly EuiFieldValidation Validation;

    /// <summary>Creates the component.</summary>
    protected EuiCheckedBase() => Validation = new(() => _ = InvokeAsync(StateHasChanged));

    /// <summary>On / checked.</summary>
    [Parameter] public bool Checked { get; set; }

    /// <summary>The user changed it: the new state (for <c>@bind-Checked</c>).</summary>
    [Parameter] public EventCallback<bool> CheckedChanged { get; set; }

    /// <summary>The bound field (set by <c>@bind-Checked</c>), for validation inside an <c>EditForm</c>.</summary>
    [Parameter] public Expression<Func<bool>>? CheckedExpression { get; set; }

    [CascadingParameter] private EditContext? CascadedEditContext { get; set; }

    /// <summary>The starting state (uncontrolled).</summary>
    [Parameter] public bool DefaultChecked { get; set; }

    /// <summary>Disabled.</summary>
    [Parameter] public bool Disabled { get; set; }

    /// <summary>Form field name.</summary>
    [Parameter] public string? Name { get; set; }

    /// <summary>The value a form post sends while checked.</summary>
    [Parameter] public string? Value { get; set; }

    /// <summary>The id of the form the field belongs to.</summary>
    [Parameter] public string? Form { get; set; }

    /// <summary>Accessible name.</summary>
    [Parameter] public string? AriaLabel { get; set; }

    /// <summary>Id of the element that names it.</summary>
    [Parameter] public string? AriaLabelledBy { get; set; }

    /// <summary>Id of the element that describes it.</summary>
    [Parameter] public string? AriaDescribedBy { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euichange"];

    /// <inheritdoc />
    protected override IEnumerable<string> PreventDefaultEvents => CheckedChanged.HasDelegate ? ["euichange"] : [];

    /// <inheritdoc />
    protected override void OnParametersSet() => Validation.Update(CascadedEditContext, CheckedExpression);

    /// <summary>Stops listening to the edit context.</summary>
    public void Dispose()
    {
        Validation.Dispose();
        GC.SuppressFinalize(this);
    }

    /// <summary>Adds the shared attributes and the change handler.</summary>
    protected void AddCheckedAttributes(EuiAttributes a)
    {
        a.Add("checked", Checked);
        a.Add("default-checked", DefaultChecked);
        a.Add("disabled", Disabled);
        a.Add("name", Name);
        a.Add("value", Value);
        a.Add("form", Form);
        a.Add("aria-label", AriaLabel);
        a.Add("aria-labelledby", AriaLabelledBy);
        a.Add("aria-describedby", AriaDescribedBy);
        if (CheckedChanged.HasDelegate) AddHandler(a, "euichange", HandleChange);
    }

    private async Task HandleChange(EuiEventArgs e)
    {
        if (EuiDetail.Bool(e.Detail, "checked") is not bool v) return;
        await CheckedChanged.InvokeAsync(v);
        Validation.NotifyChanged();
    }
}

/// <summary>
/// Checkbox (<c>&lt;eui-checkbox&gt;</c>) with a native input inside: Space toggles it, a form post
/// sends <see cref="EuiCheckedBase.Value"/> (default <c>on</c>) under <see cref="EuiCheckedBase.Name"/> while checked.
/// <code>
/// &lt;EuiCheckbox @bind-Checked="agree" Name="agree" Required&gt;I agree to the terms&lt;/EuiCheckbox&gt;
/// &lt;EuiCheckbox Checked="all" Indeterminate="some" CheckedChanged="ToggleAll"&gt;Select all&lt;/EuiCheckbox&gt;
/// </code>
/// Inside an <c>EditForm</c> a field with validation messages shows <c>status="error"</c> (aria-invalid).
/// Parts: root, control, indicator, label.
/// </summary>
public sealed class EuiCheckbox : EuiCheckedBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-checkbox";

    /// <summary>"Partly checked" look, e.g. for a select-all box.</summary>
    [Parameter] public bool Indeterminate { get; set; }

    /// <summary>Required (native validation).</summary>
    [Parameter] public bool Required { get; set; }

    /// <summary>Validation status.</summary>
    [Parameter] public FieldStatus? Status { get; set; }

    /// <summary>Short text under the label, linked with <c>aria-describedby</c>.</summary>
    [Parameter] public string? Description { get; set; }

    /// <summary>Why the checkbox is disabled: shown under the label while it is disabled.</summary>
    [Parameter] public string? DisabledReason { get; set; }

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        AddCheckedAttributes(a);
        a.Add("indeterminate", Indeterminate);
        a.Add("required", Required);
        a.Add("status", Validation.Invalid ? FieldStatus.Error : Status);
        a.Add("description", Description);
        a.Add("disabled-reason", DisabledReason);
    }
}

/// <summary>Shared parameters of <see cref="EuiRadio"/> and <see cref="EuiRadioButton"/>.</summary>
public abstract class EuiRadioBase : EuiCheckedBase
{
    /// <summary>Required (native validation).</summary>
    [Parameter] public bool Required { get; set; }

    /// <summary>Validation status (inside a group it follows the group).</summary>
    [Parameter] public FieldStatus? Status { get; set; }

    /// <summary>Short text under the label, linked with <c>aria-describedby</c> (button look: a tooltip).</summary>
    [Parameter] public string? Description { get; set; }

    /// <summary>Why the radio is disabled: shown under the label while it is disabled (button look: a tooltip).</summary>
    [Parameter] public string? DisabledReason { get; set; }

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        AddCheckedAttributes(a);
        a.Add("required", Required);
        a.Add("status", Validation.Invalid ? FieldStatus.Error : Status);
        a.Add("description", Description);
        a.Add("disabled-reason", DisabledReason);
    }
}

/// <summary>
/// Radio (<c>&lt;eui-radio&gt;</c>), on its own or as a child of <see cref="EuiRadioGroup"/> (give it a
/// <see cref="EuiCheckedBase.Value"/>; the group then decides which one is checked).
/// <code>
/// &lt;EuiRadioGroup @bind-Value="priority"&gt;
///     &lt;EuiRadio Value="low"&gt;Low&lt;/EuiRadio&gt;
///     &lt;EuiRadio Value="high"&gt;High&lt;/EuiRadio&gt;
/// &lt;/EuiRadioGroup&gt;
/// </code>
/// Parts: root, control, indicator, label.
/// </summary>
public sealed class EuiRadio : EuiRadioBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-radio";
}

/// <summary>Radio button (<c>&lt;eui-radio-button&gt;</c>): a radio with preset key <c>Radio.Button</c>; a segment inside a group with <see cref="RadioOptionType.Button"/>.</summary>
public sealed class EuiRadioButton : EuiRadioBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-radio-button";
}

/// <summary>
/// Switch (<c>&lt;eui-switch&gt;</c>): a native <c>&lt;button role="switch"&gt;</c>. With
/// <see cref="EuiCheckedBase.Name"/>, a hidden input posts <see cref="EuiCheckedBase.Value"/> (default <c>true</c>) while on.
/// <code>
/// &lt;EuiSwitch @bind-Checked="notify" AriaLabel="Email notifications" /&gt;
/// &lt;EuiSwitch Variant="SwitchVariant.Segmented" CheckedChildren="EN" UnCheckedChildren="ID" /&gt;
/// &lt;EuiSwitch&gt;&lt;CheckedContent&gt;&lt;svg ...&gt;&lt;/svg&gt;&lt;/CheckedContent&gt;&lt;/EuiSwitch&gt;
/// </code>
/// Parts: root, label, thumb; segmented: option.
/// </summary>
public sealed class EuiSwitch : EuiCheckedBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-switch";

    /// <summary>Size. Default: <see cref="SwitchSize.Default"/>.</summary>
    [Parameter] public SwitchSize? Size { get; set; }

    /// <summary>Shows a spinner; the switch keeps focus but does not change (aria-disabled).</summary>
    [Parameter] public bool Loading { get; set; }

    /// <summary>With <c>Disabled</c>: why. The switch stays focusable (aria-disabled) and screen readers read the reason.</summary>
    [Parameter] public string? DisabledReason { get; set; }

    /// <summary>Text inside when on (segmented: the right label).</summary>
    [Parameter] public string? CheckedChildren { get; set; }

    /// <summary>Text inside when off (segmented: the left label).</summary>
    [Parameter] public string? UnCheckedChildren { get; set; }

    /// <summary>Any content inside when on, e.g. an icon (rendered as <c>&lt;span slot="checked"&gt;</c>); wins over <see cref="CheckedChildren"/>.</summary>
    [Parameter] public RenderFragment? CheckedContent { get; set; }

    /// <summary>Any content inside when off (rendered as <c>&lt;span slot="unchecked"&gt;</c>); wins over <see cref="UnCheckedChildren"/>.</summary>
    [Parameter] public RenderFragment? UncheckedContent { get; set; }

    /// <summary>Look. Default: <see cref="SwitchVariant.Pill"/>.</summary>
    [Parameter] public SwitchVariant? Variant { get; set; }

    /// <summary>Texts, e.g. <c>{ "on": "Aktif", "off": "Mati" }</c>.</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        AddCheckedAttributes(a);
        a.Add("size", Size);
        a.Add("loading", Loading);
        a.Add("disabled-reason", DisabledReason);
        a.Add("checked-children", CheckedChildren);
        a.Add("un-checked-children", UnCheckedChildren);
        a.Add("variant", Variant);
        a.AddJson("locale", Locale);
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
        builder.AddContent(0, ChildContent);
        AddSlot(builder, 1, "checked", CheckedContent);
        AddSlot(builder, 2, "unchecked", UncheckedContent);
    }
}

/// <summary>
/// Checkbox group (<c>&lt;eui-checkbox-group&gt;</c>). Use <c>@bind-Value</c> for the checked values.
/// <code>
/// &lt;EuiCheckboxGroup Options="items" @bind-Value="chosen" Name="items" /&gt;
/// @code {
///     ChoiceOption[] items = [new("chair", "Office chairs"), new("toner", "Printer toner")];
///     IReadOnlyList&lt;string&gt; chosen = [];
/// }
/// </code>
/// With <see cref="ValueChanged"/> bound the element does not change by itself: the app's value drives it.
/// <see cref="EuiCheckbox"/> children (with a Value) come after the options. Parts: root, item.
/// </summary>
public sealed class EuiCheckboxGroup : EuiComponentBase, IDisposable
{
    private readonly EuiFieldValidation _validation;

    /// <summary>Creates the group.</summary>
    public EuiCheckboxGroup() => _validation = new(() => _ = InvokeAsync(StateHasChanged));

    /// <inheritdoc />
    protected override string TagName => "eui-checkbox-group";

    /// <summary>The options.</summary>
    [Parameter] public IEnumerable<ChoiceOption>? Options { get; set; }

    /// <summary>The checked values.</summary>
    [Parameter] public IReadOnlyList<string>? Value { get; set; }

    /// <summary>The checked values changed (for <c>@bind-Value</c>).</summary>
    [Parameter] public EventCallback<IReadOnlyList<string>> ValueChanged { get; set; }

    /// <summary>The bound field (set by <c>@bind-Value</c>), for validation inside an <c>EditForm</c>.</summary>
    [Parameter] public Expression<Func<IReadOnlyList<string>?>>? ValueExpression { get; set; }

    [CascadingParameter] private EditContext? CascadedEditContext { get; set; }

    /// <summary>The checked values at the start (uncontrolled).</summary>
    [Parameter] public IReadOnlyList<string>? DefaultValue { get; set; }

    /// <summary>Disables every checkbox.</summary>
    [Parameter] public bool Disabled { get; set; }

    /// <summary>Form field name of every checkbox (a post sends each checked value).</summary>
    [Parameter] public string? Name { get; set; }

    /// <summary>Accessible name of the group.</summary>
    [Parameter] public string? AriaLabel { get; set; }

    /// <summary>Id of the element that names the group.</summary>
    [Parameter] public string? AriaLabelledBy { get; set; }

    /// <summary>Validation status: <see cref="FieldStatus.Error"/> marks the group and every checkbox invalid. Inside an <c>EditForm</c> a field with validation messages shows it.</summary>
    [Parameter] public FieldStatus? Status { get; set; }

    /// <summary>Ids of the elements that describe the group (e.g. its error text).</summary>
    [Parameter] public string? AriaDescribedBy { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euichange"];

    /// <inheritdoc />
    protected override IEnumerable<string> PreventDefaultEvents => ValueChanged.HasDelegate ? ["euichange"] : [];

    /// <inheritdoc />
    protected override void OnParametersSet() => _validation.Update(CascadedEditContext, ValueExpression);

    /// <summary>Stops listening to the edit context.</summary>
    public void Dispose() => _validation.Dispose();

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        if (Options is not null) a.AddJson("options", ChoiceOption.ToJson(Options));
        if (Value is not null || ValueChanged.HasDelegate) a.AddJson("value", Value ?? []);
        a.AddJson("default-value", DefaultValue);
        a.Add("disabled", Disabled);
        a.Add("name", Name);
        a.Add("status", _validation.Invalid ? FieldStatus.Error : Status);
        a.Add("aria-label", AriaLabel);
        a.Add("aria-labelledby", AriaLabelledBy);
        a.Add("aria-describedby", AriaDescribedBy);
        if (ValueChanged.HasDelegate) AddHandler(a, "euichange", HandleChange);
    }

    private async Task HandleChange(EuiEventArgs e)
    {
        if (!EuiDetail.TryGet(e.Detail, "value", out var raw)) return;
        await ValueChanged.InvokeAsync(EuiDetail.Strings(raw));
        _validation.NotifyChanged();
    }
}

/// <summary>
/// Radio group (<c>&lt;eui-radio-group&gt;</c>). Use <c>@bind-Value</c> for the chosen value.
/// <code>
/// &lt;EuiRadioGroup Options="deliveries" @bind-Value="delivery" Name="delivery" /&gt;
/// &lt;EuiRadioGroup Options="periods" @bind-Value="period" OptionType="RadioOptionType.Button" ButtonStyle="RadioButtonStyle.Solid" /&gt;
/// </code>
/// With <see cref="ValueChanged"/> bound the element does not change by itself: the app's value drives it.
/// <see cref="EuiRadio"/> children (with a Value) come after the options. Parts: root, item.
/// </summary>
public sealed class EuiRadioGroup : EuiComponentBase, IDisposable
{
    private readonly EuiFieldValidation _validation;

    /// <summary>Creates the group.</summary>
    public EuiRadioGroup() => _validation = new(() => _ = InvokeAsync(StateHasChanged));

    /// <inheritdoc />
    protected override string TagName => "eui-radio-group";

    /// <summary>The options.</summary>
    [Parameter] public IEnumerable<ChoiceOption>? Options { get; set; }

    /// <summary>The chosen value; null is none.</summary>
    [Parameter] public string? Value { get; set; }

    /// <summary>The chosen value changed (for <c>@bind-Value</c>).</summary>
    [Parameter] public EventCallback<string?> ValueChanged { get; set; }

    /// <summary>The bound field (set by <c>@bind-Value</c>), for validation inside an <c>EditForm</c>.</summary>
    [Parameter] public Expression<Func<string?>>? ValueExpression { get; set; }

    [CascadingParameter] private EditContext? CascadedEditContext { get; set; }

    /// <summary>The chosen value at the start (uncontrolled).</summary>
    [Parameter] public string? DefaultValue { get; set; }

    /// <summary>Look of the options. Default: <see cref="RadioOptionType.Default"/>.</summary>
    [Parameter] public RadioOptionType? OptionType { get; set; }

    /// <summary>Look of the chosen segment (button look). Default: <see cref="RadioButtonStyle.Outline"/>.</summary>
    [Parameter] public RadioButtonStyle? ButtonStyle { get; set; }

    /// <summary>Size (button look). Default: middle, or the provider's size.</summary>
    [Parameter] public EuiSize? Size { get; set; }

    /// <summary>Disables every radio.</summary>
    [Parameter] public bool Disabled { get; set; }

    /// <summary>Form field name of the radios (generated when not set).</summary>
    [Parameter] public string? Name { get; set; }

    /// <summary>Accessible name of the group.</summary>
    [Parameter] public string? AriaLabel { get; set; }

    /// <summary>Id of the element that names the group.</summary>
    [Parameter] public string? AriaLabelledBy { get; set; }

    /// <summary>Ids of the elements that describe the group (e.g. its error text).</summary>
    [Parameter] public string? AriaDescribedBy { get; set; }

    /// <summary>Validation status: <see cref="FieldStatus.Error"/> marks the group and every radio invalid. Inside an <c>EditForm</c> a field with validation messages shows it.</summary>
    [Parameter] public FieldStatus? Status { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euichange"];

    /// <inheritdoc />
    protected override IEnumerable<string> PreventDefaultEvents => ValueChanged.HasDelegate ? ["euichange"] : [];

    /// <inheritdoc />
    protected override void OnParametersSet() => _validation.Update(CascadedEditContext, ValueExpression);

    /// <summary>Stops listening to the edit context.</summary>
    public void Dispose() => _validation.Dispose();

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        if (Options is not null) a.AddJson("options", ChoiceOption.ToJson(Options));
        if (ValueChanged.HasDelegate) a.AddRaw("value", Value ?? "");
        else a.Add("value", Value);
        a.Add("default-value", DefaultValue);
        a.Add("option-type", OptionType);
        a.Add("button-style", ButtonStyle);
        a.Add("size", Size);
        a.Add("disabled", Disabled);
        a.Add("name", Name);
        a.Add("status", _validation.Invalid ? FieldStatus.Error : Status);
        a.Add("aria-label", AriaLabel);
        a.Add("aria-labelledby", AriaLabelledBy);
        a.Add("aria-describedby", AriaDescribedBy);
        if (ValueChanged.HasDelegate) AddHandler(a, "euichange", HandleChange);
    }

    private async Task HandleChange(EuiEventArgs e)
    {
        await ValueChanged.InvokeAsync(EuiDetail.Str(e.Detail, "value"));
        _validation.NotifyChanged();
    }
}
