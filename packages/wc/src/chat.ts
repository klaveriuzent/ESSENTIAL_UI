/*
 * <eui-chat>: the Chat component as a custom element.
 *   <eui-chat title="Rina Wati" description="Online" current-user="Admin Demo" attachment
 *     messages='[{"key":1,"author":"Rina Wati","content":"Hello","time":"2026-12-09T09:00:00"}]'>
 *     <eui-button slot="extra" type="text" icon="phone" aria-label="Call"></eui-button>
 *   </eui-chat>
 * Props: messages (JSON, oldest first: [{ key, type?: 'message' | 'system', author: name | { name, src? },
 * content (text; http(s) links become clickable), time, status?: 'sending' | 'sent' | 'delivered' | 'read' |
 * 'failed', attachments?: [{ name, url?, size?, thumb? }], replyTo? }]), current-user (a name or JSON
 * { name, src }: messages by this author show on the right), title (taken off the host so the browser
 * shows no tooltip), description, avatar (image address for the header, or false to hide; default: the
 * title's initials), attachment (true or JSON { accept, multiple }: the attach button), typing (JSON list
 * of the people typing now), has-more (a "Load earlier messages" button), unread-from (key of the first
 * unread message: a line goes before it and the chat opens there), allow-reply (default true),
 * show-avatar (default true), show-name (default: when more than one other person writes), gap (ms that
 * still joins messages of one sender, default 300000), height (number of pixels or any CSS length,
 * default 480; '100%' fills the parent), disabled (composer turned off), read-only (no composer),
 * placeholder, locale (JSON texts).
 * Slots: slot="extra" (header buttons).
 * Parts: root, header, title, description, extra, list, more, day, unread, message, avatar, author, bubble,
 * quote, attachment, meta, actions, system, typing, jump, editor, reply-preview, empty
 * (data-slot="chat", "chat-header", ...).
 * Keyboard: Enter sends, Shift + Enter adds a line, Esc drops the reply being written.
 * Events:
 *   `send`       detail { text, files, fileNames, replyTo?, waitUntil(promise) }: the composer sent a
 *                message. Without waitUntil the text clears at once; with it the send button waits, and
 *                a rejected promise keeps the text and files so they can be sent again:
 *                chat.addEventListener('send', (e) => e.detail.waitUntil(save(e.detail.text)))
 *   `retry`      detail { key, message }: Retry was pressed on one of your failed messages
 *   `load-more`  detail { waitUntil(promise) }: "Load earlier messages" was pressed. Put the older
 *                messages in front; the view keeps its place.
 */
import { authorName, clockTime, dayLabel, groupMessages, linkSegments } from '@klaveriuzent/essential-ui-core/Chat/chatUtils.js';
import { fullTime } from '@klaveriuzent/essential-ui-core/time.js';
import type { DateInput } from '@klaveriuzent/essential-ui-core/time.js';
import { ArrowDown, Check, CheckCheck, CircleAlert, Clock, File as FileShape, Loader2, MessagesSquare, Paperclip, Reply, Send, X } from '@klaveriuzent/essential-ui-core/icons.js';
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
  chatQuoteClass,
  chatQuoteTextClass,
  chatQuoteWhoClass,
  chatStatusClass,
  chatTimeClass,
} from '@klaveriuzent/essential-ui-core/recipes/chat.js';
import { AVATAR_ROUND, gradientBackground, initialsOf } from '@klaveriuzent/essential-ui-core/recipes/avatar.js';
import { BUTTON_PARTS, buttonLook } from '@klaveriuzent/essential-ui-core/recipes/button.js';
import { tw } from '@klaveriuzent/essential-ui-core/tw.js';
import { EuiElement } from './base.ts';
import type { ElementProps, EventDefs, PropDefs } from './base.ts';
import { h, setAttrs, svgIcon } from './dom.ts';
import type { Child } from './dom.ts';
import chatTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Chat.js';

/** A person: a name, or { name, src } with an avatar image. */
export type ChatPerson = string | { name: string; src?: string };

/** A file on a message. */
export interface ChatAttachment {
  name: string;
  url?: string;
  size?: string;
  thumb?: string;
}

/** One message of <eui-chat>. */
export interface ChatMessage {
  key: string | number;
  type?: 'message' | 'system';
  author?: ChatPerson;
  content?: string;
  time?: DateInput;
  status?: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
  attachments?: ChatAttachment[];
  replyTo?: string | number;
}

