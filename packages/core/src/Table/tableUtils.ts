/*
 * Pure data helpers of Table: reading values, column keys, sorting, filter-row matching, grouping,
 * aggregates and CSV export.
 */

/** A column dataIndex: one key, or a path of keys into nested objects. */
export type DataIndex = string | number | readonly (string | number)[];

/** The column filterType of the filter row. */
export type FilterType = 'text' | 'number' | 'date' | 'boolean' | (string & {});

/** A filter-row value of one column. */
export interface RowFilter {
  operator?: string;
  value?: unknown;
}

/** A column's aggregate: a built-in name, or a function of the rows. */
export type Aggregate<R = unknown> = 'sum' | 'avg' | 'min' | 'max' | 'count' | ((rows: R[]) => unknown);

/**
 * The column fields these helpers read (the Table column has more). Helpers that never call the
 * callbacks take TableUtilColumn<never>, which a column of any record type fits.
 */
export interface TableUtilColumn<R = unknown> {
  key?: string;
  dataIndex?: DataIndex;
  title?: unknown;
  exportTitle?: string;
  exportable?: boolean;
  exportValue?: (value: unknown, record: R, index: number) => unknown;
  exportNumFmt?: string;
  width?: number | string;
  aggregate?: Aggregate<R>;
}

/** A sheet as writeXlsx takes it. */
export interface TableXlsxSheet {
  name: string;
  header: boolean;
  columns: { width: number; numFmt?: string }[];
  rows: (string | number | boolean | Date | null)[][];
}

const toPath = (dataIndex: DataIndex): (string | number)[] => ([] as (string | number)[]).concat(dataIndex);

export const VALUELESS = ['isempty', 'isnotempty'];
export const defaultOperator = (type?: FilterType): string => (type === 'text' ? 'contains' : 'eq');

/** dataIndex 'name' reads record.name, ['vendor', 'name'] reads record.vendor.name. */
export const getValue = (record: unknown, dataIndex: DataIndex | undefined): unknown =>
  dataIndex === undefined
    ? undefined
    : toPath(dataIndex).reduce<unknown>((v, k) => (v as Record<string | number, unknown> | null | undefined)?.[k], record);

export const columnKey = (col: TableUtilColumn<never>, i: number): string =>
  col.key ?? (col.dataIndex !== undefined ? toPath(col.dataIndex).join('.') : `col-${i}`);

/** Default comparison for `sorter: true`: numbers numerically, Dates by time, everything else as text. */
// one collator for every comparison: building one per call (localeCompare with options) makes
// sorting tens of thousands of rows take seconds
let COLLATOR: Intl.Collator | undefined;
const collator = () => (COLLATOR ??= new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }));

// null, undefined, '', NaN and an invalid Date are blank: they sort last
const isBlank = (v: unknown): boolean =>
  v === null || v === undefined || v === '' || (typeof v === 'number' && Number.isNaN(v)) || (v instanceof Date && Number.isNaN(v.getTime()));

export function defaultCompare(a: unknown, b: unknown): number {
  if (a === b) return 0;
  const blankA = isBlank(a);
  const blankB = isBlank(b);
  if (blankA || blankB) return blankA && blankB ? 0 : blankA ? 1 : -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  return collator().compare(String(a), String(b));
}

/**
 * Whether any filter narrows the rows: a column filter menu with a value chosen, or a filter-row cell
 * with a value or a valueless operator (is empty / is not empty).
 */
export function hasActiveFilters(
  filters: Readonly<Record<string, readonly unknown[] | null | undefined>> = {},
  rowFilters: Readonly<Record<string, RowFilter | null | undefined>> = {}
): boolean {
  if (Object.values(filters).some((v) => (v?.length ?? 0) > 0)) return true;
  return Object.values(rowFilters).some((f) => !!f && (VALUELESS.includes(f.operator ?? '') || (f.value !== '' && f.value !== undefined && f.value !== null)));
}

/** What the table body shows instead of (or as) its rows. */
export type TableBodyState = 'rows' | 'skeleton' | 'error' | 'noResults' | 'empty';

/** Input of tableBodyState(). */
export interface TableBodyStateInput {
  /** the table is loading its data */
  loading?: boolean;
  /** the data could not be loaded */
  error?: unknown;
  /** rows the table was given (dataSource length) */
  dataCount: number;
  /** rows left after filtering (before paging) */
  shownCount: number;
  /** a filter is active (hasActiveFilters) */
  filtered?: boolean;
}

