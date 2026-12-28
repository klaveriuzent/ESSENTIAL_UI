/*
 * Table look, shared by every framework layer: tableLook(options) gives the classes that depend on the
 * table's size / borders / header variant (cell padding, cell borders, header background), and the
 * small functions below give the classes of the other parts (title, container, header cell, body cell,
 * row, sorter, filter button, ...). TABLE_PARTS holds the fixed classes of the inner parts. The React
 * and Web Components tables both draw from this, so they look the same.
 */
import { cx } from '../cx.ts';

export type TableSize = 'large' | 'middle' | 'small';
export type TableAlign = 'left' | 'center' | 'right';

/** Cell padding per size. */
export const TABLE_SIZES: Record<TableSize, string> = {
  large: 'px-4 py-3',
  middle: 'px-3 py-2',
  small: 'px-2 py-1',
};

/*
 * Row tints come in two layers:
 * - the row's own background (rowClassName / onRow className, e.g. bg-warning/15) sits on the <tr>;
 * - the table's state tint (stripe, hover, selected) is a CSS variable --row-ov set on the <tr> and
 *   painted by every cell as its background color, so it adds on top of the row's own background.
 * Fixed (sticky) cells need an opaque background: they paint the surface as a background image over
 * their (inherited, hidden) row color, and repeat the row background (background-color: inherit) plus
 * the state tint (as an image) on a ::before layer behind the content.
 * The ::after layer is the edge shadow, shown only while the table is scrolled sideways.
 */
export const ROW_BASE = '[--row-ov:transparent]';
export const ROW_HOVER = 'hover:[--row-ov:rgb(0_0_0/0.04)] dark:hover:[--row-ov:rgb(255_255_255/0.05)]';
export const ROW_STRIPE = '[--row-ov:rgb(0_0_0/0.025)] dark:[--row-ov:rgb(255_255_255/0.03)]';
export const ROW_SELECTED =
  '[--row-ov:color-mix(in_oklab,var(--color-primary)_10%,transparent)] hover:[--row-ov:color-mix(in_oklab,var(--color-primary)_15%,transparent)] dark:hover:[--row-ov:color-mix(in_oklab,var(--color-primary)_15%,transparent)]';
export const CELL_TINT = 'bg-[color:var(--row-ov)]';
export const FIXED_BODY =
  'bg-inherit bg-[image:linear-gradient(var(--color-surface),var(--color-surface))] dark:bg-[image:linear-gradient(var(--color-surface-dark),var(--color-surface-dark))] before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:bg-inherit before:bg-[image:linear-gradient(var(--row-ov),var(--row-ov))]';
export const SHADOW_LEFT =
  'after:pointer-events-none after:absolute after:inset-y-0 after:-right-2.5 after:w-2.5 after:shadow-[inset_10px_0_8px_-8px_rgb(0_0_0/0.15)]';
export const SHADOW_RIGHT =
  'after:pointer-events-none after:absolute after:inset-y-0 after:-left-2.5 after:w-2.5 after:shadow-[inset_-10px_0_8px_-8px_rgb(0_0_0/0.15)]';

/** Text alignment class per column align. */
export const TABLE_ALIGN: Record<TableAlign, string> = { left: 'text-left', center: 'text-center', right: 'text-right' };

