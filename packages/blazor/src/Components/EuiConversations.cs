using System.Globalization;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Conversations (<c>&lt;eui-conversations&gt;</c>): the list of chats beside an <see cref="EuiChat"/>, with
/// the last message, time, unread counter, pinned and muted marks, an online dot, and a search box.
/// <code>
/// &lt;EuiConversations Title="Chats" ShowSearch Items="chats" @bind-ActiveKey="active" /&gt;
/// @code {
///     string active = "rina";
///     ConversationItem[] chats = [new("rina", "Rina Wati") { Description = "Quotation attached", Unread = 2, Online = true }];
/// }
/// </code>
/// With <see cref="ActiveKey"/> set the list is controlled: it shows that key and reports picks through
/// <see cref="ActiveKeyChanged"/>. Pinned conversations go first.
/// Each enabled row can have a "more" button beside it (<see cref="Actions"/>, <see cref="OnDelete"/> with
/// an Undo bar); only one row is a Tab stop.
/// Parts: root, header, search, list, item, avatar, title, description, time, count, empty, more, undo,
/// loading, error.
/// </summary>
public sealed class EuiConversations : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-conversations";

    /// <summary>The conversations.</summary>
    [Parameter, EditorRequired] public IReadOnlyList<ConversationItem>? Items { get; set; }

    /// <summary>The open conversation (controlled). Null: the list keeps its own state.</summary>
    [Parameter] public string? ActiveKey { get; set; }

    /// <summary>A conversation was picked: its key (for <c>@bind-ActiveKey</c>).</summary>
    [Parameter] public EventCallback<string> ActiveKeyChanged { get; set; }

    /// <summary>The conversation open at first (uncontrolled).</summary>
    [Parameter] public string? DefaultActiveKey { get; set; }

    /// <summary>A search box that filters by title and description.</summary>
    [Parameter] public bool ShowSearch { get; set; }

    /// <summary>Title above the list.</summary>
    [Parameter] public string? Title { get; set; }

    /// <summary>Texts, e.g. <c>{ "search": "Cari percakapan" }</c>.</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <summary>Buttons beside the title (rendered as <c>&lt;span slot="extra"&gt;</c>).</summary>
    [Parameter] public RenderFragment? Extra { get; set; }

    /// <summary>The search text changed (e.g. to search on the server as well).</summary>
    [Parameter] public EventCallback<string> OnSearch { get; set; }

    /// <summary>Entries of the "more" menu beside each enabled row (e.g. pin, rename).</summary>
    [Parameter] public IReadOnlyList<ConversationAction>? Actions { get; set; }

    /// <summary>An entry of a row's "more" menu was picked: the entry key and the conversation key.</summary>
    [Parameter] public EventCallback<ConversationActionArgs> OnAction { get; set; }

    /// <summary>
    /// Adds Delete at the bottom of the "more" menu. The row goes at once with an Undo bar; this gets the
    /// conversation key when the bar times out. Remove the item then.
    /// </summary>
    [Parameter] public EventCallback<string> OnDelete { get; set; }

    /// <summary>How long the Undo bar stays, in ms (at least 5000). Default 8000.</summary>
    [Parameter] public int? UndoDuration { get; set; }

    /// <summary>The conversations are loading: placeholder rows while the list is empty.</summary>
    [Parameter] public bool Loading { get; set; }

    /// <summary>A load error: its text, or an empty string for the default text. Null: no error.</summary>
    [Parameter] public string? Error { get; set; }

    /// <summary>The Reload button of the error was pressed.</summary>
    [Parameter] public EventCallback OnRetry { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euichange", "euisearch", "euiaction", "euidelete", "euiretry"];

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        var items = new JsonArray();
        foreach (var item in Items ?? []) items.Add((JsonNode)item.ToJson());
        a.AddJson("items", items);
        a.Add("active-key", ActiveKey);
        a.Add("default-active-key", DefaultActiveKey);
        a.Add("show-search", ShowSearch);
        a.Add("title", Title);
        a.AddJson("locale", Locale);
        if (Actions is { Count: > 0 })
        {
            var actions = new JsonArray();
            foreach (var action in Actions) actions.Add((JsonNode)action.ToJson());
            a.AddJson("actions", actions);
        }
        a.Add("deletable", OnDelete.HasDelegate);
        a.Add("undo-duration", UndoDuration);
        a.Add("loading", Loading);
        if (Error is not null)
        {
            if (Error.Length > 0) a.Add("error", Error);
            else a.Add("error", true);
        }
        if (ActiveKeyChanged.HasDelegate)
            AddHandler(a, "euichange", e => EuiDetail.Str(e.Detail, "activeKey") is { } key ? ActiveKeyChanged.InvokeAsync(key) : Task.CompletedTask);
        if (OnSearch.HasDelegate)
            AddHandler(a, "euisearch", e => OnSearch.InvokeAsync(EuiDetail.Str(e.Detail, "value") ?? ""));
        if (OnAction.HasDelegate)
            AddHandler(a, "euiaction", e =>
                EuiDetail.Str(e.Detail, "key") is { } key && EuiDetail.TryGet(e.Detail, "item", out var item) && EuiDetail.Str(item, "key") is { } itemKey
                    ? OnAction.InvokeAsync(new ConversationActionArgs(key, itemKey))
                    : Task.CompletedTask);
        if (OnDelete.HasDelegate)
            AddHandler(a, "euidelete", e =>
                EuiDetail.TryGet(e.Detail, "item", out var item) && EuiDetail.Str(item, "key") is { } itemKey ? OnDelete.InvokeAsync(itemKey) : Task.CompletedTask);
        if (OnRetry.HasDelegate) AddHandler(a, "euiretry", _ => OnRetry.InvokeAsync());
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder) => AddSlot(builder, 0, "extra", Extra);
}

