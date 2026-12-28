import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, Download, FileText, RotateCcw } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { colName, downloadBytes, readXlsx, writeXlsx } from '@klaveriuzent/essential-ui-core/xlsx/xlsx.js';
import Button from '../Button/Button.tsx';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import EditableGrid from '../EditableGrid/EditableGrid.tsx';
import { displayCell, isoDate } from '@klaveriuzent/essential-ui-core/EditableGrid/editableGridUtils.js';
import Modal from '../Modal/Modal.tsx';
import Select from '../Select/Select.tsx';
import Steps from '../Steps/Steps.tsx';
import Switch from '../Switch/Switch.tsx';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import {
  IMPORT_MAX_ROWS,
  acceptsFile,
  autoMap,
  buildRows,
  fileProblem,
  findHeaderRow,
  gridColumns,
  keepFixes,
  problemSheet,
  readCsvRows,
  rowProblems,
  rowsChanged,
  sameMapping,
  templateSheet,
} from '@klaveriuzent/essential-ui-core/ImportWizard/importUtils.js';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { EditableGridColumn, EditableGridRef } from '../EditableGrid/EditableGrid.tsx';
import type { CellProblem, GridRow } from '@klaveriuzent/essential-ui-core/EditableGrid/editableGridUtils.js';
import type { ImportFileProblem, ImportMapping, ImportRow } from '@klaveriuzent/essential-ui-core/ImportWizard/importUtils.js';
import type { ReadCellValue, XlsxSheet } from '@klaveriuzent/essential-ui-core/xlsx/xlsx.js';
import type { HTMLAttributes, ReactNode } from 'react';

/** Parts of an ImportWizard (classNames / styles keys; data-slot="import-wizard-<part>"). */
export type ImportWizardPart = 'root' | 'steps' | 'body' | 'header' | 'dropzone' | 'table' | 'field' | 'grid' | 'footer' | 'error' | 'result';

/**
 * A target field: like an EditableGrid column (type, options, required, min, max, validate), plus synonyms
 * (other header names to match) and unique (duplicates in the file are marked).
 */
export interface ImportWizardField extends EditableGridColumn {
  /** Other header texts that mean this field */
  synonyms?: string[];
  /** Values must not repeat within the file */
  unique?: boolean;
}

/** What onImport receives besides the rows. */
export interface ImportWizardInfo {
  /** Rows in the file */
  total: number;
  /** Rows left out because of problems */
  skipped: number;
  /** Name of the file */
  fileName: string;
}

/** The outcome shown after a successful import (resultExtra receives it). */
export interface ImportWizardResult {
  /** Rows sent to onImport */
  imported: number;
  /** Rows left out because of problems */
  skipped: number;
  /** Name of the file */
  fileName: string;
}

export interface ImportWizardProps<R extends object = GridRow>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>,
    PartProps<ImportWizardPart> {
  /** Target fields. @default [] */
  fields?: ImportWizardField[];
  /** Receives the rows without problems ({ [key]: value }); a rejected promise shows its message */
  onImport?(rows: R[], info: ImportWizardInfo): void | Promise<unknown>;
  /** Sample rows written under the headers of the .xlsx template */
  templateRows?: GridRow[];
  /** File name of the .xlsx template. @default 'import-template' */
  templateName?: string;
  /** Accepted file types, also checked for a dropped file. @default '.xlsx,.csv' */
  accept?: string;
  /** Most rows read from a file (.xlsx and .csv); a larger file is refused with a message. @default 100000 */
  maxRows?: number;
  /** Height of the grid in the Review step. @default 340 */
  gridHeight?: number;
  /** Next steps after a successful import, e.g. a "View data" button; a function receives the result */
  resultExtra?: ReactNode | ((result: ImportWizardResult) => ReactNode);
  /** Step, button and message texts; locale.grid goes to the EditableGrid. Also from ConfigProvider locale.ImportWizard */
  locale?: ComponentLocaleProp<'ImportWizard'>;
}

/** The file being imported. */
interface LoadedFile {
  fileName: string;
  bytes: Uint8Array<ArrayBuffer> | null;
  isCsv: boolean;
  sheetNames: string[];
  sheet: string | undefined;
  table: ReadCellValue[][];
}

/** Rows as they were built from the file and the mapping they were built with: Back and Next keep the fixes. */
interface Built {
  rows: ImportRow[];
  mapping: ImportMapping;
}

/** An open question: the mapping changed after cells were fixed, or work on the file would be discarded. */
type Question = { kind: 'rebuild' } | { kind: 'discard'; then: () => void };

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert, CircleCheck, Download, FileText, RotateCcw };

