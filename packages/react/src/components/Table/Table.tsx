import { createContext, memo, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, ChevronUp, CircleAlert, Columns3, Download, Filter, FilterX, Minus, Plus, Printer, RotateCw, SearchX, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import ChoiceBox from '../../lib/choiceBox.tsx';
import type { ChoiceBoxProps } from '../../lib/choiceBox.tsx';
import { getFocusable, moveFocus, trapTab } from '@klaveriuzent/essential-ui-core/focus.js';
import { inNestedPopup, useEscapeLayer } from '../../lib/overlay.ts';
import DatePicker from '../DatePicker/DatePicker.tsx';
import Input from '../Input/Input.tsx';
import InputNumber from '../InputNumber/InputNumber.tsx';
import Pagination from '../Pagination/Pagination.tsx';
import Select from '../Select/Select.tsx';
import Empty from '../Empty/Empty.tsx';
import Spin from '../Spin/Spin.tsx';
import Button from '../Button/Button.tsx';
import CheckboxField from '../Checkbox/Checkbox.tsx';
import Popover from '../Popover/Popover.tsx';
import SelectionBar from '../SelectionBar/SelectionBar.tsx';
import type { SelectionBarAction, SelectionBarPlacement } from '../SelectionBar/SelectionBar.tsx';
import { selectAllKeys } from '@klaveriuzent/essential-ui-core/recipes/selection-bar.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { downloadBytes, writeXlsx } from '@klaveriuzent/essential-ui-core/xlsx/xlsx.js';
import { averageHeight, buildOffsets, indexAt, visibleRange } from '@klaveriuzent/essential-ui-core/Table/virtualUtils.js';
import { NO_SCREENS, getScreens, subscribeScreens } from '@klaveriuzent/essential-ui-core/breakpoints.js';
import type { Breakpoint, Screens } from '@klaveriuzent/essential-ui-core/breakpoints.js';
import {
  activeFilterList,
  aggregate,
  columnKey,
  defaultCompare,
  defaultOperator,
  exportCell,
  exportColumns,
  getValue,
  groupKeyOf,
  groupRows,
  hasActiveFilters,
  matchesRowFilter,
  rowLabel,
  shownOnScreens,
  skeletonRowCount,
  skeletonWidth,
  tableBodyState,
  tableText,
  titleText,
  toCsv,
  toXlsxSheet,
  VALUELESS,
} from '@klaveriuzent/essential-ui-core/Table/tableUtils.js';
import {
  TABLE_ALIGN,
  TABLE_PARTS,
  TABLE_SIZES,
  tableBodyCellClass,
  tableContainerClass,
  tableFilterButtonClass,
  tableFilterIconClass,
  tableFixedCellLook,
  tableFooterClass,
  tableHeaderCellClass,
  tableHeaderContentClass,
  tableLeadCellClass,
  tableRowClass,
  tableSortIconClass,
  tableClass,
  tableLook,
  tableBodyClass,
  tableHeadClass,
  tableTitleClass,
} from '@klaveriuzent/essential-ui-core/recipes/table.js';

import type { PartProps, Slot, SlotProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { PaginationProps } from '../Pagination/Pagination.tsx';
import type {
  HTMLAttributes,
  Key,
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  MouseEventHandler,
  PointerEvent as ReactPointerEvent,
  ReactNode,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from 'react';
import type { Aggregate } from '@klaveriuzent/essential-ui-core/Table/tableUtils.js';
import type { TableAlign, TableSize } from '@klaveriuzent/essential-ui-core/recipes/table.js';

export type { TableAlign, TableSize };

/** Parts of a Table (classNames / styles keys; data-slot="table-<part>"). */
export type TablePart =
  | 'root'
  | 'selection-bar'
  | 'filter-tags'
  | 'title'
  | 'toolbar'
  | 'container'
  | 'scroll'
  | 'table'
  | 'thead'
  | 'header-row'
  | 'header-cell'
  | 'filter-row'
  | 'filter-cell'
  | 'sorter'
  | 'filter'
  | 'tbody'
  | 'row'
  | 'cell'
  | 'selection'
  | 'expand'
  | 'expanded-row'
  | 'expanded-cell'
  | 'group-row'
  | 'subtotal-row'
  | 'empty'
  | 'skeleton'
  | 'error'
  | 'summary'
  | 'footer'
  | 'pagination'
  | 'loading';

/** A column's dataIndex: a field of the row (or any key), or a path into nested objects, e.g. ['vendor', 'name']. */
export type TableDataIndex<T> = Extract<keyof T, string | number> | (string & {}) | number | readonly (string | number)[];

/** Sort direction of a column. */
export type SortOrder = 'ascend' | 'descend';

/** Input type of a column in the filter row. */
export type TableFilterType = 'text' | 'number' | 'date' | 'boolean';

/** Value of a column filter menu option. */
export type TableFilterValue = string | number | boolean;

/** One option of a column filter menu. */
export interface TableColumnFilter {
  /** Text of the option */
  text: ReactNode;
  /** Value passed to onFilter */
  value: TableFilterValue;
}

/** A column of the Table. */
export interface TableColumn<T extends object = Record<string, unknown>> {
  /** Column title */
  title?: ReactNode;
  /** Data field; use an array for nested fields, e.g. ['vendor', 'name'] */
  dataIndex?: TableDataIndex<T>;
  /** Unique column key; required without dataIndex. @default dataIndex */
  key?: string;
  /** Customizes the cell content */
  render?: { bivarianceHack(value: unknown, record: T, index: number): ReactNode }['bivarianceHack'];
  /** Extra class for the title and every cell of this column; wins over the built-in ones for the same property */
  className?: string;
  /** Extra props for each cell of this column, e.g. className / style to color a cell by its value, or onClick. colSpan / rowSpan merge cells; 0 hides a cell covered by the merge. rowSpan does not suit virtual */
  onCell?: { bivarianceHack(record: T, index: number): TdHTMLAttributes<HTMLTableCellElement> }['bivarianceHack'];
  /** Extra props for this column title, e.g. className, style, title */
  onHeaderCell?: { bivarianceHack(column: TableColumn<T>): ThHTMLAttributes<HTMLTableCellElement> }['bivarianceHack'];
  /** Column width */
  width?: number | string;
  /** Narrowest width when the column is resized. @default 48 */
  minWidth?: number;
  /** Overrides the Table's resizable for this column */
  resizable?: boolean;
  /** Text alignment. @default 'left' */
  align?: TableAlign;
  /** Truncates long text with an ellipsis. @default false */
  ellipsis?: boolean;
  /** Starts hidden (can be shown through columnChooser). @default false */
  hidden?: boolean;
  /** Value in the group subtotal row */
  aggregate?: Aggregate<T>;
  /** Formats the subtotal value */
  aggregateRender?: { bivarianceHack(value: unknown, rows: T[]): ReactNode }['bivarianceHack'];
  /** Plain value for CSV / Excel / print (default: the raw dataIndex value). Numbers, dates and booleans keep their type in Excel */
  exportValue?: { bivarianceHack(value: unknown, record: T, index: number): string | number | boolean | Date | null | undefined }['bivarianceHack'];
  /** Column title in the CSV / Excel / print header (default: the title text) */
  exportTitle?: string;
  /** Number format of this column in the Excel file, e.g. '#,##0' or '0.00%' */
  exportNumFmt?: string;
  /** false = left out of export / print. @default true */
  exportable?: boolean;
  /** true = automatic sorting, or your own compare function */
  sorter?: boolean | { bivarianceHack(a: T, b: T): number }['bivarianceHack'];
  /** Initial sort order */
  defaultSortOrder?: SortOrder;
  /** Options of the column filter menu */
  filters?: TableColumnFilter[];
  /** Decides which rows pass; defaults to comparing the dataIndex value */
  onFilter?: { bivarianceHack(value: TableFilterValue, record: T): boolean }['bivarianceHack'];
  /** Filters active at the start */
  defaultFilteredValue?: TableFilterValue[];
  /** Keeps the column visible when scrolling sideways (set scroll.x) */
  fixed?: 'left' | 'right' | true;
  /** Input type in filterRow; false turns it off. @default 'text' */
  filterType?: TableFilterType | false;
  /** Screens the column shows on: e.g. ['md'] shows it from 768 px up, ['lg'] from 992 px up. Columns without it always show. Hidden columns still filter, sort and export */
  responsive?: Breakpoint[];
}

/** Paging settings of a Table: any Pagination prop (the Table keeps the total). */
export interface TablePaginationConfig extends Omit<PaginationProps, 'total' | 'showTotal'> {
  /** Text next to the pager; false hides it. @default "1–10 of 125" (locale.rangeTotal) */
  showTotal?: PaginationProps['showTotal'] | false;
  /** Rows per page. @default 10 */
  pageSize?: number;
  /** Current page (controlled) */
  current?: number;
  /** Initial page. @default 1 */
  defaultCurrent?: number;
  /** Called when the page changes */
  onChange?: (page: number, pageSize: number) => void;
}

/** Row selection settings of a Table. */
export interface RowSelection<T extends object = Record<string, unknown>> {
  /** Selection type. @default 'checkbox' */
  type?: 'checkbox' | 'radio';
  /** Selected row keys (controlled) */
  selectedRowKeys?: Key[];
  /** Initial selection. @default [] */
  defaultSelectedRowKeys?: Key[];
  /** Called when the selection changes */
  onChange?: { bivarianceHack(selectedRowKeys: Key[], selectedRows: T[]): void }['bivarianceHack'];
  /** E.g. disable some rows; disabledReason says why (a tooltip on the box, read by screen readers too) */
  getCheckboxProps?: { bivarianceHack(record: T): { disabled?: boolean; disabledReason?: string } }['bivarianceHack'];
  /** Name of a row in its checkbox label, e.g. record.no gives "Select PO-1042". @default the first column value that is text or a number */
  getRowLabel?: { bivarianceHack(record: T): string }['bivarianceHack'];
  /** Bulk actions: while rows are selected a SelectionBar shows them with the count, "Select all" and "Clear". */
  actions?: TableSelectionAction<T>[];
  /** Where the selection bar sits: above the table, or floating at the bottom of the screen. @default 'top' */
  barPlacement?: SelectionBarPlacement;
  /** "Select all N" in the selection bar picks every row of every page (rows whose checkbox is disabled stay out). @default true */
  selectAll?: boolean;
  /** Extra content in the selection bar, e.g. the total amount of the selected rows. */
  barExtra?: { bivarianceHack(selectedRows: T[]): ReactNode }['bivarianceHack'];
}

/** A bulk action of a Table's selection bar; onClick gets the selected keys and rows. */
export interface TableSelectionAction<T extends object = Record<string, unknown>> extends Omit<SelectionBarAction, 'onClick'> {
  /** Runs the action on the selected rows; a returned Promise shows a spinner until it settles. */
  onClick?: { bivarianceHack(selectedRowKeys: Key[], selectedRows: T[]): void | PromiseLike<unknown> }['bivarianceHack'];
}

/** Expandable rows of a Table. */
export interface Expandable<T extends object = Record<string, unknown>> {
  /** Detail content below the row */
  expandedRowRender?: { bivarianceHack(record: T, index: number, indent: number, expanded: boolean): ReactNode }['bivarianceHack'];
  /** Which rows can be expanded */
  rowExpandable?: { bivarianceHack(record: T): boolean }['bivarianceHack'];
  /** Expanded row keys (controlled) */
  expandedRowKeys?: Key[];
  /** Rows expanded at the start. @default [] */
  defaultExpandedRowKeys?: Key[];
  /** Expand every row at the start. @default false */
  defaultExpandAllRows?: boolean;
  /** Click anywhere on the row to expand it. @default false */
  expandRowByClick?: boolean;
  /** Called when a row expands or collapses */
  onExpand?: { bivarianceHack(expanded: boolean, record: T): void }['bivarianceHack'];
  /** Called with every expanded row key */
  onExpandedRowsChange?: (expandedKeys: Key[]) => void;
  /** Title of the expand column */
  columnTitle?: ReactNode;
  /** Width of the expand column. @default 48 */
  columnWidth?: number;
  /** Show the expand column. @default true */
  showExpandColumn?: boolean;
}

/** Sorting passed to the Table's onChange (empty when no column is sorted). */
export interface TableSorterResult<T extends object = Record<string, unknown>> {
  /** The sorted column */
  column?: TableColumn<T>;
  /** Its key */
  columnKey?: string;
  /** Its dataIndex */
  field?: TableDataIndex<T>;
  /** Sort direction */
  order?: SortOrder;
}

/** Export button settings of a Table. */
export interface TableExportOptions {
  /** File name without extension. @default 'table' */
  filename?: string;
  /** Formats offered; both show a menu. @default ['csv'] */
  formats?: ('csv' | 'xlsx')[];
  /** Excel sheet name. @default 'Sheet1' */
  sheetName?: string;
  /** CSV separator, e.g. ';' for Excel set to Indonesian. @default ',' */
  separator?: string;
}

/** Texts of a Table. */
export type TableLocale = ComponentLocaleProp<'Table'>;

export interface TableProps<T extends object = Record<string, unknown>>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onChange' | 'className' | 'style'>,
    PartProps<TablePart> {
  /** Rows to display. @default [] */
  dataSource?: T[];
  /** Column definitions. @default [] */
  columns?: TableColumn<T>[];
  /** Unique field of each row, or a function returning the key. @default 'key' */
  rowKey?: Extract<keyof T, string> | (string & {}) | { bivarianceHack(record: T): Key }['bivarianceHack'];
  /** Paging settings; false turns it off. @default {} */
  pagination?: TablePaginationConfig | false;
  /** Enables row selection */
  rowSelection?: RowSelection<T>;
  /** x = minimum table width (horizontal scroll), y = maximum height (titles stay visible) */
  scroll?: { x?: number | string | true; y?: number | string };
  /** Draw only the rows in view (plus overscan above and below), for tens of thousands of rows. Needs scroll.y (480 when missing). Row heights are measured when first shown, so expanded rows and group headers may be taller; rowHeight gives the first guess. @default false */
  virtual?: boolean | { rowHeight?: number; overscan?: number };
  /** Row density. @default 'large' */
  size?: TableSize;
  /** Borders around every cell; always on when a column is resizable. @default false */
  bordered?: boolean;
  /** Every other row shaded. @default false */
  striped?: boolean;
  /** Group rows under header rows that open and close (dataIndex or function); columns with aggregate get a subtotal row */
  groupBy?: TableDataIndex<T> | { bivarianceHack(record: T): unknown }['bivarianceHack'];
  /** Group header text. @default the group value */
  groupRender?: { bivarianceHack(key: unknown, rows: T[]): ReactNode }['bivarianceHack'];
  /** Button to hide / show columns. @default false */
  columnChooser?: boolean;
  /** Keys of the hidden columns (controlled), e.g. restored from the user's saved settings */
  hiddenColumns?: string[];
  /** Hidden columns at the start. @default the columns with hidden: true */
  defaultHiddenColumns?: string[];
  /** When columns are hidden / shown */
  onHiddenColumnsChange?: (hiddenKeys: string[]) => void;
  /** Column widths in px by column key (controlled), e.g. restored from the user's saved settings; pair with onColumnWidthsChange */
  columnWidths?: Record<string, number>;
  /** Every resized width by column key, after the user resized a column (or reset one by double-click) */
  onColumnWidthsChange?: (widths: Record<string, number>) => void;
  /** Active filters as removable tags above the table, with their count and "Clear all filters". @default true */
  filterTags?: boolean;
  /** Button that downloads every filtered, sorted row. formats: ['csv'] (default), ['xlsx'], or both (a menu). Excel keeps numbers and dates as real numbers and dates, with a bold, frozen header; sheetName names the sheet. separator ';' for CSV in Excel set to Indonesian. @default false */
  exportable?: boolean | TableExportOptions;
  /** Button that prints the same rows as a plain table. @default false */
  printable?: boolean | { title?: string };
  /** filled: a soft grey header band; clean: a header without a fill. Both use small uppercase titles with a firm line under them. @default 'filled' */
  variant?: 'filled' | 'clean';
  /** Show a loading indicator: placeholder rows while there is no data yet, a spinner over the rows otherwise. @default false */
  loading?: boolean;
  /** The data could not be loaded: true, or the reason to show (text or element). The body shows the message and a "Reload" button (with onRetry); filters and sorting stay. @default false */
  error?: boolean | ReactNode;
  /** Called by the "Reload" button of the error state; without it the button is left out */
  onRetry?: () => void;
  /** Filter row below the column titles. 'menu' adds an operator menu button to every cell. @default false */
  filterRow?: boolean | 'menu';
  /** Content above the table, e.g. action buttons */
  title?: { bivarianceHack(pageData: T[]): ReactNode }['bivarianceHack'];
  /** Content below the table */
  footer?: { bivarianceHack(pageData: T[]): ReactNode }['bivarianceHack'];
  /** Extra props for each row, e.g. onClick, onDoubleClick, className, style */
  onRow?: { bivarianceHack(record: T, index: number): HTMLAttributes<HTMLTableRowElement> }['bivarianceHack'];
  /** Extra props for the title row (index 0) and the filter row (index 1) */
  onHeaderRow?: { bivarianceHack(columns: TableColumn<T>[], index: number): HTMLAttributes<HTMLTableRowElement> }['bivarianceHack'];
  /** Classes for a row, e.g. 'bg-warning/[0.07]' for low stock. The row background also shows on fixed columns and stays visible under the stripe, hover and selected tints. Use light tints so text keeps its contrast */
  rowClassName?: string | { bivarianceHack(record: T, index: number): string }['bivarianceHack'];
  /** Called when the page, filters, or sorting change */
  onChange?: {
    bivarianceHack(pagination: { current: number; pageSize: number }, filters: Record<string, TableFilterValue[]>, sorter: TableSorterResult<T>): void;
  }['bivarianceHack'];
  /** Columns can be resized by dragging the right edge of their title. The other columns keep their width and the table may scroll sideways; { fit: true } keeps the table as wide as its container, so the other columns adjust. Double-click that edge to go back to the starting width. @default false */
  resizable?: boolean | { fit?: boolean };
  /** Called after the user resizes a column */
  onColumnResize?: { bivarianceHack(column: TableColumn<T>, width: number): void }['bivarianceHack'];
  /** Override built-in texts, e.g. for translation */
  locale?: TableLocale;
  /** Rows that expand to show details */
  expandable?: Expandable<T>;
  /** Total rows at the bottom of the table, made of Table.Summary.Row / Cell */
  summary?: { bivarianceHack(pageData: T[]): ReactNode }['bivarianceHack'];
  /** Table name for screen readers */
  'aria-label'?: string;
}

/** Table.Summary: the footer rows (Table.Summary.Row / Cell). */
export interface TableSummaryProps {
  /** Stays visible at the bottom while the table scrolls (scroll.y). @default false */
  fixed?: boolean;
  children?: ReactNode;
}

/** Table.Summary.Row: a footer <tr>. */
export interface TableSummaryRowProps extends HTMLAttributes<HTMLTableRowElement> {
  /** data-slot of the row */
  'data-slot'?: string;
}

/** Table.Summary.Cell: one footer cell; count the selection / expand columns too when present. */
export interface TableSummaryCellProps {
  /** Columns the cell spans */
  colSpan?: number;
  /** Rows the cell spans */
  rowSpan?: number;
  /** Text alignment. @default 'left' */
  align?: TableAlign;
  /** Makes it a header cell (`<th>`): 'row' for the label of a total, so screen readers read it with the amount */
  scope?: 'row' | 'col';
  /** Extra class on the cell */
  className?: string;
  children?: ReactNode;
}

/** Texts the Table uses (after merging the locale prop and ConfigProvider). */
type TableTexts = ComponentLocale<'Table'>;
/** Operators named in the filter-row menu. */
type FilterOperator = keyof TableTexts['filterOperators'];
/** A filter-row value of one column, kept as text ('' = empty). */
interface CellFilter {
  operator: string;
  value: string;
}
/** A column with its worked-out key. */
type InnerColumn<T extends object> = TableColumn<T> & { _key: string };
/** Fixed side of a header / body cell. */
type FixedSide = 'left' | 'right' | null;
/** The current sort. */
interface SortState {
  columnKey: string;
  order: SortOrder;
}
/** One entry of the grouped row list. */
type DisplayRow<T> = { group: 'head' | 'total'; key: unknown } | { group?: undefined; record: T; index: number };
/** One body <tr>: group header, row, expanded content or group subtotal. */
type BodyItem<T> =
  | { type: 'head'; key: unknown; vkey: string }
  | { type: 'total'; key: unknown; vkey: string }
  | { type: 'row'; record: T; index: number; key: Key; vkey: string }
  | { type: 'expanded'; record: T; index: number; key: Key; vkey: string };

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, ChevronDown, ChevronUp, CircleAlert, Columns3, Download, Filter, FilterX, Minus, Plus, Printer, RotateCw, SearchX, X };

/*
 * Table (dataSource, columns, rowKey, pagination, rowSelection, ...),
 * plus an optional filter row (filterRow + column.filterType). filterRow="menu" adds an
 * operator menu button to every filter cell (contains, starts with, is empty, ...).
 * All sorting, filtering, and paging happen on the client.
 */

const DEFAULT_LOCALE: TableTexts = {
  emptyText: 'No data',
  noResults: 'No rows match the filters',
  clearFilters: 'Clear filters',
  loading: 'Loading data',
  loadError: 'The data could not be loaded',
  retry: 'Reload',
  filterTitle: 'Filter',
  filterConfirm: 'Apply',
  rangeTotal: (from: number, to: number, total: number) => `${from}–${to} of ${total}`,
  resultCount: (count: number) => (count === 1 ? '1 result' : `${count} results`),
  activeFilters: (count: number) => (count === 1 ? '1 filter active' : `${count} filters active`),
  clearAllFilters: 'Clear all filters',
  removeFilter: (label: string) => `Remove filter ${label}`,
  filterColumn: (title: string, active: number) => (active ? `Filter ${title} (${active} active)` : `Filter ${title}`),
  selectRowNamed: (name: string) => `Select ${name}`,
  sortAscend: 'Click to sort ascending',
  sortDescend: 'Click to sort descending',
  sortCancel: 'Click to cancel sorting',
  filterOperator: 'Operator',
  filterReset: 'Reset',
  selectAll: 'Select all rows on this page',
  selectRow: 'Select row',
  expand: 'Expand row',
  collapse: 'Collapse row',
  resizeColumn: 'Resize column',
  itemsPerPage: '/ page',
  prevPage: 'Previous page',
  nextPage: 'Next page',
  all: 'All',
  yes: 'Yes',
  no: 'No',
  filterClear: 'Clear',
  columns: 'Columns',
  exportCsv: 'Export',
  exportFormatCsv: 'CSV (.csv)',
  exportFormatXlsx: 'Excel (.xlsx)',
  print: 'Print',
  subtotal: 'Subtotal',
  expandGroup: 'Show group',
  collapseGroup: 'Hide group',
  filterOperators: {
    contains: 'Contains',
    doesnotcontain: 'Does not contain',
    startswith: 'Starts with',
    endswith: 'Ends with',
    eq: 'Is equal to',
    neq: 'Is not equal to',
    gt: 'Is greater than',
    gte: 'Is greater than or equal to',
    lt: 'Is less than',
    lte: 'Is less than or equal to',
    isempty: 'Is empty',
    isnotempty: 'Is not empty',
  },
};

// the screen store is read only while a column has `responsive` (no media queries otherwise)
const noSubscribe = () => () => {};
const noScreens = (): Screens => NO_SCREENS;

/** Narrowest a resizable column can be dragged to, unless column.minWidth says otherwise. */
const MIN_COLUMN_WIDTH = 48;

/** First guess of a row's height per size, before rows are measured (virtual scrolling). */
const ROW_ESTIMATE: Record<TableSize, number> = { large: 47, middle: 39, small: 31 };

const SIZES = TABLE_SIZES;

const OPERATOR_OPTIONS = Object.entries({ eq: '=', neq: '≠', gt: '>', gte: '≥', lt: '<', lte: '≤' }).map(([value, label]) => ({
  value,
  label,
}));

/** Operators offered by the filterRow="menu" button, per filterType. */
const MENU_OPERATORS: Record<TableFilterType, FilterOperator[]> = {
  text: ['contains', 'doesnotcontain', 'startswith', 'endswith', 'eq', 'neq', 'isempty', 'isnotempty'],
  number: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'isempty', 'isnotempty'],
  date: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'isempty', 'isnotempty'],
  boolean: ['isempty', 'isnotempty'],
};

