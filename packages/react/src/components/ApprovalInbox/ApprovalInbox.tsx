import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useNow } from '../../lib/useNow.ts';
import { Check, Search, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import Alert from '../Alert/Alert.tsx';
import Button from '../Button/Button.tsx';
import Checkbox from '../Checkbox/Checkbox.tsx';
import Empty from '../Empty/Empty.tsx';
import Input from '../Input/Input.tsx';
import Modal from '../Modal/Modal.tsx';
import ReasonModal from '../ReasonModal/ReasonModal.tsx';
import SlaBadge from '../SlaBadge/SlaBadge.tsx';
import Tabs from '../Tabs/Tabs.tsx';
import Tag from '../Tag/Tag.tsx';
import Tooltip from '../Tooltip/Tooltip.tsx';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { formatAmount } from '@klaveriuzent/essential-ui-core/BudgetMeter/amount.js';
import { countTabs, filterInbox, isUrgent, selectionState, toggleAll } from '@klaveriuzent/essential-ui-core/ApprovalInbox/inboxUtils.js';
import type { HTMLAttributes, KeyboardEvent, MouseEvent, ReactNode } from 'react';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { InboxTab } from '@klaveriuzent/essential-ui-core/ApprovalInbox/inboxUtils.js';

export type { InboxTab };

/** Parts of an ApprovalInbox (classNames / styles keys; data-slot="approval-inbox-<part>"). */
export type ApprovalInboxPart =
  | 'root'
  | 'delegation'
  | 'tabs'
  | 'count'
  | 'search'
  | 'toolbar'
  | 'list'
  | 'item'
  | 'item-check'
  | 'item-body'
  | 'item-title'
  | 'item-meta'
  | 'amount'
  | 'sla'
  | 'actions'
  | 'action'
  | 'empty'
  | 'notice'
  | 'item-error'
  | 'shortcuts';

/** One document waiting for approval. Other fields of your own pass through to callbacks. */
export interface ApprovalInboxItem {
  /** Unique key */
  key: string | number;
  /** Document number, e.g. PR-2024-0012 */
  number: string;
  /** Document type, shown before the number, e.g. PR */
  type?: string;
  /** Short description */
  title?: string;
  /** Who submitted it */
  requester?: string;
  /** Amount, formatted with formatter or the ConfigProvider number format */
  amount?: number | null;
  /** When it was submitted (start of the time-left badge) */
  submittedAt?: Date | number | string;
  /** Approval deadline; within 24 hours (or past) = urgent */
  deadline?: Date | number | string | null;
  /** Marked urgent */
  urgent?: boolean;
  /** Name of the person who delegated it to the user (shows in the Delegated tab) */
  delegatedFrom?: string;
}

/** What onApprove / onReject may return (or resolve to): the documents that could not be processed, each with why. */
export interface ApprovalInboxResult<K = string | number> {
  /** Documents that failed; the others count as done */
  failed?: Array<{ key: K; message?: ReactNode }>;
}

/** The out-of-office banner. */
export interface ApprovalInboxDelegation {
  /** Who gets new approvals */
  to: string;
  /** Until when, as text */
  until?: string;
  /** Shows an "End delegation" button */
  onEnd?: () => void;
}

/** What itemRender gets besides the item. */
export interface ApprovalInboxItemActions {
  /** Approve this document */
  approve: () => void;
  /** Open the reject dialog for this document */
  reject: () => void;
  /** Same as a click on the row (onOpen) */
  open: () => void;
  /** Toggle the selection of this row */
  toggle: () => void;
  /** The row is selected */
  selected: boolean;
  /** The document is urgent */
  urgent: boolean;
  /** An approve / reject callback is running */
  busy: boolean;
  /** The formatted amount (undefined without an amount) */
  amount: string | undefined;
  /** The built-in selection checkbox, to reuse */
  checkbox: ReactNode;
  /** The built-in approve / reject buttons, to reuse */
  buttons: ReactNode;
  /** Why the last approve / reject of this document failed (undefined when it did not) */
  error?: ReactNode;
}

/** The locale prop: list texts, plus sla (SlaBadge texts) and reasonModal (reject dialog texts). */
export type ApprovalInboxLocale = Omit<ComponentLocaleProp<'ApprovalInbox'>, 'sla' | 'reasonModal'> & {
  /** Texts of the time-left badges (SlaBadge locale) */
  sla?: ComponentLocaleProp<'SlaBadge'>;
  /** Texts inside the reject dialog (ReasonModal locale) */
  reasonModal?: ComponentLocaleProp<'ReasonModal'>;
};

export interface ApprovalInboxProps<T extends ApprovalInboxItem = ApprovalInboxItem>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>,
    PartProps<ApprovalInboxPart> {
  /** Documents. urgent or a deadline within 24 hours = urgent; delegatedFrom = delegated. @default [] */
  items?: T[];
  /** Approve one or more documents; may return a Promise (loading button). Throw / reject when it fails; return { failed: [{ key, message }] } when only some failed */
  onApprove?: { f(keys: Array<T['key']>): void | ApprovalInboxResult<T['key']> | Promise<unknown> }['f'];
  /** Reject with the reason from the dialog. Throw / reject when it fails (the dialog stays open); return { failed: [{ key, message }] } when only some failed */
  onReject?: { f(keys: Array<T['key']>, reason: string, detail: { reasons: string[]; note: string }): void | ApprovalInboxResult<T['key']> | Promise<unknown> }['f'];
  /** Takes an approval back; when given, the "approved" message gets an Undo button. Throw / reject when it fails */
  onUndo?: { f(keys: Array<T['key']>): void | Promise<unknown> }['f'];
  /** The documents are loading: placeholder rows show instead of the list. @default false */
  loading?: boolean;
  /** Loading failed: shows this message (true = the built-in text) instead of the list */
  error?: ReactNode;
  /** With error: shows a Try again button */
  onRetry?: () => void;
  /** Click or Enter on a row */
  onOpen?: { f(item: T): void }['f'];
  /** Quick reasons in the reject dialog. @default [] */
  rejectReasons?: string[];
  /** Shows the out-of-office banner with the delegate */
  delegation?: ApprovalInboxDelegation;
  /** Amount format */
  formatter?: { f(value: number, item: T): string }['f'];
  /** Search box. @default true */
  searchable?: boolean;
  /** First tab. @default 'all' */
  defaultTab?: InboxTab;
  /** The list scrolls inside this height */
  maxHeight?: number | string;
  /** List texts, plus sla (SlaBadge texts) and reasonModal (reject dialog texts) */
  locale?: ApprovalInboxLocale;
  /** Draw the content of one row yourself; selection, arrow keys and Enter keep working. actions holds approve / reject / open / toggle, the row state, the formatted amount, and the built-in checkbox and buttons to reuse */
  itemRender?: { f(item: T, actions: ApprovalInboxItemActions): ReactNode }['f'];
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, Search, X };

// undo keeps the document numbers: the rows may have left the list by the time Undo is clicked
type Notice = { tone: 'success' | 'error'; text: ReactNode; undo?: { keys: Array<string | number>; label: string }; retry?: () => void };

/** Width of the tab bar (px) under which the search box moves to its own line. */
const NARROW = 480;

/** How long (ms) clicks on row buttons are dropped after a row left the list. */
const ROW_LEFT_MS = 500;

const DEFAULT_LOCALE = {
  tabs: { all: 'All', urgent: 'Urgent', delegated: 'Delegated' },
  search: 'Search number, title, requester',
  selectAll: 'Select all',
  selectOne: (number) => `Select ${number}`,
  selected: (n) => `${n} selected`,
  clear: 'Clear',
  approve: 'Approve',
  reject: 'Reject',
  approveOne: (number) => `Approve ${number}`,
  rejectOne: (number) => `Reject ${number}`,
  rejectTitle: (n) => (n === 1 ? 'Reject this document?' : `Reject ${n} documents?`),
  rejectDescription: 'The requesters get your reason.',
  urgent: 'Urgent',
  from: (name) => `from ${name}`,
  by: (name) => `by ${name}`,
  empty: 'All done: nothing is waiting for your approval',
  emptyUrgent: 'All done: nothing urgent is waiting',
  emptyDelegated: 'Nothing has been delegated to you',
  emptySearch: 'No documents match the search',
  emptySearchFor: (query) => `No documents match "${query}"`,
  clearSearch: 'Clear search',
  approveTitle: (n) => `Approve ${n} documents?`,
  total: 'Total',
  cancel: 'Cancel',
  approved: (label, n) => (n === 1 ? `${label} approved` : `${n} documents approved`),
  rejected: (label, n) => (n === 1 ? `${label} rejected` : `${n} documents rejected`),
  approveFailed: (n) => (n === 1 ? 'The document could not be approved.' : `${n} documents could not be approved.`),
  rejectFailed: (n) => (n === 1 ? 'The document could not be rejected. Your reason is kept.' : `${n} documents could not be rejected. Your reason is kept.`),
  partlyFailed: (done, failed) => `${done} done, ${failed} failed. The failed ones stay selected.`,
  undo: 'Undo',
  undone: (label, n) => (n === 1 ? `${label} is waiting for approval again` : `${n} documents are waiting for approval again`),
  undoFailed: 'The approval could not be taken back.',
  retry: 'Try again',
  dismiss: 'Close message',
  loading: 'Loading documents',
  loadFailed: 'The documents could not be loaded.',
  shortcuts: 'Keys: A approve, R reject, Space select, Enter open',
  delegationTitle: 'You are out of office',
  delegationText: (to, until) => `New approvals go to ${to}${until ? ` until ${until}` : ''}.`,
  endDelegation: 'End delegation',
  list: 'Documents waiting for approval',
  sla: undefined, // texts for the time-left badges (SlaBadge locale); undefined = SlaBadge's own
  reasonModal: undefined, // texts inside the reject dialog (ReasonModal locale)
} satisfies ComponentLocale<'ApprovalInbox'>;

const TAB_KEYS: InboxTab[] = ['all', 'urgent', 'delegated'];

/**
 * Documents waiting for the user's approval: tabs (all, urgent, delegated) with counts, search,
 * selection with bulk approve / reject (reject asks for a reason), the time left per document, and
 * a banner while the user has delegated approvals.
 *
 * Keyboard: arrow up / down move between rows, Space selects, Enter opens, A approves, R rejects, Home / End jump;
 * Tab reaches the approve / reject buttons of the current row. The keys are listed in the toolbar.
 *
 * One document is approved at once, then a message says so (with Undo when onUndo is given). Approving several
 * asks first, with their count, total amount and numbers. Bulk actions only touch the documents visible in the
 * current tab and search. When a callback fails the message offers Try again and the selection stays; when only
 * some fail ({ failed: [{ key, message }] }), the others leave and the failed rows stay selected with the reason.
 * After rows leave, the focus moves to the next row (or the empty state).
 *
 * @param {{ key, number, type?, title?, requester?, amount?, submittedAt?, deadline?, urgent?, delegatedFrom? }[]} items
 * @param {(keys: string[]) => void|{failed}|Promise} onApprove
 * @param {(keys: string[], reason: string, detail) => void|{failed}|Promise} onReject   on failure the dialog stays open
 * @param {(keys: string[]) => void|Promise} onUndo   takes an approval back; adds Undo to the "approved" message
 * @param {boolean} loading                       placeholder rows instead of the list
 * @param {React.ReactNode} error                 load error shown instead of the list (true = built-in text)
 * @param {() => void} onRetry                    with error: a Try again button
 * @param {(item) => void} onOpen                 click / Enter on a row
 * @param {string[]} rejectReasons                quick reasons in the reject dialog
 * @param {{ to, until?, onEnd? }} delegation      shows the out-of-office banner
 * @param {(value, item) => string} formatter     amount format
 * @param {boolean} searchable                    default true
 * @param {string} defaultTab                     'all' | 'urgent' | 'delegated'
 * @param {number|string} maxHeight               scroll the list inside this height
 * @param {object} locale                       incl. sla / reasonModal: texts passed to the time-left badges
 *                                               and to the reject dialog
 * @param {(item, actions) => ReactNode} itemRender   own content of a row; the row keeps selection and keyboard
 *        handling. actions: { approve(), reject(), open(), toggle(), selected, urgent, busy, amount (formatted),
 *        checkbox, buttons } (checkbox / buttons are the built-in nodes, to reuse)
 * @param {object} classNames / styles   class / style per part: root, delegation, tabs, count, search, toolbar, list,
 *        item, item-check, item-body, item-title, item-meta, item-error, amount, sla, actions, action, empty, notice, shortcuts
 *        (parts carry data-slot="approval-inbox-<part>")
 * Defaults for every ApprovalInbox can come from <ConfigProvider components={{ ApprovalInbox: {...} }}>.
 */
export default function ApprovalInbox<T extends ApprovalInboxItem = ApprovalInboxItem>(props: ApprovalInboxProps<T>) {
  const {
  items = [],
  onApprove,
  onReject,
  onUndo,
  onOpen,
  rejectReasons = [],
  delegation,
  formatter,
  searchable = true,
  defaultTab = 'all',
  maxHeight,
  loading = false,
  error,
  onRetry,
  itemRender,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  ...rest
  } = useComponentProps('ApprovalInbox', props);
  const slot = slots('approval-inbox', { className, style, classNames, styles });
  const { Check, Search, X } = useIcons(ICONS);
  const locale = useComponentLocale('ApprovalInbox', DEFAULT_LOCALE, localeProp);
  const fmtLocale = useFormatLocale();
  const money = (v: number, item: T | undefined): string => (formatter && item ? formatter(v, item) : formatAmount(v, fmtLocale));
  type Key = T['key'];
  const [tab, setTab] = useState<InboxTab>(defaultTab);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Key[]>([]);
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null); // 'approve' | 'reject' while a callback runs
  const [rejecting, setRejecting] = useState<Key[] | null>(null); // keys waiting for a reason
  const [approving, setApproving] = useState<Key[] | null>(null); // keys waiting for the bulk approve confirmation
  const [rejectError, setRejectError] = useState<ReactNode>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [rowErrors, setRowErrors] = useState<Partial<Record<string | number, ReactNode>>>({});
  const [focusKey, setFocusKey] = useState<Key | null>(null);
  const rowRefs = useRef<Partial<Record<string | number, HTMLLIElement | null>>>({});
  const emptyRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  // a narrow inbox (a phone, or a side panel on a wide screen): the search box gets a line of its own above the tabs,
  // which would have no room beside it
  const [narrow, setNarrow] = useState(false);
  useLayoutEffect(() => {
    const bar = searchRef.current?.closest<HTMLElement>('[data-slot="tabs-nav"]');
    if (!bar) return;
    const measure = () => setNarrow(bar.offsetWidth > 0 && bar.offsetWidth < NARROW);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(bar);
    return () => ro.disconnect();
  }, [searchable]);
  const baseId = useId();
  const approveDialogId = `${baseId}-approve`;
  const rejectDialogId = `${baseId}-reject`;
  // no state updates after unmount (a callback may settle later)
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  // checked again every minute, so the Urgent tab and the row tags keep up with the SLA badges while the page stays open
  const now = useNow(60000);
  const counts = useMemo(() => countTabs(items, now), [items, now]);
  const visible = useMemo(() => filterInbox(items, { tab, query, now }), [items, tab, query, now]);
  const visibleKeys = visible.map((i) => i.key);
  const selState = selectionState(selected, visibleKeys);
  // bulk actions only ever touch documents that are visible now (not ones selected in another tab or search)
  const chosen = visibleKeys.filter((k) => selected.includes(k));
  const numbers = (keys: Key[]) => itemsRef.current.filter((i) => keys.includes(i.key)).map((i) => i.number);
  const label = (keys: Key[]) => numbers(keys).join(', ');

  // where the focus goes once handled rows have left the list: the row now at that place, or the empty state
  const pendingFocus = useRef<{ keys: Key[]; index: number } | null>(null);
  const [focusTick, setFocusTick] = useState(0);
  const visibleSig = visibleKeys.join('\u0000');
  useEffect(() => {
    const p = pendingFocus.current;
    if (!p || approving || rejecting || typeof document === 'undefined') return;
    if (p.keys.some((k) => visibleKeys.includes(k))) return; // the rows have not left yet
    pendingFocus.current = null;
    const active = document.activeElement as HTMLElement | null;
    const lost = !active || active === document.body || !active.isConnected || !!active.closest(`[id="${approveDialogId}"], [id="${rejectDialogId}"]`);
    if (!lost) return; // the user has moved on: leave the focus alone
    const k = visibleKeys[Math.min(p.index, visibleKeys.length - 1)];
    if (k !== undefined) {
      setFocusKey(k);
      rowRefs.current[k]?.focus({ preventScroll: false });
    } else emptyRef.current?.focus();
  }, [visibleSig, approving, rejecting, focusTick]); // eslint-disable-line react-hooks/exhaustive-deps

  const failedOf = (res: unknown, keys: Key[]): Array<{ key: Key; message?: ReactNode }> => {
    const failed = res && typeof res === 'object' && Array.isArray((res as ApprovalInboxResult<Key>).failed) ? (res as ApprovalInboxResult<Key>).failed! : [];
    return failed.filter((f) => f && keys.includes(f.key));
  };

  /** Runs a callback for keys: 'ok' (all went through), 'partial' (some failed) or 'failed' (it threw). */
  const perform = async (kind: 'approve' | 'reject', keys: Key[], call: () => unknown): Promise<'ok' | 'partial' | 'failed'> => {
    if (!keys.length) return 'ok';
    const index = Math.max(0, visibleKeys.findIndex((k) => keys.includes(k)));
    setBusy(kind);
    let res: unknown;
    try {
      res = await call();
    } catch {
      if (!alive.current) return 'failed';
      setBusy(null);
      if (kind === 'reject') setRejectError(locale.rejectFailed(keys.length));
      else setNotice({ tone: 'error', text: locale.approveFailed(keys.length), retry: () => approveNow(keys) });
      return 'failed';
    }
    if (!alive.current) return 'ok';
    setBusy(null);
    const failed = failedOf(res, keys);
    const failedKeys = failed.map((f) => f.key);
    const done = keys.filter((k) => !failedKeys.includes(k));
    const doneLabel = label(done);
    // done ones leave the selection; failed ones stay selected, each with its reason
    setSelected((s) => [...s.filter((k) => !keys.includes(k)), ...failedKeys]);
    setRowErrors((e) => {
      const next = { ...e };
      keys.forEach((k) => delete next[k]);
      failed.forEach((f) => {
        next[f.key] = f.message ?? (kind === 'approve' ? locale.approveFailed(1) : locale.rejectFailed(1));
      });
      return next;
    });
    if (failed.length) {
      setNotice({
        tone: 'error',
        text: locale.partlyFailed(done.length, failed.length),
        retry: kind === 'approve' ? () => approveNow(failedKeys) : () => setRejecting(failedKeys),
      });
    } else {
      setNotice({
        tone: 'success',
        text: kind === 'approve' ? locale.approved(doneLabel, done.length) : locale.rejected(doneLabel, done.length),
        undo: kind === 'approve' && onUndo ? { keys: done, label: doneLabel } : undefined,
      });
    }
    if (done.length) {
      leftAt.current = Date.now();
      pendingFocus.current = { keys: done, index };
      setFocusTick((t) => t + 1);
    }
    return failed.length ? 'partial' : 'ok';
  };

  // a row just left and the next one moved under the pointer: a mouse or touch click meant for the row before is dropped
  // (keys act on the focused row, so they are not held back)
  const leftAt = useRef(0);
  const tooSoon = (e: MouseEvent) => e.detail > 0 && Date.now() - leftAt.current < ROW_LEFT_MS;

  const approveNow = (keys: Key[]) => {
    const present = keys.filter((k) => itemsRef.current.some((i) => i.key === k));
    if (busy || !present.length) return Promise.resolve('ok' as const);
    return perform('approve', present, () => onApprove?.(present));
  };
  // the bulk approve dialog has opened: the safe button takes the focus (after the Modal has focused its panel)
  useEffect(() => {
    if (approving && typeof document !== 'undefined') document.getElementById(approveDialogId)?.querySelector<HTMLElement>('[data-approve-cancel]')?.focus({ preventScroll: true });
  }, [approving, approveDialogId]);
  const confirmApprove = async () => {
    const keys = approving ?? [];
    await approveNow(keys);
    if (alive.current) setApproving(null);
  };
  const openReject = (keys: Key[]) => {
    if (busy || !keys.length) return;
    setRejectError(null);
    setRejecting(keys);
  };
  const confirmReject = async (reason: string, detail: { reasons: string[]; note: string }) => {
    const keys = rejecting ?? [];
    setRejectError(null);
    const outcome = await perform('reject', keys, () => onReject?.(keys, reason, detail));
    // on failure the dialog stays open with the reason kept; a partial result closes it (failed rows say why)
    if (alive.current && outcome !== 'failed') setRejecting(null);
  };
  const undoing = useRef(false); // a second click while Undo runs does nothing
  const undo = async ({ keys, label: text }: { keys: Key[]; label: string }) => {
    if (undoing.current) return;
    undoing.current = true;
    try {
      await onUndo?.(keys);
      if (alive.current) setNotice({ tone: 'success', text: locale.undone(text, keys.length) });
    } catch {
      if (alive.current) setNotice({ tone: 'error', text: locale.undoFailed, retry: () => undo({ keys, label: text }) });
    } finally {
      undoing.current = false;
    }
  };

  const toggle = (key: Key) => setSelected((s) => (s.includes(key) ? s.filter((k) => k !== key) : [...s, key]));
  const focusRow = (key: Key) => {
    setFocusKey(key);
    rowRefs.current[key]?.focus();
  };
  const onRowKey = (e: KeyboardEvent<HTMLLIElement>, item: T, index: number) => {
    if (e.target !== e.currentTarget) return; // keys inside the row's own buttons
    const go = (i: number) => {
      e.preventDefault();
      const k = visibleKeys[Math.max(0, Math.min(visibleKeys.length - 1, i))];
      if (k !== undefined) focusRow(k);
    };
    const plain = !e.ctrlKey && !e.metaKey && !e.altKey;
    if (e.key === 'ArrowDown') go(index + 1);
    else if (e.key === 'ArrowUp') go(index - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(visibleKeys.length - 1);
    else if (e.key === ' ') {
      e.preventDefault();
      toggle(item.key);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      onOpen?.(item);
    } else if (plain && (e.key === 'a' || e.key === 'A')) {
      e.preventDefault();
      approveNow([item.key]);
    } else if (plain && (e.key === 'r' || e.key === 'R')) {
      e.preventDefault();
      openReject([item.key]);
    }
  };
  // the roving tab stop: the focused row, else the first one
  const tabStop = focusKey !== null && visibleKeys.includes(focusKey) ? focusKey : visibleKeys[0];

  const iconButton =
    'flex size-8 cursor-pointer items-center justify-center rounded-md transition-colors pointer-coarse:size-11 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40';

  const row = (item: T, index: number) => {
    const isSel = selected.includes(item.key);
    const urgent = isUrgent(item, now);
    const rowError = rowErrors[item.key];
    const errorId = `${baseId}-err-${index}`;
    // the row's buttons are in the Tab order only on the row that holds the tab stop
    const inTab = item.key === tabStop ? 0 : -1;
    const checkbox = (
      // the whole left cell toggles the selection
      <div {...slot('item-check', 'flex shrink-0')}>
        <Checkbox className="h-full px-3 sm:px-4" checked={isSel} onChange={() => toggle(item.key)} aria-label={locale.selectOne(item.number)} tabIndex={-1} />
      </div>
    );
    const buttons = (
      <div {...slot('actions', 'flex shrink-0 items-center gap-1 pr-3 sm:pr-4 pointer-coarse:gap-0')}>
        <Tooltip title={locale.approveOne(item.number)}>
          <button
            type="button"
            tabIndex={inTab}
            aria-label={locale.approveOne(item.number)}
            aria-keyshortcuts="A"
            disabled={!!busy}
            onClick={(e) => !tooSoon(e) && approveNow([item.key])}
            {...slot('action', cx(iconButton, 'text-success hover:bg-success/10 dark:text-success-light'))}
          >
            <Check className="size-4" />
          </button>
        </Tooltip>
        <Tooltip title={locale.rejectOne(item.number)}>
          <button
            type="button"
            tabIndex={inTab}
            aria-label={locale.rejectOne(item.number)}
            aria-keyshortcuts="R"
            disabled={!!busy}
            onClick={(e) => !tooSoon(e) && openReject([item.key])}
            {...slot('action', cx(iconButton, 'text-danger hover:bg-danger/10 dark:text-danger-light'))}
          >
            <X className="size-4" />
          </button>
        </Tooltip>
      </div>
    );
    const errorNode = rowError ? (
      <div id={errorId} {...slot('item-error', 'mt-0.5 text-sm text-danger dark:text-danger-light')}>
        {rowError}
      </div>
    ) : null;
    return (
      <li
        key={item.key}
        ref={(el) => {
          rowRefs.current[item.key] = el;
        }}
        tabIndex={item.key === tabStop ? 0 : -1}
        aria-label={[item.type, item.number, item.title].filter(Boolean).join(' ')}
        aria-describedby={rowError ? errorId : undefined}
        aria-keyshortcuts="A R"
        onKeyDown={(e) => onRowKey(e, item, index)}
        onFocus={(e) => e.target === e.currentTarget && setFocusKey(item.key)}
        {...slot(
          'item',
          cx(
            'group/row flex items-stretch border-b border-line outline-none last:border-b-0 focus-visible:bg-primary/[0.06] focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-inset dark:border-line-dark',
            isSel ? 'bg-primary/[0.06]' : 'hover:bg-black/[0.025] dark:hover:bg-white/[0.04]'
          )
        )}
      >
        {itemRender ? (
          itemRender(item, {
            approve: () => {
              approveNow([item.key]);
            },
            reject: () => openReject([item.key]),
            open: () => onOpen?.(item),
            toggle: () => toggle(item.key),
            selected: isSel,
            urgent,
            busy: !!busy,
            amount: item.amount != null ? money(item.amount, item) : undefined,
            checkbox,
            buttons,
            error: rowError ?? undefined,
          })
        ) : (
          <>
            {checkbox}
            {/* a click target for the mouse; the keyboard opens the row with Enter */}
            <div onClick={() => onOpen?.(item)} {...slot('item-body', 'flex min-w-0 flex-1 cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 py-3 pr-2')}>
              <div className="min-w-0 flex-1 basis-56">
                <div {...slot('item-title', 'flex flex-wrap items-center gap-x-2 gap-y-0.5')}>
                  {item.type && <span className="text-xs font-medium text-ink/65 uppercase dark:text-ink-dark/65">{item.type}</span>}
                  <span className="font-medium">{item.number}</span>
                  {urgent && <Tag color="error">{locale.urgent}</Tag>}
                  {item.delegatedFrom && <Tag color="processing">{locale.from(item.delegatedFrom)}</Tag>}
                </div>
                <div {...slot('item-meta', 'truncate text-sm text-ink/70 dark:text-ink-dark/70')}>
                  {item.title}
                  {item.requester && <span className="text-ink/65 dark:text-ink-dark/65"> · {locale.by(item.requester)}</span>}
                </div>
                {errorNode}
              </div>
              {item.amount != null && <div {...slot('amount', 'font-medium whitespace-nowrap tabular-nums')}>{money(item.amount, item)}</div>}
              {item.deadline && (
                <div {...slot('sla', 'w-32 shrink-0')}>
                  <SlaBadge deadline={item.deadline} start={item.submittedAt} variant="text" locale={locale.sla} />
                </div>
              )}
            </div>
            {buttons}
          </>
        )}
      </li>
    );
  };

  const emptyText = query.trim() ? locale.emptySearchFor(query.trim()) : tab === 'urgent' ? locale.emptyUrgent : tab === 'delegated' ? locale.emptyDelegated : locale.empty;
  const clearSearch = () => {
    setQuery('');
    searchRef.current?.querySelector('input')?.focus();
  };

  let body: ReactNode;
  if (loading) {
    body = (
      <div role="status" aria-busy="true" aria-label={locale.loading} {...slot('list', '', maxHeight ? { maxHeight } : undefined)}>
        {[0, 1, 2].map((i) => (
          <div key={i} aria-hidden="true" className="flex items-center gap-4 border-b border-line px-4 py-3 last:border-b-0 dark:border-line-dark">
            <div className="size-4 shrink-0 animate-pulse rounded bg-black/[0.08] dark:bg-white/12" />
            <div className="grid flex-1 gap-2">
              <div className="h-3.5 w-1/3 animate-pulse rounded bg-black/[0.08] dark:bg-white/12" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-black/[0.06] dark:bg-white/10" />
            </div>
          </div>
        ))}
      </div>
    );
  } else if (error) {
    body = (
      <div className="p-3 sm:p-4">
        <Alert
          type="error"
          showIcon
          message={error === true ? locale.loadFailed : error}
          action={
            onRetry && (
              <Button size="small" onClick={onRetry}>
                {locale.retry}
              </Button>
            )
          }
        />
      </div>
    );
  } else if (visible.length) {
    body = (
      <ul aria-label={locale.list} {...slot('list', 'overflow-y-auto', maxHeight ? { maxHeight } : undefined)}>
        {visible.map(row)}
      </ul>
    );
  } else {
    body = (
      <div ref={emptyRef} tabIndex={-1} {...slot('empty', 'py-10 outline-none')}>
        <Empty description={emptyText}>
          {query.trim() ? (
            <Button size="small" onClick={clearSearch}>
              {locale.clearSearch}
            </Button>
          ) : null}
        </Empty>
      </div>
    );
  }

  const list = (
    <div className="overflow-hidden rounded-lg border border-line bg-surface dark:border-line-dark dark:bg-surface-dark">
      <div {...slot('toolbar', 'flex min-h-12 flex-wrap items-center gap-3 border-b border-line bg-page px-3 py-2 sm:px-4 dark:border-line-dark dark:bg-page-dark')}>
        <Checkbox
          checked={selState === 'all'}
          indeterminate={selState === 'some'}
          disabled={!visible.length || loading || !!error}
          onChange={() => setSelected((s) => toggleAll(s, visibleKeys))}
          aria-label={locale.selectAll}
        />
        {chosen.length > 0 ? (
          <>
            <span className="text-sm font-medium" aria-live="polite">
              {locale.selected(chosen.length)}
            </span>
            <Button size="small" type="primary" icon={<Check />} loading={busy === 'approve'} disabled={!!busy} onClick={() => setApproving(chosen)}>
              {locale.approve}
            </Button>
            <Button size="small" danger icon={<X />} disabled={!!busy} onClick={() => openReject(chosen)}>
              {locale.reject}
            </Button>
            <Button size="small" type="text" onClick={() => setSelected([])}>
              {locale.clear}
            </Button>
          </>
        ) : (
          <span className="text-sm text-ink/65 dark:text-ink-dark/65">{locale.selectAll}</span>
        )}
        {visible.length > 0 && !loading && !error && (
          <span {...slot('shortcuts', 'ml-auto hidden text-xs text-ink/65 sm:inline dark:text-ink-dark/65')}>{locale.shortcuts}</span>
        )}
      </div>
      {/* results of approve / reject: always in the page, so screen readers announce each new message */}
      <div role="status" aria-live="polite" aria-atomic="true">
        {notice && (
          <div
            {...slot(
              'notice',
              cx(
                'flex flex-wrap items-center gap-2 border-b px-3 py-2 text-sm sm:px-4',
                notice.tone === 'error'
                  ? 'border-danger/30 bg-danger/[0.06] text-danger dark:text-danger-light'
                  : 'border-success/30 bg-success/[0.06] text-ink dark:text-ink-dark'
              )
            )}
          >
            <span className="min-w-0 flex-1">{notice.text}</span>
            {notice.undo && (
              <Button size="small" onClick={() => undo(notice.undo as { keys: Key[]; label: string })}>
                {locale.undo}
              </Button>
            )}
            {notice.retry && (
              <Button size="small" disabled={!!busy} onClick={notice.retry}>
                {locale.retry}
              </Button>
            )}
            <Button size="small" type="text" icon={<X />} aria-label={locale.dismiss} onClick={() => setNotice(null)} />
          </div>
        )}
      </div>
      {body}
    </div>
  );

  const tabItems = TAB_KEYS.map((key) => ({
    key,
    label: (
      <span className="inline-flex items-center gap-1.5">
        {locale.tabs[key]}
        <span {...slot('count', 'rounded-full bg-black/[0.07] px-1.5 text-xs text-ink/75 tabular-nums dark:bg-white/12 dark:text-ink-dark/75')}>{counts[key]}</span>
      </span>
    ),
    children: key === tab ? list : null,
  }));

  const rejectingItems = rejecting ? items.filter((i) => rejecting.includes(i.key)) : [];
  const approvingItems = approving ? items.filter((i) => approving.includes(i.key)) : [];
  const approvingTotal = approvingItems.reduce((sum, i) => sum + (typeof i.amount === 'number' && Number.isFinite(i.amount) ? i.amount : 0), 0);
  const approvingHasAmount = approvingItems.some((i) => typeof i.amount === 'number');

  return (
    <div {...rest} {...slot('root', 'grid grid-cols-1 gap-3 text-ink dark:text-ink-dark')}>
      {delegation && (
        <Alert
          className={slot.cls('delegation')}
          style={slot.sty('delegation')}
          type="warning"
          message={locale.delegationTitle}
          description={locale.delegationText(delegation.to, delegation.until)}
          action={
            delegation.onEnd && (
              <Button size="small" onClick={delegation.onEnd}>
                {locale.endDelegation}
              </Button>
            )
          }
        />
      )}
      <Tabs
        className={slot.cls('tabs')}
        style={slot.sty('tabs')}
        type="line"
        items={tabItems}
        activeKey={tab}
        onChange={(k) => setTab(k as InboxTab) /* the tab keys are TAB_KEYS */}
        destroyOnHidden
        classNames={searchable && narrow ? { nav: 'flex-wrap', extra: 'order-first w-full pb-2 pl-0' } : undefined}
        tabBarExtraContent={
          searchable ? (
            <div ref={searchRef}>
              <Input
                size="small"
                allowClear
                prefix={<Search className="size-3.5" />}
                placeholder={locale.search}
                aria-label={locale.search}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className={slot.cls('search', narrow ? 'w-full' : 'w-56')}
                style={slot.sty('search')}
              />
            </div>
          ) : undefined
        }
      />
      <Modal
        id={approveDialogId}
        open={!!approving}
        width={440}
        title={locale.approveTitle(approvingItems.length)}
        onCancel={() => !busy && setApproving(null)}
        maskClosable={false}
        footer={
          <>
            {/* the safe button comes first and has the focus when the dialog opens */}
            <Button data-approve-cancel="" disabled={!!busy} onClick={() => setApproving(null)}>
              {locale.cancel}
            </Button>
            <Button type="primary" icon={<Check />} loading={busy === 'approve'} onClick={confirmApprove}>
              {locale.approve}
            </Button>
          </>
        }
        destroyOnHidden
      >
        {approvingHasAmount && (
          <p className="mb-2 text-sm">
            {locale.total}: <strong className="tabular-nums">{money(approvingTotal, approvingItems.length === 1 ? approvingItems[0] : undefined)}</strong>
          </p>
        )}
        <p className="text-sm text-ink/70 [overflow-wrap:anywhere] dark:text-ink-dark/70">{approvingItems.map((i) => i.number).join(', ')}</p>
      </Modal>
      <ReasonModal
        id={rejectDialogId}
        open={!!rejecting}
        danger
        title={locale.rejectTitle(rejectingItems.length)}
        description={
          <>
            {rejectingItems.map((i) => i.number).join(', ')}. {locale.rejectDescription}
            {rejectError && (
              <span role="alert" className="mt-2 block text-danger dark:text-danger-light">
                {rejectError}
              </span>
            )}
          </>
        }
        reasons={rejectReasons}
        okText={locale.reject}
        onOk={confirmReject}
        onCancel={() => !busy && setRejecting(null)}
        locale={locale.reasonModal}
      />
    </div>
  );
}
