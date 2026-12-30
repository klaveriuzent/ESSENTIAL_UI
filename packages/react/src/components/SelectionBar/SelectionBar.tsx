import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import {
  SELECTION_BAR_ACTIONS,
  SELECTION_BAR_COUNT,
  SELECTION_BAR_LIVE,
  SELECTION_BAR_SEPARATOR,
  orderSelectionActions,
  selectionBarHiddenClass,
  selectionBarLinkClass,
  selectionBarResult,
  selectionBarRootClass,
  selectionBarStatusClass,
} from '@klaveriuzent/essential-ui-core/recipes/selection-bar.js';
import type { SelectionBarPart, SelectionBarPlacement, SelectionBarResult } from '@klaveriuzent/essential-ui-core/recipes/selection-bar.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { createPortal } from '../ConfigProvider/portal.tsx';
import Button from '../Button/Button.tsx';
import type { ButtonType } from '../Button/Button.tsx';
import Dropdown from '../Dropdown/Dropdown.tsx';
import Popconfirm from '../Popconfirm/Popconfirm.tsx';
import type { FocusEvent, HTMLAttributes, KeyboardEvent, ReactNode } from 'react';

export type { SelectionBarPart, SelectionBarPlacement, SelectionBarResult };

/** One action of a SelectionBar. */
export interface SelectionBarAction {
  key: string;
  label: ReactNode;
  icon?: ReactNode;
  /** A destructive action (delete, reject): red, and placed last after a separator. */
  danger?: boolean;
  /** Button type. @default 'default' ('primary' for the main action) */
  type?: ButtonType;
  disabled?: boolean;
  /**
   * Ask before running: true (a question with the count, e.g. "Delete 12 items?"), the question, a function of the
   * count, or { title, description, okText }. Without a description the bubble says how many items it applies to;
   * without okText the confirm button repeats the action's label.
   */
  confirm?: boolean | ReactNode | ((count: number) => ReactNode) | { title: ReactNode; description?: ReactNode; okText?: ReactNode };
  /**
   * Runs the action; a returned Promise shows a spinner on the button until it settles. A rejected Promise shows
   * "The action failed" with Retry; a value { ok, failed } with failed > 0 shows "8 succeeded, 2 failed" with Retry.
   */
  onClick?: () => void | SelectionBarResult | PromiseLike<unknown>;
}

export interface SelectionBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>, PartProps<SelectionBarPart> {
  /** How many items are selected; the bar shows when this is above 0 (unless `open` says otherwise). */
  count: number;
  /** How many items there are in all (the shown ones, after filters); with onSelectAll a "Select all N" button shows while not all are selected. */
  total?: number;
  /** How many of the selected items are hidden by filters; above 0 the bar says "N hidden by filters". @default 0 */
  hiddenCount?: number;
  /** The items sit on several pages: "Select all N" says "on every page". @default false */
  paged?: boolean;
  /** How many of the selected items are on the shown page; when all of them are (and paged), the count says "N on this page selected". */
  pageSelected?: number;
  /** The actions for the selected items, as buttons. */
  actions?: SelectionBarAction[];
  /** Clears the selection ("Clear selection" button, and Esc inside the bar). */
  onClear?: () => void;
  /** Brings back the selection that Clear or Esc removed; with it the bar shows "Selection cleared · Undo" for a few seconds. */
  onRestore?: () => void;
  /** Selects every item, also those on other pages. */
  onSelectAll?: () => void;
  /** top: a band above the list; bottom: floating at the bottom of the screen. @default 'top' */
  placement?: SelectionBarPlacement;
  /** Shown or hidden. @default count > 0 */
  open?: boolean;
  /**
   * Where focus goes when the bar closes while focus is in it: true = back to the element focused before the bar
   * (e.g. the last ticked checkbox); a function gives the element to use when that one is gone; false = nowhere. @default true
   */
  returnFocus?: boolean | (() => HTMLElement | null | undefined);
  /** Alt+A moves focus into the open bar (ignored while typing in a field). @default true */
  shortcut?: boolean;
  /** On screens narrower than 576 px, plain actions (no confirm, not danger) after this many go into a "More" menu. @default 2 */
  overflowAfter?: number;
  /** Extra content between the count and the actions (e.g. the total amount of the selected rows). */
  extra?: ReactNode;
  /** Own buttons after the actions. */
  children?: ReactNode;
  /** Texts. */
  locale?: Partial<typeof DEFAULT_LOCALE>;
}

