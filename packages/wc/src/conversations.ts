/*
 * <eui-conversations>: the Conversations component as a custom element (the list of chats beside an
 * <eui-chat>).
 *   <eui-conversations title="Chats" show-search active-key="rina"
 *     items='[{"key":"rina","title":"Rina Wati","description":"Quotation attached","unread":2,"online":true}]'>
 *     <eui-button slot="extra" type="text" icon="square-pen" aria-label="New chat"></eui-button>
 *   </eui-conversations>
 * Props: items (JSON: [{ key, title, description?, time?, avatar? (image address), unread?, muted?,
 * pinned?, online?, disabled? }]; pinned ones go first), active-key (controlled: the list shows this key
 * and only reports picks), default-active-key, show-search (a search box that filters by title and
 * description), title (taken off the host so the browser shows no tooltip), locale (JSON texts).
 * Slots: slot="extra" (buttons beside the title).
 * Parts: root, header, search, list, item, avatar, title, description, time, count, empty
 * (data-slot="conversations", "conversations-item", ...); the open row has aria-current="true".
 * Keyboard: arrow up / down, Home and End move between rows.
 * Events:
 *   `change`  detail { activeKey, item }: a conversation was picked
 *   `search`  detail { value }: the search text changed
 */
import { countText, listTime, matchConversations, pinnedFirst } from '@klaveriuzent/essential-ui-core/Chat/chatUtils.js';
import { fullTime } from '@klaveriuzent/essential-ui-core/time.js';
import type { DateInput } from '@klaveriuzent/essential-ui-core/time.js';
import { BellOff, MessagesSquare, Pin, Search } from '@klaveriuzent/essential-ui-core/icons.js';
import {
  CONVERSATIONS_PARTS,
  conversationCountClass,
  conversationItemClass,
  conversationTimeClass,
  conversationTitleClass,
} from '@klaveriuzent/essential-ui-core/recipes/chat.js';
import { AVATAR_ROUND, gradientBackground, initialsOf } from '@klaveriuzent/essential-ui-core/recipes/avatar.js';
import { tw } from '@klaveriuzent/essential-ui-core/tw.js';
import { EuiElement } from './base.ts';
import type { ElementProps, EventDefs, PropDefs } from './base.ts';
import { h, setAttrs, svgIcon } from './dom.ts';
import conversationsTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Conversations.js';

/** One conversation of <eui-conversations>. */
export interface ConversationItem {
  key: string | number;
  title: string;
  description?: string;
  time?: DateInput;
  avatar?: string;
  unread?: number;
  muted?: boolean;
  pinned?: boolean;
  online?: boolean;
  disabled?: boolean;
}

/** detail of the change event */
export interface ConversationsChangeDetail {
  activeKey: string;
  item: ConversationItem;
}
/** detail of the search event */
export interface ConversationsSearchDetail {
  value: string;
}

/** The row button of one conversation, kept between renders so focus stays on it. */
interface RowParts {
  li: HTMLLIElement;
  button: HTMLButtonElement;
}

export class EuiConversations extends EuiElement {
  static override part = 'conversations';
  static override preset = 'Conversations';
  static override defaultTexts = { Conversations: conversationsTexts };
  static override events = {
    change: "import('./conversations.js').ConversationsChangeDetail",
    search: "import('./conversations.js').ConversationsSearchDetail",
  } satisfies EventDefs;
  static override props = {
    items: { type: 'json', default: [], tsType: "import('./conversations.js').ConversationItem[]" },
    activeKey: { type: 'string', attribute: 'active-key' },
    defaultActiveKey: { type: 'string', attribute: 'default-active-key' },
    showSearch: { type: 'boolean', attribute: 'show-search', default: false },
    title: { type: 'string', consume: true },
    locale: { type: 'json', tsType: 'Record<string, unknown>' },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts). title is an HTMLElement member: not declared.
  declare items: ConversationItem[];
  declare activeKey: string | undefined;
  declare defaultActiveKey: string | undefined;
  declare showSearch: boolean;
  declare locale: Record<string, unknown> | undefined;

