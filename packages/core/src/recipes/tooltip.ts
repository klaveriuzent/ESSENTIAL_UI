/*
 * Tooltip look, shared by every framework layer: tooltipLook(color) gives the bubble's classes and
 * its background for a theme color name or any CSS color; TOOLTIP_PARTS the fixed classes. The React
 * and Web Components tooltips draw from this, so they look the same.
 */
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

/**
 * The bubble: classes, and the background for `color` (a theme color name or any CSS color;
 * undefined keeps the dark grey). Warning and info take dark text.
 */
export function tooltipLook(color?: string | null): { className: string; background: string | undefined } {
  const background = color ? (TOOLTIP_COLORS[color] ?? color) : undefined;
  const darkText = color === 'warning' || color === 'info';
  return {
    // dark mode: a lighter grey, otherwise the bubble melts into the dark page behind it
    className: cx('max-w-64 rounded-md px-2 py-1 text-xs leading-relaxed font-medium break-words shadow-md', !background && 'bg-neutral-800 dark:bg-neutral-600', darkText ? 'text-ink' : 'text-white'),
    background,
  };
}
