import { Fragment, useEffect, useId, useRef, useState } from 'react';
import { Plus, Trash2, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import Button from '../Button/Button.tsx';
import CurrencyInput from '../CurrencyInput/CurrencyInput.tsx';
import { formatAmount } from '@klaveriuzent/essential-ui-core/CurrencyInput/currency.js';
import { useFormatLocale } from '../ConfigProvider/context.ts';
import Input from '../Input/Input.tsx';
import InputNumber from '../InputNumber/InputNumber.tsx';
import Select from '../Select/Select.tsx';
import { FormItemContext } from '../Form/context.ts';
import Table from '../Table/Table.tsx';
import { amountOf, lineIssues, newLineKey, totals } from '@klaveriuzent/essential-ui-core/LineItems/lineItems.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { TableAlign, TableColumn } from '../Table/Table.tsx';
import type { HTMLAttributes, Key, ReactNode, RefObject } from 'react';

/** Parts of a LineItems (classNames / styles keys; data-slot="line-items-<part>"). */
export type LineItemsPart = 'root' | 'table' | 'row' | 'cell' | 'summary' | 'summary-row' | 'total' | 'add' | 'empty' | 'errors' | 'error' | 'notice';

/** Messages per line key, then per field (item, qty, unit, price, or a column dataIndex). */
export type LineItemsErrors = Record<string, Partial<Record<string, ReactNode>> | undefined>;

/** One line of a LineItems; extra fields (for `columns`) stay on it. */
export interface LineItem {
  /** Stable key, so inputs keep focus while typing (lines passed to onChange already have one) */
  key?: Key;
  /** Item name, or the chosen itemOptions value */
  item?: string | number | null;
  /** Quantity */
  qty?: number | null;
  /** Unit, or the chosen units value */
  unit?: string | number | null;
  /** Unit price */
  price?: number | null;
}

/** A unit or item choice. */
export interface LineItemsOption {
  label: ReactNode;
  value: string | number;
}

/** The totals under the lines. */
export interface LineItemsTotals {
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
}

/** What a LineItems column render receives besides the value and the line. */
export interface LineItemsRenderInfo<L extends LineItem = LineItem> {
  /** Changes fields of this line */
  update: (patch: Partial<L>) => void;
  /** False when readOnly */
  editable: boolean;
  /** Position of the line */
  index: number;
  /** Id for your field, so the error summary can focus it */
  id?: string;
  /** Id of this field's error message while it has one (use it as aria-describedby), else undefined */
  errorId?: string;
}

/** An extra field per line, shown before the amount (stacked: under the price). */
export interface LineItemsColumn<L extends LineItem = LineItem> {
  /** Unique key. @default dataIndex */
  key?: string;
  /** Field of the line */
  dataIndex: Extract<keyof L, string> | (string & {});
  /** Column title / field label */
  title: ReactNode;
  /** Name for screen readers when title is not plain text. @default title (when a string) */
  ariaLabel?: string;
  /** Column width (px). @default 140 */
  width?: number;
  /** Text alignment in the table */
  align?: TableAlign;
  /** Your own content; can change the line through info.update. Without it: a text input while editable, else the value */
  render?: { bivarianceHack(value: unknown, line: L, info: LineItemsRenderInfo<L>): ReactNode }['bivarianceHack'];
}

export interface LineItemsProps<L extends LineItem = LineItem>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'className' | 'style'>,
    PartProps<LineItemsPart> {
  /** The lines; give each a stable key so inputs keep focus */
  value?: L[];
  /** The lines at the start. @default [{}] */
  defaultValue?: L[];
  /** Called on every edit with all lines */
  onChange?: { bivarianceHack(rows: L[]): void }['bivarianceHack'];
  /** Unit choices; without it there is no unit column */
  units?: (string | LineItemsOption)[];
  /** Item choices (searchable Select); without it the item name is free text */
  itemOptions?: LineItemsOption[];
  /** Tax rate, e.g. 0.11 for PPN 11%; 0 hides the tax row. @default 0 */
  taxRate?: number;
  /** Label of the tax row. @default `Tax ${taxRate * 100}%` */
  taxLabel?: ReactNode;
  /** Discount: an amount, or a fraction (0.05 = 5%) with discountType 'percent'; taken off before tax. @default 0 */
  discount?: number;
  /** Discount kind. @default 'amount' */
  discountType?: 'amount' | 'percent';
  /** Money prefix; default ConfigProvider currencySymbol or "Rp". @default 'Rp' */
  currency?: string;
  /** Decimal places of money. @default 0 */
  precision?: number;
  /** Show as text, without inputs or the add button. @default false */
  readOnly?: boolean;
  /** false hides the subtotal, tax and total rows (e.g. when a TaxSummary shows them). @default true */
  summary?: boolean;
  /** auto: stacked (one block per line) when the container is under 560px wide, else a table; table / stacked force one of them. In the table the item column keeps at least 240px and long names wrap. @default 'auto' */
  layout?: 'auto' | 'table' | 'stacked';
  /** Disables every field and button. @default false */
  disabled?: boolean;
  /** Called when the totals change */
  onTotalsChange?: (totals: LineItemsTotals) => void;
  /** Extra fields per line, shown before the amount (stacked: under the price). Without render: a text input while editable, else the value. render draws your own content and can change the line through update */
  columns?: LineItemsColumn<L>[];
  /** Your own summary under the lines, in place of the built-in subtotal, tax and total rows */
  summaryRender?: { bivarianceHack(totals: LineItemsTotals, info: { lines: L[]; money: (n: number) => string }): ReactNode }['bivarianceHack'];
  /** Messages per line and field, keyed by the line key: { [key]: { qty: 'Enter a quantity above 0' } }. Shown under the field (aria-invalid, aria-describedby); with more than one, a list linking to the fields sits above the lines */
  errors?: LineItemsErrors;
  /** Built-in checks: a filled-in quantity must be above 0 and a price not below 0. errors win over them. @default true */
  validate?: boolean;
  /** Called before a line is removed; return false to keep it (e.g. after your own confirm) */
  onRemove?: { bivarianceHack(line: L, index: number): boolean | void }['bivarianceHack'];
  /** After a remove, show "Row 2 removed" with Undo (stays until used or closed). @default true */
  undoable?: boolean;
  /** Override built-in texts (column titles, buttons, total labels) */
  locale?: ComponentLocaleProp<'LineItems'>;
}

/** One row of the built-in summary. */
interface SummaryLine {
  key: string;
  label: ReactNode;
  amount: string;
  strong?: boolean;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Plus, Trash2, X };

const DEFAULT_LOCALE = {
  table: 'Line items',
  no: 'No',
  item: 'Item',
  qty: 'Qty',
  unit: 'Unit',
  price: 'Unit price',
  amount: 'Amount',
  add: 'Add item',
  remove: 'Remove line',
  subtotal: 'Subtotal',
  discount: 'Discount',
  tax: 'Tax',
  total: 'Total',
  itemPlaceholder: 'Item name',
  empty: 'No items yet',
  emptyHint: 'Add the first item with the button below.',
  fieldLabel: (field: string, row: number, item: string) => `${field}, row ${row}${item ? `: ${item}` : ''}`,
  removeLine: (row: number, item: string) => `Remove row ${row}${item ? `: ${item}` : ''}`,
  added: (row: number) => `Row ${row} added`,
  removed: (row: number) => `Row ${row} removed`,
  restored: (row: number) => `Row ${row} restored`,
  undo: 'Undo',
  dismiss: 'Close',
  totalNow: (total: string) => `Total ${total}`,
  errorCount: (n: number) => `${n} problems in the lines:`,
  errorAt: (row: number, field: string) => `Row ${row}, ${field}`,
  qtyPositive: 'Enter a quantity above 0',
  priceNegative: 'The price cannot be below 0',
};

/** Container width (px) under which layout="auto" shows the lines stacked instead of as a table. */
const STACK_BELOW = 560;
/** Least width of the item column in the table, so item names stay readable. */
const ITEM_MIN = 240;

/** True while the element is narrower than `below` (no ResizeObserver: false). */
const useNarrow = (ref: RefObject<HTMLElement | null>, below: number, enabled: boolean) => {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < below));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, below, enabled]);
  return enabled && narrow;
};