const DEFAULT_LOCALE = {
  steps: ['Upload', 'Map columns', 'Review', 'Import'],
  stepLabel: (n) => `Step ${n}`,
  drop: 'Drop an Excel (.xlsx) or CSV file here',
  choose: 'or click to choose a file',
  dragging: 'Release to read the file',
  template: 'Download template',
  templateHint: 'Start from the template so the columns match.',
  reading: 'Reading the file…',
  unreadable: 'This file could not be read. Use an .xlsx or .csv file.',
  empty: 'No data rows found in this file. Check that the data is on the right sheet, or pick another sheet or file.',
  sheet: 'Sheet',
  rowsFound: (n) => `${n} data ${n === 1 ? 'row' : 'rows'}`,
  headerRow: (n) => `headers in row ${n}`,
  field: 'Field',
  column: 'Column in the file',
  sample: 'Sample values',
  notImported: '— not imported —',
  required: 'Required',
  requiredMissing: (n, names) => `${n} required ${n === 1 ? 'field is' : 'fields are'} not mapped yet${names ? `: ${names}` : ''}`,
  allMapped: 'Every required field is mapped',
  back: 'Back',
  next: 'Next',
  changeFile: 'Choose another file',
  onlyProblems: 'Only rows with problems',
  total: 'Rows',
  withProblems: 'With problems',
  ready: 'Ready',
  fileRow: 'Row',
  duplicate: (v) => `Appears more than once in the file: ${v}`,
  fixHint: 'Fix cells right here: type over them or paste from a spreadsheet.',
  importN: (n) => `Import ${n} ${n === 1 ? 'row' : 'rows'}`,
  skipNote: (n) => `${n} ${n === 1 ? 'row has' : 'rows have'} problems and will be skipped.`,
  allValid: 'Every row is ready.',
  nothing: 'There is no row without problems to import.',
  importing: 'Importing…',
  done: (n) => `${n} ${n === 1 ? 'row' : 'rows'} imported`,
  doneSkipped: (n) => `${n} skipped because of problems.`,
  again: 'Import another file',
  failed: 'The import failed',
  stepTitle: (n, total, title) => `Step ${n} of ${total}, ${title}`,
  tooManyRows: (limit) => `This file has more than ${limit} rows. Split it into smaller files and upload them one by one.`,
  tooLarge: 'This file is too large to read here. Split it into smaller files, or remove sheets and columns that are not needed.',
  locked: 'This file is locked with a password or saved in the old .xls format. Open it in your spreadsheet app, remove the password or save it as .xlsx, then upload it again.',
  noSheets: 'This workbook has no sheets. Check that you picked the right file.',
  wrongType: (accept) => `This type of file is not accepted. Use a file of type ${accept}.`,
  downloadFailed: 'The file could not be made. Try again.',
  requiredNote: '* marks a required field',
  problemsTitle: (n) => `${n} ${n === 1 ? 'problem' : 'problems'} to fix (click one to go to its cell)`,
  moreProblems: (n) => `and ${n} more`,
  problemColumn: 'Problem',
  downloadProblems: 'Download rows with problems (.xlsx)',
  problemsFileName: 'rows-with-problems',
  mappingTitle: 'Column mapping',
  rowsTitle: 'Rows',
  change: 'Change',
  changeLabel: (section) => `Change ${section}`,
  failedHint: 'Your rows are still here and nothing was lost. Fix the cause, then try again.',
  discardTitle: 'Discard your work on this file?',
  discardText: 'The column mapping and the cells you fixed will be lost.',
  discardOk: 'Discard',
  cancel: 'Cancel',
  rebuildTitle: 'The column mapping changed',
  rebuildText: 'You fixed cells in the Review step. Keep those fixes for the columns that did not change, or build every row again from the file?',
  keepFixes: 'Keep my fixes',
  rebuild: 'Build again from the file',
  grid: {},
} satisfies ComponentLocale<'ImportWizard'>;

/** EditableGrid texts the wizard uses itself (problem list, report); ConfigProvider locale.EditableGrid and locale.grid win. */
const GRID_TEXTS = {
  required: 'Required',
  number: 'Enter a number',
  date: 'Enter a date (dd/mm/yyyy)',
  option: 'Pick one of the options',
  min: (v: string | number) => `At least ${v}`,
  max: (v: string | number) => `At most ${v}`,
  cellLabel: (row: number, column: string) => `Row ${row}, ${column}`,
};

const EMPTY: LoadedFile = { fileName: '', bytes: null, isCsv: false, sheetNames: [], sheet: undefined, table: [] };
const STEP_COUNT = 4;
/** Problems listed under the grid; the rest are counted. */
const PROBLEM_LIST_MAX = 20;

const isFilled = (v: unknown) => v !== null && v !== undefined && String(v).trim() !== '';

