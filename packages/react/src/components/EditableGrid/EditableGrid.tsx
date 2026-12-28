import { useEffect, useId, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Plus, Redo2, Trash2, Undo2 } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import Button from '../Button/Button.tsx';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { useControlled, useFieldProps } from '../Form/context.ts';
import {
  cellStatusOf,
  clearRange,
  displayCell,
  fillDown,
  formatNumber,
  isDirty,
  nextProblemCell,
  normalizeRange,
  optionsOf,
  parseCell,
  parseTsv,
  pasteMatrix,
  problemCells,
  rangeToTsv,
  summarize,
  validateRows,
} from '@klaveriuzent/essential-ui-core/EditableGrid/editableGridUtils.js';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ClipboardEvent, FocusEvent, HTMLAttributes, Key, KeyboardEvent, PointerEvent, ReactNode, Ref, TdHTMLAttributes } from 'react';
import type { CellPos, CellProblem, CellStatus, GridColumn, GridOption, GridRow, GridSummary } from '@klaveriuzent/essential-ui-core/EditableGrid/editableGridUtils.js';

export type { CellProblem, CellStatus, GridOption, GridRow };

/** Parts of an EditableGrid (classNames / styles keys; data-slot="editable-grid-<part>"). */
export type EditableGridPart =
  | 'root'
  | 'scroll'
  | 'table'
  | 'thead'
  | 'header-row'
  | 'header-cell'
  | 'row-number'
  | 'tbody'
  | 'row'
  | 'cell'
  | 'summary'
  | 'summary-cell'
  | 'empty'
  | 'footer'
  | 'status'
  | 'notice'
  | 'shortcuts';

/** What an EditableGrid ref gives: control from outside. */
export interface EditableGridRef {
  /** Focus the grid on its active cell */
  focus(): void;
  /** Make a cell active and focus the grid on it (an open edit is saved first). column: a column key or index. Returns false when there is no such cell */
  focusCell(rowIndex: number, column: string | number): boolean;
}

/** A column of an EditableGrid. */
export interface EditableGridColumn<R extends GridRow = GridRow> extends GridColumn<R> {
  /** Field in the row (also the title when there is none) */
  key: string;
  /** Column title */
  title?: ReactNode;
  /** How values are read and shown: number and currency read 1.250.000,5 as well as 1,250,000.5; date reads 04/12/2026 or 2026-12-04 (stored as 'YYYY-MM-DD'); select matches a value or a label. @default 'text' */
  type?: 'text' | 'number' | 'currency' | 'select' | 'date';
  /** Column width (px) */
  width?: number;
  /** Options of a select column */
  options?: readonly GridOption[];
  /** Must be filled. A function (row) makes it depend on the row: return true (the built-in "Required" text) or your own message, e.g. a reason is needed when there is a difference. Checked on empty cells; the * shows only for true */
  required?: boolean | string | ((row: R) => boolean | string | null | undefined);
  /** Lowest number allowed */
  min?: number;
  /** Highest number allowed */
  max?: number;
  /** Your own rule for filled cells; return a message when wrong (empty cells: use required) */
  validate?(value: unknown, row: R | undefined): string | null | undefined | false;
  /** Cannot be edited (e.g. a computed column). @default false */
  readOnly?: boolean;
  /** Colors a cell by its value: 'success' green, 'warning' yellow, 'error' red (a light tint and text that keeps its contrast), e.g. a surplus or shortage. A cell with a problem keeps the problem marker. Also put a sign in the text (+/-) so the meaning does not rely on color alone */
  cellStatus?(value: unknown, row: R, rowIndex: number): CellStatus | null | undefined;
  /** Decimals shown */
  precision?: number;
  /** Value in the totals row */
  summary?: GridSummary<R>;
  /** Your own display text */
  format?(value: unknown): string;
  /** Your own text reader (typing, pasting) */
  parse?(text: unknown): unknown;
  /** Your own cell content */
  render?(value: unknown, row: R, index: number): ReactNode;
  /** Alignment; numbers align right */
  align?: 'left' | 'right' | 'center';
  /** Extra props for this cell's <td> (className, style, data-*); its class wins over the built-in ones */
  onCell?(row: R, rowIndex: number): TdHTMLAttributes<HTMLTableCellElement>;
}

export interface EditableGridProps<R extends GridRow = GridRow>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'className' | 'style'>,
    PartProps<EditableGridPart> {
  /** Grid columns (see the Column table). @default [] */
  columns?: EditableGridColumn<R>[];
  /** Rows (objects keyed by column key) */
  value?: R[];
  /** Rows at the start. @default [] */
  defaultValue?: R[];
  /** Every change; info.errors holds the problems per cell (Map "row:key" → problem) */
  onChange?: { bivarianceHack(rows: R[], info: { errors: Map<string, CellProblem> }): void }['bivarianceHack'];
  /** Field that identifies a row; new rows get one from createRow. @default 'key' */
  rowKey?: string;
  /** A new empty row (Add row, or a paste past the last row) */
  createRow?: () => R;
  /** Rows to compare with for edited-cell markers (default: the first value). Rows not in here are marked as new */
  originalRows?: R[];
  /** Scroll height of the grid body. @default 'min(360px, 60vh)' */
  height?: number | string;
  /** Row number column (a delete button shows on hover, and on the active row on touch screens). @default true */
  showRowNumbers?: boolean;
  /** Add row button. @default true */
  allowAddRow?: boolean;
  /** Delete row buttons and the Ctrl+Delete shortcut. @default true */
  allowDeleteRow?: boolean;
  /** Only move and copy; follows a disabled Form. @default false */
  readOnly?: boolean;
  /** Row height. @default 'middle' */
  size?: 'middle' | 'small';
  /** Texts: addRow, deleteRow, undo, redo, total, errors(n), errorRows(n), noErrors, nextProblem, required, number, date, option, min(v), max(v), cellLabel(row, column), edited, newRow, hint, shortcuts, empty, noRows, rowDeleted(row), rowsDeleted(n), cleared(n), filled(n), pasted(n), pastedInvalid(n), pastedSkipped(n), undone, redone. Also from ConfigProvider locale.EditableGrid */
  locale?: ComponentLocaleProp<'EditableGrid'>;
  /** Grid name for screen readers */
  'aria-label'?: string;
  /** Id of the element that names the grid (e.g. a heading) */
  'aria-labelledby'?: string;
  /** Ids of elements that describe the grid; the shortcut list is added to them */
  'aria-describedby'?: string;
  /** Label of a row in the row number column, in cell names, messages and the delete button, e.g. the row number in a file. @default index + 1 */
  rowLabel?: { bivarianceHack(row: R, index: number): string | number }['bivarianceHack'];
  /** { focus(), focusCell(rowIndex, column) } */
  ref?: Ref<EditableGridRef>;
  /** Id of the grid element */
  id?: string;
  /** Classes for a body row, e.g. to mark rows that need a check */
  rowClassName?: string | { bivarianceHack(row: R, index: number): string }['bivarianceHack'];
}