/**
 * The one state the body shows, so "loading", "could not load", "no data yet" and "nothing matches the
 * filters" never look alike:
 * - skeleton: loading with no rows yet (rows already there keep showing under the loading overlay);
 * - error: the load failed (and no new load is running);
 * - noResults: there are rows, but the filters hide them all;
 * - empty: there are no rows at all.
 */
export function tableBodyState({ loading, error, dataCount, shownCount, filtered }: TableBodyStateInput): TableBodyState {
  if (loading && dataCount === 0) return 'skeleton';
  if (error && !loading) return 'error';
  if (shownCount > 0) return 'rows';
  return filtered && dataCount > 0 ? 'noResults' : 'empty';
}

/** A locale text: plain text, or a function of some values (a text given as JSON can only be plain). */
export type TableText<A extends unknown[]> = string | ((...args: A) => string);

/** The text of a locale entry that may be a function. */
export const tableText = <A extends unknown[]>(text: TableText<A> | null | undefined, ...args: A): string =>
  typeof text === 'function' ? text(...args) : String(text ?? '');

/** [from, to] (1-based) of the rows on page `current`; [0, 0] without rows. */
export function pageRange(current: number, pageSize: number, total: number): [number, number] {
  if (total <= 0) return [0, 0];
  const size = Math.max(1, pageSize);
  const from = Math.min(total, (Math.max(1, current) - 1) * size + 1);
  return [from, Math.min(from + size - 1, total)];
}

/** One active filter, shown as a tag that can be removed. */
export interface ActiveFilter {
  /** the column key */
  key: string;
  /** 'menu': the column's filter menu (filters); 'row': its filter-row cell */
  kind: 'menu' | 'row';
  /** the column title as text */
  title: string;
  /** what the filter keeps, e.g. 'Open, Draft' or 'Contains alfa' */
  text: string;
}

/** The column fields activeFilterList() reads. */
export interface ActiveFilterColumn extends TableUtilColumn<never> {
  _key: string;
  filters?: readonly { text?: unknown; value: unknown }[];
  filterType?: FilterType | false;
}

/** Texts activeFilterList() uses for filter-row values. */
export interface ActiveFilterTexts {
  filterOperators?: Partial<Record<string, string>>;
  yes?: string;
  no?: string;
}

const plain = (v: unknown): string | null => (typeof v === 'string' || typeof v === 'number' ? String(v) : null);

/**
 * Every active filter in column order: chosen values of a column filter menu, and filter-row cells with a
 * value or a valueless operator (only when `withRow`). Columns not in `columns` are left out.
 */
export function activeFilterList(
  columns: readonly ActiveFilterColumn[],
  filters: Readonly<Record<string, readonly unknown[] | null | undefined>> = {},
  rowFilters: Readonly<Record<string, RowFilter | null | undefined>> = {},
  texts: ActiveFilterTexts = {},
  withRow = true
): ActiveFilter[] {
  const out: ActiveFilter[] = [];
  for (const c of columns) {
    const title = titleText(c) || c._key;
    const chosen = filters[c._key];
    if (chosen?.length && c.filters?.length) {
      const text = chosen.map((v) => plain(c.filters?.find((f) => f.value === v)?.text) ?? String(v)).join(', ');
      out.push({ key: c._key, kind: 'menu', title, text });
    }
    const rf = withRow && c.filterType !== false && c.dataIndex !== undefined ? rowFilters[c._key] : undefined;
    if (!rf) continue;
    const type = c.filterType || 'text';
    const op = rf.operator ?? defaultOperator(type);
    const opText = texts.filterOperators?.[op] ?? op;
    if (VALUELESS.includes(op)) {
      out.push({ key: c._key, kind: 'row', title, text: opText });
      continue;
    }
    if (rf.value === '' || rf.value === undefined || rf.value === null) continue;
    const value = type === 'boolean' ? (String(rf.value) === 'true' ? (texts.yes ?? 'Yes') : (texts.no ?? 'No')) : String(rf.value);
    out.push({ key: c._key, kind: 'row', title, text: type === 'boolean' ? value : `${opText} ${value}` });
  }
  return out;
}

/** A plain-text name of a row for screen readers: the first column value that is text or a number (null when none). */
export function rowLabel(record: unknown, columns: readonly TableUtilColumn<never>[]): string | null {
  for (const c of columns) {
    if (c.dataIndex === undefined) continue;
    const v = plain(getValue(record, c.dataIndex));
    if (v !== null && v.trim() !== '') return v;
  }
  return null;
}

/**
 * Whether a column with `responsive` (breakpoint names, e.g. ['md']) shows on the current screens: it shows
 * when the window is at least as wide as one of them. No list (or an empty one) = always shown.
 */
