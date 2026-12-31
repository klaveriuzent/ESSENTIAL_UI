import { useEffect, useMemo, useRef, useState } from 'react';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { Check, CircleAlert, CircleCheck, CircleX, Clock, X } from '../../lib/icons.tsx';
import Button from '../Button/Button.tsx';
import ReasonModal from '../ReasonModal/ReasonModal.tsx';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { useIcons } from '../ConfigProvider/icons.ts';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, CircleAlert, CircleCheck, CircleX, Clock, X };
import { formatAmount, formatPercent } from '@klaveriuzent/essential-ui-core/BudgetMeter/amount.js';
import { matchDocument, matchOverview } from '@klaveriuzent/essential-ui-core/ThreeWayMatch/matchUtils.js';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { CSSProperties, HTMLAttributes, Key, ReactNode } from 'react';
import type { MatchLineInput, MatchLineResult, MatchMark, MatchStatus, MatchTolerance } from '@klaveriuzent/essential-ui-core/ThreeWayMatch/matchUtils.js';

export type { MatchLineResult, MatchMark, MatchStatus, MatchTolerance };

/** Parts of a ThreeWayMatch (classNames / styles keys; data-slot="three-way-match-<part>"). */
export type ThreeWayMatchPart =
  | 'root'
  | 'header'
  | 'title'
  | 'status'
  | 'summary'
  | 'counts'
  | 'container'
  | 'table'
  | 'thead'
  | 'header-cell'
  | 'row'
  | 'item'
  | 'cell'
  | 'footer'
  | 'action'
  | 'diff'
  | 'empty'
  | 'notice'
  | 'note';

/** One line of a ThreeWayMatch: the PO, the goods receipt (quantities only) and the invoice. */
export interface ThreeWayMatchLine extends MatchLineInput {
  /** Unique key of the line */
  key: Key;
  /** Item name */
  item: ReactNode;
  /** Item code, shown under the name */
  code?: ReactNode;
  /** Unit of measure, shown under the name */
  uom?: ReactNode;
  /** Ordered quantity and price */
  po: { qty: number; price: number };
  /** Received quantity (valued at the PO price) */
  gr?: { qty: number } | null;
  /** Billed quantity and price */
  invoice?: { qty: number; price: number } | null;
}

export interface ThreeWayMatchProps<L extends ThreeWayMatchLine = ThreeWayMatchLine>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'className' | 'style'>,
    PartProps<ThreeWayMatchPart> {
  /** Line items; the GR only has quantities (valued at the PO price). @default [] */
  lines?: L[];
  /** Allowed differences: qty %, price % or amount (whichever is larger). @default {} */
  tolerance?: MatchTolerance;
  /** expanded: every value in its own column; compact: quantities and prices summed up. @default 'expanded' */
  view?: 'expanded' | 'compact';
  /** Lines whose variance was accepted. @default [] */
  acceptedKeys?: Key[];
  /**
   * Shows a button to accept the variance of a line that differs; called with its key. A line beyond the
   * tolerance first asks for a reason in a dialog; the reason is the fourth argument.
   */
  onAccept?: { bivarianceHack(key: Key, line: L, result: MatchLineResult, reason?: string): void }['bivarianceHack'];
  /** Takes an accepted variance back: shows "Undo" after accepting and "Undo acceptance" on accepted lines */
  onUnaccept?: { bivarianceHack(key: Key, line: L, result: MatchLineResult): void }['bivarianceHack'];
  /** Your own content for the last column (replaces the built-in buttons) */
  actions?: { bivarianceHack(line: L, result: MatchLineResult): ReactNode }['bivarianceHack'];
  /** More buttons next to the built-in ones, e.g. hold or reject */
  extraActions?: { bivarianceHack(line: L, result: MatchLineResult): ReactNode }['bivarianceHack'];
  /** Price and amount format */
  formatter?: (value: number) => string;
  /** Title above the table, e.g. PO number and vendor */
  title?: ReactNode;
  /** Shows placeholder rows while the lines load. @default false */
  loading?: boolean;
  /** Shows this message instead of the lines (true: the built-in text) */
  error?: ReactNode;
  /** Shows a "Reload" button next to the error */
  onRetry?: () => void;
  /** Column texts, statuses (per status), summary(counts, n), toleranceNote(t) */
  locale?: ComponentLocaleProp<'ThreeWayMatch'>;
}

