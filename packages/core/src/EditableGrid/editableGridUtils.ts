/*
 * Logic of EditableGrid, kept free of React so tests/core/editableGrid.test.js can run it:
 * reading typed / pasted values per column type, validation, ranges, clipboard (TSV), paste, fill down.
 */

/** A grid row: values by column key. */
export type GridRow = { [key: string]: unknown };

/** Group / decimal separators of numbers. */
export interface NumberSeparators {
  group?: string;
  decimal?: string;
}

export type GridColumnType = 'text' | 'number' | 'currency' | 'date' | 'select' | (string & {});

/** An option of a select column: a plain value, or { value, label }. */
export type GridOption = string | number | boolean | { value: unknown; label?: unknown; [extra: string]: unknown };

export type CellStatus = 'error' | 'warning' | 'success';

/** A column total: a built-in name, or a function of the values and rows. */
export type GridSummary<R extends GridRow = GridRow> = 'sum' | 'avg' | 'min' | 'max' | 'count' | ((values: unknown[], rows: R[]) => unknown);

/**
 * The column fields these helpers read (the EditableGrid column has more). Callbacks use method
 * syntax so a column typed for a specific row type still fits the plain GridRow helpers.
 */
export interface GridColumn<R extends GridRow = GridRow> {
  key: string;
  type?: GridColumnType;
  options?: readonly GridOption[];
  precision?: number;
  min?: number;
  max?: number;
  readOnly?: boolean;
  required?: boolean | string | ((row: R) => boolean | string | null | undefined);
  summary?: GridSummary<R>;
  parse?(text: unknown): unknown;
  format?(value: unknown): string;
  validate?(value: unknown, row: R | undefined): string | null | undefined | false;
  cellStatus?(value: unknown, row: R, rowIndex: number): unknown;
}

/** A problem with a cell. */
export interface CellProblem {
  code: 'required' | 'custom' | 'number' | 'date' | 'option' | 'min' | 'max';
  message?: string;
  limit?: number;
}

/** A cell position. */
export interface CellPos {
  r: number;
  c: number;
}

/** A rectangular range of cells (inclusive). */
export interface CellRange {
  top: number;
  left: number;
  bottom: number;
  right: number;
}

/** Number separators: rupiah style by default ("1.250.000,50"). */
export const ID_NUMBERS = { group: '.', decimal: ',' };

/**
 * A number from text typed or pasted by a person, in either style: "1.250.000,5", "1,250,000.5",
 * "1250000", "12,5", "Rp 2.500", "-3". With only one kind of separator, a lone separator followed by
 * exactly 3 digits is read as a thousands group ("2.500" -> 2500) unless it matches `decimal`.
 * Returns null for empty text and NaN for text that is not a number.
 */
