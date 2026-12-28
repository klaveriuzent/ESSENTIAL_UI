import { cloneElement, isValidElement, useEffect, useId, useRef, useState } from 'react';
import { Bell, CheckCheck, CircleAlert, CircleCheck, CircleX, Inbox, Info } from '../../lib/icons.tsx';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { fullTime, groupByDay, relativeTime } from '@klaveriuzent/essential-ui-core/time.js';
import { useNow } from '../../lib/useNow.ts';
import Avatar, { initialsOf } from '../Avatar/Avatar.tsx';
import Badge from '../Badge/Badge.tsx';
import { FloatingTrigger } from '../Popover/Popover.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { useIcons } from '../ConfigProvider/icons.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { Placement } from '@klaveriuzent/essential-ui-core/floating.js';
import type { DateInput } from '@klaveriuzent/essential-ui-core/time.js';
import type { HTMLAttributes, KeyboardEvent, ReactElement, ReactNode } from 'react';

/** Key of a notification. */
export type NotificationCenterKey = string | number;

/** Kind of a notification; gives a colored icon. */
export type NotificationCenterItemType = 'info' | 'success' | 'warning' | 'error';

/** One notification of a NotificationCenter. */
export interface NotificationCenterItem {
  /** Unique key */
  key: NotificationCenterKey;
  /** Title */
  title?: ReactNode;
  /** Text under the title */
  description?: ReactNode;
  /** When it happened (Date, timestamp or date string); shown as a relative time */
  time?: DateInput;
  /** Already read */
  read?: boolean;
  /** Kind; gives a colored icon */
  type?: NotificationCenterItemType;
  /** Own icon instead of the type icon */
  icon?: ReactNode;
  /** For notifications from people: an avatar instead of the icon */
  avatar?: { name: string; src?: string };
}

/** What itemRender gets besides the item. */
export interface NotificationCenterItemRenderInfo {
  /** The item is read */
  read: boolean;
  /** The built-in content */
  origin: ReactNode;
}

/** Parts of a NotificationCenter (classNames / styles keys; data-slot="notification-center-<part>"). */
export type NotificationCenterPart =
  | 'root'
  | 'trigger'
  | 'badge'
  | 'popup'
  | 'header'
  | 'title'
  | 'count'
  | 'read-all'
  | 'tabs'
  | 'tab'
  | 'list'
  | 'group'
  | 'group-title'
  | 'item'
  | 'item-icon'
  | 'item-content'
  | 'item-title'
  | 'item-description'
  | 'item-time'
  | 'item-dot'
  | 'empty'
  | 'loading'
  | 'error'
  | 'undo'
  | 'footer';

export interface NotificationCenterProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'className' | 'style' | 'children'>, PartProps<NotificationCenterPart> {
  /** Notifications; type gives a colored icon, avatar for notifications from people. @default [] */
  items?: NotificationCenterItem[];
  /** A notification was opened (it is marked read too) */
  onItemClick?: (item: NotificationCenterItem) => void;
  /** Notifications became read; without it the component keeps read state itself */
  onRead?: (keys: NotificationCenterKey[]) => void;
  /** "Mark all as read" was clicked */
  onReadAll?: () => void;
  /** "Undo" after "Mark all as read": these keys are unread again. Needed for the Undo button when onRead keeps read state in your data */
  onUnread?: (keys: NotificationCenterKey[]) => void;
  /** Shows a "View all" link at the bottom */
  onViewAll?: () => void;
  /** Today / Yesterday / Last 7 days / Older groups. @default true */
  groupByDay?: boolean;
  /** All / Unread tabs. @default true */
  tabs?: boolean;
  /** Number on the bell. @default unread count */
  count?: number;
  /** Highest height of the list before it scrolls. @default '26rem' */
  maxHeight?: number | string;
  /** Panel title. @default 'Notifications' */
  title?: ReactNode;
  /** Panel open (controlled) */
  open?: boolean;
  /** Called when the panel opens or closes */
  onOpenChange?: (open: boolean) => void;
  /** Panel position. @default 'bottomRight' */
  placement?: Placement;
  /** Data is still coming: skeleton rows instead of the empty text. @default false */
  loading?: boolean;
  /** Loading failed: true for the default text, or your own text */
  error?: ReactNode;
  /** Shows a "Try again" button next to the error */
  onRetry?: () => void;
  /** Own trigger instead of the bell; it gets aria-expanded, aria-haspopup and the unread count as its description */
  children?: ReactNode;
  /** Draw one notification's content yourself; it stays inside the clickable row. origin is the built-in content */
  itemRender?: (item: NotificationCenterItem, info: NotificationCenterItemRenderInfo) => ReactNode;
  /** Texts and lang for relative times */
  locale?: ComponentLocaleProp<'NotificationCenter'>;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Bell, CheckCheck, CircleAlert, CircleCheck, CircleX, Inbox, Info };