export interface ThreeWayMatchBadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'className' | 'style'> {
  /** The same lines as ThreeWayMatch; the overall result is worked out from them */
  lines?: MatchLineInput[] | null;
  /** As for ThreeWayMatch. @default {} */
  tolerance?: MatchTolerance;
  /** As for ThreeWayMatch. @default [] */
  acceptedKeys?: Key[];
  /** A result worked out elsewhere (e.g. on the server); the lines are not checked */
  status?: MatchStatus | (string & {});
  /** Add the lines that are clear, e.g. 2/3 (the summary is also in the tooltip). @default false */
  showCount?: boolean;
  /** ThreeWayMatch texts used: statuses and summary(counts, n) */
  locale?: ComponentLocaleProp<'ThreeWayMatch'>;
  /** Extra class on the badge (data-slot="three-way-match-badge"); your classes win over the built-in ones */
  className?: string;
  /** Extra style on the badge */
  style?: CSSProperties;
}

export interface ThreeWayMatchStatusTagProps extends HTMLAttributes<HTMLSpanElement> {
  /** Status shown (tone and icon); unknown values look like 'match' */
  status: MatchStatus | (string & {});
  /** Text of the tag */
  label: ReactNode;
  /** data-slot of the tag */
  'data-slot'?: string;
}

const DEFAULT_LOCALE: ComponentLocale<'ThreeWayMatch'> = {
  item: 'Item',
  po: 'Purchase order',
  gr: 'Goods receipt',
  invoice: 'Invoice',
  qty: 'Qty',
  price: 'Price',
  amount: 'Amount',
  variance: 'Variance',
  status: 'Status',
  ordered: 'Ordered',
  received: 'Received',
  billed: 'Billed',
  total: 'Total',
  partial: 'Partly received',
  accept: 'Accept variance',
  unaccept: 'Undo acceptance',
  actions: 'Actions',
  caption: 'Three-way match',
  empty: 'No PO lines to match yet',
  noLines: 'No lines',
  loading: 'Loading lines',
  error: 'The lines could not be loaded',
  retry: 'Reload',
  undo: 'Undo',
  dismiss: 'Close',
  statuses: {
    match: 'Match',
    tolerance: 'Within tolerance',
    mismatch: 'Mismatch',
    'missing-gr': 'No goods receipt',
    'missing-invoice': 'No invoice yet',
    accepted: 'Variance accepted',
  },
  marks: {
    tolerance: 'within tolerance',
    mismatch: 'beyond tolerance',
  },
  summary: (counts, total) => `${counts.match + counts.accepted} of ${total} lines clear`,
  toleranceNote: (t, price) => `Tolerance: qty ${t.qtyPercent ?? 0}%, price ${[(t.pricePercent || !t.priceAbsolute) && `${t.pricePercent ?? 0}%`, t.priceAbsolute && price].filter(Boolean).join(' or ')}`,
  varianceNote: 'Variance = invoice amount − received qty × PO price',
  acceptDescription: (item, variance) => `${item} differs by ${variance}, beyond the tolerance. Give a reason to accept it.`,
  accepted: (item) => `Variance of ${item} accepted`,
};

// tone + icon (built-in name) per status, so the status never relies on color alone
interface StatusLook {
  tone: string;
  icon: keyof typeof ICONS;
}

const NEUTRAL = 'text-ink/70 dark:text-ink-dark/70 bg-black/[0.05] dark:bg-white/10';
const STATUS: Record<MatchStatus, StatusLook> = {
  match: { tone: 'text-success-strong dark:text-success-light bg-success/10', icon: 'CircleCheck' },
  accepted: { tone: 'text-success-strong dark:text-success-light bg-success/10', icon: 'Check' },
  tolerance: { tone: 'text-amber-800 dark:text-warning bg-warning/15', icon: 'CircleAlert' },
  mismatch: { tone: 'text-danger-strong dark:text-danger-light bg-danger/10', icon: 'CircleX' },
  'missing-gr': { tone: NEUTRAL, icon: 'Clock' },
  'missing-invoice': { tone: NEUTRAL, icon: 'Clock' },
};
// no lines: neither good nor bad
const EMPTY_LOOK: StatusLook = { tone: NEUTRAL, icon: 'Clock' };