/** The cell being edited. native: a <select> / date input instead of text. */
interface EditState {
  r: number;
  /** the edited row's key: the edit follows its row when rows above it come or go */
  key: unknown;
  c: number;
  text: string;
  native: boolean;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Plus, Redo2, Trash2, Undo2 };

const DEFAULT_LOCALE: ComponentLocale<'EditableGrid'> = {
  addRow: 'Add row',
  deleteRow: 'Delete row',
  undo: 'Undo',
  redo: 'Redo',
  rowNumber: '#',
  total: 'Total',
  errors: (n) => `${n} ${n === 1 ? 'problem' : 'problems'}`,
  noErrors: 'No problems',
  required: 'Required',
  number: 'Enter a number',
  date: 'Enter a date (dd/mm/yyyy)',
  option: 'Pick one of the options',
  min: (v) => `At least ${v}`,
  max: (v) => `At most ${v}`,
  cellLabel: (row, column) => `Row ${row}, ${column}`,
  edited: 'edited',
  newRow: 'new row',
  hint: 'Enter or F2 to edit, Esc to cancel, Ctrl+C / Ctrl+V to copy and paste (also from a spreadsheet), Ctrl+D to fill down, Delete to clear, Ctrl+Delete to delete the rows, F8 / Shift+F8 to go to the next / previous problem, Ctrl+Z / Ctrl+Y to undo / redo',
  shortcuts: 'Keyboard shortcuts',
  nextProblem: 'Next problem',
  errorRows: (n) => `in ${n} ${n === 1 ? 'row' : 'rows'}`,
  empty: 'No rows yet. Add a row or paste from a spreadsheet',
  noRows: 'No rows',
  rowDeleted: (row) => `Row ${row} deleted. Ctrl+Z to undo`,
  rowsDeleted: (n) => `${n} rows deleted. Ctrl+Z to undo`,
  cleared: (n) => `${n} ${n === 1 ? 'cell' : 'cells'} cleared. Ctrl+Z to undo`,
  filled: (n) => `${n} ${n === 1 ? 'cell' : 'cells'} filled. Ctrl+Z to undo`,
  pasted: (n) => `${n} ${n === 1 ? 'cell' : 'cells'} pasted`,
  pastedInvalid: (n) => `${n} not valid`,
  pastedSkipped: (n) => `${n} ${n === 1 ? 'column' : 'columns'} skipped (read-only or outside the grid)`,
  undone: 'Change undone',
  redone: 'Change redone',
};

const isEmpty = (v: unknown) => v === null || v === undefined || v === '';

const ROW_H: Record<'middle' | 'small', string> = { middle: 'h-8', small: 'h-7' };
/** column.cellStatus: a tint for the cell and a matching text color (strong shades pass AA on their tint). */
const STATUS_BG: Record<CellStatus, string> = {
  error: 'bg-danger/10',
  warning: 'bg-warning/20 dark:bg-warning/15',
  success: 'bg-success/10',
};
const STATUS_TEXT: Record<CellStatus, string> = {
  error: 'font-medium text-danger-strong dark:text-danger-light',
  warning: 'font-medium text-ink dark:text-ink-dark',
  success: 'font-medium text-success-strong dark:text-success-light',
};
let seq = 0;
const defaultCreateRow = (rowKey: string) => (): GridRow => ({ [rowKey]: `new-${Date.now().toString(36)}-${++seq}` });

/**
 * Spreadsheet-like editing of rows: move with the keyboard, type to edit, copy and paste blocks to and
 * from a spreadsheet (tab-separated text), fill down, undo / redo, per-cell validation, edited-cell
 * markers and a totals row. Example: entering many purchase request lines at once.
 *
 * @param {object[]} columns   [{ key, title, type: 'text'|'number'|'currency'|'select'|'date', width, options,
 *                              required: boolean | (row) => boolean|message (checked on empty cells),
 *                              min, max, precision, validate(value, row) => message (filled cells), readOnly,
 *                              cellStatus(value, row, rowIndex) => 'error'|'warning'|'success' (cell tint),
 *                              summary: 'sum'|'avg'|'min'|'max'|'count'|fn, format(value), parse(text),
 *                              onCell(row, rowIndex) => { className, style, ...props } for that <td> }]
 * @param {object[]} value / defaultValue   rows (objects keyed by column key)
 * @param {(rows, info) => void} onChange   every change, with { errors } (Map "row:key" -> problem)
 * @param {string} rowKey      field that identifies a row (default 'key'); new rows get one from createRow
 * @param {() => object} createRow   a new empty row (Add row, or a paste running past the end)
 * @param {object[]} originalRows   rows to compare with for edited-cell markers (default: the first value)
 * @param {number|string} height    scroll height of the body (default 'min(360px, 60vh)')
 * @param {boolean} showRowNumbers / allowAddRow / allowDeleteRow
 * @param {boolean} readOnly        navigate and copy only
 * @param {'middle'|'small'} size
 * @param {object} locale
 * @param {string|(row, index) => string} rowClassName   classes for a body row
 * @param {(row, index) => string|number} rowLabel   row label in the number column, cell names and messages (default index + 1)
 * @param ref                       { focus(), focusCell(rowIndex, columnKeyOrIndex) }
 * @param {object} classNames / styles   class / style per part: root, scroll, table, thead, header-row, header-cell,
 *                              row-number, tbody, row, cell, summary, summary-cell, empty, footer, status
 *                              (parts carry data-slot="editable-grid-<part>")
 * Defaults for every EditableGrid can come from <ConfigProvider components={{ EditableGrid: {...} }}>.
 */
