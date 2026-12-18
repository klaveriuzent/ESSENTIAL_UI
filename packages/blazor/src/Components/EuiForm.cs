using System.ComponentModel.DataAnnotations;
using System.Linq.Expressions;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Forms;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Form layout (<c>&lt;eui-form&gt;</c>) for Blazor's own forms: labels, columns, required marks and
/// field-wide settings (<see cref="Size"/>, <see cref="Disabled"/>, <see cref="Variant"/> reach every
/// field inside, under the field's own parameters). Validation stays with <c>EditForm</c> and data
/// annotations; <see cref="EuiFormItem"/> shows each field's messages.
/// <code>
/// &lt;EuiForm Model="order" OnValidSubmit="Save" Layout="FormLayout.Vertical"&gt;
///     &lt;DataAnnotationsValidator /&gt;
///     &lt;EuiFormItem Label="Vendor" For="() =&gt; order.Vendor"&gt;
///         &lt;EuiInput @bind-Value="order.Vendor" /&gt;
///     &lt;/EuiFormItem&gt;
///     &lt;EuiButton Type="ButtonType.Primary" HtmlType="ButtonHtmlType.Submit"&gt;Save&lt;/EuiButton&gt;
/// &lt;/EuiForm&gt;
/// </code>
/// With <see cref="Model"/> or <see cref="EditContext"/> it renders the <c>EditForm</c> itself; without
/// them, put it inside your own <c>EditForm</c>. Inside a form the element draws a <c>&lt;div&gt;</c>, so
/// the <c>EditForm</c> submits. Part: root.
/// </summary>
public sealed class EuiForm : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-form";

    /// <summary>Where labels sit. Default: <see cref="FormLayout.Horizontal"/>.</summary>
    [Parameter] public FormLayout? Layout { get; set; }

    /// <summary>Label column span out of 24 (horizontal layout), e.g. 6.</summary>
    [Parameter] public int? LabelCol { get; set; }

    /// <summary>Field column span out of 24 (horizontal layout), e.g. 18.</summary>
    [Parameter] public int? WrapperCol { get; set; }

    /// <summary>Label width in the horizontal layout (<c>"120"</c> = px, or a CSS length); replaces <see cref="LabelCol"/>.</summary>
    [Parameter] public string? LabelWidth { get; set; }

    /// <summary>Label alignment in the horizontal layout. Default: <see cref="FormLabelAlign.Left"/>.</summary>
    [Parameter] public FormLabelAlign? LabelAlign { get; set; }

    /// <summary>":" after labels (horizontal layout).</summary>
    [Parameter] public bool Colon { get; set; }

    /// <summary>Mark on labels. Default: <see cref="FormRequiredMark.Shown"/>.</summary>
    [Parameter] public FormRequiredMark? RequiredMark { get; set; }

    /// <summary>Size of every field inside.</summary>
    [Parameter] public EuiSize? Size { get; set; }

    /// <summary>Disables every field inside.</summary>
    [Parameter] public bool Disabled { get; set; }

    /// <summary>Look of every field inside.</summary>
    [Parameter] public FieldVariant? Variant { get; set; }

    /// <summary>Form name: field ids become <c>name_field</c>.</summary>
    [Parameter] public string? Name { get; set; }

    /// <summary>Texts, e.g. <c>{ "optional": "opsional" }</c>.</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <summary>The model of the <c>EditForm</c> this component renders (or give <see cref="EditContext"/>).</summary>
    [Parameter] public object? Model { get; set; }

    /// <summary>The edit context of the <c>EditForm</c> this component renders (instead of <see cref="Model"/>).</summary>
    [Parameter] public EditContext? EditContext { get; set; }

    /// <summary>Submitted (the app validates itself). Only with <see cref="Model"/> / <see cref="EditContext"/>.</summary>
    [Parameter] public EventCallback<EditContext> OnSubmit { get; set; }

    /// <summary>Submitted and valid. Only with <see cref="Model"/> / <see cref="EditContext"/>.</summary>
    [Parameter] public EventCallback<EditContext> OnValidSubmit { get; set; }

    /// <summary>Submitted and invalid. Only with <see cref="Model"/> / <see cref="EditContext"/>.</summary>
    [Parameter] public EventCallback<EditContext> OnInvalidSubmit { get; set; }

    /// <summary>The <c>EditForm</c>'s form name, for posts from statically rendered pages.</summary>
    [Parameter] public string? FormName { get; set; }

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        a.Add("layout", Layout);
        a.Add("label-col", LabelCol);
        a.Add("wrapper-col", WrapperCol);
        a.Add("label-width", LabelWidth);
        a.Add("label-align", LabelAlign);
        a.Add("colon", Colon);
        a.Add("required-mark", RequiredMark);
        a.Add("size", Size);
        a.Add("disabled", Disabled);
        a.Add("variant", Variant);
        a.Add("name", Name);
        a.AddJson("locale", Locale);
    }

    /// <inheritdoc />
    protected override void BuildRenderTree(RenderTreeBuilder builder)
    {
        if (Model is null && EditContext is null)
        {
            base.BuildRenderTree(builder);
            return;
        }
        builder.OpenComponent<EditForm>(0);
        if (EditContext is not null) builder.AddComponentParameter(1, nameof(EditForm.EditContext), EditContext);
        else builder.AddComponentParameter(2, nameof(EditForm.Model), Model);
        if (OnSubmit.HasDelegate) builder.AddComponentParameter(3, nameof(EditForm.OnSubmit), OnSubmit);
        if (OnValidSubmit.HasDelegate) builder.AddComponentParameter(4, nameof(EditForm.OnValidSubmit), OnValidSubmit);
        if (OnInvalidSubmit.HasDelegate) builder.AddComponentParameter(5, nameof(EditForm.OnInvalidSubmit), OnInvalidSubmit);
        if (FormName is not null) builder.AddComponentParameter(6, nameof(EditForm.FormName), FormName);
        builder.AddComponentParameter(7, nameof(EditForm.ChildContent), (RenderFragment<EditContext>)(_ => base.BuildRenderTree));
        builder.CloseComponent();
    }
}

