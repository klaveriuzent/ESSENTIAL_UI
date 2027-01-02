/*
 * <eui-table>: the Table component as a custom element.
 *   <eui-table row-key="no" columns='[{"title":"Number","dataIndex":"no","sorter":true},
 *     {"title":"Vendor","dataIndex":"vendor","filters":[{"text":"PT Alfa Jaya","value":"PT Alfa Jaya"}]},
 *     {"title":"Amount","dataIndex":"amount","align":"right"}]'
 *     data-source='[{"no":"PO-001","vendor":"PT Alfa Jaya","amount":3000}]'></eui-table>
 * Sorting, filtering and paging happen on the client, like in React.
 *
 * Props (same names as React): dataSource, columns, rowKey, pagination (object or false), rowSelection,
 * loading, error, size, bordered, striped, variant, scroll (attribute; property scrollConfig, because
 * element.scroll() is a DOM method: { x, y }, y caps the height, the header stays
 * on top), locale, rowClassName, onRow, footer, title, aria-label / aria-labelledby (for the <table>).
 * Data props are JSON attributes and properties. Functions (column.render / sorter / onFilter /
 * onCell, rowKey, rowClassName, onRow, rowSelection.getCheckboxProps, pagination.showTotal, footer)
 * can only be given as JS properties: from a JSON attribute a column shows its plain value.
 * Column: title, dataIndex, key, width, align, fixed ('left' | 'right' | true), sorter (true or a
 * compare function), defaultSortOrder, filters ([{ text, value }]) + onFilter, defaultFilteredValue,
 * ellipsis, className, hidden, render(value, record, index) -> Node | string, onCell(record, index).
 *
 * Also: expandable (expandedRowRender(record, index) property, or slot="expanded-{rowKey}"; plus
 * rowExpandable, expandedRowKeys, defaultExpandedRowKeys, defaultExpandAllRows, expandRowByClick,
 * onExpand, onExpandedRowsChange, columnTitle, columnWidth, showExpandColumn), summary (cells under
 * the rows: [cell, ...], [[cell, ...], ...] or a summary(pageData) property; a cell is text, a Node or
 * { content, colSpan, rowSpan, align, className }), resizable (true | { fit }, or column.resizable;
 * column.minWidth), and table.exportFile('csv' | 'xlsx', filename?, { separator, sheetName }) for the
 * filtered, sorted rows (column.exportValue / exportTitle / exportNumFmt / exportable, as in React).
 *
 * Content: slot="title" (above the table; or the title attribute as text), slot="footer" (below it;
 * or the footer attribute / a footer(pageData) property), slot="summary" (one full-width summary
 * cell), slot="cell-{rowKey}-{columnKey}" (the content of that cell instead of its value; kept out of
 * the page while the row is not on the current page), slot="expanded-{rowKey}" (the expanded content
 * of that row; with `expandable` set, a row with such content can expand).
 *
 * Events (CustomEvent, detail = the React callback's arguments):
 *   change            { pagination: { current, pageSize }, filters, sorter: { column, columnKey, field, order } | {} }
 *                     after a page change, a sort or a confirmed filter (React onChange)
 *   selection-change  { selectedRowKeys, selectedRows } (React rowSelection.onChange); with
 *                     rowSelection.selectedRowKeys set, the app keeps the selection (controlled)
 *   row-click         { record, index, event } (React onRow onClick)
 *   expand            { expanded, record, expandedRowKeys } (React expandable.onExpand / onExpandedRowsChange)
 *   column-resize     { column, width } after the user resized a column (React onColumnResize)
 *   column-widths-change { columnWidths } every resized width by column key (React onColumnWidthsChange)
 *   retry             {} from the Reload button of the error state (React onRetry)
 *
 * Parts (data-slot "table-<part>", classNames / styles keys): root, title, filter-tags, container, scroll, table,
 * thead, header-row, header-cell, sorter, filter, tbody, row, cell, selection, expand, expanded-row,
 * expanded-cell, summary, empty, skeleton, error, footer, loading,
 * pagination (the pager <nav> keeps data-slot="pagination" as in React; pagination.classNames reaches
 * its own parts: prev, next, item, item-active,
 * jump, total, page-of).
 *
 * Body states (as in React): `loading` with no rows yet draws placeholder rows (a spinner covers rows that
 * are already there); `error` (bare attribute / true, or the reason as text) shows "The data could not be
 * loaded" with that reason and a Reload button firing `retry`, filters and sorting stay; rows hidden by
 * the filters show "No rows match the filters" with a Clear filters button, unlike "No data".
 *
 * Filters and columns (as in React): active filters show as removable tags above the table with their count
 * and "Clear all filters" (`filter-tags="false"` hides them); the result count after a filter change is
 * announced; the pager shows "1–10 of 125" unless pagination.showTotal is false; `hiddenColumns` (keys)
 * and `columnWidths` ({ key: px }, with the `column-widths-change` event) restore what a user set;
 * column.responsive (breakpoints, e.g. ['md']) leaves a column out of narrower screens. Row checkboxes are
 * named after the row (rowSelection.getRowLabel, else the first text value); getCheckboxProps may return
 * disabledReason. `clickable-rows` (or onRow onClick / expandRowByClick) makes rows act as buttons: one is
 * in the Tab order, arrows / Home / End move between them, Enter / Space fire row-click.
 *
 * Virtual scrolling: `virtual` (bare attribute, true, or { rowHeight, overscan }) draws only the rows in
 * view plus `overscan` (8) above and below, for tens of thousands of rows (usually with pagination
 * false). It needs scroll.y (480 when missing). Rows are measured once shown, so expanded rows may be
 * taller; rowHeight is the first guess. Selection, select all (every row of the page), expanded rows,
 * summary, resizable and fixed columns work as usual; slot="cell-*" content is placed only while its row
 * is drawn; the row holding the focus stays drawn when it scrolls out; the <table> gets aria-rowcount
 * and each row aria-rowindex. column.onCell rowSpan does not suit it (as in React).
 *
 * Not in this element yet (React only): groupBy, filterRow, column chooser, the
 * export button and print, onHeaderRow / onHeaderCell, the pager's size changer, quick jumper and
 * simple mode.
 */
import {
  TABLE_ALIGN,
  TABLE_PARTS,
  tableBodyCellClass,
  tableBodyClass,
  tableClass,
  tableContainerClass,
  tableFilterButtonClass,
  tableFilterIconClass,
  tableFixedCellLook,
  tableFooterClass,
  tableHeadClass,
  tableHeaderCellClass,
  tableHeaderContentClass,
  tableLeadCellClass,
  tableLook,
  tableRowClass,
  tableSortIconClass,
  tableTitleClass,
} from '@klaveriuzent/essential-ui-core/recipes/table.js';
import { PAGINATION_PARTS, paginationLook, paginationRootClass } from '@klaveriuzent/essential-ui-core/recipes/pagination.js';
import { CHOICE_PARTS, choiceInputClass } from '@klaveriuzent/essential-ui-core/recipes/choice.js';
import {
  activeFilterList,
  columnKey,
  defaultCompare,
  getValue,
  hasActiveFilters,
  pageRange,
  rowLabel,
  shownOnScreens,
  skeletonRowCount,
  skeletonWidth,
  tableBodyState,
  tableText,
  titleText,
  toCsv,
  toXlsxSheet,
} from '@klaveriuzent/essential-ui-core/Table/tableUtils.js';
import { getScreens, subscribeScreens } from '@klaveriuzent/essential-ui-core/breakpoints.js';
import type { Breakpoint } from '@klaveriuzent/essential-ui-core/breakpoints.js';
import { buttonLook } from '@klaveriuzent/essential-ui-core/recipes/button.js';
import { averageHeight, buildOffsets, indexAt, visibleRange } from '@klaveriuzent/essential-ui-core/Table/virtualUtils.js';
import { downloadBytes, writeXlsx } from '@klaveriuzent/essential-ui-core/xlsx/xlsx.js';
import { pageItems } from '@klaveriuzent/essential-ui-core/Pagination/pageItems.js';
import { slots } from '@klaveriuzent/essential-ui-core/slots.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { EMPTY_IMAGES, emptyLook } from '@klaveriuzent/essential-ui-core/recipes/empty.js';
import { SPIN_RING, spinLook } from '@klaveriuzent/essential-ui-core/recipes/spin.js';
import { tw } from '@klaveriuzent/essential-ui-core/tw.js';
import { computePosition } from '@klaveriuzent/essential-ui-core/floating.js';
import { escapeLayer, inNestedPopup } from '@klaveriuzent/essential-ui-core/overlay.js';
import { getFocusable, moveFocus, trapTab } from '@klaveriuzent/essential-ui-core/focus.js';
import { themeVars } from '@klaveriuzent/essential-ui-core/theme.js';
import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, ChevronUp, CircleAlert, Filter, FilterX, Inbox, Minus, Plus, RotateCw, SearchX, X } from '@klaveriuzent/essential-ui-core/icons.js';
import { EuiElement } from './base.ts';
import type { ComponentTextsMap, ElementProps, EventDefs, PropDefs } from './base.ts';
import { h, setAttrs, setStyle, svgIcon } from './dom.ts';
import type { Child, IconShapes } from './dom.ts';
import type { EuiOwned } from './config.ts';
import tableTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Table.js';
import spinTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Spin.js';
import paginationTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Pagination.js';

// A row of dataSource is any value the app gives (usually its own record type), so rows are typed
// `unknown` here. The callbacks that take a row are written as methods ({ fn(...): R }['fn']): their
// parameters are then checked loosely, and a callback typed for the app's row type, (r: Order) => ...,
// is accepted.

/** A table column. */
export interface TableColumn {
  /** text, or a Node (property) */
  title?: unknown;
  /** field name, or a path */
  dataIndex?: string | number | (string | number)[];
  key?: string;
  width?: number | string;
  align?: 'left' | 'center' | 'right';
  fixed?: boolean | 'left' | 'right';
  sorter?: boolean | { sorter(a: unknown, b: unknown): number }['sorter'];
  defaultSortOrder?: 'ascend' | 'descend';
  filters?: { text: string; value: unknown }[];
  onFilter?: { onFilter(value: unknown, record: unknown): boolean }['onFilter'];
  defaultFilteredValue?: unknown[];
  ellipsis?: boolean;
  className?: string;
  hidden?: boolean;
  render?: { render(value: unknown, record: unknown, index: number): Node | string | number | null | undefined }['render'];
  onCell?: { onCell(record: unknown, index: number): TableCellProps | undefined }['onCell'];
  /** overrides the table's `resizable` for this column */
  resizable?: boolean;
  /** narrowest width when resized. @default 48 */
  minWidth?: number;
  /** plain value for exportFile() (a rendered column) */
  exportValue?: { exportValue(value: unknown, record: unknown, index: number): unknown }['exportValue'];
  /** header text in the export (when the title is not text) */
  exportTitle?: string;
  /** Excel number format, e.g. '#,##0' */
  exportNumFmt?: string;
  /** false: left out of the export */
  exportable?: boolean;
  /** screens the column shows on, e.g. ['md'] = from 768 px up (it still filters, sorts and exports) */
  responsive?: Breakpoint[];
}

/** Expandable rows (the `expandable` prop). */
export interface TableExpandable {
  /** the content under an expanded row (property only); without it, slot="expanded-{rowKey}" */
  expandedRowRender?: { expandedRowRender(record: unknown, index: number, indent: number, expanded: boolean): Node | string | number | null | undefined }['expandedRowRender'];
  rowExpandable?: { rowExpandable(record: unknown): boolean }['rowExpandable'];
  /** set: the app keeps the expanded rows (controlled) */
  expandedRowKeys?: (string | number)[];
  defaultExpandedRowKeys?: (string | number)[];
  defaultExpandAllRows?: boolean;
  expandRowByClick?: boolean;
  onExpand?: { onExpand(expanded: boolean, record: unknown): void }['onExpand'];
  onExpandedRowsChange?: (keys: (string | number)[]) => void;
  /** title of the expand column */
  columnTitle?: unknown;
  /** @default 48 */
  columnWidth?: number | string;
  /** @default true */
  showExpandColumn?: boolean;
}