/**
 * Importing master data from a spreadsheet in four steps: upload an .xlsx / .csv file, map its columns
 * to the fields (matched automatically by header name and synonyms), review and fix rows with problems
 * in place, then import the rows without problems. Fixes survive Back / Next; each step change moves the
 * focus to the new step's heading ("Step 3 of 4, Review").
 *
 * @param {object[]} fields   [{ key, title, required, unique, type: 'text'|'number'|'currency'|'date'|'select',
 *                            options, synonyms: string[], validate(value, row) => message, min, max, width }]
 * @param {(rows, info) => void|Promise} onImport   the rows without problems ({ [key]: value }), with
 *                            { total, skipped, fileName }; a rejected promise shows its message
 * @param {object[]} templateRows   sample rows written under the headers of the downloadable template
 * @param {string} templateName     template file name (default 'import-template')
 * @param {string} accept           file types (default '.xlsx,.csv'), also checked for a dropped file
 * @param {number} maxRows          most rows read from a file (default 100000)
 * @param {number} gridHeight       height of the review grid (default 340)
 * @param {ReactNode|Function} resultExtra   next steps after a successful import (result => node)
 * @param {object} locale
 * @param {object} classNames / styles   class / style per part: root, steps, body, header, dropzone, table, field,
 *                            grid, footer, error, result (parts carry data-slot="import-wizard-<part>")
 * Defaults for every ImportWizard can come from <ConfigProvider components={{ ImportWizard: {...} }}>.
 */
