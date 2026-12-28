using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Steps (<c>&lt;eui-steps&gt;</c>): progress through a sequence of steps. Use <c>@bind-Current</c> to
/// make the steps clickable.
/// <code>
/// &lt;EuiSteps Items="steps" @bind-Current="step" Type="StepsType.Numbered" /&gt;
/// @code {
///     int step = 1;
///     StepItem[] steps = [new("Request"), new("Approval") { Description = "Manager" }, new("Order") { Icon = "truck" }];
/// }
/// </code>
/// With <see cref="CurrentChanged"/> bound the element does not move by itself: the bound value drives
/// it. Steps are clickable when <see cref="CurrentChanged"/> or <see cref="OnChange"/> is bound (or
/// <see cref="Clickable"/> is true); the current and disabled ones are not.
/// Parts: root, item, icon, title, subtitle, description, connector, bar, bar-fill, label, progress.
/// </summary>
public sealed class EuiSteps : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-steps";

    /// <summary>The steps.</summary>
    [Parameter] public IReadOnlyList<StepItem>? Items { get; set; }

    /// <summary>The step in progress (0-based). Default: 0.</summary>
    [Parameter] public int Current { get; set; }

    /// <summary>The user clicked a step: its index (for <c>@bind-Current</c>).</summary>
    [Parameter] public EventCallback<int> CurrentChanged { get; set; }

    /// <summary>Status of the current step. Default: process.</summary>
    [Parameter] public StepStatus? Status { get; set; }

    /// <summary>Layout direction. Default: horizontal.</summary>
    [Parameter] public StepsDirection? Direction { get; set; }

    /// <summary>Texts beside (default) or below the icons.</summary>
    [Parameter] public StepsLabelPlacement? LabelPlacement { get; set; }

    /// <summary>Size.</summary>
    [Parameter] public StepsSize? Size { get; set; }

    /// <summary>Dots instead of numbered circles.</summary>
    [Parameter] public bool ProgressDot { get; set; }

    /// <summary>Look. Default: bar when horizontal, numbered when vertical, narrow or with dots.</summary>
    [Parameter] public StepsType? Type { get; set; }

    /// <summary>The bar caption, <c>{n}</c> being the number, e.g. <c>"Langkah {n}"</c>. Default: "Step {n}".</summary>
    [Parameter] public string? StepLabel { get; set; }

    /// <summary>Number of the first step - 1.</summary>
    [Parameter] public int? Initial { get; set; }

    /// <summary>Turns vertical below 532px wide. Default: true.</summary>
    [Parameter] public bool? Responsive { get; set; }

    /// <summary>Progress of the current step (0-100): a ring around its circle, or the bar's fill.</summary>
    [Parameter] public double? Percent { get; set; }

    /// <summary>Clickable steps; null: when <see cref="CurrentChanged"/> or <see cref="OnChange"/> is bound.</summary>
    [Parameter] public bool? Clickable { get; set; }

    /// <summary>Texts, e.g. <c>{ "stepLabel": "Langkah {n}", "finish": "Selesai", "error": "Gagal" }</c>: the bar caption and the status words read after each title by screen readers.</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <summary>A step was clicked: its index.</summary>
    [Parameter] public EventCallback<int> OnChange { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euichange"];

    /// <inheritdoc />
    protected override IEnumerable<string> PreventDefaultEvents => CurrentChanged.HasDelegate ? ["euichange"] : [];

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        if (Items is { Count: > 0 })
        {
            var items = new JsonArray();
            foreach (var item in Items) items.Add((JsonNode)item.ToJson());
            a.AddJson("items", items);
        }
        a.Add("current", Current);
        a.Add("status", Status);
        a.Add("direction", Direction);
        a.Add("label-placement", LabelPlacement);
        a.Add("size", Size);
        a.Add("progress-dot", ProgressDot);
        a.Add("type", Type);
        a.Add("step-label", StepLabel);
        a.Add("initial", Initial);
        a.AddState("responsive", Responsive);
        a.Add("percent", Percent);
        a.AddJson("locale", Locale);
        a.Add("clickable", Clickable ?? (CurrentChanged.HasDelegate || OnChange.HasDelegate));
        if (CurrentChanged.HasDelegate || OnChange.HasDelegate) AddHandler(a, "euichange", HandleChange);
    }

    private async Task HandleChange(EuiEventArgs e)
    {
        if (EuiDetail.Int(e.Detail, "current") is not int step) return;
        if (step != Current) await CurrentChanged.InvokeAsync(step);
        await OnChange.InvokeAsync(step);
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
    }
}

/// <summary>One step of <see cref="EuiSteps"/>.</summary>
/// <param name="Title">The title.</param>
public sealed record StepItem(string Title)
{
    /// <summary>Unique key. Default: the position.</summary>
    public string? Key { get; init; }

    /// <summary>Small note after the title.</summary>
    public string? SubTitle { get; init; }

    /// <summary>Text under the title.</summary>
    public string? Description { get; init; }

    /// <summary>Forces the status of this step.</summary>
    public StepStatus? Status { get; init; }

    /// <summary>A built-in icon name replacing the numbered circle, e.g. "truck".</summary>
    public string? Icon { get; init; }

    /// <summary>Not clickable.</summary>
    public bool Disabled { get; init; }

    /// <summary>Extra classes on this step.</summary>
    public string? Class { get; init; }

    /// <summary>The step as the JSON the element reads.</summary>
    public JsonObject ToJson()
    {
        var o = new JsonObject { ["title"] = Title };
        if (Key is not null) o["key"] = Key;
        if (SubTitle is not null) o["subTitle"] = SubTitle;
        if (Description is not null) o["description"] = Description;
        if (Status is { } s) o["status"] = EuiEnum.ToAttribute(s);
        if (Icon is not null) o["icon"] = Icon;
        if (Disabled) o["disabled"] = true;
        if (Class is not null) o["className"] = Class;
        return o;
    }
}
