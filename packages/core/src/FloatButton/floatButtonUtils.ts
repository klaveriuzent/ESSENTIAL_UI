/*
 * Small helpers for FloatButton, kept free of React so tests/core/floatButton.test.js can run them.
 */
import { textOn } from '../colors.ts';

/** Ease in-out (cubic) for t in 0..1. */
export const easeInOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Scroll position at `elapsed` ms of a `duration` ms scroll from `from` to 0. */
export function scrollAt(from: number, elapsed: number, duration: number): number {
  if (duration <= 0 || elapsed >= duration) return 0;
  return from * (1 - easeInOut(Math.max(0, elapsed) / duration));
}

/** Flex direction for a group's items: they open away from the main button. */
export const GROUP_DIRECTION = {
  top: 'flex-col-reverse',
  bottom: 'flex-col',
  left: 'flex-row-reverse',
  right: 'flex-row',
} as const;

/** Offset the hidden items slide in from (toward the main button). */
export const GROUP_HIDDEN_SHIFT = {
  top: 'translate-y-2',
  bottom: '-translate-y-2',
  left: 'translate-x-2',
  right: '-translate-x-2',
} as const;

/** Theme color names a FloatButton takes besides any CSS color. */
const THEME = ['primary', 'secondary', 'success', 'info', 'warning', 'danger'];
/** Light theme colors: dark icon and text on them (white would be under 3:1). */
const LIGHT_THEME = ['info', 'warning'];

/**
 * Background and readable foreground of a colored FloatButton: a theme name reads its CSS variable (dark
 * text on info and warning, white on the others); a hex color gets dark or white text by its brightness;
 * any other CSS color keeps white.
 */
export function floatButtonColors(color: string): { background: string; color: string } {
  if (THEME.includes(color)) return { background: `var(--color-${color})`, color: LIGHT_THEME.includes(color) ? 'var(--color-ink)' : '#fff' };
  return { background: color, color: textOn(color) };
}

/**
 * The accessible name of a FloatButton: aria-label, else a text tooltip, else a text description; with a
 * link to a new tab the newTab text is added. Undefined when there is none.
 */
export function floatButtonName(opts: { ariaLabel?: unknown; tooltip?: unknown; description?: unknown; newTab?: boolean; newTabText?: string }): string | undefined {
  const pick = [opts.ariaLabel, opts.tooltip, opts.description].find((v) => typeof v === 'string' && v.trim()) as string | undefined;
  if (pick === undefined) return undefined;
  return opts.newTab && opts.newTabText ? `${pick} ${opts.newTabText}` : pick;
}

let warnedNoName = false;

/** Tells the developer (once) that a FloatButton has no name: screen readers would read just "button". */
export function warnFloatButtonName(): void {
  if (warnedNoName || typeof console === 'undefined') return;
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.NODE_ENV;
  if (env === 'production') return;
  warnedNoName = true;
  console.warn('essential-ui FloatButton: a button without a name. Give it aria-label, or a text tooltip or description, so screen readers can tell what it does.');
}
