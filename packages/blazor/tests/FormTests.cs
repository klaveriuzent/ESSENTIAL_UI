using System.ComponentModel.DataAnnotations;
using System.Linq.Expressions;
using System.Text.Json.Nodes;
using EssentialUI.Blazor;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Forms;
using Microsoft.AspNetCore.Components.Web;

/// <summary>Render and EditForm tests of EuiForm and EuiFormItem.</summary>
static class FormTests
{
    public static async Task Run(HtmlRenderer renderer, Action<string, bool, string> check)
    {
        async Task<string> Render<T>(Dictionary<string, object?> parameters) where T : IComponent =>
            await renderer.Dispatcher.InvokeAsync(async () =>
                (await renderer.RenderComponentAsync<T>(ParameterView.FromDictionary(parameters))).ToHtmlString());
        RenderFragment Text(string text) => b => b.AddContent(0, text);
        const string Q = "&quot;";

        // ---------- static HTML
        var html = await Render<EuiForm>(new()
        {
            ["Layout"] = FormLayout.Vertical, ["LabelCol"] = 6, ["WrapperCol"] = 18, ["LabelWidth"] = "120", ["LabelAlign"] = FormLabelAlign.Right, ["Colon"] = true,
            ["RequiredMark"] = FormRequiredMark.Optional, ["Size"] = EuiSize.Large, ["Disabled"] = true, ["Variant"] = FieldVariant.Filled, ["Name"] = "po",
            ["ChildContent"] = Text("fields"),
        });
        check("form: typed attributes",
            html == "<eui-form layout=\"vertical\" label-col=\"6\" wrapper-col=\"18\" label-width=\"120\" label-align=\"right\" colon required-mark=\"optional\" size=\"large\" disabled variant=\"filled\" name=\"po\">fields</eui-form>", html);

        html = await Render<EuiForm>(new() { ["RequiredMark"] = FormRequiredMark.Hidden });
        check("form: hidden required mark is required-mark=\"false\"", html == "<eui-form required-mark=\"false\"></eui-form>", html);

        html = await Render<EuiFormItem>(new()
        {
            ["Label"] = "Email", ["Help"] = "Work address", ["Extra"] = "We send the PO here", ["Tooltip"] = "The vendor's sales contact", ["HasFeedback"] = true,
            ["ValidateStatus"] = FormItemStatus.Warning, ["RequiredMark"] = FormRequiredMark.Shown, ["LabelCol"] = 4, ["LabelWidth"] = "8rem", ["NoStyle"] = false,
            ["Name"] = "email", ["Rules"] = new JsonArray(new JsonObject { ["required"] = true }, new JsonObject { ["type"] = "email" }),
            ["ChildContent"] = Text("field"),
        });
        check("form item: typed attributes, rules as JSON",
            html == $"<eui-form-item name=\"email\" label=\"Email\" help=\"Work address\" extra=\"We send the PO here\" tooltip=\"The vendor&#x27;s sales contact\" validate-status=\"warning\" has-feedback required-mark=\"true\" label-col=\"4\" label-width=\"8rem\" rules=\"[{{{Q}required{Q}:true}},{{{Q}type{Q}:{Q}email{Q}}}]\">field</eui-form-item>", html);

        // ---------- EditForm: [Required] gives the mark, messages show as errors
        var model = new FormItemModel();
        var ctx = new EditContext(model);
        var messages = new ValidationMessageStore(ctx);
        RenderFragment Item(Dictionary<string, object?> parameters) => b =>
        {
            b.OpenComponent<EuiFormItem>(0);
            b.AddMultipleAttributes(1, parameters!);
            b.CloseComponent();
        };
        Dictionary<string, object?> InForm(RenderFragment content) => new() { ["Value"] = ctx, ["IsFixed"] = false, ["ChildContent"] = content };

        messages.Add(new FieldIdentifier(model, nameof(FormItemModel.Vendor)), "The Vendor field is required.");
        messages.Add(new FieldIdentifier(model, nameof(FormItemModel.Vendor)), "Unknown vendor");
        html = await Render<CascadingValue<EditContext>>(InForm(b =>
        {
            Item(new() { ["Label"] = "Vendor", ["For"] = (Expression<Func<object?>>)(() => model.Vendor) })(b);
            Item(new() { ["Label"] = "Qty", ["For"] = (Expression<Func<object?>>)(() => model.Qty) })(b);
            Item(new() { ["Label"] = "Note", ["For"] = (Expression<Func<object?>>)(() => model.Note), ["Required"] = true })(b);
        }));
        check("form item: [Required] (also through a value type) gives required; the field's messages are errors",
            html == $"<eui-form-item label=\"Vendor\" required errors=\"[{Q}The Vendor field is required.{Q},{Q}Unknown vendor{Q}]\"></eui-form-item>"
            + "<eui-form-item label=\"Qty\" required></eui-form-item><eui-form-item label=\"Note\" required></eui-form-item>", html);

        html = await Render<EuiFormItem>(new() { ["Label"] = "Vendor", ["For"] = (Expression<Func<object?>>)(() => model.Vendor) });
        check("form item: without an EditForm only the mark", html == "<eui-form-item label=\"Vendor\" required></eui-form-item>", html);

        // ---------- EuiForm renders the EditForm itself with a Model
        html = await Render<EuiForm>(new() { ["Model"] = model, ["Layout"] = FormLayout.Inline, ["ChildContent"] = Text("inside") });
        check("form: with Model it renders an EditForm (<form>) around <eui-form>",
            html.StartsWith("<form") && html.Contains("<eui-form layout=\"inline\">inside</eui-form>") && html.EndsWith("</form>"), html);

        // ---------- interactive: messages added / cleared re-render the errors
        ctx = new EditContext(model);
        messages = new ValidationMessageStore(ctx);
        var r = new CaptureRenderer();
        await r.Render<CascadingValue<EditContext>>(InForm(b => Item(new() { ["Label"] = "Vendor", ["For"] = (Expression<Func<object?>>)(() => model.Vendor) })(b)));
        var validBefore = !r.Attributes.ContainsKey("errors");
        await r.Dispatcher.InvokeAsync(() => { messages.Add(new FieldIdentifier(model, nameof(FormItemModel.Vendor)), "Unknown vendor"); ctx.NotifyValidationStateChanged(); });
        var shown = r.Attributes.TryGetValue("errors", out var errors) && errors as string == "[\"Unknown vendor\"]";
        await r.Dispatcher.InvokeAsync(() => { messages.Clear(); ctx.NotifyValidationStateChanged(); });
        var cleared = !r.Attributes.ContainsKey("errors");
        r.Dispose();
        check("form item: validation state changes re-render the errors", validBefore && shown && cleared, $"{validBefore} {shown} {cleared}");

        // ---------- EuiForm with an EditContext: valid submit reaches the app
        var submitted = false;
        r = new CaptureRenderer();
        var valid = new FormItemModel { Vendor = "PT Alfa Jaya", Qty = 2 };
        await r.Render<EuiForm>(new() { ["EditContext"] = new EditContext(valid), ["OnValidSubmit"] = EventCallback.Factory.Create<EditContext>(new object(), _ => submitted = true), ["FormName"] = "po" });
        var hasSubmit = r.Handlers.ContainsKey("onsubmit");
        if (hasSubmit) await r.Dispatcher.InvokeAsync(() => r.DispatchEventAsync(r.Handlers["onsubmit"], null, EventArgs.Empty));
        r.Dispose();
        check("form: EditForm mode wires the submit", hasSubmit && submitted, $"{hasSubmit} {submitted}");
    }
}

/// <summary>A model with data annotations, for EuiFormItem.</summary>
sealed class FormItemModel
{
    [Required] public string? Vendor { get; set; }
    [Required] public int Qty { get; set; }
    public string? Note { get; set; }
}