/// <summary>
/// A labelled field of an <see cref="EuiForm"/> (<c>&lt;eui-form-item&gt;</c>): the label tied to the
/// field inside, the required mark, help and extra text, and the validation messages of the field named
/// by <see cref="For"/> in the library's look (the field gets aria-invalid and aria-describedby).
/// <code>
/// &lt;EuiFormItem Label="Email" For="() =&gt; order.Email" Extra="We send the PO here" Tooltip="The vendor's sales contact"&gt;
///     &lt;EuiInput @bind-Value="order.Email" /&gt;
/// &lt;/EuiFormItem&gt;
/// </code>
/// A <c>[Required]</c> attribute on that property shows the * (or set <see cref="Required"/>). Messages
/// come from the <c>EditForm</c>'s validation (data annotations, a ValidationMessageStore, ...).
/// Parts: root, label-col, label, required, optional, tooltip, wrapper, control, feedback, help, extra.
/// </summary>
public sealed class EuiFormItem : EuiComponentBase, IDisposable
{
    private readonly EuiFieldValidation _validation;
    private Expression<Func<object?>>? _for;
    private bool _requiredByModel;

    /// <summary>Creates the item.</summary>
    public EuiFormItem() => _validation = new(() => _ = InvokeAsync(StateHasChanged));

    /// <inheritdoc />
    protected override string TagName => "eui-form-item";

    /// <summary>The label.</summary>
    [Parameter] public string? Label { get; set; }

    /// <summary>The model property the item shows messages of, e.g. <c>() =&gt; order.Email</c>.</summary>
    [Parameter] public Expression<Func<object?>>? For { get; set; }

    [CascadingParameter] private EditContext? CascadedEditContext { get; set; }

    /// <summary>Shows the * (default: from a <c>[Required]</c> attribute on the <see cref="For"/> property).</summary>
    [Parameter] public bool? Required { get; set; }

    /// <summary>Text below the field (shown instead of the messages).</summary>
    [Parameter] public string? Help { get; set; }

    /// <summary>Extra hint below the field.</summary>
    [Parameter] public string? Extra { get; set; }

    /// <summary>A ? after the label that shows this hint.</summary>
    [Parameter] public string? Tooltip { get; set; }

    /// <summary>Forces a status (default: error while the field has messages).</summary>
    [Parameter] public FormItemStatus? ValidateStatus { get; set; }

    /// <summary>A status icon after the field.</summary>
    [Parameter] public bool HasFeedback { get; set; }

    /// <summary>This item's mark, over the form's.</summary>
    [Parameter] public FormRequiredMark? RequiredMark { get; set; }

    /// <summary>This item's label column span out of 24.</summary>
    [Parameter] public int? LabelCol { get; set; }

    /// <summary>This item's field column span out of 24.</summary>
    [Parameter] public int? WrapperCol { get; set; }

    /// <summary>This item's label width (horizontal layout).</summary>
    [Parameter] public string? LabelWidth { get; set; }

    /// <summary>Only the field: no label, no spacing.</summary>
    [Parameter] public bool NoStyle { get; set; }

    /// <summary>
    /// Field name for the element's own validation (pages without an <c>EditForm</c>, with <see cref="Rules"/>).
    /// </summary>
    [Parameter] public string? Name { get; set; }

    /// <summary>
    /// Rules for the element's own validation, e.g. <c>[{ "required": true }, { "type": "email" }]</c>
    /// (pages without an <c>EditForm</c>; with one, use data annotations).
    /// </summary>
    [Parameter] public JsonArray? Rules { get; set; }

    /// <inheritdoc />
    protected override void OnParametersSet()
    {
        _validation.Update(CascadedEditContext, For);
        if (!ReferenceEquals(For, _for))
        {
            // @For makes a new lambda each render; the attribute lookup only depends on the member
            _for = For;
            _requiredByModel = For is not null && Member(For.Body)?.IsDefined(typeof(RequiredAttribute), inherit: true) == true;
        }
    }

    /// <summary>The property or field an accessor reads (casts to object unwrapped).</summary>
    private static System.Reflection.MemberInfo? Member(Expression body) =>
        (body is UnaryExpression { NodeType: ExpressionType.Convert or ExpressionType.ConvertChecked } u ? u.Operand : body) is MemberExpression m ? m.Member : null;

    /// <summary>Stops listening to the edit context.</summary>
    public void Dispose() => _validation.Dispose();

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        a.Add("name", Name);
        a.Add("label", Label);
        a.Add("required", Required ?? _requiredByModel);
        a.Add("help", Help);
        a.Add("extra", Extra);
        a.Add("tooltip", Tooltip);
        a.Add("validate-status", ValidateStatus);
        a.Add("has-feedback", HasFeedback);
        a.Add("required-mark", RequiredMark);
        a.Add("label-col", LabelCol);
        a.Add("wrapper-col", WrapperCol);
        a.Add("label-width", LabelWidth);
        a.Add("no-style", NoStyle);
        a.AddJson("rules", Rules);
        var messages = _validation.Messages.ToList();
        if (messages.Count > 0) a.AddJson("errors", messages);
    }
}