/**
 * The value control of a filter cell, using the library's own fields (Select / InputNumber / DatePicker / Input).
 * Values are kept as strings ('' = empty) so matchesRowFilter treats every type the same way.
 */
interface FilterValueInputProps {
  type: TableFilterType;
  value: string;
  onChange: (value: string) => void;
  locale: TableTexts;
  disabled?: boolean;
  placeholder?: string;
  label: string;
}

const isOperator = (op: string): op is FilterOperator => op in DEFAULT_LOCALE.filterOperators;

function FilterValueInput({ type, value, onChange, locale, disabled, placeholder, label }: FilterValueInputProps) {
  if (type === 'boolean') {
    return (
      <Select
        value={value}
        disabled={disabled}
        aria-label={label}
        onChange={(v: string) => onChange(v)}
        options={[
          { value: '', label: locale.all },
          { value: 'true', label: locale.yes },
          { value: 'false', label: locale.no },
        ]}
      />
    );
  }
  if (type === 'number') {
    return (
      <InputNumber
        controls={false}
        value={value === '' ? null : Number(value)}
        disabled={disabled}
        placeholder={placeholder}
        aria-label={label}
        onChange={(n) => onChange(n === null ? '' : String(n))}
      />
    );
  }
  if (type === 'date') {
    return <DatePicker value={value || null} disabled={disabled} placeholder={placeholder} aria-label={label} onChange={(v) => onChange(v ?? '')} />;
  }
  return <Input allowClear value={value} disabled={disabled} placeholder={placeholder} aria-label={label} onChange={(e) => onChange(e.target.value)} />;
}