/** Fixed classes of the inner parts. */
export const TABLE_PARTS = {
  // isolate: the sticky header, fixed columns and loading overlay (z-10..20) stay below a sticky page header
  root: 'isolate text-sm text-ink dark:text-ink-dark',
  toolbar: 'ml-auto flex flex-wrap items-center gap-2',
  scroll: 'overflow-auto',
  sorter: 'inline-flex cursor-pointer items-center gap-1.5 [text-transform:inherit] hover:text-primary dark:hover:text-primary-light',
  /** the up / down chevrons next to a sortable title */
  sorterIcons: 'flex flex-col text-ink/65 dark:text-ink-dark/65',
  empty: 'border-b border-line px-4 py-6 dark:border-line-dark',
  /** picture of the "nothing matches the filters" state: a magnifier in a soft grey tile (the Empty look) */
  noResultsImage:
    'flex size-9 items-center justify-center rounded-xl bg-black/5 text-ink/65 dark:bg-white/10 dark:text-ink-dark/65 [:where(&)_svg]:size-[18px]',
  /** the "could not load" state: icon tile, title, reason, reload button */
  error: 'flex flex-col items-center gap-2 text-center',
  errorImage: 'flex size-9 items-center justify-center rounded-xl bg-danger/10 text-danger dark:bg-danger/15 dark:text-danger-light [:where(&)_svg]:size-[18px]',
  errorTitle: 'font-medium text-ink dark:text-ink-dark',
  errorText: 'max-w-md text-ink/65 dark:text-ink-dark/65',
  /** a grey bar in a placeholder (skeleton) cell while the first data loads */
  skeletonBar: 'block h-3 rounded bg-black/[0.07] motion-safe:animate-pulse dark:bg-white/10',
  /** text only for screen readers */
  srOnly: 'sr-only',
  loading: 'absolute inset-0 z-20 flex items-center justify-center bg-surface/60 dark:bg-surface-dark/60',
  pagination: 'py-3',
  groupRow: 'bg-page/70 dark:bg-white/[0.03]',
  groupButton: 'inline-flex cursor-pointer items-center gap-2 font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
  groupCount: 'rounded-full bg-black/5 px-2 text-xs font-medium text-ink/65 dark:bg-white/10 dark:text-ink-dark/75',
  subtotalRow: 'bg-page/40 font-semibold dark:bg-white/[0.02]',
  expandedCell: 'bg-page/60 dark:bg-page-dark/60',
  expandIcon:
    'inline-flex size-[17px] cursor-pointer items-center justify-center rounded-sm border border-line bg-surface align-middle text-ink/70 transition-colors hover:border-primary hover:text-primary dark:hover:text-primary-light dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark/70',
  /** the popup of a column's filter list (and of the filter-row operator menu) */
  panel:
    'z-[1050] overflow-hidden rounded-md border border-line bg-surface text-sm text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
  filterList: 'max-h-64 overflow-auto py-1 [scrollbar-width:thin]',
  filterOption: 'flex cursor-pointer items-center gap-2 px-3 py-1.5 hover:bg-black/5 dark:hover:bg-white/10',
  filterActions: 'flex justify-between gap-2 border-t border-line px-2 py-2 dark:border-line-dark',
  filterReset:
    'cursor-pointer rounded px-2 py-1 text-primary dark:text-primary-light hover:bg-primary/10 disabled:cursor-default disabled:text-ink/30 disabled:hover:bg-transparent dark:disabled:text-ink-dark/30',
  filterConfirm: 'cursor-pointer rounded bg-primary px-3 py-1 text-white hover:bg-primary/90',
  /** the row of active filters above the table: count, removable tags, "Clear all filters" */
  filterTags: 'mb-2 flex flex-wrap items-center gap-2 text-sm',
  filterTagsCount: 'text-ink/65 dark:text-ink-dark/65',
  filterTag:
    'inline-flex max-w-full items-center rounded-md border border-line bg-page text-xs text-ink dark:border-line-dark dark:bg-page-dark dark:text-ink-dark',
  filterTagText: 'truncate py-1 pr-1 pl-2',
  /** the remove button fills the tag's height, so the whole right end is the click / hover area */
  filterTagRemove:
    'inline-flex w-6 shrink-0 cursor-pointer items-center justify-center self-stretch rounded-r-md text-ink/65 hover:bg-black/5 hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark [:where(&)_svg]:size-3',
  filterTagsClear:
    'cursor-pointer rounded px-1.5 py-1 text-xs text-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary dark:text-primary-light',
  headerText: 'font-semibold whitespace-nowrap',
  headerLook:
    'text-xs tracking-wide text-ink/65 uppercase shadow-[inset_0_-1px_0_rgb(0_0_0/0.12)] dark:text-ink-dark/65 dark:shadow-[inset_0_-1px_0_rgb(255_255_255/0.15)]',
  resizeHandle: cx(
    'absolute inset-y-0 right-0 z-[2] w-2 cursor-col-resize touch-none outline-none',
    // the column line itself marks the edge; while hovered / focused a primary line
    // is drawn over it to show it can be dragged
    "after:absolute after:inset-y-0 after:-right-px after:w-0.5 after:bg-primary after:opacity-0 after:content-[''] hover:after:opacity-100 focus-visible:after:opacity-100"
  ),
};

export interface TableLookOptions {
  size?: TableSize;
  /** lines around every cell */
  bordered?: boolean;
  /** header look */
  variant?: 'filled' | 'clean';
}

/** What tableLook() returns. */
export interface TableLook {
  pad: string;
  cellBorder: string;
  cellBase: string;
  headBg: string;
}

/** Options of tableHeaderCellClass() and tableBodyCellClass(). */
export interface TableCellOptions {
  cellBase: string;
  align?: TableAlign;
  detached?: boolean;
  fixedClass?: string;
}

/**
 * Classes that depend on size / borders / variant, worked out once per render.
 */
export function tableLook({ size = 'large', bordered = false, variant = 'filled' }: TableLookOptions = {}): TableLook {
  const pad = TABLE_SIZES[size] ?? TABLE_SIZES.large;
  const cellBorder = cx('border-b border-line dark:border-line-dark', bordered && 'border-r last:border-r-0');
  const headBg = variant === 'clean' ? 'bg-surface dark:bg-surface-dark' : 'bg-page dark:bg-page-dark';
  return { pad, cellBorder, cellBase: cx(cellBorder, pad), headBg };
}

/**
 * Title bar above the table (title and toolbar).
 */
export const tableTitleClass = ({ bordered = false }: { bordered?: boolean } = {}): string =>
  cx('flex flex-wrap items-center gap-2', bordered ? 'rounded-t-md border border-b-0 border-line px-3 py-2 dark:border-line-dark' : 'mb-2');