const DEFAULT_LOCALE = {
  title: 'Notifications',
  markAllRead: 'Mark all as read',
  all: 'All',
  unread: 'Unread',
  viewAll: 'View all notifications',
  empty: 'No notifications yet',
  emptyUnread: 'No unread notifications',
  today: 'Today',
  yesterday: 'Yesterday',
  week: 'Last 7 days',
  older: 'Older',
  newCount: (n: number) => `${n} new`,
  unreadCount: (n: number) => `${n} unread`,
  announce: (n: number) => (n === 1 ? '1 new notification' : `${n} new notifications`),
  markedAllRead: 'All marked as read',
  undo: 'Undo',
  loading: 'Loading notifications',
  error: "Couldn't load notifications",
  retry: 'Try again',
  lang: 'en',
};

/** Icon tile per type: [built-in icon name, tint classes]. */
const TYPES: Record<NotificationCenterItemType | 'default', [keyof typeof ICONS, string]> = {
  info: ['Info', 'bg-info/10 text-cyan-700 dark:bg-info/15 dark:text-info'],
  success: ['CircleCheck', 'bg-success/10 text-success-strong dark:bg-success/15 dark:text-success-light'],
  warning: ['CircleAlert', 'bg-warning/15 text-amber-700 dark:text-warning'],
  error: ['CircleX', 'bg-danger/10 text-danger-strong dark:bg-danger/15 dark:text-danger-light'],
  default: ['Bell', 'bg-primary/10 text-primary-strong dark:bg-primary/15 dark:text-primary-light'],
};

// 44 px on touch screens, 40 px with a mouse
const triggerButton =
  'relative inline-flex size-10 pointer-coarse:size-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink/65 transition-colors hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-[1.15rem]';

/**
 * A bell with the unread count that opens a panel of notifications: All / Unread tabs, grouped by day,
 * mark one (by opening it) or all as read. Fits in AppHeader's children.
 *
 * @param {{key, title, description?, time, read?, type?: 'info'|'success'|'warning'|'error', icon?, avatar?: {name, src?}}[]} items
 * @param {(item) => void} onItemClick       an item was opened (it is marked read too)
 * @param {(keys: string[]) => void} onRead  items became read; without it the component keeps read state itself
 * @param {() => void} onReadAll             "Mark all as read"
 * @param {(keys) => void} onUnread         "Undo" after "Mark all as read" (needed for Undo when onRead is set)
 * @param {boolean} loading / error / onRetry   skeleton rows; error text with a "Try again" button
 * @param {() => void} onViewAll             shows a "View all" footer link
 * @param {boolean} groupByDay               Today / Yesterday / Last 7 days / Older (default true)
 * @param {boolean} tabs                     All / Unread switch (default true)
 * @param {number} count                     badge number (default: unread items)
 * @param {string} placement                 default bottomRight
 * @param {boolean} open / onOpenChange
 * @param children                           own trigger instead of the bell
 * @param {object} locale                    texts and `lang` for relative times
 * @param {(item, { read, origin }) => React.ReactNode} itemRender   draw an item's content yourself; it stays
 *                                           inside the clickable row (origin is the built-in content)
 * @param {object} classNames / styles       class / style per part: root (the panel), trigger, badge, popup (the
 *                                           floating box), header, title, count, read-all, tabs, tab, list, group,
 *                                           group-title, item, item-icon, item-content, item-title,
 *                                           item-description, item-time, item-dot, empty, footer
 *                                           (data-slot="notification-center-<part>")
 *
 * Keyboard and screen readers: opening moves focus to the panel title (a dialog named by it); Tab stays in the
 * panel; Escape, opening an item or "View all" give focus back to the trigger. A rise in the unread count is
 * announced once (polite); unread rows say "Unread".
 * Defaults for every NotificationCenter can come from <ConfigProvider components={{ NotificationCenter: {...} }}>.
 */