// cell highlight for a checked value; the icon in the cell tells the two apart without color
const MARK: Partial<Record<MatchMark, string>> = {
  tolerance: 'bg-warning/15 font-medium text-amber-800 dark:text-warning',
  mismatch: 'bg-danger/10 font-medium text-danger-strong dark:text-danger-light',
};
const MARK_ICON: Partial<Record<MatchMark, keyof typeof ICONS>> = { tolerance: 'CircleAlert', mismatch: 'CircleX' };

const isStatus = (s: string): s is MatchStatus => s in STATUS;
const markClass = (mark: MatchMark | null | undefined): string | undefined => (mark ? MARK[mark] : undefined);
const isMarked = (mark: MatchMark | null | undefined): mark is 'tolerance' | 'mismatch' => mark === 'tolerance' || mark === 'mismatch';

function StatusTag({ status, label, className, children, ...rest }: ThreeWayMatchStatusTagProps) {
  const icons = useIcons(ICONS);
  const s = isStatus(status) ? STATUS[status] : status === '' ? EMPTY_LOOK : STATUS.match;
  const Icon = icons[s.icon];
  return (
    <span className={tw(cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap', s.tone), className)} {...rest}>
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      {label}
      {children}
    </span>
  );
}

// statuses counted in the header, in this order
const COUNT_ORDER: MatchStatus[] = ['mismatch', 'tolerance', 'missing-gr', 'missing-invoice', 'accepted'];

const th = 'px-3 py-2 text-left font-medium whitespace-nowrap';
const num = 'px-3 py-2 text-right tabular-nums whitespace-nowrap';
// the item column stays in view while the table scrolls sideways on a narrow screen
const sticky = 'sticky left-0 z-[1]';
const dash = <span className="text-ink/65 dark:text-ink-dark/65">—</span>;

// plain text of a node, for labels and messages ('' when it has none)
const textOf = (node: ReactNode): string => (typeof node === 'string' || typeof node === 'number' ? String(node) : '');
const itemName = (line: ThreeWayMatchLine): string => textOf(line.item) || textOf(line.code) || String(line.key);

/**
 * Checks a purchase order against its goods receipt and invoice, line by line: quantities received
 * and billed, invoice price against PO price, with tolerances. Differences are marked in the cells
 * (icon, text and the difference in numbers and percent), every line gets a status, and the document
 * gets a summary and totals.
 *
 * @param {{ key, item, uom?, po: {qty, price}, gr?: {qty}, invoice?: {qty, price} }[]} lines
 * @param {{ qtyPercent?, pricePercent?, priceAbsolute? }} tolerance   allowed differences
 * @param {'expanded'|'compact'} view    expanded: every value in its own column; compact: one
 *                                      column for the three quantities, one for the prices
 * @param {string[]} acceptedKeys       lines whose variance was accepted (status "accepted")
 * @param {(key, line, result, reason?) => void} onAccept   shows an "accept variance" button on lines that differ;
 *        a line beyond the tolerance asks for a reason first
 * @param {(key, line, result) => void} onUnaccept   takes an accepted variance back ("Undo" message, "Undo acceptance" button)
 * @param {(line, result) => ReactNode} actions    own content for the last column
 * @param {(line, result) => ReactNode} extraActions   more buttons next to the built-in ones (e.g. hold, reject)
 * @param {(value) => string} formatter            amount / price format
 * @param {React.ReactNode} title
 * @param {boolean} loading             placeholder rows
 * @param {ReactNode} error / onRetry   error message instead of the lines, with a "Reload" button
 * @param {object} locale
 * @param {object} classNames / styles   class / style per part: root, header, title, status, summary, counts,
 *        container, table, thead, header-cell, row, item, cell, diff, footer, action, empty, notice, note
 *        (parts carry data-slot="three-way-match-<part>")
 * Defaults for every ThreeWayMatch can come from <ConfigProvider components={{ ThreeWayMatch: {...} }}>.
 */
export default function ThreeWayMatch<L extends ThreeWayMatchLine = ThreeWayMatchLine>(props: ThreeWayMatchProps<L>) {
  const {
  lines = [],
  tolerance = {},
  view = 'expanded',
  acceptedKeys = [],
  onAccept,
  onUnaccept,
  actions,
  extraActions,
  formatter,
  title,
  loading = false,
  error,
  onRetry,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  ...rest
  } = useComponentProps('ThreeWayMatch', props);
  const slot = slots('three-way-match', { className, style, classNames, styles });
  const statusProps = { 'data-slot': 'three-way-match-status', className: slot.cls('status'), style: slot.sty('status') };
  const locale = useComponentLocale('ThreeWayMatch', DEFAULT_LOCALE, localeProp);
  const icons = useIcons(ICONS);
  const fmtLocale = useFormatLocale();
  const money = formatter ?? ((v: number) => formatAmount(v, fmtLocale));
  const qty = (v: number) => formatAmount(v, { numberLocale: fmtLocale.numberLocale });
  const doc = useMemo(() => matchDocument(lines, tolerance, acceptedKeys), [lines, tolerance, acceptedKeys]);
  const hasActions = !!onAccept || !!onUnaccept || !!actions || !!extraActions;
  const compact = view === 'compact';
  const counts = doc.counts;
  const total = doc.lines.length;
  const failed = error !== undefined && error !== null && error !== false;
  const ready = !loading && !failed;
  const empty = ready && total === 0;
  const columns = (compact ? 5 : 10) + (hasActions ? 1 : 0);

  // the reason dialog (variance beyond the tolerance), and the message after accepting
  const [asking, setAsking] = useState<{ line: L; result: MatchLineResult } | null>(null);
  const [notice, setNotice] = useState<{ key: Key; text: string } | null>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  // after accept / undo the clicked button goes away: focus moves to the row's next button (or its status) once
  // the row shows the change (controlled: after the parent updates acceptedKeys)
  const focusAfter = useRef<{ key: Key; accepted: boolean } | null>(null);
  useEffect(() => {
    const want = focusAfter.current;
    if (!want || !tableRef.current) return;
    const row = Array.from(tableRef.current.querySelectorAll<HTMLElement>('tr[data-row-key]')).find((r) => r.dataset.rowKey === String(want.key));
    if (!row) return;
    if ((row.dataset.status === 'accepted') !== want.accepted) return;
    focusAfter.current = null;
    const target = row.querySelector<HTMLElement>('[data-focus-target]') ?? row.querySelector<HTMLElement>('[data-row-status]');
    target?.focus();
  });

  const signed = (v: number, format: (n: number) => string) => `${v > 0 ? '+' : '−'}${format(Math.abs(v))}`;
  const pct = (diff: number, base: number) => (base ? ` (${signed(diff / Math.abs(base), (r) => formatPercent(r, fmtLocale.numberLocale))})` : '');
  const varianceText = (v: number, base: number) => (v === 0 ? money(0) : `${signed(v, money)}${pct(v, base)}`);

  const accept = (line: L, result: MatchLineResult, reason?: string) => {
    onAccept?.(line.key, line, result, reason);
    setAsking(null);
    setNotice({ key: line.key, text: locale.accepted(itemName(line)) });
    focusAfter.current = { key: line.key, accepted: true };
  };
  const unaccept = (line: L, result: MatchLineResult) => {
    onUnaccept?.(line.key, line, result);
    setNotice(null);
    focusAfter.current = { key: line.key, accepted: false };
  };

  const variance = (v: number | null, base: number | null) =>
    v === null ? (
      dash
    ) : v === 0 ? (
      <span className="text-ink/65 dark:text-ink-dark/65">0</span>
    ) : (
      <span className={v > 0 ? 'text-danger-strong dark:text-danger-light' : 'text-success-strong dark:text-success-light'}>
        {signed(v, money)}
        {base ? <span className="block text-xs font-normal">{pct(v, base).trim()}</span> : null}
      </span>
    );

  // a marked value: icon + screen-reader text, and the difference in numbers and percent
  const marked = (content: ReactNode, mark: MatchMark | null | undefined, diff?: string | null) => {
    if (!isMarked(mark)) return content;
    const Icon = icons[MARK_ICON[mark] as keyof typeof ICONS];
    return (
      <>
        <span className="inline-flex items-center justify-end gap-1">
          <Icon className="size-3.5 shrink-0" aria-hidden="true" />
          {content}
          <span className="sr-only">, {locale.marks[mark]}</span>
        </span>
        {diff && <span {...slot('diff', 'block text-xs font-normal')}>{diff}</span>}
      </>
    );
  };
  const qtyDiff = (diff: number | null, base: number, uom: ReactNode) => {
    if (diff === null || diff === 0) return null;
    const unit = textOf(uom);
    return `${signed(diff, qty)}${unit ? ` ${unit}` : ''}${pct(diff, base)}`;
  };
  const priceDiff = (diff: number | null, base: number) => (diff === null || diff === 0 ? null : `${signed(diff, money)}${pct(diff, base)}`);

  const cell = (content: ReactNode, mark?: MatchMark | null, extra?: string) => <td {...slot('cell', cx(num, markClass(mark), extra))}>{content}</td>;

  const rowActions = (line: L, result: MatchLineResult) => {
    if (actions) return actions(line, result);
    const name = itemName(line);
    const canAccept = onAccept && (result.status === 'tolerance' || result.status === 'mismatch');
    const canUnaccept = onUnaccept && result.status === 'accepted';
    return (
      <>
        {canAccept && (
          <Button
            size="small"
            type="text"
            data-focus-target=""
            aria-label={`${locale.accept}: ${name}`}
            onClick={() => (result.status === 'mismatch' ? setAsking({ line, result }) : accept(line, result))}
          >
            {locale.accept}
          </Button>
        )}
        {canUnaccept && (
          <Button size="small" type="text" data-focus-target="" aria-label={`${locale.unaccept}: ${name}`} onClick={() => unaccept(line, result)}>
            {locale.unaccept}
          </Button>
        )}
        {extraActions?.(line, result)}
      </>
    );
  };

  const itemCell = (line: L, result: MatchLineResult) => (
    <th scope="row" {...slot('item', cx('min-w-44 bg-surface px-3 py-2 text-left align-top font-normal dark:bg-surface-dark', sticky))}>
      <div className="font-medium">{line.item}</div>
      {(line.code || line.uom || result.partial) && (
        <div className="text-xs text-ink/65 dark:text-ink-dark/65">
          {[line.code, line.uom].filter(Boolean).join(' · ')}
          {result.partial && <span className="ml-1 text-amber-700 dark:text-warning">({locale.partial})</span>}
        </div>
      )}
    </th>
  );

  const rowProps = slot('row', 'border-b border-line align-top transition-colors last:border-b-0 hover:bg-black/[0.02] dark:border-line-dark dark:hover:bg-white/[0.03]');
  const regionLabel = textOf(title) || locale.caption;
  const actionHeader = hasActions && (
    <th scope="col" {...slot('header-cell', th)}>
      <span className="sr-only">{locale.actions}</span>
    </th>
  );
  const fullRow = (content: ReactNode, extra?: string) => (
    <tr>
      <td colSpan={columns} {...slot('empty', cx('px-4 py-6 text-center text-sm text-ink/65 dark:text-ink-dark/65', extra))}>
        {content}
      </td>
    </tr>
  );

  let body: ReactNode;
  if (loading) {
    body = Array.from({ length: 3 }, (_, i) => (
      <tr key={i} aria-hidden="true" className="border-b border-line last:border-b-0 dark:border-line-dark">
        {Array.from({ length: columns }, (_, j) => (
          <td key={j} className="px-3 py-3">
            <div className="h-3 animate-pulse rounded bg-black/[0.07] motion-reduce:animate-none dark:bg-white/10" />
          </td>
        ))}
      </tr>
    ));
  } else if (failed) {
    body = fullRow(
      <div role="alert" className="flex flex-wrap items-center justify-center gap-2 text-danger-strong dark:text-danger-light">
        <span>{error === true ? locale.error : error}</span>
        {onRetry && (
          <Button size="small" onClick={onRetry}>
            {locale.retry}
          </Button>
        )}
      </div>
    );
  } else if (empty) {
    body = fullRow(locale.empty);
  } else {
    body = doc.lines.map(({ line, result }) => {
      const { marks, amounts, diffs } = result;
      const gr = line.gr;
      const inv = line.invoice;
      const grDiff = qtyDiff(diffs.received, line.po.qty, line.uom);
      const billedDiff = qtyDiff(diffs.billed, gr?.qty ?? 0, line.uom);
      const unitPriceDiff = priceDiff(diffs.price, line.po.price);
      return (
        <tr key={line.key} data-row-key={String(line.key)} data-status={result.status} {...rowProps}>
          {itemCell(line, result)}
          {compact ? (
            <>
              <td {...slot('cell', num)}>
                {qty(line.po.qty)} / <span className={cx('rounded px-0.5', markClass(marks.grQty))}>{marked(gr ? qty(gr.qty) : '—', marks.grQty)}</span> /{' '}
                <span className={cx('rounded px-0.5', markClass(marks.invoiceQty))}>{marked(inv ? qty(inv.qty) : '—', marks.invoiceQty)}</span>
                {isMarked(marks.invoiceQty) && billedDiff && <span {...slot('diff', 'block text-xs')}>{billedDiff}</span>}
                {isMarked(marks.grQty) && grDiff && <span {...slot('diff', 'block text-xs')}>{grDiff}</span>}
              </td>
              <td {...slot('cell', num)}>
                {money(line.po.price)}
                {inv && (
                  <>
                    {' → '}
                    <span className={cx('rounded px-0.5', markClass(marks.invoicePrice))}>{marked(money(inv.price), marks.invoicePrice)}</span>
                    {isMarked(marks.invoicePrice) && unitPriceDiff && <span {...slot('diff', 'block text-xs')}>{unitPriceDiff}</span>}
                  </>
                )}
              </td>
            </>
          ) : (
            <>
              {cell(qty(line.po.qty), null, 'border-l border-line dark:border-line-dark')}
              {cell(money(line.po.price))}
              {cell(money(amounts.po))}
              {cell(gr ? marked(qty(gr.qty), marks.grQty, grDiff) : dash, marks.grQty, 'border-l border-line dark:border-line-dark')}
              {cell(inv ? marked(qty(inv.qty), marks.invoiceQty, billedDiff) : dash, marks.invoiceQty, 'border-l border-line dark:border-line-dark')}
              {cell(inv ? marked(money(inv.price), marks.invoicePrice, unitPriceDiff) : dash, marks.invoicePrice)}
              {cell(inv ? money(amounts.invoice ?? 0) : dash)}
            </>
          )}
          <td {...slot('cell', cx(num, !compact && 'border-l border-line dark:border-line-dark'))}>{variance(result.variance, amounts.gr)}</td>
          <td className="px-3 py-2">
            <StatusTag status={result.status} label={locale.statuses[result.status]} tabIndex={-1} data-row-status="" {...statusProps} />
          </td>
          {hasActions && <td {...slot('action', 'px-2 py-1.5 text-right whitespace-nowrap')}>{rowActions(line, result)}</td>}
        </tr>
      );
    });
  }

  const askedVariance = asking ? varianceText(asking.result.variance ?? 0, asking.result.amounts.gr ?? 0) : '';

  return (
    <div {...rest} {...slot('root', 'overflow-hidden rounded-lg border border-line bg-surface text-ink dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark')}>
      <div {...slot('header', 'flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-page px-4 py-3 dark:border-line-dark dark:bg-page-dark')}>
        {title && <div {...slot('title', 'font-medium')}>{title}</div>}
        {/* the document status and summary are announced when they change */}
        <div role="status" className="inline-flex flex-wrap items-center gap-x-3 gap-y-2">
          {ready && !empty && (
            <>
              <StatusTag status={doc.status} label={locale.statuses[doc.status]} {...statusProps} />
              <span {...slot('summary', 'text-sm text-ink/65 dark:text-ink-dark/65')}>{locale.summary(counts, total)}</span>
            </>
          )}
          {loading && <span className="sr-only">{locale.loading}</span>}
        </div>
        <span {...slot('counts', 'ml-auto flex flex-wrap gap-1.5')}>
          {ready &&
            COUNT_ORDER.map((s) =>
              counts[s] ? <StatusTag key={s} status={s} label={`${counts[s]} ${locale.statuses[s].toLowerCase()}`} className="font-normal" /> : null
            )}
        </span>
      </div>

      {/* scrolls sideways on a narrow screen; focusable so keyboard users can scroll it too */}
      <div
        role="region"
        aria-label={regionLabel}
        tabIndex={0}
        {...slot('container', 'overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary')}
      >
        <table ref={tableRef} aria-busy={loading || undefined} {...slot('table', 'w-full border-collapse text-sm')}>
          <caption className="sr-only">{title || locale.caption}</caption>
          <thead {...slot('thead', 'text-ink/70 dark:text-ink-dark/70')}>
            {compact ? (
              <tr className="border-b border-line dark:border-line-dark">
                <th scope="col" {...slot('header-cell', cx(th, 'bg-surface dark:bg-surface-dark', sticky))}>
                  {locale.item}
                </th>
                <th scope="col" {...slot('header-cell', cx(th, 'text-right'))}>
                  {locale.ordered} / {locale.received} / {locale.billed}
                </th>
                <th scope="col" {...slot('header-cell', cx(th, 'text-right'))}>
                  {locale.price} ({locale.po} → {locale.invoice})
                </th>
                <th scope="col" {...slot('header-cell', cx(th, 'text-right'))}>
                  {locale.variance}
                </th>
                <th scope="col" {...slot('header-cell', th)}>
                  {locale.status}
                </th>
                {actionHeader}
              </tr>
            ) : (
              <>
                <tr className="text-xs">
                  <td className={cx('bg-surface px-3 pt-2 dark:bg-surface-dark', sticky)} />
                  <th scope="colgroup" colSpan={3} className="border-l border-line px-3 pt-2 text-center font-medium dark:border-line-dark">
                    {locale.po}
                  </th>
                  <th scope="col" className="border-l border-line px-3 pt-2 text-center font-medium dark:border-line-dark">
                    {locale.gr}
                  </th>
                  <th scope="colgroup" colSpan={3} className="border-l border-line px-3 pt-2 text-center font-medium dark:border-line-dark">
                    {locale.invoice}
                  </th>
                  <td colSpan={hasActions ? 3 : 2} className="border-l border-line px-3 pt-2 dark:border-line-dark" />
                </tr>
                <tr className="border-b border-line dark:border-line-dark">
                  <th scope="col" {...slot('header-cell', cx(th, 'bg-surface dark:bg-surface-dark', sticky))}>
                    {locale.item}
                  </th>
                  <th scope="col" {...slot('header-cell', cx(th, 'border-l border-line text-right dark:border-line-dark'))}>
                    {locale.qty}
                  </th>
                  <th scope="col" {...slot('header-cell', cx(th, 'text-right'))}>
                    {locale.price}
                  </th>
                  <th scope="col" {...slot('header-cell', cx(th, 'text-right'))}>
                    {locale.amount}
                  </th>
                  <th scope="col" {...slot('header-cell', cx(th, 'border-l border-line text-right dark:border-line-dark'))}>
                    {locale.qty}
                  </th>
                  <th scope="col" {...slot('header-cell', cx(th, 'border-l border-line text-right dark:border-line-dark'))}>
                    {locale.qty}
                  </th>
                  <th scope="col" {...slot('header-cell', cx(th, 'text-right'))}>
                    {locale.price}
                  </th>
                  <th scope="col" {...slot('header-cell', cx(th, 'text-right'))}>
                    {locale.amount}
                  </th>
                  <th scope="col" {...slot('header-cell', cx(th, 'border-l border-line text-right dark:border-line-dark'))}>
                    {locale.variance}
                  </th>
                  <th scope="col" {...slot('header-cell', th)}>
                    {locale.status}
                  </th>
                  {actionHeader}
                </tr>
              </>
            )}
          </thead>
          <tbody>{body}</tbody>
          {ready && !empty && (
            <tfoot {...slot('footer', 'border-t-2 border-line bg-page font-medium dark:border-line-dark dark:bg-page-dark')}>
              <tr>
                <th scope="row" className={cx('bg-page px-3 py-2 text-left dark:bg-page-dark', sticky)}>
                  {locale.total}
                </th>
                {compact ? (
                  <>
                    <td {...slot('cell', num)} />
                    <td {...slot('cell', num)}>
                      {money(doc.totals.po)} → {money(doc.totals.invoice)}
                    </td>
                  </>
                ) : (
                  <>
                    <td {...slot('cell', cx(num, 'border-l border-line dark:border-line-dark'))} />
                    <td {...slot('cell', num)} />
                    <td {...slot('cell', num)}>{money(doc.totals.po)}</td>
                    <td {...slot('cell', cx(num, 'border-l border-line dark:border-line-dark'))} />
                    <td {...slot('cell', cx(num, 'border-l border-line dark:border-line-dark'))} />
                    <td {...slot('cell', num)} />
                    <td {...slot('cell', num)}>{money(doc.totals.invoice)}</td>
                  </>
                )}
                <td {...slot('cell', cx(num, !compact && 'border-l border-line dark:border-line-dark'))}>{variance(doc.totals.variance, doc.totals.gr)}</td>
                <td colSpan={hasActions ? 2 : 1} className="px-3 py-2 text-xs font-normal text-ink/65 dark:text-ink-dark/65">
                  {locale.toleranceNote(tolerance, tolerance.priceAbsolute ? money(tolerance.priceAbsolute) : undefined)}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {(onAccept || onUnaccept) && (
        // always in the page, so screen readers hear the message when it appears; it stays until used or closed
        <div
          role="status"
          {...slot('notice', cx(notice && 'flex flex-wrap items-center gap-x-2 border-t border-line bg-page px-4 py-1.5 text-sm dark:border-line-dark dark:bg-page-dark'))}
        >
          {notice && (
            <>
              <span className="mr-auto">{notice.text}</span>
              {onUnaccept &&
                (() => {
                  const row = doc.lines.find((r) => r.line.key === notice.key);
                  return row && row.result.status === 'accepted' ? (
                    <Button type="link" size="small" onClick={() => unaccept(row.line, row.result)}>
                      {locale.undo}
                    </Button>
                  ) : null;
                })()}
              <Button type="text" size="small" icon={<icons.X />} aria-label={locale.dismiss} title={locale.dismiss} onClick={() => setNotice(null)} />
            </>
          )}
        </div>
      )}

      {ready && !empty && <div {...slot('note', 'border-t border-line px-4 py-2 text-xs text-ink/65 dark:border-line-dark dark:text-ink-dark/65')}>{locale.varianceNote}</div>}

      {onAccept && (
        <ReasonModal
          open={!!asking}
          title={asking ? `${locale.accept}: ${itemName(asking.line)}` : locale.accept}
          description={asking ? locale.acceptDescription(itemName(asking.line), askedVariance) : undefined}
          okText={locale.accept}
          onOk={(reason) => {
            if (asking) accept(asking.line, asking.result, reason);
          }}
          onCancel={() => setAsking(null)}
        />
      )}
    </div>
  );
}

/**
 * The overall match result as one small badge, for a table cell or a list: the same status, icon
 * and colors as the ThreeWayMatch header, worked out from the same lines. Its tooltip (title) gives
 * the summary, e.g. "2 of 3 lines clear". With no lines and no status it shows a neutral "No lines".
 *
 * @param {object[]} lines                 the lines, as for ThreeWayMatch
 * @param {object} tolerance / acceptedKeys   as for ThreeWayMatch
 * @param {'match'|'tolerance'|'mismatch'|'missing-gr'|'missing-invoice'|'accepted'} status
 *        a result worked out elsewhere; the lines are then not checked
 * @param {boolean} showCount              adds the clear lines, e.g. "2/3"
 * @param {object} locale                  ThreeWayMatch texts (statuses, summary)
 * The badge carries data-slot="three-way-match-badge"; defaults can come from
 * <ConfigProvider components={{ 'ThreeWayMatch.Badge': {...} }}>.
 */
export function MatchBadge(props: ThreeWayMatchBadgeProps) {
  const { lines, tolerance, acceptedKeys, status: statusProp, showCount = false, locale: localeProp, className, style, ...rest } = useComponentProps('ThreeWayMatch.Badge', props);
  const locale = useComponentLocale('ThreeWayMatch', DEFAULT_LOCALE, localeProp);
  const { status, clear, total, counts } = useMemo(() => matchOverview({ lines, tolerance, acceptedKeys, status: statusProp }), [lines, tolerance, acceptedKeys, statusProp]);
  if (total === 0) return <StatusTag status="" label={locale.noLines} data-slot="three-way-match-badge" {...rest} className={className} style={style} />;
  const summary = total !== null && total > 0 ? locale.summary(counts, total) : undefined;
  return (
    <StatusTag status={status} label={isStatus(status) ? locale.statuses[status] : status} title={summary} data-slot="three-way-match-badge" {...rest} className={className} style={style}>
      {showCount && summary && (
        <>
          <span aria-hidden="true" className="font-normal tabular-nums">
            · {clear}/{total}
          </span>
          <span className="sr-only">, {summary}</span>
        </>
      )}
    </StatusTag>
  );
}

ThreeWayMatch.StatusTag = StatusTag;
ThreeWayMatch.Badge = MatchBadge;
