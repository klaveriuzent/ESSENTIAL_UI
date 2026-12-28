using System.Linq.Expressions;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization;
using System.Text.Json.Serialization.Metadata;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Forms;

namespace EssentialUI.Blazor;

/// <summary>
/// Select (<c>&lt;eui-select&gt;</c>): a single or multiple choice list with search, groups and table
/// rows. Values are text (numbers in the options compare equal to their text). Use
/// <c>@bind-Value</c> for one value, or <see cref="EuiSelectBase{TOption}.Multiple"/> with <c>@bind-Values</c>.
/// <code>
/// &lt;EuiSelect Options="vendors" @bind-Value="vendor" Name="vendor" Placeholder="Choose a vendor" AllowClear /&gt;
/// &lt;EuiSelect Options="items" Multiple @bind-Values="chosen" /&gt;
/// @code {
///     SelectOption[] vendors = [new("alfa", "PT Alfa Jaya"), new("beta", "CV Beta Mandiri")];
///     SelectOption[] items = [new("chair", "Office chairs"), SelectOption.Group("Supplies", [new("toner", "Printer toner")])];
///     string? vendor; IReadOnlyList&lt;string&gt; chosen = [];
/// }
/// </code>
/// Options of your own type (e.g. rows shown with <see cref="EuiSelectBase{TOption}.Columns"/>): pass them with the
/// source-generated <see cref="EuiSelectBase{TOption}.OptionTypeInfo"/>; each must have <c>value</c> and <c>label</c> JSON
/// properties. <see cref="SelectOption"/> and <see cref="JsonObject"/> need no type info. Native
/// <c>&lt;option&gt;</c> children also work when <see cref="EuiSelectBase{TOption}.Options"/> is not given (then write
/// <c>TOption="SelectOption"</c>, as there is nothing to infer it from).
/// Security: every property of an option is written into the page, so pass only what the list shows.
/// <see cref="EuiSelectBase{TOption}.OnChange"/> hands out the server-side objects of <see cref="EuiSelectBase{TOption}.Options"/> found by value,
/// never the browser's copy of an option.
/// With a value binding the value is always written, so the app's value drives the select; hidden
/// inputs carry it in a native form post (one per value in multiple mode).
/// Inside an <c>EditForm</c>, <c>@bind-Value</c> / <c>@bind-Values</c> also name the field: a change
/// validates it, and while it has validation messages the select shows <c>status="error"</c>.
/// Not available from .NET (JavaScript functions): optionRender, popupRender, tagRender, a custom
/// filterOption, a column's render.
/// Parts: root, value, placeholder, tag, search, arrow, clear, popup, header, list, group, option, empty.
/// </summary>
/// <typeparam name="TOption">The option type.</typeparam>
public sealed class EuiSelect<TOption> : EuiSelectBase<TOption>
{
    /// <summary>The chosen value (single mode); null is none.</summary>
    [Parameter] public string? Value { get; set; }

    /// <summary>The value changed (single mode), for <c>@bind-Value</c>.</summary>
    [Parameter] public EventCallback<string?> ValueChanged { get; set; }

    /// <summary>The chosen values (<see cref="EuiSelectBase{TOption}.Multiple"/>).</summary>
    [Parameter] public IReadOnlyList<string>? Values { get; set; }

    /// <summary>The values changed (<see cref="EuiSelectBase{TOption}.Multiple"/>), for <c>@bind-Values</c>.</summary>
    [Parameter] public EventCallback<IReadOnlyList<string>> ValuesChanged { get; set; }

    /// <summary>The bound field (set by <c>@bind-Value</c>), for validation inside an <c>EditForm</c>.</summary>
    [Parameter] public Expression<Func<string?>>? ValueExpression { get; set; }

    /// <summary>The bound field (set by <c>@bind-Values</c>), for validation inside an <c>EditForm</c>.</summary>
    [Parameter] public Expression<Func<IReadOnlyList<string>>>? ValuesExpression { get; set; }

    /// <summary>The first value (uncontrolled, single mode).</summary>
    [Parameter] public string? DefaultValue { get; set; }

    /// <summary>The first values (uncontrolled, <see cref="EuiSelectBase{TOption}.Multiple"/>).</summary>
    [Parameter] public IReadOnlyList<string>? DefaultValues { get; set; }