const withKeys = <L extends LineItem>(rows: L[] | undefined): L[] => (rows ?? []).map((r) => (r.key == null ? { ...r, key: newLineKey() } : r));

/** A line key as a safe piece of an element id. */
const idPart = (k: Key | undefined) => String(k).replace(/[^\w-]/g, (c) => `_${c.charCodeAt(0).toString(36)}`);
/** Label text of a choice: the option's label when it is plain text, else the value. */
const choiceText = (options: LineItemsOption[] | undefined, v: unknown): string => {
  if (v == null || v === '') return '';
  const o = options?.find((x) => x.value === v);
  return o && (typeof o.label === 'string' || typeof o.label === 'number') ? String(o.label) : String(v);
};
/** Wait after the last change before the new total is read out (ms). */
const ANNOUNCE_DELAY = 1000;

/**
 * Editable line items for a purchase request / order: item, quantity, unit, unit price, and the
 * amount per line, with subtotal, discount, tax and total underneath. In the table the item column
 * keeps at least 240px and long names wrap; in a narrow container (under 560px, e.g. a phone) each
 * line becomes a stacked block with its fields under the item name.
 *
 * @param {{key?, item?, qty?, unit?, price?}[]} value / defaultValue   the lines; give each a stable `key`
 *        (lines passed to onChange already have one), so inputs keep focus while typing
 * @param {(rows) => void} onChange          every edit, with all lines
 * @param {string[]|{label,value}[]} units   unit choices; without it the unit is free text
 * @param {{label,value}[]} itemOptions      item choices (searchable Select); without it the item is free text
 * @param {number} taxRate                   e.g. 0.11 for PPN 11%; 0 hides the tax row
 * @param {ReactNode} taxLabel               default `Tax ${taxRate * 100}%`
 * @param {number} discount / discountType   'amount' (default) or 'percent' (0.05 = 5%); 0 hides the row
 * @param {string} currency                  prefix of money values, default "Rp"
 * @param {number} precision                 decimal places of money, default 0
 * @param {boolean} readOnly                 show the values as text, without inputs or the add button
 * @param {'auto'|'table'|'stacked'} layout   auto (default): stacked under 560px container width, else table
 * @param {boolean} summary                  false hides the subtotal / tax / total rows (e.g. when a TaxSummary shows them)
 * @param {(totals) => void} onTotalsChange  { subtotal, discount, tax, total } whenever they change
 * @param {{ key?, dataIndex, title, width?, align?, render? }[]} columns   extra fields per line, shown before the
 *        amount (stacked: under the price). Without render: a text input while editable, else the value;
 *        render(value, line, { update(patch), editable, index }) draws your own
 * @param {(totals, info) => ReactNode} summaryRender   own summary under the lines instead of the built-in rows;
 *        info: { lines, money }
 * @param {object} errors                    { [lineKey]: { qty: 'message', ... } }: shown under the field with
 *        aria-invalid / aria-describedby; more than one: a list above the lines links to each field
 * @param {boolean} validate                  built-in checks (qty above 0, price not below 0), default true
 * @param {(line, index) => boolean|void} onRemove   return false to keep the line
 * @param {boolean} undoable                  "Row 2 removed" + Undo after a remove, default true
 * Fields are named with their line ("Qty, row 2: Work gloves"); after add / remove / undo focus moves to the
 * new line, the next remove button, or the add button; the new total is read out once typing pauses.
 * @param {object} locale                    override texts
 * @param {object} classNames / styles       class / style per part: root, table, row, cell, summary, summary-row,
 *        total, add, empty, errors, error, notice (parts carry data-slot="line-items-<part>"; row / cell / summary in the table go to the
 *        table's own parts)
 * Defaults for every LineItems can come from <ConfigProvider components={{ LineItems: {...} }}>.
 */