/** One summary cell: text, a Node, or a cell with its settings. */
export type TableSummaryCell = string | number | Node | null | { content?: unknown; colSpan?: number; rowSpan?: number; align?: 'left' | 'center' | 'right'; className?: string };
/** The `summary` prop: one row of cells, rows of cells, or a function of the rows on the page. */
export type TableSummary = TableSummaryCell[] | TableSummaryCell[][] | { summary(pageData: unknown[]): TableSummaryCell[] | TableSummaryCell[][] | null | undefined }['summary'];

export interface TableExpandDetail {
  expanded: boolean;
  record: unknown;
  expandedRowKeys: (string | number)[];
}
export interface TableColumnResizeDetail {
  column: TableColumn;
  width: number;
}
export interface TableColumnWidthsDetail {
  /** every resized width by column key */
  columnWidths: Record<string, number>;
}
/** Options of exportFile(). */
export interface TableExportFileOptions {
  /** CSV separator, e.g. ';' for Excel set to Indonesian. @default ',' */
  separator?: string;
  /** @default 'Sheet1' */
  sheetName?: string;
}

/** What column.onCell returns for one cell. */
export interface TableCellProps {
  className?: string;
  style?: Record<string, string | number>;
  /** 0 hides the cell (another one spans over it) */
  colSpan?: number;
  rowSpan?: number;
}

/** The pager settings (the `pagination` prop, or false for no pager). */
export interface TablePagination {
  current?: number;
  defaultCurrent?: number;
  pageSize?: number;
  defaultPageSize?: number;
  /** text next to the pager; false hides it. @default "1–10 of 125" (locale rangeTotal) */
  showTotal?: ((total: number, range: [number, number]) => string | Node) | false;
  variant?: 'outlined' | 'pills' | 'minimal';
  size?: 'default' | 'small';
  align?: 'start' | 'center' | 'end';
  hideOnSinglePage?: boolean;
  disabled?: boolean;
  className?: string;
  style?: Record<string, string | number>;
  classNames?: Record<string, string>;
  styles?: Record<string, Record<string, string | number>>;
  locale?: Partial<ComponentTextsMap['Pagination']>;
  onChange?: (page: number, pageSize: number) => void;
}

/** Row selection settings (the `rowSelection` prop). */
export interface TableRowSelection {
  type?: 'checkbox' | 'radio';
  /** set: the app keeps the selection (controlled) */
  selectedRowKeys?: (string | number)[];
  defaultSelectedRowKeys?: (string | number)[];
  /** e.g. disable some rows; disabledReason says why (a tooltip, read by screen readers too) */
  getCheckboxProps?: { getCheckboxProps(record: unknown): { disabled?: boolean; disabledReason?: string } | undefined }['getCheckboxProps'];
  /** name of a row in its checkbox label ("Select PO-1042"); default: the first column value that is text or a number */
  getRowLabel?: { getRowLabel(record: unknown): string }['getRowLabel'];
  onChange?: { onChange(keys: (string | number)[], rows: unknown[]): void }['onChange'];
}

/** What onRow returns for one row. */
export interface TableRowProps {
  className?: string;
  style?: Record<string, string | number>;
  onClick?: (e: MouseEvent) => void;
  onDoubleClick?: (e: MouseEvent) => void;
}

/** The `rowKey` prop: a field name, or a function of the row. */
export type TableRowKey = string | { rowKey(record: unknown): string | number }['rowKey'];
/** The `rowClassName` prop: a class for every row, or a function of the row. */
export type TableRowClassName = string | { rowClassName(record: unknown, index: number): string }['rowClassName'];
/** The `onRow` prop: props for a row (class, style, click handlers). */
export type TableOnRow = { onRow(record: unknown, index: number): TableRowProps | undefined }['onRow'];
/** The `footer` prop: text, or a function of the rows on the page. */
export type TableFooter = string | { footer(pageData: unknown[]): Node | string }['footer'];
/** The `locale` prop: the texts of the table. */
export type TableLocale = Partial<ComponentTextsMap['Table']>;

export interface TableSorterInfo {
  column?: TableColumn;
  columnKey?: string;
  field?: TableColumn['dataIndex'];
  order?: 'ascend' | 'descend';
}
export interface TableChangeDetail {
  pagination: { current: number; pageSize: number };
  filters: Record<string, unknown[]>;
  sorter: TableSorterInfo;
}
export interface TableSelectionDetail {
  selectedRowKeys: (string | number)[];
  selectedRows: unknown[];
}
export interface TableRowClickDetail {
  record: unknown;
  index: number;
  event: MouseEvent;
}

/** A column as the element works with it: with its key. */
type ViewColumn = TableColumn & { _key: string };
/** The sort state. */
type SortState = { columnKey: string; order: 'ascend' | 'descend' };
/** A control rebuilt on each render, with the key that finds it again for focus. */
type Keyed = Element & { _euiKey?: string };
/** The open filter popup. */
interface FilterPopup {
  el: HTMLElement;
  colKey: string;
  draft: unknown[];
  cleanup: () => void;
  button: HTMLElement;
}
/** What the last render worked out (read by the actions). */
interface TableView {
  /** the drawn columns */
  cols: ViewColumn[];
  /** the columns that filter, sort and export (also those left out of a narrow screen) */
  dataCols: ViewColumn[];
  rows: unknown[];
  pageData: unknown[];
  current: number;
  pageSize: number;
  getKey: (record: unknown) => string | number;
  data: unknown[];
  pagination: TablePagination | null;
  /** the table's width while resized columns lock it (null: follows its container) */
  tableWidth: () => number | null;
}
/** The virtual window of the last render (read again on scroll). */
interface VirtualWindow {
  offsets: Float64Array;
  start: number;
  end: number;
  overscan: number;
  /** scroll.y, for the viewport height before the table is laid out */
  height: number;
  /** height assumed for rows not measured yet */
  guess: number;
}
/** One body item: a row, or the expanded row under it. */
interface BodyItem {
  record: unknown;
  index: number;
  key: string | number;
  expanded: boolean;
}
/** Key -> wrapper of slotted content (cell or expanded row) placed into rebuilt cells. */
type SlotHosts = Map<string, HTMLElement>;
/** Options of _choice(). */
interface ChoiceOptions {
  label: string;
  /** a tooltip / description (e.g. why the box is disabled) */
  title?: string;
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  key: string;
  onChange: () => void;
}
/** Options of _renderPager(). */
interface PagerOptions {
  current: number;
  pageSize: number;
  total: number;
  pageCount: number;
  texts: ComponentTextsMap['Table'];
  rootCls: string;
  rootStyle: Record<string, string | number> | undefined;
}

const ROW_ESTIMATE_CELL = 48; // width of the selection column, as in React
/** First guess of a row's height per size, before rows are measured (virtual), as in React. */
const ROW_HEIGHT: Record<string, number> = { large: 47, middle: 39, small: 31 };

/** Key of a body item in the virtual window (and of its measured height). */
const vkeyOf = (it: BodyItem) => `${it.expanded ? 'x' : 'r'}:${String(it.key)}`;

/** Text or nodes as children. */
const content = (v: unknown): (Node | string)[] => (v === null || v === undefined || v === false ? [] : Array.isArray(v) ? v.flatMap(content) : [v instanceof Node ? v : String(v)]);

export class EuiTable extends EuiElement {
  static override part = 'table';
  static override preset = 'Table';
  static override defaultTexts = { Table: tableTexts, Spin: spinTexts, Pagination: paginationTexts };
  static override events = {
    change: "import('./table.js').TableChangeDetail",
    'selection-change': "import('./table.js').TableSelectionDetail",
    'row-click': "import('./table.js').TableRowClickDetail",
    expand: "import('./table.js').TableExpandDetail",
    'column-resize': "import('./table.js').TableColumnResizeDetail",
    'column-widths-change': "import('./table.js').TableColumnWidthsDetail",
    retry: 'Record<string, never>',
  } satisfies EventDefs;
  static override props = {
    dataSource: { type: 'json', attribute: 'data-source', default: [], tsType: 'unknown[]' },
    columns: { type: 'json', default: [], tsType: "import('./table.js').TableColumn[]" },
    rowKey: { type: 'string', attribute: 'row-key', default: 'key', tsType: "import('./table.js').TableRowKey" },
    pagination: { type: 'json', tsType: "false | import('./table.js').TablePagination" },
    rowSelection: { type: 'json', attribute: 'row-selection', tsType: "import('./table.js').TableRowSelection" },
    loading: { type: 'boolean', default: false },
    error: { type: 'json', tsType: 'boolean | string' },
    size: { type: 'string', default: 'large', tsType: "'large' | 'middle' | 'small'" },
    bordered: { type: 'boolean', default: false },
    striped: { type: 'boolean', default: false },
    variant: { type: 'string', default: 'filled', tsType: "'filled' | 'clean'" },
    scrollConfig: { type: 'json', attribute: 'scroll', tsType: '{ x?: number | string | true; y?: number | string }' },
    locale: { type: 'json', tsType: "import('./table.js').TableLocale" },
    rowClassName: { type: 'string', attribute: 'row-class-name', tsType: "import('./table.js').TableRowClassName" },
    onRow: { type: 'json', attribute: false, tsType: "import('./table.js').TableOnRow" },
    footer: { type: 'string', tsType: "import('./table.js').TableFooter" },
    expandable: { type: 'json', tsType: "boolean | import('./table.js').TableExpandable" },
    summary: { type: 'json', tsType: "import('./table.js').TableSummary" },
    resizable: { type: 'json', tsType: 'boolean | { fit?: boolean }' },
    virtual: { type: 'json', tsType: 'boolean | { rowHeight?: number; overscan?: number }' },
    hiddenColumns: { type: 'json', attribute: 'hidden-columns', tsType: 'string[]' },
    columnWidths: { type: 'json', attribute: 'column-widths', tsType: 'Record<string, number>' },
    filterTags: { type: 'json', attribute: 'filter-tags', tsType: 'boolean' },
    clickableRows: { type: 'boolean', attribute: 'clickable-rows', default: false },
    title: { type: 'string', consume: true },
    label: { type: 'string', attribute: 'aria-label' },
    labelledby: { type: 'string', attribute: 'aria-labelledby' },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts). title is an HTMLElement member: not declared.
  declare dataSource: unknown[];
  declare columns: TableColumn[];
  declare rowKey: TableRowKey;
  declare pagination: false | TablePagination | undefined;
  declare rowSelection: TableRowSelection | undefined;
  declare loading: boolean;
  declare error: boolean | string | undefined;
  declare size: 'large' | 'middle' | 'small';
  declare bordered: boolean;
  declare striped: boolean;
  declare variant: 'filled' | 'clean';
  declare scrollConfig: { x?: number | string | true; y?: number | string } | undefined;
  declare locale: TableLocale | undefined;
  declare rowClassName: TableRowClassName | undefined;
  declare onRow: TableOnRow | undefined;
  declare footer: TableFooter | undefined;
  declare expandable: boolean | TableExpandable | undefined;
  declare summary: TableSummary | undefined;
  declare resizable: boolean | { fit?: boolean } | undefined;
  declare virtual: boolean | { rowHeight?: number; overscan?: number } | undefined;
  declare hiddenColumns: string[] | undefined;
  declare columnWidths: Record<string, number> | undefined;
  declare filterTags: boolean | undefined;
  declare clickableRows: boolean;
  declare label: string | undefined;
  declare labelledby: string | undefined;

