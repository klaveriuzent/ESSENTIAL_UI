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
 * description), title (taken off the host so the browser shows no tooltip), locale (JSON texts),
 * actions (JSON [{ key, label, icon? (built-in icon name), danger?, disabled?, disabledReason? }], or as a
 * property a function (item) => entries: the menu of the "more" button beside each enabled row),
 * deletable (adds Delete at the bottom of that menu: the row goes at once with an Undo bar, and `delete`
 * fires when the bar times out), undo-duration (ms, default 8000; waits while the pointer or focus is on
 * the bar), loading (placeholder rows while the list is empty), error (a load error: its text, or empty
 * for the default text; shown with a Reload button).
 * Slots: slot="extra" (buttons beside the title).
 * Parts: root, header, search, list, item, avatar, title, description, time, count, empty, more, undo,
 * loading, error (data-slot="conversations", "conversations-item", ...); the open row has
 * aria-current="true" and a bar at its left edge.
 * Keyboard: arrow up / down, Home and End move between rows; only one row (the open one at first) is a Tab
 * stop, followed by its "more" button.
 * Events:
 *   `change`  detail { activeKey, item }: a conversation was picked
 *   `search`  detail { value }: the search text changed
 *   `action`  detail { key, item }: an entry of a row's "more" menu was picked
 *   `delete`  detail { item }: a deleted row's Undo time passed (or another row was deleted): remove it
 *   `retry`   the Reload button of the error was pressed
 */
import { countText, listTime, matchConversations, pinnedFirst } from '@klaveriuzent/essential-ui-core/Chat/chatUtils.js';
import { fullTime, isoTime } from '@klaveriuzent/essential-ui-core/time.js';
import type { DateInput } from '@klaveriuzent/essential-ui-core/time.js';
import { BellOff, Ellipsis, MessagesSquare, Pin, Search } from '@klaveriuzent/essential-ui-core/icons.js';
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
  /** Why a disabled row cannot be opened: shown in place of the description */
  disabledReason?: string;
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
/** One entry of the "more" menu of a row. */
export interface ConversationAction {
  key: string;
  label: string;
  /** built-in icon name */
  icon?: string;
  danger?: boolean;
  disabled?: boolean;
  /** Why a disabled action cannot be used */
  disabledReason?: string;
}
/** detail of the action event */
export interface ConversationsActionDetail {
  key: string;
  item: ConversationItem;
}
/** detail of the delete event */
export interface ConversationsDeleteDetail {
  item: ConversationItem;
}

/** The row button (and "more" button) of one conversation, kept between renders so focus stays on it. */
interface RowParts {
  li: HTMLLIElement;
  button: HTMLButtonElement;
  dropdown: HTMLElement;
  more: HTMLButtonElement;
}

// key of the built-in Delete entry of the "more" menu
const DELETE_KEY = '\u0000delete';
// focus target after deleting the only row left
const UNDO_TARGET = '\u0000undo';

export class EuiConversations extends EuiElement {
  static override part = 'conversations';
  static override preset = 'Conversations';
  static override defaultTexts = { Conversations: conversationsTexts };
  static override events = {
    change: "import('./conversations.js').ConversationsChangeDetail",
    search: "import('./conversations.js').ConversationsSearchDetail",
    action: "import('./conversations.js').ConversationsActionDetail",
    delete: "import('./conversations.js').ConversationsDeleteDetail",
    retry: 'null',
  } satisfies EventDefs;
  static override props = {
    items: { type: 'json', default: [], tsType: "import('./conversations.js').ConversationItem[]" },
    activeKey: { type: 'string', attribute: 'active-key' },
    defaultActiveKey: { type: 'string', attribute: 'default-active-key' },
    showSearch: { type: 'boolean', attribute: 'show-search', default: false },
    title: { type: 'string', consume: true },
    locale: { type: 'json', tsType: 'Record<string, unknown>' },
    actions: { type: 'json', tsType: "import('./conversations.js').ConversationAction[] | ((item: import('./conversations.js').ConversationItem) => import('./conversations.js').ConversationAction[])" },
    deletable: { type: 'boolean', default: false },
    undoDuration: { type: 'number', attribute: 'undo-duration', default: 8000 },
    loading: { type: 'boolean', default: false },
    error: { type: 'string' },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts). title is an HTMLElement member: not declared.
  declare items: ConversationItem[];
  declare activeKey: string | undefined;
  declare defaultActiveKey: string | undefined;
  declare showSearch: boolean;
  declare locale: Record<string, unknown> | undefined;
  declare actions: ConversationAction[] | ((item: ConversationItem) => ConversationAction[]) | undefined;
  declare deletable: boolean;
  declare undoDuration: number;
  declare loading: boolean;
  declare error: string | undefined;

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
  declare _status: HTMLDivElement;
  declare _error: HTMLDivElement;
  declare _errorText: HTMLSpanElement;
  declare _retry: HTMLButtonElement;
  declare _loading: HTMLDivElement;
  declare _clear: HTMLButtonElement;
  declare _undoRegion: HTMLDivElement;
  declare _undo: HTMLDivElement;
  declare _undoText: HTMLSpanElement;
  declare _undoButton: HTMLButtonElement;
  /** the row that is the Tab stop (follows focus) */
  declare _focusKey: string | undefined;
  /** a deleted row waiting for its Undo time to pass */
  declare _deleting: ConversationItem | null;
  declare _undoTimer: ReturnType<typeof setTimeout> | undefined;
  declare _hold: { hover: boolean; focus: boolean };
  /** the row key (or UNDO_TARGET) to focus after the next render */
  declare _focusNext: string | null;

