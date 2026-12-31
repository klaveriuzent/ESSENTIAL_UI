import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown, Check, CheckCheck, CircleAlert, Clock, Eye, File, MessagesSquare, Paperclip, Reply, Send, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { fullTime } from '@klaveriuzent/essential-ui-core/time.js';
import { anyStreaming, authorName, chatFileProblem, clockTime, dayLabel, groupMessages, linkSegments } from '@klaveriuzent/essential-ui-core/Chat/chatUtils.js';
import { formatBytes } from '@klaveriuzent/essential-ui-core/Upload/uploadUtils.js';
import {
  CHAT_PARTS,
  chatBubbleClass,
  chatBubbleLineClass,
  chatColumnClass,
  chatFileClass,
  chatFileIconClass,
  chatFileSizeClass,
  chatJumpClass,
  chatLinkClass,
  chatMessageClass,
  chatPickedFileClass,
  chatQuoteClass,
  chatQuoteTextClass,
  chatQuoteWhoClass,
  chatStatusClass,
  chatTimeClass,
} from '@klaveriuzent/essential-ui-core/recipes/chat.js';
import { useNow } from '../../lib/useNow.ts';
import Avatar, { initialsOf } from '../Avatar/Avatar.tsx';
import Button from '../Button/Button.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { CSSProperties, HTMLAttributes, KeyboardEvent, ReactNode, RefObject } from 'react';
import type { PartProps, Slot } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { DateInput } from '@klaveriuzent/essential-ui-core/time.js';

/** Parts of a Chat (classNames / styles keys; data-slot="chat-<part>"). */
export type ChatPart =
  | 'root'
  | 'header'
  | 'title'
  | 'description'
  | 'extra'
  | 'list'
  | 'more'
  | 'day'
  | 'unread'
  | 'message'
  | 'avatar'
  | 'author'
  | 'bubble'
  | 'quote'
  | 'attachment'
  | 'meta'
  | 'actions'
  | 'system'
  | 'typing'
  | 'jump'
  | 'editor'
  | 'reply-preview'
  | 'empty';

/** A person: a name, or { name, src } with an avatar image. */
export type ChatPerson = string | { name: string; src?: string };

/** Delivery state of an own message. */
export type ChatMessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

/** A file on a message. */
export interface ChatAttachment {
  /** File name */
  name: string;
  /** Link to open the file */
  url?: string;
  /** Size text, e.g. '1.2 MB' */
  size?: ReactNode;
  /** Image to show as a preview (a photo of goods, a scan); the file shows as a picture instead of a chip */
  thumb?: string;
}

/** One message of a Chat. */
export interface ChatMessage {
  /** Unique key */
  key: string | number;
  /** 'system' = a centered note ("Rina joined", "Ticket closed"). @default 'message' */
  type?: 'message' | 'system';
  /** A name or { name, src }; a message is your own when this is currentUser */
  author?: ChatPerson;
  /** The text (links become clickable) or your own content */
  content?: ReactNode;
  /** When it was sent */
  time?: DateInput;
  /** Delivery state, shown on your own messages; 'failed' offers Retry */
  status?: ChatMessageStatus;
  /** Files */
  attachments?: ChatAttachment[];
  /** Key of the message this one answers; it is quoted above the text */
  replyTo?: string | number;
  /** The text is still coming in (a streamed answer): the log waits and reads it once when it is done */
  streaming?: boolean;
}

/** What onSend gets besides the text. */
export interface ChatSendInfo {
  /** Key of the message being answered */
  replyTo?: string | number;
  /** Files picked with the attach button */
  files: File[];
}

/** What messageRender gets besides the message. */
export interface ChatMessageRenderInfo {
  /** Your own message */
  mine: boolean;
  /** First message of a run of one sender */
  first: boolean;
  /** Last message of a run */
  last: boolean;
}