  // Internal state (`declare`: set in the constructor or on the first render)
  declare _sorter: SortState | null;
  /** chosen filter values per column key */
  declare _filters: Record<string, unknown[]>;
  /** the columns the sorter / filters were seeded from */
  declare _seeded: TableColumn[] | null;
  declare _page: number | null;
  /** the selection while rowSelection.selectedRowKeys is not set */
  declare _selected: (string | number)[] | null;
  /** the checkboxes of the last render by key: false, or when it was ticked (0: it was there from the start) */
  declare _ticks: Map<string, number | false>;
  /** the same, of the render before: tells which check is new and gets drawn */
  declare _ticksBefore: Map<string, number | false>;
  /** measured widths of the header cells (fixed columns) */
  declare _widths: number[];
  /** the edge shadows of fixed columns */
  declare _ping: { left: boolean; right: boolean };
  declare _popup: FilterPopup | null;
  /** the user sorted or filtered: new columns do not reseed */
  declare _touched: boolean | undefined;
  declare _ro: ResizeObserver | null | undefined;
  /** row -> index in dataSource (the key of a row without a rowKey field), for this data */
  declare _indexFor: unknown[] | undefined;
  declare _index: Map<unknown, number> | undefined;
  declare _view: TableView | undefined;
  // made on the first render
  declare _root: HTMLDivElement | undefined;
  declare _titleEl: HTMLDivElement;
  declare _titleText: Text | null | undefined;
  declare _container: HTMLDivElement;
  declare _scroll: HTMLDivElement;
  declare _table: HTMLTableElement;
  declare _colgroup: HTMLTableColElement;
  declare _thead: HTMLTableSectionElement;
  declare _headRow: HTMLTableRowElement;
  declare _tbody: HTMLTableSectionElement;
  declare _loading: HTMLDivElement;
  /** "Loading data" for screen readers while the placeholder rows show */
  declare _busy: HTMLSpanElement | undefined;
  declare _footerEl: HTMLDivElement;
  /** footer nodes made from the footer prop */
  declare _footerOwn: Node[] | undefined;
  declare _nav: HTMLElement;
  declare _tfoot: HTMLTableSectionElement;
  /** the full-width cell of slot="summary" */
  declare _summaryCell: HTMLTableCellElement;
  /** the expanded rows while expandable.expandedRowKeys is not set */
  declare _expanded: (string | number)[] | null;
  /** widths set by resizing, per column key */
  declare _resized: Record<string, number>;
  /** every column's width when the first resize locked the table (see React) */
  declare _frozen: Record<string, number> | null;
  /** ends the column drag in progress */
  declare _drag: (() => void) | null;
  /** wrappers of slotted cell / expanded-row content, by slot name */
  declare _hosts: SlotHosts;
  /** virtual: measured row heights by item key ('r:{rowKey}' / 'x:{rowKey}'), for this data */
  declare _heights: Map<string, number>;
  declare _heightsFor: unknown[] | undefined;
  /** virtual: the window of the last render (null: not virtual) */
  declare _win: VirtualWindow | null | undefined;
  declare _frame: number | undefined;
  declare _vro: ResizeObserver | null | undefined;
  /** the next render only moves the virtual window: the filtered, sorted rows of the last one still hold */
  declare _reuse: boolean | undefined;
  declare _rowsMemo: unknown[] | undefined;
  /** the active filter tags above the table */
  declare _tagsEl: HTMLDivElement | undefined;
  /** the result count to announce after a filter change (read by the next render) */
  declare _announce: boolean | undefined;
  /** where the focus goes after a filter tag was removed */
  declare _refocus: { index: number; columnKey: string | null } | null | undefined;
  /** the column being dragged (its width follows the pointer even with columnWidths set) */
  declare _dragKey: string | null | undefined;
  /** virtual: every body item and which of them are clickable rows (for the arrow keys) */
  declare _rowNav: { items: BodyItem[]; clickable: (it: BodyItem) => boolean } | undefined;
  /** the clickable row in the Tab order (the last one focused) */
  declare _focusRow: string | number | null | undefined;
  /** stops watching the screen width (column.responsive) */
  declare _unscreens: (() => void) | null | undefined;

  constructor() {
    super();
    this._sorter = null;
    this._filters = {};
    this._seeded = null;
    this._page = null;
    this._selected = null;
    this._ticks = new Map();
    this._ticksBefore = this._ticks;
    this._widths = [];
    this._ping = { left: false, right: false };
    this._popup = null;
    this._expanded = null;
    this._resized = {};
    this._frozen = null;
    this._drag = null;
    this._hosts = new Map();
    this._heights = new Map();
  }

  override disconnected(): void {
    this._closePopup(false);
    this._drag?.();
    this._ro?.disconnect();
    this._ro = null;
    this._vro?.disconnect();
    this._vro = null;
    this._unscreens?.();
    this._unscreens = null;
    if (this._frame) cancelAnimationFrame(this._frame);
  }

  override requestUpdate(): void {
    // any change other than a scroll works the rows out again
    this._reuse = false;
    super.requestUpdate();
  }

  /** A JSON flag prop: also on as a bare attribute (<eui-table resizable>). */
  _flag<T>(value: T | undefined, attr: string): T | true | undefined {
    return value ?? (this.hasAttribute(attr) || undefined);
  }

  /** The wrapper that holds the content of slot `name` in this render (made once, kept while used). */
  _slotHost(name: string, used: Set<string>): HTMLElement {
    used.add(name);
    let host = this._hosts.get(name);
    if (!host) {
      host = this.mark(h('div', { className: 'contents' }));
      this._hosts.set(name, host);
      this.slotTarget(name, host);
    }
    return host;
  }

  // ---------- state helpers

  /** The columns that filter, sort and export: hiddenColumns (keys) wins over column.hidden. */
  _cols(p: ElementProps<typeof EuiTable>): ViewColumn[] {
    const hidden = Array.isArray(p.hiddenColumns) ? new Set(p.hiddenColumns) : null;
    return (Array.isArray(p.columns) ? p.columns : []).map((c, i) => ({ ...c, _key: columnKey(c, i) })).filter((c) => (hidden ? !hidden.has(c._key) : !c.hidden));
  }

  /** The drawn columns: column.responsive leaves a column out of narrower screens (one column always stays). */
  _screenCols(dataCols: ViewColumn[]): ViewColumn[] {
    const watch = dataCols.some((c) => c.responsive?.length);
    if (!watch || typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      this._unscreens?.();
      this._unscreens = null;
      return dataCols;
    }
    this._unscreens ??= subscribeScreens(() => this.requestUpdate());
    const screens = getScreens();
    const shown = dataCols.filter((c) => shownOnScreens(c.responsive, screens));
    return shown.length || !dataCols.length ? shown : dataCols.slice(0, 1);
  }

  /** Seeds the sorter / filters from defaultSortOrder / defaultFilteredValue when new columns arrive. */
  _seed(p: ElementProps<typeof EuiTable>, cols: ViewColumn[]): void {
    if (this._seeded === p.columns) return;
    const first = this._seeded === null;
    this._seeded = p.columns;
    if (!first && this._touched) return;
    const c = cols.find((col): col is ViewColumn & { defaultSortOrder: 'ascend' | 'descend' } => !!col.defaultSortOrder);
    this._sorter = c ? { columnKey: c._key, order: c.defaultSortOrder } : null;
    this._filters = Object.fromEntries(cols.filter((col) => col.defaultFilteredValue).map((col) => [col._key, col.defaultFilteredValue as unknown[]]));
  }

  _keyOf(p: ElementProps<typeof EuiTable>): (record: unknown) => string | number {
    const data = Array.isArray(p.dataSource) ? p.dataSource : [];
    const rowKey = p.rowKey;
    if (this._indexFor !== data) {
      this._indexFor = data;
      this._index = new Map(data.map((r, i) => [r, i]));
    }
    const index = this._index as Map<unknown, number>;
    // a row's key: rowKey(row), else its rowKey field, else its index in dataSource
    return (record) => (typeof rowKey === 'function' ? rowKey(record) : (((record as Record<string, unknown> | null | undefined)?.[rowKey] ?? index.get(record)) as string | number));
  }

  /** The selected row keys (controlled by rowSelection.selectedRowKeys, else kept here). */
  get selectedRowKeys(): (string | number)[] {
    const rs = this.prop('rowSelection');
    return rs?.selectedRowKeys ?? this._selected ?? rs?.defaultSelectedRowKeys ?? [];
  }

  set selectedRowKeys(keys: (string | number)[]) {
    this._selected = [...keys];
    this.requestUpdate();
  }

  // ---------- rendering