  // Internal state
  declare _root: HTMLDivElement | undefined;
  declare _header: HTMLDivElement;
  declare _headerTitle: HTMLDivElement;
  declare _extra: HTMLSpanElement;
  declare _search: HTMLDivElement;
  declare _input: HTMLInputElement;
  declare _list: HTMLUListElement;
  declare _empty: HTMLDivElement;
  declare _emptyText: Text;
  declare _rows: Map<string, RowParts>;
  declare _current: string | undefined;
  declare _query: string;
  declare _clock: ReturnType<typeof setInterval> | undefined;

  constructor() {
    super();
    this._rows = new Map();
    this._query = '';
  }

  override connected(): void {
    // "today" times turn into "Yesterday" after midnight
    this._clock ??= setInterval(() => this.requestUpdate(), 60000);
  }

  override disconnected(): void {
    clearInterval(this._clock);
    this._clock = undefined;
  }

  get _items(): ConversationItem[] {
    const items = this.prop('items');
    return Array.isArray(items) ? items.filter((i) => i && i.key != null) : [];
  }

  get _activeKey(): string | undefined {
    const own = this.prop('activeKey');
    const key = own !== undefined ? own : (this._current ?? this.prop('defaultActiveKey'));
    return key == null ? undefined : String(key);
  }

  _pick(item: ConversationItem): void {
    if (item.disabled) return;
    if (this.prop('activeKey') === undefined) this._current = String(item.key);
    this.emit('change', { activeKey: String(item.key), item } satisfies ConversationsChangeDetail);
    this.requestUpdate();
  }

