/*
 * Input look, shared by every framework layer: the bordered box with its prefix / suffix / clear /
 * count parts, the addon group, the password toggle, the search button and the multi-line textarea.
 * The React and Web Components inputs both draw from this, so they look the same.
 */
import { cx } from '../cx.ts';
import { FIELD_SIZES, addonClass, fieldBox } from './field.ts';
import type { FieldSize, FieldStatus, FieldVariant } from './field.ts';

const iconSlot = 'flex shrink-0 items-center text-ink/65 dark:text-ink-dark/65 [&_svg]:size-4';
/** a 16 px icon button with a 24 x 24 px click area (WCAG 2.5.8) that takes no more room than the icon */
const iconButton = '-m-1 rounded p-1';

/** Classes of the inner parts of an input. */
export const INPUT_PARTS = {
  /** prefix and suffix */
  icon: iconSlot,
  clear: cx(iconSlot, iconButton, 'cursor-pointer hover:text-ink/70 dark:hover:text-ink-dark/70'),
  count: 'shrink-0 text-xs text-ink/65 dark:text-ink-dark/65',
  /** the status icon (error / warning) shown when nothing else tells the status */
  status: 'flex shrink-0 items-center [&_svg]:size-4',
  statusError: 'text-danger dark:text-danger-light',
  statusWarning: 'text-amber-700 dark:text-warning',
  /** search input (type="search"): no browser clear button or decoration next to our own */
  searchInput: '[&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none',
  /** password: the app's suffix and the toggle side by side */
  toggleGroup: 'flex items-center gap-1.5',
  toggle: cx('flex cursor-pointer hover:text-ink/70 dark:hover:text-ink-dark/70', iconButton),
  /** search: the icon button in the suffix (without enterButton) */
  searchIcon: cx('flex cursor-pointer hover:text-primary dark:hover:text-primary-light', iconButton),
  spinner: 'animate-spin',
  textareaRoot: 'relative w-full',
  /** TextArea: the status icon in the top-right corner (clear of a scrollbar), and the room the text leaves for it */
  textareaStatus: 'pointer-events-none absolute right-4 top-2.5 flex items-center [&_svg]:size-4',
  textareaStatusRoom: 'pr-10',
  /** read only by screen readers (count text, status word, live announcements) */
  srOnly: 'sr-only',
  textareaCount: 'mt-1 text-right text-xs text-ink/65 dark:text-ink-dark/65',
};

/** Status icon classes: the part plus the status color. */
export const inputStatusIcon = (status: FieldStatus | undefined, textarea = false): string =>
  cx(textarea ? INPUT_PARTS.textareaStatus : INPUT_PARTS.status, status === 'warning' ? INPUT_PARTS.statusWarning : INPUT_PARTS.statusError);

/**
 * Radius of the box next to addons.
 */
export const inputRadius = (before: unknown, after: unknown): string => (before && after ? 'rounded-none' : before ? 'rounded-r-md' : after ? 'rounded-l-md' : 'rounded-md');

export interface InputBoxOptions {
  size?: FieldSize;
  status?: FieldStatus;
  disabled?: boolean;
  variant?: FieldVariant;
  addonBefore?: boolean;
  addonAfter?: boolean;
}

/** Options of textareaLook(). */
export interface TextareaLookOptions {
  size?: FieldSize;
  status?: FieldStatus;
  disabled?: boolean;
  variant?: FieldVariant;
  autoSize?: boolean;
  /** leaves room on the right for the status icon */
  statusIcon?: boolean;
}

/**
 * Classes of the bordered box (the root part when there are no addons).
 */
export function inputBox({ size = 'middle', status, disabled, variant, addonBefore = false, addonAfter = false }: InputBoxOptions = {}): string {
  const s = FIELD_SIZES[size] ?? FIELD_SIZES.middle;
  const hasAddon = !!(addonBefore || addonAfter);
  return cx('flex w-full items-center gap-2', s.h, s.px, s.text, fieldBox({ status, disabled, variant, rounded: hasAddon ? inputRadius(addonBefore, addonAfter) : 'rounded-md' }));
}

/**
 * Classes of the root part around the box when there are addons.
 */
export const inputGroup = (size: FieldSize = 'middle'): string => cx('flex w-full', (FIELD_SIZES[size] ?? FIELD_SIZES.middle).text);

/**
 * Classes of an addon box.
 */
export const inputAddon = (side: 'before' | 'after', size: FieldSize = 'middle'): string =>
  cx(addonClass, (FIELD_SIZES[size] ?? FIELD_SIZES.middle).h, side === 'before' ? 'rounded-l-md border-r-0' : 'rounded-r-md border-l-0');

/**
 * Classes of the search button shown as an addon (enterButton).
 */
export const searchButton = ({ disabled = false, size = 'middle' }: { disabled?: boolean; size?: FieldSize } = {}): string =>
  cx(
    '-mx-3 flex items-center gap-1.5 rounded-r-md bg-primary px-4 text-white [&_svg]:size-4',
    disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:bg-primary/85',
    (FIELD_SIZES[size] ?? FIELD_SIZES.middle).h
  );

/**
 * Classes of the multi-line textarea (it is its own bordered box).
 */
export function textareaLook({ size = 'middle', status, disabled, variant, autoSize = false, statusIcon = false }: TextareaLookOptions = {}): string {
  const s = FIELD_SIZES[size] ?? FIELD_SIZES.middle;
  return cx(
    'block w-full py-1.5 outline-none placeholder:text-ink/65 dark:placeholder:text-ink-dark/65',
    statusIcon ? cx(s.pl, INPUT_PARTS.textareaStatusRoom) : s.px,
    s.text,
    fieldBox({ status, disabled, variant }),
    autoSize ? 'resize-none' : 'resize-y',
    '[scrollbar-width:thin]' // its own border is the rounded box, so a thin bar keeps the corner neat
  );
}

/**
 * Height for an auto-sizing textarea: its content height, capped at maxRows (then it scrolls).
 * Call after setting the element's height to 'auto'.
 */
export function autoSizeHeight(el: HTMLTextAreaElement, maxRows?: number): { height: number; overflowY: 'auto' | 'hidden' } {
  const cs = getComputedStyle(el);
  const border = parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
  const content = el.scrollHeight + border;
  let height = content;
  if (maxRows) {
    const line = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.5;
    height = Math.min(content, maxRows * line + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + border);
  }
  return { height, overflowY: content > height ? 'auto' : 'hidden' };
}