  override render(p: ElementProps<typeof EuiTable>): void {
    const part = this.parts(p);
    const texts = this.texts('Table', p.locale);
    const dataCols = this._cols(p);
    this._seed(p, dataCols);
    const cols = this._screenCols(dataCols);
    const data = Array.isArray(p.dataSource) ? p.dataSource : [];
    const getKey = this._keyOf(p);
    this._ticksBefore = this._ticks;
    this._ticks = new Map();

    // remember the focused control, so it can be focused again after the parts are rebuilt
    const active = document.activeElement as Keyed | null;
    const inside = !!active && this.contains(active);
    const focusKey = inside ? active?._euiKey : undefined;
    // virtual: the body row holding the focus stays drawn when it scrolls out
    const focusRow = inside && this._win ? ((active?.closest('tr[data-vkey]') as HTMLElement | null)?.dataset.vkey ?? null) : null;

    // --- data pipeline: filter -> sort -> page (as in React); a scroll of the virtual window keeps the rows
    const sorter = this._sorter;
    let rows: unknown[];
    // a render that only moves the virtual window: same rows in the same order (scroll anchoring may apply)
    const sameRows = !!(this._reuse && this._rowsMemo);
    if (this._reuse && this._rowsMemo) rows = this._rowsMemo;
    else {
      rows = data.filter((record) =>
        dataCols.every((c) => {
          const chosen = this._filters[c._key];
          if (chosen?.length && c.filters) {
            const test = typeof c.onFilter === 'function' ? c.onFilter : (v: unknown, r: unknown) => getValue(r, c.dataIndex) === v;
            if (!chosen.some((v) => test(v, record))) return false;
          }
          return true;
        })
      );
      const sortCol = sorter && dataCols.find((c) => c._key === sorter.columnKey);
      if (sortCol) {
        const cmp = typeof sortCol.sorter === 'function' ? sortCol.sorter : (a: unknown, b: unknown) => defaultCompare(getValue(a, sortCol.dataIndex), getValue(b, sortCol.dataIndex));
        const dir = sorter.order === 'descend' ? -1 : 1;
        rows = [...rows].sort((a, b) => dir * cmp(a, b));
      }
    }
    this._reuse = false;
    this._rowsMemo = rows;
    const pagination: TablePagination | null = p.pagination === false ? null : { ...(p.pagination && typeof p.pagination === 'object' ? p.pagination : {}) };
    const pageSize = pagination?.pageSize ?? pagination?.defaultPageSize ?? 10;
    const total = rows.length;
    const pageCount = Math.max(1, Math.ceil(total / pageSize));
    const current = Math.min(pagination?.current ?? this._page ?? pagination?.defaultCurrent ?? 1, pageCount);
    const pageData = pagination ? rows.slice((current - 1) * pageSize, current * pageSize) : rows;
    // what the body shows: rows, placeholders (first load), the error, "nothing matches the filters" or "no data"
    const errorValue = this._flag(p.error, 'error');
    const bodyState = tableBodyState({ loading: p.loading, error: errorValue, dataCount: data.length, shownCount: total, filtered: hasActiveFilters(this._filters) });

    // --- selection
    const rs = p.rowSelection && typeof p.rowSelection === 'object' ? p.rowSelection : null;
    const isRadio = rs?.type === 'radio';
    const selectedKeys = rs?.selectedRowKeys ?? this._selected ?? rs?.defaultSelectedRowKeys ?? [];
    const selectedSet = new Set(selectedKeys);
    const selectable = rs ? pageData.filter((r) => !rs.getCheckboxProps?.(r)?.disabled).map(getKey) : [];
    const selectedOnPage = selectable.filter((k) => selectedSet.has(k)).length;

    // --- expandable rows: expandedRowRender, or slot="expanded-{rowKey}"
    const ex = this._flag(p.expandable, 'expandable');
    const exp: TableExpandable | null = ex ? (typeof ex === 'object' ? ex : {}) : null;
    const expandedKeys = exp
      ? (exp.expandedRowKeys ?? (this._expanded ??= exp.defaultExpandAllRows ? data.filter((r) => exp.rowExpandable?.(r) ?? true).map(getKey) : [...(exp.defaultExpandedRowKeys ?? [])]))
      : [];
    const showExpand = !!exp && exp.showExpandColumn !== false;
    const canExpand = (record: unknown, key: string | number) =>
      !!exp && (exp.rowExpandable?.(record) ?? true) && (typeof exp.expandedRowRender === 'function' || this.hasSlotted(`expanded-${key}`));

    // --- resizable columns (as in React: the first resize locks every column's width)
    const rz = this._flag(p.resizable, 'resizable');
    const fit = !!(rz && typeof rz === 'object' && rz.fit);
    const canResize = (c: ViewColumn) => c.resizable ?? !!rz;
    // columnWidths (set by the app, e.g. saved per user) wins; the column being dragged follows the pointer
    const widthBase = p.columnWidths && typeof p.columnWidths === 'object' ? p.columnWidths : this._resized;
    const widthOf = (c: ViewColumn) => (this._dragKey === c._key ? this._resized[c._key] : undefined) ?? widthBase[c._key] ?? (fit ? undefined : this._frozen?.[c._key]) ?? c.width;
    const leadWidth = (rs ? ROW_ESTIMATE_CELL : 0) + (showExpand ? Number(exp?.columnWidth ?? ROW_ESTIMATE_CELL) || 0 : 0);
    const tableWidth = () => (this._frozen && !fit ? leadWidth + cols.reduce((sum, c) => sum + (Number(widthOf(c)) || 0), 0) : null);
    const detachedWidth = tableWidth();
    const detached = detachedWidth !== null;
    this._view = { cols, dataCols, rows, pageData, current, pageSize, getKey, data, pagination, tableWidth };

    // --- look, worked out once per render (resizable columns always get the column lines)
    const bordered = !!p.bordered || cols.some(canResize);
    const { cellBase, headBg } = tableLook({ size: p.size, bordered, variant: p.variant });
    const lead = (rs ? 1 : 0) + (showExpand ? 1 : 0);
    const expIndex = rs ? 1 : 0;
    const colFixed = cols.map((c) => (c.fixed === true || c.fixed === 'left' ? 'left' : c.fixed === 'right' ? 'right' : null));
    const leafFixed: ('left' | 'right' | null)[] = [...Array<'left' | null>(lead).fill(colFixed.includes('left') ? 'left' : null), ...colFixed];
    const hasFixed = leafFixed.some(Boolean);
    const lastLeft = leafFixed.lastIndexOf('left');
    const firstRight = leafFixed.indexOf('right');
    const widths = hasFixed ? this._widths : [];
    const fixedCell = (i: number, where: 'head' | 'body') => {
      const side = leafFixed[i];
      if (!side) return tableFixedCellLook({ side, part: where, headBg });
      let offset = 0;
      if (side === 'left') for (let j = 0; j < i; j++) offset += leafFixed[j] === 'left' ? (widths[j] ?? 0) : 0;
      else for (let j = i + 1; j < leafFixed.length; j++) offset += leafFixed[j] === 'right' ? (widths[j] ?? 0) : 0;
      const shadow = side === 'left' ? i === lastLeft && this._ping.left : i === firstRight && this._ping.right;
      return tableFixedCellLook({ side, part: where, headBg, offset, shadow });
    };
    const { classNames, styles } = p;
    const leadCell = (name: string, index: number, where: 'head' | 'body') => {
      const fx = fixedCell(index, where);
      const cellPart = where === 'head' ? 'header-cell' : 'cell';
      return {
        'data-slot': `table-${name}`,
        className: tw(cx(tableLeadCellClass(cellBase), fx.className), classNames?.[cellPart], classNames?.[name]) || undefined,
        style: styles?.[cellPart] || styles?.[name] ? { ...fx.style, ...styles?.[cellPart], ...styles?.[name] } : fx.style,
      };
    };

    // --- skeleton (made once)
    if (!this._root) {
      this._root = h('div');
      this._titleEl = h('div');
      this._container = h('div');
      this._scroll = h('div', { on: { scroll: () => this._onScroll() } });
      this._table = h('table');
      this._colgroup = h('colgroup');
      this._thead = h('thead');
      this._headRow = h('tr');
      this._tbody = h('tbody');
      this._loading = h('div');
      this._footerEl = h('div');
      this._nav = h('nav');
      this._tfoot = h('tfoot');
      this._summaryCell = h('td');
      this._thead.append(this._headRow);
      this._table.append(this._colgroup, this._thead, this._tbody);
      this._scroll.append(this._table);
      this._container.append(this._scroll);
      this.own(this._root);
      this.slotTarget('title', this._titleEl);
      this.slotTarget('footer', this._footerEl);
      this.slotTarget('summary', this._summaryCell);
    }
    const root = this._root;
    this.applyPart(root, part('root', TABLE_PARTS.root));

    // title
    const hasTitle = !!p.title || this.hasSlotted('title');
    if (hasTitle) {
      this.applyPart(this._titleEl, part('title', tableTitleClass({ bordered })));
      this._titleText?.remove();
      this._titleText = p.title ? this.mark(document.createTextNode(String(p.title))) : null;
      if (this._titleText) this._titleEl.prepend(this._titleText);
    }
    // footer: slot, text attribute, or footer(pageData)
    if (this._footerOwn) for (const n of this._footerOwn) n.parentNode?.removeChild(n);
    this._footerOwn = (typeof p.footer === 'function' ? content(p.footer(pageData)) : p.footer ? [String(p.footer)] : []).map((n) => this.mark(typeof n === 'string' ? document.createTextNode(n) : n));
    const hasFooter = this._footerOwn.length > 0 || this.hasSlotted('footer');
    if (hasFooter) {
      this.applyPart(this._footerEl, part('footer', tableFooterClass({ bordered })));
      this._footerEl.prepend(...this._footerOwn);
    }

    this.applyPart(this._container, part('container', tableContainerClass({ bordered, hasTitle, hasFooter })));
    // virtual scrolling: the body draws only the rows in view (see the body below)
    const vt = this._flag(p.virtual, 'virtual');
    const vopt = vt ? (typeof vt === 'object' ? vt : {}) : null;
    const scrollY = p.scrollConfig?.y ?? (vopt ? 480 : undefined);
    this.applyPart(this._scroll, part('scroll', TABLE_PARTS.scroll, scrollY ? { maxHeight: scrollY } : undefined));
    const minWidth = p.scrollConfig?.x === true ? 'max-content' : p.scrollConfig?.x;
    this.applyPart(this._table, part('table', tableClass({ detached }), { minWidth, ...(detached ? { width: detachedWidth, tableLayout: 'fixed' } : {}) }));
    setAttrs(this._table, { 'aria-label': p.label ?? null, 'aria-labelledby': p.labelledby ?? null, 'aria-busy': p.loading ? 'true' : null });

    // colgroup
    this._colgroup.replaceChildren(
      ...(rs ? [h('col', { style: { width: ROW_ESTIMATE_CELL } })] : []),
      ...(showExpand ? [h('col', { style: { width: exp?.columnWidth ?? ROW_ESTIMATE_CELL } })] : []),
      ...cols.map((c) => h('col', { style: { width: widthOf(c) } }))
    );

    // --- header
    this.applyPart(this._thead, part('thead', tableHeadClass(headBg)));
    this.applyPart(this._headRow, part('header-row'));
    const headCells: HTMLTableCellElement[] = [];
    if (rs) {
      const th = h('th');
      this.applyPart(th, leadCell('selection', 0, 'head'));
      if (!isRadio) {
        const box = this._choice('checkbox', {
          label: texts.selectAll,
          checked: selectable.length > 0 && selectedOnPage === selectable.length,
          indeterminate: selectedOnPage > 0 && selectedOnPage < selectable.length,
          key: 'select-all',
          onChange: () => {
            const pageSet = new Set(selectable);
            this._setSelection(selectedOnPage === selectable.length ? selectedKeys.filter((k) => !pageSet.has(k)) : [...new Set([...selectedKeys, ...selectable])]);
          },
        });
        th.append(box);
      }
      headCells.push(th);
    }
    if (showExpand) {
      const th = h('th', {}, content(exp?.columnTitle));
      this.applyPart(th, leadCell('expand', expIndex, 'head'));
      headCells.push(th);
    }
    const sorterPart = part('sorter', TABLE_PARTS.sorter);
    cols.forEach((c, ci) => {
      const fx = fixedCell(lead + ci, 'head');
      const order = sorter?.columnKey === c._key ? sorter.order : null;
      const th = h('th');
      const thPart = part('header-cell', tableHeaderCellClass({ cellBase, align: c.align, detached, fixedClass: fx.className, resizable: canResize(c) }), fx.style);
      if (c.className) thPart.className = tw(thPart.className, c.className);
      this.applyPart(th, thPart);
      setAttrs(th, { 'aria-sort': order ? (order === 'ascend' ? 'ascending' : 'descending') : null });
      const box = h('div', { className: tableHeaderContentClass(c.align) });
      if (c.sorter) {
        // the title says what the next click does (the third one removes the sort)
        const hint = order === 'ascend' ? texts.sortDescend : order === 'descend' ? texts.sortCancel : texts.sortAscend;
        const btn = h('button', { attrs: { type: 'button', title: hint }, on: { click: () => this._toggleSort(c) } }, [
          ...content(c.title),
          h('span', { className: TABLE_PARTS.sorterIcons, attrs: { 'aria-hidden': 'true' } }, [
            svgIcon(ChevronUp, { className: tableSortIconClass('up', order === 'ascend'), strokeWidth: 3 }),
            svgIcon(ChevronDown, { className: tableSortIconClass('down', order === 'descend'), strokeWidth: 3 }),
          ]),
        ]);
        this.applyPart(btn, sorterPart);
        (btn as Keyed)._euiKey = `sort:${c._key}`;
        box.append(btn);
      } else box.append(...content(c.title));
      if (Array.isArray(c.filters) && c.filters.length > 0) {
        const chosen = (this._filters[c._key] ?? []).length;
        const activeFilter = chosen > 0;
        const name = titleText(c);
        const fb = h('button', { attrs: { type: 'button', 'aria-label': name ? tableText(texts.filterColumn, name, chosen) : texts.filterTitle, 'aria-expanded': String(this._popup?.colKey === c._key), 'data-filter-for': c._key } }, [
          svgIcon(Filter, { className: tableFilterIconClass(activeFilter) }),
        ]);
        this.applyPart(fb, part('filter', tableFilterButtonClass(activeFilter)));
        fb.addEventListener('click', (e) => {
          e.stopPropagation();
          if (this._popup?.colKey === c._key) this._closePopup(true);
          else this._openFilter(c, fb, texts);
        });
        (fb as Keyed)._euiKey = `filter:${c._key}`;
        if (this._popup?.colKey === c._key) this._popup.button = fb;
        box.append(fb);
      }
      th.append(box);
      if (canResize(c)) {
        const w = Math.round(Number(widthOf(c)));
        const handle = h('span', {
          className: TABLE_PARTS.resizeHandle,
          attrs: {
            role: 'separator',
            'aria-orientation': 'vertical',
            'aria-label': `${texts.resizeColumn} ${typeof c.title === 'string' ? c.title : ''}`.trim(),
            'aria-valuenow': w || null,
            tabindex: 0,
            title: texts.resizeColumn,
          },
          on: {
            pointerdown: (e) => this._startResize(e as PointerEvent, c, handle),
            keydown: (e) => this._resizeKeys(e as KeyboardEvent, c, handle),
            dblclick: () => {
              const had = this._widthBase()[c._key] !== undefined;
              const { [c._key]: _drop, ...rest } = this._widthBase();
              delete this._resized[c._key];
              if (had) this._emitWidths(rest);
              this.requestUpdate();
            },
            click: (e) => e.stopPropagation(),
          },
        });
        (handle as Keyed)._euiKey = `resize:${c._key}`;
        th.append(handle);
      }
      headCells.push(th);
    });
    this._headRow.replaceChildren(...headCells);

    // --- body
    // summary rows: the summary prop (cells per column) and / or slot="summary" (one full-width cell)
    const sumRaw = typeof p.summary === 'function' ? p.summary(pageData) : p.summary;
    const sumRows = (Array.isArray(sumRaw) && sumRaw.length ? (Array.isArray(sumRaw[0]) ? sumRaw : [sumRaw]) : []) as TableSummaryCell[][];
    const hasSumSlot = this.hasSlotted('summary');
    const hasSummary = sumRows.length > 0 || hasSumSlot;
    this.applyPart(this._tbody, part('tbody', tableBodyClass({ bordered, hasSummary })));
    const colCount = cols.length + lead;
    const used = new Set<string>();
    const trs: HTMLElement[] = [];
    let win: VirtualWindow | null = null;
    let rowCount: number | null = null;
    /** virtual: px the scroll position moves so the rows in view stay put (scroll anchoring) */
    let anchorShift = 0;
    if (bodyState === 'skeleton') {
      for (let r = 0; r < skeletonRowCount(pagination ? pageSize : false); r++) {
        const cells: HTMLElement[] = lead ? [h('td', { className: cellBase, attrs: { colspan: lead } })] : [];
        cols.forEach((c, ci) => {
          const bar = h('span', { className: TABLE_PARTS.skeletonBar });
          setStyle(bar, { width: skeletonWidth(r, ci), marginLeft: c.align === 'right' || c.align === 'center' ? 'auto' : null, marginRight: c.align === 'center' ? 'auto' : null });
          cells.push(h('td', { className: tableBodyCellClass({ cellBase, align: c.align, detached }) }, [bar]));
        });
        const tr = h('tr', { attrs: { 'aria-hidden': 'true' } }, cells);
        this.applyPart(tr, part('skeleton'));
        trs.push(tr);
      }
    } else if (bodyState === 'error') {
      const td = h('td', { attrs: { colspan: colCount } }, [this._errorState(texts, p.error)]);
      this.applyPart(td, part('error', TABLE_PARTS.empty));
      trs.push(h('tr', {}, [td]));
    } else if (bodyState === 'noResults') {
      const clear = h('button', { className: buttonLook({ size: 'small' }).className, attrs: { type: 'button' }, on: { click: () => this._clearFilters() } }, [
        svgIcon(FilterX),
        h('span', { text: texts.clearFilters }),
      ]);
      (clear as Keyed)._euiKey = 'clear-filters';
      const td = h('td', { attrs: { colspan: colCount } }, [this._empty(texts.noResults, SearchX, clear)]);
      this.applyPart(td, part('empty', TABLE_PARTS.empty));
      trs.push(h('tr', {}, [td]));
    } else if (bodyState === 'empty') {
      const td = h('td', { attrs: { colspan: colCount } }, [this._empty(texts.emptyText)]);
      this.applyPart(td, part('empty', TABLE_PARTS.empty));
      trs.push(h('tr', {}, [td]));
    } else {
      const bodyCells = cols.map((c, ci) => {
        const fx = fixedCell(lead + ci, 'body');
        const cp = part('cell', tableBodyCellClass({ cellBase, align: c.align, ellipsis: c.ellipsis, detached, fixedClass: fx.className }), fx.style);
        return { className: c.className ? tw(cp.className ?? '', c.className) : (cp.className ?? ''), style: cp.style };
      });
      const selBody = rs ? leadCell('selection', 0, 'body') : null;
      const expBody = showExpand ? leadCell('expand', expIndex, 'body') : null;
      const expandedRow = part('expanded-row');
      const expandedCell = part('expanded-cell', cx(cellBase, TABLE_PARTS.expandedCell));
      const rowCls: Record<string, string> = {};
      const rowClassOf = (selected: boolean, stripe: boolean, clickable: boolean) => {
        const k = `${+selected}${+stripe}${+clickable}`;
        return (rowCls[k] ??= part('row', tableRowClass({ selected, stripe, clickable })).className ?? '');
      };
      const rowStyle = styles?.row;
      const expandedSet = new Set(expandedKeys);
      // clickable rows act as buttons: one is in the Tab order (the last one focused, else the first)
      const isClickable = (record: unknown, i: number, key: string | number) =>
        !!p.clickableRows || !!(typeof p.onRow === 'function' && p.onRow(record, i)?.onClick) || (!!exp?.expandRowByClick && canExpand(record, key));
      let tabKey: string | number | null = null;
      if (p.clickableRows || typeof p.onRow === 'function' || exp?.expandRowByClick) {
        let first: string | number | null = null;
        for (let n = 0; n < pageData.length; n++) {
          const key = getKey(pageData[n]);
          const focused = key === this._focusRow;
          if ((focused || first === null) && isClickable(pageData[n], n, key)) {
            if (focused) {
              tabKey = key;
              break;
            }
            first = key;
            if (this._focusRow === null || this._focusRow === undefined) break;
          }
        }
        tabKey ??= first;
      }
      const buildRow = (record: unknown, i: number, key: string | number): HTMLElement => {
        const selected = selectedSet.has(key);
        const rowProps: TableRowProps = (typeof p.onRow === 'function' && p.onRow(record, i)) || {};
        const rowClass = typeof p.rowClassName === 'function' ? p.rowClassName(record, i) : p.rowClassName;
        const expandableRow = canExpand(record, key);
        const expanded = expandableRow && expandedSet.has(key);
        const byClick = expandableRow && !!exp?.expandRowByClick;
        const clickable = !!p.clickableRows || !!rowProps.onClick || byClick;
        const toggle = () => exp && this._toggleExpand(exp, record, key);
        const tr = h('tr', {
          className: cx(rowClassOf(selected, !!p.striped && i % 2 === 1, clickable), rowClass, rowProps.className),
          attrs: {
            'data-slot': 'table-row',
            'aria-selected': rs ? String(selected) : null,
            'data-row-nav': clickable ? '' : null,
            tabindex: clickable ? (key === tabKey ? 0 : -1) : null,
          },
          style: rowStyle && rowProps.style ? { ...rowStyle, ...rowProps.style } : (rowProps.style ?? rowStyle),
        });
        if (clickable) {
          (tr as Keyed)._euiKey = `row:${String(key)}`;
          tr.addEventListener('keydown', (e) => this._rowKeys(e));
          tr.addEventListener('focus', (e) => e.target === tr && this._rowFocused(tr, key));
        }
        tr.addEventListener('click', (e) => {
          rowProps.onClick?.(e);
          if (byClick) toggle();
          this.emit('row-click', { record, index: i, event: e } satisfies TableRowClickDetail);
        });
        if (rowProps.onDoubleClick) tr.addEventListener('dblclick', rowProps.onDoubleClick);
        if (rs && selBody) {
          const td = h('td');
          this.applyPart(td, selBody);
          const boxProps = rs.getCheckboxProps?.(record);
          const disabled = !!boxProps?.disabled;
          const reason = disabled ? boxProps?.disabledReason : undefined;
          if (reason) td.title = reason;
          const name = typeof rs.getRowLabel === 'function' ? rs.getRowLabel(record) : rowLabel(record, cols);
          td.append(
            this._choice(isRadio ? 'radio' : 'checkbox', {
              label: name ? tableText(texts.selectRowNamed, name) : texts.selectRow,
              title: reason,
              checked: selected,
              disabled,
              key: `select:${String(key)}`,
              onChange: () => this._setSelection(isRadio ? [key] : selectedSet.has(key) ? selectedKeys.filter((k) => k !== key) : [...selectedKeys, key]),
            })
          );
          tr.append(td);
        }
        if (expBody) {
          const td = h('td');
          this.applyPart(td, expBody);
          if (expandableRow) {
            const b = h('button', {
              className: TABLE_PARTS.expandIcon,
              attrs: { type: 'button', 'aria-label': expanded ? texts.collapse : texts.expand, 'aria-expanded': String(expanded) },
              on: {
                click: (e) => {
                  e.stopPropagation();
                  toggle();
                },
              },
            }, [svgIcon(expanded ? Minus : Plus, { className: 'size-3', strokeWidth: 2.5 })]);
            (b as Keyed)._euiKey = `expand:${String(key)}`;
            td.append(b);
          }
          tr.append(td);
        }
        cols.forEach((c, ci) => {
          const own = typeof c.onCell === 'function' ? c.onCell(record, i) : undefined;
          if (own && (own.colSpan === 0 || own.rowSpan === 0)) return;
          const bc = bodyCells[ci];
          // slot="cell-{rowKey}-{columnKey}" replaces the value
          const slotName = `cell-${String(key)}-${c._key}`;
          const slotted = this.hasSlotted(slotName);
          const shown = slotted ? null : typeof c.render === 'function' ? c.render(getValue(record, c.dataIndex), record, i) : getValue(record, c.dataIndex);
          const td = h(
            'td',
            {
              className: own?.className ? tw(bc.className, own.className) : bc.className,
              attrs: {
                'data-slot': 'table-cell',
                title: c.ellipsis && !slotted && (shown === null || typeof shown !== 'object') ? String(shown ?? '') : null,
                colspan: own?.colSpan ?? null,
                rowspan: own?.rowSpan ?? null,
              },
              style: own?.style ? { ...bc.style, ...own.style } : bc.style,
            },
            slotted ? [this._slotHost(slotName, used)] : content(shown)
          );
          tr.append(td);
        });
        return tr;
      };
      const buildExpanded = (record: unknown, i: number, key: string | number): HTMLElement => {
        const slotName = `expanded-${String(key)}`;
        const kids = typeof exp?.expandedRowRender === 'function' ? content(exp.expandedRowRender(record, i, 0, true)) : [this._slotHost(slotName, used)];
        const td = h('td', { attrs: { colspan: colCount } }, kids);
        this.applyPart(td, expandedCell);
        const row = h('tr', {}, [td]);
        this.applyPart(row, expandedRow);
        return row;
      };
      // body items: each row, and the expanded row under it
      const items: BodyItem[] = [];
      pageData.forEach((record, index) => {
        const key = getKey(record);
        items.push({ record, index, key, expanded: false });
        if (exp && expandedSet.has(key) && canExpand(record, key)) items.push({ record, index, key, expanded: true });
      });
      const build = (n: number) => {
        const it = items[n];
        const tr = it.expanded ? buildExpanded(it.record, it.index, it.key) : buildRow(it.record, it.index, it.key);
        if (vopt) setAttrs(tr, { 'data-vkey': vkeyOf(it), 'aria-rowindex': n + 2 });
        return tr;
      };
      if (!vopt) for (let n = 0; n < items.length; n++) trs.push(build(n));
      else {
        this._rowNav = { items, clickable: (it) => !it.expanded && isClickable(it.record, it.index, it.key) };
        // virtual: the rows in view (plus overscan), spacer rows for the others (React's window logic, from core)
        const fresh = this._heightsFor !== data;
        if (fresh) {
          this._heights.clear();
          this._heightsFor = data;
        }
        const guess = vopt.rowHeight ?? averageHeight(this._heights, ROW_HEIGHT[p.size] ?? 47);
        const offsets = buildOffsets(items.map((it) => this._heights.get(vkeyOf(it)) ?? guess));
        const overscan = vopt.overscan ?? 8;
        const height = Number.parseFloat(String(scrollY)) || 480;
        const view = this._viewport(height);
        // scroll anchoring: rows measured taller / shorter than assumed (or a new guess) above the
        // first row in view would move it; the scroll position moves with them instead
        const prev = this._win;
        if (sameRows && !fresh && prev && prev.offsets.length === offsets.length && view.top > 0) {
          const first = indexAt(prev.offsets, view.top);
          const delta = offsets[first] - prev.offsets[first];
          if (Math.abs(delta) >= 1) {
            anchorShift = delta;
            view.top += delta;
          }
        }
        const { start, end } = visibleRange(offsets, view.top, view.height, overscan);
        win = { offsets, start, end, overscan, height, guess };
        const show: number[] = [];
        for (let n = start; n < end; n++) show.push(n);
        const pinned = focusRow ? items.findIndex((it) => vkeyOf(it) === focusRow) : -1;
        if (pinned >= 0 && (pinned < start || pinned >= end)) show.splice(pinned < start ? 0 : show.length, 0, pinned);
        let at = 0;
        const gap = (to: number) => {
          const px = offsets[to] - offsets[at];
          if (px > 0) trs.push(h('tr', { attrs: { 'aria-hidden': 'true' } }, [h('td', { attrs: { colspan: colCount }, style: { height: px, padding: 0, border: 0 } })]));
        };
        for (const n of show) {
          gap(n);
          trs.push(build(n));
          at = n + 1;
        }
        gap(items.length);
        rowCount = items.length + 1;
        // the row in the Tab order is scrolled out: Tab goes to the first clickable row in view
        if (tabKey !== null && !trs.some((tr) => tr.getAttribute('tabindex') === '0')) {
          const from = indexAt(offsets, Math.max(0, view.top + (this._thead.offsetHeight || 0))); // below the header
          const n = show.find((k) => k >= from && this._rowNav?.clickable(items[k]));
          if (n !== undefined) trs.find((tr) => tr.dataset.vkey === vkeyOf(items[n]))?.setAttribute('tabindex', '0');
        }
      }
    }
    this._win = win;
    this._tbody.replaceChildren(...trs);
    if (anchorShift) this._scroll.scrollTop += anchorShift;
    setAttrs(this._table, { 'aria-rowcount': rowCount });
    setAttrs(this._headRow, { 'aria-rowindex': win ? 1 : null });
    // slotted cells / expanded rows not on this page wait out of the page
    for (const name of this._hosts.keys()) {
      if (used.has(name)) continue;
      this._hosts.delete(name);
      this.slotTarget(name, null);
    }

    if (hasSummary) {
      const sumBase = cx(cellBase, 'bg-page font-semibold dark:bg-page-dark');
      const sumTrs = sumRows.map((cells) =>
        h(
          'tr',
          {},
          cells.map((cell) => {
            const o = cell && typeof cell === 'object' && !(cell instanceof Node) ? cell : { content: cell };
            return h('td', { className: tw(cx(sumBase, TABLE_ALIGN[o.align ?? 'left']), o.className), attrs: { colspan: o.colSpan ?? null, rowspan: o.rowSpan ?? null } }, content(o.content));
          })
        )
      );
      if (hasSumSlot) {
        this._summaryCell.className = sumBase;
        this._summaryCell.colSpan = colCount;
        sumTrs.push(h('tr', {}, [this._summaryCell]));
      }
      this.applyPart(this._tfoot, part('summary'));
      this._tfoot.replaceChildren(...sumTrs);
      if (this._tfoot.parentNode !== this._table) this._table.append(this._tfoot);
    } else if (this._tfoot.parentNode) this._tfoot.remove();

    // --- loading overlay (the placeholder rows stand in for it while there are no rows yet)
    const overlay = p.loading && bodyState !== 'skeleton';
    // one live region: "Loading data" while placeholder rows show, the result count after a filter change
    this._busy ??= h('span', { className: TABLE_PARTS.srOnly, attrs: { role: 'status' } });
    if (bodyState === 'skeleton') this._busy.textContent = texts.loading;
    else if (this._announce) this._busy.textContent = tableText(texts.resultCount, total);
    else if (this._busy.textContent === texts.loading) this._busy.textContent = '';
    this._announce = false;
    if (this._busy.parentNode !== this._container) this._container.append(this._busy);
    if (overlay) {
      if (!this._loading.firstChild) this._loading.append(this._spinner());
      this.applyPart(this._loading, part('loading', TABLE_PARTS.loading));
      const spin = this._loading.querySelector<HTMLElement>('[role="status"]');
      spin?.setAttribute('aria-label', this.texts('Spin').loading);
    }

    // --- pager
    const showPager = !!pagination && !(pagination.hideOnSinglePage && pageCount <= 1);
    if (showPager && pagination) this._renderPager(pagination, { current, pageSize, total, pageCount, texts, rootCls: tw(part.cls('pagination', TABLE_PARTS.pagination), pagination.className), rootStyle: part.sty('pagination', pagination.style) });

    // --- active filters as removable tags, with their count and "Clear all filters"
    const tagList = p.filterTags !== false ? activeFilterList(dataCols, this._filters, {}, texts, false) : [];
    if (tagList.length) {
      this._tagsEl ??= h('div');
      this.applyPart(this._tagsEl, part('filter-tags', TABLE_PARTS.filterTags));
      const tagKids: HTMLElement[] = [h('span', { className: TABLE_PARTS.filterTagsCount, text: tableText(texts.activeFilters, tagList.length) })];
      tagList.forEach((f, n) => {
        const label = `${f.title}: ${f.text}`;
        const remove = h('button', {
          className: TABLE_PARTS.filterTagRemove,
          attrs: { type: 'button', 'aria-label': tableText(texts.removeFilter, label) },
          on: { click: () => this._removeFilter(n, f.key) },
        }, [svgIcon(X)]);
        (remove as Keyed)._euiKey = `tag:${f.key}`;
        tagKids.push(h('span', { className: TABLE_PARTS.filterTag }, [h('span', { className: TABLE_PARTS.filterTagText, attrs: { title: label }, text: label }), remove]));
      });
      const clearAll = h('button', { className: TABLE_PARTS.filterTagsClear, attrs: { type: 'button' }, text: texts.clearAllFilters, on: { click: () => this._clearAllFilters() } });
      (clearAll as Keyed)._euiKey = 'clear-all-filters';
      tagKids.push(clearAll);
      this._tagsEl.replaceChildren(...tagKids);
    }
    const tagsEl = tagList.length ? (this._tagsEl ?? null) : null;

    // --- parts in order
    const kids = [hasTitle ? this._titleEl : null, tagsEl, this._container, hasFooter ? this._footerEl : null, showPager ? this._nav : null].filter((k): k is HTMLElement => !!k);
    for (const n of [this._titleEl, this._tagsEl, this._footerEl, this._nav]) if (n && !kids.includes(n) && n.parentNode === root) root.removeChild(n);
    kids.forEach((k, i) => {
      if (root.childNodes[i] !== k) root.insertBefore(k, root.childNodes[i] ?? null);
    });
    if (overlay && this._loading.parentNode !== this._container) this._container.append(this._loading);
    if (!overlay && this._loading.parentNode) this._loading.remove();

    // focus back on the rebuilt control
    // (preventScroll: a focused row kept drawn while scrolled out must not pull the view back)
    if (focusKey) {
      const again = [...root.querySelectorAll<HTMLElement>('button, input, [role="separator"], tr[data-row-nav]')].find((el) => (el as Keyed)._euiKey === focusKey);
      again?.focus({ preventScroll: true });
    } else if (inside && active && active !== document.activeElement && active.isConnected && this.contains(active)) {
      // slotted content moved into a rebuilt cell
      (active as unknown as HTMLElement).focus?.({ preventScroll: true });
    }

    // a removed filter tag: the focus goes to the next tag, else the column's filter button
    const want = this._refocus;
    if (want) {
      this._refocus = null;
      const buttons = tagsEl ? [...tagsEl.querySelectorAll<HTMLElement>('button')] : [];
      const filterButtons = [...root.querySelectorAll<HTMLElement>('[data-filter-for]')];
      const target = buttons[Math.min(want.index, buttons.length - 1)] ?? filterButtons.find((b) => b.dataset.filterFor === want.columnKey) ?? filterButtons[0];
      target?.focus();
    }

    // virtual: measure the rows just drawn, follow the viewport
    if (win) {
      this._measureRows(win);
      if (!this._vro && typeof ResizeObserver !== 'undefined') {
        this._vro = new ResizeObserver(() => this._checkWindow());
        this._vro.observe(this._scroll);
      }
    }

    // the popup's filter list follows the column (closed when its column went away)
    if (this._popup && !cols.some((c) => c._key === this._popup?.colKey)) this._closePopup(false);

    // fixed columns: measure the header cells for the sticky offsets
    if (hasFixed) this._watchSize();
    if (hasFixed) this._measure();
  }

