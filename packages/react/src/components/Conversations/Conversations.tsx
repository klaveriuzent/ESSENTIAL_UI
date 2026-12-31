import { useEffect, useId, useRef, useState } from 'react';
import { BellOff, Ellipsis, MessagesSquare, Pin, Search, Trash2 } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { CONVERSATIONS_PARTS, conversationCountClass, conversationItemClass, conversationTimeClass, conversationTitleClass } from '@klaveriuzent/essential-ui-core/recipes/chat.js';
import { fullTime, isoTime } from '@klaveriuzent/essential-ui-core/time.js';
import { countText, listTime, matchConversations, pinnedFirst } from '@klaveriuzent/essential-ui-core/Chat/chatUtils.js';
import { useNow } from '../../lib/useNow.ts';
import Avatar, { initialsOf } from '../Avatar/Avatar.tsx';
import Dropdown from '../Dropdown/Dropdown.tsx';
import type { DropdownMenuEntry } from '../Dropdown/Dropdown.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { DateInput } from '@klaveriuzent/essential-ui-core/time.js';

/** Parts of a Conversations list (classNames / styles keys; data-slot="conversations-<part>"). */
export type ConversationsPart =
  | 'root' | 'header' | 'search' | 'list' | 'item' | 'avatar' | 'title' | 'description' | 'time' | 'count' | 'empty' | 'more' | 'undo' | 'loading' | 'error';

/** Key of a conversation. */
export type ConversationKey = string | number;

/** One conversation of the list. */
export interface ConversationItem {
  /** Unique key */
  key: ConversationKey;
  /** Name of the person, group or document */
  title: ReactNode;
  /** Line under the title, usually the last message */
  description?: ReactNode;
  /** Time of the last message; today shows the clock time, older days a day name or date */
  time?: DateInput;
  /** Avatar: an image address (any text), or your own element. @default initials of a text title */
  avatar?: ReactNode;
  /** Unread messages; shown as a counter and a bold title */
  unread?: number;
  /** Muted: a grey counter and a muted icon */
  muted?: boolean;
  /** Pinned: listed first, with a pin icon */
  pinned?: boolean;
  /** Online: a green dot on the avatar */
  online?: boolean;
  /** Cannot be picked; a disabled row has no "more" button */
  disabled?: boolean;
  /** Why a disabled row cannot be opened: shown in place of the description */
  disabledReason?: ReactNode;
}

/** One entry of the "more" menu of a row. */
export interface ConversationAction {
  /** Key passed to onAction */
  key: string;
  /** Text */
  label: ReactNode;
  /** Icon */
  icon?: ReactNode;
  /** Red text */
  danger?: boolean;
  /** Not clickable */
  disabled?: boolean;
  /** Why it cannot be picked */
  disabledReason?: ReactNode;
}

