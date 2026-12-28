/*
 * Color math for ColorPicker, kept free of React so tests/core/color.test.js can run it.
 * Inside the picker a color is HSV + alpha: { h: 0..360, s: 0..100, v: 0..100, a: 0..1 }.
 */

/** A color inside the picker: hue 0..360, saturation and value 0..100, alpha 0..1. */
export interface Hsva {
  h: number;
  s: number;
  v: number;
  a: number;
}

/** Red, green, blue 0..255. */
export interface Rgb {
  r: number;
  g: number;
  b: number;
}

/** A color parseColor reads: text, or an { r, g, b, a? } / { h, s, v|b, a? } object. */
export type ColorInput =
  | string
  | (Rgb & { a?: number })
  | { h: number; s: number; v?: number; b?: number; a?: number }
  | null
  | undefined;

/** Text formats of formatColor. */
export type ColorFormat = 'hex' | 'rgb' | 'hsb';

const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n));
const round = (n: number, d = 0): number => Number(n.toFixed(d));

/** { r, g, b: 0..255 } -> { h, s, v } */
export function rgbToHsv({ r, g, b }: Rgb): { h: number; s: number; v: number } {
  const [rr, gg, bb] = [r / 255, g / 255, b / 255];
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const d = max - min;
  let h = 0;
  if (d) {
    if (max === rr) h = ((gg - bb) / d) % 6;
    else if (max === gg) h = (bb - rr) / d + 2;
    else h = (rr - gg) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max ? (d / max) * 100 : 0, v: max * 100 };
}