/** detail of the send event */
export interface ChatSendDetail {
  /** the text, trimmed */
  text: string;
  /** the files picked with the attach button */
  files: File[];
  /** their names (what server-side frameworks such as Blazor receive) */
  fileNames: string[];
  /** key of the message being answered */
  replyTo?: string | number;
  /** keeps the composer busy until the promise settles; a rejection keeps the text */
  waitUntil(promise: PromiseLike<unknown>): void;
}
/** detail of the retry event */
export interface ChatRetryDetail {
  key: string | number;
  message: ChatMessage;
}
/** detail of the load-more event */
export interface ChatLoadMoreDetail {
  waitUntil(promise: PromiseLike<unknown>): void;
}

const NEAR_BOTTOM = 80;
const nameOf = (p: ChatPerson | null | undefined): string => authorName(p);
const srcOf = (p: ChatPerson | null | undefined): string | undefined => (typeof p === 'string' ? undefined : p?.src);
const same = (a: unknown, b: unknown): boolean => a != null && b != null && String(a) === String(b);

/** A round avatar: the image, else initials on the name's gradient. */
function avatarEl(person: ChatPerson | undefined, size: number, cls: string, style?: Record<string, string | number>): HTMLElement {
  const name = nameOf(person);
  const src = srcOf(person);
  const el = h('span', { className: tw(AVATAR_ROUND, cls), style: { width: size, height: size, fontSize: size / 2.4, backgroundImage: src ? undefined : gradientBackground(name), ...style } });
  if (src) el.append(h('img', { className: 'size-full object-cover', attrs: { src, alt: '' } }));
  else el.textContent = initialsOf(name);
  return el;
}

/** Runs the promises given to waitUntil; resolves true when they all fulfil, false when one rejects. */
function settle(waits: PromiseLike<unknown>[]): Promise<boolean> {
  return Promise.all(waits).then(
    () => true,
    () => false
  );
}

/** A cached row and the signature it was drawn from. */
interface CachedRow {
  el: HTMLElement;
  sig: string;
}

export class EuiChat extends EuiElement {
  static override part = 'chat';
  static override preset = 'Chat';
  static override defaultTexts = { Chat: chatTexts };
  static override events = {
    send: "import('./chat.js').ChatSendDetail",
    retry: "import('./chat.js').ChatRetryDetail",
    'load-more': "import('./chat.js').ChatLoadMoreDetail",
  } satisfies EventDefs;
  static override props = {
    messages: { type: 'json', default: [], tsType: "import('./chat.js').ChatMessage[]" },
    currentUser: { type: 'json', attribute: 'current-user', tsType: "import('./chat.js').ChatPerson" },
    title: { type: 'string', consume: true },
    description: { type: 'string' },
    avatar: { type: 'json', tsType: 'string | false' },
    attachment: { type: 'json', default: false, tsType: 'boolean | { accept?: string; multiple?: boolean }' },
    typing: { type: 'json', default: [], tsType: "import('./chat.js').ChatPerson[]" },
    hasMore: { type: 'boolean', attribute: 'has-more', default: false },
    unreadFrom: { type: 'string', attribute: 'unread-from' },
    allowReply: { type: 'boolean', attribute: 'allow-reply', default: true },
    showAvatar: { type: 'boolean', attribute: 'show-avatar', default: true },
    showName: { type: 'boolean', attribute: 'show-name' },
    gap: { type: 'number' },
    height: { type: 'json', default: 480, tsType: 'number | string' },
    disabled: { type: 'boolean', default: false },
    readOnly: { type: 'boolean', attribute: 'read-only', default: false },
    placeholder: { type: 'string' },
    locale: { type: 'json', tsType: 'Record<string, unknown>' },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts). title is an HTMLElement member: not declared.
  declare messages: ChatMessage[];
  declare currentUser: ChatPerson | undefined;
  declare description: string | undefined;
  declare avatar: string | false | undefined;
  declare attachment: boolean | { accept?: string; multiple?: boolean };
  declare typing: ChatPerson[];
  declare hasMore: boolean;
  declare unreadFrom: string | undefined;
  declare allowReply: boolean;
  declare showAvatar: boolean;
  declare showName: boolean | undefined;
  declare gap: number | undefined;
  declare height: number | string;
  declare disabled: boolean;
  declare readOnly: boolean;
  declare placeholder: string | undefined;
  declare locale: Record<string, unknown> | undefined;