export interface ChatProps<T extends ChatMessage = ChatMessage>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onSubmit' | 'className' | 'style' | 'children'>,
    PartProps<ChatPart> {
  /** The messages, oldest first. @default [] */
  messages?: T[];
  /** You; messages from this author show on the right */
  currentUser?: ChatPerson;
  /** Shows the composer; a rejected Promise keeps the text and files */
  onSend?: (text: string, info: ChatSendInfo) => void | Promise<unknown>;
  /** Retry button on your failed messages */
  onRetry?: (message: T) => void;
  /** Attach button in the composer; true or { accept, multiple, maxSize (bytes) }. A file too large or of another type shows why on its chip and blocks sending. @default false */
  attachment?: boolean | { accept?: string; multiple?: boolean; maxSize?: number };
  /** People typing now; shows "Rina is typing…" under the messages. @default [] */
  typing?: ChatPerson[];
  /** Header title (a person, a group, a document number) */
  title?: ReactNode;
  /** Line under the title, e.g. 'Online' or '3 members' */
  description?: ReactNode;
  /** Header avatar; a text title gets one from its initials, false hides it */
  avatar?: ReactNode;
  /** Header buttons on the right */
  extra?: ReactNode;
  /** There are older messages: a "Load earlier messages" button on top */
  hasMore?: boolean;
  /** Loads older messages (put them before the others; the view keeps its place). May return a Promise; a rejection shows "could not be loaded" with Retry */
  onLoadMore?: () => void | Promise<unknown>;
  /** The first messages are still loading: placeholder bubbles instead of the empty text. @default false */
  loading?: boolean;
  /** While a message is streaming, the send button becomes Stop and calls this */
  onStop?: () => void;
  /** Key of the first unread message: an "Unread messages" line goes before it and the view opens there */
  unreadFrom?: string | number;
  /** Reply button on messages. @default true */
  allowReply?: boolean;
  /** Avatars beside other people's messages. @default true */
  showAvatar?: boolean;
  /** Sender names above other people's messages. @default when more than one other person writes */
  showName?: boolean;
  /** Messages of one sender closer than this (ms) form one run. @default 300000 (5 minutes) */
  gap?: number;
  /** Height of the whole chat; the messages scroll inside it. '100%' fills the parent. @default 480 */
  height?: number | string;
  /** Composer turned off (e.g. a closed ticket); placeholder says why */
  disabled?: boolean;
  /** Empty text of the composer */
  placeholder?: string;
  /** Texts and lang for day names and times */
  locale?: ComponentLocaleProp<'Chat'>;
  /** Own content of a message bubble; the avatar, name, time, status and reply action stay */
  messageRender?: (message: T, info: ChatMessageRenderInfo) => ReactNode;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ArrowDown, Check, CheckCheck, CircleAlert, Clock, Eye, File, MessagesSquare, Paperclip, Reply, Send, X };

const DEFAULT_LOCALE = {
  placeholder: 'Type a message…',
  send: 'Send',
  attach: 'Attach files',
  removeFile: 'Remove file',
  reply: 'Reply',
  replyingTo: (name: string) => `Replying to ${name}`,
  cancelReply: 'Cancel reply',
  you: 'You',
  attachment: 'Attachment',
  today: 'Today',
  yesterday: 'Yesterday',
  unread: 'Unread messages',
  newMessages: (n: number) => (n === 1 ? '1 new message' : `${n} new messages`),
  loadMore: 'Load earlier messages',
  typing: (names: string[]) =>
    names.length === 1 ? `${names[0]} is typing…` : names.length === 2 ? `${names[0]} and ${names[1]} are typing…` : `${names.length} people are typing…`,
  sending: 'Sending',
  sent: 'Sent',
  delivered: 'Delivered',
  read: 'Read',
  failed: 'Not sent',
  retry: 'Retry',
  empty: 'No messages yet. Say hello.',
  emptyReadOnly: 'No messages yet.',
  sendFailed: 'Message not sent. Your text is kept — try sending again.',
  loadMoreFailed: 'Earlier messages could not be loaded.',
  loadedMore: (n: number) => (n === 1 ? '1 earlier message loaded' : `${n} earlier messages loaded`),
  loading: 'Loading messages…',
  messages: 'Messages',
  stop: 'Stop generating',
  hint: 'Enter to send · Shift + Enter for a new line',
  fileTooLarge: (max: string) => `Too large (max. ${max})`,
  fileWrongType: 'File type not allowed',
  lang: 'en',
};

const nameOf = (person: ChatPerson | null | undefined): string => authorName(person);
const srcOf = (person: ChatPerson | null | undefined): string | undefined => (typeof person === 'string' ? undefined : person?.src);

