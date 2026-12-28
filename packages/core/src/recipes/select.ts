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
  /** the clear button shows (it sits next to the arrow, so the text keeps clear of both) */
  clearable?: boolean;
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
export function selectRoot({ multiple = false, size = 'middle', status, disabled = false, variant, open = false, clearable = false }: SelectRootOptions = {}): string {
  const s = FIELD_SIZES[size] ?? FIELD_SIZES.middle;
  return cx(
    'group/field relative flex w-full cursor-pointer items-center gap-1 outline-none',
    clearable ? 'pr-14' : 'pr-8',
    multiple ? 'min-h-8 flex-wrap py-0.5 pl-1' : cx(s.h, s.pl),
    s.text,
    fieldBox({ status, disabled, variant, active: open, rounded: 'rounded-md' }),
    disabled && 'cursor-not-allowed'
  );
}

/** Classes of the fixed inner parts. */
export const SELECT_PARTS = {
  tag: 'flex h-6 max-w-full items-center rounded bg-black/5 pl-2 text-sm dark:bg-white/10',
  tagLabel: 'truncate',
  /** the tag's remove button: a 24 px target (the tag's full height) */
  tagRemove:
    'flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-ink/65 outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-primary dark:text-ink-dark/65 dark:hover:text-ink-dark',
  tagRemoveIcon: 'size-3',
  /** the "+n" tag of the chosen values past maxTagCount */
  more: 'flex h-6 items-center rounded bg-black/5 px-2 text-sm text-ink/65 dark:bg-white/10 dark:text-ink-dark/65',
  /** the combobox of a select without search: holds the chosen label / placeholder and takes the focus */
  combo: 'flex min-w-0 flex-1 items-center self-stretch outline-none',
  /** the chosen label / placeholder when there is no search input */
  value: 'flex-1 truncate',
  placeholder: 'flex-1 truncate text-ink/65 dark:text-ink-dark/65',
  /** the chosen label / placeholder laid over the search input; leading-6 = the input's height (h-6), so the
   *  text sits in the middle like the input's own text */
  searchValue: 'pointer-events-none absolute inset-0 truncate leading-6',
  searchPlaceholder: 'pointer-events-none absolute inset-0 truncate leading-6 text-ink/65 dark:text-ink-dark/65',
  arrow: 'pointer-events-none absolute top-1/2 right-2.5 flex -translate-y-1/2 text-ink/65 dark:text-ink-dark/65 [&_svg]:size-4',
  spinner: 'animate-spin',
  /** always shown while there is a value, next to the arrow (not over it); a 24 px target */
  clear:
    'absolute top-1/2 right-7 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-ink/65 outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-primary dark:text-ink-dark/65 dark:hover:text-ink-dark [&_svg]:size-4',
  popup:
    'z-[1050] overflow-hidden rounded-md border border-line bg-surface text-sm text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
  header: 'grid gap-3 border-b border-line px-4 py-2 text-xs font-medium tracking-wide text-ink/65 uppercase dark:border-line-dark dark:text-ink-dark/65',
  list: 'overflow-auto p-1 [scrollbar-width:thin]',
  empty: 'px-3 py-4 text-center text-ink/65 dark:text-ink-dark/65',
  /** the "Loading…" row while `loading` */
  loading: 'flex items-center gap-2 px-3 py-2 text-ink/65 dark:text-ink-dark/65 [&_svg]:size-4',
  /** the load error with its retry button */
  error: 'flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2 text-danger dark:text-danger-light',
  retry:
    'inline-flex min-h-6 cursor-pointer items-center rounded px-2 font-medium text-primary underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary dark:text-primary-light',
  group: 'px-3 pt-2 pb-1 text-xs font-medium text-ink/65 dark:text-ink-dark/65',
  /** the options of a group (inside its role="group" element) */
  groupList: 'm-0 list-none p-0',
  /** visually hidden text (the live region, the names of the tags behind "+n") */
  srOnly: 'sr-only',
  /** labels wrap instead of being cut off, so zoomed / long text stays readable */
  optionLabel: 'min-w-0 flex-1 break-words',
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
export const selectCell = (align?: 'left' | 'center' | 'right'): string => cx('min-w-0 break-words', align === 'right' && 'text-right tabular-nums', align === 'center' && 'text-center');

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
    // a bar on the left besides the grey, so the active row does not rely on a faint fill alone
    active && !disabled && 'bg-black/5 shadow-[inset_3px_0_0_0_var(--color-primary)] dark:bg-white/10 dark:shadow-[inset_3px_0_0_0_var(--color-primary-light)]'
  );
}