    private protected override void UpdateValidation(EditContext? context)
    {
        if (Multiple) Validation.Update(context, ValuesExpression);
        else Validation.Update(context, ValueExpression);
    }

    private protected override void AddValueAttributes(EuiAttributes a)
    {
        if (Multiple)
        {
            if (Values is not null || ValuesChanged.HasDelegate) a.AddJson("value", Values ?? []);
            if (DefaultValues is not null) a.AddJson("default-value", DefaultValues);
        }
        else
        {
            if (Value is not null) a.AddJsonString("value", Value);
            else if (ValueChanged.HasDelegate) a.AddRaw("value", "null");
            a.AddJsonString("default-value", DefaultValue);
        }
    }

    private protected override bool BindsValue => ValueChanged.HasDelegate || ValuesChanged.HasDelegate;

    private protected override Task RaiseValueChanged(IReadOnlyList<string> values) =>
        Multiple ? ValuesChanged.InvokeAsync(values) : ValueChanged.InvokeAsync(values.Count > 0 ? values[0] : null);
}

/// <summary>
/// What <see cref="EuiSelect{TOption}"/> and <see cref="EuiSelectOf{TOption, TValue}"/> share: the
/// options, the look, the form field and the events; they differ in the type of the value.
/// </summary>
/// <typeparam name="TOption">The option type.</typeparam>
public abstract class EuiSelectBase<TOption> : EuiComponentBase, IDisposable
{
    private protected EuiSelectBase() => Validation = new(() => _ = InvokeAsync(StateHasChanged));

    // the EditForm field bound by the value expression
    private protected EuiFieldValidation Validation { get; }

    /// <inheritdoc />
    protected override string TagName => "eui-select";

    /// <summary>The options.</summary>
    [Parameter] public IEnumerable<TOption>? Options { get; set; }

    /// <summary>
    /// Source-generated JSON type info of <typeparamref name="TOption"/>, e.g. <c>AppJson.Default.Item</c>.
    /// Not needed for <see cref="SelectOption"/>, <see cref="JsonNode"/> or <see cref="JsonObject"/>.
    /// </summary>
    [Parameter] public JsonTypeInfo<TOption>? OptionTypeInfo { get; set; }

    [CascadingParameter] private EditContext? CascadedEditContext { get; set; }

    /// <summary>Several values, shown as tags (the element's <c>mode="multiple"</c>).</summary>
    [Parameter] public bool Multiple { get; set; }

    /// <summary>Typing filters the options (always on in multiple mode).</summary>
    [Parameter] public bool ShowSearch { get; set; }

    /// <summary>False turns the built-in filtering off (e.g. when the app filters in <see cref="OnSearch"/>).</summary>
    [Parameter] public bool? FilterOption { get; set; }

    /// <summary>Shows a clear button.</summary>
    [Parameter] public bool AllowClear { get; set; }

    /// <summary>Shows a spinner, a "Loading…" row (read out) and aria-busy (e.g. while options load).</summary>
    [Parameter] public bool Loading { get; set; }

    /// <summary>Loading the options failed: shows the built-in message with "Try again" (see <see cref="OnRetry"/>).</summary>
    [Parameter] public bool LoadFailed { get; set; }

    /// <summary>Loading the options failed: this message with "Try again" (wins over <see cref="LoadFailed"/>).</summary>
    [Parameter] public string? LoadError { get; set; }

    /// <summary>Multiple mode: tags shown before a "+n" tag that names the rest for screen readers.</summary>
    [Parameter] public int? MaxTagCount { get; set; }

    /// <summary>Placeholder text.</summary>
    [Parameter] public string? Placeholder { get; set; }

    /// <summary>Text when no option matches.</summary>
    [Parameter] public string? NotFoundContent { get; set; }

    /// <summary>Height of the list in pixels. Default: 256.</summary>
    [Parameter] public int? ListHeight { get; set; }

    /// <summary>Shows the options as table rows with these columns.</summary>
    [Parameter] public IReadOnlyList<SelectColumn>? Columns { get; set; }

    /// <summary>Width of the list in pixels (default: the field's width).</summary>
    [Parameter] public int? PopupWidth { get; set; }

    /// <summary>Classes on the list (alias of the popup part).</summary>
    [Parameter] public string? PopupClassName { get; set; }