/// <summary>One conversation of <see cref="EuiConversations"/>.</summary>
/// <param name="Key">Unique key.</param>
/// <param name="Title">Name of the person, group or document.</param>
public sealed record ConversationItem(string Key, string Title)
{
    /// <summary>Line under the title, usually the last message.</summary>
    public string? Description { get; init; }
    /// <summary>Time of the last message: the clock time today, a day name or date before.</summary>
    public DateTimeOffset? Time { get; init; }
    /// <summary>Image address of the avatar. Default: the title's initials.</summary>
    public string? Avatar { get; init; }
    /// <summary>Unread messages: a counter and a bold title.</summary>
    public int Unread { get; init; }
    /// <summary>Muted: a grey counter and a muted icon.</summary>
    public bool Muted { get; init; }
    /// <summary>Pinned: listed first, with a pin icon.</summary>
    public bool Pinned { get; init; }
    /// <summary>Online: a green dot on the avatar.</summary>
    public bool Online { get; init; }
    /// <summary>Cannot be picked.</summary>
    public bool Disabled { get; init; }

    /// <summary>The conversation as the JSON the element reads.</summary>
    public JsonObject ToJson()
    {
        var o = new JsonObject { ["key"] = Key, ["title"] = Title };
        if (Description is not null) o["description"] = Description;
        if (Time is DateTimeOffset t) o["time"] = t.ToString("o", CultureInfo.InvariantCulture);
        if (Avatar is not null) o["avatar"] = Avatar;
        if (Unread > 0) o["unread"] = Unread;
        if (Muted) o["muted"] = true;
        if (Pinned) o["pinned"] = true;
        if (Online) o["online"] = true;
        if (Disabled) o["disabled"] = true;
        return o;
    }
}

/// <summary>One entry of the "more" menu of a <see cref="EuiConversations"/> row.</summary>
/// <param name="Key">Key passed to <see cref="EuiConversations.OnAction"/>.</param>
/// <param name="Label">Text.</param>
public sealed record ConversationAction(string Key, string Label)
{
    /// <summary>Built-in icon name, e.g. <c>pin</c>.</summary>
    public string? Icon { get; init; }
    /// <summary>Red text.</summary>
    public bool Danger { get; init; }
    /// <summary>Not clickable.</summary>
    public bool Disabled { get; init; }
    /// <summary>Why it cannot be picked.</summary>
    public string? DisabledReason { get; init; }

    /// <summary>The entry as the JSON the element reads.</summary>
    public JsonObject ToJson()
    {
        var o = new JsonObject { ["key"] = Key, ["label"] = Label };
        if (Icon is not null) o["icon"] = Icon;
        if (Danger) o["danger"] = true;
        if (Disabled) o["disabled"] = true;
        if (DisabledReason is not null) o["disabledReason"] = DisabledReason;
        return o;
    }
}

/// <summary>An entry of a row's "more" menu was picked.</summary>
/// <param name="Key">Key of the menu entry.</param>
/// <param name="ItemKey">Key of the conversation.</param>
public sealed record ConversationActionArgs(string Key, string ItemKey);