  /**
   * The library's checkbox / radio box (same look as Checkbox and Radio). The boxes are built again on every render,
   * so a check that is new since the last one gets the class that still draws it.
   */
  _choice(type: 'checkbox' | 'radio', { label, title, checked, indeterminate = false, disabled = false, key, onChange }: ChoiceOptions): HTMLSpanElement {
    const input = h('input', { className: choiceInputClass(type), attrs: { type, 'aria-label': label, title: title || null, disabled } });
    input.checked = checked;
    input.indeterminate = indeterminate;
    (input as Keyed)._euiKey = key;
    input.addEventListener('click', (e) => e.stopPropagation());
    input.addEventListener('change', onChange);
    let fresh = false;
    if (type === 'checkbox' && key) {
      const before = this._ticksBefore.get(key);
      const on = checked && !indeterminate;
      const since = !on ? false : before === false ? performance.now() : (before ?? 0);
      // the app's own update often renders once more right away: still new then
      fresh = since !== false && since > 0 && performance.now() - since < 50;
      this._ticks.set(key, since);
    }
    const marks =
      type === 'radio'
        ? [h('span', { className: CHOICE_PARTS.dot, attrs: { 'aria-hidden': 'true' } })]
        : [svgIcon(Check, { className: cx(CHOICE_PARTS.check, fresh && CHOICE_PARTS.checkStart), strokeWidth: 3.5 }), svgIcon(Minus, { className: CHOICE_PARTS.dash, strokeWidth: 3.5 })];
    return h('span', { className: cx(CHOICE_PARTS.wrapper, 'align-middle', disabled && 'opacity-40') }, [input, ...marks]);
  }

