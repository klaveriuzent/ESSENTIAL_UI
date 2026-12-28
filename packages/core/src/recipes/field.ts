/*
 * Field look shared by every text-like field (Input, Select, DatePicker, InputNumber, ...):
 * sizes, the bordered box per variant and status, the bare inner input and the addon box.
 */
import { cx } from '../cx.ts';

export type FieldSize = 'small' | 'middle' | 'large';
/** Height, text size and paddings of one size. */
export interface FieldSizeClasses {
  h: string;
  text: string;
  px: string;
  pl: string;
}
/** Validation status of a field. */
export type FieldStatus = 'error' | 'warning' | '' | null;
/** Look of a field box. */
export type FieldVariant = 'outlined' | 'filled' | 'borderless' | 'underlined';

/** Options of fieldBox(). */
export interface FieldBoxOptions {
  status?: FieldStatus;
  disabled?: boolean;
  /** Shows the focus look while a popup is open. */
  active?: boolean;
  /** Radius class, default 'rounded-md'. */
  rounded?: string;
  variant?: FieldVariant;
}

export const FIELD_SIZES: Record<FieldSize, FieldSizeClasses> = {
  small: { h: 'h-6', text: 'text-sm', px: 'px-2', pl: 'pl-2' },
  middle: { h: 'h-8', text: 'text-sm', px: 'px-3', pl: 'pl-3' },
  large: { h: 'h-10', text: 'text-base', px: 'px-3', pl: 'pl-3' },
};

/**
 * Classes for a field box (border, focus ring, status, disabled).
 * `rounded` is passed explicitly so addon variants never fight with rounded-md;
 * `active` shows the focus look while a popup (e.g. Select list) is open.
 */
/**
 * Box classes shared by every text-like field. variant: outlined (default), filled (soft
 * grey background, no border until focused), borderless, underlined (only a bottom line).
 */
export function fieldBox({ status, disabled, active = false, rounded = 'rounded-md', variant = 'outlined' }: FieldBoxOptions): string {
  const ring = (c: string) => `focus-within:ring-2 ${c}`;
  // Lines and focus marks are at least 3:1 against the surface (WCAG 1.4.11): fields use the darker
  // line-field token, warning lines use amber-700 in light mode (the warning yellow is about 1.6:1 on
  // white). With a status the focus still changes the look: the status line gets twice as thick.
  if (variant === 'underlined') {
    // one bottom line that changes color; no box, no ring. Focus doubles the line (an inset shadow, so
    // the height stays the same).
    return cx(
      'rounded-none border border-transparent bg-transparent text-ink transition-[color,border-color,box-shadow] dark:text-ink-dark',
      disabled
        ? 'cursor-not-allowed border-b-line opacity-60 dark:border-b-line-dark'
        : status === 'error'
          ? 'border-b-danger focus-within:shadow-[inset_0_-1px_0_0_var(--color-danger)]'
          : status === 'warning'
            ? 'border-b-amber-700 focus-within:shadow-[inset_0_-1px_0_0_var(--color-amber-700)] dark:border-b-warning dark:focus-within:shadow-[inset_0_-1px_0_0_var(--color-warning)]'
            : active
              ? 'border-b-primary shadow-[inset_0_-1px_0_0_var(--color-primary)]'
              : 'border-b-line-field hover:border-b-primary focus-within:border-b-primary focus-within:shadow-[inset_0_-1px_0_0_var(--color-primary)] dark:border-b-line-field-dark'
    );
  }
  if (variant === 'borderless') {
    // no line at rest; focus (and an open popup) shows a solid ring, a status shows its colored border
    return cx(
      'border border-transparent bg-transparent text-ink transition-[color,border-color,box-shadow] dark:text-ink-dark',
      rounded,
      disabled
        ? 'cursor-not-allowed opacity-60'
        : status === 'error'
          ? 'border-danger text-danger focus-within:ring-1 focus-within:ring-danger'
          : status === 'warning'
            ? 'border-amber-700 text-amber-700 focus-within:ring-1 focus-within:ring-amber-700 dark:border-warning dark:text-warning dark:focus-within:ring-warning'
            : active
              ? 'ring-2 ring-primary dark:ring-primary-light'
              : 'focus-within:ring-2 focus-within:ring-primary dark:focus-within:ring-primary-light'
    );
  }
  if (variant === 'filled') {
    // grey with a bottom line until focused / opened, then a normal white field with the primary ring
    return cx(
      'border text-ink transition-[color,border-color,box-shadow,background-color] dark:text-ink-dark',
      rounded,
      disabled
        ? 'cursor-not-allowed border-transparent bg-black/[0.04] opacity-60 dark:bg-white/[0.06]'
        : status === 'error'
          ? 'border-transparent border-b-danger bg-danger/10 focus-within:border-danger focus-within:bg-surface focus-within:ring-1 focus-within:ring-danger dark:focus-within:bg-surface-dark'
          : status === 'warning'
            ? cx(
                'border-transparent border-b-amber-700 bg-warning/15 focus-within:border-amber-700 focus-within:bg-surface focus-within:ring-1 focus-within:ring-amber-700',
                'dark:border-b-warning dark:focus-within:border-warning dark:focus-within:bg-surface-dark dark:focus-within:ring-warning'
              )
            : active
              ? 'border-primary bg-surface ring-2 ring-primary/20 dark:bg-surface-dark'
              : cx(
                  'border-transparent border-b-line-field bg-black/[0.04] hover:bg-black/[0.07] focus-within:border-primary focus-within:bg-surface',
                  'dark:border-b-line-field-dark dark:bg-white/[0.06] dark:hover:bg-white/10 dark:focus-within:border-primary dark:focus-within:bg-surface-dark',
                  ring('focus-within:ring-primary/20')
                )
    );
  }
  return cx(
    'border text-ink transition-[color,border-color,box-shadow] dark:text-ink-dark',
    rounded,
    disabled ? 'bg-page dark:bg-page-dark' : 'bg-surface dark:bg-surface-dark',
    disabled
      ? 'cursor-not-allowed border-line opacity-60 dark:border-line-dark'
      : status === 'error'
        ? 'border-danger focus-within:ring-1 focus-within:ring-danger'
        : status === 'warning'
          ? 'border-amber-700 focus-within:ring-1 focus-within:ring-amber-700 dark:border-warning dark:focus-within:ring-warning'
          : active
            ? 'border-primary ring-2 ring-primary/20'
            : 'border-line-field hover:border-primary focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 dark:border-line-field-dark dark:hover:border-primary dark:focus-within:border-primary'
  );
}

/**
 * Fields fill their container (w-full) unless the caller sets a width class (w-40, w-[120px], ...).
 * Both together would fight, since Tailwind does not resolve conflicts by class order.
 */
export const fullWidthUnless = (className?: string | null): string => (/(^|\s)w-/.test(className ?? '') ? '' : 'w-full');

/** The bare <input> inside a field box. */
export const innerInput =
  'h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink/65 disabled:cursor-not-allowed dark:placeholder:text-ink-dark/65';

/** Grey addon box used by Input / InputNumber addonBefore & addonAfter. */
export const addonClass =
  'flex shrink-0 items-center border border-line bg-page px-3 text-ink/70 dark:border-line-dark dark:bg-page-dark dark:text-ink-dark/70';