  // Internal state
  declare _root: HTMLDivElement | undefined;
  declare _header: HTMLDivElement;
  declare _headerAvatar: HTMLElement | null;
  declare _headerAvatarSig: string;
  declare _titleEl: HTMLDivElement;
  declare _descEl: HTMLDivElement;
  declare _headerText: HTMLDivElement;
  declare _extra: HTMLDivElement;
  declare _list: HTMLDivElement;
  declare _more: HTMLDivElement;
  declare _moreButton: HTMLButtonElement;
  declare _empty: HTMLDivElement;
  declare _typingEl: HTMLDivElement;
  declare _typingText: Text;
  declare _jump: HTMLButtonElement;
  declare _jumpText: Text;
  declare _editor: HTMLDivElement;
  declare _replyBox: HTMLDivElement;
  declare _replyWho: HTMLSpanElement;
  declare _replyText: HTMLSpanElement;
  declare _replyCancel: HTMLButtonElement;
  declare _picked: HTMLUListElement;
  declare _fileInput: HTMLInputElement;
  declare _attachButton: HTMLButtonElement;
  declare _textarea: HTMLTextAreaElement;
  declare _sendButton: HTMLButtonElement;
  declare _rows: Map<string, CachedRow>;
  declare _opened: boolean;
  declare _atBottom: boolean;
  declare _lastHeight: number;
  declare _firstKey: string | undefined;
  declare _lastKey: string | undefined;
  declare _shownKeys: Set<string>;
  declare _unseen: number;
  declare _replyTo: string | number | null;
  declare _files: File[];
  declare _busy: boolean;
  declare _loadingMore: boolean;
  declare _flash: string | null;
  declare _flashTimer: ReturnType<typeof setTimeout> | undefined;
  declare _clock: ReturnType<typeof setInterval> | undefined;
  declare _resize: ResizeObserver | undefined;

  constructor() {
    super();
    this._rows = new Map();
    this._opened = false;
    this._atBottom = true;
    this._lastHeight = 0;
    this._shownKeys = new Set();
    this._unseen = 0;
    this._replyTo = null;
    this._files = [];
    this._busy = false;
    this._loadingMore = false;
    this._flash = null;
    this._headerAvatar = null;
    this._headerAvatarSig = '';
  }

  override connected(): void {
    // day names ("Today") move on at midnight
    this._clock ??= setInterval(() => this.requestUpdate(), 60000);
    if (typeof ResizeObserver !== 'undefined' && !this._resize) {
      // a chat first drawn while hidden (inactive tab, closed dialog) opens once it gets a size
      this._resize = new ResizeObserver(() => {
        if (!this._opened) this._open();
      });
    }
    if (this._list) this._resize?.observe(this._list);
  }

  override disconnected(): void {
    clearInterval(this._clock);
    this._clock = undefined;
    clearTimeout(this._flashTimer);
    this._resize?.disconnect();
  }

  get _messages(): ChatMessage[] {
    const list = this.prop('messages');
    return Array.isArray(list) ? list.filter((m) => m && m.key != null) : [];
  }

  _isMine(m: ChatMessage): boolean {
    const me = nameOf(this.prop('currentUser'));
    return !!me && nameOf(m.author) === me;
  }

  get _composer(): boolean {
    return !this.prop('readOnly');
  }

  // ---------- scrolling

  _measureBottom(): void {
    const el = this._list;
    this._atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM;
  }

  /** The first look: at the unread line, else at the bottom. Waits while the chat has no size. */
  _open(): void {
    const el = this._list;
    if (!el || this._opened || !this._messages.length || !el.clientHeight) return;
    this._opened = true;
    const line = el.querySelector<HTMLElement>('[data-slot="chat-unread"]');
    if (line) el.scrollTop = Math.max(0, line.offsetTop - 44);
    else el.scrollTop = el.scrollHeight;
    this._measureBottom();
    this._lastHeight = el.scrollHeight;
  }

  _toBottom(smooth = false): void {
    const el = this._list;
    if (smooth && typeof el.scrollTo === 'function') el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    else el.scrollTop = el.scrollHeight;
    this._atBottom = true;
    if (this._unseen) {
      this._unseen = 0;
      this.requestUpdate();
    }
  }

  _onScroll(): void {
    this._measureBottom();
    this._lastHeight = this._list.scrollHeight;
    if (this._atBottom && this._unseen) {
      this._unseen = 0;
      this.requestUpdate();
    }
  }

