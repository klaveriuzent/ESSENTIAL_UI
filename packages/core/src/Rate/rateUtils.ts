/*
 * Value math for Rate, kept free of React so tests/core/rate.test.js can run it.
 */

/**
 * The value under the pointer on star `index` (0-based): with allowHalf, the left half of a star
 * gives index + 0.5, the right half index + 1. `ratio` is the pointer position across the star, 0..1.
 */
export function valueAt(index: number, ratio: number, allowHalf?: boolean): number {
  if (allowHalf && ratio < 0.5) return index + 0.5;
  return index + 1;
}

/** How much of star `index` is filled for `value`: 1, 0.5 or 0. */
export function fillOf(index: number, value: number): 1 | 0.5 | 0 {
  if (value >= index + 1) return 1;
  if (value >= index + 0.5) return 0.5;
  return 0;
}

/**
 * Keyboard change: one step (0.5 with allowHalf) up or down from the value the stars show
 * (a fractional value such as 3.7 is first rounded like snapValue), kept inside 0..count.
 */
export function stepValue(
  value: number | null | undefined,
  dir: number,
  { count = 5, allowHalf = false }: { count?: number; allowHalf?: boolean } = {},
): number {
  const step = allowHalf ? 0.5 : 1;
  return Math.min(count, Math.max(0, snapValue(value, allowHalf) + dir * step));
}

/** Value rounded to what the stars can show (whole, or halves with allowHalf). */
export function snapValue(value: unknown, allowHalf?: boolean): number {
  const v = Number(value) || 0;
  return allowHalf ? Math.round(v * 2) / 2 : Math.round(v);
}

/** A star value as text with the locale's decimal separator: 3.5 -> '3,5' with ','. */
export function formatRateValue(value: number, decimalSeparator = '.'): string {
  return String(value).replace('.', decimalSeparator);
}

/**
 * True when the pointer is still where the last click was (within `slop` px): a browser may send a
 * move at the same spot after a click, which must not bring the hover preview back.
 */
export function samePoint(a: { x: number; y: number } | null | undefined, x: number, y: number, slop = 2): boolean {
  return !!a && Math.abs(a.x - x) <= slop && Math.abs(a.y - y) <= slop;
}