    /// <summary>Inline style of the list: CSS property to value.</summary>
    [Parameter] public IReadOnlyDictionary<string, string>? PopupStyle { get; set; }

    /// <summary>Size. Default: middle, or the provider's size.</summary>
    [Parameter] public EuiSize? Size { get; set; }

    /// <summary>Validation status.</summary>
    [Parameter] public FieldStatus? Status { get; set; }

    /// <summary>Disabled.</summary>
    [Parameter] public bool Disabled { get; set; }

    /// <summary>Look.</summary>
    [Parameter] public FieldVariant? Variant { get; set; }

    /// <summary>Form field name: hidden inputs carry the value.</summary>
    [Parameter] public string? Name { get; set; }

    /// <summary>Blocks submitting the form while nothing is chosen.</summary>
    [Parameter] public bool Required { get; set; }

    /// <summary>The id of the form the hidden inputs belong to.</summary>
    [Parameter] public string? Form { get; set; }

    /// <summary>Accessible name.</summary>
    [Parameter] public string? AriaLabel { get; set; }

    /// <summary>Id of the element that names the select.</summary>
    [Parameter] public string? AriaLabelledBy { get; set; }

    /// <summary>Ids of the elements that describe the select (help, error).</summary>
    [Parameter] public string? AriaDescribedBy { get; set; }

    /// <summary>Texts of the select.</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <summary>A value was chosen, removed or cleared: the values and their options.</summary>
    [Parameter] public EventCallback<SelectChangeEventArgs<TOption>> OnChange { get; set; }

    /// <summary>The search text changed.</summary>
    [Parameter] public EventCallback<string> OnSearch { get; set; }

    /// <summary>The list opened (true) or closed (false).</summary>
    [Parameter] public EventCallback<bool> OnOpenChange { get; set; }

    /// <summary>"Try again" next to the load error was pressed (or Enter in the empty list).</summary>
    [Parameter] public EventCallback OnRetry { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euichange", "euisearch", "euiopenchange", "euiretry"];

    // the options of the current Options by value text: events resolve options here, never from the browser's copy
    private Dictionary<string, TOption>? _byValue;

    private JsonTypeInfo<TOption> TypeInfo => EuiJson.Resolve(OptionTypeInfo, nameof(OptionTypeInfo));

    // the value parameters of the derived select
    private protected abstract void UpdateValidation(EditContext? context);
    private protected abstract void AddValueAttributes(EuiAttributes a);
    private protected abstract bool BindsValue { get; }
    private protected abstract Task RaiseValueChanged(IReadOnlyList<string> values);

    /// <inheritdoc />
    protected override void OnParametersSet() => UpdateValidation(CascadedEditContext);

    /// <summary>Stops listening to the edit context.</summary>
    public void Dispose() => Validation.Dispose();

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        _byValue = null;
        if (Options is not null)
        {
            var info = TypeInfo;
            var list = new JsonArray();
            _byValue = new(StringComparer.Ordinal);
            foreach (var option in Options)
            {
                var node = JsonSerializer.SerializeToNode(option, info);
                list.Add(node);
                if (node is JsonObject o && EuiJson.KeyText(o["value"]) is { } value) _byValue.TryAdd(value, option);
                // groups of SelectOption: their options are SelectOption too
                if (option is SelectOption { Options: { } children } && typeof(TOption) == typeof(SelectOption))
                    foreach (var child in children)
                        if (child.Value is not null) _byValue.TryAdd(child.Value, (TOption)(object)child);
            }
            a.AddJson("options", list);
        }
        if (Multiple) a.Add("mode", "multiple");
        AddValueAttributes(a);
        a.Add("show-search", ShowSearch);
        a.AddState("filter-option", FilterOption);
        a.Add("allow-clear", AllowClear);
        a.Add("loading", Loading);
        a.Add("load-error", !string.IsNullOrEmpty(LoadError) ? LoadError : LoadFailed ? "true" : null);
        a.Add("max-tag-count", MaxTagCount);
        a.Add("placeholder", Placeholder);
        a.Add("not-found-content", NotFoundContent);
        a.Add("list-height", ListHeight);
        if (Columns is not null)
        {
            var cols = new JsonArray();
            foreach (var c in Columns) cols.Add((JsonNode)c.ToJson());
            a.AddJson("columns", cols);
        }
        a.Add("popup-width", PopupWidth);
        a.Add("popup-class-name", PopupClassName);
        a.AddJson("popup-style", PopupStyle);
        a.Add("size", Size);
        a.Add("status", Validation.Invalid ? FieldStatus.Error : Status);
        a.Add("disabled", Disabled);
        a.Add("variant", Variant);
        a.Add("name", Name);
        a.Add("required", Required);
        a.Add("form", Form);
        a.Add("aria-label", AriaLabel);
        a.Add("aria-labelledby", AriaLabelledBy);
        a.Add("aria-describedby", AriaDescribedBy);
        a.AddJson("locale", Locale);
        if (BindsValue || OnChange.HasDelegate) AddHandler(a, "euichange", HandleChange);
        if (OnSearch.HasDelegate) AddHandler(a, "euisearch", e => EuiDetail.Str(e.Detail, "value") is { } v ? OnSearch.InvokeAsync(v) : Task.CompletedTask);
        if (OnOpenChange.HasDelegate)
            AddHandler(a, "euiopenchange", e => EuiDetail.Bool(e.Detail, "open") is bool v ? OnOpenChange.InvokeAsync(v) : Task.CompletedTask);
        if (OnRetry.HasDelegate) AddHandler(a, "euiretry", _ => OnRetry.InvokeAsync());
    }

