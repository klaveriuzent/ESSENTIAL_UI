using System.Globalization;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Chat (<c>&lt;eui-chat&gt;</c>): a conversation window with message bubbles (yours on the right), day
/// dividers, delivery state, quoted replies, files and picture previews, "is typing", older messages on
/// demand and a composer (Enter sends, Shift + Enter adds a line).
/// <code>
/// &lt;EuiChat Title="Rina Wati" Description="Online" CurrentUser="Admin Demo" Messages="messages"
///          OnSend="Send" OnRetry="Retry"&gt;
///     &lt;Extra&gt;&lt;EuiButton Type="ButtonType.Text" Icon="phone" aria-label="Call" /&gt;&lt;/Extra&gt;
/// &lt;/EuiChat&gt;
/// @code {
///     List&lt;ChatMessage&gt; messages = [new("1", "Rina Wati", "Hello") { Time = DateTimeOffset.Now }];
///     void Send(ChatSendEventArgs e) =&gt; messages.Add(new(Guid.NewGuid().ToString(), "Admin Demo", e.Text) { Status = ChatMessageStatus.Sent, ReplyTo = e.ReplyTo });
/// }
/// </code>
/// The composer clears as soon as a message is sent. Picked files stay in the browser: <see cref="OnSend"/>
/// gets their names only (upload them with <c>InputFile</c> or your own endpoint).
/// Parts: root, header, title, description, extra, list, more, day, unread, message, avatar, author, bubble,
/// quote, attachment, meta, actions, system, typing, jump, editor, reply-preview, empty.
/// </summary>
public sealed class EuiChat : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-chat";

    /// <summary>The messages, oldest first.</summary>
    [Parameter] public IReadOnlyList<ChatMessage>? Messages { get; set; }

    /// <summary>You: messages from this author show on the right.</summary>
    [Parameter] public string? CurrentUser { get; set; }

    /// <summary>Header title (a person, a group, a document number).</summary>
    [Parameter] public string? Title { get; set; }

    /// <summary>Line under the title, e.g. "Online" or "3 members".</summary>
    [Parameter] public string? Description { get; set; }

    /// <summary>Image address of the header avatar. Default: the title's initials.</summary>
    [Parameter] public string? Avatar { get; set; }

    /// <summary>Hides the header avatar.</summary>
    [Parameter] public bool HideAvatar { get; set; }

    /// <summary>Shows the attach button in the composer.</summary>
    [Parameter] public bool Attachment { get; set; }

    /// <summary>File types the attach button takes, e.g. <c>image/*,.pdf</c>.</summary>
    [Parameter] public string? Accept { get; set; }

    /// <summary>Largest file in bytes; a larger file shows why on its chip and blocks sending.</summary>
    [Parameter] public long? MaxSize { get; set; }

    /// <summary>The first messages are still loading: placeholder bubbles instead of the empty text.</summary>
    [Parameter] public bool Loading { get; set; }

    /// <summary>People typing now: "Rina is typing…" under the messages.</summary>
    [Parameter] public IReadOnlyList<string>? Typing { get; set; }

    /// <summary>There are older messages: a "Load earlier messages" button on top (<see cref="OnLoadMore"/>).</summary>
    [Parameter] public bool HasMore { get; set; }

    /// <summary>Key of the first unread message: an "Unread messages" line goes before it and the chat opens there.</summary>
    [Parameter] public string? UnreadFrom { get; set; }

    /// <summary>Reply button on messages. Default: true.</summary>
    [Parameter] public bool? AllowReply { get; set; }

    /// <summary>Avatars beside other people's messages. Default: true.</summary>
    [Parameter] public bool? ShowAvatar { get; set; }

    /// <summary>Sender names above other people's messages. Default: when more than one other person writes.</summary>
    [Parameter] public bool? ShowName { get; set; }

    /// <summary>Messages of one sender closer than this many milliseconds form one run. Default: 300000.</summary>
    [Parameter] public int? Gap { get; set; }

    /// <summary>Height of the chat, any CSS length (<c>480px</c>, <c>100%</c>). Default: 480px.</summary>
    [Parameter] public string? Height { get; set; }

    /// <summary>Composer turned off (e.g. a closed ticket); <see cref="Placeholder"/> says why.</summary>
    [Parameter] public bool Disabled { get; set; }

    /// <summary>No composer: the messages only.</summary>
    [Parameter] public bool ReadOnly { get; set; }

    /// <summary>Empty text of the composer.</summary>
    [Parameter] public string? Placeholder { get; set; }

    /// <summary>Texts, e.g. <c>{ "placeholder": "Tulis pesan…", "send": "Kirim" }</c>.</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <summary>Header buttons (rendered as <c>&lt;span slot="extra"&gt;</c>).</summary>
    [Parameter] public RenderFragment? Extra { get; set; }

    /// <summary>The composer sent a message.</summary>
    [Parameter] public EventCallback<ChatSendEventArgs> OnSend { get; set; }

    /// <summary>Retry was pressed on one of your failed messages: its key. Without a handler the button is left out.</summary>
    [Parameter] public EventCallback<string> OnRetry { get; set; }

    /// <summary>"Load earlier messages" was pressed: put older messages in front (the view keeps its place).</summary>
    [Parameter] public EventCallback OnLoadMore { get; set; }

    /// <summary>Stop was pressed while a message was streaming; with a handler the send button becomes Stop then.</summary>
    [Parameter] public EventCallback OnStop { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euisend", "euiretry", "euiloadmore", "euistop"];

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        var messages = new JsonArray();
        foreach (var m in Messages ?? []) messages.Add((JsonNode)m.ToJson());
        a.AddJson("messages", messages);
        a.AddJsonString("current-user", CurrentUser);
        a.Add("title", Title);
        a.Add("description", Description);
        if (HideAvatar) a.AddJson("avatar", JsonValue.Create(false));
        else a.AddJsonString("avatar", Avatar);
        if (Attachment)
        {
            if (Accept is null && MaxSize is null) a.AddJson("attachment", JsonValue.Create(true));
            else
            {
                var options = new JsonObject();
                if (Accept is not null) options["accept"] = Accept;
                if (MaxSize is long max) options["maxSize"] = max;
                a.AddJson("attachment", options);
            }
        }
        a.Add("loading", Loading);
        a.Add("stoppable", OnStop.HasDelegate);
        if (Typing is { Count: > 0 }) a.AddJson("typing", Typing);
        a.Add("has-more", HasMore);
        a.Add("unread-from", UnreadFrom);
        a.AddState("allow-reply", AllowReply);
        // without a handler Retry would do nothing: no button
        if (!OnRetry.HasDelegate) a.AddState("allow-retry", false);
        a.AddState("show-avatar", ShowAvatar);
        a.AddState("show-name", ShowName);
        a.Add("gap", Gap);
        a.AddJsonString("height", Height);
        a.Add("disabled", Disabled);
        a.Add("read-only", ReadOnly);
        a.Add("placeholder", Placeholder);
        a.AddJson("locale", Locale);
        if (OnSend.HasDelegate)
            AddHandler(a, "euisend", e => OnSend.InvokeAsync(new ChatSendEventArgs(
                EuiDetail.Str(e.Detail, "text") ?? "",
                EuiDetail.Str(e.Detail, "replyTo"),
                EuiDetail.TryGet(e.Detail, "fileNames", out var names) ? EuiDetail.Strings(names) : [])));
        if (OnRetry.HasDelegate)
            AddHandler(a, "euiretry", e => EuiDetail.Str(e.Detail, "key") is { } key ? OnRetry.InvokeAsync(key) : Task.CompletedTask);
        if (OnLoadMore.HasDelegate) AddHandler(a, "euiloadmore", _ => OnLoadMore.InvokeAsync());
        if (OnStop.HasDelegate) AddHandler(a, "euistop", _ => OnStop.InvokeAsync());
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder) => AddSlot(builder, 0, "extra", Extra);
}