/** Row / header selection box, same look as Checkbox and Radio. */
interface SelectBoxProps extends Omit<ChoiceBoxProps, 'type'> {
  indeterminate?: boolean;
  type?: 'checkbox' | 'radio';
}

function Checkbox({ checked, indeterminate = false, type = 'checkbox', disabled, ...props }: SelectBoxProps) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return <ChoiceBox ref={ref} type={type} checked={checked} disabled={disabled} className={cx('align-middle', disabled && 'opacity-40')} {...props} />;
}

/**
 * Shared logic for the filter popups: a button that opens a panel rendered in a portal (so the table's
 * scroll box can't clip it), right-aligned to the button, kept inside the viewport, closed on outside
 * click / Escape / scroll / resize. Keyboard: focus moves into the panel on open, arrows move between
 * options, Tab stays inside, and closing returns the focus to the button.
 */
function usePopover({ onOpen }: { onOpen?: () => void } = {}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    if (panelRef.current?.contains(document.activeElement)) buttonRef.current?.focus();
    setOpen(false);
  }, []);

  const toggle = (e: ReactMouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!open) {
      const r = buttonRef.current!.getBoundingClientRect();
      setPos({ top: r.bottom + 4, left: r.right });
      onOpen?.();
    }
    setOpen((o) => !o);
  };

  // Keep the panel inside the viewport.
  useLayoutEffect(() => {
    if (!open || !panelRef.current || !pos) return;
    const w = panelRef.current.offsetWidth;
    const left = Math.max(8, Math.min(pos.left - w, window.innerWidth - w - 8));
    panelRef.current.style.left = `${left}px`;
  }, [open, pos]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) =>
      !panelRef.current?.contains(e.target as Node | null) && !buttonRef.current?.contains(e.target as Node | null) && !inNestedPopup(e.target, panelRef.current) && close();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return; // useEscapeLayer below
      const panel = panelRef.current;
      if (!panel?.contains(document.activeElement)) return;
      if (trapTab(e, panel)) return;
      const options = getFocusable(panel).filter((el) => el.matches('[role^=menuitem], input[type=checkbox], input[type=radio]'));
      if ((options as (Element | null)[]).includes(document.activeElement) && moveFocus(e, options)) e.preventDefault();
    };
    // land inside the panel (it is portaled to the end of <body>, out of the normal Tab order)
    requestAnimationFrame(() => getFocusable(panelRef.current)[0]?.focus({ preventScroll: true }));
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    // the page or the table scrolled away from the button; scrolling the panel's own list is fine
    const onScroll = (e: Event) => !panelRef.current?.contains(e.target as Node | null) && close();
    window.addEventListener('resize', close);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open, close]);

  // Escape closes only this panel, not a Modal / Drawer around the table.
  useEscapeLayer(open, close);

  return { open, pos, close, toggle, buttonRef, panelRef };
}

const panelClass = TABLE_PARTS.panel;

/** Filter dropdown: checkbox list + Reset / Apply. */
interface FilterDropdownProps {
  column: { filters?: TableColumnFilter[] };
  /** the column title as text (the button's name: "Filter Status (2 active)") */
  label: string;
  columnKey: string;
  value: TableFilterValue[];
  onConfirm: (values: TableFilterValue[]) => void;
  locale: TableTexts;
  slot: Slot<TablePart>;
}

function FilterDropdown({ column, label, columnKey, value, onConfirm, locale, slot }: FilterDropdownProps) {
  const { Filter } = useIcons(ICONS);
  const [draft, setDraft] = useState(value);
  const { open, pos, close, toggle, buttonRef, panelRef } = usePopover({ onOpen: () => setDraft(value) });
  const active = value.length > 0;

  const toggleValue = (v: TableFilterValue) => setDraft((d) => (d.includes(v) ? d.filter((x) => x !== v) : [...d, v]));

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label ? tableText(locale.filterColumn, label, value.length) : locale.filterTitle}
        aria-expanded={open}
        data-filter-for={columnKey}
        onClick={toggle}
        {...slot('filter', tableFilterButtonClass(active))}
      >
        <Filter className={tableFilterIconClass(active)} />
      </button>
      {open &&
        createPortal(
          <div
            data-popup
            ref={panelRef}
            style={{ position: 'fixed', top: pos?.top, left: pos?.left }}
            className={cx(panelClass, 'min-w-40')}
          >
            <ul className={TABLE_PARTS.filterList}>
              {(column.filters ?? []).map((f) => (
                <li key={String(f.value)}>
                  <label className={TABLE_PARTS.filterOption}>
                    <Checkbox checked={draft.includes(f.value)} onChange={() => toggleValue(f.value)} />
                    {f.text}
                  </label>
                </li>
              ))}
            </ul>
            <div className={TABLE_PARTS.filterActions}>
              <button
                type="button"
                disabled={draft.length === 0}
                onClick={() => setDraft([])}
                className={TABLE_PARTS.filterReset}
              >
                {locale.filterReset}
              </button>
              <button
                type="button"
                onClick={() => {
                  onConfirm(draft);
                  close();
                }}
                className={TABLE_PARTS.filterConfirm}
              >
                {locale.filterConfirm}
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

/** Filter row input, chosen by column.filterType. */
interface FilterCellProps {
  type: TableFilterType;
  filter: CellFilter | undefined;
  onChange: (filter: CellFilter | undefined) => void;
  locale: TableTexts;
  label: string;
}

function FilterRowCell({ type, filter, onChange, locale, label }: FilterCellProps) {
  const set = (patch: Partial<CellFilter>) => onChange({ operator: filter?.operator ?? defaultOperator(type), value: filter?.value ?? '', ...patch });
  const input = <FilterValueInput type={type} value={filter?.value ?? ''} onChange={(value) => set({ value })} locale={locale} label={label} />;

  if (type !== 'number' && type !== 'date') return input;
  return (
    <div className="flex gap-1">
      <Select className="w-16 shrink-0" value={filter?.operator ?? 'eq'} onChange={(operator: string) => set({ operator })} options={OPERATOR_OPTIONS} aria-label={`${label}: ${locale.filterOperator}`} />
      <div className="min-w-0 flex-1">{input}</div>
    </div>
  );
}

/** filterRow="menu" cell: value input + filter button that opens an operator menu. */
function FilterMenuCell({ type, filter, onChange, locale, label }: FilterCellProps) {
  const { Check, Filter, X } = useIcons(ICONS);
  const operator = filter?.operator ?? defaultOperator(type);
  const value = filter?.value ?? '';
  const valueless = VALUELESS.includes(operator);
  const active = valueless || value !== '';
  const { open, pos, close, toggle, buttonRef, panelRef } = usePopover();

  const setValue = (v: string) => onChange({ operator, value: v });
  const pickOperator = (op: string) => {
    onChange({ operator: op, value: VALUELESS.includes(op) ? '' : value });
    close();
  };
  const clear = () => {
    onChange(undefined);
    close();
  };

  const itemClass =
    'flex w-full cursor-pointer items-center gap-2 px-3 py-1.5 text-left whitespace-nowrap hover:bg-black/5 dark:hover:bg-white/10';

  return (
    <div className="flex gap-1">
      <div className="min-w-0 flex-1">
        <FilterValueInput
          type={type}
          value={value}
          onChange={setValue}
          locale={locale}
          label={label}
          disabled={valueless}
          placeholder={valueless && isOperator(operator) ? locale.filterOperators[operator] : undefined}
        />
      </div>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label ? tableText(locale.filterColumn, label, active ? 1 : 0) : locale.filterTitle}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
        className={cx(
          'inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors',
          active
            ? 'border-primary bg-primary/10 text-primary-strong dark:text-primary-light'
            : 'border-line bg-page text-ink/70 hover:bg-black/5 dark:border-line-dark dark:bg-page-dark dark:text-ink-dark/70 dark:hover:bg-white/10'
        )}
      >
        <Filter className={cx('size-3.5', active && 'fill-current')} />
      </button>
      {open &&
        createPortal(
          <div data-popup ref={panelRef} role="menu" style={{ position: 'fixed', top: pos?.top, left: pos?.left }} className={cx(panelClass, 'min-w-48 py-1')}>
            {(MENU_OPERATORS[type] ?? MENU_OPERATORS.text).map((op) => (
              <button
                key={op}
                type="button"
                role="menuitemradio"
                aria-checked={op === operator}
                onClick={() => pickOperator(op)}
                className={cx(itemClass, op === operator && 'text-primary dark:text-primary-light')}
              >
                <Check className={cx('size-3.5 shrink-0', op !== operator && 'invisible')} />
                {locale.filterOperators[op]}
              </button>
            ))}
            <div className="my-1 border-t border-line dark:border-line-dark" />
            <button
              type="button"
              role="menuitem"
              disabled={!filter}
              onClick={clear}
              className={cx(itemClass, 'disabled:cursor-default disabled:text-ink/30 disabled:hover:bg-transparent dark:disabled:text-ink-dark/30')}
            >
              <X className="size-3.5 shrink-0" />
              {locale.filterClear}
            </button>
          </div>,
          document.body
        )}
    </div>
  );
}

// Row tints, fixed-cell backgrounds and edge shadows: see recipes/table.js in the core package.

/** Cell styling shared with Table.Summary (padding, borders, sticky footer). */
const SummaryContext = createContext<{ pad: string; cellBorder: string; fixed: boolean }>({ pad: SIZES.large, cellBorder: '', fixed: false });

/** <tfoot> content wrapper. fixed: stays visible at the bottom when scroll.y is set. */
export function Summary({ fixed = false, children }: TableSummaryProps) {
  const ctx = useContext(SummaryContext);
  return <SummaryContext.Provider value={{ ...ctx, fixed: !!fixed }}>{children}</SummaryContext.Provider>;
}

export function SummaryRow({ children, ...rest }: TableSummaryRowProps) {
  return <tr {...rest}>{children}</tr>;
}

/** One footer cell. Count the selection / expand columns too when using colSpan. */
export function SummaryCell({ colSpan, rowSpan, align = 'left', scope, className, children }: TableSummaryCellProps) {
  const { pad, cellBorder, fixed } = useContext(SummaryContext);
  const Cell = scope ? 'th' : 'td';
  return (
    <Cell
      scope={scope}
      colSpan={colSpan}
      rowSpan={rowSpan}
      className={cx(
        cellBorder,
        pad,
        'bg-page font-semibold dark:bg-page-dark',
        align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left',
        // top line separates it from the rows scrolling underneath
        fixed && 'sticky bottom-0 z-10 border-t',
        className
      )}
    >
      {children}
    </Cell>
  );
}

Summary.Row = SummaryRow;
Summary.Cell = SummaryCell;

/** A virtual-window row: re-renders only when its item, position or the table's row version changes. */
interface VirtualRowProps {
  item: BodyItem<object>;
  n: number;
  version: object;
  render: { bivarianceHack(item: BodyItem<object>, n: number): ReactNode }['bivarianceHack'];
}
const VirtualRow = memo(
  ({ item, n, render }: VirtualRowProps) => render(item, n),
  (a, b) => a.item === b.item && a.n === b.n && a.version === b.version
);

/** Empty row standing in for the rows above / below the virtual window. */
function Spacer({ height, colSpan }: { height: number; colSpan: number }) {
  return (
    <tr aria-hidden="true">
      <td colSpan={colSpan} style={{ height, padding: 0, border: 0 }} />
    </tr>
  );
}

/** Part props (data-slot, className, style) with props given by onHeaderRow / onHeaderCell on top. */
function mergeOwn(part: SlotProps, own: HTMLAttributes<HTMLElement> | undefined): SlotProps & HTMLAttributes<HTMLElement> {
  if (!own) return part;
  return {
    ...part,
    ...own,
    className: own.className ? tw(part.className, own.className) : part.className,
    style: own.style ? { ...part.style, ...own.style } : part.style,
  };
}

/** Square +/- button of an expandable row. */
function ExpandIcon({ expanded, onClick, label }: { expanded: boolean; onClick: MouseEventHandler<HTMLButtonElement>; label: string }) {
  const { Minus, Plus } = useIcons(ICONS);
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={expanded}
      onClick={onClick}
      className={TABLE_PARTS.expandIcon}
    >
      {expanded ? <Minus className="size-3" strokeWidth={2.5} /> : <Plus className="size-3" strokeWidth={2.5} />}
    </button>
  );
}