  constructor() {
    super();
    this._rows = new Map();
    this._query = '';
    this._deleting = null;
    this._hold = { hover: false, focus: false };
    this._focusNext = null;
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

  _menuOf(item: ConversationItem, texts: Record<string, unknown>): unknown[] {
    const own = this.prop('actions') as EuiConversations['actions'];
    const list = (typeof own === 'function' ? own(item) : own) ?? [];
    const entries: unknown[] = (Array.isArray(list) ? list : []).filter(Boolean).map((a) => ({ ...a }));
    if (this.prop('deletable')) {
      if (entries.length) entries.push({ type: 'divider' });
      entries.push({ key: DELETE_KEY, label: texts.delete, icon: 'trash-2', danger: true });
    }
    return entries;
  }

  _commit(): void {
    clearTimeout(this._undoTimer);
    const item = this._deleting;
    this._deleting = null;
    if (item) this.emit('delete', { item } satisfies ConversationsDeleteDetail);
    this.requestUpdate();
  }

  _startTimer(): void {
    clearTimeout(this._undoTimer);
    if (this._deleting && !this._hold.hover && !this._hold.focus) {
      const ms = Number(this.prop('undoDuration'));
      this._undoTimer = setTimeout(() => this._commit(), Math.max(Number.isFinite(ms) ? ms : 8000, 5000));
    }
  }

  _holdUndo(what: 'hover' | 'focus', on: boolean): void {
    this._hold[what] = on;
    if (on) clearTimeout(this._undoTimer);
    else this._startTimer();
  }

  _remove(item: ConversationItem): void {
    if (this._deleting) this._commit();
    // focus moves to the next row, or the one before when the last row goes
    const shown = this._shown();
    const at = shown.findIndex((x) => String(x.key) === String(item.key));
    const next = shown.slice(at + 1).find((x) => !x.disabled) ?? shown.slice(0, Math.max(at, 0)).reverse().find((x) => !x.disabled);
    this._focusNext = next ? String(next.key) : UNDO_TARGET;
    this._focusKey = next ? String(next.key) : undefined;
    this._hold = { hover: false, focus: false };
    this._deleting = item;
    this._startTimer();
    this.requestUpdate();
  }

  _undoDelete(): void {
    clearTimeout(this._undoTimer);
    const item = this._deleting;
    this._deleting = null;
    this._hold = { hover: false, focus: false };
    if (item) this._focusNext = this._focusKey = String(item.key);
    this.requestUpdate();
  }

  _shown(): ConversationItem[] {
    const pending = this._deleting;
    const items = pending ? this._items.filter((i) => String(i.key) !== String(pending.key)) : this._items;
    return pinnedFirst(this.prop('showSearch') ? matchConversations(items, this._query) : items);
  }

  _onKeyDown(e: KeyboardEvent): void {
    // not from the "more" button or its menu
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key) || !(e.target as HTMLElement).hasAttribute?.('data-row')) return;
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
      const find = () => this._items.find((i) => String(i.key) === key);
      const focused = () => {
        if (this._focusKey === key) return;
        this._focusKey = key;
        this.requestUpdate();
      };
      const button = h('button', { attrs: { type: 'button', 'data-row': '', 'data-key': key }, on: { focus: focused } });
      button.addEventListener('click', () => {
        const item = find();
        if (item) this._pick(item);
      });
      const more = h('button', { attrs: { type: 'button' }, on: { focus: focused } }, [svgIcon(Ellipsis)]);
      const dropdown = h('eui-dropdown', {
        className: CONVERSATIONS_PARTS.moreWrap,
        attrs: { trigger: 'click', placement: 'bottomRight' },
        on: {
          select: (e) => {
            e.stopPropagation(); // the list's own action / delete follows
            const k = (e as CustomEvent<{ key: string | number }>).detail?.key;
            const item = find();
            if (!item || k == null) return;
            if (k === DELETE_KEY) this._remove(item);
            else this.emit('action', { key: String(k), item } satisfies ConversationsActionDetail);
          },
          'open-change': (e) => e.stopPropagation(),
        },
      }, [more]);
      r = { li: h('li', { className: CONVERSATIONS_PARTS.row }, [button]), button, dropdown, more };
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
      this._clear = h('button', {
        className: CONVERSATIONS_PARTS.link,
        attrs: { type: 'button' },
        on: {
          click: () => {
            this._query = this._input.value = '';
            this.emit('search', { value: '' } satisfies ConversationsSearchDetail);
            this._input.focus();
            this.requestUpdate();
          },
        },
      });
      this._empty = h('div', {}, [svgIcon(MessagesSquare), this._emptyText, this._clear]);
      // the number of matches is read out while searching
      this._status = h('div', { className: 'sr-only', attrs: { role: 'status' } });
      this._errorText = h('span');
      this._retry = h('button', { className: CONVERSATIONS_PARTS.link, attrs: { type: 'button' }, on: { click: () => this.emit('retry') } });
      this._error = h('div', { attrs: { role: 'alert' } }, [this._errorText, this._retry]);
      this._loading = h('div', { attrs: { role: 'status' } });
      this._undoText = h('span', { className: CONVERSATIONS_PARTS.undoText });
      this._undoButton = h('button', { className: CONVERSATIONS_PARTS.undoButton, attrs: { type: 'button' }, on: { click: () => this._undoDelete() } });
      this._undo = h('div', {
        on: {
          mouseenter: () => this._holdUndo('hover', true),
          mouseleave: () => this._holdUndo('hover', false),
          focusin: () => this._holdUndo('focus', true),
          focusout: (e) => !this._undo.contains((e as FocusEvent).relatedTarget as Node | null) && this._holdUndo('focus', false),
        },
      }, [this._undoText, this._undoButton]);
      this._undoRegion = h('div', { attrs: { role: 'status' } });
      this.own(this._root);
    }
    const part = this.parts(p);
    const texts = this.texts('Conversations', p.locale);
    const items = this._items;
    const pending = this._deleting;
    const visible = pending ? items.filter((i) => String(i.key) !== String(pending.key)) : items;
    const shown = this._shown();
    const active = this._activeKey;
    const now = Date.now();
    const searching = p.showSearch && this._query.trim() !== '';
    // one Tab stop: the focused row, else the open one, else the first enabled one
    const enabled = shown.filter((i) => !i.disabled).map((i) => String(i.key));
    const stopKey = this._focusKey !== undefined && enabled.includes(this._focusKey) ? this._focusKey : active !== undefined && enabled.includes(active) ? active : enabled[0];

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
      const { li, button, dropdown, more } = this._row(key);
      const on = active !== undefined && key === active;
      const count = countText(it.unread);
      const menu = it.disabled ? [] : this._menuOf(it, texts);
      const tabindex = key === stopKey ? '0' : '-1';
      this.applyPart(button, part('item', conversationItemClass(on, menu.length > 0)));
      setAttrs(button, { 'aria-current': on ? 'true' : null, disabled: !!it.disabled, 'data-row': '', tabindex });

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
      if (it.online) face.append(h('span', { className: CONVERSATIONS_PARTS.online, attrs: { title: texts.online } }, [h('span', { className: 'sr-only', text: String(texts.online) })]));

      const titleEl = h('span', { text: title });
      this.applyPart(titleEl, part('title', conversationTitleClass(!!count, on)));
      const line1 = h('span', { className: CONVERSATIONS_PARTS.line }, [titleEl]);
      if (it.time != null) {
        const time = h('time', { attrs: { datetime: isoTime(it.time) ?? null, title: fullTime(it.time, texts.lang) } }, [
          h('span', { attrs: { 'aria-hidden': 'true' }, text: listTime(it.time, now, texts.lang, texts) }),
          h('span', { className: 'sr-only', text: fullTime(it.time, texts.lang) }),
        ]);
        this.applyPart(time, part('time', conversationTimeClass(!!count && !it.muted)));
        line1.append(time);
      }
      const desc = h('span', { text: String((it.disabled && it.disabledReason) || it.description || '') });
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
      if (menu.length) {
        (dropdown as HTMLElement & { menu?: unknown }).menu = menu;
        this.applyPart(more, part('more', CONVERSATIONS_PARTS.more));
        setAttrs(more, { tabindex, 'aria-label': (texts.more as (t: string) => string)(title || key) });
        if (dropdown.parentNode !== li) li.append(dropdown);
        if (!customElements.get('eui-dropdown')) void import('./dropdown.ts');
      } else dropdown.remove();
      return li;
    });
    for (const key of [...this._rows.keys()]) if (!seen.has(key)) this._rows.delete(key);
    this.applyPart(this._list, part('list', CONVERSATIONS_PARTS.list));
    for (const child of [...this._list.children]) if (!lis.includes(child as HTMLLIElement)) child.remove();
    lis.forEach((li, i) => {
      if (this._list.children[i] !== li) this._list.insertBefore(li, this._list.children[i] ?? null);
    });

    setAttrs(this._root as HTMLElement, { role: 'navigation', 'aria-label': p.title || String(texts.label) });
    setAttrs(this._list, { 'aria-label': p.title || String(texts.label), 'aria-busy': p.loading ? 'true' : null });

    this.applyPart(this._empty, part('empty', CONVERSATIONS_PARTS.empty));
    const query = this._query.trim();
    this._emptyText.data = searching ? (texts.noMatchFor as (q: string) => string)(query) : String(visible.length ? texts.noMatch : texts.empty);
    this._clear.textContent = String(texts.clearSearch);
    this._clear.hidden = !searching;
    const status = searching ? (texts.results as (n: number) => string)(shown.length) : '';
    if (this._status.textContent !== status) this._status.textContent = status;

    // a load error (the attribute present; empty: the default text) and placeholder rows
    const hasError = p.error != null && !p.loading;
    if (hasError) {
      this.applyPart(this._error, part('error', CONVERSATIONS_PARTS.error));
      this._errorText.textContent = p.error || String(texts.loadError);
      this._retry.textContent = String(texts.retry);
    }
    const showLoading = p.loading && !items.length;
    if (showLoading) {
      this.applyPart(this._loading, part('loading', CONVERSATIONS_PARTS.skeleton));
      if (!this._loading.childNodes.length) {
        const rows = [0, 1, 2, 3].map((i) =>
          h('div', { className: CONVERSATIONS_PARTS.skeletonRow, attrs: { 'aria-hidden': 'true' } }, [
            h('span', { className: CONVERSATIONS_PARTS.skeletonFace }),
            h('span', { className: 'flex flex-1 flex-col gap-2' }, [
              h('span', { className: CONVERSATIONS_PARTS.skeletonLine, style: { width: `${70 - i * 8}%` } }),
              h('span', { className: CONVERSATIONS_PARTS.skeletonLine, style: { width: `${50 + i * 6}%` } }),
            ]),
          ])
        );
        this._loading.replaceChildren(h('span', { className: 'sr-only' }), ...rows);
      }
      (this._loading.firstChild as HTMLElement).textContent = String(texts.loading);
    }

    // the "deleted - Undo" bar
    if (pending) {
      this.applyPart(this._undo, part('undo', CONVERSATIONS_PARTS.undo));
      this._undoText.textContent = (texts.deleted as (t: string) => string)(String(pending.title ?? pending.key));
      this._undoButton.textContent = String(texts.undo);
      if (this._undo.parentNode !== this._undoRegion) this._undoRegion.append(this._undo);
    } else this._undo.remove();

    const root = this._root;
    this.applyPart(root, part('root', CONVERSATIONS_PARTS.root));
    const main = showLoading ? this._loading : shown.length ? this._list : hasError && !items.length ? null : this._empty;
    const kids = [
      hasHeader ? this._header : null,
      p.showSearch ? this._search : null,
      p.showSearch ? this._status : null,
      hasError ? this._error : null,
      main,
      this._undoRegion,
    ].filter((x): x is HTMLDivElement | HTMLUListElement => !!x);
    // only the parts that change are added or removed, so focus in the others (the search box, a row) stays
    for (const child of [...root.children]) if (!kids.includes(child as HTMLDivElement)) child.remove();
    kids.forEach((k, i) => {
      if (root.children[i] !== k) root.insertBefore(k, root.children[i] ?? null);
    });

    // after a delete or an undo, focus goes to the row picked then (or to the Undo button)
    const next = this._focusNext;
    if (next != null) {
      this._focusNext = null;
      const target = next === UNDO_TARGET ? this._undoButton : this._rows.get(next)?.button;
      if (target?.isConnected) target.focus();
    }
  }

  /** Moves focus to the open conversation (or the first one). */
  override focus(options?: FocusOptions): void {
    const active = this._activeKey;
    const target = (active !== undefined && this._rows.get(active)?.button) || this._list?.querySelector<HTMLButtonElement>('button[data-row]:not(:disabled)');
    target?.focus(options);
  }
}

EuiConversations.define('eui-conversations');
