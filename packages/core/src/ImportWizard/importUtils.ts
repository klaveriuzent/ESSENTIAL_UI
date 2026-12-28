/*
 * Logic of ImportWizard, kept free of React so tests/core/importWizard.test.js can run it:
 * header row detection, automatic column mapping, row building and checking, the template sheet.
 */
import { ID_NUMBERS, isBlankRow, parseCell, validateCell } from '../EditableGrid/editableGridUtils.ts';
import type { CellProblem, GridColumn, GridRow, NumberSeparators } from '../EditableGrid/editableGridUtils.ts';
import { readCsv } from '../xlsx/xlsx.ts';
import type { CellValue, XlsxSheet } from '../xlsx/xlsx.ts';

/** A field to import: an EditableGrid column plus its title, header synonyms and uniqueness. */
export interface ImportField extends GridColumn<GridRow> {
  title?: unknown;
  /** Other header texts that mean this field. */
  synonyms?: string[];
  /** Values must not repeat within the file. */
  unique?: boolean;
}

/** Field key -> column index in the file (null: not mapped). */
export type ImportMapping = Record<string, number | null>;

/** An imported row: the field values plus `__row`, its row number in the file. */
export type ImportRow = GridRow & { __row: number };

/** Header text reduced for matching: lower case, accents and punctuation dropped ("No. Vendor" -> "novendor"). */
export const normalizeHeader = (s: unknown): string =>
  String(s ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

/** Index of the header row: the first row with at least `min` filled cells (default: the most filled of the first 10). */
export function findHeaderRow(rows: readonly (readonly unknown[] | null | undefined)[]): number {
  const filled = (r: readonly unknown[] | null | undefined): number => (r ?? []).filter((v) => v !== null && v !== undefined && String(v).trim() !== '').length;
  const top = rows.slice(0, 10).map(filled);
  const best = Math.max(0, ...top);
  if (!best) return 0;
  // the first row that is at least half as full as the fullest one (titles above a table are skipped)
  return top.findIndex((n) => n >= Math.max(1, Math.ceil(best / 2)));
}

/**
 * Field -> column index, matching headers to field titles, keys and synonyms. Exact (normalized) matches
 * first, then a header that contains the name (or the other way round, for names of 3+ characters).
 * A column is used for one field only.
 */
export function autoMap(headers: readonly unknown[], fields: readonly ImportField[]): ImportMapping {
  const names = fields.map((f) => [f.key, f.title, ...(f.synonyms ?? [])].map(normalizeHeader).filter(Boolean));
  const norm = headers.map(normalizeHeader);
  const used = new Set<number>();
  const mapping: ImportMapping = Object.fromEntries(fields.map((f) => [f.key, null]));
  const pass = (test: (header: string, name: string) => boolean) =>
    fields.forEach((f, fi) => {
      if (mapping[f.key] !== null) return;
      const idx = norm.findIndex((h, hi) => h && !used.has(hi) && names[fi].some((n) => test(h, n)));
      if (idx >= 0) {
        mapping[f.key] = idx;
        used.add(idx);
      }
    });
  pass((h, n) => h === n);
  pass((h, n) => n.length >= 3 && (h.includes(n) || (h.length >= 3 && n.includes(h))));
  return mapping;
}

/**
 * Rows of objects from data rows (arrays) and a mapping. Values are read per field type like EditableGrid
 * (numbers in either style, dates, select labels); blank rows are dropped.
 * Each row gets `__row` (its row number in the file) as key.
 */
export function buildRows(
  dataRows: readonly (readonly unknown[] | null | undefined)[],
  mapping: Partial<ImportMapping>,
  fields: readonly ImportField[],
  { firstRowNumber = 2, numbers = ID_NUMBERS }: { firstRowNumber?: number; numbers?: NumberSeparators } = {},
): ImportRow[] {
  const out: ImportRow[] = [];
  dataRows.forEach((cells, i) => {
    const row: ImportRow = { __row: firstRowNumber + i };
    for (const f of fields) {
      const idx = mapping[f.key];
      const raw = idx === null || idx === undefined ? null : (cells?.[idx] ?? null);
      row[f.key] = raw instanceof Date || typeof raw === 'number' ? parseCell(f, raw, numbers).value : parseCell(f, raw === null ? '' : String(raw), numbers).value;
    }
    if (!isBlankRow(row, fields)) out.push(row);
  });
  return out;
}

/** Values that appear more than once in a field (compared case-insensitively, trimmed). */
export function duplicatesOf(rows: readonly GridRow[], key: string): Set<string> {
  const seen = new Map<string, number>();
  for (const r of rows) {
    const v = r[key];
    if (v === null || v === undefined || v === '') continue;
    const k = String(v).trim().toLowerCase();
    seen.set(k, (seen.get(k) ?? 0) + 1);
  }
  return new Set([...seen].filter(([, n]) => n > 1).map(([k]) => k));
}

/**
 * Fields as EditableGrid columns, with unique fields checked for duplicates within the file.
 */
export function gridColumns<F extends ImportField>(fields: readonly F[], rows: readonly GridRow[], duplicateMessage: (value: unknown) => string): F[] {
  return fields.map((f) => {
    if (!f.unique) return f;
    const dups = duplicatesOf(rows, f.key);
    return {
      ...f,
      validate: (v: unknown, row: GridRow | undefined) => {
        if (v !== null && v !== undefined && dups.has(String(v).trim().toLowerCase())) return duplicateMessage(v);
        return f.validate?.(v, row) ?? null;
      },
    };
  });
}

/** Problems per row: Map row index -> [{ key, problem }]. */
export function rowProblems<R extends GridRow>(
  rows: readonly R[],
  columns: readonly GridColumn<R>[],
): Map<number, { key: string; problem: CellProblem }[]> {
  const out = new Map<number, { key: string; problem: CellProblem }[]>();
  rows.forEach((row, i) => {
    const list: { key: string; problem: CellProblem }[] = [];
    for (const c of columns) {
      const problem = validateCell(c, row[c.key], row);
      if (problem) list.push({ key: c.key, problem });
    }
    if (list.length) out.set(i, list);
  });
  return out;
}

/** A sample value as a cell: other values become their text (what writeXlsx would write for them). */
const toCellValue = (v: unknown): CellValue =>
  v === null || v === undefined || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' || v instanceof Date ? v : String(v);

/** The import template: a header row of field titles (required ones marked *) and optional sample rows. */
export function templateSheet(
  fields: readonly ImportField[],
  sampleRows: readonly GridRow[] = [],
  name = 'Template',
): XlsxSheet {
  return {
    name,
    header: true,
    columns: fields.map((f) => ({ width: Math.max(12, String(f.title ?? f.key).length + 6), numFmt: f.type === 'currency' ? '#,##0' : undefined })),
    rows: [
      fields.map((f) => `${f.title ?? f.key}${f.required ? ' *' : ''}`),
      ...sampleRows.map((r) => fields.map((f) => (f.type === 'date' && typeof r[f.key] === 'string' ? new Date(`${r[f.key]}T00:00:00`) : toCellValue(r[f.key] ?? null)))),
    ],
  };
}

/**
 * Text of a file whose encoding is not known: a byte order mark picks UTF-8 or UTF-16 (LE / BE);
 * without one UTF-8, or Windows-1252 when that is not valid UTF-8.
 */
export function decodeText(bytes: AllowSharedBufferSource): string {
  const head = ArrayBuffer.isView(bytes) ? new Uint8Array(bytes.buffer, bytes.byteOffset, Math.min(3, bytes.byteLength)) : new Uint8Array(bytes, 0, Math.min(3, bytes.byteLength));
  const bom = head[0] === 0xef && head[1] === 0xbb && head[2] === 0xbf ? 'utf-8' : head[0] === 0xff && head[1] === 0xfe ? 'utf-16le' : head[0] === 0xfe && head[1] === 0xff ? 'utf-16be' : '';
  // the decoder drops the mark itself
  if (bom) return new TextDecoder(bom).decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

// ---- file limits and problems ----

/** Most rows read from a file (the same default as readXlsx). */
export const IMPORT_MAX_ROWS = 100000;
/** Largest CSV file read, in bytes (the same as the largest sheet inside an .xlsx). */
export const IMPORT_MAX_CSV_BYTES = 50 * 1024 * 1024;

/**
 * Rows of a CSV file with the same limits as readXlsx: a file past `maxBytes` or with more than `maxRows`
 * rows throws ("File too large ..." / "Too many rows ...") instead of freezing the tab.
 */
export function readCsvRows(
  bytes: Uint8Array,
  { maxRows = IMPORT_MAX_ROWS, maxBytes = IMPORT_MAX_CSV_BYTES }: { maxRows?: number; maxBytes?: number } = {},
): string[][] {
  if (bytes.byteLength > maxBytes) throw new Error(`File too large: ${bytes.byteLength} bytes is past the limit of ${maxBytes} bytes`);
  const rows = readCsv(decodeText(bytes));
  if (rows.length > maxRows) throw new Error(`Too many rows: row ${maxRows + 1} is past the limit of ${maxRows} rows`);
  return rows;
}

/** Why a file could not be read, for a message with a way out. */
export type ImportFileProblem = 'tooManyRows' | 'tooLarge' | 'locked' | 'noSheets' | 'unreadable';

/**
 * The reason behind an error of readXlsx / readCsvRows. A password-protected workbook (and an old .xls)
 * is not a ZIP file but a compound file: its first bytes tell it apart.
 */
export function fileProblem(error: unknown, bytes?: Uint8Array | null): ImportFileProblem {
  if (bytes && bytes.length >= 4 && bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0) return 'locked';
  const message = error instanceof Error ? error.message : String(error ?? '');
  if (/^Too many rows/.test(message)) return 'tooManyRows';
  if (/^Too many (columns|cells|entries)|too large/i.test(message)) return 'tooLarge';
  if (/^No sheets/.test(message)) return 'noSheets';
  return 'unreadable';
}

/** Whether a file fits an `accept` list like '.xlsx,.csv' or 'text/csv' or 'text/*' (an empty list takes every file). */
export function acceptsFile(name: string, type: string | undefined, accept: string | undefined): boolean {
  const list = String(accept ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (!list.length) return true;
  const n = String(name ?? '').toLowerCase();
  const t = String(type ?? '').toLowerCase();
  return list.some((a) => (a.startsWith('.') ? n.endsWith(a) : a.endsWith('/*') ? t.startsWith(a.slice(0, -1)) : t === a));
}

// ---- keeping fixes when going back ----

/** Whether two mappings send every field to the same column. */
export function sameMapping(a: Partial<ImportMapping>, b: Partial<ImportMapping>, fields: readonly ImportField[]): boolean {
  return fields.every((f) => (a[f.key] ?? null) === (b[f.key] ?? null));
}

/** Whether rows differ from the rows built from the file (a cell edited, a row deleted). */
export function rowsChanged(built: readonly ImportRow[], current: readonly ImportRow[]): boolean {
  if (built === current) return false;
  if (built.length !== current.length) return true;
  return current.some((row, i) => {
    const base = built[i];
    if (!base || base.__row !== row.__row) return true;
    const keys = new Set([...Object.keys(base), ...Object.keys(row)]);
    return [...keys].some((k) => !Object.is(base[k], row[k]));
  });
}

/**
 * Rows built again for a new mapping that keep the fixes: fields still read from the same column take the
 * value from the fixed rows, and rows deleted in the grid stay deleted.
 */
export function keepFixes(
  fresh: readonly ImportRow[],
  built: readonly ImportRow[],
  fixed: readonly ImportRow[],
  before: Partial<ImportMapping>,
  after: Partial<ImportMapping>,
  fields: readonly ImportField[],
): ImportRow[] {
  const fixedByRow = new Map(fixed.map((r) => [r.__row, r]));
  const deleted = new Set(built.filter((r) => !fixedByRow.has(r.__row)).map((r) => r.__row));
  const same = fields.filter((f) => (before[f.key] ?? null) === (after[f.key] ?? null)).map((f) => f.key);
  return fresh
    .filter((r) => !deleted.has(r.__row))
    .map((r) => {
      const own = fixedByRow.get(r.__row);
      if (!own) return r;
      const out: ImportRow = { ...r };
      for (const k of same) out[k] = own[k];
      return out;
    });
}

// ---- report of skipped rows ----

/**
 * A sheet of the rows with problems: the file row number, the field values and the reasons, so the rows
 * that were skipped can be fixed in the file and imported later.
 */
export function problemSheet(
  rows: readonly ImportRow[],
  problems: ReadonlyMap<number, readonly { key: string; problem: CellProblem }[]>,
  fields: readonly ImportField[],
  { rowTitle = 'Row', problemTitle = 'Problem', text, name = 'Problems' }: { rowTitle?: string; problemTitle?: string; text: (key: string, problem: CellProblem) => string; name?: string },
): XlsxSheet {
  const titleOf = (key: string) => {
    const f = fields.find((x) => x.key === key);
    return String(f?.title ?? key);
  };
  const body = [...problems.keys()]
    .sort((a, b) => a - b)
    .filter((i) => rows[i])
    .map((i) => {
      const row = rows[i];
      const reasons = (problems.get(i) ?? []).filter((p) => p.key !== '__row').map((p) => `${titleOf(p.key)}: ${text(p.key, p.problem)}`);
      return [row.__row, ...fields.map((f) => toCellValue(row[f.key] ?? null)), reasons.join('; ')];
    });
  return {
    name,
    header: true,
    freezeHeader: true,
    columns: [{ width: 8 }, ...fields.map((f) => ({ width: Math.max(12, String(f.title ?? f.key).length + 4) })), { width: 48 }],
    rows: [[rowTitle, ...fields.map((f) => String(f.title ?? f.key)), problemTitle], ...body],
  };
}