/**
 * @param {object[]} dataSource
 * @param {object[]} columns          see the Column table in the docs
 * @param {string|(record) => any} rowKey
 * @param {false|object} pagination   Pagination props (pageSize, showSizeChanger, showTotal, showQuickJumper, ...); false hides it
 * @param {object} rowSelection       { type?, selectedRowKeys?, defaultSelectedRowKeys?, onChange?, getCheckboxProps? }
 * @param {{x?: number|string|true, y?: number|string}} scroll
 * @param {'large'|'middle'|'small'} size
 * @param {boolean} bordered         lines around every cell; always on when a column is resizable
 * @param {boolean} loading          placeholder rows while there is no data yet, a spinner over the rows otherwise
 * @param {boolean|ReactNode} error  the data could not be loaded (true or the reason); the body shows it with a Reload button
 * @param {() => void} onRetry        the Reload button of the error state
 * @param {boolean|'menu'} filterRow  filter row below the header; 'menu' adds an operator menu button per cell
 * @param {(pageData) => ReactNode} title   content above the table
 * @param {(pageData) => ReactNode} footer  content below the table
 * @param {(record, index) => object} onRow props for each <tr>, e.g. { onClick, onDoubleClick, className, style }
 * @param {(columns, index) => object} onHeaderRow  props for a header <tr> (index 0 = titles, 1 = filter row)
 * @param {string|(record, index) => string} rowClassName  classes for a body row, e.g. 'bg-warning/15' to mark
 *                                    low stock. A background shows on fixed columns too and stays under the
 *                                    stripe / hover / selected tint
 * @param {(pagination, filters, sorter) => void} onChange
 * @param {object} locale             override built-in texts
 * @param {object} expandable         { expandedRowRender, rowExpandable?, expandedRowKeys?, defaultExpandedRowKeys?,
 *                                      defaultExpandAllRows?, onExpand?, onExpandedRowsChange?, expandRowByClick?,
 *                                      columnWidth?, columnTitle?, showExpandColumn? }
 * @param {(pageData) => ReactNode} summary  footer rows inside the table (Table.Summary.Row / Table.Summary.Cell)
 * @param {boolean} striped          every other row slightly shaded
 * @param {'filled'|'clean'} variant   header look; both use small uppercase muted titles with a firmer line
 *                                    under them. filled (default): a soft grey header band; clean: no fill
 * @param {boolean|{fit?: boolean}} resizable  drag a column's right edge to change its width (column.resizable
 *                                    overrides it). Other columns keep their width and the table may scroll
 *                                    sideways; { fit: true } keeps the table as wide as its container instead,
 *                                    so the other columns give or take the space
 * @param {(column, width) => void} onColumnResize  after a column was resized by the user
 * @param {string|string[]|(record) => any} groupBy   group rows under a header row (dataIndex or function);
 *                                    columns with `aggregate` get a subtotal row per group
 * @param {(key, rows) => ReactNode} groupRender   group header text, default the key
 * @param {boolean} columnChooser     toolbar button to show / hide columns (column.hidden starts one hidden)
 * @param {(hiddenKeys) => void} onHiddenColumnsChange
 * @param {boolean|{filename?, separator?, formats?}} exportable   toolbar button that downloads the filtered,
 *                                    sorted rows as CSV and / or Excel (formats: ['csv'] default, ['xlsx'],
 *                                    ['csv', 'xlsx'] shows a menu). column.exportValue gives the plain value of a
 *                                    rendered column, column.exportNumFmt a number format for Excel ('#,##0')
 * @param {boolean|{rowHeight?, overscan?}} virtual   render only the rows in view (plus overscan), for tens of
 *                                    thousands of rows; needs scroll.y (480 when missing). Rows may differ in
 *                                    height (expanded rows, groups): each is measured once it has been shown
 * @param {boolean|{title?}} printable   toolbar button that prints the filtered, sorted rows as a plain table
 * @param {object} classNames / styles   class / style per part: root, title, toolbar, container, scroll, table,
 *                                    thead, header-row, header-cell, filter-row, filter-cell, sorter, filter,
 *                                    tbody, row, cell, selection, expand, expanded-row, expanded-cell, group-row,
 *                                    subtotal-row, empty, skeleton, error, summary, footer, pagination, loading
 *                                    (parts carry data-slot="table-<part>")
 * Column extras: className (header and body cells), onCell(record, index) -> <td> props (className, style,
 * onClick, colSpan / rowSpan; 0 hides the cell), onHeaderCell(column) -> <th> props.
 * Defaults for every Table can come from <ConfigProvider components={{ Table: {...} }}>.
 */