  /** The small empty picture + text (the Empty look with the simple image), optionally with an action below. */
  _empty(text: string, icon: IconShapes = Inbox, action?: HTMLElement): HTMLDivElement {
    const look = emptyLook(true);
    const img = EMPTY_IMAGES.simple;
    return h('div', { className: look.root, attrs: { 'data-slot': 'empty' } }, [
      h('div', { className: look.image, attrs: { 'data-slot': 'empty-image' } }, [
        h('span', { className: img.tile, attrs: { 'aria-hidden': 'true' } }, [svgIcon(icon, { className: img.icon, strokeWidth: img.strokeWidth })]),
      ]),
      h('div', { className: look.description, attrs: { 'data-slot': 'empty-description' }, text }),
      action ? h('div', { className: look.footer, attrs: { 'data-slot': 'empty-footer' } }, [action]) : null,
    ]);
  }

  /** The "could not load" state: icon tile, title, the reason (when error is text) and the Reload button. */
  _errorState(texts: ComponentTextsMap['Table'], error: unknown): HTMLDivElement {
    const reload = h('button', { className: cx(buttonLook({ size: 'small' }).className, 'mt-1'), attrs: { type: 'button' }, on: { click: () => this.emit('retry', {}) } }, [
      svgIcon(RotateCw),
      h('span', { text: texts.retry }),
    ]);
    (reload as Keyed)._euiKey = 'retry';
    return h('div', { className: TABLE_PARTS.error, attrs: { role: 'alert' } }, [
      h('span', { className: TABLE_PARTS.errorImage, attrs: { 'aria-hidden': 'true' } }, [svgIcon(CircleAlert)]),
      h('span', { className: TABLE_PARTS.errorTitle, text: texts.loadError }),
      typeof error === 'string' && error ? h('span', { className: TABLE_PARTS.errorText, text: error }) : null,
      reload,
    ]);
  }