/** { h, s, v } -> { r, g, b: 0..255, whole numbers } */
export function hsvToRgb({ h, s, v }: { h: number; s: number; v: number }): Rgb {
  const ss = s / 100;
  const vv = v / 100;
  const f = (n: number): number => {
    const k = (n + h / 60) % 6;
    return vv - vv * ss * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return { r: Math.round(f(5) * 255), g: Math.round(f(3) * 255), b: Math.round(f(1) * 255) };
}

/** { h, s, l } -> { r, g, b } */
export function hslToRgb({ h, s, l }: { h: number; s: number; l: number }): Rgb {
  const ss = s / 100;
  const ll = l / 100;
  const a = ss * Math.min(ll, 1 - ll);
  const f = (n: number): number => {
    const k = (n + h / 30) % 12;
    return ll - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return { r: Math.round(f(0) * 255), g: Math.round(f(8) * 255), b: Math.round(f(4) * 255) };
}

const hex2 = (n: number): string => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0');

/** '#rrggbb', or '#rrggbbaa' when alpha < 1 */
export function rgbToHex({ r, g, b }: Rgb, a = 1): string {
  return `#${hex2(r)}${hex2(g)}${hex2(b)}${a < 1 ? hex2(a * 255) : ''}`;
}

const NUM = String.raw`\s*(-?[\d.]+)(%?)\s*`;
const FN = new RegExp(`^(rgba?|hsla?|hsva?|hsba?)\\(${NUM}[,\\s]${NUM}[,\\s]${NUM}(?:[,/]${NUM})?\\)$`, 'i');

/**
 * Reads a color: '#rgb', '#rgba', '#rrggbb', '#rrggbbaa', 'rgb(...)' / 'rgba(...)', 'hsl(...)',
 * 'hsb(...)' / 'hsv(...)', or an object { r, g, b, a? } / { h, s, v|b, a? }.
 * Returns { h, s, v, a } or null when it cannot be read.
 */
export function parseColor(input: ColorInput): Hsva | null {
  if (input == null || input === '') return null;
  if (typeof input === 'object') {
    if ('r' in input) return { ...rgbToHsv(input), a: input.a ?? 1 };
    // v ?? b: one of them is given for an HSV / HSB object
    if ('h' in input) return { h: input.h, s: input.s, v: (input.v ?? input.b) as number, a: input.a ?? 1 };
    return null;
  }
  const str = String(input).trim();
  const hex = /^#?([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.exec(str);
  if (hex) {
    let h = hex[1];
    if (h.length <= 4) h = [...h].map((c) => c + c).join('');
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    const a = h.length === 8 ? round(parseInt(h.slice(6, 8), 16) / 255, 2) : 1;
    return { ...rgbToHsv({ r, g, b }), a };
  }
  const m = FN.exec(str);
  if (!m) return null;
  const kind = m[1].toLowerCase().slice(0, 3);
  const n = (i: number): number => Number(m[i]);
  // groups: 2/3, 4/5, 6/7 = the three channels (number / '%'), 8/9 = alpha
  const alpha = m[8] === undefined ? 1 : m[9] === '%' ? n(8) / 100 : n(8);
  const a = clamp(alpha, 0, 1);
  if (kind === 'rgb') {
    const ch = (i: number): number => (m[i + 1] === '%' ? (n(i) / 100) * 255 : n(i));
    return { ...rgbToHsv({ r: clamp(ch(2), 0, 255), g: clamp(ch(4), 0, 255), b: clamp(ch(6), 0, 255) }), a };
  }
  if (kind === 'hsl') return { ...rgbToHsv(hslToRgb({ h: n(2) % 360, s: clamp(n(4), 0, 100), l: clamp(n(6), 0, 100) })), a };
  return { h: n(2) % 360, s: clamp(n(4), 0, 100), v: clamp(n(6), 0, 100), a };
}

/** The color as text in a format: 'hex' | 'rgb' | 'hsb'. */
export function formatColor(
  hsva: { h: number; s: number; v: number; a?: number } | null | undefined,
  format: ColorFormat | (string & {}) = 'hex',
): string {
  if (!hsva) return '';
  const { a = 1 } = hsva;
  const rgb = hsvToRgb(hsva);
  if (format === 'rgb') return a < 1 ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${round(a, 2)})` : `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
  if (format === 'hsb') {
    const [h, s, v] = [Math.round(hsva.h), Math.round(hsva.s), Math.round(hsva.v)];
    return a < 1 ? `hsba(${h}, ${s}%, ${v}%, ${round(a, 2)})` : `hsb(${h}, ${s}%, ${v}%)`;
  }
  return rgbToHex(rgb, a);
}

/** CSS color for painting (rgba). */
export const toCss = (hsva: { h: number; s: number; v: number; a?: number } | null | undefined): string => (hsva ? formatColor(hsva, 'rgb') : 'transparent');

/** Same color? Compared by what is shown (#rrggbbaa). */
export const sameColor = (
  x: { h: number; s: number; v: number; a?: number } | null | undefined,
  y: { h: number; s: number; v: number; a?: number } | null | undefined,
): boolean => (!x && !y) || (!!x && !!y && formatColor(x) === formatColor(y));

/** Changes one channel of the color, keeping it valid. */
export function withChannel<C extends Hsva>(hsva: C, key: keyof Hsva, value: unknown): C {
  const max = { h: 359.999, s: 100, v: 100, a: 1 }[key];
  return { ...hsva, [key]: clamp(Number(value) || 0, 0, max) };
}

/** Keys of the plain color names colorNameKey gives (texts in locale ColorPicker.names). */
export type ColorNameKey = 'red' | 'orange' | 'brown' | 'yellow' | 'green' | 'cyan' | 'blue' | 'purple' | 'pink' | 'white' | 'gray' | 'black';

/**
 * A plain name for a color, so a screen reader can say "blue" and not only "#0D6EFD".
 * Rough on purpose: very dark = black, almost no saturation = white / gray, else by hue.
 */
export function colorNameKey(hsva: { h: number; s: number; v: number }): ColorNameKey {
  const { s, v } = hsva;
  const h = ((hsva.h % 360) + 360) % 360;
  if (v < 15) return 'black';
  if (s < 15) return v > 90 ? 'white' : v < 25 ? 'black' : 'gray';
  if (h < 15 || h >= 345) return 'red';
  if (h < 45) return v < 60 ? 'brown' : 'orange';
  if (h < 70) return 'yellow';
  if (h < 165) return 'green';
  if (h < 195) return 'cyan';
  if (h < 255) return 'blue';
  if (h < 290) return 'purple';
  return 'pink';
}

/** Hex the user typed (with or without '#') that parseColor reads: 3, 4, 6 or 8 digits 0-9 / a-f. */
export const isHexText = (text: string): boolean => /^#?([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(text.trim());

/** Dark mark on a light color, light mark on a dark one (e.g. the check on a chosen preset). */
export const isLightColor = (hsva: { h: number; s: number; v: number; a?: number } | null | undefined): boolean => {
  if (!hsva) return true;
  const { r, g, b } = hsvToRgb(hsva);
  // see-through colors sit on the light checkerboard
  return (hsva.a ?? 1) < 0.5 || r * 0.299 + g * 0.587 + b * 0.114 > 150;
};