export default function EditableGrid<R extends GridRow = GridRow>(props: EditableGridProps<R>) {
  const {
  columns = [],
  value: valueProp,
  defaultValue = [],
  onChange,
  rowKey = 'key',
  createRow: createRowProp,
  originalRows,
  height = 'min(360px, 60vh)',
  showRowNumbers = true,
  allowAddRow = true,
  allowDeleteRow = true,
  readOnly: readOnlyProp = false,
  size = 'middle',
  locale: localeProp,
  rowClassName,
  className,
  style,
  classNames,
  styles,
  id: idProp,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  rowLabel,
  ref,
  onBlur: onRootBlur,
  ...restProps // data-* reach the root element
  } = useComponentProps('EditableGrid', props);
  const slot = slots('editable-grid', { className, style, classNames, styles });
  const { Plus, Redo2, Trash2, Undo2 } = useIcons(ICONS);
  const locale = useComponentLocale('EditableGrid', DEFAULT_LOCALE, localeProp);
  // own readOnly > Form disabled > a ConfigProvider components preset
  const field = useFieldProps({ disabled: props.readOnly || undefined, id: idProp, preset: readOnlyProp && !props.readOnly ? { disabled: true } : undefined });
  const readOnly = field.disabled;
  const fmt = useFormatLocale();
  const numbers = { group: fmt.groupSeparator ?? '.', decimal: fmt.decimalSeparator ?? ',' };
  const currencySymbol = fmt.currencySymbol ?? 'Rp';
  const display = (c: EditableGridColumn<R>, v: unknown) => displayCell(c, v, numbers, currencySymbol);

  const [rawRows, setRawRows] = useControlled(valueProp, defaultValue);
  const rows = useMemo(() => rawRows ?? [], [rawRows]);
  const [original] = useState(() => originalRows ?? rawRows ?? []);
  const originalByKey = useMemo(() => new Map<unknown, R>((originalRows ?? original).map((r) => [r[rowKey], r])), [originalRows, original, rowKey]);
  // the built-in new row holds only its key; the other fields stay empty until filled in
  const createRow = createRowProp ?? (defaultCreateRow(rowKey) as () => R);

  const allErrors = useMemo(() => validateRows(rows, columns), [rows, columns]);
  const [history, setHistory] = useState<{ past: R[][]; future: R[][] }>({ past: [], future: [] });
  const [active, setActive] = useState<CellPos>({ r: 0, c: 0 });
  const [anchor, setAnchor] = useState<CellPos>({ r: 0, c: 0 });
  const [editState, setEditing] = useState<EditState | null>(null); // { r, key, c, text, native }
  // where the edited row is now: a parent may have moved or removed it while the editor was open
  const editRow = !editState ? -1 : editState.key === undefined ? (editState.r < rows.length ? editState.r : -1) : rows.findIndex((row) => row[rowKey] === editState.key);
  const editing = editState && editRow >= 0 ? (editRow === editState.r ? editState : { ...editState, r: editRow }) : null;
  // the edited row is gone: the edit is dropped
  useEffect(() => {
    if (editState && editRow < 0) setEditing(null);
  }, [editState, editRow]);
  const gridRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const uid = useId();
  const cellId = (r: number, c: number) => `${uid}-${r}-${c}`;
  const shortcutsId = `${uid}-shortcuts`;
  const [showShortcuts, setShowShortcuts] = useState(false);
  // the result of the last big action (paste, delete, clear, undo), shown and announced until the next change
  const [notice, setNotice] = useState<{ text: string; n: number } | null>(null);
  const noticeSeq = useRef(0);
  const say = (text: string) => setNotice({ text, n: ++noticeSeq.current });
  // keys of rows just added with Add row: their empty cells show no problem until the person leaves the row
  const [fresh, setFresh] = useState<ReadonlySet<unknown>>(() => new Set());
  const labelOf = (r: number): string | number => (rowLabel && rows[r] ? rowLabel(rows[r], r) : r + 1);
  // cellLabel takes the row label (a number unless rowLabel gives text)
  const cellLabelOf = (r: number, c: number) => locale.cellLabel(labelOf(r) as number, String(columns[c]?.title ?? columns[c]?.key));

  // the problems shown: those of empty cells in a row just added wait until the person leaves it
  const errors = useMemo(() => {
    if (!fresh.size) return allErrors;
    const shown = new Map(allErrors);
    for (const k of allErrors.keys()) {
      const at = k.indexOf(':');
      const row = rows[Number(k.slice(0, at))];
      if (row && fresh.has(row[rowKey]) && isEmpty(row[k.slice(at + 1)])) shown.delete(k);
    }
    return shown;
  }, [allErrors, fresh, rows, rowKey]);
  const problems = useMemo(() => problemCells(errors, columns), [errors, columns]);
  const problemRows = useMemo(() => new Set(problems.map((p) => p.r)).size, [problems]);
  // leaving a new row (or the rows it was in going away) shows its problems
  useEffect(() => {
    if (!fresh.size) return;
    const keep = rows[active.r]?.[rowKey];
    if ([...fresh].some((k) => k !== keep)) setFresh(fresh.has(keep) ? new Set([keep]) : new Set());
  }, [fresh, rows, active.r, rowKey]);

  const lastRow = Math.max(0, rows.length - 1);
  const lastCol = Math.max(0, columns.length - 1);
  const range = normalizeRange(active, anchor);
  const clampCell = (p: CellPos) => ({ r: Math.min(lastRow, Math.max(0, p.r)), c: Math.min(lastCol, Math.max(0, p.c)) });

  const emit = (next: R[]) => {
    setRawRows(next);
    onChange?.(next, { errors: validateRows(next, columns) });
  };
  /** A change that can be undone. */
  const commit = (next: R[]) => {
    if (next === rows) return;
    setHistory((h) => ({ past: [...h.past.slice(-99), rows], future: [] }));
    setNotice(null);
    emit(next);
  };
  const undo = () => {
    if (!history.past.length) return;
    const prev = history.past[history.past.length - 1];
    setHistory((h) => ({ past: h.past.slice(0, -1), future: [rows, ...h.future] }));
    emit(prev);
    say(locale.undone);
  };
  const redo = () => {
    if (!history.future.length) return;
    const [next, ...rest] = history.future;
    setHistory((h) => ({ past: [...h.past, rows], future: rest }));
    emit(next);
    say(locale.redone);
  };

  const moveTo = (p: CellPos, extend = false) => {
    const q = clampCell(p);
    setActive(q);
    if (!extend) setAnchor(q);
  };

  // rows removed from outside: the active cell stays inside the grid
  useEffect(() => {
    if (active.r > lastRow || active.c > lastCol) moveTo(active);
    // moveTo clamps to the current size
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastRow, lastCol]);

  // keep the active cell in view
  useEffect(() => {
    document.getElementById(cellId(active.r, active.c))?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    // cellId is stable for a given uid
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active.r, active.c]);

  // ---- editing ----
  const editText = (c: EditableGridColumn<R>, v: unknown) => {
    if (v === null || v === undefined) return '';
    if ((c.type === 'number' || c.type === 'currency') && typeof v === 'number') return formatNumber(v, { ...numbers, group: '' });
    if (c.type === 'date' || c.type === 'select') return String(v);
    return String(v);
  };
  const canEdit = (c: EditableGridColumn<R>) => !readOnly && c && !c.readOnly;
  const startEdit = (r: number, c: number, typed?: string) => {
    const column = columns[c];
    if (!column || !canEdit(column) || !rows[r]) return;
    const native = typed === undefined && (column.type === 'date' || column.type === 'select');
    setEditing({ r, key: rows[r][rowKey], c, text: typed ?? editText(column, rows[r][column.key]), native });
  };
  const finishEdit = (move?: CellPos) => {
    if (!editing) return;
    const { r, c, text, native } = editing;
    const column = columns[c];
    const value = native && column.type === 'select' ? (text === '' ? null : (optionsOf(column).find((o) => String(o.value) === text)?.value ?? text)) : parseCell(column, text, numbers).value;
    setEditing(null);
    if ((rows[r][column.key] ?? null) !== (value ?? null)) {
      const next = rows.slice();
      next[r] = { ...rows[r], [column.key]: value };
      commit(next);
    }
    if (move) moveTo({ r: r + move.r, c: c + move.c });
    requestAnimationFrame(() => gridRef.current?.focus({ preventScroll: true }));
  };
  const cancelEdit = () => {
    setEditing(null);
    requestAnimationFrame(() => gridRef.current?.focus({ preventScroll: true }));
  };

  // ---- rows ----
  const focusGrid = () => gridRef.current?.focus({ preventScroll: true });
  const addRow = () => {
    const row = createRow();
    const next = [...rows, row];
    commit(next);
    if (row?.[rowKey] !== undefined) setFresh((f) => new Set(f).add(row[rowKey]));
    const q = { r: next.length - 1, c: 0 };
    setActive(q);
    setAnchor(q);
    requestAnimationFrame(focusGrid);
  };
  /** Delete rows top..bottom; the focus goes back to the grid on the row after them (or before, at the end). */
  const deleteRows = (top: number, bottom: number) => {
    if (readOnly || !allowDeleteRow || !rows.length) return;
    const t = Math.max(0, top);
    const b = Math.min(rows.length - 1, bottom);
    if (b < t) return;
    const n = b - t + 1;
    const label = labelOf(t);
    commit(rows.filter((_, i) => i < t || i > b));
    const q = { r: Math.max(0, Math.min(t, rows.length - n - 1)), c: Math.min(active.c, lastCol) };
    setActive(q);
    setAnchor(q);
    say(n === 1 ? locale.rowDeleted(label) : locale.rowsDeleted(n));
    focusGrid();
  };
  /** Number of editable cells in a range (what Delete / fill down change). */
  const editableIn = (top: number, bottom: number) => (bottom - top + 1) * columns.slice(range.left, range.right + 1).filter((c) => !c.readOnly).length;
  const clearSelection = () => {
    if (readOnly || !rows.length) return;
    const n = editableIn(range.top, range.bottom);
    if (!n) return;
    commit(clearRange(rows, columns, range));
    say(locale.cleared(n));
  };
  const goToProblem = (step: 1 | -1) => {
    const p = nextProblemCell(problems, active, step);
    if (!p) return;
    moveTo(p);
    focusGrid();
  };

  useImperativeHandle(ref, () => ({
    focus: focusGrid,
    focusCell: (rowIndex: number, column: string | number) => {
      const c = typeof column === 'number' ? column : columns.findIndex((x) => x.key === column);
      if (!Number.isInteger(rowIndex) || !rows[rowIndex] || !Number.isInteger(c) || c < 0 || c >= columns.length) return false;
      if (editing) finishEdit();
      setActive({ r: rowIndex, c });
      setAnchor({ r: rowIndex, c });
      focusGrid();
      return true;
    },
  }));

  // ---- keyboard ----
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (editing || e.target !== gridRef.current) return;
    const ctrl = e.ctrlKey || e.metaKey;
    const k = e.key;
    const by = (dr: number, dc: number) => {
      e.preventDefault();
      if (ctrl) {
        // jump to the edge, like a spreadsheet
        moveTo({ r: dr ? (dr < 0 ? 0 : lastRow) : active.r, c: dc ? (dc < 0 ? 0 : lastCol) : active.c }, e.shiftKey);
      } else moveTo({ r: active.r + dr, c: active.c + dc }, e.shiftKey);
    };
    if (k === 'ArrowUp') return by(-1, 0);
    if (k === 'ArrowDown') return by(1, 0);
    if (k === 'ArrowLeft') return by(0, -1);
    if (k === 'ArrowRight') return by(0, 1);
    if (k === 'PageUp') return by(-10, 0);
    if (k === 'PageDown') return by(10, 0);
    if (k === 'Home') {
      e.preventDefault();
      return moveTo(ctrl ? { r: 0, c: 0 } : { r: active.r, c: 0 }, e.shiftKey);
    }
    if (k === 'End') {
      e.preventDefault();
      return moveTo(ctrl ? { r: lastRow, c: lastCol } : { r: active.r, c: lastCol }, e.shiftKey);
    }
    if (k === 'Tab') {
      // leave the grid from its first / last cell, otherwise move along the row
      const back = e.shiftKey;
      if ((back && active.r === 0 && active.c === 0) || (!back && active.r === lastRow && active.c === lastCol)) return;
      e.preventDefault();
      const c = active.c + (back ? -1 : 1);
      return moveTo(c < 0 ? { r: active.r - 1, c: lastCol } : c > lastCol ? { r: active.r + 1, c: 0 } : { r: active.r, c });
    }
    if (k === 'Enter' || k === 'F2') {
      e.preventDefault();
      return startEdit(active.r, active.c);
    }
    if (k === 'Escape') return setAnchor(active);
    if (k === 'F8') {
      e.preventDefault();
      return goToProblem(e.shiftKey ? -1 : 1);
    }
    if (ctrl && (k === 'Delete' || k === 'Backspace')) {
      // the rows of the selection (Cmd+Backspace on a Mac)
      e.preventDefault();
      return deleteRows(range.top, range.bottom);
    }
    if (k === 'Delete' || k === 'Backspace') {
      e.preventDefault();
      return clearSelection();
    }
    if (ctrl && (k === 'z' || k === 'Z')) {
      e.preventDefault();
      return e.shiftKey ? redo() : undo();
    }
    if (ctrl && (k === 'y' || k === 'Y')) {
      e.preventDefault();
      return redo();
    }
    if (ctrl && (k === 'd' || k === 'D')) {
      e.preventDefault();
      if (!readOnly && range.bottom > range.top) {
        const n = editableIn(range.top + 1, range.bottom);
        commit(fillDown(rows, columns, range));
        if (n) say(locale.filled(n));
      }
      return;
    }
    if (ctrl && (k === 'a' || k === 'A')) {
      e.preventDefault();
      setAnchor({ r: 0, c: 0 });
      setActive({ r: lastRow, c: lastCol });
      return;
    }
    // a printable key starts editing with that character
    if (k.length === 1 && !ctrl && !e.altKey) {
      e.preventDefault();
      startEdit(active.r, active.c, k);
    }
  };

  // ---- clipboard (native events: no permission prompt, works with spreadsheets) ----
  const onCopy = (e: ClipboardEvent<HTMLDivElement>) => {
    if (editing || !rows.length) return;
    e.preventDefault();
    e.clipboardData.setData('text/plain', rangeToTsv(rows, columns, range, display));
  };
  const onCut = (e: ClipboardEvent<HTMLDivElement>) => {
    onCopy(e);
    if (!editing) clearSelection();
  };
  const onPaste = (e: ClipboardEvent<HTMLDivElement>) => {
    if (editing || readOnly) return;
    const text = e.clipboardData.getData('text/plain');
    if (!text) return;
    e.preventDefault();
    const matrix = parseTsv(text);
    const start = rows.length ? { r: range.top, c: range.left } : { r: 0, c: 0 };
    const result = pasteMatrix(rows, columns, start, matrix, { createRow, selection: rows.length ? range : undefined, numbers });
    const { rows: next, range: written } = result;
    if (result.written) commit(next);
    setAnchor({ r: written.top, c: written.left });
    setActive({ r: Math.min(written.bottom, Math.max(0, next.length - 1)), c: written.right });
    // what happened, also when nothing could be written; it stays in the footer until the next change
    say(
      [locale.pasted(result.written), result.invalid > 0 && locale.pastedInvalid(result.invalid), result.skippedColumns > 0 && locale.pastedSkipped(result.skippedColumns)]
        .filter(Boolean)
        .join(', ')
    );
  };

  // ---- mouse ----
  const onCellPointerDown = (e: PointerEvent<HTMLTableCellElement>, r: number, c: number) => {
    if (e.button !== 0) return;
    if (editing && (editing.r !== r || editing.c !== c)) finishEdit();
    if (editing && editing.r === r && editing.c === c) return;
    e.preventDefault(); // keep focus on the grid, no text selection
    // touch / pen: a second tap on the active cell opens its editor (a mouse double-clicks)
    if (e.pointerType && e.pointerType !== 'mouse' && !e.shiftKey && !editing && active.r === r && active.c === c && anchor.r === r && anchor.c === c) {
      focusGrid();
      startEdit(r, c);
      return;
    }
    gridRef.current?.focus({ preventScroll: true });
    if (e.shiftKey) setActive({ r, c });
    else moveTo({ r, c });
    dragging.current = true;
  };
  useEffect(() => {
    const up = () => (dragging.current = false);
    window.addEventListener('pointerup', up);
    return () => window.removeEventListener('pointerup', up);
  }, []);

  const problemText = (p: CellProblem | undefined): string | undefined => {
    if (!p) return '';
    if (p.code === 'custom') return p.message;
    const text = locale[p.code];
    // min / max problems always carry their limit
    return typeof text === 'function' ? text(p.limit!) : text;
  };
  const activeProblem = errors.get(`${active.r}:${columns[active.c]?.key}`);
  const canDelete = allowDeleteRow && !readOnly;
  // larger buttons on touch screens
  const footBtn = 'pointer-coarse:h-9 pointer-coarse:px-3';
  const hasSummary = columns.some((c) => c.summary);
  const rowH = ROW_H[size] ?? ROW_H.middle;
  const alignOf = (c: EditableGridColumn<R>) => c.align ?? (c.type === 'number' || c.type === 'currency' ? 'right' : 'left');
  // part classes once per render, not per cell
  const headCellBase = slot.cls('header-cell', 'truncate border-r border-b border-line px-2 py-1.5 text-xs font-semibold tracking-wide text-ink/65 uppercase last:border-r-0 dark:border-line-dark dark:text-ink-dark/65');
  const headCellStyle = slot.sty('header-cell');
  const numBase = slot.cls(
    'row-number',
    'sticky left-0 z-[1] border-r border-b border-line bg-page p-0 text-center text-xs font-normal text-ink/65 tabular-nums dark:border-line-dark dark:bg-page-dark dark:text-ink-dark/65'
  );
  const numStyle = slot.sty('row-number');
  const rowBase = slot.cls('row', 'group/row');
  const rowStyle = slot.sty('row');
  const cellBase = slot.cls('cell', 'relative border-r border-b border-line p-0 last:border-r-0 dark:border-line-dark');
  const cellStyle = slot.sty('cell');
  const sumCellBase = slot.cls('summary-cell', 'border-t border-r border-line bg-page px-2 py-1.5 font-semibold last:border-r-0 dark:border-line-dark dark:bg-page-dark');
  const sumCellStyle = slot.sty('summary-cell');
  /** a class from column.onCell wins over the cell's defaults */
  const withOwn = (base: string, own: string | undefined) => (own ? tw(base, own) : base);
  const editorClass =
    'absolute inset-0 z-[2] w-full min-w-0 rounded-none border-2 border-primary bg-surface px-1.5 text-sm text-ink outline-none dark:bg-surface-dark dark:text-ink-dark';

  const renderEditor = (column: EditableGridColumn<R>) => {
    if (!editing) return null;
    const common = {
      autoFocus: true,
      'aria-label': cellLabelOf(editing.r, editing.c),
      onBlur: () => finishEdit(),
      onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
        // keys that confirm or cancel an input method word (Chinese, Japanese, ...) belong to it
        if (e.nativeEvent.isComposing || e.keyCode === 229) return;
        if (e.key === 'Enter') {
          e.preventDefault();
          finishEdit({ r: e.shiftKey ? -1 : 1, c: 0 });
        } else if (e.key === 'Tab') {
          e.preventDefault();
          finishEdit({ r: 0, c: e.shiftKey ? -1 : 1 });
        } else if (e.key === 'Escape') {
          e.preventDefault();
          cancelEdit();
        }
      },
    };
    if (editing.native && column.type === 'select') {
      return (
        <select {...common} value={editing.text} onChange={(e) => setEditing((s) => (s ? { ...s, text: e.target.value } : s))} className={cx(editorClass, 'cursor-pointer')}>
          <option value="" />
          {optionsOf(column).map((o) => (
            <option key={String(o.value)} value={String(o.value)}>
              {o.label as ReactNode}
            </option>
          ))}
        </select>
      );
    }
    return (
      <input
        {...common}
        type={editing.native && column.type === 'date' ? 'date' : 'text'}
        inputMode={column.type === 'number' || column.type === 'currency' ? 'decimal' : undefined}
        value={editing.text}
        onChange={(e) => setEditing((s) => (s ? { ...s, text: e.target.value } : s))}
        onFocus={(e) => {
          // typing replaced the content: caret at the end; Enter / F2 keeps the text selected
          const el = e.currentTarget;
          if (el.type === 'text') requestAnimationFrame(() => el.setSelectionRange(el.value.length, el.value.length));
        }}
        className={cx(editorClass, alignOf(column) === 'right' && 'text-right tabular-nums')}
      />
    );
  };

  return (
    <div
      {...restProps}
      onBlur={(e: FocusEvent<HTMLDivElement>) => {
        onRootBlur?.(e);
        // focus left the grid: the problems of a row just added show
        if (fresh.size && !e.currentTarget.contains(e.relatedTarget as Node | null)) setFresh(new Set());
      }}
      {...slot('root', 'overflow-hidden rounded-md border border-line bg-surface text-sm text-ink dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark')}>
      <div {...slot('scroll', 'overflow-auto', { maxHeight: height })}>
        <div
          ref={gridRef}
          id={field.id}
          role="grid"
          tabIndex={0}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy ? `${shortcutsId} ${ariaDescribedBy}` : shortcutsId}
          aria-rowcount={rows.length + 1 + (hasSummary ? 1 : 0)}
          aria-colcount={columns.length + (showRowNumbers ? 1 : 0)}
          aria-multiselectable="true"
          aria-readonly={readOnly || undefined}
          aria-activedescendant={rows.length && !editing ? cellId(active.r, active.c) : undefined}
          onKeyDown={onKeyDown}
          onCopy={onCopy}
          onCut={onCut}
          onPaste={onPaste}
          className="relative outline-none"
        >
          {/* layout only: the grid, row and cell roles carry the structure */}
          <table role="presentation" {...slot('table', 'w-full table-fixed border-separate border-spacing-0')}>
            <colgroup>
              {showRowNumbers && <col style={{ width: 48 }} />}
              {columns.map((c) => (
                <col key={c.key} style={c.width ? { width: c.width } : undefined} />
              ))}
            </colgroup>
            <thead {...slot('thead', 'sticky top-0 z-[3] bg-page dark:bg-page-dark')}>
              <tr role="row" aria-rowindex={1} {...slot('header-row')}>
                {showRowNumbers && (
                  <th
                    role="columnheader"
                    aria-colindex={1}
                    {...slot('header-cell', 'sticky left-0 z-[1] border-r border-b border-line bg-page px-2 text-center text-xs font-semibold text-ink/65 dark:border-line-dark dark:bg-page-dark dark:text-ink-dark/65')}
                  >
                    {locale.rowNumber}
                  </th>
                )}
                {columns.map((c, ci) => (
                  <th
                    key={c.key}
                    role="columnheader"
                    aria-colindex={ci + 1 + (showRowNumbers ? 1 : 0)}
                    data-slot="editable-grid-header-cell"
                    style={headCellStyle}
                    className={cx(
                      headCellBase,
                      alignOf(c) === 'right' ? 'text-right' : 'text-left',
                      range.left <= ci && ci <= range.right && rows.length > 0 && 'bg-primary/[0.08] text-ink dark:text-ink-dark'
                    )}
                  >
                    {c.title ?? c.key}
                    {c.required === true && !readOnly && (
                      <span className="ml-0.5 text-danger" aria-hidden="true">
                        *
                      </span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody {...slot('tbody')}>
              {rows.map((row, r) => {
                const inRows = range.top <= r && r <= range.bottom;
                const orig = originalByKey.get(row[rowKey]);
                const label = labelOf(r);
                const activeRow = r === active.r;
                return (
                  <tr
                    key={(row[rowKey] ?? r) as Key}
                    role="row"
                    aria-rowindex={r + 2}
                    data-slot="editable-grid-row"
                    className={rowClassName ? cx(rowBase, typeof rowClassName === 'function' ? rowClassName(row, r) : rowClassName) : rowBase}
                    style={rowStyle}
                  >
                    {showRowNumbers && (
                      <th
                        scope="row"
                        role="rowheader"
                        aria-colindex={1}
                        aria-description={orig ? undefined : locale.newRow}
                        data-slot="editable-grid-row-number"
                        style={numStyle}
                        className={cx(
                          numBase,
                          inRows && 'bg-primary/[0.08] text-ink dark:text-ink-dark',
                          // a row that was not in the original data: a primary bar on the left of its number
                          !orig && "font-semibold text-primary before:absolute before:inset-y-1 before:left-0 before:w-[3px] before:rounded-r before:bg-primary before:content-[''] dark:text-primary-light"
                        )}
                      >
                        <div className={cx('relative flex items-center justify-center', rowH)}>
                          <span className={cx('truncate px-0.5', canDelete && 'group-hover/row:invisible', canDelete && activeRow && '[@media(hover:none)]:invisible')}>{label}</span>
                          {canDelete && (
                            // fills the whole number cell, so hovering anywhere on it shows the action; on touch screens it shows
                            // on the active row. Keyboard: Ctrl+Delete or the Delete row button in the footer
                            <button
                              type="button"
                              tabIndex={-1}
                              aria-label={`${locale.deleteRow} ${label}`}
                              title={`${locale.deleteRow} (Ctrl+Delete)`}
                              onClick={() => deleteRows(r, r)}
                              className={cx(
                                'absolute inset-0 hidden cursor-pointer items-center justify-center text-danger group-hover/row:flex hover:bg-danger/10',
                                activeRow && '[@media(hover:none)]:flex'
                              )}
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          )}
                        </div>
                      </th>
                    )}
                    {columns.map((c, ci) => {
                      const v = row[c.key];
                      const problem = errors.get(`${r}:${c.key}`);
                      const isActive = active.r === r && active.c === ci;
                      const selected = inRows && range.left <= ci && ci <= range.right;
                      // edited: differs from the original row (a new row is marked on its number instead)
                      const dirty = !!orig && isDirty(orig, row, c.key);
                      const isEditing = editing && editing.r === r && editing.c === ci;
                      // a problem outranks the column's own status tint
                      const status = problem ? null : cellStatusOf(c, v, row, r);
                      const cellOwn: TdHTMLAttributes<HTMLTableCellElement> = c.onCell?.(row, r) ?? {};
                      const text = c.render ? null : display(c, v);
                      const { className: ownClass, style: ownStyle, ...own } = cellOwn;
                      return (
                        <td
                          {...own}
                          key={c.key}
                          data-slot="editable-grid-cell"
                          style={ownStyle ? { ...cellStyle, ...ownStyle } : cellStyle}
                          id={cellId(r, ci)}
                          role="gridcell"
                          aria-colindex={ci + 1 + (showRowNumbers ? 1 : 0)}
                          aria-selected={selected}
                          aria-invalid={problem ? true : undefined}
                          aria-readonly={c.readOnly || readOnly || undefined}
                          aria-description={[problem && problemText(problem), dirty && locale.edited].filter(Boolean).join(', ') || undefined}
                          data-active={isActive}
                          // the full text of a long value that may be cut off (screen readers read the whole cell anyway)
                          title={problem ? problemText(problem) : text && text.length > 20 ? text : undefined}
                          onPointerDown={(e) => onCellPointerDown(e, r, ci)}
                          onPointerEnter={() => dragging.current && setActive({ r, c: ci })}
                          onDoubleClick={() => startEdit(r, ci)}
                          className={withOwn(cx(
                            cellBase,
                            !c.readOnly && 'cursor-cell',
                            c.readOnly && !status && 'text-ink/65 dark:text-ink-dark/65',
                            // one background: selection, then problem, then status, then read-only
                            selected && !isActive
                              ? 'bg-primary/10'
                              : problem
                                ? 'bg-danger/[0.06]'
                                : status
                                  ? STATUS_BG[status]
                                  : c.readOnly && 'bg-page/60 dark:bg-white/[0.02]',
                            // the active cell: a 2px primary frame drawn inside the cell
                            isActive && 'shadow-[inset_0_0_0_2px_var(--color-primary)]'
                          ), ownClass)}
                        >
                          <div
                            className={cx(
                              'truncate px-2 leading-8',
                              rowH,
                              size === 'small' && 'leading-7',
                              alignOf(c) === 'right' && 'text-right tabular-nums',
                              problem && 'text-danger-strong dark:text-danger-light',
                              status && STATUS_TEXT[status]
                            )}
                          >
                            {c.render ? c.render(v, row, r) : text}
                          </div>
                          {/* corner marks: red = problem, blue = edited (shapes differ, not just color) */}
                          {problem && <span aria-hidden="true" className="pointer-events-none absolute top-0 right-0 size-0 border-t-[7px] border-l-[7px] border-t-danger border-l-transparent" />}
                          {dirty && !c.readOnly && <span aria-hidden="true" className="pointer-events-none absolute bottom-0.5 left-0.5 size-1.5 rounded-full bg-primary/70" />}
                          {isEditing && renderEditor(c)}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
            {hasSummary && (
              <tfoot {...slot('summary', 'sticky bottom-0 z-[3]')}>
                <tr role="row" aria-rowindex={rows.length + 2}>
                  {showRowNumbers && <th role="rowheader" aria-colindex={1} {...slot('summary-cell', 'sticky left-0 z-[1] border-t border-r border-line bg-page dark:border-line-dark dark:bg-page-dark')} />}
                  {columns.map((c, ci) => {
                    const total = summarize(c, rows);
                    const first = ci === 0 && !c.summary;
                    return (
                      <td
                        key={c.key}
                        role="gridcell"
                        aria-colindex={ci + 1 + (showRowNumbers ? 1 : 0)}
                        data-slot="editable-grid-summary-cell"
                        style={sumCellStyle}
                        className={cx(sumCellBase, alignOf(c) === 'right' && 'text-right tabular-nums')}
                      >
                        {first ? locale.total : total === undefined || total === null ? '' : c.type === 'number' || c.type === 'currency' ? display(c, total) : String(total)}
                      </td>
                    );
                  })}
                </tr>
              </tfoot>
            )}
          </table>
          {rows.length === 0 && <div {...slot('empty', 'px-3 py-6 text-center text-ink/65 dark:text-ink-dark/65')}>{readOnly || !allowAddRow ? locale.noRows : locale.empty}</div>}
        </div>
      </div>

      <div {...slot('footer', 'flex flex-wrap items-center gap-2 border-t border-line px-2 py-1.5 dark:border-line-dark')}>
        {allowAddRow && !readOnly && (
          <Button size="small" icon={<Plus />} onClick={addRow} className={footBtn}>
            {locale.addRow}
          </Button>
        )}
        {canDelete && (
          <Button size="small" icon={<Trash2 />} onClick={() => deleteRows(range.top, range.bottom)} disabled={!rows.length} title={`${locale.deleteRow} (Ctrl+Delete)`} className={footBtn}>
            {locale.deleteRow}
          </Button>
        )}
        {!readOnly && (
          <>
            <Button size="small" icon={<Undo2 />} onClick={undo} disabled={!history.past.length} title={`${locale.undo} (Ctrl+Z)`} className={footBtn}>
              {locale.undo}
            </Button>
            <Button size="small" icon={<Redo2 />} onClick={redo} disabled={!history.future.length} title={`${locale.redo} (Ctrl+Y)`} className={footBtn}>
              {locale.redo}
            </Button>
          </>
        )}
        <Button size="small" type="text" aria-expanded={showShortcuts} aria-controls={shortcutsId} onClick={() => setShowShortcuts((v) => !v)} className={footBtn}>
          {locale.shortcuts}
        </Button>
        {/* not a live region: the active cell's problem is read with the cell (aria-description) */}
        <span {...slot('status', 'ml-auto min-w-0 text-xs break-words whitespace-normal')}>
          {activeProblem ? (
            <span className="text-danger dark:text-danger-light">
              {cellLabelOf(active.r, active.c)}: {problemText(activeProblem)}
            </span>
          ) : errors.size ? (
            <span className="text-danger dark:text-danger-light">
              {locale.errors(errors.size)} {locale.errorRows(problemRows)}
            </span>
          ) : (
            <span className="text-ink/65 dark:text-ink-dark/65">{locale.noErrors}</span>
          )}
        </span>
        {errors.size > 0 && (
          <Button size="small" type="link" onClick={() => goToProblem(1)} title={`${locale.nextProblem} (F8)`} className={footBtn}>
            {locale.nextProblem}
          </Button>
        )}
      </div>
      {/* the result of the last paste / delete / clear / undo: announced, and kept in view until the next change */}
      <div {...slot('notice', 'px-2 pb-1.5 text-xs text-ink/80 empty:p-0 dark:text-ink-dark/80')} role="status" aria-live="polite">
        {notice && <span key={notice.n}>{notice.text}</span>}
      </div>
      {/* the shortcut list: opened with the Keyboard shortcuts button, always describes the grid */}
      <p id={shortcutsId} hidden={!showShortcuts} {...slot('shortcuts', 'border-t border-line px-2 py-1.5 text-xs text-ink/80 dark:border-line-dark dark:text-ink-dark/80')}>
        {locale.hint}
      </p>
    </div>
  );
}