export interface ConversationsProps<T extends ConversationItem = ConversationItem>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'className' | 'style' | 'children' | 'onChange'>,
    PartProps<ConversationsPart> {
  /** The conversations; pinned ones go first. @default [] */
  items?: T[];
  /** The open conversation (controlled) */
  activeKey?: ConversationKey;
  /** The conversation open at first */
  defaultActiveKey?: ConversationKey;
  /** A conversation was picked */
  onActiveChange?: (key: ConversationKey, item: T) => void;
  /** Search box that filters by title and description (text only). @default false */
  showSearch?: boolean;
  /** The search text changed (e.g. to search on a server as well) */
  onSearch?: (value: string) => void;
  /** Title above the list */
  title?: ReactNode;
  /** Buttons beside the title, e.g. a "new chat" button */
  extra?: ReactNode;
  /** Texts and lang for times */
  locale?: ComponentLocaleProp<'Conversations'>;
  /** Own content of a row; the row stays a button that opens the conversation (put no buttons inside) */
  itemRender?: (item: T, info: { active: boolean }) => ReactNode;
  /** Entries of the "more" button at the right of each row (e.g. pin, rename); a function gets the row */
  actions?: ConversationAction[] | ((item: T) => (ConversationAction | null | false | undefined)[] | null | undefined);
  /** An entry of the "more" menu was picked */
  onAction?: (key: string, item: T) => void;
  /**
   * Adds "Delete" at the bottom of the "more" menu. The row disappears at once with an "Undo" bar; this is
   * called when the bar times out (or another row is deleted, or the list unmounts). Remove the item then.
   */
  onDelete?: (item: T) => void;
  /** How long the "Undo" bar stays, in ms; it waits while the pointer or focus is on it. @default 8000 */
  undoDuration?: number;
  /** The conversations are loading: placeholder rows while the list is empty. @default false */
  loading?: boolean;
  /** Loading failed: true for the default text, or your own message; shown with a Reload button when onRetry is set */
  error?: ReactNode;
  /** Load again after an error */
  onRetry?: () => void;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { BellOff, Ellipsis, MessagesSquare, Pin, Search, Trash2 };

// key of the built-in Delete entry of the "more" menu
const DELETE_KEY = '\u0000delete';

const DEFAULT_LOCALE = {
  search: 'Search conversations',
  empty: 'No conversations yet',
  noMatch: 'No conversations found',
  noMatchFor: (query: string) => `No conversations found for "${query}"`,
  clearSearch: 'Clear search',
  results: (n: number) => (n === 1 ? '1 conversation' : `${n} conversations`),
  unread: (n: number) => (n === 1 ? '1 unread message' : `${n} unread messages`),
  pinned: 'Pinned',
  muted: 'Muted',
  online: 'Online',
  today: 'Today',
  yesterday: 'Yesterday',
  more: (title: string) => `More for ${title}`,
  delete: 'Delete',
  deleted: (title: string) => `"${title}" deleted`,
  undo: 'Undo',
  loading: 'Loading conversations',
  label: 'Conversations',
  loadError: 'Conversations could not be loaded',
  retry: 'Reload',
  lang: 'en',
};

const same = (a: ConversationKey | undefined | null, b: ConversationKey | undefined | null) => a != null && b != null && String(a) === String(b);
// plain text of a row's title, for labels such as "More for {title}"
const textOf = (it: ConversationItem) => (typeof it.title === 'string' || typeof it.title === 'number' ? String(it.title) : String(it.key));

/**
 * A list of conversations beside a Chat: avatar, name, last message, time, unread counter, pinned and
 * muted marks, online dot, and an optional search box. Arrow keys move between rows; only one row is a Tab
 * stop. Each row can have a "more" button (actions, onDelete with Undo) beside the row button.
 *
 * @param {{key, title, description?, time?, avatar?, unread?, muted?, pinned?, online?, disabled?}[]} items
 * @param activeKey / defaultActiveKey / {(key, item) => void} onActiveChange
 * @param {boolean} showSearch                  filter by title and description
 * @param {(value) => void} onSearch            the search text changed
 * @param title / extra                         header above the list
 * @param {(item, { active }) => ReactNode} itemRender   own row content
 * @param actions / {(key, item) => void} onAction       entries of the "more" menu of each row
 * @param {(item) => void} onDelete             adds Delete; called once the Undo bar times out
 * @param {number} undoDuration                 ms the Undo bar stays (default 8000)
 * @param {boolean} loading / error / onRetry   placeholder rows; a load error with Reload
 * @param {object} classNames / styles          class / style per part: root, header, search, list, item, avatar,
 *   title, description, time, count, empty, more, undo, loading, error (data-slot="conversations-<part>")
 * Defaults for every Conversations can come from <ConfigProvider components={{ Conversations: {...} }}>.
 */
export default function Conversations<T extends ConversationItem = ConversationItem>(props: ConversationsProps<T>) {
  const {
    items = [],
    activeKey: activeProp,
    defaultActiveKey,
    onActiveChange,
    showSearch = false,
    onSearch,
    title,
    extra,
    locale: localeProp,
    itemRender,
    actions,
    onAction,
    onDelete,
    undoDuration = 8000,
    loading = false,
    error,
    onRetry,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Conversations', props);
  const slot = slots('conversations', { className, style, classNames, styles });
  const icons = useIcons(ICONS);
  const locale = useComponentLocale('Conversations', DEFAULT_LOCALE, localeProp);
  const now = useNow(60000);
  const [innerActive, setInnerActive] = useState(defaultActiveKey);
  const active = activeProp !== undefined ? activeProp : innerActive;
  const [query, setQuery] = useState('');
  const titleId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // the row that is the Tab stop follows focus (roving tabindex)
  const [focusKey, setFocusKey] = useState<ConversationKey>();
  // a deleted row waiting for its Undo time to pass
  const [pending, setPending] = useState<T | null>(null);
  const pendingRef = useRef<T | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hold = useRef({ hover: false, focus: false });
  const focusNext = useRef<string | null>(null);
  const onDeleteRef = useRef(onDelete);
  onDeleteRef.current = onDelete;

  // leaving the page with a row still waiting deletes it (no state update after unmount)
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      const it = pendingRef.current;
      pendingRef.current = null;
      if (it) onDeleteRef.current?.(it);
    },
    []
  );

  // after a delete or an undo, focus goes to the row picked then (or to the Undo button)
  useEffect(() => {
    const key = focusNext.current;
    if (key == null) return;
    focusNext.current = null;
    const root = rootRef.current;
    if (!root) return;
    const target =
      key === DELETE_KEY
        ? root.querySelector<HTMLButtonElement>('[data-slot="conversations-undo"] button')
        : [...root.querySelectorAll<HTMLButtonElement>('button[data-row]')].find((b) => b.dataset.key === key);
    target?.focus();
  });

  const visible = pending ? items.filter((i) => !same(i.key, pending.key)) : items;
  const shown = pinnedFirst(showSearch ? matchConversations(visible, query) : visible);
  const enabled = shown.filter((i) => !i.disabled);
  const isStop = (k: ConversationKey | undefined) => k != null && enabled.some((i) => same(i.key, k));
  const stopKey = isStop(focusKey) ? focusKey : isStop(active) ? active : enabled[0]?.key;
  const searching = showSearch && query.trim() !== '';

  const commit = () => {
    clearTimeout(timer.current);
    const it = pendingRef.current;
    pendingRef.current = null;
    setPending(null);
    if (it) onDeleteRef.current?.(it);
  };
  const startTimer = () => {
    clearTimeout(timer.current);
    if (pendingRef.current && !hold.current.hover && !hold.current.focus) timer.current = setTimeout(commit, Math.max(undoDuration, 5000));
  };
  const holdUndo = (what: 'hover' | 'focus', on: boolean) => {
    hold.current[what] = on;
    if (on) clearTimeout(timer.current);
    else startTimer();
  };

  const remove = (it: T) => {
    if (pendingRef.current) commit();
    // focus moves to the next row, or the one before when the last row goes
    const at = shown.findIndex((x) => same(x.key, it.key));
    const next = shown.slice(at + 1).find((x) => !x.disabled) ?? shown.slice(0, Math.max(at, 0)).reverse().find((x) => !x.disabled);
    focusNext.current = next ? String(next.key) : DELETE_KEY;
    setFocusKey(next?.key);
    hold.current = { hover: false, focus: false };
    pendingRef.current = it;
    setPending(it);
    startTimer();
  };

  const undo = () => {
    clearTimeout(timer.current);
    const it = pendingRef.current;
    pendingRef.current = null;
    hold.current = { hover: false, focus: false };
    setPending(null);
    if (it) {
      focusNext.current = String(it.key);
      setFocusKey(it.key);
    }
  };

  const menuOf = (it: T): DropdownMenuEntry[] => {
    const own = (typeof actions === 'function' ? actions(it) : actions) ?? [];
    const entries: DropdownMenuEntry[] = own
      .filter((a): a is ConversationAction => !!a)
      .map((a) => ({ key: a.key, label: a.label, icon: a.icon, danger: a.danger, disabled: a.disabled, disabledReason: a.disabledReason }));
    if (onDelete) {
      if (entries.length) entries.push({ type: 'divider' });
      entries.push({ key: DELETE_KEY, label: locale.delete, icon: <icons.Trash2 />, danger: true });
    }
    return entries;
  };

  const clearSearch = () => {
    setQuery('');
    onSearch?.('');
    inputRef.current?.focus();
  };

  const pick = (it: T) => {
    if (it.disabled) return;
    if (activeProp === undefined) setInnerActive(it.key);
    onActiveChange?.(it.key, it);
  };

  // arrow keys, Home and End move between the rows (not from the "more" button or its menu)
  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
    if (!keys.includes(e.key) || !(e.target as HTMLElement).hasAttribute?.('data-row')) return;
    const rows = [...(listRef.current?.querySelectorAll<HTMLButtonElement>('button[data-row]:not(:disabled)') ?? [])];
    if (!rows.length) return;
    e.preventDefault();
    const at = rows.indexOf(document.activeElement as HTMLButtonElement);
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? rows.length - 1 : (at + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
    rows[next]?.focus();
  };

  const avatarClass = slot.cls('avatar', CONVERSATIONS_PARTS.avatar);
  const avatarStyle = slot.sty('avatar');
  const descProps = slot('description', CONVERSATIONS_PARTS.description);

  const face = (it: T) => {
    const text = typeof it.title === 'string' ? it.title : String(it.key);
    // a text avatar is an image address; anything else is your own element
    const img = typeof it.avatar === 'string' && it.avatar ? it.avatar : undefined;
    const own = it.avatar != null && typeof it.avatar !== 'string' ? it.avatar : null;
    return (
      <span className={CONVERSATIONS_PARTS.face}>
        {own ?? (
          <Avatar src={img} variant="gradient" seed={text} size={40} className={avatarClass} style={avatarStyle} data-slot="conversations-avatar">
            {initialsOf(text)}
          </Avatar>
        )}
        {it.online && (
          <span title={locale.online} className={CONVERSATIONS_PARTS.online}>
            <span className="sr-only">{locale.online}</span>
          </span>
        )}
      </span>
    );
  };

  const row = (it: T) => {
    const on = same(it.key, active);
    const count = countText(it.unread);
    const menu = it.disabled ? [] : menuOf(it);
    const stop = same(it.key, stopKey);
    const content = itemRender ? (
      itemRender(it, { active: on })
    ) : (
      <>
        {face(it)}
        <span className={CONVERSATIONS_PARTS.body}>
          <span className={CONVERSATIONS_PARTS.line}>
            <span {...slot('title', conversationTitleClass(!!count, on))}>{it.title}</span>
            {it.time != null && (
              <time
                dateTime={isoTime(it.time)}
                title={fullTime(it.time, locale.lang)}
                {...slot('time', conversationTimeClass(!!count && !it.muted))}
              >
                {/* "Mon" or "3/12/26" alone is unclear when heard: screen readers get the full time */}
                <span aria-hidden="true">{listTime(it.time, now, locale.lang, locale)}</span>
                <span className="sr-only">{fullTime(it.time, locale.lang)}</span>
              </time>
            )}
          </span>
          <span className={CONVERSATIONS_PARTS.line2}>
            <span {...descProps}>{(it.disabled && it.disabledReason) || it.description}</span>
            <span className={CONVERSATIONS_PARTS.marks}>
              {it.muted && <icons.BellOff aria-label={locale.muted} />}
              {it.pinned && <icons.Pin aria-label={locale.pinned} />}
              {count && (
                <span {...slot('count', conversationCountClass(!!it.muted))}>
                  <span aria-hidden="true">{count}</span>
                  <span className="sr-only">{locale.unread(it.unread ?? 0)}</span>
                </span>
              )}
            </span>
          </span>
        </span>
      </>
    );
    return (
      <li key={it.key} className={CONVERSATIONS_PARTS.row}>
        <button
          type="button"
          data-row=""
          data-key={String(it.key)}
          tabIndex={stop ? 0 : -1}
          aria-current={on ? 'true' : undefined}
          disabled={it.disabled}
          onClick={() => pick(it)}
          onFocus={() => setFocusKey(it.key)}
          {...slot('item', conversationItemClass(on, menu.length > 0))}
        >
          {content}
        </button>
        {menu.length > 0 && (
          <Dropdown
            trigger="click"
            placement="bottomRight"
            className={CONVERSATIONS_PARTS.moreWrap}
            menu={{ items: menu, onClick: ({ key }) => (key === DELETE_KEY ? remove(it) : onAction?.(String(key), it)) }}
          >
            <button type="button" tabIndex={stop ? 0 : -1} aria-label={locale.more(textOf(it))} onFocus={() => setFocusKey(it.key)} {...slot('more', CONVERSATIONS_PARTS.more)}>
              <icons.Ellipsis />
            </button>
          </Dropdown>
        )}
      </li>
    );
  };

  return (
    <div role="navigation" aria-labelledby={title && !rest['aria-label'] ? titleId : undefined} aria-label={title ? undefined : locale.label} {...rest} ref={rootRef} {...slot('root', CONVERSATIONS_PARTS.root)}>
      {(title != null || extra != null) && (
        <div {...slot('header', CONVERSATIONS_PARTS.header)}>
          <div id={titleId} className={CONVERSATIONS_PARTS.headerTitle}>{title}</div>
          {extra}
        </div>
      )}
      {showSearch && (
        <div {...slot('search', CONVERSATIONS_PARTS.search)}>
          <icons.Search className={CONVERSATIONS_PARTS.searchIcon} />
          <input
            ref={inputRef}
            type="search"
            value={query}
            placeholder={locale.search}
            aria-label={locale.search}
            onChange={(e) => {
              setQuery(e.target.value);
              onSearch?.(e.target.value);
            }}
            className={CONVERSATIONS_PARTS.searchInput}
          />
        </div>
      )}
      {showSearch && (
        // the number of matches is read out while searching
        <div role="status" className="sr-only">
          {searching ? locale.results(shown.length) : ''}
        </div>
      )}
      {error && !loading ? (
        <div role="alert" {...slot('error', CONVERSATIONS_PARTS.error)}>
          <span>{error === true ? locale.loadError : error}</span>
          {onRetry && (
            <button type="button" onClick={onRetry} className={CONVERSATIONS_PARTS.link}>
              {locale.retry}
            </button>
          )}
        </div>
      ) : null}
      {loading && !items.length ? (
        <div role="status" {...slot('loading', CONVERSATIONS_PARTS.skeleton)}>
          <span className="sr-only">{locale.loading}</span>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} aria-hidden="true" className={CONVERSATIONS_PARTS.skeletonRow}>
              <span className={CONVERSATIONS_PARTS.skeletonFace} />
              <span className="flex flex-1 flex-col gap-2">
                <span className={CONVERSATIONS_PARTS.skeletonLine} style={{ width: `${70 - i * 8}%` }} />
                <span className={CONVERSATIONS_PARTS.skeletonLine} style={{ width: `${50 + i * 6}%` }} />
              </span>
            </div>
          ))}
        </div>
      ) : shown.length ? (
        <ul ref={listRef} aria-labelledby={title ? titleId : undefined} aria-label={title ? undefined : locale.label} onKeyDown={onKeyDown} aria-busy={loading || undefined} {...slot('list', CONVERSATIONS_PARTS.list)}>
          {shown.map(row)}
        </ul>
      ) : error && !items.length ? null : (
        <div {...slot('empty', CONVERSATIONS_PARTS.empty)}>
          <icons.MessagesSquare />
          {searching ? locale.noMatchFor(query.trim()) : visible.length ? locale.noMatch : locale.empty}
          {searching && (
            <button type="button" onClick={clearSearch} className={CONVERSATIONS_PARTS.link}>
              {locale.clearSearch}
            </button>
          )}
        </div>
      )}
      <div role="status">
        {pending && (
          <div
            {...slot('undo', CONVERSATIONS_PARTS.undo)}
            onMouseEnter={() => holdUndo('hover', true)}
            onMouseLeave={() => holdUndo('hover', false)}
            onFocus={() => holdUndo('focus', true)}
            onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && holdUndo('focus', false)}
          >
            <span className={CONVERSATIONS_PARTS.undoText}>{locale.deleted(textOf(pending))}</span>
            <button type="button" onClick={undo} className={CONVERSATIONS_PARTS.undoButton}>
              {locale.undo}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
