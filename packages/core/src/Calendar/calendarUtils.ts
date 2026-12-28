/*
 * Date math for Calendar, kept free of React so tests/core/calendar.test.js can run it.
 * Dates are local; values travel as 'YYYY-MM-DD' strings like DatePicker's.
 */
import { addDays, addMonths, pad, parseISO, toISO } from '../DatePicker/dates.ts';

export { addDays, addMonths, parseISO, toISO };

/** 'YYYY-MM' of a date. */
export const monthKey = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

/** The 42 days (6 weeks) shown for the month of `d`, weeks starting on `firstDay` (0 = Sunday, 1 = Monday). */
export function monthMatrix(d: Date, firstDay = 0): Date[] {
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const offset = (first.getDay() - firstDay + 7) % 7;
  const start = addDays(first, -offset);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

/** Weekday indexes (0 = Sunday) in display order. */
export const weekdayOrder = (firstDay = 0): number[] => Array.from({ length: 7 }, (_, i) => (firstDay + i) % 7);

/** Whether 'YYYY-MM-DD' (or 'YYYY-MM') lies inside [min, max]; both ends optional and inclusive. */
export function inRange(iso: string, range?: readonly [(string | null | undefined)?, (string | null | undefined)?] | null): boolean {
  if (!range) return true;
  const [min, max] = range;
  const len = iso.length; // compare a month 'YYYY-MM' against the month part of the bounds
  return (!min || iso >= min.slice(0, len)) && (!max || iso <= max.slice(0, len));
}

/** Clamp a date into [min, max] ('YYYY-MM-DD' bounds). */
export function clampDate(d: Date, range?: readonly [(string | null | undefined)?, (string | null | undefined)?] | null): Date {
  if (!range) return d;
  const iso = toISO(d);
  if (range[0] && iso < range[0]) return parseISO(range[0]) as Date;
  if (range[1] && iso > range[1]) return parseISO(range[1]) as Date;
  return d;
}

/**
 * Keyboard move in the month grid: arrows by day / week, Home / End to the start / end of the week,
 * PageUp / PageDown by month (by year with Shift). Returns the new date, or null for other keys.
 */
export function moveDate(d: Date, key: string, { firstDay = 0, shift = false }: { firstDay?: number; shift?: boolean } = {}): Date | null {
  const dow = (d.getDay() - firstDay + 7) % 7;
  switch (key) {
    case 'ArrowLeft':
      return addDays(d, -1);
    case 'ArrowRight':
      return addDays(d, 1);
    case 'ArrowUp':
      return addDays(d, -7);
    case 'ArrowDown':
      return addDays(d, 7);
    case 'Home':
      return addDays(d, -dow);
    case 'End':
      return addDays(d, 6 - dow);
    case 'PageUp':
      return addMonths(d, shift ? -12 : -1);
    case 'PageDown':
      return addMonths(d, shift ? 12 : 1);
    default:
      return null;
  }
}

/** Keyboard move in the year view (4 x 3 months): arrows, Home / End, PageUp / PageDown by year. */
export function moveMonth(d: Date, key: string): Date | null {
  const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3, PageUp: -12, PageDown: 12 };
  if (key === 'Home') return new Date(d.getFullYear(), 0, 1);
  if (key === 'End') return new Date(d.getFullYear(), 11, 1);
  if (!(key in steps)) return null;
  return addMonths(new Date(d.getFullYear(), d.getMonth(), 1), steps[key]);
}

/** The first `max` items and how many are left over ("+3 more"). */
export function splitItems<T>(items: T[] = [], max = 3): { shown: T[]; more: number } {
  if (items.length <= max) return { shown: items, more: 0 };
  // keep a slot for the "+n more" line
  const keep = Math.max(0, max - 1);
  return { shown: items.slice(0, keep), more: items.length - keep };
}

/** [r, g, b] (0-255) of a '#rgb', '#rrggbb' (alpha ignored) or 'rgb()' / 'rgba()' color; null for other colors. */
export function parseColor(color: string): [number, number, number] | null {
  const c = color.trim().toLowerCase();
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(c);
  if (hex) {
    const h = hex[1].length <= 4 ? [...hex[1].slice(0, 3)].map((x) => x + x).join('') : hex[1].slice(0, 6);
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
  }
  const rgb = /^rgba?\(\s*(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)/.exec(c);
  return rgb ? [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])] : null;
}

/** Text color with the higher contrast on a background color: '#fff' or '#000'. Colors it cannot read get '#fff'. */
export function readableTextOn(background: string): '#fff' | '#000' {
  const rgb = parseColor(background);
  if (!rgb) return '#fff';
  const [r, g, b] = rgb.map((v) => {
    const s = Math.min(255, v) / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // contrast with white = 1.05 / (lum + 0.05); with black = (lum + 0.05) / 0.05
  return 1.05 / (lum + 0.05) >= (lum + 0.05) / 0.05 ? '#fff' : '#000';
}