/**
 * The box around the scrolling table.
 */
export const tableContainerClass = ({ bordered = false, hasTitle = false, hasFooter = false }: { bordered?: boolean; hasTitle?: boolean; hasFooter?: boolean } = {}): string =>
  cx(
    'relative overflow-hidden bg-surface dark:bg-surface-dark',
    bordered ? 'border border-line dark:border-line-dark' : 'rounded-md',
    bordered && !hasTitle && 'rounded-t-md',
    bordered && !hasFooter && 'rounded-b-md'
  );

/**
 * The <table> element; `detached` when resized columns lock the table's width.
 */
export const tableClass = ({ detached = false }: { detached?: boolean } = {}): string => cx('border-separate border-spacing-0', !detached && 'w-full');

/** The sticky <thead>. @param headBg from tableLook() */
export const tableHeadClass = (headBg: string): string => cx('sticky top-0 z-10', headBg);

/**
 * The <tbody>: with borders the last row has no bottom line (the container draws it).
 */
export const tableBodyClass = ({ bordered = false, hasSummary = false }: { bordered?: boolean; hasSummary?: boolean } = {}): string => cx(bordered && !hasSummary && '[&>tr:last-child>td]:border-b-0');

/**
 * The footer below the table.
 */
export const tableFooterClass = ({ bordered = false }: { bordered?: boolean } = {}): string =>
  cx('bg-page px-4 py-3 dark:bg-page-dark', bordered ? 'rounded-b-md border border-t-0 border-line dark:border-line-dark' : 'mt-0');

/**
 * A column title cell (<th>).
 */
export const tableHeaderCellClass = ({ cellBase, align = 'left', detached = false, fixedClass, resizable = false }: TableCellOptions & { resizable?: boolean }): string =>
  cx(
    cellBase,
    TABLE_ALIGN[align ?? 'left'],
    TABLE_PARTS.headerText,
    TABLE_PARTS.headerLook,
    detached && 'overflow-hidden',
    // the resize handle is positioned against the cell; a fixed cell is already sticky
    fixedClass ?? (resizable && 'relative')
  );

/** The flex box inside a title cell. */
export const tableHeaderContentClass = (align?: TableAlign): string => cx('flex items-center', align === 'right' ? 'justify-end' : align === 'center' && 'justify-center');

/** One of the sort chevrons. */
export const tableSortIconClass = (dir: 'up' | 'down', active: boolean): string => cx(dir === 'up' ? '-mb-1 size-3' : 'size-3', active && 'text-primary dark:text-primary-light');

/** The filter button in a title cell. @param active a filter is applied */
export const tableFilterButtonClass = (active: boolean): string =>
  cx(
    'ml-1 inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded transition-colors hover:bg-black/5 dark:hover:bg-white/10',
    active ? 'text-primary dark:text-primary-light' : 'text-ink/65 dark:text-ink-dark/65'
  );

/** The funnel icon of the filter button. */
export const tableFilterIconClass = (active: boolean): string => cx('size-3.5', active && 'fill-current');

/**
 * A body cell (<td>) of a column, before the part class / column className.
 */
export const tableBodyCellClass = ({ cellBase, align = 'left', ellipsis = false, detached = false, fixedClass }: TableCellOptions & { ellipsis?: boolean }): string =>
  cx(
    cellBase,
    TABLE_ALIGN[align ?? 'left'],
    // locked widths: content that cannot wrap is clipped instead of spilling over
    ellipsis ? 'max-w-0 truncate' : detached && 'overflow-hidden break-words',
    fixedClass
  );

/** The selection / expand cell, header or body (before the fixed-column class). */
export const tableLeadCellClass = (cellBase: string): string => cx(cellBase, 'text-center');

/**
 * A body row's state classes.
 */
export const tableRowClass = ({ selected = false, stripe = false, clickable = false }: { selected?: boolean; stripe?: boolean; clickable?: boolean } = {}): string =>
  cx(
    'group/row',
    // one base value of --row-ov per row (two would compete in the stylesheet), hover on top
    selected ? ROW_SELECTED : cx(stripe ? ROW_STRIPE : ROW_BASE, ROW_HOVER),
    // a clickable row takes the keyboard focus (Enter / Space click it, arrows move between rows)
    clickable && 'cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary'
  );

/**
 * Sticky class + offset of a fixed cell; a body cell that is not fixed gets the row tint instead.
 */
export function tableFixedCellLook({
  side,
  part,
  headBg,
  offset = 0,
  shadow = false,
}: {
  side: 'left' | 'right' | null | undefined;
  part: 'head' | 'body';
  headBg: string;
  offset?: number;
  shadow?: boolean;
}): { className?: string; style?: Record<string, number> } {
  if (!side) return part === 'head' ? {} : { className: CELL_TINT };
  const edge = shadow && (side === 'left' ? SHADOW_LEFT : SHADOW_RIGHT);
  return { className: cx('sticky z-[1]', part === 'head' ? headBg : FIXED_BODY, edge), style: { [side]: offset } };
}