export default function NotificationCenter(props: NotificationCenterProps) {
  const {
    items = [],
    onItemClick,
    onRead,
    onReadAll,
    onUnread,
    onViewAll,
    groupByDay: grouped = true,
    tabs = true,
    count,
    maxHeight = '26rem',
    placement = 'bottomRight',
    open: openProp,
    onOpenChange,
    title,
    itemRender,
    loading = false,
    error,
    onRetry,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    children,
    ...rest // id, aria-*, data-* reach the panel (the root)
  } = useComponentProps('NotificationCenter', props);
  const slot = slots('notification-center', { className, style, classNames, styles });
  const locale = useComponentLocale('NotificationCenter', DEFAULT_LOCALE, localeProp);
  const icons = useIcons(ICONS);
  const [innerOpen, setInnerOpen] = useState(false);
  const open = openProp ?? innerOpen;
  const setOpen = (v: boolean) => {
    if (openProp === undefined) setInnerOpen(v);
    onOpenChange?.(v);
  };
  const [readKeys, setReadKeys] = useState(() => new Set<NotificationCenterKey>());
  const [tab, setTab] = useState<'all' | 'unread'>('all');
  const [undoKeys, setUndoKeys] = useState<NotificationCenterKey[] | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const now = useNow(60000, open);
  const uid = useId();
  const ids = { panel: `${uid}-panel`, title: `${uid}-title`, count: `${uid}-count`, all: `${uid}-tab-all`, unread: `${uid}-tab-unread`, tabpanel: `${uid}-tabpanel` };
  const rootRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLSpanElement>(null);
  const bellRef = useRef<HTMLButtonElement>(null);
  const afterRef = useRef<HTMLSpanElement>(null); // the live region; sits right after the trigger
  const openerRef = useRef<HTMLElement | null>(null);
  const pendingFocus = useRef<'title' | 'readAll' | 'undo' | number | null>(null);

  const isRead = (it: NotificationCenterItem) => !!it.read || readKeys.has(it.key);
  const unread = items.filter((it) => !isRead(it));
  const badge = count ?? unread.length;
  const shown = tab === 'unread' ? unread : items;
  // Undo needs a way back: the component's own read state, or onUnread for read state kept in your data
  const canUndo = !!onUnread || !onRead;

  const markRead = (keys: NotificationCenterKey[]) => {
    if (!keys.length) return;
    if (onRead) onRead(keys);
    else setReadKeys((old) => new Set([...old, ...keys]));
  };
  const readAll = () => {
    const keys = unread.map((it) => it.key);
    markRead(keys);
    onReadAll?.();
    if (keys.length && canUndo) {
      setUndoKeys(keys);
      pendingFocus.current = 'undo'; // the pressed button turns disabled: keep focus in the panel
    } else pendingFocus.current = 'title';
  };
  const undoReadAll = () => {
    const keys = undoKeys ?? [];
    setUndoKeys(null);
    if (!keys.length) return;
    if (!onRead)
      setReadKeys((old) => {
        const next = new Set(old);
        for (const k of keys) next.delete(k);
        return next;
      });
    onUnread?.(keys);
    pendingFocus.current = 'readAll';
  };

  // The element that gets focus back when the panel closes: whatever opened it, else the bell or own trigger.
  const triggerEl = (): HTMLElement | null => {
    const FOCUSABLE = 'button, a[href], input, select, textarea, [tabindex]';
    const opener = openerRef.current;
    if (opener?.isConnected) return opener;
    if (bellRef.current?.isConnected) return bellRef.current;
    const box = afterRef.current?.previousElementSibling;
    if (!box) return null;
    return box.matches(FOCUSABLE) ? (box as HTMLElement) : box.querySelector<HTMLElement>(FOCUSABLE);
  };

  // Opening moves focus to the panel title; closing gives it back to the trigger when focus was in the panel
  // (Escape, an item, "View all") or nowhere. Only on a change of `open`: a panel that is open from the first
  // render does not pull focus on page load.
  const prevOpen = useRef(open);
  useEffect(() => {
    const was = prevOpen.current;
    prevOpen.current = open;
    if (open && !was) {
      const active = document.activeElement;
      openerRef.current = active instanceof HTMLElement && active !== document.body && !rootRef.current?.contains(active) ? active : null;
      const raf = requestAnimationFrame(() => titleRef.current?.focus({ preventScroll: true }));
      return () => cancelAnimationFrame(raf);
    }
    if (!open && was) {
      const active = document.activeElement;
      if (active === null || active === document.body) triggerEl()?.focus({ preventScroll: true });
      openerRef.current = null;
    }
    return undefined;
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // The undo offer ends with the panel
  useEffect(() => {
    if (!open) setUndoKeys(null);
  }, [open]);

  // Focus that a click took away (a disabled button, a removed row) goes to a sensible place
  useEffect(() => {
    const want = pendingFocus.current;
    if (want === null) return;
    pendingFocus.current = null;
    const root = rootRef.current;
    const active = document.activeElement;
    // only when focus is lost or still in the panel; never pull it back from elsewhere
    if (!root || (active && active !== document.body && !root.contains(active))) return;
    const q =(name: string) => root.querySelector<HTMLElement>(`[data-slot="notification-center-${name}"]:not(:disabled)`);
    let el: HTMLElement | null = null;
    if (want === 'undo') el = root.querySelector<HTMLElement>('[data-slot="notification-center-undo"] button');
    else if (want === 'readAll') el = q('read-all');
    else if (typeof want === 'number') {
      const rows = root.querySelectorAll<HTMLElement>('[data-slot="notification-center-item"]');
      el = rows[Math.min(want, rows.length - 1)] ?? null;
    }
    (el ?? titleRef.current)?.focus({ preventScroll: true });
  });

  // Announce a rise in the unread count once (polite), e.g. "2 new notifications"; never steals focus
  const prevBadge = useRef(badge);
  const announceTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const prev = prevBadge.current;
    prevBadge.current = badge;
    if (!(badge > prev)) return;
    announceTimers.current.forEach(clearTimeout);
    setAnnouncement(''); // blank first, so the same text twice is read twice
    const text = locale.announce(badge - prev);
    announceTimers.current = [setTimeout(() => setAnnouncement(text), 100), setTimeout(() => setAnnouncement(''), 7000)];
  }, [badge]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => announceTimers.current.forEach(clearTimeout), []);

  // Tab and Shift+Tab stay inside the panel
  const onPanelKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab' || e.defaultPrevented) return;
    const root = rootRef.current;
    if (!root) return;
    const active = document.activeElement as HTMLElement | null;
    if (active && !root.contains(active)) return; // a popup of the item content (portaled elsewhere)
    const focusable = [...root.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, [tabindex]')].filter(
      (el) => el.tabIndex >= 0 && !(el as HTMLButtonElement).disabled && !el.closest('[hidden]')
    );
    if (!focusable.length) {
      e.preventDefault();
      titleRef.current?.focus();
      return;
    }
    const i = active ? focusable.indexOf(active) : -1;
    if (e.shiftKey && i <= 0) {
      e.preventDefault();
      focusable[focusable.length - 1].focus();
    } else if (!e.shiftKey && i === focusable.length - 1) {
      e.preventDefault();
      focusable[0].focus();
    }
  };

  // part classes once per render, not per item
  const p = {
    item: slot.cls('item', 'relative flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-black/[0.035] dark:hover:bg-white/5'),
    itemUnread: slot.cls('item', 'relative flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-black/[0.035] dark:hover:bg-white/5 bg-primary/[0.04] dark:bg-primary/10'),
    itemSty: slot.sty('item'),
    avatar: slot.cls('item-icon', 'flex shrink-0'),
    iconSty: slot.sty('item-icon'),
    content: slot('item-content', 'min-w-0 flex-1'),
    titleRead: slot('item-title', 'block text-sm leading-5 text-ink/80 dark:text-ink-dark/80'),
    titleUnread: slot('item-title', 'block text-sm leading-5 font-semibold'),
    description: slot('item-description', 'mt-0.5 line-clamp-2 block text-xs leading-[1.125rem] text-ink/65 dark:text-ink-dark/65'),
    time: slot('item-time', 'mt-1 block text-xs text-ink/65 dark:text-ink-dark/65'),
    dot: slot('item-dot', 'mt-1.5 size-2 shrink-0 rounded-full bg-primary'),
    group: slot('group'),
    groupTitle: slot('group-title', 'sticky top-0 z-[1] border-b border-line bg-surface/95 px-4 py-1.5 text-[11px] font-medium tracking-wide text-ink/65 uppercase backdrop-blur dark:border-line-dark dark:bg-surface-dark/95 dark:text-ink-dark/65'),
  };

  const row = (it: NotificationCenterItem, index: number) => {
    const read = isRead(it);
    const [typeIcon, tint] = (it.type ? TYPES[it.type] : undefined) ?? TYPES.default;
    const TypeIcon = icons[typeIcon];
    const origin = (
      <>
        {it.avatar ? (
          <span data-slot="notification-center-item-icon" className={p.avatar} style={p.iconSty}>
            <Avatar src={it.avatar.src} variant="gradient" seed={it.avatar.name} size={32}>
              {initialsOf(it.avatar.name)}
            </Avatar>
          </span>
        ) : (
          <span data-slot="notification-center-item-icon" className={slot.cls('item-icon', cx('flex size-8 shrink-0 items-center justify-center rounded-md [&_svg]:size-4', tint))} style={p.iconSty}>
            {it.icon ?? <TypeIcon />}
          </span>
        )}
        <span {...p.content}>
          <span {...(read ? p.titleRead : p.titleUnread)}>{it.title}</span>
          {it.description && <span {...p.description}>{it.description}</span>}
          {it.time && (
            <span title={fullTime(it.time, locale.lang)} {...p.time}>
              {relativeTime(it.time, now, locale.lang)}
            </span>
          )}
        </span>
        {!read && <span aria-hidden="true" {...p.dot} />}
      </>
    );
    return (
      <li key={it.key}>
        <button
          type="button"
          data-slot="notification-center-item"
          data-read={read || undefined}
          onClick={() => {
            if (!read) markRead([it.key]);
            if (onItemClick) {
              setOpen(false);
              onItemClick(it);
            } else if (!read && tab === 'unread') pendingFocus.current = index; // the row leaves the Unread list
          }}
          className={read ? p.item : p.itemUnread}
          style={p.itemSty}
        >
          {/* read status as text too, not only the dot, weight and tint */}
          {!read && <span className="sr-only">{`${locale.unread}: `}</span>}
          {itemRender ? itemRender(it, { read, origin }) : origin}
        </button>
      </li>
    );
  };

  const indexOf = new Map(shown.map((it, i) => [it, i]));
  const list = grouped
    ? groupByDay(shown, 'time', now).map((g) => (
        <li key={g.bucket} {...p.group}>
          <div {...p.groupTitle}>{locale[g.bucket]}</div>
          <ul className="divide-y divide-line dark:divide-line-dark">{g.items.map((it) => row(it, indexOf.get(it) ?? 0))}</ul>
        </li>
      ))
    : shown.map(row);

  const tabButton = (key: 'all' | 'unread', label: ReactNode) => (
    <button
      type="button"
      role="tab"
      id={ids[key]}
      aria-selected={tab === key}
      aria-controls={ids.tabpanel}
      tabIndex={tab === key ? 0 : -1}
      onClick={() => setTab(key)}
      {...slot(
        'tab',
        cx(
          'flex cursor-pointer items-center gap-1.5 rounded px-2.5 py-1 pointer-coarse:min-h-11 text-xs font-medium transition-colors',
          tab === key ? 'bg-surface text-ink shadow-sm dark:bg-white/15 dark:text-ink-dark' : 'text-ink/65 hover:text-ink dark:text-ink-dark/65 dark:hover:text-ink-dark'
        )
      )}
    >
      {label}
    </button>
  );

  // Arrow keys, Home and End move between the two tabs (and select them)
  const onTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const next: 'all' | 'unread' | null =
      e.key === 'Home' ? 'all' : e.key === 'End' ? 'unread' : e.key === 'ArrowLeft' || e.key === 'ArrowRight' ? (tab === 'all' ? 'unread' : 'all') : null;
    if (!next) return;
    e.preventDefault();
    setTab(next);
    document.getElementById(ids[next])?.focus();
  };

  const retry = () => {
    pendingFocus.current = 'title'; // the button goes away while loading again
    onRetry?.();
  };

  let body: ReactNode;
  if (error) {
    body = (
      <div role="alert" {...slot('error', 'flex flex-col items-center gap-2 px-4 py-10 text-center text-ink/65 dark:text-ink-dark/65')}>
        <span className="flex size-11 items-center justify-center rounded-lg bg-danger/10 text-danger-strong dark:bg-danger/15 dark:text-danger-light [&_svg]:size-5">
          <icons.CircleX />
        </span>
        {error === true ? locale.error : error}
        {onRetry && (
          <button
            type="button"
            onClick={retry}
            className="cursor-pointer rounded px-2 py-1 pointer-coarse:min-h-11 text-sm font-medium text-primary transition-colors hover:bg-primary/10 dark:text-primary-light"
          >
            {locale.retry}
          </button>
        )}
      </div>
    );
  } else if (loading && !shown.length) {
    body = (
      <div aria-busy="true" {...slot('loading', 'divide-y divide-line dark:divide-line-dark')}>
        <span className="sr-only">{locale.loading}</span>
        {[0, 1, 2].map((i) => (
          <div key={i} aria-hidden="true" className="flex items-start gap-3 px-4 py-3 motion-safe:animate-pulse">
            <span className="size-8 shrink-0 rounded-md bg-black/5 dark:bg-white/10" />
            <span className="flex flex-1 flex-col gap-1.5 pt-0.5">
              <span className="h-3 w-3/4 rounded bg-black/5 dark:bg-white/10" />
              <span className="h-2.5 w-1/2 rounded bg-black/5 dark:bg-white/10" />
            </span>
          </div>
        ))}
      </div>
    );
  } else if (shown.length) {
    body = (
      <ul aria-busy={loading || undefined} {...slot('list', 'overflow-y-auto overscroll-contain [scrollbar-width:thin]', { maxHeight })}>
        {list}
      </ul>
    );
  } else {
    body = (
      <div {...slot('empty', 'flex flex-col items-center gap-2 px-4 py-10 text-center text-ink/65 dark:text-ink-dark/65')}>
        <span className="flex size-11 items-center justify-center rounded-lg bg-black/5 text-ink/65 dark:bg-white/10 dark:text-ink-dark/65 [&_svg]:size-5">
          <icons.Inbox />
        </span>
        {tab === 'unread' ? locale.emptyUnread : locale.empty}
      </div>
    );
  }

  const panel = (
    <div
      {...rest}
      ref={rootRef}
      onKeyDown={(e) => {
        rest.onKeyDown?.(e);
        onPanelKeyDown(e);
      }}
      {...slot('root', 'flex w-[22rem] max-w-[calc(100vw-1rem)] max-sm:w-[calc(100vw-1rem-2px)] flex-col overflow-hidden rounded-lg bg-surface text-sm dark:bg-surface-dark')}
    >
      <div {...slot('header', 'flex items-center gap-2 border-b border-line px-4 py-3 dark:border-line-dark')}>
        <span ref={titleRef} id={ids.title} role="heading" aria-level={2} tabIndex={-1} {...slot('title', 'font-semibold outline-none')}>
          {title ?? locale.title}
        </span>
        {unread.length > 0 && (
          <span {...slot('count', 'rounded-full bg-primary/10 px-1.5 text-xs font-medium text-primary-strong dark:bg-primary/20 dark:text-primary-light')}>{locale.newCount(unread.length)}</span>
        )}
        <button
          type="button"
          onClick={readAll}
          disabled={!unread.length}
          {...slot(
            'read-all',
            'ml-auto flex cursor-pointer items-center gap-1 rounded px-1.5 py-1 pointer-coarse:min-h-11 text-xs text-primary transition-colors hover:bg-primary/10 disabled:cursor-default disabled:text-ink/30 disabled:hover:bg-transparent dark:text-primary-light dark:disabled:text-ink-dark/30 [&_svg]:size-3.5'
          )}
        >
          <icons.CheckCheck />
          {locale.markAllRead}
        </button>
      </div>
      {undoKeys && (
        <div role="status" {...slot('undo', 'flex items-center gap-2 border-b border-line bg-black/[0.02] px-4 py-1.5 text-xs text-ink/80 dark:border-line-dark dark:bg-white/5 dark:text-ink-dark/80')}>
          {locale.markedAllRead}
          <button
            type="button"
            onClick={undoReadAll}
            className="ml-auto cursor-pointer rounded px-1.5 py-1 pointer-coarse:min-h-11 font-medium text-primary transition-colors hover:bg-primary/10 dark:text-primary-light"
          >
            {locale.undo}
          </button>
        </div>
      )}
      {tabs && (
        <div {...slot('tabs', 'border-b border-line px-4 py-2 dark:border-line-dark')}>
          <div role="tablist" aria-label={locale.title} onKeyDown={onTabKeyDown} className="inline-flex rounded-md bg-black/5 p-0.5 dark:bg-white/10">
            {tabButton('all', locale.all)}
            {tabButton(
              'unread',
              <>
                {locale.unread}
                {unread.length > 0 && <span className="text-ink/65 tabular-nums dark:text-ink-dark/65">{unread.length}</span>}
              </>
            )}
          </div>
        </div>
      )}
      {tabs ? (
        <div role="tabpanel" id={ids.tabpanel} aria-labelledby={ids[tab]} tabIndex={shown.length && !error ? undefined : 0} className="flex min-h-0 flex-col outline-none">
          {body}
        </div>
      ) : (
        body
      )}
      {onViewAll && (
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            onViewAll();
          }}
          {...slot(
            'footer',
            'w-full cursor-pointer border-t border-line py-2.5 text-center text-sm font-medium text-primary transition-colors hover:bg-black/[0.035] dark:border-line-dark dark:text-primary-light dark:hover:bg-white/5'
          )}
        >
          {locale.viewAll}
        </button>
      )}
    </div>
  );

  const triggerName = badge ? `${locale.title}, ${locale.unreadCount(badge)}` : locale.title;
  // own trigger: keep its name, add the popup state and the count as a description
  let trigger: ReactNode = children;
  const custom = children !== undefined && children !== null;
  if (custom && isValidElement<Record<string, unknown>>(children)) {
    const own = children.props['aria-describedby'];
    trigger = cloneElement(children as ReactElement<Record<string, unknown>>, {
      'aria-expanded': open,
      'aria-haspopup': 'dialog',
      'aria-controls': open ? ids.panel : undefined,
      'aria-describedby': badge ? cx(typeof own === 'string' ? own : undefined, ids.count) : own,
    });
  }

  return (
    <>
    <FloatingTrigger
      trigger="click"
      placement={placement}
      open={open}
      onOpenChange={setOpen}
      arrow={false}
      role="dialog"
      zIndex={1030}
      popup={panel}
      panelAttrs={{ 'data-slot': 'notification-center-popup', id: ids.panel, 'aria-labelledby': ids.title }}
      panelClassName={slot.cls('popup', 'rounded-lg border border-line bg-surface text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark')}
      panelStyle={slot.sty('popup')}
    >
      {custom ? (
        trigger
      ) : (
        <button
          ref={bellRef}
          type="button"
          aria-label={triggerName}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-controls={open ? ids.panel : undefined}
          {...slot('trigger', triggerButton)}
        >
          {/* the number is in the button's name already */}
          <span aria-hidden="true" {...slot('badge', 'inline-flex')}>
            <Badge count={badge} overflowCount={99}>
              <icons.Bell />
            </Badge>
          </span>
        </button>
      )}
    </FloatingTrigger>
    {/* polite live region for new notifications; the count text that an own trigger is described by */}
    <span ref={afterRef} aria-live="polite" className="sr-only">
      {announcement}
    </span>
    {custom && badge ? (
      <span id={ids.count} hidden>
        {locale.unreadCount(badge)}
      </span>
    ) : null}
    </>
  );
}