/** Text with http(s) links made clickable; other content is shown as is. */
function Text({ content, mine }: { content: ReactNode; mine: boolean }) {
  if (typeof content !== 'string') return content;
  return linkSegments(content).map((seg, i) =>
    seg.url ? (
      <a
        key={i}
        href={seg.url}
        target="_blank"
        rel="noreferrer noopener"
        className={chatLinkClass(mine)}
      >
        {seg.text}
      </a>
    ) : (
      seg.text
    )
  );
}

/** A short plain text of a message, for a quote. */
function snippet(m: ChatMessage | undefined, attachmentText: string): ReactNode {
  if (!m) return '…';
  if (typeof m.content === 'string' && m.content) return m.content;
  if (m.attachments?.length) return `${attachmentText}: ${m.attachments[0].name}`;
  return m.content ?? '';
}

const NEAR_BOTTOM = 80;

/**
 * A conversation: messages as bubbles (yours on the right), day dividers, runs of one sender, delivery
 * ticks, quoted replies, files and picture previews, "is typing", older messages on demand, and a
 * composer (Enter sends, Shift + Enter for a new line). New messages scroll into view when you are at
 * the bottom; otherwise a "new messages" button appears.
 *
 * @param {{key, type?: 'message'|'system', author, content, time, status?, attachments?: {name, url?, size?, thumb?}[], replyTo?}[]} messages
 * @param {string|{name, src?}} currentUser   messages by this author show on the right
 * @param {(text, {replyTo?, files}) => void|Promise} onSend   shows the composer; a rejected Promise keeps the text
 * @param {(message) => void} onRetry          Retry on failed messages
 * @param {boolean|{accept?, multiple?}} attachment   attach button
 * @param {(string|{name})[]} typing           people typing now
 * @param title / description / avatar / extra   header
 * @param {boolean} hasMore / {() => void|Promise} onLoadMore   older messages on demand; a rejection offers Retry
 * @param {boolean} loading                     first messages still loading: placeholder bubbles
 * @param {() => void} onStop                   Stop button while a message has streaming: true
 * @param unreadFrom                            key of the first unread message
 * @param {number|string} height                default 480
 * @param {(message, {mine, first, last}) => ReactNode} messageRender   own bubble content
 * @param {object} classNames / styles          class / style per part: root, header, title, description, extra, list,
 *   more, day, unread, message, avatar, author, bubble, quote, attachment, meta, actions, system, typing, jump,
 *   editor, reply-preview, empty (data-slot="chat-<part>")
 * Defaults for every Chat can come from <ConfigProvider components={{ Chat: {...} }}>.
 */