  /** After the rows changed: the same rules as the React Chat. */
  _follow(messages: ChatMessage[]): void {
    const el = this._list;
    const first = messages.length ? String(messages[0].key) : undefined;
    const last = messages.length ? String(messages[messages.length - 1].key) : undefined;
    const before = this._shownKeys;
    // a whole other conversation in the same element: start over
    if (this._opened && before.size && messages.length && !messages.some((m) => before.has(String(m.key)))) {
      this._opened = false;
      this._unseen = 0;
      this._replyTo = null;
    }
    if (!this._opened) this._open();
    else if (first !== this._firstKey && last === this._lastKey) el.scrollTop += el.scrollHeight - this._lastHeight;
    else if (last !== this._lastKey) {
      const newest = messages[messages.length - 1];
      const added = messages.filter((m) => !before.has(String(m.key))).length;
      if (this._atBottom || (newest && this._isMine(newest) && added)) el.scrollTop = el.scrollHeight;
      else if (added) this._unseen += added;
    } else if (this._atBottom) el.scrollTop = el.scrollHeight;
    this._firstKey = first;
    this._lastKey = last;
    this._shownKeys = new Set(messages.map((m) => String(m.key)));
    this._lastHeight = el.scrollHeight;
  }

  // ---------- actions

  _startReply(key: string | number): void {
    this._replyTo = key;
    this.requestUpdate();
    this._textarea?.focus();
  }

  _showMessage(key: string | number): void {
    const row = [...this._list.querySelectorAll<HTMLElement>('[data-key]')].find((r) => r.getAttribute('data-key') === String(key));
    if (!row) return;
    row.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
    this._flash = String(key);
    clearTimeout(this._flashTimer);
    this._flashTimer = setTimeout(() => {
      this._flash = null;
      this.requestUpdate();
    }, 1200);
    this.requestUpdate();
  }

  _loadMore(): void {
    if (this._loadingMore) return;
    const waits: PromiseLike<unknown>[] = [];
    this.emit('load-more', { waitUntil: (p: PromiseLike<unknown>) => p && typeof p.then === 'function' && waits.push(p) } satisfies ChatLoadMoreDetail);
    if (!waits.length) return;
    this._loadingMore = true;
    this.requestUpdate();
    settle(waits).then(() => {
      this._loadingMore = false;
      this.requestUpdate();
    });
  }

  _liveReply(messages: ChatMessage[]): ChatMessage | undefined {
    return this._replyTo == null ? undefined : messages.find((m) => same(m.key, this._replyTo));
  }

  _canSend(): boolean {
    return !this.prop('disabled') && !this._busy && (this._textarea.value.trim() !== '' || this._files.length > 0);
  }

  _submit(): void {
    if (!this._canSend()) return;
    const sentText = this._textarea.value;
    const sentFiles = [...this._files];
    const answered = this._liveReply(this._messages)?.key;
    const waits: PromiseLike<unknown>[] = [];
    const detail: ChatSendDetail = {
      text: sentText.trim(),
      files: sentFiles,
      fileNames: sentFiles.map((f) => f.name),
      waitUntil: (p) => {
        if (p && typeof p.then === 'function') waits.push(p);
      },
    };
    if (answered != null) detail.replyTo = answered;
    this.emit('send', detail);
    // only what was sent goes: text typed, files picked and a reply chosen meanwhile stay
    const clear = () => {
      if (this._textarea.value === sentText) this._textarea.value = '';
      this._files = this._files.filter((f) => !sentFiles.includes(f));
      if (same(this._replyTo, answered)) this._replyTo = null;
      this._autosize();
      requestAnimationFrame(() => this._toBottom());
    };
    if (!waits.length) {
      clear();
      this.requestUpdate();
      return;
    }
    this._busy = true;
    this.requestUpdate();
    settle(waits).then((ok) => {
      if (ok) clear();
      this._busy = false;
      this.requestUpdate();
      this._textarea.focus();
    });
  }

  _autosize(): void {
    const el = this._textarea;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }

  // ---------- drawing