export function parseNumber(text: unknown, { decimal = ID_NUMBERS.decimal }: NumberSeparators = {}): number | null {
  if (typeof text === 'number') return Number.isFinite(text) ? text : NaN;
  let s = String(text ?? '')
    .replace(/[\s ]/g, '')
    .replace(/^(rp|idr|usd|\$|€)/i, '');
  // the sign or brackets may sit outside the currency ("-Rp2.500,00", "(Rp2.500)"); "−" is a minus too
  s = s.replace(/^−/, '-').replace(/^([-(])(rp|idr|usd|\$|€)/i, '$1');
  if (s === '' || s === '-') return null;
  const negative = /^-|^\(.*\)$/.test(s);
  s = s.replace(/^[-(]|\)$/g, '');
  if (!/^[\d.,]+$/.test(s)) return NaN;
  const dots = (s.match(/\./g) ?? []).length;
  const commas = (s.match(/,/g) ?? []).length;
  let normalized: string;
  if (dots && commas) {
    // the separator that comes last marks the decimals
    const dec = s.lastIndexOf('.') > s.lastIndexOf(',') ? '.' : ',';
    const group = dec === '.' ? ',' : '.';
    normalized = s.split(group).join('').replace(dec, '.');
  } else if (dots || commas) {
    const sep = dots ? '.' : ',';
    const count = dots || commas;
    const tail = s.slice(s.lastIndexOf(sep) + 1);
    // "1.250.000" or "2.500": groups of three after every separator
    const grouped = count > 1 || (tail.length === 3 && sep !== decimal);
    normalized = grouped ? s.split(sep).join('') : s.replace(sep, '.');
    if (count > 1 && !s.split(sep).slice(1).every((g) => g.length === 3)) return NaN;
  } else normalized = s;
  const n = Number(normalized);
  if (!Number.isFinite(n)) return NaN;
  return negative ? -n : n;
}

/**
 * "1.250.000,5" style text of a number (precision: fixed decimals, else up to 6 as needed).
 */
export function formatNumber(
  n: number | null | undefined,
  { group = ID_NUMBERS.group, decimal = ID_NUMBERS.decimal, precision }: NumberSeparators & { precision?: number } = {},
): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '';
  const fixed = precision !== undefined ? Math.abs(n).toFixed(precision) : String(Math.round(Math.abs(n) * 1e6) / 1e6);
  const [int, dec] = fixed.split('.');
  return (n < 0 ? '-' : '') + int.replace(/\B(?=(\d{3})+(?!\d))/g, group) + (dec ? decimal + dec : '');
}

const pad2 = (n: number): string => String(n).padStart(2, '0');
/** "2026-12-04" of a Date (local date). */
export const isoDate = (d: Date): string => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/**
 * An ISO date string from typed / pasted text: "2026-12-04", "04/12/2026" or "4-12-2026" (day first),
 * a Date, or a spreadsheet serial number. null for empty, undefined when it is not a date.
 */
export function parseDate(value: unknown): string | null | undefined {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? undefined : isoDate(value);
  if (typeof value === 'number') {
    const d = new Date(Date.UTC(1899, 11, 30) + Math.round(value * 86400000));
    return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
  }
  const s = String(value).trim();
  let y: number;
  let m: number;
  let d: number;
  let match = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (match) [, y, m, d] = match.map(Number);
  else if ((match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s))) [, d, m, y] = match.map(Number);
  else return undefined;
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return undefined;
  return isoDate(date);
}

/** Options of a select column as [{ value, label }]. */
export const optionsOf = (column: Pick<GridColumn<never>, 'options'>): { value: unknown; label?: unknown; [extra: string]: unknown }[] =>
  (column.options ?? []).map((o) => (o !== null && typeof o === 'object' ? o : { value: o, label: String(o) }));

/**
 * A cell value from text (typing, pasting): { value } or { value, error } when it cannot be read.
 * Text that cannot be read is kept as typed so the person can fix it.
 */
export function parseCell(
  column: GridColumn<never>,
  text: unknown,
  numbers: NumberSeparators = ID_NUMBERS,
): { value: unknown; error?: 'number' | 'date' | 'option' } {
  const type = column.type ?? 'text';
  if (column.parse) return { value: column.parse(text) };
  const raw = typeof text === 'string' ? text.trim() : text;
  if (raw === '' || raw === null || raw === undefined) return { value: null };
  if (type === 'number' || type === 'currency') {
    const n = parseNumber(raw, numbers);
    return Number.isNaN(n) ? { value: raw, error: 'number' } : { value: n };
  }
  if (type === 'date') {
    const d = parseDate(raw);
    return d === undefined ? { value: raw, error: 'date' } : { value: d };
  }
  if (type === 'select') {
    const opts = optionsOf(column);
    const t = String(raw).toLowerCase();
    const hit = opts.find((o) => String(o.value).toLowerCase() === t) ?? opts.find((o) => String(o.label).toLowerCase() === t);
    return hit ? { value: hit.value } : { value: raw, error: 'option' };
  }
  return { value: typeof raw === 'string' ? raw : String(raw) };
}