  /** "Clear filters" of the no-results state: every column filter, back to page 1. */
  _clearFilters(): void {
    this._filters = {};
    this._touched = true;
    this._announce = true;
    const v = this._view;
    if (v && v.current !== 1) v.pagination?.onChange?.(1, v.pageSize);
    this._page = 1;
    this._emitChange({ filters: {}, current: 1 });
    this.requestUpdate();
  }

  /** The loading ring (the Spin look). */
  _spinner(): HTMLDivElement {
    const look = spinLook();
    const ring = svgIcon(SPIN_RING, { className: look.ring });
    ring.setAttribute('data-slot', 'spin-indicator');
    return h('div', { className: 'inline-flex', attrs: { 'data-slot': 'spin' } }, [
      h('div', { className: look.status, attrs: { role: 'status' } }, [ring]),
    ]);
  }

  /**
   * The pager under the table (same look and parts as Pagination).
   */
  _renderPager(pg: TablePagination, { current, pageSize, total, pageCount, texts, rootCls, rootStyle }: PagerOptions): void {
    const nav = this._nav;
    const t = { ...this.texts('Pagination'), itemsPerPage: texts.itemsPerPage, prevPage: texts.prevPage, nextPage: texts.nextPage, ...pg.locale };
    const slot = slots('pagination', { className: rootCls, style: rootStyle, classNames: pg.classNames, styles: pg.styles });
    const look = paginationLook({ size: pg.size, variant: pg.variant });
    const disabled = !!pg.disabled;
    const root = slot('root', paginationRootClass({ align: pg.align, disabled }));
    this.applyPart(nav, root);
    nav.setAttribute('aria-label', 'Pagination');
    const go = (page: number) => this._changePage(Math.min(Math.max(1, page), pageCount), pageSize);
    const button = (name: string, base: string, label: string, off: boolean, onClick: () => void, kids: Child[], key: string) => {
      const b = h('button', { attrs: { type: 'button', 'aria-label': label || null, disabled: off }, on: { click: onClick } }, kids);
      this.applyPart(b, slot(name, base));
      (b as Keyed)._euiKey = key;
      return b;
    };
    const kids: Node[] = [];
    // "1–10 of 125" by default; showTotal: false hides it
    const showTotal =
      pg.showTotal === false
        ? null
        : typeof pg.showTotal === 'function'
          ? pg.showTotal
          : total > 0
            ? (all: number, [a, b]: [number, number]) => tableText(texts.rangeTotal, a, b, all)
            : null;
    if (showTotal) {
      const [from, to] = pageRange(current, pageSize, total);
      const span = h('span', {}, content(showTotal(total, [from, to])));
      this.applyPart(span, slot('total', PAGINATION_PARTS.total));
      kids.push(span);
    }
    const arrow = (shape: IconShapes) => svgIcon(shape, { className: PAGINATION_PARTS.arrow });
    const prev = button('prev', look.prev, t.prevPage, disabled || current <= 1, () => go(current - 1), look.minimal ? [arrow(ChevronLeft), t.prevText] : [arrow(ChevronLeft)], 'prev');
    const next = button('next', look.next, t.nextPage, disabled || current >= pageCount, () => go(current + 1), look.minimal ? [t.nextText, arrow(ChevronRight)] : [arrow(ChevronRight)], 'next');
    kids.push(prev);
    if (look.minimal) {
      const of = h('span', { attrs: { 'aria-live': 'polite' }, text: typeof t.pageOf === 'function' ? t.pageOf(current, pageCount) : `${current} / ${pageCount}` });
      this.applyPart(of, slot('page-of', PAGINATION_PARTS.pageOf));
      kids.push(of);
    } else {
      const active = slot('item', look.active);
      if (pg.classNames?.['item-active']) active.className = tw(active.className ?? '', pg.classNames['item-active']);
      if (pg.styles?.['item-active']) active.style = { ...active.style, ...pg.styles['item-active'] };
      for (const item of pageItems(current, pageCount)) {
        if (typeof item === 'number') {
          const b = h('button', { attrs: { type: 'button', 'aria-current': item === current ? 'page' : null, disabled }, on: { click: () => go(item) }, text: String(item) });
          this.applyPart(b, item === current ? active : slot('item', look.button));
          (b as Keyed)._euiKey = `page:${item}`;
          kids.push(b);
        } else {
          const back = item === 'prev-more';
          const label = back ? t.prev5 : t.next5;
          const b = button('jump', look.button, label, disabled, () => go(current + (back ? -5 : 5)), [h('span', { className: PAGINATION_PARTS.jumpDots, text: '•••' }), svgIcon(back ? ChevronsLeft : ChevronsRight, { className: PAGINATION_PARTS.jumpIcon })], item);
          b.className = cx('group/jump', b.className);
          b.setAttribute('title', label);
          kids.push(b);
        }
      }
    }
    kids.push(next);
    nav.replaceChildren(...kids);
  }

  // ---------- actions

  _emitChange(next: { current?: number; pageSize?: number; filters?: Record<string, unknown[]>; sorter?: SortState | null }): void {
    const v = this._view;
    if (!v) return;
    const s = next.sorter !== undefined ? next.sorter : this._sorter;
    const col = s && v.dataCols.find((c) => c._key === s.columnKey);
    const detail: TableChangeDetail = {
      pagination: { current: next.current ?? v.current, pageSize: next.pageSize ?? v.pageSize },
      filters: next.filters ?? this._filters,
      sorter: s ? { column: col as ViewColumn | undefined, columnKey: s.columnKey, field: col?.dataIndex, order: s.order } : {},
    };
    this.emit('change', detail);
  }

  _changePage(page: number, size: number): void {
    if (page === this._view?.current) return;
    this._page = page;
    this._view?.pagination?.onChange?.(page, size);
    this._emitChange({ current: page, pageSize: size });
    this.requestUpdate();
  }

  _toggleSort(col: ViewColumn): void {
    const s = this._sorter;
    const order = s?.columnKey !== col._key ? 'ascend' : s.order === 'ascend' ? 'descend' : null;
    this._sorter = order ? { columnKey: col._key, order } : null;
    this._touched = true;
    this._emitChange({ sorter: this._sorter });
    this.requestUpdate();
  }

  _confirmFilter(col: ViewColumn, values: unknown[]): void {
    this._filters = { ...this._filters, [col._key]: values };
    this._touched = true;
    this._announce = true;
    const v = this._view;
    if (v && v.current !== 1) v.pagination?.onChange?.(1, v.pageSize);
    this._page = 1;
    this._emitChange({ filters: this._filters, current: 1 });
    this.requestUpdate();
  }

  /** The × of filter tag number `index` (column `key`). */
  _removeFilter(index: number, key: string): void {
    const col = this._view?.dataCols.find((c) => c._key === key);
    if (!col) return;
    this._refocus = { index, columnKey: key };
    this._confirmFilter(col, []);
  }

  /** "Clear all filters" of the filter tags. */
  _clearAllFilters(): void {
    this._refocus = { index: Infinity, columnKey: null };
    this._clearFilters();
  }

  // ---------- clickable rows

