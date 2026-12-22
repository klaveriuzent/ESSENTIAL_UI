/*
 * Select look, shared by every framework layer: the field (single or with tags), the search input,
 * the arrow and clear button, and the popup with its list, group titles, options and column header.
 * The React and Web Components selects both draw from this, so they look the same.
 */
import { cx } from '../cx.ts';
import { FIELD_SIZES, fieldBox } from './field.ts';
import type { FieldSize, FieldStatus, FieldVariant } from './field.ts';

export interface SelectRootOptions {
  multiple?: boolean;
  size?: FieldSize;
  status?: FieldStatus;
  disabled?: boolean;
  variant?: FieldVariant;
  /** the list is open: the field shows its focus look */
  open?: boolean;
}

/** Options of selectOption(). */
export interface SelectOptionLookOptions {
  table?: boolean;
  grouped?: boolean;
  disabled?: boolean;
  selected?: boolean;
  active?: boolean;
}

/**
 * Classes of the field (the root part).
 */
export function selectRoot({ multiple = false, size = 'middle', status, disabled = false, variant, open = false }: SelectRootOptions = {}): string {
  const s = FIELD_SIZES[size] ?? FIELD_SIZES.middle;
  return cx(
    'group/field relative flex w-full cursor-pointer items-center gap-1 pr-8 outline-none',
    multiple ? 'min-h-8 flex-wrap py-0.5 pl-1' : cx(s.h, s.pl),
    s.text,
    fieldBox({ status, disabled, variant, active: open, rounded: 'rounded-md' }),
    disabled && 'cursor-not-allowed'
  );
}

/** Classes of the fixed inner parts. */
export const SELECT_PARTS = {
  tag: 'flex h-6 max-w-full items-center gap-1 rounded bg-black/5 pr-1 pl-2 text-sm dark:bg-white/10',
  tagLabel: 'truncate',
  tagRemove: 'cursor-pointer text-ink/65 hover:text-ink dark:text-ink-dark/65 dark:hover:text-ink-dark',
  tagRemoveIcon: 'size-3',
  /** the chosen label / placeholder when there is no search input */
  value: 'flex-1 truncate',
  placeholder: 'flex-1 truncate text-ink/65 dark:text-ink-dark/65',
  /** the chosen label / placeholder laid over the search input; leading-6 = the input's height (h-6), so the
   *  text sits in the middle like the input's own text */
  searchValue: 'pointer-events-none absolute inset-0 truncate leading-6',
  searchPlaceholder: 'pointer-events-none absolute inset-0 truncate leading-6 text-ink/65 dark:text-ink-dark/65',
  arrow: 'pointer-events-none absolute top-1/2 right-2.5 flex -translate-y-1/2 text-ink/65 dark:text-ink-dark/65 [&_svg]:size-4',
  spinner: 'animate-spin',
  clear:
    'absolute top-1/2 right-2.5 flex -translate-y-1/2 cursor-pointer bg-surface text-ink/65 dark:text-ink-dark/65 opacity-0 group-hover/field:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 hover:text-ink/70 dark:hover:text-ink-dark/70 dark:bg-surface-dark [&_svg]:size-4',
  popup:
    'z-[1050] overflow-hidden rounded-md border border-line bg-surface text-sm text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
  header: 'grid gap-3 border-b border-line px-4 py-2 text-xs font-medium tracking-wide text-ink/65 uppercase dark:border-line-dark dark:text-ink-dark/65',
  list: 'overflow-auto p-1 [scrollbar-width:thin]',
  empty: 'px-3 py-4 text-center text-ink/65 dark:text-ink-dark/65',
  group: 'px-3 pt-2 pb-1 text-xs font-medium text-ink/65 dark:text-ink-dark/65',
  optionLabel: 'flex-1 truncate',
  optionContent: 'min-w-0 flex-1',
  check: 'size-4 shrink-0',
};

/**
 * Classes of the box around the search input.
 */
export const selectSearchBox = (multiple = false): string => cx('relative flex min-w-[4ch] flex-1 items-center', multiple && 'pl-1');

/**
 * Classes of the search input.
 */
export const selectSearch = ({ multiple = false, hasValue = false, search = '' }: { multiple?: boolean; hasValue?: boolean; search?: string } = {}): string =>
  cx('h-6 w-full min-w-0 bg-transparent outline-none', !multiple && hasValue && !search && 'caret-ink');

/**
 * Classes of a column title in the header.
 */
export const selectHeaderCell = (align?: 'left' | 'center' | 'right'): string => cx('truncate', align === 'right' && 'text-right', align === 'center' && 'text-center');

/**
 * Classes of a cell in an option row (with columns).
 */
export const selectCell = (align?: 'left' | 'center' | 'right'): string => cx('min-w-0 truncate', align === 'right' && 'text-right tabular-nums', align === 'center' && 'text-center');

/**
 * Classes of an option row.
 */
export function selectOption({ table = false, grouped = false, disabled = false, selected = false, active = false }: SelectOptionLookOptions = {}): string {
  return cx(
    table ? 'grid items-center gap-3 rounded-md px-3 py-1.5' : 'flex items-center gap-2 rounded-md px-3 py-1.5',
    grouped && !table && 'pl-5',
    disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer',
    // chosen options: primary text + a check (no filled row); the hovered / keyboard row gets the grey
    selected && 'font-medium text-primary dark:text-primary-light',
    active && !disabled && 'bg-black/5 dark:bg-white/10'
  );
}
