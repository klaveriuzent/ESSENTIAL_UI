/*
 * Pie and Treemap helpers with no framework in them: readable label colors on filled shapes, folding
 * small slices into "Other", and percent text in the reader's number format.
 */
import { CHART_COLORS } from './chartUtils.ts';

/** RGB of a #rgb / #rrggbb / rgb(r, g, b) color, or null when it cannot be measured (var(), names). */
export function parseRgb(color: unknown): [number, number, number] | null {
  const s = String(color ?? '').trim();
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(s);
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join('') : hex[1];
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
  }
  const rgb = /^rgba?\(\s*(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)\s*(?:[,/]\s*(?:1|1\.0+|100%)\s*)?\)$/i.exec(s);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])].map((v) => Math.min(255, v)) as [number, number, number];
  return null;
}

const luminance = ([r, g, b]: readonly number[]): number => {
  const [lr, lg, lb] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
};

/** WCAG contrast ratio of two colors (1..21), or null when one cannot be measured. */
export function contrastRatio(a: unknown, b: unknown): number | null {
  const ca = parseRgb(a);
  const cb = parseRgb(b);
  if (!ca || !cb) return null;
  const la = luminance(ca);
  const lb = luminance(cb);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Dark label color used on light fills. */
export const LABEL_DARK = '#0b0b0b';
export const LABEL_LIGHT = '#ffffff';

/*
 * Label classes for the theme palette slots (--color-chart-1..8), light and dark steps measured
 * separately: each pair reaches 4.5:1 on its fill (lowest: slot 6 white 4.52, slot 1 dark 4.77).
 * Written out in full so Tailwind finds every class.
 */
const PALETTE_LABEL = [
  'fill-[#0b0b0b]',
  'fill-[#0b0b0b]',
  'fill-[#0b0b0b]',
  'fill-[#0b0b0b]',
  'fill-[#0b0b0b]',
  'fill-white dark:fill-[#0b0b0b]',
  'fill-white dark:fill-[#0b0b0b]',
  'fill-[#0b0b0b]',
];

/** How to color a label drawn on a filled shape: a class (palette) or a fill (custom color). */
export type LabelInk = { className: string; fill?: undefined } | { fill: string; className?: undefined };

/**
 * Label color on the fill of shape `i` that reaches `min` contrast (4.5:1 for text), or null when no
 * label color does (or the color cannot be measured): then the label goes outside the shape or is left out.
 */
export function labelInk(i: number, color?: string | readonly string[] | null, min = 4.5): LabelInk | null {
  const custom = Array.isArray(color) && color.length ? color[i % color.length] : typeof color === 'string' && color ? color : null;
  if (custom == null) return { className: PALETTE_LABEL[i % CHART_COLORS.length] };
  const dark = contrastRatio(custom, LABEL_DARK);
  const light = contrastRatio(custom, LABEL_LIGHT);
  if (dark == null || light == null) return null;
  if (Math.max(dark, light) < min) return null;
  return { fill: dark >= light ? LABEL_DARK : LABEL_LIGHT };
}

/** How many different colors the `color` prop (or the theme palette) gives. */
export const paletteSize = (color?: string | readonly string[] | null): number =>
  Array.isArray(color) && color.length ? color.length : typeof color === 'string' && color ? Infinity : CHART_COLORS.length;

/** Result of foldSlices(): which categories are drawn, and which were folded into "Other". */
export interface FoldedSlices {
  /** Indices (into the input) drawn as their own slice, in input order. */
  kept: number[];
  /** Indices folded into the "Other" slice (empty when nothing was folded). */
  folded: number[];
  /** Sum of the folded values. */
  other: number;
}

/**
 * Keeps at most `max` slices: when more than `max` categories have a positive value, the largest
 * `max - 1` stay (in input order) and the rest are summed into one "Other" slice. max = false / 0 /
 * Infinity keeps every category.
 */
export function foldSlices(values: readonly (number | null | undefined)[], max: number | false | null | undefined): FoldedSlices {
  const all = values.map((_, i) => i);
  const positive = all.filter((i) => (values[i] ?? 0) > 0);
  const limit = typeof max === 'number' && Number.isFinite(max) && max > 0 ? Math.max(2, Math.floor(max)) : Infinity;
  if (positive.length <= limit) return { kept: all, folded: [], other: 0 };
  const top = new Set([...positive].sort((a, b) => (values[b] as number) - (values[a] as number) || a - b).slice(0, limit - 1));
  const kept = positive.filter((i) => top.has(i));
  const folded = positive.filter((i) => !top.has(i));
  return { kept, folded, other: folded.reduce((s, i) => s + (values[i] as number), 0) };
}

const pf = new Map<string, Intl.NumberFormat>();
/** Percent with at most one decimal in the given number locale: 0.125 -> "12.5%" (en-US), "12,5%" (id-ID). */
export function percentText(ratio: number | null | undefined, locale = 'en-US'): string {
  if (ratio == null || !Number.isFinite(ratio)) return '';
  if (!pf.has(locale)) pf.set(locale, new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }));
  return `${pf.get(locale)!.format(Math.round(ratio * 1000) / 10)}%`;
}
