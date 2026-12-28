using System.Linq.Expressions;
using EssentialUI.Blazor;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Forms;
using Microsoft.AspNetCore.Components.Web;

/// <summary>
/// Tests of the parity options: EuiInputNumber number format, EuiSwitch content slots, EuiCheckboxGroup
/// status (also from an EditForm) and EuiPagination item count text.
/// </summary>
static class ParityTests
{
    public static async Task Run(HtmlRenderer renderer, Action<string, bool, string> check)
    {
        async Task<string> Render<T>(Dictionary<string, object?> parameters) where T : IComponent =>
            await renderer.Dispatcher.InvokeAsync(async () =>
                (await renderer.RenderComponentAsync<T>(ParameterView.FromDictionary(parameters))).ToHtmlString());
        RenderFragment Text(string text) => b => b.AddContent(0, text);
        EventCallback<T> Cb<T>(Action<T> action) => EventCallback.Factory.Create(new object(), action);

        // ---------- EuiInputNumber format
        var html = await Render<EuiInputNumber>(new() { ["Value"] = 1250000m, ["Format"] = InputNumberFormat.Thousands, ["GroupSeparator"] = ",", ["DecimalSeparator"] = "." });
        check("parity: input number format and separators",
            html == "<eui-input-number value=\"1250000\" format=\"thousands\" group-separator=\",\" decimal-separator=\".\"></eui-input-number>", html);

        html = await Render<EuiInputNumber>(new() { ["Format"] = InputNumberFormat.None });
        check("parity: input number Format None", html == "<eui-input-number format=\"none\"></eui-input-number>", html);

        // ---------- EuiSwitch content slots
        html = await Render<EuiSwitch>(new() { ["CheckedContent"] = Text("Y"), ["UncheckedContent"] = Text("N") });
        check("parity: switch CheckedContent / UncheckedContent as slots",
            html == "<eui-switch><span slot=\"checked\">Y</span><span slot=\"unchecked\">N</span></eui-switch>", html);

        // ---------- EuiCheckboxGroup status
        html = await Render<EuiCheckboxGroup>(new() { ["Status"] = FieldStatus.Warning });
        check("parity: checkbox group status", html == "<eui-checkbox-group status=\"warning\"></eui-checkbox-group>", html);

        var model = new ParityModel();
        var ctx = new EditContext(model);
        new ValidationMessageStore(ctx).Add(new FieldIdentifier(model, nameof(ParityModel.Items)), "Choose one");
        RenderFragment Group = b =>
        {
            b.OpenComponent<EuiCheckboxGroup>(0);
            b.AddComponentParameter(1, "Value", model.Items);
            b.AddComponentParameter(2, "ValueChanged", Cb<IReadOnlyList<string>>(v => model.Items = v));
            b.AddComponentParameter(3, "ValueExpression", (Expression<Func<IReadOnlyList<string>?>>)(() => model.Items));
            b.CloseComponent();
        };
        html = await Render<CascadingValue<EditContext>>(new() { ["Value"] = ctx, ["IsFixed"] = false, ["ChildContent"] = Group });
        check("parity: checkbox group in an EditForm shows status=\"error\" with messages", html.Contains("status=\"error\""), html);

        // ---------- EuiSelect load error, max tag count, aria-describedby
        html = await Render<EuiSelect<SelectOption>>(new() { ["LoadFailed"] = true, ["MaxTagCount"] = 2, ["AriaDescribedBy"] = "hint" });
        check("parity: select LoadFailed / MaxTagCount / AriaDescribedBy",
            html.Contains("load-error=\"true\"") && html.Contains("max-tag-count=\"2\"") && html.Contains("aria-describedby=\"hint\""), html);
        html = await Render<EuiSelect<SelectOption>>(new() { ["LoadFailed"] = true, ["LoadError"] = "Server sibuk" });
        check("parity: select LoadError text wins over LoadFailed", html.Contains("load-error=\"Server sibuk\""), html);

        // ---------- EuiPagination item count text
        html = await Render<EuiPagination>(new() { ["Total"] = 45, ["ShowTotalTemplate"] = "{from}-{to} of {total}" });
        check("parity: pagination ShowTotalTemplate passed to the element", html.Contains("show-total=\"{from}-{to} of {total}\""), html);

        html = await Render<EuiPagination>(new() { ["Total"] = 45, ["Current"] = 5, ["ShowTotal"] = (Func<int, (int From, int To), string>)((t, r) => $"{r.From}-{r.To} / {t}"), ["ShowTotalTemplate"] = "ignored" });
        check("parity: pagination ShowTotal made in .NET wins over the template", html.Contains("show-total=\"41-45 / 45\""), html);

        // an unbound pager moves by itself: the text follows the page it reports
        var r = new CaptureRenderer();
        await r.Render<EuiPagination>(new() { ["Total"] = 45, ["ShowTotal"] = (Func<int, (int From, int To), string>)((t, range) => $"{range.From}-{range.To} / {t}") });
        var first = r.Attributes.TryGetValue("show-total", out var s1) ? s1 as string : null;
        await r.Fire("oneuichange", "{\"current\":3,\"pageSize\":20}");
        var moved = r.Attributes.TryGetValue("show-total", out var s2) ? s2 as string : null;
        check("parity: pagination ShowTotal follows the page the element moved to",
            first == "1-10 / 45" && moved == "41-45 / 45" && !r.Attributes.ContainsKey("__internal_preventDefault_euichange"), $"{first} | {moved}");
        r.Dispose();
    }
}

/// <summary>The model of the parity EditForm test.</summary>
sealed class ParityModel
{
    public IReadOnlyList<string>? Items { get; set; } = [];
}
