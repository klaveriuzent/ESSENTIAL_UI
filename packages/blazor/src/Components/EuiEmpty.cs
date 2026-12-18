using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Empty (<c>&lt;eui-empty&gt;</c>): an empty state ("no data yet"), optionally with an action below.
/// <code>
/// &lt;EuiEmpty /&gt;
/// &lt;EuiEmpty Image="EmptyImage.Simple" Description="No purchase requests" /&gt;
/// &lt;EuiEmpty Description="No vendors yet"&gt;&lt;EuiButton Type="ButtonType.Primary"&gt;Add vendor&lt;/EuiButton&gt;&lt;/EuiEmpty&gt;
/// </code>
/// <see cref="EuiComponentBase.ChildContent"/> is the footer. Parts: root, image, description, footer.
/// </summary>
public sealed class EuiEmpty : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-empty";

    /// <summary>Built-in picture. Default: <see cref="EmptyImage.Default"/>.</summary>
    [Parameter] public EmptyImage? Image { get; set; }

    /// <summary>An image URL instead of the built-in picture.</summary>
    [Parameter] public string? ImageUrl { get; set; }

    /// <summary>Inline style of the picture box, CSS property to value (e.g. <c>["margin-bottom"] = "4px"</c>).</summary>
    [Parameter] public IReadOnlyDictionary<string, string>? ImageStyle { get; set; }

    /// <summary>The text. Default: from the locale ("No data").</summary>
    [Parameter] public string? Description { get; set; }

    /// <summary>Hides the text.</summary>
    [Parameter] public bool HideDescription { get; set; }

    /// <summary>Texts, e.g. <c>{ "description": "Belum ada data" }</c>.</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <summary>Any picture (rendered as <c>&lt;span slot="image"&gt;</c>).</summary>
    [Parameter] public RenderFragment? ImageContent { get; set; }

    /// <summary>Any content for the text (rendered as <c>&lt;span slot="description"&gt;</c>).</summary>
    [Parameter] public RenderFragment? DescriptionContent { get; set; }

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        if (ImageUrl is not null) a.AddJsonString("image", ImageUrl);
        else a.Add("image", Image);
        a.AddJson("image-style", ImageStyle);
        if (HideDescription) a.AddRaw("description", "false");
        else a.AddJsonString("description", Description);
        a.AddJson("locale", Locale);
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
        builder.AddContent(0, ChildContent);
        AddSlot(builder, 1, "image", ImageContent);
        AddSlot(builder, 2, "description", DescriptionContent);
    }
}