/** Text shown in a cell (and copied to the clipboard). */
export function displayCell(column: Pick<GridColumn, 'type' | 'format' | 'precision' | 'options'>, value: unknown, numbers: NumberSeparators = ID_NUMBERS, currencySymbol = 'Rp'): string {
  if (value === null || value === undefined || value === '') return '';
  if (column.format) return column.format(value);
  const type = column.type ?? 'text';
  if ((type === 'number' || type === 'currency') && typeof value === 'number') {
    const text = formatNumber(value, { ...numbers, precision: column.precision });
    return type === 'currency' && currencySymbol ? `${currencySymbol} ${text}` : text;
  }
  // option labels are text (cell display and the clipboard read them as strings)
  if (type === 'select') return (optionsOf(column).find((o) => o.value === value)?.label as string | undefined) ?? String(value);
  if (type === 'date' && typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-');
    return `${d}/${m}/${y}`;
  }
  return String(value);
}

/**
 * Problem with an empty cell: column.required is true, or a function (row) that returns true (the
 * built-in "Required" text) or a message string, e.g. "a reason is needed when the count differs".
 */
export function requiredProblem<R extends GridRow>(column: GridColumn<R>, row: R | null | undefined): CellProblem | null {
  const rule = typeof column.required === 'function' ? column.required(row ?? ({} as R)) : column.required;
  if (!rule) return null;
  return typeof rule === 'string' ? { code: 'custom', message: rule } : { code: 'required' };
}

/**
 * Problem with a cell, as { code, message? } or null: 'required', 'number', 'date', 'option',
 * 'min', 'max', or column.validate(value, row) returning a message. An empty cell only checks
 * column.required (true or a function of the row, see requiredProblem).
 */
export function validateCell<R extends GridRow>(column: GridColumn<R>, value: unknown, row?: R): CellProblem | null {
  const type = column.type ?? 'text';
  const empty = value === null || value === undefined || value === '';
  if (empty) return requiredProblem(column, row);
  if ((type === 'number' || type === 'currency') && typeof value !== 'number') return { code: 'number' };
  if (type === 'date' && parseDate(value) === undefined) return { code: 'date' };
  if (type === 'select' && !optionsOf(column).some((o) => o.value === value)) return { code: 'option' };
  if (typeof value === 'number') {
    if (column.min !== undefined && value < column.min) return { code: 'min', limit: column.min };
    if (column.max !== undefined && value > column.max) return { code: 'max', limit: column.max };
  }
  const custom = column.validate?.(value, row);
  return custom ? { code: 'custom', message: custom } : null;
}

export const CELL_STATUSES: CellStatus[] = ['error', 'warning', 'success'];

/** column.cellStatus(value, row, rowIndex) as 'error' | 'warning' | 'success', or null for anything else. */
export function cellStatusOf<R extends GridRow>(column: GridColumn<R>, value: unknown, row: R, rowIndex: number): CellStatus | null {
  const status = column.cellStatus?.(value, row, rowIndex);
  return CELL_STATUSES.includes(status as CellStatus) ? (status as CellStatus) : null;
}

/** Errors of all rows: Map "rowIndex:columnKey" -> problem. Blank rows (nothing filled) are skipped. */
export function validateRows<R extends GridRow>(rows: readonly R[], columns: readonly GridColumn<R>[]): Map<string, CellProblem> {
  const errors = new Map<string, CellProblem>();
  rows.forEach((row, r) => {
    if (isBlankRow(row, columns)) return;
    columns.forEach((c) => {
      const problem = validateCell(c, row[c.key], row);
      if (problem) errors.set(`${r}:${c.key}`, problem);
    });
  });
  return errors;
}

/** Whether a row has no value in any of the columns. */
export const isBlankRow = (row: GridRow, columns: readonly Pick<GridColumn<never>, 'key'>[]): boolean => columns.every((c) => row[c.key] === null || row[c.key] === undefined || row[c.key] === '');