export const shownOnScreens = (responsive: readonly string[] | null | undefined, screens: Readonly<Record<string, boolean>>): boolean =>
  !responsive?.length || responsive.some((bp) => !!screens[bp]);

/** Number of placeholder rows while loading: as many as a page, at most 5 (a taller block only shifts the page when data arrives). */
export const skeletonRowCount = (pageSize?: number | false): number => Math.max(1, Math.min(5, pageSize || 5));

/** Width of a placeholder bar (CSS percentage), varied per row and column so the block reads as text, not a grid. */
export const skeletonWidth = (row: number, col: number): string => `${[70, 45, 85, 60, 75][(row * 3 + col) % 5]}%`;

/** Filter row matching, per column filterType. */
export function matchesRowFilter(value: unknown, filter: RowFilter | null | undefined, type?: FilterType): boolean {
  if (!filter) return true;
  const operator = filter.operator ?? defaultOperator(type);
  const empty = value === null || value === undefined || value === '';
  if (operator === 'isempty') return empty;
  if (operator === 'isnotempty') return !empty;
  if (filter.value === '' || filter.value === undefined) return true;
  if (type === 'boolean') return Boolean(value) === (filter.value === 'true');
  if (type === 'number' || type === 'date') {
    const norm = (v: unknown): number | null => {
      if (v === null || v === undefined || v === '') return null;
      if (type === 'number') return Number(v);
      // "2026-12-01" is read by Date as UTC midnight, a datetime or Date as local time: read plain
      // dates as local too, so "equals" matches the same calendar day in every timezone
      const plain = typeof v === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
      const d = plain ? new Date(+plain[1], +plain[2] - 1, +plain[3]) : new Date(v as string | number | Date);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    };
    const x = norm(value);
    const y = norm(filter.value);
    if (y === null || Number.isNaN(y)) return true;
    if (x === null) return false;
    switch (operator) {
      case 'neq': return x !== y;
      case 'gt': return x > y;
      case 'gte': return x >= y;
      case 'lt': return x < y;
      case 'lte': return x <= y;
      default: return x === y;
    }
  }
  const a = String(value ?? '').toLowerCase();
  const b = String(filter.value).toLowerCase();
  switch (operator) {
    case 'doesnotcontain': return !a.includes(b);
    case 'startswith': return a.startsWith(b);
    case 'endswith': return a.endsWith(b);
    case 'eq': return a === b;
    case 'neq': return a !== b;
    default: return a.includes(b);
  }
}

/** The group key of a record: groupBy is a dataIndex or a function (record) => key. */
export const groupKeyOf = <R>(record: R, groupBy: DataIndex | ((record: R) => unknown)): unknown => (typeof groupBy === 'function' ? groupBy(record) : getValue(record, groupBy));

/**
 * Splits rows into groups in order of first appearance, keeping the rows' order inside each group.
 */
export function groupRows<R>(rows: readonly R[], groupBy: DataIndex | ((record: R) => unknown)): { key: unknown; rows: R[] }[] {
  const groups = new Map<unknown, R[]>();
  for (const r of rows) {
    const k = groupKeyOf(r, groupBy);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(r);
  }
  return [...groups].map(([key, list]) => ({ key, rows: list }));
}

/**
 * Value of a column's aggregate over rows: 'sum' | 'avg' | 'min' | 'max' (numbers only, blanks skipped),
 * 'count' (all rows), or a function (rows) => value. undefined when the column has none.
 */
export function aggregate<R>(rows: R[], column: TableUtilColumn<R>): unknown {
  const how = column.aggregate;
  if (!how) return undefined;
  if (typeof how === 'function') return how(rows);
  if (how === 'count') return rows.length;
  const nums = rows
    .map((r) => getValue(r, column.dataIndex))
    .filter((v) => v !== null && v !== undefined && v !== '')
    .map(Number)
    .filter((n) => Number.isFinite(n));
  if (how === 'sum') return nums.reduce((a, b) => a + b, 0);
  if (!nums.length) return undefined;
  if (how === 'avg') return nums.reduce((a, b) => a + b, 0) / nums.length;
  if (how === 'min') return Math.min(...nums);
  if (how === 'max') return Math.max(...nums);
  return undefined;
}