const DEFAULT_LOCALE = {
  selected: (n: number) => `${n} selected`,
  selectedOf: (n: number, total: number) => `${n} of ${total} selected`,
  selectedOnPage: (n: number) => `${n} on this page selected`,
  selectAll: (total: number) => `Select all ${total}`,
  selectAllPages: (total: number) => `Select all ${total} on every page`,
  hidden: (n: number) => `${n} hidden by filters`,
  clear: 'Clear selection',
  cleared: 'Selection cleared',
  undo: 'Undo',
  confirm: (action: string, n: number) => `${action} ${n} ${n === 1 ? 'item' : 'items'}?`,
  affects: (n: number) => `Applies to ${n} selected ${n === 1 ? 'item' : 'items'}.`,
  failed: 'The action failed',
  partial: (ok: number, failed: number) => `${ok} succeeded, ${failed} failed`,
  retry: 'Retry',
  more: 'More',
  label: 'Actions for the selection',
};

const UNDO_MS = 6000;
const NARROW = '(max-width: 575.98px)';
const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** An element focus can go back to: still in the page, enabled, and not inside a hidden or inert part. */
function canFocus(el: HTMLElement | null | undefined): el is HTMLElement {
  if (!el || !el.isConnected || el === document.body) return false;
  if ((el as HTMLButtonElement).disabled) return false;
  return !el.closest('[inert], [aria-hidden="true"], [hidden]');
}

const isEditable = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

/**
 * A bar for acting on many selected items at once: it shows how many are selected and buttons such as
 * Approve, Export or Delete, plus "Select all N" and "Clear selection". Inline above a list, or floating at the
 * bottom of the screen. Table shows one by itself through rowSelection.actions.
 * Defaults for every SelectionBar can come from <ConfigProvider components={{ SelectionBar: {...} }}>.
 */