const NO_ITEM = {};

/** Where focus goes once the lines show a change: the element id, and when the lines are ready for it. */
interface PendingFocus<L> {
  id: string;
  ready: (rows: L[]) => boolean;
}

export default function LineItems<L extends LineItem = LineItem>(props: LineItemsProps<L>) {
  const {
  value,
  defaultValue,
  onChange,
  units,
  itemOptions,
  taxRate = 0,
  taxLabel,
  discount = 0,
  discountType = 'amount',
  currency: currencyProp,
  precision = 0,
  readOnly = false,
  summary = true,
  layout = 'auto',
  disabled = false,
  onTotalsChange,
  columns: extraColumns,
  summaryRender,
  errors,
  validate = true,
  onRemove,
  undoable = true,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  ...rest
  } = useComponentProps('LineItems', props);
  const slot = slots('line-items', { className, style, classNames, styles });
  const { Plus, Trash2, X } = useIcons(ICONS);
  const locale = useComponentLocale('LineItems', DEFAULT_LOCALE, localeProp);
  const uid = useId();
  const fid = (k: Key | undefined, field: string) => `${uid}-${idPart(k)}-${field}`;
  const addId = `${uid}-add`;
  // a new line has only the fields filled in here; the app's own fields come later
  const [inner, setInner] = useState(() => withKeys(defaultValue ?? [{} as L]));
  const rows = value !== undefined ? withKeys(value) : inner;
  const editable = !readOnly;

  // focus after add / remove / undo: applied once the lines show the change (controlled: after the parent
  // takes it; a change the parent refuses never moves focus)
  const pendingFocus = useRef<PendingFocus<L> | null>(null);
  const focusWhen = (id: string, ready: (rs: L[]) => boolean) => {
    pendingFocus.current = { id, ready };
  };
  useEffect(() => {
    const p = pendingFocus.current;
    if (!p || !p.ready(rows)) return;
    pendingFocus.current = null;
    document.getElementById(p.id)?.focus();
  });

  // polite announcements (line added / restored, the new total); a zero-width space makes a repeat count as new
  const [announce, setAnnounce] = useState('');
  const say = (text: string) => setAnnounce((prev) => (prev === text ? `${text}\u200b` : text));
  const [removed, setRemoved] = useState<{ line: L; index: number } | null>(null);
  const edited = useRef(false);

  const set = (next: L[]) => {
    edited.current = true;
    if (value === undefined) setInner(next);
    onChange?.(next);
  };
  const update = (key: Key | undefined, patch: Partial<L>) => set(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const remove = (line: L, index: number) => {
    if (onRemove?.(line, index) === false) return;
    const next = rows.filter((r) => r.key !== line.key);
    // the remove button now at the same place, else the one before, else the add button
    const neighbor = next[index] ?? next[index - 1];
    focusWhen(neighbor ? fid(neighbor.key, 'remove') : addId, (rs) => !rs.some((r) => r.key === line.key));
    setRemoved(undoable ? { line, index } : null);
    set(next);
  };
  const add = () => {
    const line = { key: newLineKey(), qty: 1 } as L;
    focusWhen(fid(line.key, 'item'), (rs) => rs.some((r) => r.key === line.key));
    say(locale.added(rows.length + 1));
    set([...rows, line]);
  };
  // the removed line is back in the list (e.g. the parent put it back): nothing left to undo
  const canUndo = editable && removed !== null && !rows.some((r) => r.key === removed.line.key);
  const undo = () => {
    if (!canUndo || !removed) return;
    const { line, index } = removed;
    const at = Math.min(index, rows.length);
    setRemoved(null);
    focusWhen(fid(line.key, 'item'), (rs) => rs.some((r) => r.key === line.key));
    say(locale.restored(at + 1));
    set([...rows.slice(0, at), line, ...rows.slice(at)]);
  };
  const dismiss = () => {
    setRemoved(null);
    // the notice and its buttons go away: keep focus inside the component
    focusWhen(addId, () => true);
  };

  const fmt = useFormatLocale();
  const currency = currencyProp === undefined ? (fmt.currencySymbol ?? 'Rp') : currencyProp;
  const sep = { group: fmt.groupSeparator ?? '.', decimal: fmt.decimalSeparator ?? ',' };
  const money = (n: number) => `${currency ? `${currency} ` : ''}${formatAmount(n, { precision, ...sep })}`;
  // a rate as "12,5%" with the locale's decimal separator (as TaxSummary writes it)
  const pct = (r: number) => `${String(Math.round(r * 1000) / 10).replace('.', sep.decimal)}%`;
  const sum = totals(rows, { taxRate, discount, discountType, precision });
  useEffect(() => {
    onTotalsChange?.(sum);
  }, [sum.subtotal, sum.discount, sum.tax, sum.total]); // eslint-disable-line react-hooks/exhaustive-deps -- report only when a number changes
  // read the new total out once typing pauses; only after the user changed something here
  const totalText = summary ? locale.totalNow(money(sum.total)) : '';
  useEffect(() => {
    if (!edited.current || !editable || !totalText) return undefined;
    const t = setTimeout(() => say(totalText), ANNOUNCE_DELAY);
    return () => clearTimeout(t);
  }, [totalText]); // eslint-disable-line react-hooks/exhaustive-deps -- announce only when the total text changes
  const unitOptions = units?.map((u): LineItemsOption => (typeof u === 'object' ? u : { label: u, value: u }));
  const showUnit = units !== undefined || !editable;
  const boxRef = useRef<HTMLDivElement>(null);
  const narrow = useNarrow(boxRef, STACK_BELOW, layout === 'auto');
  const stacked = layout === 'stacked' || (layout === 'auto' && narrow);

  // extra fields from the `columns` prop
  const extras = (extraColumns ?? []).map((c) => ({ ...c, key: c.key ?? c.dataIndex }));
  const columnName = (c: LineItemsColumn<L>) => c.ariaLabel ?? (typeof c.title === 'string' || typeof c.title === 'number' ? String(c.title) : c.dataIndex);

  // messages per line: the built-in checks, then the app's own (which win)
  const messagesOf = (r: L): Partial<Record<string, ReactNode>> => {
    if (!editable) return {};
    const own = errors?.[String(r.key)] ?? {};
    const out: Partial<Record<string, ReactNode>> = {};
    if (validate) for (const [field, text] of Object.entries(lineIssues(r))) out[field] = locale[text as 'qtyPositive' | 'priceNegative'];
    for (const [field, text] of Object.entries(own)) out[field] = text;
    for (const field of Object.keys(out)) if (out[field] == null || out[field] === false || out[field] === '') delete out[field];
    return out;
  };
  const messages = new Map(rows.map((r) => [r.key, messagesOf(r)]));
  const errorOf = (r: L, field: string) => messages.get(r.key)?.[field];
  // field props for an error: red border + aria-invalid, and the message read with the field
  const errorProps = (r: L, field: string) =>
    errorOf(r, field) == null ? {} : { status: 'error' as const, 'aria-describedby': fid(r.key, `${field}-error`) };
  const errorText = (r: L, field: string) => {
    const msg = errorOf(r, field);
    return msg == null ? null : (
      <div id={fid(r.key, `${field}-error`)} {...slot('error', 'mt-0.5 text-left text-xs font-normal break-words text-danger dark:text-danger-light')}>
        {msg}
      </div>
    );
  };

  // what screen readers hear for a field: "Qty, row 2: Work gloves" (no item name: "Qty, row 2")
  const itemText = (r: L) => (itemOptions ? choiceText(itemOptions, r.item) : r.item == null ? '' : String(r.item).trim());
  const positions = new Map(rows.map((r, i) => [r, i]));
  const rowNo = (r: L) => (positions.get(r) ?? rows.indexOf(r)) + 1;
  const nameOf = (field: string, r: L) => locale.fieldLabel(field, rowNo(r), field === locale.item ? '' : itemText(r));

  // one renderer per field, shared by the table and the stacked layout
  const itemField = (v: L['item'], r: L) =>
    !editable ? (
      <span className="break-words">{itemOptions ? choiceText(itemOptions, v) : v}</span>
    ) : (
      <>
        {itemOptions ? (
          <Select
            showSearch
            options={itemOptions}
            value={v}
            onChange={(x: string | number) => update(r.key, { item: x } as Partial<L>)}
            placeholder={locale.itemPlaceholder}
            disabled={disabled}
            id={fid(r.key, 'item')}
            aria-label={nameOf(locale.item, r)}
            className="w-full"
            {...errorProps(r, 'item')}
          />
        ) : (
          <Input
            value={String(v ?? '')}
            onChange={(e) => update(r.key, { item: e.target.value } as Partial<L>)}
            placeholder={locale.itemPlaceholder}
            disabled={disabled}
            id={fid(r.key, 'item')}
            aria-label={nameOf(locale.item, r)}
            {...errorProps(r, 'item')}
          />
        )}
        {errorText(r, 'item')}
      </>
    );
  const qtyField = (v: L['qty'], r: L) =>
    editable ? (
      <>
        <InputNumber
          value={v ?? null}
          min={0}
          controls={false}
          onChange={(x) => update(r.key, { qty: x } as Partial<L>)}
          disabled={disabled}
          id={fid(r.key, 'qty')}
          aria-label={nameOf(locale.qty, r)}
          className="w-full text-right"
          {...errorProps(r, 'qty')}
        />
        {errorText(r, 'qty')}
      </>
    ) : (
      formatAmount(v ?? 0, sep)
    );
  const unitField = (v: L['unit'], r: L) =>
    editable ? (
      <>
        <Select
          options={unitOptions}
          value={v}
          onChange={(x: string | number) => update(r.key, { unit: x } as Partial<L>)}
          disabled={disabled}
          id={fid(r.key, 'unit')}
          aria-label={nameOf(locale.unit, r)}
          className="w-full"
          {...errorProps(r, 'unit')}
        />
        {errorText(r, 'unit')}
      </>
    ) : (
      choiceText(unitOptions, v)
    );
  const priceField = (v: L['price'], r: L) =>
    editable ? (
      <>
        <CurrencyInput
          value={v ?? null}
          min={0}
          prefix={currency || null}
          precision={precision}
          onChange={(x) => update(r.key, { price: x } as Partial<L>)}
          disabled={disabled}
          id={fid(r.key, 'price')}
          aria-label={nameOf(locale.price, r)}
          {...errorProps(r, 'price')}
        />
        {errorText(r, 'price')}
      </>
    ) : (
      money(v ?? 0)
    );
  const extraField = (c: LineItemsColumn<L>, r: L, i: number): ReactNode => {
    const v = c.dataIndex != null ? (r as Record<string, unknown>)[c.dataIndex] : undefined;
    const field = c.dataIndex;
    const id = fid(r.key, `x-${idPart(c.key ?? c.dataIndex)}`);
    if (c.render) {
      const errorId = editable && errorOf(r, field) != null ? fid(r.key, `${field}-error`) : undefined;
      return (
        <>
          {c.render(v, r, { update: (patch) => update(r.key, patch), editable, index: i, id, errorId })}
          {editable && errorText(r, field)}
        </>
      );
    }
    if (!editable) return v as ReactNode;
    return (
      <>
        <Input
          value={String(v ?? '')}
          onChange={(e) => update(r.key, { [c.dataIndex]: e.target.value } as Partial<L>)}
          disabled={disabled}
          id={id}
          aria-label={nameOf(columnName(c), r)}
          {...errorProps(r, field)}
        />
        {errorText(r, field)}
      </>
    );
  };
  // fills its cell (column 48px), so the click area is the full cell width and at least 32px high
  const removeButton = (r: L) => {
    const label = locale.removeLine(rowNo(r), itemText(r));
    return <Button type="text" danger icon={<Trash2 />} id={fid(r.key, 'remove')} aria-label={label} title={label} disabled={disabled} onClick={() => remove(r, rowNo(r) - 1)} className="w-full" />;
  };

  // an input's natural width would widen its column past `width` (the table lays out by content):
  // pin the field to the column width, so the room left goes to the item column
  const fit = <V,>(width: number, render: (v: V, r: L) => ReactNode) => (editable ? (v: V, r: L) => <div style={{ width: width - 16 }}>{render(v, r)}</div> : render);
  const columnList: (TableColumn<L> | null)[] = [
    { title: locale.no, key: 'no', width: 48, align: 'center', render: (_, __, i) => <span className="text-ink/65 dark:text-ink-dark/65">{i + 1}</span> },
    // no width: the item column takes the room the others leave, at least ITEM_MIN (see tableMin)
    { title: locale.item, dataIndex: 'item', render: (v: L['item'], r: L) => <div style={{ minWidth: ITEM_MIN - 16 }}>{itemField(v, r)}</div> },
    { title: locale.qty, dataIndex: 'qty', width: 96, align: 'right', render: fit(96, qtyField) },
    showUnit ? { title: locale.unit, dataIndex: 'unit', width: 112, render: fit(112, unitField) } : null,
    { title: locale.price, dataIndex: 'price', width: 168, align: 'right', render: fit(168, priceField) },
    ...extras.map((c) => ({
      title: c.title,
      key: `x-${c.key}`,
      width: c.width ?? 140,
      align: c.align,
      render: (_: unknown, r: L, i: number) => (editable && !c.render ? <div style={{ width: (c.width ?? 140) - 16 }}>{extraField(c, r, i)}</div> : extraField(c, r, i)),
    })),
    { title: locale.amount, key: 'amount', width: 152, align: 'right', render: (_, r) => <span className="tabular-nums">{money(amountOf(r, precision))}</span> },
    editable ? { title: '', key: 'remove', width: 48, align: 'center', render: (_, r) => removeButton(r) } : null,
  ];
  const columns = columnList.filter((c): c is TableColumn<L> => c !== null);

  // below this the table scrolls sideways instead of squeezing the item column
  const tableMin = columns.reduce((w, c) => w + Number(c.width ?? ITEM_MIN), 0);
  const labelSpan = columns.length - (editable ? 2 : 1);
  const summaryRowProps = (strong: boolean | undefined, base?: string) => (strong ? slot('total', slot.cls('summary-row', base), slot.sty('summary-row')) : slot('summary-row', base));
  const summaryRow = (label: ReactNode, amount: string, strong?: boolean) => (
    <Table.Summary.Row {...summaryRowProps(strong)}>
      <Table.Summary.Cell scope="row" colSpan={labelSpan} align="right" className={cx(!strong && 'font-normal text-ink/70 dark:text-ink-dark/70')}>
        {label}
      </Table.Summary.Cell>
      <Table.Summary.Cell align="right" className={cx('tabular-nums', strong ? 'text-base' : 'font-normal')}>
        {amount}
      </Table.Summary.Cell>
      {editable && <Table.Summary.Cell />}
    </Table.Summary.Row>
  );

  const summaryList: (SummaryLine | false)[] = [
    { key: 'subtotal', label: locale.subtotal, amount: money(sum.subtotal) },
    // a real minus sign (U+2212): screen readers say "minus", not "dash"
    discount > 0 && { key: 'discount', label: `${locale.discount}${discountType === 'percent' ? ` ${pct(discount)}` : ''}`, amount: `\u2212${money(sum.discount)}` },
    taxRate > 0 && { key: 'tax', label: taxLabel ?? `${locale.tax} ${pct(taxRate)}`, amount: money(sum.tax) },
    { key: 'total', label: locale.total, amount: money(sum.total), strong: true },
  ];
  const summaryLines = summaryList.filter((l): l is SummaryLine => l !== false);

  // every message, in line and field order, for the list above the lines
  const fieldOrder = ['item', 'qty', 'unit', 'price', ...extras.map((c) => c.dataIndex)];
  const fieldName = (field: string) => {
    const c = extras.find((x) => x.dataIndex === field);
    if (c) return columnName(c);
    return ({ item: locale.item, qty: locale.qty, unit: locale.unit, price: locale.price } as Record<string, string>)[field] ?? field;
  };
  const fieldId = (r: L, field: string) => {
    const c = extras.find((x) => x.dataIndex === field);
    return c ? fid(r.key, `x-${idPart(c.key)}`) : fid(r.key, field);
  };
  const allErrors = rows.flatMap((r, i) => {
    const m = messages.get(r.key) ?? {};
    const fields = [...fieldOrder.filter((f) => f in m), ...Object.keys(m).filter((f) => !fieldOrder.includes(f))];
    return fields.map((f) => ({ key: `${String(r.key)}-${f}`, row: i + 1, field: f, id: fieldId(r, f), msg: m[f] }));
  });
  const errorSummary =
    allErrors.length > 1 ? (
      <div {...slot('errors', 'mb-2 rounded-lg border border-danger/40 bg-danger/5 px-3 py-2 text-sm dark:border-danger-light/40')}>
        <p className="font-medium text-danger-strong dark:text-danger-light">{locale.errorCount(allErrors.length)}</p>
        <ul className="mt-1 list-disc pl-5">
          {allErrors.map((e) => (
            <li key={e.key}>
              <a
                href={`#${e.id}`}
                className="text-danger-strong underline underline-offset-2 dark:text-danger-light"
                onClick={(ev) => {
                  const el = document.getElementById(e.id);
                  if (!el) return;
                  ev.preventDefault();
                  el.focus();
                }}
              >
                {locale.errorAt(e.row, fieldName(e.field))}
              </a>
              : {e.msg}
            </li>
          ))}
        </ul>
      </div>
    ) : null;

  const canAdd = editable && !disabled;
  const emptyText = canAdd ? `${locale.empty}${/[.!?]$/.test(locale.empty) ? '' : '.'} ${locale.emptyHint}` : locale.empty;
  const fieldLabel = 'mb-0.5 block text-xs text-ink/65 dark:text-ink-dark/65';
  // the visible label is tied to its field (clicking it focuses the field); the field's own name adds the line
  const labelled = (r: L, field: string, text: ReactNode, control: ReactNode) => (
    <>
      <label htmlFor={fid(r.key, field)} className={fieldLabel}>
        {text}
      </label>
      {control}
    </>
  );
  const stackedView = (
    <>
      {rows.length === 0 ? (
        <div {...slot('empty', 'rounded-lg border border-line px-3 py-6 text-center text-sm text-ink/65 dark:border-line-dark dark:text-ink-dark/65')}>{emptyText}</div>
      ) : (
        <ol className="divide-y divide-line rounded-lg border border-line dark:divide-line-dark dark:border-line-dark">
          {rows.map((r, i) => (
            <li key={r.key} {...slot('row', 'flex gap-2 p-3')}>
              <span className={cx('w-5 shrink-0 text-sm text-ink/65 tabular-nums dark:text-ink-dark/65', editable && 'pt-1.5')}>{i + 1}</span>
              <div className="grid min-w-0 flex-1 gap-2">
                <div className={cx('min-w-0', !editable && 'font-medium')}>{itemField(r.item, r)}</div>
                {editable ? (
                  <div className={cx('grid gap-2', showUnit ? 'grid-cols-2' : 'grid-cols-1')}>
                    <div>{labelled(r, 'qty', locale.qty, qtyField(r.qty, r))}</div>
                    {showUnit && <div>{labelled(r, 'unit', locale.unit, unitField(r.unit, r))}</div>}
                    <div className={cx(showUnit && 'col-span-2')}>{labelled(r, 'price', locale.price, priceField(r.price, r))}</div>
                    {extras.map((c) => (
                      <div key={c.key} className={cx(showUnit && 'col-span-2')}>
                        {labelled(r, `x-${idPart(c.key)}`, c.title, extraField(c, r, i))}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-sm text-ink/70 tabular-nums dark:text-ink-dark/70">
                    {qtyField(r.qty, r)}
                    {showUnit && r.unit != null && r.unit !== '' ? ` ${choiceText(unitOptions, r.unit)}` : ''} × {priceField(r.price, r)}
                    {extras.map((c) => (
                      <div key={c.key}>
                        <span className="text-ink/65 dark:text-ink-dark/65">{c.title}: </span>
                        {extraField(c, r, i)}
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="text-ink/65 dark:text-ink-dark/65">{locale.amount}</span>
                  <span className="font-medium tabular-nums">{money(amountOf(r, precision))}</span>
                </div>
              </div>
              {editable && <div className="-mr-1 w-10 shrink-0">{removeButton(r)}</div>}
            </li>
          ))}
        </ol>
      )}
      {summary && !summaryRender && (
        <dl {...slot('summary', 'mt-2 grid gap-1 px-3 text-sm')}>
          {summaryLines.map((l) => (
            <div key={l.key} {...summaryRowProps(l.strong, cx('flex items-baseline justify-between gap-4', l.strong && 'border-t border-line pt-1.5 dark:border-line-dark'))}>
              <dt className={cx(l.strong ? 'font-semibold' : 'text-ink/70 dark:text-ink-dark/70')}>{l.label}</dt>
              <dd className={cx('tabular-nums', l.strong && 'text-base font-semibold')}>{l.amount}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );

  // row / cell / summary of the table view go to the table's own parts
  const tableParts = classNames && (classNames.row || classNames.cell || classNames.summary) ? { row: classNames.row, cell: classNames.cell, summary: classNames.summary } : undefined;
  const tableStyles = styles && (styles.row || styles.cell || styles.summary) ? { row: styles.row, cell: styles.cell, summary: styles.summary } : undefined;
  const tableView = (
    <Table
      aria-label={ariaLabel ?? (ariaLabelledby ? undefined : locale.table)}
      aria-labelledby={ariaLabelledby}
      className={slot.cls('table')}
      style={slot.sty('table')}
      classNames={tableParts}
      styles={tableStyles}
      size="small"
      rowKey="key"
      dataSource={rows}
      columns={columns}
      pagination={false}
      // a fixed minimum instead of 'max-content': inputs have a wide natural width that would push the
      // table past its container; below it the table scrolls sideways (layout="auto" stacks instead)
      scroll={{ x: tableMin }}
      locale={{ emptyText }}
      summary={
        summary && !summaryRender
          ? () => (
              <>
                {summaryLines.map((l) => (
                  <Fragment key={l.key}>{summaryRow(l.label, l.amount, l.strong)}</Fragment>
                ))}
              </>
            )
          : undefined
      }
    />
  );

  // the cells are fields of their own: they must not take the Form.Item id / label meant for the whole list
  return (
    <FormItemContext.Provider value={NO_ITEM}>
      {/* w-full min-w-0: inside a flex row (a Form.Item) the table must not stretch the field past its column */}
      <div ref={boxRef} {...rest} aria-label={stacked ? ariaLabel : undefined} aria-labelledby={stacked ? ariaLabelledby : undefined} {...slot('root', 'w-full min-w-0')}>
        {errorSummary}
        {stacked ? stackedView : tableView}
        {summary && summaryRender && <div {...slot('summary', 'mt-2')}>{summaryRender(sum, { lines: rows, money })}</div>}
        {editable && (
          // always in the page, so screen readers hear the notice when it appears; it stays until used or closed
          <div role="status" {...slot('notice', cx(canUndo && 'mt-2 flex flex-wrap items-center gap-x-2 rounded-lg bg-page px-3 py-1 text-sm dark:bg-page-dark'))}>
            {canUndo && removed && (
              <>
                <span className="mr-auto">{locale.removed(removed.index + 1)}</span>
                <Button type="link" onClick={undo} disabled={disabled}>
                  {locale.undo}
                </Button>
                <Button type="text" icon={<X />} aria-label={locale.dismiss} title={locale.dismiss} onClick={dismiss} />
              </>
            )}
          </div>
        )}
        {editable && (
          <Button type="dashed" block icon={<Plus />} onClick={add} disabled={disabled} id={addId} className={slot.cls('add', 'mt-2')} style={slot.sty('add')}>
            {locale.add}
          </Button>
        )}
        {editable && (
          <div className="sr-only" aria-live="polite" aria-atomic="true">
            {announce}
          </div>
        )}
      </div>
    </FormItemContext.Provider>
  );
}