    private async Task HandleChange(EuiEventArgs e)
    {
        if (!EuiDetail.TryGet(e.Detail, "value", out var raw)) return;
        IReadOnlyList<string> values = raw.ValueKind == JsonValueKind.Array ? EuiDetail.Strings(raw) : EuiDetail.Text(raw) is { } one ? [one] : [];
        await RaiseValueChanged(values);
        Validation.NotifyChanged();
        if (OnChange.HasDelegate)
        {
            var options = new List<TOption>();
            foreach (var v in values)
                if (_byValue?.TryGetValue(v, out var option) == true) options.Add(option);
            await OnChange.InvokeAsync(new SelectChangeEventArgs<TOption>(values, options));
        }
    }
}

/// <summary>An option of <see cref="EuiSelect{TOption}"/> / <see cref="EuiSelectOf{TOption, TValue}"/>, or a group of options (<see cref="Group"/>).</summary>
/// <param name="Value">The value (null for a group).</param>
/// <param name="Label">The text shown.</param>
public sealed record SelectOption(string? Value, string? Label)
{
    /// <summary>Cannot be chosen.</summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingDefault)]
    public bool Disabled { get; init; }

    /// <summary>The options of a group.</summary>
    public IReadOnlyList<SelectOption>? Options { get; init; }

    /// <summary>A group of options under a heading.</summary>
    public static SelectOption Group(string label, IReadOnlyList<SelectOption> options) => new(null, label) { Options = options };
}

/// <summary>A column of a select shown as table rows.</summary>
/// <param name="Title">Header text.</param>
/// <param name="DataIndex">The JSON property of the option shown in the column.</param>
public sealed record SelectColumn(string? Title, string DataIndex)
{
    /// <summary>Width in pixels.</summary>
    public double? Width { get; init; }
    /// <summary>Text alignment.</summary>
    public ColumnAlign? Align { get; init; }
    /// <summary>Unique key (default: the data index).</summary>
    public string? Key { get; init; }

    /// <summary>The column as the JSON the element reads.</summary>
    public JsonObject ToJson()
    {
        var o = new JsonObject { ["dataIndex"] = DataIndex };
        if (Title is not null) o["title"] = Title;
        if (Width is double w) o["width"] = w;
        if (Align is ColumnAlign a) o["align"] = EuiEnum.ToAttribute(a);
        if (Key is not null) o["key"] = Key;
        return o;
    }
}

/// <summary>The select's value changed.</summary>
/// <typeparam name="TOption">The option type.</typeparam>
/// <param name="Values">The chosen values (one or none in single mode).</param>
/// <param name="Options">The matching objects of the select's own <c>Options</c>, found by value on the server (values not in it, e.g. from native &lt;option&gt; children or groups of an own type, have none).</param>
public sealed record SelectChangeEventArgs<TOption>(IReadOnlyList<string> Values, IReadOnlyList<TOption> Options);