export default function Chat<T extends ChatMessage = ChatMessage>(props: ChatProps<T>) {
  const {
    messages = [],
    currentUser,
    onSend,
    onRetry,
    attachment = false,
    typing = [],
    title,
    description,
    avatar,
    extra,
    hasMore = false,
    onLoadMore,
    loading = false,
    onStop,
    unreadFrom,
    allowReply = true,
    showAvatar = true,
    showName,
    gap,
    height = 480,
    disabled = false,
    placeholder,
    locale: localeProp,
    messageRender,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Chat', props);
  const slot = slots('chat', { className, style: { height, ...style }, classNames, styles });
  const icons = useIcons(ICONS);
  const locale = useComponentLocale('Chat', DEFAULT_LOCALE, localeProp);
  const now = useNow(60000);
  const me = nameOf(currentUser);
  const isMine = (m: T) => !!me && nameOf(m.author) === me;

  const listRef = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const lastHeight = useRef(0);
  const firstKey = useRef<T['key'] | undefined>(undefined);
  const lastKey = useRef<T['key'] | undefined>(undefined);
  /** keys of the messages shown last time (as text) */
  const shownKeys = useRef<Set<string>>(new Set());
  const opened = useRef(false);
  const [unseen, setUnseen] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState(false);
  // older messages coming in: the log stays busy a moment longer so they are not read out one by one
  const [moreBusy, setMoreBusy] = useState(false);
  const [announce, setAnnounce] = useState('');
  const mounted = useRef(true);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const [replyTo, setReplyTo] = useState<T['key'] | null>(null);
  const [flash, setFlash] = useState<T['key'] | null>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  const others = new Set(messages.filter((m) => m.type !== 'system' && !isMine(m)).map((m) => nameOf(m.author)));
  const namesOn = showName ?? others.size > 1;
  const rows = groupMessages(messages, { gap, unreadFrom });
  const byKey = new Map(messages.map((m) => [m.key, m]));
  // a reply to a message that is gone is dropped (not sent, not shown)
  const liveReply = replyTo != null && byKey.has(replyTo) ? replyTo : null;

  const toBottom = (smooth = false) => {
    const el = listRef.current;
    if (!el) return;
    if (smooth && typeof el.scrollTo === 'function') el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    else el.scrollTop = el.scrollHeight;
    atBottom.current = true;
    setUnseen(0);
  };

  // first open: the unread line or the bottom; later: keep the place when older messages come in on top,
  // follow new ones at the bottom when already there (or when they are your own)
  // the first look at the messages: at the unread line, else at the bottom. Waits while the chat is
  // hidden (inactive tab, closed modal): there is nothing to measure then.
  const open = () => {
    const el = listRef.current;
    if (!el || opened.current || !messages.length || !el.clientHeight) return;
    opened.current = true;
    const line = el.querySelector<HTMLElement>('[data-slot="chat-unread"]');
    // the list is positioned (relative), so offsetTop is measured inside it; room for the sticky day pill
    if (line) el.scrollTop = Math.max(0, line.offsetTop - 44);
    else el.scrollTop = el.scrollHeight;
    atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM;
    lastHeight.current = el.scrollHeight;
  };

  // later: keep the place when older messages come in on top, follow new ones at the bottom when
  // already there (or when they are your own), else count them on the "new messages" button
  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const first = messages[0]?.key;
    const last = messages[messages.length - 1]?.key;
    const before = shownKeys.current;
    const keys = new Set(messages.map((m) => String(m.key)));
    // a whole other conversation in the same Chat: start over as if it was just opened
    if (opened.current && before.size && messages.length && !messages.some((m) => before.has(String(m.key)))) {
      opened.current = false;
      setUnseen(0);
      setReplyTo(null);
    }
    if (!opened.current) open();
    else if (first !== firstKey.current && last === lastKey.current) {
      el.scrollTop += el.scrollHeight - lastHeight.current;
    } else if (last !== lastKey.current) {
      const newest = messages[messages.length - 1];
      const added = messages.filter((m) => !before.has(String(m.key))).length;
      if (atBottom.current || (newest && isMine(newest) && added)) el.scrollTop = el.scrollHeight;
      else if (added) setUnseen((n) => n + added);
    } else if (atBottom.current) el.scrollTop = el.scrollHeight;
    firstKey.current = first;
    lastKey.current = last;
    shownKeys.current = keys;
    lastHeight.current = el.scrollHeight;
  }, [messages, typing.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // a chat first drawn while hidden opens once it gets a size
  useEffect(() => {
    const el = listRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => {
      if (!opened.current) open();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const keepBottom = () => {
    const el = listRef.current;
    if (el && atBottom.current) el.scrollTop = el.scrollHeight;
  };

  const onScroll = () => {
    const el = listRef.current;
    if (!el) return;
    atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM;
    lastHeight.current = el.scrollHeight;
    if (atBottom.current && unseen) setUnseen(0);
  };

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const loadMore = async () => {
    if (!onLoadMore || loadingMore) return;
    const before = messagesRef.current.length;
    setLoadingMore(true);
    setMoreBusy(true);
    setLoadError(false);
    setAnnounce('');
    let ok = true;
    try {
      await onLoadMore();
    } catch {
      ok = false;
    }
    if (!mounted.current) return;
    setLoadingMore(false);
    if (!ok) setLoadError(true);
    // after the new rows are drawn: end the busy state and say once how many came in
    setTimeout(() => {
      if (!mounted.current) return;
      setMoreBusy(false);
      const added = messagesRef.current.length - before;
      if (ok && added > 0) setAnnounce(locale.loadedMore(added));
    }, 100);
  };

  // scroll to a quoted message and light it up for a moment
  const showMessage = (key: T['key']) => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(String(key))}"]`);
    if (!el) return;
    el.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
    setFlash(key);
  };
  useEffect(() => {
    if (flash == null) return undefined;
    const id = setTimeout(() => setFlash(null), 1200);
    return () => clearTimeout(id);
  }, [flash]);

  // the Retry button goes away once the message is sent again: focus moves to the composer, else the log
  const retry = (m: T) => {
    onRetry?.(m);
    const editor = editorRef.current;
    if (editor && !editor.disabled) editor.focus();
    else listRef.current?.focus();
  };

  const startReply = (key: T['key']) => {
    setReplyTo(key);
    editorRef.current?.focus();
  };

  // part props once per render, not per message
  const avatarClass = slot.cls('avatar', CHAT_PARTS.avatar);
  const avatarStyle = slot.sty('avatar');
  const authorProps = slot('author', CHAT_PARTS.author);
  const metaClass = slot.cls('meta', CHAT_PARTS.meta);
  const metaStyle = slot.sty('meta');
  const actionsProps = slot('actions', CHAT_PARTS.actions);

  const statusIcon = (m: T) => {
    const s = m.status;
    if (!s || s === 'failed') return null;
    // read has its own shape (an eye), so it does not depend on colour
    const Icon = s === 'sending' ? icons.Clock : s === 'sent' ? icons.Check : s === 'read' ? icons.Eye : icons.CheckCheck;
    return (
      <span title={locale[s]} className={chatStatusClass(s === 'read')}>
        <Icon aria-label={locale[s]} />
      </span>
    );
  };

  const files = (m: T, mine: boolean) =>
    (m.attachments?.length ?? 0) > 0 && (
      <div className={CHAT_PARTS.files}>
        {m.attachments?.map((f, i) => {
          if (f.thumb) {
            // a picture that finishes loading grows the list: stay at the bottom when the view was there
            const img = <img src={f.thumb} alt={f.name} loading="lazy" onLoad={keepBottom} className={CHAT_PARTS.thumb} />;
            return f.url ? (
              <a key={i} href={f.url} target="_blank" rel="noreferrer noopener" {...slot('attachment', CHAT_PARTS.thumbBox)}>
                {img}
              </a>
            ) : (
              <span key={i} {...slot('attachment', CHAT_PARTS.thumbBox)}>
                {img}
              </span>
            );
          }
          const body = (
            <>
              <span className={chatFileIconClass(mine)}>
                <icons.File />
              </span>
              <span className={CHAT_PARTS.fileText}>
                <span className={CHAT_PARTS.fileName}>{f.name}</span>
                {f.size && <span className={chatFileSizeClass(mine)}>{f.size}</span>}
              </span>
            </>
          );
          return f.url ? (
            <a key={i} href={f.url} target="_blank" rel="noreferrer noopener" {...slot('attachment', chatFileClass({ mine, link: true }))}>
              {body}
            </a>
          ) : (
            <span key={i} {...slot('attachment', chatFileClass({ mine, link: false }))}>
              {body}
            </span>
          );
        })}
      </div>
    );

  const quote = (m: T, mine: boolean) => {
    if (m.replyTo == null) return null;
    const original = byKey.get(m.replyTo);
    const who = original ? (isMine(original) ? locale.you : nameOf(original.author)) : '';
    return (
      <button
        type="button"
        onClick={() => original && showMessage(original.key)}
        {...slot('quote', chatQuoteClass(mine))}
      >
        {who && <span className={chatQuoteWhoClass(mine)}>{who}</span>}
        <span className={chatQuoteTextClass(mine)}>{snippet(original, locale.attachment)}</span>
      </button>
    );
  };

  const message = (m: T, first: boolean, last: boolean) => {
    const mine = isMine(m);
    const name = nameOf(m.author);
    const failed = m.status === 'failed';
    const time = m.time != null && (
      <span className={metaClass} style={metaStyle} data-slot="chat-meta">
        <time title={fullTime(m.time, locale.lang)} className={chatTimeClass(mine)}>
          {clockTime(m.time, locale.lang)}
        </time>
        {mine && statusIcon(m)}
      </span>
    );
    const bubble = (
      <div
        {...slot('bubble', chatBubbleClass({ mine, last, flash: flash === m.key, failed }))}
      >
        {messageRender ? (
          messageRender(m, { mine, first, last })
        ) : (
          <>
            {quote(m, mine)}
            {m.content != null && m.content !== '' && <Text content={m.content} mine={mine} />}
            {files(m, mine)}
          </>
        )}
        {time}
      </div>
    );
    return (
      <div key={m.key} data-key={m.key} role="article" aria-label={(mine ? locale.you : name) || undefined} {...slot('message', chatMessageClass({ mine, last }))}>
        {!mine && showAvatar && (
          <span className={CHAT_PARTS.avatarBox}>
            {last && (
              <Avatar src={srcOf(m.author)} variant="gradient" seed={name} size={32} className={avatarClass} style={avatarStyle} data-slot="chat-avatar">
                {initialsOf(name)}
              </Avatar>
            )}
          </span>
        )}
        <div className={chatColumnClass(mine)}>
          {!mine && namesOn && first && name && <span {...authorProps}>{name}</span>}
          {(mine || !namesOn || !first) && <span className="sr-only">{mine ? locale.you : name}: </span>}
          <div className={chatBubbleLineClass(mine)}>
            {bubble}
            {allowReply && onSend && !disabled && (
              <button type="button" aria-label={locale.reply} title={locale.reply} onClick={() => startReply(m.key)} {...actionsProps}>
                <icons.Reply />
              </button>
            )}
          </div>
          {mine && failed && (
            <span className={CHAT_PARTS.failed}>
              <icons.CircleAlert />
              {locale.failed}
              {onRetry && (
                <>
                  {' · '}
                  <button type="button" onClick={() => retry(m)} className={CHAT_PARTS.retry}>
                    {locale.retry}
                  </button>
                </>
              )}
            </span>
          )}
        </div>
      </div>
    );
  };

  const typingNames = typing.map(nameOf).filter(Boolean);
  const streamingNow = anyStreaming(messages);
  const showSkeleton = loading && rows.length === 0;
  const headerAvatar =
    avatar === false || avatar === null
      ? null
      : (avatar ??
        (typeof title === 'string' && title ? (
          <Avatar variant="gradient" seed={title} size={36}>
            {initialsOf(title)}
          </Avatar>
        ) : null));

  return (
    <div {...rest} {...slot('root', CHAT_PARTS.root)}>
      {(title != null || extra != null) && (
        <div {...slot('header', CHAT_PARTS.header)}>
          {headerAvatar}
          <div className={CHAT_PARTS.headerText}>
            {title != null && <div {...slot('title', CHAT_PARTS.title)}>{title}</div>}
            {description != null && <div {...slot('description', CHAT_PARTS.description)}>{description}</div>}
          </div>
          {extra != null && <div {...slot('extra', CHAT_PARTS.extra)}>{extra}</div>}
        </div>
      )}
      <div
        ref={listRef}
        role="log"
        aria-live="polite"
        aria-busy={loading || moreBusy || streamingNow || undefined}
        aria-label={typeof title === 'string' && title ? title : locale.messages}
        tabIndex={0}
        onScroll={onScroll}
        {...slot('list', CHAT_PARTS.list)}
      >
        {hasMore && onLoadMore && (
          <div {...slot('more', CHAT_PARTS.more)}>
            {loadError && !loadingMore ? (
              <div className={CHAT_PARTS.moreError}>
                <icons.CircleAlert />
                {locale.loadMoreFailed}
                <Button size="small" type="link" onClick={loadMore}>
                  {locale.retry}
                </Button>
              </div>
            ) : (
              <Button size="small" type="text" loading={loadingMore} onClick={loadMore}>
                {locale.loadMore}
              </Button>
            )}
          </div>
        )}
        {showSkeleton ? (
          <div aria-hidden="true" className={CHAT_PARTS.skeleton} data-slot="chat-skeleton">
            {['w-2/5 self-start', 'w-1/2 self-end', 'w-1/3 self-start', 'w-2/5 self-end'].map((w) => (
              <span key={w} className={`${CHAT_PARTS.skeletonBubble} ${w}`} />
            ))}
          </div>
        ) : rows.length === 0 && !typingNames.length ? (
          <div {...slot('empty', CHAT_PARTS.empty)}>
            <icons.MessagesSquare />
            {/* nobody can write here: do not invite to (an app's own text wins) */}
            {onSend && !disabled ? locale.empty : (localeProp?.emptyReadOnly ?? localeProp?.empty ?? locale.emptyReadOnly)}
          </div>
        ) : (
          rows.map((row) => {
            if (row.type === 'day')
              return (
                <div key={row.key} {...slot('day', CHAT_PARTS.day)}>
                  <span className={CHAT_PARTS.dayPill}>
                    {dayLabel(row.time, now, locale.lang, locale)}
                  </span>
                </div>
              );
            if (row.type === 'unread')
              return (
                <div key={row.key} {...slot('unread', CHAT_PARTS.unread)}>
                  {locale.unread}
                </div>
              );
            const m = row.message;
            if (m.type === 'system')
              return (
                <div key={row.key} data-key={m.key} {...slot('system', CHAT_PARTS.system)}>
                  {m.content}
                  {m.time != null && <span className="sr-only"> · {clockTime(m.time, locale.lang)}</span>}
                </div>
              );
            return message(m, row.first, row.last);
          })
        )}
        {typingNames.length > 0 && (
          // aria-live off: inside the log, but not read out every time someone starts typing
          <div aria-live="off" {...slot('typing', CHAT_PARTS.typing)}>
            <span aria-hidden="true" className={CHAT_PARTS.typingDots}>
              {[0, 150, 300].map((d) => (
                <span key={d} className={CHAT_PARTS.typingDot} style={{ animationDelay: `${d}ms` }} />
              ))}
            </span>
            {locale.typing(typingNames)}
          </div>
        )}
      </div>
      <span role="status" className="sr-only">
        {showSkeleton ? locale.loading : announce}
      </span>
      {unseen > 0 && (
        <div className={CHAT_PARTS.jumpBox}>
          <button type="button" onClick={() => toBottom(true)} {...slot('jump', chatJumpClass(!!onSend))}>
            <icons.ArrowDown />
            {locale.newMessages(unseen)}
          </button>
        </div>
      )}
      {onSend && (
        <Composer
          editorRef={editorRef}
          onSend={async (text, sent) => {
            const answered = liveReply;
            await onSend(text, { files: sent, ...(answered != null ? { replyTo: answered } : {}) });
            // a reply picked while this was sending stays
            setReplyTo((r) => (r === answered ? null : r));
            requestAnimationFrame(() => toBottom());
          }}
          attachment={attachment}
          disabled={disabled}
          stop={onStop && streamingNow ? onStop : undefined}
          placeholder={placeholder ?? locale.placeholder}
          locale={locale}
          slot={slot}
          reply={
            liveReply != null
              ? { who: isMine(byKey.get(liveReply) as T) ? locale.you : nameOf(byKey.get(liveReply)?.author), text: snippet(byKey.get(liveReply), locale.attachment), cancel: () => setReplyTo(null) }
              : null
          }
        />
      )}
    </div>
  );
}

type ChatTexts = typeof DEFAULT_LOCALE;

interface ComposerProps {
  editorRef: RefObject<HTMLTextAreaElement | null>;
  onSend: (text: string, files: File[]) => Promise<unknown>;
  attachment: ChatProps['attachment'];
  disabled: boolean;
  /** set while a message streams and onStop is given: the send button becomes Stop */
  stop?: () => void;
  placeholder: string;
  locale: ChatTexts;
  slot: Slot<ChatPart>;
  reply: { who: string; text: ReactNode; cancel: () => void } | null;
}

/** Text box with files and a reply preview: Enter sends, Shift + Enter for a new line, Esc drops the reply. */
function Composer({ editorRef, onSend, attachment, disabled, stop, placeholder, locale, slot, reply }: ComposerProps) {
  const icons = useIcons(ICONS);
  const [text, setText] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const fileOptions = typeof attachment === 'object' && attachment ? attachment : {};
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const problemOf = (f: File) => chatFileProblem(f, fileOptions);
  const problemText = (f: File) => {
    const problem = problemOf(f);
    if (problem === 'type') return locale.fileWrongType;
    if (problem === 'size') return locale.fileTooLarge(formatBytes(fileOptions.maxSize ?? 0, locale.lang === 'id' ? ',' : '.'));
    return null;
  };

  // grow with the text
  useLayoutEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [text, editorRef]);

  // a file that is too large or of another type has to go first (its chip says why)
  const canSend = !disabled && !busy && !stop && (text.trim() !== '' || files.length > 0) && !files.some((f) => problemOf(f));

  const submit = async () => {
    if (!canSend) return;
    setBusy(true);
    setFailed(false);
    const sentText = text;
    const sentFiles = files;
    try {
      await onSend(text.trim(), files);
      // only what was sent goes: text typed and files picked while it was sending stay
      setText((t) => (t === sentText ? '' : t));
      setFiles((list) => list.filter((f) => !sentFiles.includes(f)));
    } catch {
      // keep the text and files so they can be sent again, and say so above the composer
      setFailed(true);
    } finally {
      setBusy(false);
      editorRef.current?.focus();
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // isComposing / 229: the Enter that confirms a word of an input method (Chinese, Japanese, ...) is not a send
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && e.nativeEvent.keyCode !== 229) {
      e.preventDefault();
      submit();
    } else if (e.key === 'Escape' && reply) {
      e.stopPropagation();
      reply.cancel();
    }
  };

  const boxStyle: CSSProperties | undefined = slot.sty('editor');
  return (
    <div className={slot.cls('editor', CHAT_PARTS.editor)} style={boxStyle} data-slot="chat-editor">
      {failed && (
        <div id={errorId} role="alert" className={CHAT_PARTS.sendError} data-slot="chat-send-error">
          <icons.CircleAlert />
          <span>{locale.sendFailed}</span>
        </div>
      )}
      {reply && (
        <div {...slot('reply-preview', CHAT_PARTS.replyPreview)}>
          <div className="min-w-0 flex-1">
            <span className={CHAT_PARTS.replyWho}>{locale.replyingTo(reply.who)}</span>
            <span className={CHAT_PARTS.replyText}>{reply.text}</span>
          </div>
          <button
            type="button"
            aria-label={locale.cancelReply}
            title={locale.cancelReply}
            onClick={reply.cancel}
            className={CHAT_PARTS.replyCancel}
          >
            <icons.X />
          </button>
        </div>
      )}
      {files.length > 0 && (
        <ul className={CHAT_PARTS.picked}>
          {files.map((f, i) => {
            const problem = problemText(f);
            const size = typeof f.size === 'number' ? formatBytes(f.size, locale.lang === 'id' ? ',' : '.') : '';
            return (
            <li key={`${f.name}-${i}`} className={chatPickedFileClass(!!problem)}>
              <icons.Paperclip className={CHAT_PARTS.pickedIcon} />
              <span className={CHAT_PARTS.pickedName}>{f.name}</span>
              {size && <span className={CHAT_PARTS.pickedSize}>{size}</span>}
              {problem && <span className={CHAT_PARTS.pickedError}>{problem}</span>}
              <button
                type="button"
                aria-label={`${locale.removeFile}: ${f.name}`}
                onClick={() => setFiles((list) => list.filter((_, j) => j !== i))}
                className={CHAT_PARTS.pickedRemove}
              >
                <icons.X />
              </button>
            </li>
            );
          })}
        </ul>
      )}
      <div className={CHAT_PARTS.row}>
        {attachment && (
          <>
            <input
              ref={fileRef}
              type="file"
              hidden
              accept={fileOptions.accept}
              multiple={fileOptions.multiple ?? true}
              onChange={(e) => {
                const picked = [...(e.target.files ?? [])];
                if (picked.length) setFiles((list) => [...list, ...picked]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              aria-label={locale.attach}
              title={locale.attach}
              disabled={disabled}
              onClick={() => fileRef.current?.click()}
              className={CHAT_PARTS.attach}
            >
              <icons.Paperclip />
            </button>
          </>
        )}
        <textarea
          ref={editorRef}
          rows={1}
          value={text}
          disabled={disabled}
          placeholder={placeholder}
          aria-label={placeholder}
          aria-describedby={[failed ? errorId : '', disabled ? '' : hintId].filter(Boolean).join(' ') || undefined}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          className={CHAT_PARTS.textarea}
        />
        {stop ? (
          <Button
            type="primary"
            icon={<span className={CHAT_PARTS.stopIcon} />}
            aria-label={locale.stop}
            title={locale.stop}
            onClick={() => {
              stop();
              editorRef.current?.focus();
            }}
            className="shrink-0"
          />
        ) : (
          <Button type="primary" icon={<icons.Send />} aria-label={locale.send} title={locale.send} loading={busy} disabled={!canSend} onClick={submit} className="shrink-0" />
        )}
      </div>
      {!disabled && (
        <div id={hintId} className={CHAT_PARTS.hint}>
          {locale.hint}
        </div>
      )}
    </div>
  );
}
