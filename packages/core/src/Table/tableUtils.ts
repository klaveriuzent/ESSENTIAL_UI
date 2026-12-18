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
