using System.Linq.Expressions;
using EssentialUI.Blazor;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Forms;
using Microsoft.AspNetCore.Components.Web;

/// <summary>Render and event tests of EuiCheckbox, EuiCheckboxGroup, EuiRadio, EuiRadioGroup, EuiSwitch and EuiInputNumber.</summary>
static class ChoiceTests
{
    public static async Task Run(HtmlRenderer renderer, Action<string, bool, string> check)
    {
        async Task<string> Render<T>(Dictionary<string, object?> parameters) where T : IComponent =>
            await renderer.Dispatcher.InvokeAsync(async () =>
                (await renderer.RenderComponentAsync<T>(ParameterView.FromDictionary(parameters))).ToHtmlString());
        RenderFragment Text(string text) => b => b.AddContent(0, text);
        EventCallback<T> Cb<T>(Action<T> action) => EventCallback.Factory.Create(new object(), action);
        const string Q = "&quot;";

        // ---------- static HTML
        var html = await Render<EuiCheckbox>(new() { ["Checked"] = true, ["Indeterminate"] = true, ["Name"] = "agree", ["Value"] = "yes", ["Required"] = true, ["Status"] = FieldStatus.Error, ["ChildContent"] = Text("I agree") });
        check("checkbox: attributes and label", html == "<eui-checkbox checked name=\"agree\" value=\"yes\" indeterminate required status=\"error\">I agree</eui-checkbox>", html);

        html = await Render<EuiCheckboxGroup>(new() { ["Options"] = new[] { new ChoiceOption("chair", "Office chairs"), new ChoiceOption("toner", "Printer toner") { Disabled = true } }, ["Value"] = new[] { "toner" }, ["Name"] = "items", ["ValueChanged"] = Cb<IReadOnlyList<string>>(_ => { }) });
        check("checkbox group: options and value as JSON, name",
            html.Contains($"options=\"[{{{Q}label{Q}:{Q}Office chairs{Q},{Q}value{Q}:{Q}chair{Q}}},{{{Q}label{Q}:{Q}Printer toner{Q},{Q}value{Q}:{Q}toner{Q},{Q}disabled{Q}:true}}]\"")
            && html.Contains($"value=\"[{Q}toner{Q}]\"") && html.Contains("name=\"items\""), html);

        html = await Render<EuiCheckboxGroup>(new() { ["ValueChanged"] = Cb<IReadOnlyList<string>>(_ => { }) });
        check("checkbox group: bound empty value is written", html == "<eui-checkbox-group value=\"[]\"></eui-checkbox-group>", html);

        html = await Render<EuiRadioGroup>(new() { ["Options"] = new[] { new ChoiceOption("d", "Daily") }, ["Value"] = "d", ["OptionType"] = RadioOptionType.Button, ["ButtonStyle"] = RadioButtonStyle.Solid, ["Size"] = EuiSize.Small, ["Name"] = "period" });
        check("radio group: typed attributes",
            html.Contains("value=\"d\"") && html.Contains("option-type=\"button\"") && html.Contains("button-style=\"solid\"") && html.Contains("size=\"small\"") && html.Contains("name=\"period\""), html);

        RenderFragment Radios = b =>
        {
            b.OpenComponent<EuiRadio>(0);
            b.AddComponentParameter(1, "Value", "low");
            b.AddComponentParameter(2, "ChildContent", Text("Low"));
            b.CloseComponent();
            b.OpenComponent<EuiRadioButton>(3);
            b.AddComponentParameter(4, "Value", "high");
            b.CloseComponent();
        };
        html = await Render<EuiRadioGroup>(new() { ["ValueChanged"] = Cb<string?>(_ => { }), ["ChildContent"] = Radios });
        check("radio group: bound null value is written empty; radio children",
            html == "<eui-radio-group value=\"\"><eui-radio value=\"low\">Low</eui-radio><eui-radio-button value=\"high\"></eui-radio-button></eui-radio-group>", html);

        html = await Render<EuiSwitch>(new() { ["DefaultChecked"] = true, ["Size"] = SwitchSize.Small, ["Variant"] = SwitchVariant.Segmented, ["Loading"] = true, ["CheckedChildren"] = "EN", ["UnCheckedChildren"] = "ID", ["Name"] = "lang", ["AriaLabel"] = "Language" });
        check("switch: typed attributes",
            html == "<eui-switch default-checked name=\"lang\" aria-label=\"Language\" size=\"small\" loading checked-children=\"EN\" un-checked-children=\"ID\" variant=\"segmented\"></eui-switch>", html);

        html = await Render<EuiInputNumber>(new() { ["Value"] = 2.5m, ["Min"] = 0m, ["Max"] = 10m, ["Step"] = 0.5m, ["Precision"] = 2, ["Controls"] = false, ["ControlsLayout"] = InputNumberControlsLayout.Stacked, ["AddonBefore"] = "Rp", ["Name"] = "price", ["PrefixContent"] = Text("$") });
        check("input number: numbers in invariant culture, controls=false, layout, slots",
            html.Contains("value=\"2.5\"") && html.Contains("min=\"0\"") && html.Contains("max=\"10\"") && html.Contains("step=\"0.5\"") && html.Contains("precision=\"2\"")
            && html.Contains("controls=\"false\"") && html.Contains("controls-layout=\"stacked\"") && html.Contains("addon-before=\"Rp\"") && html.Contains("<span slot=\"prefix\">$</span>"), html);

        html = await Render<EuiInputNumber>(new() { ["ValueChanged"] = Cb<decimal?>(_ => { }) });
        check("input number: bound null value is written empty", html == "<eui-input-number value=\"\"></eui-input-number>", html);

        // ---------- interactive
        var r = new CaptureRenderer();
        bool? agreed = null;
        await r.Render<EuiCheckbox>(new() { ["Checked"] = false, ["CheckedChanged"] = Cb<bool>(v => agreed = v) });
        await r.Fire("oneuichange", "{\"checked\":true,\"value\":null}");
        check("events: checkbox CheckedChanged, change prevented and stopped",
            agreed == true && r.Attributes.ContainsKey("__internal_preventDefault_euichange") && r.Attributes.ContainsKey("__internal_stopPropagation_euichange"), agreed?.ToString() ?? "null");
        r.Dispose();

        r = new CaptureRenderer();
        await r.Render<EuiSwitch>(new());
        check("events: unbound switch toggles by itself", !r.Attributes.ContainsKey("__internal_preventDefault_euichange") && !r.Handlers.ContainsKey("oneuichange"), string.Join(",", r.Attributes.Keys));
        r.Dispose();

        r = new CaptureRenderer();
        IReadOnlyList<string>? items = null;
        await r.Render<EuiCheckboxGroup>(new() { ["ValueChanged"] = Cb<IReadOnlyList<string>>(v => items = v) });
        await r.Fire("oneuichange", "{\"value\":[\"chair\",3]}");
        check("events: checkbox group ValueChanged (numbers as text)", items is ["chair", "3"] && r.Attributes.ContainsKey("__internal_preventDefault_euichange"), string.Join(",", items ?? []));
        r.Dispose();

        r = new CaptureRenderer();
        string? chosen = "x";
        await r.Render<EuiRadioGroup>(new() { ["ValueChanged"] = Cb<string?>(v => chosen = v) });
        await r.Fire("oneuichange", "{\"value\":2}");
        check("events: radio group ValueChanged", chosen == "2", chosen ?? "null");
        r.Dispose();

        r = new CaptureRenderer();
        decimal? qty = null; decimal? changed = -1m;
        var qtyParams = new Dictionary<string, object?> { ["Value"] = qty, ["ValueChanged"] = Cb<decimal?>(v => qty = v), ["OnChange"] = Cb<decimal?>(v => changed = v) };
        await r.Render<EuiInputNumber>(qtyParams);
        await r.Fire("oneuichange", "{\"value\":1}");
        await r.Fire("oneuichange", "{\"value\":12}");
        // the app sends back the first number while the user already typed the second: the newer one stays
        qtyParams["Value"] = 1m;
        await r.Render<EuiInputNumber>(qtyParams);
        var echoKept = r.Attributes.TryGetValue("value", out var v1) && v1 as string == "12";
        await r.Fire("oneuichange", "{\"value\":null}");
        check("events: input number ValueChanged / OnChange (decimal, null), echoes do not overwrite newer typing",
            qty is null && changed is null && echoKept && !r.Attributes.ContainsKey("__internal_preventDefault_euichange"), $"{qty} {changed} {echoKept}");
        r.Dispose();

        // ---------- EditForm: changes notify the bound field; messages show status="error"
        var model = new ChoiceModel();
        var ctx = new EditContext(model);
        var messages = new ValidationMessageStore(ctx);
        messages.Add(new FieldIdentifier(model, nameof(ChoiceModel.Agree)), "Please agree");
        messages.Add(new FieldIdentifier(model, nameof(ChoiceModel.Qty)), "Too many");
        RenderFragment Fields = b =>
        {
            b.OpenComponent<EuiCheckbox>(0);
            b.AddComponentParameter(1, "Checked", model.Agree);
            b.AddComponentParameter(2, "CheckedChanged", Cb<bool>(v => model.Agree = v));
            b.AddComponentParameter(3, "CheckedExpression", (Expression<Func<bool>>)(() => model.Agree));
            b.CloseComponent();
            b.OpenComponent<EuiInputNumber>(4);
            b.AddComponentParameter(5, "Value", model.Qty);
            b.AddComponentParameter(6, "ValueChanged", Cb<decimal?>(v => model.Qty = v));
            b.AddComponentParameter(7, "ValueExpression", (Expression<Func<decimal?>>)(() => model.Qty));
            b.CloseComponent();
        };
        html = await Render<CascadingValue<EditContext>>(new() { ["Value"] = ctx, ["IsFixed"] = false, ["ChildContent"] = Fields });
        check("edit form: checkbox and input number show status=\"error\" with messages",
            html == "<eui-checkbox status=\"error\"></eui-checkbox><eui-input-number value=\"\" status=\"error\"></eui-input-number>", html);

        ctx = new EditContext(model);
        var changedFields = new List<string>();
        ctx.OnFieldChanged += (_, e) => changedFields.Add(e.FieldIdentifier.FieldName);
        r = new CaptureRenderer();
        RenderFragment Toggle = b =>
        {
            b.OpenComponent<EuiSwitch>(0);
            b.AddComponentParameter(1, "Checked", model.Agree);
            b.AddComponentParameter(2, "CheckedChanged", Cb<bool>(v => model.Agree = v));
            b.AddComponentParameter(3, "CheckedExpression", (Expression<Func<bool>>)(() => model.Agree));
            b.CloseComponent();
        };
        await r.Render<CascadingValue<EditContext>>(new() { ["Value"] = ctx, ["IsFixed"] = false, ["ChildContent"] = Toggle });
        await r.Fire("oneuichange", "{\"checked\":true}");
        check("edit form: switch change notifies its field", changedFields is ["Agree"] && model.Agree, string.Join(",", changedFields));
        r.Dispose();
    }
}

/// <summary>The model of the choice EditForm tests.</summary>
sealed class ChoiceModel
{
    public bool Agree { get; set; }
    public decimal? Qty { get; set; }
}