/** A selection as { top, left, bottom, right } from two corner cells { r, c }. */
export const normalizeRange = (a: CellPos, b: CellPos): CellRange => ({
  top: Math.min(a.r, b.r),
  bottom: Math.max(a.r, b.r),
  left: Math.min(a.c, b.c),
  right: Math.max(a.c, b.c),
});

/**
 * Tab-separated text of a range (what spreadsheets put on the clipboard); quotes cells with tabs / line breaks.
 * Cells starting with = + - @ are copied as they are (no apostrophe, so copy and paste inside the app keeps the
 * exact values); a spreadsheet the text is pasted into may treat them as formulas, unlike toCsv which neutralises them.
 */
export function rangeToTsv<R extends GridRow, C extends Pick<GridColumn<never>, 'key'>>(
  rows: readonly (R | undefined)[],
  columns: readonly C[],
  range: CellRange,
  display: (column: C, value: unknown) => string,
): string {
  const out: string[] = [];
  for (let r = range.top; r <= range.bottom; r++) {
    const line: string[] = [];
    for (let c = range.left; c <= range.right; c++) {
      const t = display(columns[c], rows[r]?.[columns[c].key]);
      line.push(/[\t\n"]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t);
    }
    out.push(line.join('\t'));
  }
  return out.join('\n');
}

/** Cells of tab-separated clipboard text (quoted cells may hold tabs and line breaks); trailing empty line dropped. */
export function parseTsv(text: unknown): string[][] {
  const s = String(text ?? '').replace(/\r\n?/g, '\n');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"' && s[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === '\t') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/** What a paste did: cells written, of those the ones with a problem, and cells / columns skipped (read-only or past the last column). */
export interface PasteResult<R extends GridRow = GridRow> {
  rows: R[];
  /** the cells written (top-left to bottom-right) */
  range: CellRange;
  /** cells written */
  written: number;
  /** written cells whose value has a problem (cannot be read, out of range, required but empty, ...) */
  invalid: number;
  /** pasted cells that were not written */
  skipped: number;
  /** pasted columns that were not written at all (read-only or past the last column) */
  skippedColumns: number;
}

/**
 * Rows after pasting a matrix of texts with its top-left at `start` ({ r, c }). New rows are added
 * (createRow()) when the paste runs past the end; read-only columns and columns past the last are skipped.
 * A single value pasted over a larger selection fills the whole selection.
 * Returns { rows, range, written, invalid, skipped, skippedColumns } (range = the cells written), so the
 * caller can tell the person what happened.
 */
export function pasteMatrix<R extends GridRow>(
  rows: readonly R[],
  columns: readonly GridColumn<never>[],
  start: CellPos,
  matrix: readonly (readonly string[])[],
  { createRow = () => ({}) as R, selection, numbers }: { createRow?: () => R; selection?: CellRange | null; numbers?: NumberSeparators } = {},
): PasteResult<R> {
  let cells = matrix;
  let target = start;
  if (selection && matrix.length === 1 && matrix[0].length === 1) {
    const height = selection.bottom - selection.top + 1;
    const width = selection.right - selection.left + 1;
    cells = Array.from({ length: height }, () => Array(width).fill(matrix[0][0]));
    target = { r: selection.top, c: selection.left };
  }
  const next = rows.slice();
  let right = target.c;
  let written = 0;
  let invalid = 0;
  let skipped = 0;
  const skippedCols = new Set<number>();
  const writtenCols = new Set<number>();
  cells.forEach((line, i) => {
    const r = target.r + i;
    if (r >= next.length) next.push(createRow());
    const row: GridRow = { ...next[r] };
    const touched: GridColumn<never>[] = [];
    line.forEach((text, j) => {
      const column = columns[target.c + j];
      if (!column || column.readOnly) {
        skipped++;
        skippedCols.add(j);
        return;
      }
      row[column.key] = parseCell(column, text, numbers).value;
      touched.push(column);
      writtenCols.add(j);
      right = Math.max(right, target.c + j);
    });
    written += touched.length;
    // checked once the whole line is in, so rules that read other cells of the row see the pasted values
    invalid += touched.filter((column) => validateCell(column as GridColumn<GridRow>, row[column.key], row)).length;
    next[r] = row as R;
  });
  const skippedColumns = [...skippedCols].filter((j) => !writtenCols.has(j)).length;
  return { rows: next, range: { top: target.r, left: target.c, bottom: target.r + cells.length - 1, right }, written, invalid, skipped, skippedColumns };
}

/** Rows after copying the top row of the range down through the rest of it (Ctrl+D). */
export function fillDown<R extends GridRow>(rows: readonly R[], columns: readonly Pick<GridColumn<never>, 'key' | 'readOnly'>[], range: CellRange): R[] {
  const next = rows.slice();
  for (let r = range.top + 1; r <= range.bottom; r++) {
    const row: GridRow = { ...next[r] };
    for (let c = range.left; c <= range.right; c++) {
      if (!columns[c].readOnly) row[columns[c].key] = rows[range.top][columns[c].key];
    }
    next[r] = row as R;
  }
  return next;
}

/** Rows with the cells of a range emptied (Delete), read-only columns kept. */
export function clearRange<R extends GridRow>(rows: readonly R[], columns: readonly Pick<GridColumn<never>, 'key' | 'readOnly'>[], range: CellRange): R[] {
  const next = rows.slice();
  for (let r = range.top; r <= range.bottom; r++) {
    const row: GridRow = { ...next[r] };
    for (let c = range.left; c <= range.right; c++) if (!columns[c].readOnly) row[columns[c].key] = null;
    next[r] = row as R;
  }
  return next;
}

/** A column's total: 'sum' | 'avg' | 'min' | 'max' | 'count' (filled cells) or a function (values, rows). */
export function summarize<R extends GridRow>(column: GridColumn<R>, rows: R[]): unknown {
  const how = column.summary;
  if (!how) return undefined;
  const values = rows.map((r) => r[column.key]);
  if (typeof how === 'function') return how(values, rows);
  if (how === 'count') return values.filter((v) => v !== null && v !== undefined && v !== '').length;
  const nums = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (how === 'sum') return nums.reduce((a, b) => a + b, 0);
  if (!nums.length) return null;
  if (how === 'avg') return nums.reduce((a, b) => a + b, 0) / nums.length;
  if (how === 'min') return Math.min(...nums);
  if (how === 'max') return Math.max(...nums);
  return undefined;
}

/** Whether a cell differs from the original row with the same key (dirty marker). */
export function isDirty(original: GridRow | null | undefined, row: GridRow, key: string): boolean {
  if (!original) return true;
  const a = original[key] ?? null;
  const b = row[key] ?? null;
  return a !== b;
}

/** Cells with a problem ("row:key" keys of validateRows) as positions, row by row, left to right. */
export function problemCells(errors: Iterable<string> | Map<string, unknown>, columns: readonly Pick<GridColumn<never>, 'key'>[]): CellPos[] {
  const keys = errors instanceof Map ? errors.keys() : errors;
  const out: CellPos[] = [];
  for (const k of keys) {
    const at = k.indexOf(':');
    const r = Number(k.slice(0, at));
    const c = columns.findIndex((col) => col.key === k.slice(at + 1));
    if (Number.isInteger(r) && c >= 0) out.push({ r, c });
  }
  return out.sort((a, b) => a.r - b.r || a.c - b.c);
}

/** The next (step 1) or previous (step -1) problem cell after `from`, wrapping around; null when there is none. */
export function nextProblemCell(cells: readonly CellPos[], from: CellPos, step: 1 | -1 = 1): CellPos | null {
  if (!cells.length) return null;
  const after = (p: CellPos) => p.r > from.r || (p.r === from.r && p.c > from.c);
  const before = (p: CellPos) => p.r < from.r || (p.r === from.r && p.c < from.c);
  if (step === 1) return cells.find(after) ?? cells[0];
  for (let i = cells.length - 1; i >= 0; i--) if (before(cells[i])) return cells[i];
  return cells[cells.length - 1];
}