export default function ImportWizard<R extends object = GridRow>(props: ImportWizardProps<R>) {
  const {
    fields = [],
    onImport,
    templateRows,
    templateName = 'import-template',
    accept = '.xlsx,.csv',
    maxRows = IMPORT_MAX_ROWS,
    gridHeight = 340,
    resultExtra,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('ImportWizard', props);
  const slot = slots('import-wizard', { className, style, classNames, styles });
  const { CircleAlert, CircleCheck, Download, FileText, RotateCcw } = useIcons(ICONS);
  const locale = useComponentLocale('ImportWizard', DEFAULT_LOCALE, localeProp);
  const gridTexts = useComponentLocale('EditableGrid', GRID_TEXTS, locale.grid as Partial<typeof GRID_TEXTS> | undefined);
  const fmt = useFormatLocale();
  const numbers = { group: fmt.groupSeparator ?? '.', decimal: fmt.decimalSeparator ?? ',' };
  const formatCount = (n: number) => n.toLocaleString(fmt.numberLocale ?? 'en-US');
  const [step, setStep] = useState(0);
  const [file, setFile] = useState<LoadedFile>(EMPTY);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);
  const [mapping, setMapping] = useState<ImportMapping>({});
  // the mapping found automatically: a change from it is work that "Choose another file" asks about
  const [autoMapping, setAutoMapping] = useState<ImportMapping>({});
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [built, setBuilt] = useState<Built | null>(null);
  const [onlyProblems, setOnlyProblems] = useState(false);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportWizardResult | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const gridRef = useRef<EditableGridRef>(null);
  const moveFocus = useRef(false);
  const alive = useRef(true);
  const loadSeq = useRef(0);
  const importingRef = useRef(false);
  const inputId = useId();
  const uid = useId();
  const sheetLabelId = `${uid}-sheet`;
  const problemsId = `${uid}-problems`;
  const questionFocusId = `${uid}-answer`;

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  /** Go to a step; the focus moves to its heading (never on the first render). */
  const goTo = (n: number) => {
    moveFocus.current = true;
    setStep(n);
  };
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    headingRef.current?.focus();
  }, [step, result]);
  // a question opens with its safe answer focused (Escape gives the same answer)
  useEffect(() => {
    if (question) document.getElementById(questionFocusId)?.focus();
  }, [question, questionFocusId]);

  // ---- reading the file ----
  const headerAt = useMemo(() => findHeaderRow(file.table), [file.table]);
  const headers = useMemo(() => (file.table[headerAt] ?? []).map((h, i) => (h === null || h === undefined || h === '' ? `${locale.column} ${colName(i)}` : String(h))), [file.table, headerAt, locale.column]);
  const dataRows = useMemo(() => file.table.slice(headerAt + 1), [file.table, headerAt]);

  const fileMessage = (problem: ImportFileProblem): string => {
    if (problem === 'tooManyRows') return locale.tooManyRows(formatCount(maxRows));
    if (problem === 'tooLarge') return locale.tooLarge;
    if (problem === 'locked') return locale.locked;
    if (problem === 'noSheets') return locale.noSheets;
    return locale.unreadable;
  };

  const load = async (picked: File | LoadedFile, sheet?: string) => {
    if (picked instanceof File && !acceptsFile(picked.name, picked.type, accept)) {
      setError(locale.wrongType(accept));
      return;
    }
    const seq = ++loadSeq.current;
    const current = () => alive.current && seq === loadSeq.current; // a later file, a reset or unmount wins
    setError('');
    setReading(true);
    let bytes: Uint8Array<ArrayBuffer> | null = null;
    try {
      bytes = picked instanceof File ? new Uint8Array(await picked.arrayBuffer()) : picked.bytes;
      if (!bytes) throw new Error('No file'); // shows the "could not be read" message
      const name = picked instanceof File ? picked.name : picked.fileName;
      const isCsv = /\.(csv|txt)$/i.test(name) || (picked instanceof File && /csv|text\/plain/.test(picked.type));
      // let "Reading the file…" paint before a large file is parsed
      await new Promise((resolve) => setTimeout(resolve, 0));
      if (!current()) return;
      let next: LoadedFile;
      if (isCsv) next = { fileName: name, bytes, isCsv, sheetNames: [], sheet: undefined, table: readCsvRows(bytes, { maxRows }) };
      else {
        const book = await readXlsx(bytes, { sheet, maxRows });
        next = { fileName: name, bytes, isCsv, sheetNames: book.sheetNames, sheet: book.sheet, table: book.rows };
      }
      if (!current()) return;
      const filled = next.table.filter((r) => r.some(isFilled));
      if (filled.length < 2) {
        setError(locale.empty);
        if (sheet === undefined) return;
      }
      const auto = autoMap(next.table[findHeaderRow(next.table)] ?? [], fields);
      setFile(next);
      setMapping(auto);
      setAutoMapping(auto);
      setRows([]);
      setBuilt(null);
      setOnlyProblems(false);
      setResult(null);
      goTo(1);
    } catch (e) {
      if (current()) setError(fileMessage(fileProblem(e, bytes)));
    } finally {
      if (current()) setReading(false);
    }
  };

  /** Save a sheet as a download; a failure shows a message instead of an unhandled rejection. */
  const download = async (sheet: XlsxSheet, name: string) => {
    try {
      const bytes = await writeXlsx([sheet]);
      downloadBytes(bytes, `${name}.xlsx`);
    } catch {
      if (alive.current) setError(locale.downloadFailed);
    }
  };
  const downloadTemplate = () => download(templateSheet(fields, templateRows), templateName);

  // ---- mapping ----
  const missing = fields.filter((f) => f.required && (mapping[f.key] === null || mapping[f.key] === undefined));
  const titleOf = (f: ImportWizardField) => String(f.title ?? f.key);
  const columnOptions = [{ value: -1, label: locale.notImported }, ...headers.map((h, i) => ({ value: i, label: `${colName(i)} · ${h}` }))];
  const samples = (idx: number | null | undefined) =>
    idx === null || idx === undefined
      ? []
      : dataRows
          .map((r) => r?.[idx])
          .filter(isFilled)
          .slice(0, 3)
          .map((v) => (v instanceof Date ? displayCell({ type: 'date' }, isoDate(v)) : String(v)));

  /** Work that another file or sheet would discard: a mapping changed by hand or fixed cells. */
  const hasWork = () => !sameMapping(mapping, autoMapping, fields) || (!!built && rowsChanged(built.rows, rows));
  const confirmDiscard = (then: () => void) => (hasWork() ? setQuestion({ kind: 'discard', then }) : then());

  const freshRows = () => buildRows(dataRows, mapping, fields, { firstRowNumber: headerAt + 2, numbers });
  const rebuild = () => {
    const next = freshRows();
    setRows(next);
    setBuilt({ rows: next, mapping });
    setOnlyProblems(false);
    setQuestion(null);
    goTo(2);
  };
  const keepRowFixes = () => {
    if (!built) return rebuild();
    const next = freshRows();
    setRows(keepFixes(next, built.rows, rows, built.mapping, mapping, fields));
    setBuilt({ rows: next, mapping });
    setQuestion(null);
    goTo(2);
  };
  const toReview = () => {
    // the same mapping: the rows stay as they are, fixes included
    if (built && sameMapping(built.mapping, mapping, fields)) return goTo(2);
    if (built && rowsChanged(built.rows, rows)) return setQuestion({ kind: 'rebuild' });
    rebuild();
  };

  // ---- review ----
  const columns = useMemo(
    (): EditableGridColumn<ImportRow>[] => [
      { key: '__row', title: locale.fileRow, type: 'number', width: 64, readOnly: true },
      // a duplicate is a cell value from the file: text or a number
      ...gridColumns(fields, rows, locale.duplicate as (value: unknown) => string),
    ],
    [fields, rows, locale]
  );
  const problems = useMemo(() => rowProblems(rows, columns), [rows, columns]);
  const problemKeys = useMemo(() => new Set([...problems.keys()].map((i) => rows[i].__row)), [problems, rows]);
  const shown = useMemo(() => (onlyProblems ? rows.filter((r) => problemKeys.has(r.__row)) : rows), [onlyProblems, rows, problemKeys]);
  const validRows = rows.filter((r) => !problemKeys.has(r.__row));

  const problemText = (p: CellProblem): string => {
    if (p.code === 'custom') return p.message ?? '';
    const text = gridTexts[p.code];
    return typeof text === 'function' ? text(p.limit ?? '') : text;
  };
  const columnTitle = (key: string) => String(columns.find((c) => c.key === key)?.title ?? key);
  const problemList = useMemo(
    () => [...problems].sort((a, b) => a[0] - b[0]).flatMap(([i, list]) => list.map((p) => ({ row: rows[i].__row, key: p.key, problem: p.problem }))),
    [problems, rows]
  );
  const problemCount = problemList.length;

  // the grid's "Row n" texts use the file row number, like the Row column (not the position in the grid)
  const gridLocale = useMemo(
    () => ({ ...(locale.grid ?? {}), cellLabel: (n: number, column: string) => gridTexts.cellLabel(shown[n - 1]?.__row ?? n, column) }),
    [locale.grid, gridTexts, shown]
  );

  // edits in a filtered view go back into the full list by file row number
  const onGridChange = (next: ImportRow[]) => {
    if (!onlyProblems) return setRows(next);
    const byKey = new Map(next.map((r) => [r.__row, r]));
    const shownKeys = new Set(shown.map((r) => r.__row));
    setRows(rows.filter((r) => !shownKeys.has(r.__row) || byKey.has(r.__row)).map((r) => byKey.get(r.__row) ?? r));
  };

  /** Select a problem cell in the grid and focus the grid on it. */
  const jumpTo = (fileRow: number, key: string) => {
    const r = shown.findIndex((x) => x.__row === fileRow);
    if (r >= 0) gridRef.current?.focusCell(r, key);
  };

  const downloadProblems = () =>
    download(problemSheet(rows, problems, fields, { rowTitle: locale.fileRow, problemTitle: locale.problemColumn, text: (_key, p) => problemText(p) }), locale.problemsFileName);

  // ---- import ----
  const runImport = async () => {
    if (importingRef.current) return; // a second click while the first import runs
    importingRef.current = true;
    setImporting(true);
    setError('');
    try {
      const clean = validRows.map(({ __row: _drop, ...r }) => r);
      // rows keep the fields' keys; R only types what the app reads
      await onImport?.(clean as R[], { total: rows.length, skipped: rows.length - clean.length, fileName: file.fileName });
      if (!alive.current) return;
      moveFocus.current = true;
      setResult({ imported: clean.length, skipped: rows.length - clean.length, fileName: file.fileName });
    } catch (e) {
      if (!alive.current) return;
      const message = typeof e === 'object' && e !== null && 'message' in e ? e.message : undefined;
      const head = message ? `${locale.failed}: ${String(message)}` : locale.failed;
      setError(`${head.replace(/[.\s]+$/, '')}. ${locale.failedHint}`);
    } finally {
      importingRef.current = false;
      if (alive.current) setImporting(false);
    }
  };

  const reset = () => {
    loadSeq.current++; // a file still being read is dropped
    setReading(false);
    setFile(EMPTY);
    setRows([]);
    setBuilt(null);
    setMapping({});
    setAutoMapping({});
    setOnlyProblems(false);
    setResult(null);
    setError('');
    setQuestion(null);
    goTo(0);
  };

  const bodyProps = (base: string) => slot('body', base);
  const footerProps = slot('footer', 'flex flex-wrap items-center gap-2');
  const fieldProps = slot('field', 'border-t border-line dark:border-line-dark');
  const headingClass = 'rounded-sm text-base font-semibold break-words outline-none focus-visible:ring-2 focus-visible:ring-primary';
  const heading = (n: number) => (
    <h2 ref={headingRef} tabIndex={-1} className={headingClass}>
      {locale.stepTitle(n + 1, STEP_COUNT, locale.steps[n])}
    </h2>
  );
  const errorLine = error && (
    <p role="alert" {...slot('error', 'flex items-start gap-2 text-sm text-danger dark:text-danger-light')}>
      <CircleAlert className="mt-0.5 size-4 shrink-0" />
      <span className="min-w-0 break-words">{error}</span>
    </p>
  );
  const fileInfo = file.fileName && (
    <div {...slot('header', 'flex flex-wrap items-center gap-x-3 gap-y-2 text-sm')}>
      <span className="flex min-w-0 items-center gap-2 font-medium">
        <FileText className="size-4 shrink-0 text-ink/65 dark:text-ink-dark/65" />
        <span className="truncate" title={file.fileName}>
          {file.fileName}
        </span>
      </span>
      {file.sheetNames.length > 1 && (
        <span className="flex items-center gap-2">
          <span id={sheetLabelId} className="text-ink/65 dark:text-ink-dark/65">
            {locale.sheet}
          </span>
          <Select
            size="small"
            className="w-44"
            value={file.sheet}
            disabled={reading || importing}
            options={file.sheetNames.map((s) => ({ value: s, label: s }))}
            onChange={(s) => {
              if (s === file.sheet) return;
              confirmDiscard(() => load(file, s as string | undefined));
            }}
            aria-label={locale.sheet}
            aria-labelledby={sheetLabelId}
          />
        </span>
      )}
      <span className="text-ink/65 dark:text-ink-dark/65">
        {locale.rowsFound(dataRows.filter((r) => r?.some(isFilled)).length)} · {locale.headerRow(headerAt + 1)}
      </span>
    </div>
  );
  const changeButton = (section: string, to: number) => (
    <Button size="small" className="ml-auto" onClick={() => goTo(to)} aria-label={locale.changeLabel(section)} disabled={importing}>
      {locale.change}
    </Button>
  );
  const extra = result && (typeof resultExtra === 'function' ? resultExtra(result) : resultExtra);

  return (
    <div {...rest} {...slot('root', 'grid min-w-0 gap-5 text-sm text-ink dark:text-ink-dark')}>
      <Steps
        current={result ? 4 : step}
        items={locale.steps.map((title) => ({ title }))}
        stepLabel={locale.stepLabel}
        size="small"
        className={slot.cls('steps')}
        style={slot.sty('steps')}
      />

      {step === 0 && (
        <div {...bodyProps('grid gap-3')}>
          {heading(0)}
          <label
            htmlFor={inputId}
            aria-busy={reading || undefined}
            onDragOver={(e) => {
              e.preventDefault();
              if (!reading) setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(false);
              if (reading) return;
              const f = e.dataTransfer.files?.[0];
              if (f) load(f);
            }}
            {...slot(
              'dropzone',
              cx(
                // the whole box is the click and drop target
                'flex min-h-44 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-6 py-8 text-center transition-colors focus-within:ring-2 focus-within:ring-primary',
                reading
                  ? 'cursor-wait border-line opacity-80 dark:border-line-dark'
                  : over
                    ? 'cursor-pointer border-primary bg-primary/[0.06]'
                    : 'cursor-pointer border-line hover:border-primary/60 hover:bg-black/[0.02] dark:border-line-dark dark:hover:bg-white/[0.03]'
              )
            )}
          >
            <span className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary-strong dark:text-primary-light">
              <Download className="size-5 rotate-180" />
            </span>
            <span className="font-medium break-words">{reading ? locale.reading : over ? locale.dragging : locale.drop}</span>
            {!reading && <span className="text-ink/65 dark:text-ink-dark/65">{locale.choose}</span>}
            <input
              id={inputId}
              type="file"
              accept={accept}
              disabled={reading}
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) load(f);
              }}
            />
          </label>
          {/* reading is announced here; the box text changes while dragging, too often for a live region */}
          <span role="status" className="sr-only">
            {reading ? locale.reading : ''}
          </span>
          {errorLine}
          <div {...slot('footer', 'flex flex-wrap items-center gap-3')}>
            <Button size="small" icon={<Download />} onClick={downloadTemplate}>
              {locale.template}
            </Button>
            <span className="text-xs text-ink/65 dark:text-ink-dark/65">{locale.templateHint}</span>
          </div>
        </div>
      )}

      {step === 1 && (
        <div {...bodyProps('grid gap-4')}>
          {heading(1)}
          {fileInfo}
          {errorLine}
          {fields.some((f) => f.required) && <p className="text-xs text-ink/65 dark:text-ink-dark/65">{locale.requiredNote}</p>}
          <div {...slot('table', 'overflow-x-auto rounded-md border border-line dark:border-line-dark')}>
            <table className="w-full min-w-[560px] border-collapse">
              <thead>
                <tr className="bg-page text-left text-xs font-semibold tracking-wide text-ink/65 uppercase dark:bg-page-dark dark:text-ink-dark/65">
                  <th className="w-[28%] px-3 py-2">{locale.field}</th>
                  <th className="w-[34%] px-3 py-2">{locale.column}</th>
                  <th className="px-3 py-2">{locale.sample}</th>
                </tr>
              </thead>
              <tbody>
                {fields.map((f) => {
                  const idx = mapping[f.key];
                  const unmapped = idx === null || idx === undefined;
                  return (
                    <tr key={f.key} {...fieldProps}>
                      <td className="px-3 py-2 align-middle">
                        <span className="flex items-center gap-2">
                          {unmapped ? (
                            <CircleAlert className={cx('size-4 shrink-0', f.required ? 'text-danger' : 'text-ink/65 dark:text-ink-dark/65')} aria-hidden="true" />
                          ) : (
                            <CircleCheck className="size-4 shrink-0 text-success dark:text-success-light" aria-hidden="true" />
                          )}
                          <span className="font-medium break-words">{titleOf(f)}</span>
                          {f.required && (
                            <>
                              <span className="text-danger" aria-hidden="true" title={locale.required}>
                                *
                              </span>
                              <span className="sr-only">({locale.required})</span>
                            </>
                          )}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <Select
                          size="small"
                          className="w-full"
                          showSearch
                          status={unmapped && f.required ? 'error' : undefined}
                          value={unmapped ? -1 : idx}
                          options={columnOptions}
                          onChange={(v) => setMapping((m) => ({ ...m, [f.key]: v === -1 ? null : (v as number) }))}
                          aria-label={`${locale.column}: ${titleOf(f)}`}
                        />
                      </td>
                      {/* sample values wrap instead of being cut off, so they stay readable when zoomed */}
                      <td className="px-3 py-2 break-words text-ink/65 dark:text-ink-dark/65">{samples(idx).join(' · ')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div {...footerProps}>
            <Button onClick={() => confirmDiscard(reset)} icon={<RotateCcw />}>
              {locale.changeFile}
            </Button>
            <span className={cx('ml-auto min-w-0 text-sm break-words', missing.length ? 'text-danger dark:text-danger-light' : 'text-success dark:text-success-light')} role="status">
              {missing.length ? locale.requiredMissing(missing.length, missing.map(titleOf).join(', ')) : locale.allMapped}
            </span>
            <Button type="primary" disabled={missing.length > 0} onClick={toReview}>
              {locale.next}
            </Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div {...bodyProps('grid min-w-0 gap-3')}>
          {heading(2)}
          {fileInfo}
          <div className="flex flex-wrap items-center gap-2">
            <Stat label={locale.total} value={formatCount(rows.length)} />
            <Stat label={locale.withProblems} value={formatCount(problemKeys.size)} tone={problemKeys.size ? 'danger' : 'neutral'} />
            <Stat label={locale.ready} value={formatCount(validRows.length)} tone="success" />
            <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm">
              <Switch size="small" checked={onlyProblems} onChange={setOnlyProblems} disabled={!problemKeys.size && !onlyProblems} />
              {locale.onlyProblems}
            </label>
          </div>
          <div className="min-w-0">
            <EditableGrid
              ref={gridRef}
              columns={columns}
              value={shown}
              onChange={onGridChange}
              rowKey="__row"
              originalRows={built?.rows ?? rows}
              showRowNumbers={false}
              allowAddRow={false}
              height={gridHeight}
              locale={gridLocale}
              aria-label={locale.steps[2]}
              aria-describedby={problemCount ? problemsId : undefined}
              className={slot.cls('grid')}
              style={slot.sty('grid')}
            />
          </div>
          <p className="text-xs text-ink/65 dark:text-ink-dark/65">{locale.fixHint}</p>
          {problemCount > 0 && (
            <div className="grid gap-1 rounded-md border border-danger/30 px-3 py-2">
              <p id={problemsId} className="text-sm font-medium text-danger-strong dark:text-danger-light">
                {locale.problemsTitle(problemCount)}
              </p>
              <ul className="grid max-h-48 gap-0.5 overflow-y-auto">
                {problemList.slice(0, PROBLEM_LIST_MAX).map((p) => (
                  <li key={`${p.row}:${p.key}`}>
                    <button
                      type="button"
                      className="w-full rounded-sm px-1 py-0.5 text-left break-words hover:bg-danger/10 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                      onClick={() => jumpTo(p.row, p.key)}
                    >
                      {gridTexts.cellLabel(p.row, columnTitle(p.key))}: {problemText(p.problem)}
                    </button>
                  </li>
                ))}
              </ul>
              {problemCount > PROBLEM_LIST_MAX && <p className="text-xs text-ink/65 dark:text-ink-dark/65">{locale.moreProblems(problemCount - PROBLEM_LIST_MAX)}</p>}
            </div>
          )}
          {errorLine}
          <div {...footerProps}>
            <Button onClick={() => goTo(1)}>{locale.back}</Button>
            <Button type="primary" className="ml-auto" onClick={() => goTo(3)}>
              {locale.next}
            </Button>
          </div>
        </div>
      )}

      {step === 3 && !result && (
        <div {...bodyProps('grid gap-4')}>
          {heading(3)}
          {fileInfo}
          <section className="grid gap-2 rounded-lg border border-line px-4 py-3 dark:border-line-dark">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold">{locale.mappingTitle}</h3>
              {changeButton(locale.mappingTitle, 1)}
            </div>
            <dl className="grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-4 gap-y-1">
              {fields.map((f) => {
                const idx = mapping[f.key];
                return (
                  <div key={f.key} className="contents">
                    <dt className="break-words text-ink/65 dark:text-ink-dark/65">{titleOf(f)}</dt>
                    <dd className="break-words">{idx === null || idx === undefined ? locale.notImported : `${colName(idx)} · ${headers[idx] ?? ''}`}</dd>
                  </div>
                );
              })}
            </dl>
          </section>
          <section className="grid gap-2 rounded-lg border border-line bg-page px-4 py-3 dark:border-line-dark dark:bg-page-dark">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold">{locale.rowsTitle}</h3>
              {changeButton(locale.rowsTitle, 2)}
            </div>
            <div className="flex flex-wrap gap-2">
              <Stat label={locale.ready} value={formatCount(validRows.length)} tone="success" />
              <Stat label={locale.withProblems} value={formatCount(problemKeys.size)} tone={problemKeys.size ? 'danger' : 'neutral'} />
            </div>
            <p className="text-sm">{!validRows.length ? locale.nothing : problemKeys.size ? locale.skipNote(problemKeys.size) : locale.allValid}</p>
            {problemKeys.size > 0 && (
              <div>
                <Button size="small" icon={<Download />} onClick={downloadProblems}>
                  {locale.downloadProblems}
                </Button>
              </div>
            )}
          </section>
          {errorLine}
          <div {...footerProps}>
            <Button onClick={() => goTo(2)} disabled={importing}>
              {locale.back}
            </Button>
            <Button type="primary" className="ml-auto" loading={importing} disabled={!validRows.length} onClick={runImport}>
              {importing ? locale.importing : locale.importN(validRows.length)}
            </Button>
          </div>
        </div>
      )}

      {result && (
        <div {...slot('result', 'flex flex-col items-center gap-3 rounded-lg border border-line px-6 py-8 text-center dark:border-line-dark')} role="status">
          <CircleCheck className="size-10 text-success dark:text-success-light" aria-hidden="true" />
          <h2 ref={headingRef} tabIndex={-1} className={headingClass}>
            {locale.done(result.imported)}
          </h2>
          {result.skipped > 0 && <p className="text-ink/65 dark:text-ink-dark/65">{locale.doneSkipped(result.skipped)}</p>}
          {errorLine}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {result.skipped > 0 && (
              <Button icon={<Download />} onClick={downloadProblems}>
                {locale.downloadProblems}
              </Button>
            )}
            <Button icon={<RotateCcw />} onClick={reset}>
              {locale.again}
            </Button>
            {extra}
          </div>
        </div>
      )}

      <Modal
        open={!!question}
        title={question?.kind === 'rebuild' ? locale.rebuildTitle : locale.discardTitle}
        // Escape and the close button give the safe answer: keep the fixes / keep the file
        onCancel={() => (question?.kind === 'rebuild' ? keepRowFixes() : setQuestion(null))}
        width={460}
        destroyOnHidden
        footer={
          question?.kind === 'rebuild' ? (
            <>
              <Button onClick={rebuild}>{locale.rebuild}</Button>
              <Button type="primary" id={questionFocusId} onClick={keepRowFixes}>
                {locale.keepFixes}
              </Button>
            </>
          ) : (
            <>
              <Button id={questionFocusId} onClick={() => setQuestion(null)}>
                {locale.cancel}
              </Button>
              <Button
                type="primary"
                danger
                onClick={() => {
                  const then = question?.kind === 'discard' ? question.then : undefined;
                  setQuestion(null);
                  then?.();
                }}
              >
                {locale.discardOk}
              </Button>
            </>
          )
        }
      >
        <p>{question?.kind === 'rebuild' ? locale.rebuildText : locale.discardText}</p>
      </Modal>
    </div>
  );
}

/** A small count chip; the value comes formatted for the app's number locale. */
function Stat({ label, value, tone = 'neutral' }: { label: string; value: string; tone?: 'neutral' | 'danger' | 'success' }) {
  return (
    <span
      className={cx(
        'inline-flex items-baseline gap-1.5 rounded-md px-2.5 py-1 text-sm',
        tone === 'danger' && 'bg-danger/10 text-danger-strong dark:text-danger-light',
        tone === 'success' && 'bg-success/10 text-success-strong dark:text-success-light',
        tone === 'neutral' && 'bg-black/[0.05] dark:bg-white/10'
      )}
    >
      <span className="font-semibold tabular-nums">{value}</span>
      <span className="text-xs opacity-80">{label}</span>
    </span>
  );
}
