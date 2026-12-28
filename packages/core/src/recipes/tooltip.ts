/*
 * Tooltip look, shared by every framework layer: tooltipLook(color) gives the bubble's classes and
 * its background for a theme color name or any CSS color; TOOLTIP_PARTS the fixed classes. The React
 * and Web Components tooltips draw from this, so they look the same.
 * warnTooltipTrigger() tells the developer once that a tooltip wraps nothing keyboard users can reach.
 */
import { textOn } from '../colors.ts';
import { cx } from '../cx.ts';

/** Theme color names a tooltip takes besides any CSS color. */
export const TOOLTIP_COLORS: Record<string, string | undefined> = {
  primary: 'var(--color-primary)',
  success: 'var(--color-success)',
  danger: 'var(--color-danger)',
  warning: 'var(--color-warning)',
  info: 'var(--color-info)',
  secondary: 'var(--color-secondary)',
};

/** Stacking order of a tooltip (above modals and drawers). */
export const TOOLTIP_Z_INDEX = 1070;

/** Fixed classes: the arrow takes the bubble's color; the popup fades in; the content box. */
export const TOOLTIP_PARTS = {
  arrow: 'bg-inherit',
  popup: 'transition-opacity duration-100 starting:opacity-0',
  content: 'relative',
};

/** Focus ring of the box a tooltip puts around a disabled element, so keyboard users can reach the hint. */
export const TOOLTIP_DISABLED_WRAP =
  'inline-flex rounded-md [&>*:disabled]:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface dark:focus-visible:ring-primary-light dark:focus-visible:ring-offset-surface-dark';

/**
 * The bubble: classes, and the background for `color` (a theme color name or any CSS color;
 * undefined keeps the dark grey). Warning and info take dark text; a custom hex color takes dark
 * or white text by its brightness (other CSS colors keep white).
 */
export function tooltipLook(color?: string | null): { className: string; background: string | undefined } {
  const preset = color ? TOOLTIP_COLORS[color] : undefined;
  const background = color ? (preset ?? color) : undefined;
  const darkText = color === 'warning' || color === 'info' || (!!color && !preset && textOn(color) !== '#fff');
  return {
    // dark mode: a lighter grey, otherwise the bubble melts into the dark page behind it
    className: cx('max-w-64 rounded-md px-2 py-1 text-xs leading-relaxed font-medium break-words shadow-md', !background && 'bg-neutral-800 dark:bg-neutral-600', darkText ? 'text-ink' : 'text-white'),
    background,
  };
}

let warnedTrigger = false;

/** Tells the developer (once, not in production) that a tooltip wraps nothing that takes keyboard focus. */
export function warnTooltipTrigger(): void {
  if (warnedTrigger || typeof console === 'undefined') return;
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.NODE_ENV;
  if (env === 'production') return;
  warnedTrigger = true;
  console.warn('essential-ui Tooltip: the wrapped element cannot take keyboard focus, so keyboard and screen reader users never see the hint. Wrap a button or link, or give the element tabIndex={0}.');
}

/** Clears the "warned once" flag (tests). */
export function resetTooltipWarning(): void {
  warnedTrigger = false;
}