  /** Enter / Space click the row; arrows / Home / End move to another clickable row. */
  _rowKeys(e: KeyboardEvent): void {
    const tr = e.currentTarget as HTMLElement;
    if (e.defaultPrevented || e.target !== tr) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      tr.click();
      return;
    }
    if (this._win) {
      void this._moveRow(e, tr.dataset.vkey);
      return;
    }
    const rows = [...(tr.parentElement?.children ?? [])].filter((el): el is HTMLElement => el instanceof HTMLElement && el.hasAttribute('data-row-nav'));
    const at = rows.indexOf(tr);
    const to = e.key === 'ArrowDown' ? at + 1 : e.key === 'ArrowUp' ? at - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? rows.length - 1 : -1;
    if (to < 0 || to >= rows.length || to === at) return;
    e.preventDefault();
    rows[to].focus();
  }

  /**
   * virtual: arrows / Home / End look through every row, also the ones not drawn; the target is scrolled into
   * view first and takes the focus once it is drawn.
   */
  async _moveRow(e: KeyboardEvent, from: string | undefined): Promise<void> {
    const w = this._win;
    const nav = this._rowNav;
    const el = this._scroll;
    const step = e.key === 'ArrowDown' || e.key === 'Home' ? 1 : e.key === 'ArrowUp' || e.key === 'End' ? -1 : 0;
    if (!w || !nav || !step) return;
    const at = nav.items.findIndex((it) => vkeyOf(it) === from);
    if (at < 0) return;
    const last = nav.items.length - 1;
    let to = e.key === 'Home' ? 0 : e.key === 'End' ? last : at + step;
    while (to >= 0 && to <= last && !nav.clickable(nav.items[to])) to += step;
    if (to < 0 || to > last || to === at) return;
    e.preventDefault();
    // under the header, which stays in place over the rows
    const top = w.offsets[to];
    const bottom = w.offsets[to + 1] + (this._thead.offsetHeight || 0) - (el.clientHeight || w.height);
    if (el.scrollTop > top) el.scrollTop = top;
    else if (el.scrollTop < bottom) el.scrollTop = bottom;
    this._checkWindow();
    await this.updateComplete;
    const want = vkeyOf(nav.items[to]);
    for (const row of this._tbody.children as HTMLCollectionOf<HTMLElement>) if (row.dataset.vkey === want) row.focus({ preventScroll: true });
  }

  /** The focused row becomes the one in the Tab order. */
  _rowFocused(tr: HTMLElement, key: string | number): void {
    this._focusRow = key;
    for (const row of tr.parentElement?.children ?? []) if (row.hasAttribute('data-row-nav')) row.setAttribute('tabindex', row === tr ? '0' : '-1');
  }

  _setSelection(keys: (string | number)[]): void {
    const rs = this.prop('rowSelection');
    if (rs?.selectedRowKeys === undefined) this._selected = keys;
    const v = this._view;
    const wanted = new Set(keys);
    const rows = v ? v.data.filter((r) => wanted.has(v.getKey(r))) : [];
    rs?.onChange?.(keys, rows);
    const detail: TableSelectionDetail = { selectedRowKeys: keys, selectedRows: rows };
    this.emit('selection-change', detail);
    this.requestUpdate();
  }

  _toggleExpand(exp: TableExpandable, record: unknown, key: string | number): void {
    const keys = exp.expandedRowKeys ?? this._expanded ?? [];
    const expanded = !keys.includes(key);
    const next = expanded ? [...keys, key] : keys.filter((k) => k !== key);
    if (exp.expandedRowKeys === undefined) this._expanded = next;
    exp.onExpand?.(expanded, record);
    exp.onExpandedRowsChange?.(next);
    this.emit('expand', { expanded, record, expandedRowKeys: next } satisfies TableExpandDetail);
    this.requestUpdate();
  }

  // ---------- resizable columns

  /** The first resize locks every column at its current width (the others then keep theirs). */
  _freeze(): void {
    const v = this._view;
    if (this._frozen || !v || (this.resizable && typeof this.resizable === 'object' && this.resizable.fit)) return;
    const cells = [...this._headRow.children].slice(this._headRow.children.length - v.cols.length);
    this._frozen = Object.fromEntries(v.cols.map((c, i) => [c._key, Math.round(cells[i]?.getBoundingClientRect().width ?? 0)]));
  }

  _setWidth(c: ViewColumn, w: number): number {
    const width = Math.max(c.minWidth ?? 48, Math.round(w));
    this._resized[c._key] = width;
    return width;
  }

  _emitResize(c: ViewColumn, width: number): void {
    const { _key, ...column } = c;
    this.emit('column-resize', { column, width } satisfies TableColumnResizeDetail);
    this._emitWidths({ ...this._widthBase(), [_key]: width });
  }

  /** The widths the table follows: columnWidths when the app sets it, else the ones resized here. */
  _widthBase(): Record<string, number> {
    const given = this.prop('columnWidths');
    return given && typeof given === 'object' ? given : this._resized;
  }

  _emitWidths(columnWidths: Record<string, number>): void {
    this.emit('column-widths-change', { columnWidths } satisfies TableColumnWidthsDetail);
  }

  _startResize(e: PointerEvent, c: ViewColumn, handle: HTMLElement): void {
    if (e.button !== 0) return;
    e.preventDefault(); // no text selection while dragging
    this._freeze();
    const th = handle.parentElement as HTMLElement;
    const col = this._colgroup.children[[...this._headRow.children].indexOf(th)] as HTMLElement | undefined;
    const startX = e.clientX;
    const startW = th.getBoundingClientRect().width;
    let last = startW;
    handle.setPointerCapture?.(e.pointerId);
    const root = document.documentElement;
    const prevCursor = root.style.cursor;
    root.style.cursor = 'col-resize';
    this._dragKey = c._key;
    // moves change the <col> and the table width directly: a render would replace the handle
    const move = (ev: PointerEvent) => {
      last = this._setWidth(c, startW + ev.clientX - startX);
      if (col) col.style.width = `${last}px`;
      const width = this._view?.tableWidth();
      if (width) Object.assign(this._table.style, { width: `${width}px`, tableLayout: 'fixed' });
      handle.setAttribute('aria-valuenow', String(last));
    };
    // also ends when the capture is lost or the element leaves the page mid-drag
    const up = () => {
      this._drag = null;
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', up);
      handle.removeEventListener('lostpointercapture', up);
      root.style.cursor = prevCursor;
      this._dragKey = null;
      if (last !== startW) this._emitResize(c, last);
      this.requestUpdate();
    };
    this._drag?.();
    this._drag = up;
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
    handle.addEventListener('lostpointercapture', up);
  }

  _resizeKeys(e: KeyboardEvent, c: ViewColumn, handle: HTMLElement): void {
    const step = e.key === 'ArrowLeft' ? -16 : e.key === 'ArrowRight' ? 16 : 0;
    if (!step) return;
    e.preventDefault();
    this._freeze();
    this._emitResize(c, this._setWidth(c, (handle.parentElement as HTMLElement).getBoundingClientRect().width + step));
    this.requestUpdate();
  }

  // ---------- export

  /**
   * Downloads the filtered, sorted rows (every page) as CSV or Excel, like the React Table's export
   * button: column.exportValue / exportTitle / exportNumFmt / exportable apply.
   * @param format  'csv' (default) or 'xlsx'
   * @param filename  without the extension. @default 'table'
   */
  async exportFile(format: 'csv' | 'xlsx' = 'csv', filename = 'table', options: TableExportFileOptions = {}): Promise<void> {
    await this.updateComplete;
    const v = this._view;
    if (!v) return;
    if (format === 'xlsx') downloadBytes(await writeXlsx([toXlsxSheet(v.dataCols, v.rows, options.sheetName ?? 'Sheet1')]), `${filename}.xlsx`);
    // the byte order mark makes Excel read the file as UTF-8 (accents, "Rp", ...)
    else downloadBytes(`﻿${toCsv(v.dataCols, v.rows, options.separator)}`, `${filename}.csv`, 'text/csv;charset=utf-8');
  }

  // ---------- filter popup

  _openFilter(col: ViewColumn, button: HTMLElement, texts: ComponentTextsMap['Table']): void {
    this._closePopup(false);
    // the filter button (and so this popup) exists only for columns with filters
    const filters = col.filters as { text: string; value: unknown }[];
    const draft = [...(this._filters[col._key] ?? [])];
    const panel = h('div', { className: cx(TABLE_PARTS.panel, 'min-w-40'), attrs: { 'data-popup': '' } });
    (panel as EuiOwned).euiOwner = this;
    const list = h('ul', { className: TABLE_PARTS.filterList });
    const reset = h('button', { className: TABLE_PARTS.filterReset, attrs: { type: 'button' }, text: texts.filterReset });
    const sync = () => {
      reset.disabled = draft.length === 0;
      list.querySelectorAll('input').forEach((input, i) => {
        input.checked = draft.includes(filters[i].value);
      });
    };
    for (const f of filters) {
      const box = this._choice('checkbox', {
        label: '',
        checked: draft.includes(f.value),
        key: '',
        onChange: () => {
          const at = draft.indexOf(f.value);
          if (at >= 0) draft.splice(at, 1);
          else draft.push(f.value);
          sync();
        },
      });
      box.querySelector('input')?.removeAttribute('aria-label');
      list.append(h('li', {}, [h('label', { className: TABLE_PARTS.filterOption }, [box, String(f.text ?? f.value)])]));
    }
    reset.addEventListener('click', () => {
      draft.length = 0;
      sync();
    });
    const ok = h('button', { className: TABLE_PARTS.filterConfirm, attrs: { type: 'button' }, text: texts.filterConfirm });
    ok.addEventListener('click', () => {
      this._closePopup(true);
      this._confirmFilter(col, [...draft]);
    });
    panel.append(list, h('div', { className: TABLE_PARTS.filterActions }, [reset, ok]));
    sync();
    document.body.append(panel);

    const place = () => {
      const r = button.getBoundingClientRect();
      const pos = computePosition(r, panel.offsetWidth, panel.offsetHeight, 'bottomRight', 4);
      setStyle(panel, { position: 'fixed', top: pos.top, left: pos.left, ...themeVars(this.config.theme) });
    };
    place();

    const onDown = (e: Event) => {
      const p = this._popup;
      if (!p) return;
      const t = e.target as Node;
      if (!panel.contains(t) && !p.button.contains(t) && !inNestedPopup(e.target, panel)) this._closePopup(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || !panel.contains(document.activeElement)) return;
      if (trapTab(e, panel)) return;
      const options = getFocusable(panel).filter((el) => el.matches('input[type=checkbox]'));
      if (options.includes(document.activeElement as HTMLElement) && moveFocus(e, options)) e.preventDefault();
    };
    const onScroll = (e: Event) => !panel.contains(e.target as Node) && this._closePopup(false);
    const onResize = () => this._closePopup(false);
    const unEsc = escapeLayer(() => this._closePopup(true));
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    this._popup = {
      el: panel,
      colKey: col._key,
      draft,
      button,
      cleanup: () => {
        unEsc();
        document.removeEventListener('mousedown', onDown);
        document.removeEventListener('keydown', onKey);
        window.removeEventListener('scroll', onScroll, true);
        window.removeEventListener('resize', onResize);
        panel.remove();
      },
    };
    button.setAttribute('aria-expanded', 'true');
    // land inside the panel (it sits at the end of <body>, out of the normal Tab order)
    const first = getFocusable(panel)[0] ?? panel.querySelector('input');
    first?.focus({ preventScroll: true });
  }

  /**
   * @param refocus  give the focus back to the filter button
   */
  _closePopup(refocus: boolean): void {
    const p = this._popup;
    if (!p) return;
    this._popup = null;
    const inside = p.el.contains(document.activeElement);
    p.cleanup();
    p.button.setAttribute('aria-expanded', 'false');
    if (refocus || inside) p.button.focus();
  }

  // ---------- fixed columns

  _watchSize(): void {
    if (this._ro || typeof ResizeObserver === 'undefined') return;
    this._ro = new ResizeObserver(() => this._measure());
    this._ro.observe(this._table);
    this._ro.observe(this._scroll);
  }

  _measure(): void {
    // not while a column is dragged: a render would replace the handle that holds the pointer
    if (this._drag) return;
    const next = [...this._headRow.children].map((th) => th.getBoundingClientRect().width);
    const same = next.length === this._widths.length && next.every((v, i) => v === this._widths[i]);
    if (!same) this._widths = next;
    if (!this._updatePing() || !same) this.requestUpdate();
  }

  /** Reads the scroll position; returns true when the edge shadows stay as they are. */
  _updatePing(): boolean {
    const el = this._scroll;
    const left = el.scrollLeft > 0;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    if (this._ping.left === left && this._ping.right === right) return true;
    this._ping = { left, right };
    return false;
  }

  _onScroll(): void {
    if (this._win) {
      if (this._frame) cancelAnimationFrame(this._frame);
      this._frame = requestAnimationFrame(() => {
        this._frame = 0;
        this._checkWindow();
      });
    }
    if (!this._view?.cols.some((c) => c.fixed)) return;
    if (!this._updatePing()) this.requestUpdate();
  }

  // ---------- virtual scrolling

  /** The body's part of the viewport: { top, height } below the sticky header. */
  _viewport(fallback: number): { top: number; height: number } {
    const el = this._scroll;
    const head = this._thead.offsetHeight || 0;
    return { top: el.scrollTop - head, height: (el.clientHeight || fallback) - head };
  }

  /** Renders again for a moved window, reusing the filtered, sorted rows. */
  _moveWindow(): void {
    if (this._queued) return; // a render is coming anyway
    this.requestUpdate();
    this._reuse = true;
  }

  /** Renders again when the rows in view are not the ones drawn. */
  _checkWindow(): void {
    const w = this._win;
    if (!w || !this.isConnected) return;
    const v = this._viewport(w.height);
    const r = visibleRange(w.offsets, v.top, v.height, w.overscan);
    if (r.start !== w.start || r.end !== w.end) this._moveWindow();
  }

  /** Stores the heights of the rows drawn; a row not as tall as assumed lays the window out again. */
  _measureRows(w: VirtualWindow): void {
    let changed = false;
    for (const tr of this._tbody.children as HTMLCollectionOf<HTMLElement>) {
      const k = tr.dataset.vkey;
      const px = k ? tr.offsetHeight : 0;
      if (!k || !px) continue;
      // (1px either way is rounding, not worth a new layout)
      if (Math.abs(px - (this._heights.get(k) ?? w.guess)) > 1) changed = true;
      this._heights.set(k, px);
    }
    if (changed) this._moveWindow();
    else this._checkWindow();
  }
}

EuiTable.define('eui-table');