  /** Builds the parts that stay for the element's life (so focus and typed text are kept). */
  _build(): void {
    this._root = h('div');
    this._header = h('div');
    this._titleEl = h('div');
    this._descEl = h('div');
    this._headerText = h('div', {}, [this._titleEl, this._descEl]);
    this._extra = h('div');
    this._list = h('div', { attrs: { role: 'log', 'aria-live': 'polite', tabindex: '0' }, on: { scroll: () => this._onScroll() } });
    this._moreButton = h('button', { attrs: { type: 'button' }, on: { click: () => this._loadMore() } });
    this._more = h('div', {}, [this._moreButton]);
    this._empty = h('div');
    this._typingText = document.createTextNode('');
    this._typingEl = h('div', {}, [
      h('span', { className: CHAT_PARTS.typingDots, attrs: { 'aria-hidden': 'true' } }, [0, 150, 300].map((d) => h('span', { className: CHAT_PARTS.typingDot, style: { animationDelay: `${d}ms` } }))),
      this._typingText,
    ]);
    this._jumpText = document.createTextNode('');
    this._jump = h('button', { attrs: { type: 'button' }, on: { click: () => this._toBottom(true) } }, [svgIcon(ArrowDown), this._jumpText]);
    // composer
    this._replyWho = h('span', { className: CHAT_PARTS.replyWho });
    this._replyText = h('span', { className: CHAT_PARTS.replyText });
    this._replyCancel = h(
      'button',
      {
        className: CHAT_PARTS.replyCancel,
        attrs: { type: 'button' },
        on: {
          click: () => {
            this._replyTo = null;
            this.requestUpdate();
          },
        },
      },
      [svgIcon(X)]
    );
    this._replyBox = h('div', {}, [h('div', { className: 'min-w-0 flex-1' }, [this._replyWho, this._replyText]), this._replyCancel]);
    this._picked = h('ul', { className: CHAT_PARTS.picked });
    this._fileInput = h('input', {
      attrs: { type: 'file', hidden: true },
      on: {
        change: () => {
          const picked = [...(this._fileInput.files ?? [])];
          if (picked.length) this._files = [...this._files, ...picked];
          this._fileInput.value = '';
          this.requestUpdate();
        },
      },
    });
    this._attachButton = h('button', { className: CHAT_PARTS.attach, attrs: { type: 'button' }, on: { click: () => this._fileInput.click() } }, [svgIcon(Paperclip)]);
    this._textarea = h('textarea', {
      className: CHAT_PARTS.textarea,
      attrs: { rows: '1' },
      on: {
        input: () => {
          this._autosize();
          this._sendButton.disabled = !this._canSend();
        },
        keydown: (e) => {
          // isComposing / 229: the Enter that confirms a word of an input method is not a send
          if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
            e.preventDefault();
            this._submit();
          } else if (e.key === 'Escape' && this._replyTo != null) {
            e.stopPropagation();
            this._replyTo = null;
            this.requestUpdate();
          }
        },
      },
    });
    this._sendButton = h('button', { attrs: { type: 'button' }, on: { click: () => this._submit() } });
    this._editor = h('div', {}, [this._replyBox, this._picked, h('div', { className: CHAT_PARTS.row }, [this._fileInput, this._attachButton, this._textarea, this._sendButton])]);
    this.own(this._root);
    this._resize?.observe(this._list);
  }

  /** One message row. */
  _messageEl(m: ChatMessage, first: boolean, last: boolean, o: { namesOn: boolean; showAvatar: boolean; reply: boolean; byKey: Map<string, ChatMessage>; part: ReturnType<EuiElement['parts']>; texts: ReturnType<EuiChat['_texts']> }): HTMLElement {
    const { part, texts } = o;
    const mine = this._isMine(m);
    const name = nameOf(m.author);
    const failed = m.status === 'failed';
    const row = h('div', { attrs: { 'data-key': String(m.key) } });
    this.applyPart(row, part('message', chatMessageClass({ mine, last })));

    // the bubble: quote, text, files, time and ticks
    const bubble = h('div');
    this.applyPart(bubble, part('bubble', chatBubbleClass({ mine, last, flash: this._flash === String(m.key), failed })));
    if (m.replyTo != null) {
      const original = o.byKey.get(String(m.replyTo));
      const who = original ? (this._isMine(original) ? texts.you : nameOf(original.author)) : '';
      const quote = h('button', { attrs: { type: 'button' }, on: { click: () => original && this._showMessage(original.key) } }, [
        who ? h('span', { className: chatQuoteWhoClass(mine), text: who }) : null,
        h('span', { className: chatQuoteTextClass(mine), text: this._snippet(original, texts.attachment) }),
      ]);
      this.applyPart(quote, part('quote', chatQuoteClass(mine)));
      bubble.append(quote);
    }
    if (m.content != null && m.content !== '') {
      for (const seg of linkSegments(String(m.content))) {
        bubble.append(seg.url ? h('a', { className: chatLinkClass(mine), attrs: { href: seg.url, target: '_blank', rel: 'noreferrer noopener' }, text: seg.text }) : document.createTextNode(seg.text));
      }
    }
    if (m.attachments?.length) {
      const box = h('div', { className: CHAT_PARTS.files });
      for (const f of m.attachments) {
        let el: HTMLElement;
        if (f.thumb) {
          const img = h('img', { className: CHAT_PARTS.thumb, attrs: { src: f.thumb, alt: f.name, loading: 'lazy' }, on: { load: () => this._atBottom && (this._list.scrollTop = this._list.scrollHeight) } });
          el = f.url ? h('a', { attrs: { href: f.url, target: '_blank', rel: 'noreferrer noopener' } }, [img]) : h('span', {}, [img]);
          this.applyPart(el, part('attachment', CHAT_PARTS.thumbBox));
        } else {
          const kids: Child[] = [
            h('span', { className: chatFileIconClass(mine) }, [svgIcon(FileShape)]),
            h('span', { className: CHAT_PARTS.fileText }, [h('span', { className: CHAT_PARTS.fileName, text: f.name }), f.size ? h('span', { className: chatFileSizeClass(mine), text: String(f.size) }) : null]),
          ];
          el = f.url ? h('a', { attrs: { href: f.url, target: '_blank', rel: 'noreferrer noopener' } }, kids) : h('span', {}, kids);
          this.applyPart(el, part('attachment', chatFileClass({ mine, link: !!f.url })));
        }
        box.append(el);
      }
      bubble.append(box);
    }
    if (m.time != null) {
      const meta = h('span', {}, [h('time', { className: chatTimeClass(mine), attrs: { title: fullTime(m.time, texts.lang) }, text: clockTime(m.time, texts.lang) })]);
      if (mine && m.status && m.status !== 'failed') {
        const label = texts[m.status];
        meta.append(h('span', { className: chatStatusClass(m.status === 'read'), attrs: { title: label } }, [svgIcon(m.status === 'sending' ? Clock : m.status === 'sent' ? Check : CheckCheck, { label })]));
      }
      this.applyPart(meta, part('meta', CHAT_PARTS.meta));
      bubble.append(meta);
    }

    const line = h('div', { className: chatBubbleLineClass(mine) }, [bubble]);
    if (o.reply) {
      const reply = h('button', { attrs: { type: 'button', 'aria-label': texts.reply, title: texts.reply }, on: { click: () => this._startReply(m.key) } }, [svgIcon(Reply)]);
      this.applyPart(reply, part('actions', CHAT_PARTS.actions));
      line.append(reply);
    }
    const column = h('div', { className: chatColumnClass(mine) });
    if (!mine && o.namesOn && first && name) {
      const author = h('span', { text: name });
      this.applyPart(author, part('author', CHAT_PARTS.author));
      column.append(author);
    } else column.append(h('span', { className: 'sr-only', text: `${mine ? texts.you : name}: ` }));
    column.append(line);
    if (mine && failed) {
      const retry = h('button', { className: CHAT_PARTS.retry, attrs: { type: 'button' }, text: texts.retry, on: { click: () => this.emit('retry', { key: m.key, message: m } satisfies ChatRetryDetail) } });
      column.append(h('span', { className: CHAT_PARTS.failed }, [svgIcon(CircleAlert), texts.failed, ' · ', retry]));
    }
    if (!mine && o.showAvatar) {
      const box = h('span', { className: CHAT_PARTS.avatarBox });
      if (last) {
        const face = avatarEl(m.author, 32, part.cls('avatar', CHAT_PARTS.avatar), part.sty('avatar') as Record<string, string | number> | undefined);
        face.setAttribute('data-slot', 'chat-avatar');
        box.append(face);
      }
      row.append(box);
    }
    row.append(column);
    return row;
  }

  _snippet(m: ChatMessage | undefined, attachmentText: string): string {
    if (!m) return '…';
    if (m.content) return String(m.content);
    if (m.attachments?.length) return `${attachmentText}: ${m.attachments[0].name}`;
    return '';
  }

  _texts(locale: Record<string, unknown> | undefined) {
    return this.texts('Chat', locale);
  }

  override render(p: ElementProps<typeof EuiChat>): void {
    if (!this._root) this._build();
    const part = this.parts({ ...p, style: { height: typeof p.height === 'number' ? `${p.height}px` : String(p.height ?? 480), ...p.style } });
    const texts = this._texts(p.locale);
    const messages = this._messages;
    const byKey = new Map(messages.map((m) => [String(m.key), m]));
    const composer = this._composer;
    const disabled = !!p.disabled;
    const others = new Set(messages.filter((m) => m.type !== 'system' && !this._isMine(m)).map((m) => nameOf(m.author)));
    const namesOn = p.showName ?? others.size > 1;
    const reply = !!p.allowReply && composer && !disabled;
    const now = Date.now();
    const title = p.title;

    // header
    const hasHeader = !!title || this.hasSlotted('extra');
    this.slotTarget('extra', this._extra);
    if (hasHeader) {
      const avatarSig = `${String(p.avatar)}|${title ?? ''}`;
      if (avatarSig !== this._headerAvatarSig) {
        this._headerAvatar?.remove();
        this._headerAvatar = p.avatar === false || (!p.avatar && !title) ? null : avatarEl(typeof p.avatar === 'string' && p.avatar ? { name: title ?? '', src: p.avatar } : (title ?? ''), 36, '');
        this._headerAvatarSig = avatarSig;
      }
      this.applyPart(this._header, part('header', CHAT_PARTS.header));
      this._headerText.className = CHAT_PARTS.headerText;
      this.applyPart(this._titleEl, part('title', CHAT_PARTS.title));
      this._titleEl.textContent = title ?? '';
      this._titleEl.hidden = !title;
      this.applyPart(this._descEl, part('description', CHAT_PARTS.description));
      this._descEl.textContent = p.description ?? '';
      this._descEl.hidden = !p.description;
      this.applyPart(this._extra, part('extra', CHAT_PARTS.extra));
      const kids = [this._headerAvatar, this._headerText, this.hasSlotted('extra') ? this._extra : null].filter((x): x is HTMLElement => !!x);
      if (kids.length !== this._header.children.length || kids.some((k, i) => this._header.children[i] !== k)) this._header.replaceChildren(...kids);
    }

    // list
    this.applyPart(this._list, part('list', CHAT_PARTS.list));
    setAttrs(this._list, { 'aria-label': title || null });
    this.applyPart(this._more, part('more', CHAT_PARTS.more));
    const look = buttonLook({ type: 'text', size: 'small', loading: this._loadingMore });
    this._moreButton.className = look.className;
    this._moreButton.replaceChildren(...(this._loadingMore ? [h('span', { className: BUTTON_PARTS.spinner }, [svgIcon(Loader2)])] : []), texts.loadMore);
    const rowEls: HTMLElement[] = [];
    const used = new Set<string>();
    for (const row of groupMessages(messages, { gap: p.gap, unreadFrom: p.unreadFrom })) {
      let el: HTMLElement;
      let sig: string;
      const key = `${row.type}:${String(row.key)}`;
      if (row.type === 'day') {
        const label = dayLabel(row.time, now, texts.lang, texts);
        sig = `${label}|${JSON.stringify(p.classNames?.day ?? '')}`;
        const cached = this._rows.get(key);
        if (cached?.sig === sig) el = cached.el;
        else {
          el = h('div', {}, [h('span', { className: CHAT_PARTS.dayPill, text: label })]);
          this.applyPart(el, part('day', CHAT_PARTS.day));
        }
      } else if (row.type === 'unread') {
        sig = `${texts.unread}|${JSON.stringify(p.classNames?.unread ?? '')}`;
        const cached = this._rows.get(key);
        if (cached?.sig === sig) el = cached.el;
        else {
          el = h('div', { text: texts.unread });
          this.applyPart(el, part('unread', CHAT_PARTS.unread));
        }
      } else if (row.message.type === 'system') {
        const m = row.message;
        sig = JSON.stringify([m.content, m.time, p.classNames?.system]);
        const cached = this._rows.get(key);
        if (cached?.sig === sig) el = cached.el;
        else {
          el = h('div', { attrs: { 'data-key': String(m.key) }, text: String(m.content ?? '') });
          if (m.time != null) el.append(h('span', { className: 'sr-only', text: ` · ${clockTime(m.time, texts.lang)}` }));
          this.applyPart(el, part('system', CHAT_PARTS.system));
        }
      } else {
        const m = row.message;
        const replied = m.replyTo != null ? byKey.get(String(m.replyTo)) : undefined;
        sig = JSON.stringify([m, row.first, row.last, this._isMine(m), namesOn, p.showAvatar, reply, this._flash === String(m.key), replied?.content, replied?.author, p.classNames, p.styles, texts.lang]);
        const cached = this._rows.get(key);
        el = cached?.sig === sig ? cached.el : this._messageEl(m, row.first, row.last, { namesOn, showAvatar: !!p.showAvatar, reply, byKey, part, texts });
      }
      this._rows.set(key, { el, sig });
      used.add(key);
      rowEls.push(el);
    }
    for (const key of [...this._rows.keys()]) if (!used.has(key)) this._rows.delete(key);

    const typingNames = (Array.isArray(p.typing) ? p.typing : []).map(nameOf).filter(Boolean);
    this.applyPart(this._typingEl, part('typing', CHAT_PARTS.typing));
    this._typingText.data = typingNames.length ? (texts.typing as (n: string[]) => string)(typingNames) : '';
    this.applyPart(this._empty, part('empty', CHAT_PARTS.empty));
    if (!this._empty.firstChild) this._empty.append(svgIcon(MessagesSquare), document.createTextNode(''));
    (this._empty.lastChild as Text).data = texts.empty;

    const listKids = [p.hasMore ? this._more : null, ...rowEls, typingNames.length ? this._typingEl : null, !rowEls.length && !typingNames.length ? this._empty : null].filter((x): x is HTMLElement => !!x);
    for (const child of [...this._list.children]) if (!listKids.includes(child as HTMLElement)) child.remove();
    listKids.forEach((k, i) => {
      if (this._list.children[i] !== k) this._list.insertBefore(k, this._list.children[i] ?? null);
    });

    // composer
    const liveReply = this._liveReply(messages);
    if (this._replyTo != null && !liveReply) this._replyTo = null;
    if (composer) {
      this.applyPart(this._editor, part('editor', CHAT_PARTS.editor));
      if (liveReply) {
        this.applyPart(this._replyBox, part('reply-preview', CHAT_PARTS.replyPreview));
        this._replyWho.textContent = (texts.replyingTo as (n: string) => string)(this._isMine(liveReply) ? texts.you : nameOf(liveReply.author));
        this._replyText.textContent = this._snippet(liveReply, texts.attachment);
        setAttrs(this._replyCancel, { 'aria-label': texts.cancelReply, title: texts.cancelReply });
      }
      this._replyBox.hidden = !liveReply;
      this._picked.replaceChildren(
        ...this._files.map((f) =>
          h('li', { className: CHAT_PARTS.pickedFile }, [
            svgIcon(Paperclip, { className: CHAT_PARTS.pickedIcon }),
            h('span', { className: 'truncate', text: f.name }),
            h(
              'button',
              {
                className: CHAT_PARTS.pickedRemove,
                attrs: { type: 'button', 'aria-label': `${texts.removeFile}: ${f.name}` },
                on: {
                  click: () => {
                    this._files = this._files.filter((x) => x !== f);
                    this.requestUpdate();
                  },
                },
              },
              [svgIcon(X)]
            ),
          ])
        )
      );
      this._picked.hidden = !this._files.length;
      const attach = p.attachment;
      this._attachButton.hidden = !attach;
      this._fileInput.hidden = true;
      const fileOptions = typeof attach === 'object' && attach ? attach : {};
      setAttrs(this._fileInput, { accept: fileOptions.accept, multiple: fileOptions.multiple ?? true });
      setAttrs(this._attachButton, { 'aria-label': texts.attach, title: texts.attach, disabled });
      const placeholder = p.placeholder ?? texts.placeholder;
      setAttrs(this._textarea, { placeholder, 'aria-label': placeholder, disabled });
      const send = buttonLook({ type: 'primary', iconOnly: true, loading: this._busy });
      this._sendButton.className = tw(send.className, 'shrink-0');
      setAttrs(this._sendButton, { 'aria-label': texts.send, title: texts.send, disabled: !this._canSend() });
      this._sendButton.replaceChildren(this._busy ? h('span', { className: BUTTON_PARTS.spinner }, [svgIcon(Loader2)]) : svgIcon(Send));
    }

    // jump button
    if (this._unseen > 0) {
      this.applyPart(this._jump, part('jump', chatJumpClass(composer)));
      this._jumpText.data = (texts.newMessages as (n: number) => string)(this._unseen);
    }

    const root = this._root as HTMLDivElement;
    this.applyPart(root, part('root', CHAT_PARTS.root));
    const rootKids = [hasHeader ? this._header : null, this._list, this._unseen > 0 ? this._jump : null, composer ? this._editor : null].filter((x): x is HTMLDivElement | HTMLButtonElement => !!x);
    if (rootKids.length !== root.children.length || rootKids.some((k, i) => root.children[i] !== k)) root.replaceChildren(...rootKids);

    // scrolling after the rows changed; a count change shows or hides the jump button on the next render
    const unseenBefore = this._unseen;
    this._follow(messages);
    if (this._unseen !== unseenBefore) this.requestUpdate();
  }

  /** Moves focus to the composer. */
  override focus(options?: FocusOptions): void {
    if (this._composer && this._textarea) this._textarea.focus(options);
    else this._list?.focus(options);
  }
}

EuiChat.define('eui-chat');