/// <summary>One message of <see cref="EuiChat"/>.</summary>
/// <param name="Key">Unique key.</param>
/// <param name="Author">Who wrote it; a message is yours when this is <see cref="EuiChat.CurrentUser"/>.</param>
/// <param name="Content">The text; http(s) links become clickable.</param>
public sealed record ChatMessage(string Key, string? Author = null, string? Content = null)
{
    /// <summary>A centered note ("Rina joined", "Ticket closed") instead of a bubble.</summary>
    public bool System { get; init; }
    /// <summary>When it was sent.</summary>
    public DateTimeOffset? Time { get; init; }
    /// <summary>Image address of the author's avatar.</summary>
    public string? AuthorAvatar { get; init; }
    /// <summary>Delivery state, shown on your own messages; <see cref="ChatMessageStatus.Failed"/> offers Retry.</summary>
    public ChatMessageStatus? Status { get; init; }
    /// <summary>Files.</summary>
    public IReadOnlyList<ChatAttachment>? Attachments { get; init; }
    /// <summary>Key of the message this one answers; it is quoted above the text.</summary>
    public string? ReplyTo { get; init; }
    /// <summary>The text is still coming in (a streamed answer): the log waits and reads it once when it is done.</summary>
    public bool Streaming { get; init; }

    /// <summary>The message as the JSON the element reads.</summary>
    public JsonObject ToJson()
    {
        var o = new JsonObject { ["key"] = Key };
        if (System) o["type"] = "system";
        if (Author is not null) o["author"] = AuthorAvatar is null ? Author : new JsonObject { ["name"] = Author, ["src"] = AuthorAvatar };
        if (Content is not null) o["content"] = Content;
        if (Time is DateTimeOffset t) o["time"] = t.ToString("o", CultureInfo.InvariantCulture);
        if (Status is ChatMessageStatus s) o["status"] = EuiEnum.ToAttribute(s);
        if (ReplyTo is not null) o["replyTo"] = ReplyTo;
        if (Streaming) o["streaming"] = true;
        if (Attachments is { Count: > 0 })
        {
            var files = new JsonArray();
            foreach (var f in Attachments) files.Add((JsonNode)f.ToJson());
            o["attachments"] = files;
        }
        return o;
    }
}

/// <summary>A file on a <see cref="ChatMessage"/>.</summary>
/// <param name="Name">File name.</param>
/// <param name="Url">Link to open the file.</param>
/// <param name="Size">Size text, e.g. "1.2 MB".</param>
public sealed record ChatAttachment(string Name, string? Url = null, string? Size = null)
{
    /// <summary>Image to show as a preview; the file shows as a picture instead of a chip.</summary>
    public string? Thumb { get; init; }

    /// <summary>The file as the JSON the element reads.</summary>
    public JsonObject ToJson()
    {
        var o = new JsonObject { ["name"] = Name };
        if (Url is not null) o["url"] = Url;
        if (Size is not null) o["size"] = Size;
        if (Thumb is not null) o["thumb"] = Thumb;
        return o;
    }
}

/// <summary>The composer of <see cref="EuiChat"/> sent a message.</summary>
/// <param name="Text">The text, trimmed.</param>
/// <param name="ReplyTo">Key of the message being answered, if any.</param>
/// <param name="FileNames">Names of the files picked with the attach button (the files stay in the browser).</param>
public sealed record ChatSendEventArgs(string Text, string? ReplyTo, IReadOnlyList<string> FileNames);