/** A Date as local 'YYYY-MM-DD', plus ' HH:mm' (':ss' when set) when it is not midnight; '' when invalid. */
function dateText(d: Date): string {
  if (Number.isNaN(d.getTime())) return '';
  const p = (n: number): string => String(n).padStart(2, '0');
  const day = `${String(d.getFullYear()).padStart(4, '0')}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  const h = d.getHours();
  const m = d.getMinutes();
  const sec = d.getSeconds();
  if (!h && !m && !sec) return day;
  return `${day} ${p(h)}:${p(m)}${sec ? `:${p(sec)}` : ''}`;
}

/** Plain value of a cell for export / print: column.exportValue, else the raw value (objects become ''). */
export function exportCell<R>(record: R, column: TableUtilColumn<R>, index: number): string | number | boolean | bigint {
  const raw = getValue(record, column.dataIndex);
  const v = column.exportValue ? column.exportValue(raw, record, index) : raw;
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return dateText(v);
  // non-objects: in practice strings, numbers, booleans (a function or symbol value is passed through as before)
  return typeof v === 'object' ? '' : (v as string | number | boolean | bigint);
}

/** Columns that take part in export / print: the ones with a dataIndex or exportValue, and a text title. */
export const exportColumns = <C extends TableUtilColumn<never>>(columns: readonly C[]): C[] => columns.filter((c) => c.exportable !== false && (c.dataIndex !== undefined || c.exportValue));

/** A column's title as plain text (for export / print / the column chooser). */
export const titleText = (c: TableUtilColumn<never>): string =>
  typeof c.title === 'string' || typeof c.title === 'number' ? String(c.title) : (c.exportTitle ?? c.key ?? toPath(c.dataIndex ?? '').join('.'));

/**
 * A sheet for writeXlsx (src/lib/xlsx): a bold title row, then one row per record. Numbers, booleans
 * and dates keep their type (so the spreadsheet can sum and sort them); column.exportNumFmt sets a
 * number format (e.g. '#,##0'), and a pixel column.width becomes a character width.
 */
export function toXlsxSheet<R>(columns: readonly TableUtilColumn<R>[], rows: readonly R[], name = 'Sheet1'): TableXlsxSheet {
  const cols = exportColumns(columns);
  const cell = (record: R, c: TableUtilColumn<R>, i: number): string | number | boolean | Date | null => {
    const raw = getValue(record, c.dataIndex);
    const v = c.exportValue ? c.exportValue(raw, record, i) : raw;
    if (v === null || v === undefined) return null;
    if (v instanceof Date || typeof v === 'number' || typeof v === 'boolean') return v;
    return typeof v === 'object' ? null : String(v);
  };
  return {
    name,
    header: true,
    columns: cols.map((c) => ({
      width: typeof c.width === 'number' ? Math.round(c.width / 7) : Math.min(40, Math.max(10, (c.exportTitle ?? titleText(c)).length + 4)),
      numFmt: c.exportNumFmt,
    })),
    rows: [cols.map((c) => c.exportTitle ?? titleText(c)), ...rows.map((r, i) => cols.map((c) => cell(r, c, i)))],
  };
}

const FORMULA_START = /^[=+\-@\t\r]/;
const PLAIN_NUMBER = /^[+-]?(\d+([.,]\d+)*|\d*[.,]\d+)$/;

/**
 * A cell value that a spreadsheet will not run as a formula: text starting with = + - @ tab or CR
 * gets a leading apostrophe (a vendor named '=HYPERLINK(...)' stays text when the CSV is opened in
 * Excel). Numbers, and text that is just a number such as '-12,5', are kept as they are.
 */
export function csvSafe(value: unknown): string {
  if (typeof value === 'number' || typeof value === 'bigint') return String(value);
  const t = String(value ?? '');
  return FORMULA_START.test(t) && !PLAIN_NUMBER.test(t) ? `'${t}` : t;
}

/**
 * CSV text (RFC 4180 quoting) of rows: a header line of titles, then one line per row. Cells that
 * would run as a formula in a spreadsheet are neutralised (see csvSafe).
 * @param separator  ',' by default; Excel set to Indonesian regional settings expects ';'
 */
export function toCsv<R>(columns: readonly TableUtilColumn<R>[], rows: readonly R[], separator = ','): string {
  const cols = exportColumns(columns);
  const quote = (v: unknown): string => {
    const t = csvSafe(v);
    // quote on the actual separator too (a tab, say), as well as ',' and ';' for either Excel setting
    return /[",\n\r;]/.test(t) || (separator !== '' && t.includes(separator)) || t !== t.trim() ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const lines = [cols.map((c) => quote(c.exportTitle ?? titleText(c))).join(separator)];
  rows.forEach((r, i) => lines.push(cols.map((c) => quote(exportCell(r, c, i))).join(separator)));
  return lines.join('\r\n');
}
