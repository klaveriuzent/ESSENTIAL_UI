/*
 * Number text of InputNumber, shared by every framework layer: which separators a field uses, reading
 * typed or pasted text ("1.250.000,5", "Rp 1.000") into a number, and writing a number back as text.
 */

/** The separators a field reads and writes. group null: none known, so a lone "." or "," is the decimal separator. */
export interface NumberSeparators {
  group: string | null;
  decimal: string;
}

/** What numberSeparators() reads: the field's own settings and the locale's global number format. */
export interface NumberSeparatorOptions {
  /** 'thousands': digits are grouped while the field is not focused */
  format?: string | null;
  groupSeparator?: string | null;
  decimalSeparator?: string | null;
  /** locale.global */
  global?: { groupSeparator?: string; decimalSeparator?: string } | null;
}

/**
 * The separators of a field. Own props win, then the locale's global format. Without either a plain field
 * keeps the dot as decimal separator (and reads "," as one too); format 'thousands' defaults to "." / ",".
 */
export function numberSeparators({ format, groupSeparator, decimalSeparator, global }: NumberSeparatorOptions = {}): NumberSeparators {
  const thousands = format === 'thousands';
  const decimal = decimalSeparator || global?.decimalSeparator || (thousands ? ',' : '.');
  let group = groupSeparator || global?.groupSeparator || (thousands ? (decimal === '.' ? ',' : '.') : null);
  if (group === decimal) group = null;
  return { group, decimal };
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Groups after the first must be exactly 3 digits; the first 1-3 digits. */
const validGroups = (parts: string[]) => parts.length > 1 && /^\d{1,3}$/.test(parts[0]) && parts.slice(1).every((p) => /^\d{3}$/.test(p));

/**
 * Reads the text of a number: null when empty (or only "-"), NaN when it is not a number.
 * Both "." and "," are understood, so "2.5" and "2,5" are 2.5 in any locale:
 *   - both present: the last one is the decimal separator ("1.250.000,5", "1,250,000.5");
 *   - one of them more than once: digit groups ("1.250.000");
 *   - one of them once: a group when it is the field's group separator and 3 digits follow
 *     ("1.000" is 1000 with group "."; "0.125" and "2.5" stay decimals), otherwise the decimal separator.
 * A group separator that is not "." or "," (a space, "'") is dropped. A leading "-" or "−" makes it negative.
 */
export function parseNumberText(text: string, seps: NumberSeparators = { group: null, decimal: '.' }): number | null {
  let t = String(text ?? '').trim();
  if (seps.group && seps.group !== '.' && seps.group !== ',') t = t.split(seps.group).join('');
  t = t.replace(/[\s\u00a0\u202f]/g, '').replace(/^[−–]/, '-');
  if (t === '' || t === '-') return null;
  const neg = t.startsWith('-');
  if (neg) t = t.slice(1);
  if (!/^[\d.,]+$/.test(t) || !/\d/.test(t)) return NaN;
  const dots = t.split('.').length - 1;
  const commas = t.split(',').length - 1;
  let plain: string;
  if (dots && commas) {
    const dec = t.lastIndexOf('.') > t.lastIndexOf(',') ? '.' : ',';
    const grp = dec === '.' ? ',' : '.';
    const [int, frac, ...more] = t.split(dec);
    if (more.length || !validGroups(int.split(grp))) return NaN;
    plain = `${int.split(grp).join('')}.${frac}`;
  } else if (dots + commas > 1) {
    const parts = t.split(dots ? '.' : ',');
    if (!validGroups(parts)) return NaN;
    plain = parts.join('');
  } else if (dots + commas === 1) {
    const c = dots ? '.' : ',';
    const [int, frac] = t.split(c);
    const isGroup = c === seps.group && /^\d{3}$/.test(frac) && /^[1-9]\d{0,2}$/.test(int);
    plain = isGroup ? int + frac : `${int}.${frac}`;
  } else plain = t;
  const n = Number(plain);
  if (Number.isNaN(n)) return NaN;
  return neg ? -n || 0 : n;
}

/** The characters allowed while typing: digits, ".", ",", the group separator and a leading minus. */
export function isNumberTyping(text: string, seps: NumberSeparators = { group: null, decimal: '.' }): boolean {
  const extra = seps.group && seps.group !== '.' && seps.group !== ',' ? escape(seps.group) : '';
  return new RegExp(`^[-−]?[\\d.,${extra}]*$`).test(text);
}

/**
 * Pasted text made readable: currency, letters and spaces go ("Rp 1.250.000" -> "1.250.000"); a minus
 * counts only before the first digit. Returns '' when no digit is left.
 */
export function cleanNumberText(text: string): string {
  const t = String(text ?? '');
  const first = t.search(/\d/);
  if (first < 0) return '';
  const neg = /[-−]/.test(t.slice(0, first));
  const body = t
    .slice(first)
    .replace(/[^\d.,]/g, '')
    .replace(/[.,]+$/, '');
  return (neg ? '-' : '') + body;
}

/** A number as plain text with the field's decimal separator: 2.5 -> "2,5" (decimal ","), with `precision` decimals. */
export function formatNumberText(n: number | null | undefined, precision: number | undefined, decimal = '.'): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '';
  const t = precision !== undefined && precision >= 0 ? n.toFixed(precision) : String(n);
  return decimal === '.' ? t : t.replace('.', decimal);
}

/** "-1250000.5" -> "-1.250.000,5": digits grouped by `group`, decimals after `decimal`; other text stays. */
export function groupNumberText(t: string, group: string, decimal: string): string {
  const m = /^(-?)(\d*)(?:[.,](\d*))?$/.exec(t);
  return m ? m[1] + m[2].replace(/\B(?=(\d{3})+(?!\d))/g, group) + (m[3] !== undefined ? decimal + m[3] : '') : t;
}

/** Which bound a number breaks: 'min', 'max' or null. */
export function rangeIssue(n: number | null | undefined, min: number, max: number): 'min' | 'max' | null {
  if (n === null || n === undefined || Number.isNaN(n)) return null;
  return n > max ? 'max' : n < min ? 'min' : null;
}