export default function Table<T extends object = Record<string, unknown>>(props: TableProps<T>) {
  const {
  dataSource = [],
  columns = [],
  rowKey = 'key',
  pagination: paginationProp,
  rowSelection,
  scroll,
  size = 'large',
  bordered: borderedProp = false,
  loading = false,
  error = false,
  onRetry,
  filterRow = false,
  title,
  footer,
  onRow,
  rowClassName,
  onChange,
  locale: localeProp,
  expandable,
  summary,
  resizable = false,
  onColumnResize,
  striped = false,
  variant = 'filled',
  groupBy,
  groupRender,
  columnChooser = false,
  hiddenColumns,
  defaultHiddenColumns,
  onHiddenColumnsChange,
  columnWidths,
  onColumnWidthsChange,
  filterTags = true,
  exportable = false,
  printable = false,
  virtual = false,
  onHeaderRow,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  className,
  style,
  classNames,
  styles,
  ...rest // id, data-* reach the root element
  } = useComponentProps('Table', props);
  const slot = slots('table', { className, style, classNames, styles });
  // texts: defaults < ConfigProvider locale.Table < locale prop (filterOperators merge per operator)
  const { ChevronDown, ChevronUp, CircleAlert, Columns3, Download, FilterX, Printer, RotateCw, SearchX, X } = useIcons(ICONS);
  const locale = useComponentLocale('Table', DEFAULT_LOCALE, localeProp);
  const FilterCell = filterRow === 'menu' ? FilterMenuCell : FilterRowCell;
  const pagination = paginationProp === false ? null : { ...paginationProp };
  // Without a key field, fall back to the record's position in dataSource (not on the current page),
  // so a selected / expanded row stays the same row across pages, sorting and filtering.
  const dataIndex = useMemo(() => new Map(dataSource.map((r, i) => [r, i])), [dataSource]);
  const getKey = (record: T): Key =>
    typeof rowKey === 'function' ? rowKey(record) : (((record as Record<string, unknown>)[rowKey] ?? dataIndex.get(record)) as Key);

  const allCols: InnerColumn<T>[] = columns.map((c, i) => ({ ...c, _key: columnKey(c, i) }));
  // column chooser: hidden columns drop out of the header, body, filters, export and print
  const [innerHidden, setInnerHidden] = useState(() => defaultHiddenColumns ?? allCols.filter((c) => c.hidden).map((c) => c._key));
  const hiddenKeys = hiddenColumns ?? innerHidden;
  const dataCols = allCols.filter((c) => !hiddenKeys.includes(c._key));
  // column.responsive: on narrow screens a column only leaves the drawn table (it still filters, sorts and exports)
  const watchScreens = allCols.some((c) => c.responsive?.length);
  const screens = useSyncExternalStore(watchScreens ? subscribeScreens : noSubscribe, watchScreens ? getScreens : noScreens, noScreens);
  const onScreen = dataCols.filter((c) => shownOnScreens(c.responsive, screens));
  // at least one column stays drawn
  const cols = onScreen.length || !dataCols.length ? onScreen : dataCols.slice(0, 1);
  // Resizable columns always get the bordered look: the column lines show where to drag.
  const bordered = borderedProp || cols.some((c) => c.resizable ?? !!resizable);

  // --- state (uncontrolled, "default*" props seed it) ---
  const [sorter, setSorter] = useState<SortState | null>(() => {
    const c = dataCols.find((col) => col.defaultSortOrder);
    return c?.defaultSortOrder ? { columnKey: c._key, order: c.defaultSortOrder } : null;
  });
  const [filters, setFilters] = useState<Record<string, TableFilterValue[]>>(() =>
    Object.fromEntries(dataCols.filter((c) => c.defaultFilteredValue).map((c) => [c._key, c.defaultFilteredValue ?? []]))
  );
  const [rowFilters, setRowFilters] = useState<Record<string, CellFilter | undefined>>({});
  const [innerPage, setInnerPage] = useState(pagination?.defaultCurrent ?? 1);
  const [innerPageSize, setInnerPageSize] = useState(pagination?.pageSize ?? pagination?.defaultPageSize ?? 10);
  const [innerSelected, setInnerSelected] = useState<Key[]>(rowSelection?.defaultSelectedRowKeys ?? []);
  const [innerExpanded, setInnerExpanded] = useState<Key[]>(() =>
    expandable?.defaultExpandAllRows
      ? dataSource.map((r) => [r, getKey(r)] as const).filter(([r]) => expandable.rowExpandable?.(r) ?? true).map(([, k]) => k)
      : (expandable?.defaultExpandedRowKeys ?? [])
  );

  // pagination.pageSize seeds the size and follows prop changes; the size changer can still change it.
  useEffect(() => {
    if (pagination?.pageSize) setInnerPageSize(pagination.pageSize);
  }, [pagination?.pageSize]);
  const pageSize = innerPageSize;
  const selectedKeys = rowSelection?.selectedRowKeys ?? innerSelected;
  // Set lookups keep selection fast with tens of thousands of rows
  const selectedSet = useMemo(() => new Set(selectedKeys), [selectedKeys]);

  // --- data pipeline: filter -> sort -> page ---
  const hiddenSig = hiddenKeys.join('\u0000');
  const processed = useMemo(() => {
    let rows = dataSource.filter((record) =>
      dataCols.every((c) => {
        const chosen = filters[c._key];
        if (chosen?.length && c.filters) {
          const test = c.onFilter ?? ((v: TableFilterValue, r: T) => getValue(r, c.dataIndex) === v);
          if (!chosen.some((v) => test(v, record))) return false;
        }
        if (filterRow && c.filterType !== false && c.dataIndex !== undefined) {
          return matchesRowFilter(getValue(record, c.dataIndex), rowFilters[c._key], c.filterType ?? 'text');
        }
        return true;
      })
    );
    const sortCol = sorter && dataCols.find((c) => c._key === sorter.columnKey);
    if (sortCol) {
      const cmp =
        typeof sortCol.sorter === 'function'
          ? sortCol.sorter
          : (a: T, b: T) => defaultCompare(getValue(a, sortCol.dataIndex), getValue(b, sortCol.dataIndex));
      const dir = sorter.order === 'descend' ? -1 : 1;
      // with the built-in compare, empty values stay last in both directions
      // (blank = what defaultCompare ranks equal to null)
      const isBlank = (r: T) => defaultCompare(getValue(r, sortCol.dataIndex), null) === 0;
      const blankLast =
        typeof sortCol.sorter === 'function'
          ? null
          : (a: T, b: T) => {
              const blankA = isBlank(a);
              const blankB = isBlank(b);
              return blankA || blankB ? Number(blankA) - Number(blankB) : null;
            };
      rows = [...rows].sort((a, b) => blankLast?.(a, b) ?? dir * cmp(a, b));
    }
    // grouped: rows of one group sit together (groups in order of first appearance, sort kept inside)
    if (groupBy) rows = groupRows(rows, groupBy).flatMap((g) => g.rows);
    return rows;
    // dataCols is rebuilt every render; columns identity and the hidden keys are what matter
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataSource, columns, hiddenSig, filters, rowFilters, filterRow, sorter, groupBy]);

  const total = processed.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(pagination?.current ?? innerPage, pageCount);
  const paged = !!pagination;
  const pageData = useMemo(() => (paged ? processed.slice((current - 1) * pageSize, current * pageSize) : processed), [processed, paged, current, pageSize]);
  // what the body shows: rows, placeholders (first load), the error, "nothing matches the filters" or "no data"
  const filtered = hasActiveFilters(filters, filterRow ? rowFilters : {});
  const bodyState = tableBodyState({ loading, error, dataCount: dataSource.length, shownCount: total, filtered });
  // the active filters as removable tags (columns hidden by the chooser no longer filter)
  const activeFilters = filterTags ? activeFilterList(dataCols, filters, rowFilters, locale, !!filterRow) : [];

  // the result count after a filter change, for screen readers (the focus stays where it is)
  const [announce, setAnnounce] = useState('');
  const lastFilters = useRef({ filters, rowFilters });
  useEffect(() => {
    const prev = lastFilters.current;
    if (prev.filters === filters && prev.rowFilters === rowFilters) return;
    lastFilters.current = { filters, rowFilters };
    setAnnounce(tableText(locale.resultCount, total));
    // announced when the filters change, with the count of that render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, rowFilters]);

  // --- groups: header row per group on the page, subtotal row when a column has `aggregate` ---
  const [collapsedGroups, setCollapsedGroups] = useState<unknown[]>([]);
  const groupMap = useMemo(() => (groupBy ? new Map(groupRows(processed, groupBy).map((g) => [g.key, g.rows])) : null), [processed, groupBy]);
  // memoized: with tens of thousands of rows these lists must not be rebuilt on every scroll frame
  const aggCount = dataCols.filter((c) => c.aggregate && shownOnScreens(c.responsive, screens)).length;
  const displayRows = useMemo(() => {
    const displayRows: DisplayRow<T>[] = [];
    if (groupBy) {
      let prev: unknown;
      let started = false;
      pageData.forEach((record, index) => {
        const k = groupKeyOf(record, groupBy);
        if (!started || k !== prev) {
          if (started && aggCount) displayRows.push({ group: 'total', key: prev });
          displayRows.push({ group: 'head', key: k });
          prev = k;
          started = true;
        }
        if (!collapsedGroups.includes(k)) displayRows.push({ record, index });
      });
      if (started && aggCount) displayRows.push({ group: 'total', key: prev });
    } else {
      pageData.forEach((record, index) => displayRows.push({ record, index }));
    }
    return displayRows;
  }, [pageData, groupBy, collapsedGroups, aggCount]);
  const toggleGroup = (k: unknown) => setCollapsedGroups((list) => (list.includes(k) ? list.filter((x) => x !== k) : [...list, k]));
  const formatAggregate = (c: InnerColumn<T>, v: unknown, rows: T[]): ReactNode =>
    c.aggregateRender ? c.aggregateRender(v, rows) : typeof v === 'number' ? (Number.isInteger(v) ? v : Math.round(v * 100) / 100).toLocaleString() : (v as ReactNode);

  // --- toolbar: column chooser, CSV export, print ---
  const hasToolbar = columnChooser || exportable || printable;
  const toggleColumn = (k: string) => {
    const next = hiddenKeys.includes(k) ? hiddenKeys.filter((x) => x !== k) : [...hiddenKeys, k];
    if (hiddenColumns === undefined) setInnerHidden(next);
    onHiddenColumnsChange?.(next);
  };
  const exportOpt: TableExportOptions = typeof exportable === 'object' ? exportable : {};
  const formats: ('csv' | 'xlsx')[] = exportOpt.formats?.length ? exportOpt.formats : ['csv'];
  const downloadXlsx = async () => {
    const bytes = await writeXlsx([toXlsxSheet(dataCols, processed, exportOpt.sheetName ?? 'Sheet1')]);
    downloadBytes(bytes, `${exportOpt.filename ?? 'table'}.xlsx`);
  };
  const [exportOpen, setExportOpen] = useState(false);
  const download = (format: 'csv' | 'xlsx') => {
    setExportOpen(false);
    return format === 'xlsx' ? downloadXlsx() : downloadCsv();
  };
  const downloadCsv = () => {
    const opt = exportOpt;
    // the byte order mark makes Excel read the file as UTF-8 (accents, "Rp", ...)
    const blob = new Blob(['\ufeff' + toCsv(dataCols, processed, opt.separator)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${opt.filename ?? 'table'}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const printRows = () => {
    const opt: { title?: string } = typeof printable === 'object' ? printable : {};
    const ec = exportColumns(dataCols);
    const esc = (v: unknown) => String(v).replace(/[&<>"]/g, (ch) => (({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }) as Record<string, string>)[ch]);
    const head = ec.map((c) => `<th${c.align === 'right' ? ' class="r"' : ''}>${esc(titleText(c))}</th>`).join('');
    const body = processed
      .map((r, i) => `<tr>${ec.map((c) => `<td${c.align === 'right' ? ' class="r"' : ''}>${esc(exportCell(r, c, i))}</td>`).join('')}</tr>`)
      .join('');
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(opt.title ?? '')}</title><style>
      body{font:12px system-ui,sans-serif;margin:24px;color:#111}h1{font-size:16px;margin:0 0 12px}
      table{border-collapse:collapse;width:100%}th,td{border:1px solid #d1d5db;padding:4px 8px;text-align:left}
      th{background:#f3f4f6}.r{text-align:right}</style></head><body>${opt.title ? `<h1>${esc(opt.title)}</h1>` : ''}
      <table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></body></html>`;
    // print from a hidden frame so the page itself stays as it is
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(frame);
    // a frame just added to the page always has its document and window
    const doc = frame.contentDocument!;
    const win = frame.contentWindow!;
    doc.open();
    doc.write(html);
    doc.close();
    const remove = () => frame.remove();
    win.addEventListener('afterprint', remove);
    setTimeout(remove, 60000);
    win.focus();
    win.print();
  };
  const visibleCount = dataCols.length;
  const toolbar = hasToolbar && (
    <div {...slot('toolbar', TABLE_PARTS.toolbar)}>
      {columnChooser && (
        <Popover
          trigger="click"
          placement="bottomRight"
          arrow={false}
          content={
            <div className="-mx-2 flex flex-col">
              {allCols.map((c) => {
                const shown = !hiddenKeys.includes(c._key);
                return (
                  // whole row is the click / hover area, not just the label text
                  <CheckboxField
                    key={c._key}
                    checked={shown}
                    disabled={shown && visibleCount === 1}
                    onChange={() => toggleColumn(c._key)}
                    className="w-full rounded-md px-2 py-1.5 hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    {titleText(c) || c._key}
                  </CheckboxField>
                );
              })}
            </div>
          }
        >
          <Button size="small" icon={<Columns3 />}>
            {locale.columns}
          </Button>
        </Popover>
      )}
      {exportable &&
        (formats.length > 1 ? (
          <Popover
            trigger="click"
            placement="bottomRight"
            arrow={false}
            open={exportOpen}
            onOpenChange={setExportOpen}
            content={
              <div className="-mx-2 flex flex-col" role="menu">
                {formats.map((f) => (
                  // the whole row is the click / hover area
                  <button
                    key={f}
                    type="button"
                    role="menuitem"
                    onClick={() => download(f)}
                    className="w-full cursor-pointer rounded-md px-3 py-1.5 text-left text-sm whitespace-nowrap hover:bg-black/5 focus-visible:bg-black/5 focus-visible:outline-none dark:hover:bg-white/10 dark:focus-visible:bg-white/10"
                  >
                    {f === 'xlsx' ? locale.exportFormatXlsx : locale.exportFormatCsv}
                  </button>
                ))}
              </div>
            }
          >
            <Button size="small" icon={<Download />}>
              {locale.exportCsv}
            </Button>
          </Popover>
        ) : (
          <Button size="small" icon={<Download />} onClick={() => download(formats[0])}>
            {locale.exportCsv}
          </Button>
        ))}
      {printable && (
        <Button size="small" icon={<Printer />} onClick={printRows}>
          {locale.print}
        </Button>
      )}
    </div>
  );

  // --- change handlers (onChange signature: pagination, filters, sorter, extra) ---
  const emit = (next: { current?: number; pageSize?: number; sorter?: SortState | null; filters?: Record<string, TableFilterValue[]> }) => {
    const p = { current: next.current ?? current, pageSize: next.pageSize ?? pageSize };
    const s = next.sorter !== undefined ? next.sorter : sorter;
    const col = s ? allCols.find((c) => c._key === s.columnKey) : undefined;
    onChange?.(p, next.filters ?? filters, s ? { column: col, columnKey: s.columnKey, field: col?.dataIndex, order: s.order } : {});
  };

  const changePage = (page: number, size: number) => {
    setInnerPage(page);
    setInnerPageSize(size);
    pagination?.onChange?.(page, size);
    emit({ current: page, pageSize: size });
  };

  const toggleSort = (col: InnerColumn<T>) => {
    const order: SortOrder | null = sorter?.columnKey !== col._key ? 'ascend' : sorter.order === 'ascend' ? 'descend' : null;
    const next = order ? { columnKey: col._key, order } : null;
    setSorter(next);
    emit({ sorter: next });
  };

  // Filtering goes back to page 1; a controlled pagination is told so through its onChange.
  const firstPage = () => {
    setInnerPage(1);
    if (current !== 1) pagination?.onChange?.(1, pageSize);
  };

  const confirmFilter = (col: InnerColumn<T>, values: TableFilterValue[]) => {
    const next = { ...filters, [col._key]: values };
    setFilters(next);
    firstPage();
    emit({ filters: next, current: 1 });
  };

  const changeRowFilter = (col: InnerColumn<T>, value: CellFilter | undefined) => {
    setRowFilters((f) => ({ ...f, [col._key]: value }));
    firstPage();
  };

  // "Clear filters" of the no-results state and "Clear all filters": every column filter menu and filter-row cell
  const clearFilters = () => {
    setFilters({});
    setRowFilters({});
    firstPage();
    emit({ filters: {}, current: 1 });
  };

  // --- filter tags: removing one (or all) keeps the focus nearby: the next tag, else the column's filter button ---
  const rootRef = useRef<HTMLDivElement>(null);
  const tagsRef = useRef<HTMLDivElement>(null);
  const refocus = useRef<{ index: number; columnKey: string | null } | null>(null);
  useEffect(() => {
    const want = refocus.current;
    if (!want) return;
    refocus.current = null;
    const buttons = [...(tagsRef.current?.querySelectorAll<HTMLElement>('button') ?? [])];
    const filterButtons = [...(rootRef.current?.querySelectorAll<HTMLElement>('[data-filter-for]') ?? [])];
    const target = buttons[Math.min(want.index, buttons.length - 1)] ?? filterButtons.find((b) => b.dataset.filterFor === want.columnKey) ?? filterButtons[0];
    target?.focus();
  });
  const removeFilter = (index: number, kind: 'menu' | 'row', k: string) => {
    const col = allCols.find((c) => c._key === k);
    if (!col) return;
    refocus.current = { index, columnKey: k };
    if (kind === 'menu') confirmFilter(col, []);
    else changeRowFilter(col, undefined);
  };
  const clearAllFilters = () => {
    refocus.current = { index: Infinity, columnKey: null };
    clearFilters();
  };

  // --- selection ---
  const isRadio = rowSelection?.type === 'radio';
  const setSelection = (keys: Key[]) => {
    if (rowSelection?.selectedRowKeys === undefined) setInnerSelected(keys);
    const wanted = new Set(keys);
    const rows = dataSource.filter((r) => wanted.has(getKey(r)));
    rowSelection?.onChange?.(keys, rows);
  };
  const getCheckboxProps = rowSelection?.getCheckboxProps;
  const hasSelection = !!rowSelection;
  const selectableOnPage = useMemo(
    () =>
      hasSelection
        ? pageData
            .map((r) => ({ key: getKey(r), disabled: getCheckboxProps?.(r)?.disabled }))
            .filter((r) => !r.disabled)
            .map((r) => r.key)
        : [],
    // getKey follows rowKey and dataIndex
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pageData, hasSelection, getCheckboxProps, rowKey, dataIndex]
  );
  const selectedOnPage = selectableOnPage.filter((k) => selectedSet.has(k)).length;
  const pageKeySet = useMemo(() => new Set(selectableOnPage), [selectableOnPage]);
  const toggleAll = () =>
    setSelection(
      selectedOnPage === selectableOnPage.length
        ? selectedKeys.filter((k) => !pageKeySet.has(k))
        : [...new Set([...selectedKeys, ...selectableOnPage])]
    );
  const toggleRow = (key: Key) =>
    setSelection(isRadio ? [key] : selectedSet.has(key) ? selectedKeys.filter((k) => k !== key) : [...selectedKeys, key]);

  // --- expandable rows ---
  const canExpand = !!expandable?.expandedRowRender;
  const showExpandColumn = canExpand && expandable?.showExpandColumn !== false;
  const expandedKeys = expandable?.expandedRowKeys ?? innerExpanded;
  const toggleExpand = (record: T, key: Key) => {
    const expanded = !expandedKeys.includes(key);
    const next = expanded ? [...expandedKeys, key] : expandedKeys.filter((k) => k !== key);
    if (expandable?.expandedRowKeys === undefined) setInnerExpanded(next);
    expandable?.onExpand?.(expanded, record);
    expandable?.onExpandedRowsChange?.(next);
  };

  // --- fixed columns ---
  // One entry per header cell: selection, expand, then the columns. The selection and
  // expand columns stick to the left as soon as any column is fixed left.
  const lead = (rowSelection ? 1 : 0) + (showExpandColumn ? 1 : 0);
  const colFixed = cols.map((c): FixedSide => (c.fixed === true || c.fixed === 'left' ? 'left' : c.fixed === 'right' ? 'right' : null));
  const leafFixed: FixedSide[] = [...new Array<FixedSide>(lead).fill(colFixed.includes('left') ? 'left' : null), ...colFixed];
  const hasFixed = leafFixed.some(Boolean);
  const headRowRef = useRef<HTMLTableRowElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [widths, setWidths] = useState<number[]>([]);
  const [ping, setPing] = useState({ left: false, right: false });

  const updatePing = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const left = el.scrollLeft > 0;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setPing((p) => (p.left === left && p.right === right ? p : { left, right }));
  }, []);

  useLayoutEffect(() => {
    if (!hasFixed) return undefined;
    const measure = () => {
      const next = [...(headRowRef.current?.children ?? [])].map((th) => th.getBoundingClientRect().width);
      setWidths((w) => (w.length === next.length && w.every((v, i) => v === next[i]) ? w : next));
      updatePing();
    };
    measure();
    const ro = new ResizeObserver(measure);
    const table = headRowRef.current?.closest('table');
    if (table) ro.observe(table);
    if (scrollRef.current) ro.observe(scrollRef.current);
    return () => ro.disconnect();
  }, [hasFixed, leafFixed.length, updatePing]);

  const lastLeft = leafFixed.lastIndexOf('left');
  const firstRight = leafFixed.indexOf('right');
  const { pad, cellBorder, cellBase, headBg } = tableLook({ size, bordered, variant });
  /** Sticky class + offset for header cell / body cell number i ('head' | 'body'); a body cell that is not sticky gets the row tint. */
  const fixedCell = (i: number, part: 'head' | 'body') => {
    const side = leafFixed[i];
    if (!side) return tableFixedCellLook({ side, part, headBg });
    let offset = 0;
    if (side === 'left') {
      for (let j = 0; j < i; j++) if (leafFixed[j] === 'left') offset += widths[j] ?? 0;
    } else {
      for (let j = i + 1; j < leafFixed.length; j++) if (leafFixed[j] === 'right') offset += widths[j] ?? 0;
    }
    const shadow = side === 'left' ? i === lastLeft && ping.left : i === firstRight && ping.right;
    return tableFixedCellLook({ side, part, headBg, offset, shadow });
  };
  const selIndex = 0;
  const expIndex = rowSelection ? 1 : 0;

  // --- resizable columns ---
  // The first resize "detaches" the table from its container: every column's current width is locked
  // (`frozen`) and the table becomes exactly as wide as its columns, so changing one column never
  // stretches or squeezes the others. A wider table scrolls sideways. Widths last until a remount.
  // columnWidths (controlled) wins; the column being dragged follows the pointer until the drag ends
  const [innerResized, setResized] = useState<Record<string, number>>({});
  const [dragKey, setDragKey] = useState<string | null>(null);
  const resized =
    columnWidths === undefined
      ? innerResized
      : dragKey !== null && innerResized[dragKey] !== undefined
        ? { ...columnWidths, [dragKey]: innerResized[dragKey] }
        : columnWidths;
  // the drag's pointer-up handler reads the latest widths and callbacks
  const latest = useRef({ resized, onColumnWidthsChange, onColumnResize });
  useLayoutEffect(() => {
    latest.current = { resized, onColumnWidthsChange, onColumnResize };
  });
  /** Tells the app every width after a resize by the user (onColumnWidthsChange) and the one column (onColumnResize). */
  const commitWidth = (c: InnerColumn<T>, width: number) => {
    const { resized: now, onColumnWidthsChange: onWidths, onColumnResize: onResize } = latest.current;
    onWidths?.({ ...now, [c._key]: width });
    onResize?.(c, width);
  };
  const endResize = useRef<(() => void) | null>(null); // ends a drag in progress
  useEffect(() => () => endResize.current?.(), []);
  const [frozen, setFrozen] = useState<Record<string, number> | null>(null); // { [column key]: width when the table was detached }
  const fit = typeof resizable === 'object' && !!resizable?.fit;
  const canResize = (c: InnerColumn<T>) => c.resizable ?? !!resizable;
  const widthOf = (c: InnerColumn<T>) => resized[c._key] ?? (fit ? undefined : frozen?.[c._key]) ?? c.width;
  const freeze = () => {
    if (frozen || fit) return;
    const cells = [...(headRowRef.current?.children ?? [])].slice(lead);
    setFrozen(Object.fromEntries(cols.map((c, i) => [c._key, Math.round(cells[i]?.getBoundingClientRect().width ?? 0)])));
  };
  const leadWidth = (rowSelection ? 48 : 0) + (showExpandColumn ? (expandable?.columnWidth ?? 48) : 0);
  const detachedWidth = frozen && !fit ? leadWidth + cols.reduce((sum, c) => sum + Number(widthOf(c) || 0), 0) : null;
  const setColumnWidth = (c: InnerColumn<T>, w: number, done?: boolean) => {
    const width = Math.max(c.minWidth ?? MIN_COLUMN_WIDTH, Math.round(w));
    setResized((r) => (r[c._key] === width ? r : { ...r, [c._key]: width }));
    if (done) commitWidth(c, width);
    return width;
  };
  const startResize = (e: ReactPointerEvent<HTMLSpanElement>, c: InnerColumn<T>) => {
    if (e.button !== 0) return;
    e.preventDefault(); // no text selection while dragging
    freeze();
    const handle = e.currentTarget;
    const startX = e.clientX;
    const startW = handle.parentElement!.getBoundingClientRect().width;
    let last = startW;
    handle.setPointerCapture?.(e.pointerId);
    const root = document.documentElement;
    const prevCursor = root.style.cursor;
    root.style.cursor = 'col-resize';
    setDragKey(c._key);
    const move = (ev: PointerEvent) => (last = setColumnWidth(c, startW + ev.clientX - startX));
    // also ends when the capture is lost or the table unmounts mid-drag
    const up = () => {
      endResize.current = null;
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', up);
      handle.removeEventListener('lostpointercapture', up);
      root.style.cursor = prevCursor;
      setDragKey(null);
      if (last !== startW) commitWidth(c, last);
    };
    endResize.current?.();
    endResize.current = up;
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
    handle.addEventListener('lostpointercapture', up);
  };
  const resizeKeys = (e: ReactKeyboardEvent<HTMLSpanElement>, c: InnerColumn<T>) => {
    const step = ({ ArrowLeft: -16, ArrowRight: 16 } as Partial<Record<string, number>>)[e.key];
    if (!step) return;
    e.preventDefault();
    freeze();
    setColumnWidth(c, e.currentTarget.parentElement!.getBoundingClientRect().width + step, true);
  };
  /** Back to the width the column had before any resizing (the other columns stay as they are). */
  const resetWidth = (c: InnerColumn<T>) => {
    const drop = (r: Record<string, number>) => {
      const { [c._key]: _drop, ...rest } = r;
      return rest;
    };
    setResized(drop);
    if (resized[c._key] !== undefined) onColumnWidthsChange?.(drop(resized));
  };

  // --- rendering ---
  const alignClass = TABLE_ALIGN;
  const colCount = cols.length + (rowSelection ? 1 : 0) + (showExpandColumn ? 1 : 0);
  const tableMinWidth = scroll?.x === true ? 'max-content' : scroll?.x;

  // --- body items: one per <tr> (group header, row, expanded content, group subtotal) ---
  const rowExpandable = expandable?.rowExpandable;
  const items = useMemo(() => {
    const items: BodyItem<T>[] = [];
    for (const entry of displayRows) {
      if (entry.group) {
        items.push({ type: entry.group, key: entry.key, vkey: `${entry.group}:${String(entry.key)}` });
        continue;
      }
      const key = getKey(entry.record);
      items.push({ type: 'row', record: entry.record, index: entry.index, key, vkey: `row:${String(key)}` });
      if (canExpand && (rowExpandable?.(entry.record) ?? true) && expandedKeys.includes(key)) {
        items.push({ type: 'expanded', record: entry.record, index: entry.index, key, vkey: `exp:${String(key)}` });
      }
    }
    return items;
    // getKey follows rowKey and dataIndex
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayRows, canExpand, expandedKeys, rowExpandable, rowKey, dataIndex]);

  // --- clickable rows (onRow onClick, expandRowByClick): one of them is in the Tab order (the last one
  // focused, else the first); arrows / Home / End move between them, Enter / Space click ---
  const [focusRow, setFocusRow] = useState<Key | null>(null);
  const isClickable = (record: T, index: number) =>
    !!onRow?.(record, index)?.onClick || (canExpand && !!expandable?.expandRowByClick && (rowExpandable?.(record) ?? true));
  let tabRowKey: Key | null = null;
  if (onRow || expandable?.expandRowByClick) {
    let first: Key | null = null;
    for (const it of items) {
      if (it.type !== 'row') continue;
      if (it.key === focusRow) {
        tabRowKey = focusRow;
        break;
      }
      if (first === null && isClickable(it.record, it.index)) {
        first = it.key;
        if (focusRow === null) break;
      }
    }
    tabRowKey ??= first;
  }
  const rowKeys = (e: ReactKeyboardEvent<HTMLTableRowElement>) => {
    if (e.defaultPrevented || e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.currentTarget.click();
      return;
    }
    if (isVirtual) {
      moveRow(e);
      return;
    }
    const rows = [...e.currentTarget.parentElement!.querySelectorAll<HTMLElement>(':scope > [data-row-nav]')];
    const at = rows.indexOf(e.currentTarget);
    const to = rows[e.key === 'ArrowDown' ? at + 1 : e.key === 'ArrowUp' ? at - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? rows.length - 1 : -1];
    if (!to || to === e.currentTarget) return;
    e.preventDefault();
    to.focus();
  };

  // --- virtual scrolling: render the rows in view; each row's height is measured once shown ---
  const virtualOpt = virtual ? (typeof virtual === 'object' ? virtual : {}) : null;
  const isVirtual = !!virtualOpt;
  const scrollY = scroll?.y ?? (virtualOpt ? 480 : undefined);
  const theadRef = useRef<HTMLTableSectionElement>(null);
  const heights = useRef(new Map<string, number>()); // vkey -> measured px
  const guessRef = useRef(0); // height assumed for rows not measured yet
  const [measured, setMeasured] = useState(0); // bumps when a measurement changes
  const [view, setView] = useState({ top: 0, height: typeof scrollY === 'number' ? scrollY : 480, head: 0 });
  const headerRows = filterRow ? 2 : 1;
  const fallback = virtualOpt?.rowHeight ?? ROW_ESTIMATE[size] ?? 47;
  const offsets = useMemo(() => {
    if (!virtualOpt) return null;
    const guess = virtualOpt.rowHeight ?? averageHeight(heights.current, fallback);
    guessRef.current = guess;
    return buildOffsets(items.map((it) => heights.current.get(it.vkey) ?? guess));
    // items is rebuilt every render; its contents follow these inputs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVirtual, items, measured, fallback]);
  const range = virtualOpt && offsets
    ? visibleRange(offsets, view.top - view.head, view.height - view.head, virtualOpt.overscan ?? 8)
    : { start: 0, end: items.length, top: 0, bottom: 0 };

  // the row holding the focus stays drawn when it scrolls out of the window (else the focus is lost)
  const [focusItem, setFocusItem] = useState<string | null>(null);
  const kept = isVirtual && focusItem !== null ? items.findIndex((it) => it.vkey === focusItem) : -1;
  // a removed row fires no blur: forget it
  if (focusItem !== null && kept < 0) setFocusItem(null);
  const lastFocusItem = useRef<string | null>(null);
  const tabInView = useRef<Key | null>(null);
  // nothing focused and the row in the Tab order is scrolled out: Tab goes to the first clickable row in view
  if (isVirtual && offsets && tabRowKey !== null && kept < 0) {
    const drawn = items.slice(range.start, range.end);
    const isDrawn = (key: Key | null) => drawn.some((it) => it.type === 'row' && it.key === key);
    if (!isDrawn(tabRowKey)) {
      // (the same one for as long as it is drawn: another key renders every row again)
      if (!isDrawn(tabInView.current)) {
        const from = indexAt(offsets, view.top) - range.start;
        const next = drawn.find((it, k) => k >= from && it.type === 'row' && isClickable(it.record, it.index));
        tabInView.current = (next?.key as Key | undefined) ?? null;
      }
      tabRowKey = tabInView.current ?? tabRowKey;
    }
  }

  const frame = useRef(0);
  const readView = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const next = { top: el.scrollTop, height: el.clientHeight, head: theadRef.current?.offsetHeight ?? 0 };
    setView((v) => (v.top === next.top && v.height === next.height && v.head === next.head ? v : next));
  }, [setView]);
  // virtual: arrows / Home / End on a clickable row look through every row, also the ones not drawn; the
  // target is scrolled into view first and takes the focus once it is drawn
  const [pendingRow, setPendingRow] = useState<string | null>(null);
  // (drawn rows keep their handlers while the table scrolls: the current layout is read from here)
  const layoutRef = useRef({ items, offsets, isClickable });
  layoutRef.current = { items, offsets, isClickable };
  const moveRow = (e: ReactKeyboardEvent<HTMLTableRowElement>) => {
    const { items, offsets, isClickable } = layoutRef.current;
    const el = scrollRef.current;
    const at = items.findIndex((it) => it.vkey === e.currentTarget.dataset.vkey);
    // where the search starts, and its direction
    const [from, step] = { ArrowDown: [at + 1, 1], ArrowUp: [at - 1, -1], Home: [0, 1], End: [items.length - 1, -1] }[e.key] ?? [];
    if (!el || !offsets || at < 0 || from === undefined || !step) return;
    let to = from;
    for (let it = items[to]; it && !(it.type === 'row' && isClickable(it.record, it.index)); it = items[to]) to += step;
    if (!items[to] || to === at) return;
    e.preventDefault();
    // under the header, which stays in place over the rows
    const top = offsets[to];
    const bottom = offsets[to + 1] + (theadRef.current?.offsetHeight ?? 0) - el.clientHeight;
    if (el.scrollTop > top) el.scrollTop = top;
    else if (el.scrollTop < bottom) el.scrollTop = bottom;
    setPendingRow(items[to].vkey);
    readView();
  };
  const onScroll = () => {
    if (hasFixed) updatePing();
    if (!virtualOpt) return;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(readView);
  };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  // scroll anchoring: rows measured taller / shorter than assumed (or a new guess) above the first row
  // in view would move it; the scroll position moves with them instead. Only when the same rows are
  // laid out again (a new data source, sort, filter or expand gives new items and is left alone).
  const lastLayout = useRef<{ items: BodyItem<T>[]; offsets: Float64Array } | null>(null);
  useLayoutEffect(() => {
    const prev = lastLayout.current;
    lastLayout.current = offsets ? { items, offsets } : null;
    const el = scrollRef.current;
    if (!offsets || !prev || !el || prev.items !== items || prev.offsets === offsets) return;
    if (prev.offsets.length !== offsets.length || view.top <= 0) return;
    const y = view.top - view.head;
    if (y <= 0) return;
    const first = indexAt(prev.offsets, y);
    const delta = offsets[first] - prev.offsets[first];
    if (Math.abs(delta) < 1) return;
    el.scrollTop += delta;
    const top = view.top + delta;
    setView((v) => (v.top === top ? v : { ...v, top }));
    // runs when the layout (offsets) changes; view is read as of that layout
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offsets, items]);
  useLayoutEffect(() => {
    if (!isVirtual) return undefined;
    readView();
    const ro = new ResizeObserver(readView);
    if (scrollRef.current) ro.observe(scrollRef.current);
    return () => ro.disconnect();
  }, [isVirtual, readView]);
  // measure the rows just rendered; a changed height re-lays out the window
  useLayoutEffect(() => {
    if (!isVirtual) return;
    const body = theadRef.current?.parentElement?.querySelector('tbody');
    if (!body) return;
    let changed = false;
    for (const tr of body.children as HTMLCollectionOf<HTMLElement>) {
      const k = tr.dataset.vkey;
      if (!k) continue;
      const h = tr.offsetHeight;
      if (!h) continue;
      // re-lay out only when a row is not as tall as the window assumed (same-height rows never do)
      // (1px either way is rounding / late font metrics, not worth a new layout)
      if (Math.abs(h - (heights.current.get(k) ?? guessRef.current)) > 1) changed = true;
      heights.current.set(k, h);
    }
    if (changed) setMeasured((m) => m + 1);
  }, [isVirtual, range.start, range.end, items.length, measured, size, cols.length]);
  useLayoutEffect(() => {
    if (pendingRow === null) return;
    setPendingRow(null);
    const body = theadRef.current?.parentElement?.querySelector('tbody');
    body?.querySelector<HTMLElement>(`:scope > [data-vkey="${CSS.escape(pendingRow)}"]`)?.focus({ preventScroll: true });
  }, [pendingRow]);
  // a new data source starts the cache over (keys may point at other rows now)
  useEffect(() => {
    heights.current.clear();
  }, [dataSource]);

  // Part classes / styles may arrive as new objects on every render (inline literals, a ConfigProvider
  // preset merged under the props): their content, not their identity, decides when rows re-render.
  const partsKey = classNames || styles ? JSON.stringify([classNames, styles]) : '';

  // Rows already on screen skip re-rendering while only the scroll position changes: this object
  // changes whenever anything a row shows could have changed (props from the parent, table state).
  const rowVersion = useMemo(
    () => ({}),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dataSource, columns, rowSelection, onRow, rowClassName, expandable, size, bordered, striped, variant, locale, widths, ping, resized, frozen, hiddenKeys, cols.length, selectedKeys, expandedKeys, collapsedGroups, groupBy, groupRender, rowKey, current, pageSize, items, partsKey, tabRowKey]
  );

  // --- per-part classes, worked out once per render (not per row / cell) ---
  /** Body cell class + style of every column: the column's place (align, fixed side) never changes per row. */
  const bodyCells = cols.map((c, ci) => {
    const fx = fixedCell(lead + ci, 'body');
    const base = tableBodyCellClass({ cellBase, align: c.align, ellipsis: c.ellipsis, detached: !!detachedWidth, fixedClass: fx.className });
    const cls = slot.cls('cell', base);
    return { className: c.className ? tw(cls, c.className) : cls, style: slot.sty('cell', fx.style) };
  });
  /** Selection / expand cell (header or body): the cell part, then its own part on top. */
  const leadCell = (part: 'selection' | 'expand', index: number, where: 'head' | 'body', base: string): SlotProps => {
    const fx = fixedCell(index, where);
    const cellPart = where === 'head' ? 'header-cell' : 'cell';
    return {
      'data-slot': `table-${part}`,
      className: tw(cx(base, fx.className), classNames?.[cellPart], classNames?.[part]) || undefined,
      style: styles?.[cellPart] || styles?.[part] ? { ...fx.style, ...styles?.[cellPart], ...styles?.[part] } : fx.style,
    };
  };
  const selBody = rowSelection ? leadCell('selection', selIndex, 'body', tableLeadCellClass(cellBase)) : null;
  const expBody = showExpandColumn ? leadCell('expand', expIndex, 'body', tableLeadCellClass(cellBase)) : null;
  const rowStyle = styles?.row;
  const rowCls: Record<string, string> = {}; // state classes (selected / stripe / clickable) -> merged with classNames.row
  const rowClassOf = (selected: boolean, stripe: boolean, clickable: boolean) => {
    const k = `${+selected}${+stripe}${+clickable}`;
    return (rowCls[k] ??= slot.cls('row', tableRowClass({ selected, stripe, clickable })));
  };

  /**
   * virtual: the rows in view, spacers for the others, and the focused row at its own place. One flat keyed
   * list, so React never moves or remounts the focused row (that would drop the focus).
   */
  const windowRows = (): ReactNode[] => {
    const out: ReactNode[] = [];
    if (!offsets) return out;
    const show: number[] = [];
    for (let n = range.start; n < range.end; n++) show.push(n);
    // the focused row, and the one about to take the focus
    for (const n of [kept, items.findIndex((it) => it.vkey === pendingRow)]) if (n >= 0 && !show.includes(n)) show.push(n);
    show.sort((x, y) => x - y);
    let at = 0;
    const gap = (to: number, key: string) => {
      const height = offsets[to] - offsets[at];
      if (height > 0) out.push(<Spacer key={`gap:${key}`} height={height} colSpan={colCount} />);
    };
    for (const n of show) {
      gap(n, items[n].vkey);
      out.push(<VirtualRow key={items[n].vkey} item={items[n]} n={n} version={rowVersion} render={renderItem} />);
      at = n + 1;
    }
    gap(items.length, 'end');
    return out;
  };

  /** One body row (<tr>) of any kind. n = position among all body items (for aria-rowindex). */
  const renderItem = (item: BodyItem<T>, n: number) => {
    const rowIndex = virtualOpt ? headerRows + n + 1 : undefined;
    if (item.type === 'head') {
      const rows = groupMap?.get(item.key) ?? [];
      const collapsed = collapsedGroups.includes(item.key);
      return (
        <tr key={item.vkey} data-vkey={item.vkey} aria-rowindex={rowIndex} {...slot('group-row', TABLE_PARTS.groupRow)}>
          <td colSpan={colCount} className={cx('border-b border-line dark:border-line-dark', pad)}>
            <button
              type="button"
              aria-expanded={!collapsed}
              aria-label={`${collapsed ? locale.expandGroup : locale.collapseGroup}: ${String(item.key ?? '')}`}
              onClick={() => toggleGroup(item.key)}
              className={TABLE_PARTS.groupButton}
            >
              <ChevronDown className={cx('size-4 text-ink/65 transition-transform dark:text-ink-dark/65', collapsed && '-rotate-90')} />
              {groupRender ? groupRender(item.key, rows) : String(item.key ?? '-')}
              <span className={TABLE_PARTS.groupCount}>{rows.length}</span>
            </button>
          </td>
        </tr>
      );
    }
    if (item.type === 'total') {
      // subtotal row: aggregates of the whole group, the label in the first column without one
      const rows = groupMap?.get(item.key) ?? [];
      const labelAt = cols.findIndex((c) => !c.aggregate);
      return (
        <tr key={item.vkey} data-vkey={item.vkey} aria-rowindex={rowIndex} {...slot('subtotal-row', TABLE_PARTS.subtotalRow)}>
          {lead > 0 && <td colSpan={lead} className={cx(cellBorder, pad)} />}
          {cols.map((c, ci) => (
            <td key={c._key} className={cx(cellBorder, pad, alignClass[c.align ?? 'left'], 'tabular-nums')}>
              {c.aggregate ? formatAggregate(c, aggregate(rows, c), rows) : ci === labelAt ? locale.subtotal : null}
            </td>
          ))}
        </tr>
      );
    }
    const { record, index: i, key } = item;
    if (item.type === 'expanded') {
      return (
        <tr key={item.vkey} data-vkey={item.vkey} aria-rowindex={rowIndex} {...slot('expanded-row')}>
          <td colSpan={colCount} {...slot('expanded-cell', cx(cellBase, TABLE_PARTS.expandedCell))}>
            {expandable?.expandedRowRender?.(record, i, 0, true)}
          </td>
        </tr>
      );
    }
    const selected = selectedSet.has(key);
    const rowProps: HTMLAttributes<HTMLTableRowElement> = onRow?.(record, i) ?? {};
    const checkboxProps = rowSelection?.getCheckboxProps?.(record) ?? {};
    const expandableRow = canExpand && (expandable?.rowExpandable?.(record) ?? true);
    const expanded = expandableRow && expandedKeys.includes(key);
    const byClick = expandableRow && expandable?.expandRowByClick;
    const stripe = striped && i % 2 === 1;
    const rowClass = typeof rowClassName === 'function' ? rowClassName(record, i) : rowClassName;
    const clickable = !!(rowProps.onClick || byClick);
    const disabledReason = checkboxProps.disabled ? checkboxProps.disabledReason : undefined;
    const name = rowSelection ? (rowSelection.getRowLabel ? rowSelection.getRowLabel(record) : rowLabel(record, cols)) : null;
    return (
      <tr
        key={item.vkey}
        data-vkey={item.vkey}
        aria-rowindex={rowIndex}
        data-slot="table-row"
        data-row-nav={clickable ? '' : undefined}
        tabIndex={clickable ? (rowProps.tabIndex ?? (key === tabRowKey ? 0 : -1)) : undefined}
        {...rowProps}
        onKeyDown={
          clickable
            ? (e) => {
                rowProps.onKeyDown?.(e);
                rowKeys(e);
              }
            : rowProps.onKeyDown
        }
        onFocus={
          clickable
            ? (e) => {
                rowProps.onFocus?.(e);
                if (e.target === e.currentTarget) setFocusRow(key);
              }
            : rowProps.onFocus
        }
        onClick={
          byClick
            ? (e) => {
                rowProps.onClick?.(e);
                toggleExpand(record, key);
              }
            : rowProps.onClick
        }
        aria-selected={rowSelection ? selected : undefined}
        className={cx(rowClassOf(selected, stripe, clickable), rowClass, rowProps.className)}
        style={rowStyle && rowProps.style ? { ...rowStyle, ...rowProps.style } : (rowProps.style ?? rowStyle)}
      >
        {rowSelection && (
          <td {...selBody} title={disabledReason}>
            <Checkbox
              type={isRadio ? 'radio' : 'checkbox'}
              aria-label={name ? tableText(locale.selectRowNamed, name) : locale.selectRow}
              title={disabledReason}
              checked={selected}
              disabled={checkboxProps.disabled}
              onClick={(e) => e.stopPropagation()}
              onChange={() => toggleRow(key)}
            />
          </td>
        )}
        {showExpandColumn && (
          <td {...expBody}>
            {expandableRow && (
              <ExpandIcon
                expanded={expanded}
                label={expanded ? locale.collapse : locale.expand}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleExpand(record, key);
                }}
              />
            )}
          </td>
        )}
        {cols.map((c, ci) => {
          const own = c.onCell?.(record, i);
          // colSpan / rowSpan 0: another cell spans over this one
          if (own && (own.colSpan === 0 || own.rowSpan === 0)) return null;
          const bc = bodyCells[ci];
          const value = getValue(record, c.dataIndex);
          const content = c.render ? c.render(value, record, i) : (value as ReactNode);
          return (
            <td
              key={c._key}
              title={c.ellipsis && typeof content !== 'object' ? String(content ?? '') : undefined}
              data-slot="table-cell"
              {...own}
              className={own?.className ? tw(bc.className, own.className) : bc.className}
              style={own?.style ? { ...bc.style, ...own.style } : bc.style}
            >
              {content}
            </td>
          );
        })}
      </tr>
    );
  };

  const sorterSlot = slot('sorter', TABLE_PARTS.sorter);

  // bulk actions for the selected rows (rowSelection.actions)
  const barActions = rowSelection?.actions;
  // the selection that "Clear selection" removed, for the bar's Undo
  const clearedKeysRef = useRef<Key[]>([]);
  let selectionBar: ReactNode = null;
  if (barActions && !isRadio) {
    const chosen = selectedKeys.length ? dataSource.filter((r) => selectedSet.has(getKey(r))) : [];
    // scope of "Select all" and the count: the rows the filters let through, not the whole dataSource
    const shownRows = new Map(processed.map((r) => [getKey(r), r] as const));
    const disabledKey = (k: Key) => {
      const row = shownRows.get(k);
      return !!(row && getCheckboxProps?.(row)?.disabled);
    };
    const hiddenSelected = chosen.reduce((n, r) => (shownRows.has(getKey(r)) ? n : n + 1), 0);
    selectionBar = (
      <SelectionBar
        count={selectedKeys.length}
        total={processed.length}
        hiddenCount={hiddenSelected}
        paged={paged && pageCount > 1}
        pageSelected={selectedOnPage}
        placement={rowSelection.barPlacement}
        extra={rowSelection.barExtra?.(chosen)}
        onClear={() => {
          clearedKeysRef.current = selectedKeys;
          setSelection([]);
        }}
        onRestore={() => setSelection(clearedKeysRef.current)}
        // when the rows that had focus are gone (e.g. deleted), focus goes to the header checkbox, else the table
        returnFocus={() => rootRef.current?.querySelector<HTMLElement>('thead input[type="checkbox"]:not(:disabled)') ?? rootRef.current?.querySelector<HTMLElement>('tbody input[type="checkbox"]:not(:disabled)')}
        onSelectAll={rowSelection.selectAll === false ? undefined : () => setSelection(selectAllKeys(selectedKeys, [...shownRows.keys()], disabledKey))}
        actions={barActions.map(({ onClick, ...a }) => ({ ...a, onClick: onClick ? () => onClick(selectedKeys, chosen) : undefined }))}
        className={slot.cls('selection-bar')}
        style={slot.sty('selection-bar')}
      />
    );
  }

  return (
    // isolate (in TABLE_PARTS.root): the sticky header, fixed columns and loading overlay stay below a sticky page header
    <div {...rest} ref={rootRef} {...slot('root', TABLE_PARTS.root)}>
      {(title || hasToolbar) && (
        <div {...slot('title', tableTitleClass({ bordered }))}>
          {title?.(pageData)}
          {toolbar}
        </div>
      )}

      {selectionBar}

      {activeFilters.length > 0 && (
        <div ref={tagsRef} {...slot('filter-tags', TABLE_PARTS.filterTags)}>
          <span className={TABLE_PARTS.filterTagsCount}>{tableText(locale.activeFilters, activeFilters.length)}</span>
          {activeFilters.map((f, n) => (
            <span key={`${f.kind}:${f.key}`} className={TABLE_PARTS.filterTag}>
              <span className={TABLE_PARTS.filterTagText} title={`${f.title}: ${f.text}`}>
                {f.title}: {f.text}
              </span>
              <button
                type="button"
                aria-label={tableText(locale.removeFilter, `${f.title}: ${f.text}`)}
                onClick={() => removeFilter(n, f.kind, f.key)}
                className={TABLE_PARTS.filterTagRemove}
              >
                <X />
              </button>
            </span>
          ))}
          <button type="button" onClick={clearAllFilters} className={TABLE_PARTS.filterTagsClear}>
            {locale.clearAllFilters}
          </button>
        </div>
      )}

      <div
        {...slot('container', tableContainerClass({ bordered, hasTitle: !!(title || hasToolbar), hasFooter: !!footer }))}
      >
        <div
          ref={scrollRef}
          onScroll={hasFixed || virtualOpt ? onScroll : undefined}
          {...slot('scroll', TABLE_PARTS.scroll, scrollY ? { maxHeight: scrollY } : undefined)}
        >
          <table
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledby}
            aria-rowcount={virtualOpt ? items.length + headerRows : undefined}
            aria-busy={loading || undefined}
            {...slot(
              'table',
              tableClass({ detached: !!detachedWidth }),
              detachedWidth
                ? { width: detachedWidth, tableLayout: 'fixed' }
                : tableMinWidth
                  ? { minWidth: tableMinWidth }
                  : undefined
            )}
          >
            <colgroup>
              {rowSelection && <col style={{ width: 48 }} />}
              {showExpandColumn && <col style={{ width: expandable?.columnWidth ?? 48 }} />}
              {cols.map((c) => (
                <col key={c._key} style={widthOf(c) ? { width: widthOf(c) } : undefined} />
              ))}
            </colgroup>
            <thead ref={theadRef} {...slot('thead', tableHeadClass(headBg))}>
              <tr ref={headRowRef} {...mergeOwn(slot('header-row'), onHeaderRow?.(cols, 0))}>
                {rowSelection && (
                  <th {...leadCell('selection', selIndex, 'head', tableLeadCellClass(cellBase))}>
                    {!isRadio && (
                      <Checkbox
                        aria-label={locale.selectAll}
                        checked={selectableOnPage.length > 0 && selectedOnPage === selectableOnPage.length}
                        indeterminate={selectedOnPage > 0 && selectedOnPage < selectableOnPage.length}
                        onChange={toggleAll}
                      />
                    )}
                  </th>
                )}
                {showExpandColumn && (
                  <th {...leadCell('expand', expIndex, 'head', tableLeadCellClass(cellBase))}>
                    {expandable?.columnTitle}
                  </th>
                )}
                {cols.map((c, ci) => {
                  const fx = fixedCell(lead + ci, 'head');
                  const order = sorter?.columnKey === c._key ? sorter.order : null;
                  const th = slot(
                    'header-cell',
                    tableHeaderCellClass({ cellBase, align: c.align, detached: !!detachedWidth, fixedClass: fx.className, resizable: canResize(c) }),
                    fx.style
                  );
                  if (c.className) th.className = tw(th.className, c.className);
                  return (
                    <th
                      key={c._key}
                      aria-sort={order ? (order === 'ascend' ? 'ascending' : 'descending') : undefined}
                      {...mergeOwn(th, c.onHeaderCell?.(c))}
                    >
                      <div className={tableHeaderContentClass(c.align)}>
                        {c.sorter ? (
                          <button
                            type="button"
                            onClick={() => toggleSort(c)}
                            // what the next click does (the third one removes the sort)
                            title={order === 'ascend' ? locale.sortDescend : order === 'descend' ? locale.sortCancel : locale.sortAscend}
                            {...sorterSlot}
                          >
                            {c.title}
                            <span className={TABLE_PARTS.sorterIcons} aria-hidden="true">
                              <ChevronUp className={tableSortIconClass('up', order === 'ascend')} strokeWidth={3} />
                              <ChevronDown className={tableSortIconClass('down', order === 'descend')} strokeWidth={3} />
                            </span>
                          </button>
                        ) : (
                          c.title
                        )}
                        {(c.filters?.length ?? 0) > 0 && (
                          <FilterDropdown
                            column={c}
                            label={titleText(c)}
                            columnKey={c._key}
                            value={filters[c._key] ?? []}
                            onConfirm={(values) => confirmFilter(c, values)}
                            locale={locale}
                            slot={slot}
                          />
                        )}
                      </div>
                      {canResize(c) && (
                        <span
                          role="separator"
                          aria-orientation="vertical"
                          aria-label={`${locale.resizeColumn} ${typeof c.title === 'string' ? c.title : ''}`.trim()}
                          aria-valuenow={widthOf(c) ? Math.round(Number(widthOf(c))) : undefined}
                          tabIndex={0}
                          title={locale.resizeColumn}
                          onPointerDown={(e) => startResize(e, c)}
                          onKeyDown={(e) => resizeKeys(e, c)}
                          onDoubleClick={() => resetWidth(c)}
                          onClick={(e) => e.stopPropagation()}
                          className={TABLE_PARTS.resizeHandle}
                        />
                      )}
                    </th>
                  );
                })}
              </tr>
              {filterRow && (
                <tr {...mergeOwn(slot('filter-row'), onHeaderRow?.(cols, 1))}>
                  {rowSelection && <th {...slot('filter-cell', cx(cellBorder, 'px-2 py-1.5', fixedCell(selIndex, 'head').className), fixedCell(selIndex, 'head').style)} />}
                  {showExpandColumn && <th {...slot('filter-cell', cx(cellBorder, 'px-2 py-1.5', fixedCell(expIndex, 'head').className), fixedCell(expIndex, 'head').style)} />}
                  {cols.map((c, ci) => (
                    <th
                      key={c._key}
                      {...slot('filter-cell', cx(cellBorder, 'px-2 py-1.5 text-left font-normal', fixedCell(lead + ci, 'head').className), fixedCell(lead + ci, 'head').style)}
                    >
                      {c.dataIndex !== undefined && c.filterType !== false && (
                        <FilterCell
                          label={titleText(c) || c._key}
                          type={c.filterType ?? 'text'}
                          filter={rowFilters[c._key]}
                          onChange={(v) => changeRowFilter(c, v)}
                          locale={locale}
                        />
                      )}
                    </th>
                  ))}
                </tr>
              )}
            </thead>
            <tbody
              {...slot('tbody', tableBodyClass({ bordered, hasSummary: !!summary }))}
              onFocus={
                isVirtual
                  ? (e) => {
                      // the row of this table (not of a table inside it); a popup opened from a row keeps that row
                      if (e.currentTarget.contains(e.target)) {
                        let row: HTMLElement | null = e.target;
                        while (row && row.parentElement !== e.currentTarget) row = row.parentElement;
                        lastFocusItem.current = row?.dataset.vkey ?? null;
                      }
                      setFocusItem(lastFocusItem.current);
                    }
                  : undefined
              }
              onBlur={(e) => {
                // (another window in front keeps the focus where it was)
                if (![e.relatedTarget, document.activeElement].some((el) => e.currentTarget.contains(el))) setFocusItem(null);
              }}
            >
              {bodyState === 'skeleton' ? (
                Array.from({ length: skeletonRowCount(pagination ? pageSize : false) }, (_, r) => (
                  <tr key={`sk${r}`} aria-hidden="true" {...slot('skeleton')}>
                    {lead > 0 && <td colSpan={lead} className={cellBase} />}
                    {cols.map((c, ci) => (
                      <td key={c._key} className={bodyCells[ci].className} style={bodyCells[ci].style}>
                        <span className={TABLE_PARTS.skeletonBar} style={{ width: skeletonWidth(r, ci), marginLeft: c.align === 'right' || c.align === 'center' ? 'auto' : undefined, marginRight: c.align === 'center' ? 'auto' : undefined }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : bodyState === 'error' ? (
                <tr>
                  <td colSpan={colCount} {...slot('error', TABLE_PARTS.empty)}>
                    <div role="alert" className={TABLE_PARTS.error}>
                      <span aria-hidden="true" className={TABLE_PARTS.errorImage}>
                        <CircleAlert />
                      </span>
                      <span className={TABLE_PARTS.errorTitle}>{locale.loadError}</span>
                      {error !== true && <span className={TABLE_PARTS.errorText}>{error}</span>}
                      {onRetry && (
                        <Button size="small" icon={<RotateCw />} onClick={onRetry} className="mt-1">
                          {locale.retry}
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : bodyState === 'noResults' ? (
                <tr>
                  <td colSpan={colCount} {...slot('empty', TABLE_PARTS.empty)}>
                    <Empty
                      image={
                        <span aria-hidden="true" className={TABLE_PARTS.noResultsImage}>
                          <SearchX />
                        </span>
                      }
                      description={locale.noResults}
                    >
                      <Button size="small" icon={<FilterX />} onClick={clearFilters}>
                        {locale.clearFilters}
                      </Button>
                    </Empty>
                  </td>
                </tr>
              ) : bodyState === 'empty' ? (
                <tr>
                  <td colSpan={colCount} {...slot('empty', TABLE_PARTS.empty)}>
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={locale.emptyText} />
                  </td>
                </tr>
              ) : virtualOpt ? (
                windowRows()
              ) : (
                items.map((item, k) => renderItem(item, k))
              )}
            </tbody>
            {summary && (
              <tfoot {...slot('summary')}>
                <SummaryContext.Provider value={{ pad, cellBorder, fixed: false }}>{summary(pageData)}</SummaryContext.Provider>
              </tfoot>
            )}
          </table>
        </div>

        {loading && bodyState !== 'skeleton' && (
          <div {...slot('loading', TABLE_PARTS.loading)}>
            <Spin />
          </div>
        )}
        {/* one live region: "Loading data" while placeholder rows show, the result count after a filter change */}
        <span role="status" className={TABLE_PARTS.srOnly}>
          {bodyState === 'skeleton' ? locale.loading : announce}
        </span>
      </div>

      {footer && (
        <div {...slot('footer', tableFooterClass({ bordered }))}>
          {footer(pageData)}
        </div>
      )}

      {pagination && (
        // Any Pagination prop works here (showQuickJumper, simple, size, align...); paging state stays in the Table.
        // "1–10 of 125" by default; showTotal: false hides it
        <Pagination
          {...pagination}
          showTotal={
            pagination.showTotal === false
              ? undefined
              : (pagination.showTotal ?? (total > 0 ? (all: number, [from, to]: [number, number]) => tableText(locale.rangeTotal, from, to, all) : undefined))
          }
          current={current}
          pageSize={pageSize}
          total={total}
          onChange={changePage}
          locale={{ itemsPerPage: locale.itemsPerPage, prevPage: locale.prevPage, nextPage: locale.nextPage, ...pagination.locale }}
          className={tw(slot.cls('pagination', TABLE_PARTS.pagination), pagination.className)}
          style={slot.sty('pagination', pagination.style)}
        />
      )}
    </div>
  );
}

Table.Summary = Summary;