  _onKeyDown(e: KeyboardEvent): void {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    const rows = [...this._list.querySelectorAll<HTMLButtonElement>('button[data-row]:not(:disabled)')];
    if (!rows.length) return;
    e.preventDefault();
    const at = rows.indexOf(document.activeElement as HTMLButtonElement);
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? rows.length - 1 : (at + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
    rows[next]?.focus();
  }

  _row(key: string): RowParts {
    let r = this._rows.get(key);
    if (!r) {
      const button = h('button', { attrs: { type: 'button', 'data-row': '' } });
      button.addEventListener('click', () => {
        const item = this._items.find((i) => String(i.key) === key);
        if (item) this._pick(item);
      });
      r = { li: h('li', {}, [button]), button };
      this._rows.set(key, r);
    }
    return r;
  }

  override render(p: ElementProps<typeof EuiConversations>): void {
    if (!this._root) {
      this._root = h('div');
      this._headerTitle = h('div');
      this._extra = h('span', { className: 'contents' });
      this._header = h('div', {}, [this._headerTitle, this._extra]);
      this._input = h('input', {
        attrs: { type: 'search' },
        on: {
          input: () => {
            this._query = this._input.value;
            this.emit('search', { value: this._query } satisfies ConversationsSearchDetail);
            this.requestUpdate();
          },
        },
      });
      this._search = h('div', {}, [svgIcon(Search, { className: CONVERSATIONS_PARTS.searchIcon }), this._input]);
      this._list = h('ul', { on: { keydown: (e) => this._onKeyDown(e) } });
      this._emptyText = document.createTextNode('');
      this._empty = h('div', {}, [svgIcon(MessagesSquare), this._emptyText]);
      this.own(this._root);
    }
    const part = this.parts(p);
    const texts = this.texts('Conversations', p.locale);
    const items = this._items;
    const shown = pinnedFirst(p.showSearch ? matchConversations(items, this._query) : items);
    const active = this._activeKey;
    const now = Date.now();

    // header and search
    this.slotTarget('extra', this._extra);
    const hasHeader = !!p.title || this.hasSlotted('extra');
    if (hasHeader) {
      this.applyPart(this._header, part('header', CONVERSATIONS_PARTS.header));
      this._headerTitle.className = CONVERSATIONS_PARTS.headerTitle;
      this._headerTitle.textContent = p.title ?? '';
    }
    if (p.showSearch) {
      this.applyPart(this._search, part('search', CONVERSATIONS_PARTS.search));
      this._input.className = CONVERSATIONS_PARTS.searchInput;
      setAttrs(this._input, { placeholder: texts.search, 'aria-label': texts.search });
    }

    // rows: the buttons stay, their content is drawn again
    const seen = new Set<string>();
    const lis = shown.map((it) => {
      const key = String(it.key);
      seen.add(key);
      const { li, button } = this._row(key);
      const on = active !== undefined && key === active;
      const count = countText(it.unread);
      this.applyPart(button, part('item', conversationItemClass(on)));
      setAttrs(button, { 'aria-current': on ? 'true' : null, disabled: !!it.disabled, 'data-row': '' });

      const title = String(it.title ?? '');
      const face = h('span', { className: CONVERSATIONS_PARTS.face });
      const avatar = h('span', {
        className: tw(AVATAR_ROUND, part.cls('avatar', CONVERSATIONS_PARTS.avatar)),
        attrs: { 'data-slot': 'conversations-avatar' },
        style: { width: 40, height: 40, fontSize: 40 / 2.4, backgroundImage: it.avatar ? undefined : gradientBackground(title || key), ...(part.sty('avatar') as Record<string, string | number> | undefined) },
      });
      if (it.avatar) avatar.append(h('img', { className: 'size-full object-cover', attrs: { src: it.avatar, alt: '' } }));
      else avatar.textContent = initialsOf(title || key);
      face.append(avatar);
      if (it.online) face.append(h('span', { className: CONVERSATIONS_PARTS.online, attrs: { title: texts.online } }));

      const titleEl = h('span', { text: title });
      this.applyPart(titleEl, part('title', conversationTitleClass(!!count)));
      const line1 = h('span', { className: CONVERSATIONS_PARTS.line }, [titleEl]);
      if (it.time != null) {
        const time = h('time', { attrs: { title: fullTime(it.time, texts.lang) }, text: listTime(it.time, now, texts.lang, texts) });
        this.applyPart(time, part('time', conversationTimeClass(!!count && !it.muted)));
        line1.append(time);
      }
      const desc = h('span', { text: String(it.description ?? '') });
      this.applyPart(desc, part('description', CONVERSATIONS_PARTS.description));
      const marks = h('span', { className: CONVERSATIONS_PARTS.marks });
      if (it.muted) marks.append(svgIcon(BellOff, { label: texts.muted }));
      if (it.pinned) marks.append(svgIcon(Pin, { label: texts.pinned }));
      if (count) {
        const badge = h('span', {}, [h('span', { attrs: { 'aria-hidden': 'true' }, text: count }), h('span', { className: 'sr-only', text: (texts.unread as (n: number) => string)(it.unread ?? 0) })]);
        this.applyPart(badge, part('count', conversationCountClass(!!it.muted)));
        marks.append(badge);
      }
      const body = h('span', { className: CONVERSATIONS_PARTS.body }, [line1, h('span', { className: CONVERSATIONS_PARTS.line2 }, [desc, marks])]);
      button.replaceChildren(face, body);
      return li;
    });
    for (const key of [...this._rows.keys()]) if (!seen.has(key)) this._rows.delete(key);
    this.applyPart(this._list, part('list', CONVERSATIONS_PARTS.list));
    for (const child of [...this._list.children]) if (!lis.includes(child as HTMLLIElement)) child.remove();
    lis.forEach((li, i) => {
      if (this._list.children[i] !== li) this._list.insertBefore(li, this._list.children[i] ?? null);
    });

    this.applyPart(this._empty, part('empty', CONVERSATIONS_PARTS.empty));
    this._emptyText.data = items.length ? texts.noMatch : texts.empty;

    const root = this._root;
    this.applyPart(root, part('root', CONVERSATIONS_PARTS.root));
    const kids = [hasHeader ? this._header : null, p.showSearch ? this._search : null, shown.length ? this._list : this._empty].filter((x): x is HTMLDivElement | HTMLUListElement => !!x);
    if (kids.length !== root.children.length || kids.some((k, i) => root.children[i] !== k)) root.replaceChildren(...kids);
  }

  /** Moves focus to the open conversation (or the first one). */
  override focus(options?: FocusOptions): void {
    const active = this._activeKey;
    const target = (active !== undefined && this._rows.get(active)?.button) || this._list?.querySelector<HTMLButtonElement>('button[data-row]:not(:disabled)');
    target?.focus(options);
  }
}

EuiConversations.define('eui-conversations');