export default function SelectionBar(props: SelectionBarProps) {
  const {
    count,
    total,
    hiddenCount = 0,
    paged = false,
    pageSelected,
    actions,
    onClear,
    onRestore,
    onSelectAll,
    placement = 'top',
    open: openProp,
    returnFocus = true,
    shortcut = true,
    overflowAfter = 2,
    extra,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    children,
    onKeyDown: onKeyDownProp,
    onFocus: onFocusProp,
    onBlur: onBlurProp,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('SelectionBar', props);
  const locale = useComponentLocale('SelectionBar', DEFAULT_LOCALE, localeProp);
  const slot = slots('selection-bar', { className, style, classNames, styles });
  const bottom = placement === 'bottom';
  const countId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // "Selection cleared · Undo" for a few seconds after Clear / Esc (only with onRestore)
  const [undo, setUndo] = useState(false);
  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(false), UNDO_MS);
    return () => clearTimeout(t);
  }, [undo]);
  useEffect(() => {
    if (undo && count > 0) setUndo(false);
  }, [undo, count]);
  const undoing = undo && count === 0 && !!onRestore;

  const open = openProp ?? (count > 0 || undoing);

  // actions whose onClick returned a Promise that has not settled yet; the ref guards against quick repeat clicks
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const busyRef = useRef(0);
  const locked = Object.values(busy).some(Boolean);
  // the outcome of the last action: failed or partly failed, with a retry
  const [status, setStatus] = useState<{ text: string; failed: boolean; retry: SelectionBarAction } | null>(null);
  // what the live region says (it sits outside the bar, so it is heard also while the bar closes)
  const [announce, setAnnounce] = useState('');

  // --- focus: remember where it came from, give it back when the bar closes ---
  const cameFrom = useRef<HTMLElement | null>(null);
  const focusInBar = useRef(false);
  const onFocusIn = (e: FocusEvent<HTMLDivElement>) => {
    onFocusProp?.(e);
    focusInBar.current = true;
    const from = e.relatedTarget as HTMLElement | null;
    // popups (a confirm bubble, the More menu) belong to the bar: not a place to go back to
    if (from && rootRef.current && !rootRef.current.contains(from) && !from.closest('[data-popup]')) cameFrom.current = from;
  };
  const onFocusOut = (e: FocusEvent<HTMLDivElement>) => {
    onBlurProp?.(e);
    const to = e.relatedTarget as HTMLElement | null;
    // focus going to a popup of the bar, or lost (to <body>), still counts as "in the bar"
    if (to && !rootRef.current?.contains(to) && !to.closest('[data-popup]')) focusInBar.current = false;
  };
  const focusBack = () => {
    const active = document.activeElement as HTMLElement | null;
    const inBar = !!active && !!rootRef.current?.contains(active);
    const lost = !active || active === document.body;
    if (!inBar && !(lost && focusInBar.current)) return;
    focusInBar.current = false;
    if (returnFocus === false) {
      if (inBar) active?.blur();
      return;
    }
    const target = canFocus(cameFrom.current) ? cameFrom.current : typeof returnFocus === 'function' ? returnFocus() : null;
    if (canFocus(target)) target.focus();
    else if (inBar) active?.blur();
  };
  const focusFirst = () => {
    const first = rootRef.current?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();
  };
  // what to focus after the next render: the Undo button after a clear, the first control after Undo
  const focusNext = useRef<'undo' | 'first' | null>(null);

  const wasOpen = useRef(open);
  useEffect(() => {
    const closed = wasOpen.current && !open;
    wasOpen.current = open;
    if (!closed) return;
    focusBack();
    // a confirm bubble may hand focus back to its (now hidden) button a moment later: check once more
    const t = setTimeout(() => {
      if (mounted.current && !wasOpen.current) focusBack();
    }, 120);
    return () => clearTimeout(t);
    // focusBack reads refs and the latest props only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!focusNext.current || !open) return;
    const what = focusNext.current;
    focusNext.current = null;
    if (what === 'undo') rootRef.current?.querySelector<HTMLElement>('[data-slot="selection-bar-undo"]')?.focus();
    else focusFirst();
  });

  // --- live announcements ---
  const visibleSelected = Math.max(0, count - hiddenCount);
  const onPageOnly = paged && pageSelected !== undefined && pageSelected === count && total !== undefined && count < total && hiddenCount === 0;
  const countText = onPageOnly ? locale.selectedOnPage(count) : total !== undefined && hiddenCount === 0 ? locale.selectedOf(count, total) : locale.selected(count);
  const hiddenText = hiddenCount > 0 ? locale.hidden(hiddenCount) : '';
  const fullText = hiddenText ? `${countText}, ${hiddenText}` : countText;
  const hadSelection = useRef(count > 0);
  useEffect(() => {
    if (count > 0) {
      hadSelection.current = true;
      setAnnounce(fullText);
    } else if (hadSelection.current) {
      hadSelection.current = false;
      setAnnounce(locale.cleared);
    }
  }, [count, fullText, locale.cleared]);
  // a new selection makes the last result old news
  useEffect(() => {
    setStatus(null);
  }, [count]);

  // --- floating bar: keep the focused element out from under it (WCAG 2.4.11) ---
  const [barHeight, setBarHeight] = useState(0);
  useLayoutEffect(() => {
    if (!bottom || !open) return;
    const el = rootRef.current;
    if (!el) return;
    const measure = () => setBarHeight(el.offsetHeight);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [bottom, open]);
  useEffect(() => {
    if (!bottom || !open) return;
    const html = document.documentElement;
    const before = html.style.scrollPaddingBottom;
    // the bar sits 1.5rem above the bottom; leave its height plus a gap free when the page scrolls to an element
    html.style.scrollPaddingBottom = `${barHeight + 40}px`;
    const onFocus = (e: Event) => {
      const t = e.target as HTMLElement | null;
      const bar = rootRef.current;
      if (!t || !bar || bar.contains(t) || typeof t.getBoundingClientRect !== 'function') return;
      const r = t.getBoundingClientRect();
      const b = bar.getBoundingClientRect();
      const covered = r.bottom > b.top && r.top < b.bottom && r.right > b.left && r.left < b.right;
      if (covered && b.height > 0) t.scrollIntoView?.({ block: 'center', inline: 'nearest' });
    };
    document.addEventListener('focusin', onFocus);
    return () => {
      document.removeEventListener('focusin', onFocus);
      html.style.scrollPaddingBottom = before;
    };
  }, [bottom, open, barHeight]);
  // room at the end of a page that scrolls as a whole, so its last rows can scroll up above the bar
  const [pageScrolls, setPageScrolls] = useState(false);
  useEffect(() => {
    if (!bottom || !open) return;
    const se = document.scrollingElement;
    setPageScrolls(!!se && se.scrollHeight > se.clientHeight);
  }, [bottom, open]);

  // --- narrow screens: extra plain actions go into "More" ---
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(NARROW);
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);

  // --- Alt+A: jump into the bar ---
  useEffect(() => {
    if (!shortcut || !open || undoing) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.defaultPrevented || !e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.code !== 'KeyA') return;
      if (isEditable(e.target) || rootRef.current?.contains(e.target as Node)) return;
      const first = rootRef.current?.querySelector<HTMLElement>(FOCUSABLE);
      if (!first) return;
      e.preventDefault();
      const active = document.activeElement as HTMLElement | null;
      if (active && active !== document.body) cameFrom.current = active;
      first.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [shortcut, open, undoing]);

  const clear = () => {
    if (!onClear || busyRef.current > 0) return;
    const inBar = !!rootRef.current?.contains(document.activeElement);
    onClear();
    setStatus(null);
    if (onRestore) {
      setUndo(true);
      if (inBar) focusNext.current = 'undo';
    }
  };
  const restore = () => {
    setUndo(false);
    focusNext.current = 'first';
    onRestore?.();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDownProp?.(e);
    if (e.defaultPrevented) return;
    if (e.key === 'Escape' && onClear && count > 0) {
      e.preventDefault();
      clear();
      return;
    }
    // arrow keys move between the bar's buttons (toolbar pattern); Tab still works as usual
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key) || isEditable(e.target)) return;
    const items = Array.from(rootRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    const i = items.indexOf(e.target as HTMLElement);
    if (i < 0 || !items.length) return;
    e.preventDefault();
    const rtl = getComputedStyle(e.currentTarget).direction === 'rtl';
    const step = (e.key === 'ArrowRight') !== rtl ? 1 : -1;
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : (i + step + items.length) % items.length;
    items[next]?.focus();
  };

  const run = (a: SelectionBarAction): void | SelectionBarResult | PromiseLike<unknown> => {
    if (busyRef.current > 0) return;
    setStatus(null);
    const report = (value: unknown) => {
      const r = selectionBarResult(value);
      if (r && mounted.current) setStatus({ text: locale.partial(r.ok, r.failed), failed: true, retry: a });
      if (r) setAnnounce(locale.partial(r.ok, r.failed));
    };
    let result: void | SelectionBarResult | PromiseLike<unknown>;
    try {
      result = a.onClick?.();
    } catch (err) {
      setStatus({ text: locale.failed, failed: true, retry: a });
      setAnnounce(locale.failed);
      throw err;
    }
    if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
      busyRef.current++;
      setBusy((b) => ({ ...b, [a.key]: true }));
      const done = () => {
        busyRef.current = Math.max(0, busyRef.current - 1);
        if (mounted.current) setBusy((b) => ({ ...b, [a.key]: false }));
      };
      (result as PromiseLike<unknown>).then(
        (value) => {
          done();
          report(value);
        },
        () => {
          done();
          if (!mounted.current) return;
          setStatus({ text: locale.failed, failed: true, retry: a });
          setAnnounce(locale.failed);
        }
      );
    } else report(result);
    return result;
  };

  const confirmOf = (a: SelectionBarAction): { title: ReactNode; description?: ReactNode; okText?: ReactNode } | null => {
    const c = a.confirm;
    if (c === undefined || c === null || c === false) return null;
    const affects = locale.affects(count);
    if (c === true) return typeof a.label === 'string' ? { title: locale.confirm(a.label, count) } : { title: affects };
    if (typeof c === 'function') return { title: (c as (n: number) => ReactNode)(count), description: affects };
    if (typeof c === 'object' && 'title' in (c as object)) {
      const o = c as { title: ReactNode; description?: ReactNode; okText?: ReactNode };
      return { ...o, description: o.description ?? affects };
    }
    return { title: c as ReactNode, description: affects };
  };

  const size = 'small';
  const button = (a: SelectionBarAction) => {
    const c = confirmOf(a);
    const b = (
      <Button
        key={a.key}
        size={size}
        type={a.type ?? (bottom ? 'text' : 'default')}
        danger={a.danger}
        icon={a.icon}
        disabled={a.disabled || (locked && !busy[a.key])}
        loading={busy[a.key]}
        aria-describedby={countId}
        onClick={c ? undefined : () => void run(a)}
        className={bottom && !a.type ? (a.danger ? 'text-red-300 hover:bg-white/10 hover:text-red-200' : 'text-white hover:bg-white/10 hover:text-white') : undefined}
      >
        {a.label}
      </Button>
    );
    if (!c) return b;
    return (
      <Popconfirm key={a.key} title={c.title} description={c.description} okText={c.okText ?? (typeof a.label === 'string' ? a.label : undefined) /* the button names the action, not "OK" */} okButtonProps={{ danger: a.danger }} onConfirm={() => run(a) as void | PromiseLike<unknown>} placement={bottom ? 'top' : 'bottom'}>
        {b}
      </Popconfirm>
    );
  };

  const { normal, danger } = orderSelectionActions(actions);
  // on narrow screens keep the first few plain actions (and every one with a confirm) as buttons
  let shown = normal;
  let more: SelectionBarAction[] = [];
  if (narrow && Number.isFinite(overflowAfter)) {
    const plain = normal.filter((a) => !a.confirm);
    if (plain.length > Math.max(0, overflowAfter) + 1) {
      const moved = new Set(plain.slice(Math.max(0, overflowAfter)));
      shown = normal.filter((a) => !moved.has(a));
      more = normal.filter((a) => moved.has(a));
    }
  }
  const moreMenu = more.length > 0 && (
    <Dropdown
      key="__more"
      trigger={['click']}
      menu={{
        items: more.map((a) => ({ key: a.key, label: a.label, icon: a.icon, disabled: a.disabled || locked })),
        onClick: ({ key }) => {
          const a = more.find((m) => m.key === key);
          if (a) void run(a);
        },
      }}
    >
      <Button size={size} type={bottom ? 'text' : 'default'} aria-describedby={countId} {...slot('more', bottom ? 'text-white hover:bg-white/10 hover:text-white' : undefined)}>
        {locale.more}
      </Button>
    </Dropdown>
  );

  const link = selectionBarLinkClass(placement);
  const showSelectAll = !undoing && onSelectAll && total !== undefined && visibleSelected < total;
  const bar = (
    <div
      ref={rootRef}
      role="toolbar"
      aria-label={locale.label}
      aria-hidden={open ? undefined : true}
      aria-keyshortcuts={shortcut && open ? 'Alt+A' : undefined}
      inert={!open || undefined}
      onKeyDown={onKeyDown}
      onFocus={onFocusIn}
      onBlur={onFocusOut}
      {...rest}
      {...slot('root', selectionBarRootClass(placement, open))}
    >
      {undoing ? (
        <>
          <span id={countId} {...slot('count', SELECTION_BAR_COUNT)}>
            {locale.cleared}
          </span>
          <button type="button" onClick={restore} {...slot('undo', link)}>
            {locale.undo}
          </button>
        </>
      ) : (
        <>
          <span id={countId} {...slot('count', SELECTION_BAR_COUNT)}>
            {countText}
          </span>
          {hiddenCount > 0 && <span {...slot('hidden', selectionBarHiddenClass(placement))}>{hiddenText}</span>}
          {showSelectAll && (
            <button type="button" disabled={locked} onClick={onSelectAll} {...slot('selectAll', link)}>
              {paged ? locale.selectAllPages(total) : locale.selectAll(total)}
            </button>
          )}
          {status && (
            <span {...slot('status', selectionBarStatusClass(placement, status.failed))}>
              {status.text}{' '}
              <button type="button" disabled={locked} onClick={() => void run(actions?.find((x) => x.key === status.retry.key) ?? status.retry)} className={link}>
                {locale.retry}
              </button>
            </span>
          )}
          {extra}
          <div {...slot('actions', SELECTION_BAR_ACTIONS)}>
            {shown.map(button)}
            {moreMenu}
            {children}
            {danger.length > 0 && (shown.length > 0 || more.length > 0 || children) && <span role="separator" aria-orientation="vertical" className={SELECTION_BAR_SEPARATOR} />}
            {danger.map(button)}
            {onClear && (
              <button type="button" disabled={locked} onClick={clear} aria-describedby={countId} {...slot('clear', link + ' ms-1')}>
                {locale.clear}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
  const live = (
    <span role="status" aria-live="polite" aria-atomic="true" {...slot('live', SELECTION_BAR_LIVE)}>
      {announce}
    </span>
  );
  // the floating bar goes to <body> so a parent's overflow or transform cannot clip or move it
  if (bottom && typeof document !== 'undefined') {
    return createPortal(
      <div data-popup="">
        {bar}
        {live}
        {open && pageScrolls && barHeight > 0 && <div aria-hidden="true" style={{ height: barHeight + 24 }} />}
      </div>,
      document.body
    );
  }
  return (
    <>
      {bar}
      {live}
    </>
  );
}
