/*
 * Pagination look, shared by every framework layer: paginationLook(options) gives the classes of the
 * page buttons (plain, current, jump, prev / next) for a size and variant, paginationRootClass() the
 * root's, PAGINATION_PARTS the fixed classes of the other parts. The React Pagination (also inside the
 * Table) and the Web Components table pager both draw from this, so they look the same.
 */
import { cx } from '../cx.ts';

/** Fixed classes of the inner parts. */
export const PAGINATION_PARTS = {
  total: 'mr-2 text-sm text-ink/70 dark:text-ink-dark/70',
  pageOf: 'px-2 text-sm text-ink/70 tabular-nums dark:text-ink-dark/70',
  simple: 'flex items-center gap-1.5 text-sm',
  sizeChanger: 'ml-1 w-32',
  quickJumper: 'ml-1 flex items-center gap-1.5 text-sm text-ink/70 dark:text-ink-dark/70',
  /** the dots of a jump button (hidden while hovered / focused) */
  jumpDots: 'tracking-widest text-ink/65 group-hover/jump:hidden group-focus-visible/jump:hidden dark:text-ink-dark/65',
  /** the double arrow of a jump button (shown while hovered / focused) */
  jumpIcon: 'hidden size-4 text-primary dark:text-primary-light group-hover/jump:block group-focus-visible/jump:block',
  /** the chevron in prev / next */
  arrow: 'size-4',
  /** "Page 4 of 20" for screen readers, read out when the page changes (the minimal variant shows it) */
  live: 'sr-only',
  /** the message under a page field when the typed page is out of range */
  jumpError: 'text-xs text-danger dark:text-danger-light',
};

/** variant="minimal": outlined Previous / Next buttons with a label next to the arrow */
const MINIMAL_PREV =
  'gap-1 border border-line pr-3 pl-2 hover:border-primary hover:text-primary dark:hover:text-primary-light disabled:hover:border-line disabled:hover:text-inherit dark:border-line-dark';
const MINIMAL_NEXT =
  'gap-1 border border-line pr-2 pl-3 hover:border-primary hover:text-primary dark:hover:text-primary-light disabled:hover:border-line disabled:hover:text-inherit dark:border-line-dark';

export interface PaginationLookOptions {
  size?: 'default' | 'small';
  variant?: 'outlined' | 'pills' | 'minimal';
  /** "< 3 / 12 >" only (minimal does not apply then) */
  simple?: boolean;
}

/**
 * Classes of the buttons.
 * button: a page number / jump / plain prev-next button; active: the current page
 */
export function paginationLook({ size = 'default', variant = 'outlined', simple = false }: PaginationLookOptions = {}): {
  minimal: boolean;
  button: string;
  active: string;
  prev: string;
  next: string;
} {
  // 44px buttons on touch screens (coarse pointer), whatever the size
  const box = cx(size === 'small' ? 'h-6 min-w-6 text-sm' : 'h-8 min-w-8 text-sm', 'pointer-coarse:h-11 pointer-coarse:min-w-11');
  const pills = variant === 'pills';
  const minimal = variant === 'minimal' && !simple;
  const buttonBase = cx(
    'flex cursor-pointer items-center justify-center transition-colors disabled:cursor-not-allowed disabled:opacity-30',
    // minimal buttons set their own (uneven) padding around the label + arrow
    !minimal && 'px-1.5',
    pills ? 'rounded-full' : 'rounded-md',
    box
  );
  // the current page has no hover tint at all (a dark: hover class used to win over hover:bg-transparent)
  const button = cx(buttonBase, 'hover:bg-black/5 disabled:hover:bg-transparent dark:hover:bg-white/10');
  const active = cx(buttonBase, pills ? 'bg-primary font-medium text-white' : 'border border-primary font-medium text-primary dark:text-primary-light');
  return {
    minimal,
    button,
    active,
    prev: minimal ? cx(buttonBase, MINIMAL_PREV) : button,
    next: minimal ? cx(buttonBase, MINIMAL_NEXT) : button,
  };
}

/**
 * The root <nav>.
 */
export const paginationRootClass = ({ align = 'end', disabled = false }: { align?: 'start' | 'center' | 'end'; disabled?: boolean } = {}): string =>
  cx(
    'flex flex-wrap items-center gap-x-1.5 gap-y-2 text-ink dark:text-ink-dark',
    { start: 'justify-start', center: 'justify-center', end: 'justify-end' }[align],
    disabled && 'pointer-events-none opacity-50'
  );
