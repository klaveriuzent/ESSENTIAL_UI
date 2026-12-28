// Currency formatting for CurrencyInput (plain .js so node:test can check it).
// Defaults follow Indonesian rupiah: "1.250.000,50" (dot groups thousands, comma marks decimals).

/** Separators and decimals of CurrencyInput. */
export interface CurrencyFormat {
  /** Thousands separator (default '.'). */
  group?: string;
  /** Decimal separator (default ','). */
  decimal?: string;
  /** Decimal places (default 0). */
  precision?: number;
}

/** Most digits a field keeps: a JavaScript number holds 15 digits exactly, more get rounded. */
export const MAX_DIGITS = 15;

const DEFAULTS = { group: '.', decimal: ',', precision: 0 };

const groupDigits = (digits: string, group: string): string => digits.replace(/\B(?=(\d{3})+(?!\d))/g, group);

/** 1250000 -> "1.250.000"; null / NaN -> "". precision pads the decimals: 12.5 -> "12,50" (precision 2). */
export function formatAmount(value: number | null | undefined, options: CurrencyFormat = {}): string {
  const { group, decimal, precision } = { ...DEFAULTS, ...options };
  if (value === null || value === undefined || !Number.isFinite(value)) return '';
  const abs = Math.abs(value);
  // toFixed writes 1e21 and up as "1e+21": such numbers are whole, so BigInt gives their digits
  const [int, dec] = abs >= 1e21 ? [BigInt(abs).toString(), '0'.repeat(precision)] : abs.toFixed(precision).split('.');
  return (value < 0 ? '-' : '') + groupDigits(int, group) + (dec ? decimal + dec : '');
}

/**
 * Cleans what the user typed and formats it as they go: "1250000" -> "1.250.000", "12,5" stays "12,5"
 * (decimals are not padded while typing). Returns the text to show and its number (null when empty).
 */
export function formatTyping(
  text: unknown,
  options: CurrencyFormat & { allowNegative?: boolean } = {},
): { text: string; value: number | null } {
  const { group, decimal, precision, allowNegative = false } = { ...DEFAULTS, ...options };
  const raw = String(text ?? '');
  const negative = allowNegative && raw.trim().startsWith('-');
  // keep digits and (when decimals are allowed) the first decimal separator
  let int = '';
  let dec = '';
  let seenDecimal = false;
  for (const ch of raw) {
    if (ch >= '0' && ch <= '9') {
      if (seenDecimal) dec += ch;
      else int += ch;
    } else if (ch === decimal && precision > 0 && !seenDecimal) {
      seenDecimal = true;
    }
  }
  int = int.replace(/^0+(?=\d)/, '');
  dec = dec.slice(0, precision);
  if (!int && !dec && !seenDecimal) return { text: negative ? '-' : '', value: null };
  const shownInt = groupDigits(int || '0', group);
  const value = Number(`${negative ? '-' : ''}${int || '0'}.${dec || '0'}`);
  return { text: (negative ? '-' : '') + shownInt + (seenDecimal ? decimal + dec : ''), value };
}

/** Number of digits in a formatted text ("1.250.000,50" -> 9); above MAX_DIGITS the number would be rounded. */
export const digitCount = (text: string): number => (text.match(/\d/g) ?? []).length;

/** Which limit a value breaks: 'min', 'max', or null (also for an empty value). */
export function rangeIssue(value: number | null | undefined, min?: number, max?: number): 'min' | 'max' | null {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  if (min !== undefined && value < min) return 'min';
  if (max !== undefined && value > max) return 'max';
  return null;
}

/** What readPasted makes of a pasted text: the amount as plain text in the field's format, or why it is refused. */
export type PastedAmount = { ok: true; raw: string } | { ok: false; reason: 'unclear' | 'negative' };

/**
 * Reads a pasted amount in any common format and returns it as plain text the field understands
 * (digits, the field's decimal separator, a leading "-"): "Rp 1.250.000", "1,250,000.50", "(1.000)",
 * "-Rp 1.000". When both "." and "," appear, the last one is the decimal separator; one separator alone
 * groups thousands when 3 digits follow it, and is the decimal separator when 1-2 digits follow it
 * (or up to `precision`). Anything else ("1.2.3,4,5") is 'unclear'; a minus when negatives are not
 * allowed is 'negative', so the field can say so instead of silently dropping it.
 */
export function readPasted(text: unknown, options: CurrencyFormat & { allowNegative?: boolean } = {}): PastedAmount {
  const { decimal, precision, allowNegative = false } = { ...DEFAULTS, ...options };
  let s = String(text ?? '').trim();
  let negative = false;
  // accounting style "(1.000)"
  if (/^\(.*\)$/.test(s)) {
    negative = true;
    s = s.slice(1, -1);
  }
  // "Rp 1.250.000,-" marks a whole amount, not a minus
  s = s.replace(/[.,]\s*[-\u2212]+\s*$/, '');
  // "-1.000", "-Rp 1.000", "Rp -1.000", "1.000-" (also the typographic minus)
  if (/[-\u2212]/.test(s)) {
    negative = true;
    s = s.replace(/[-\u2212]/g, '');
  }
  // currency symbols, letters and spaces (also a space or apostrophe used to group thousands) go away
  const body = s.replace(/[^\d.,]/g, '');
  if (!/\d/.test(body)) return { ok: false, reason: 'unclear' };
  if (negative && !allowNegative) return { ok: false, reason: 'negative' };
  const seps = [...body.matchAll(/[.,]/g)];
  const isGroups = (str: string, ch: string) => new RegExp(`^\\d{1,3}(\\${ch}\\d{3})*$`).test(str);
  let int = body;
  let dec = '';
  if (seps.length > 0) {
    const last = seps[seps.length - 1];
    const ch = last[0];
    const at = last.index ?? 0;
    const head = body.slice(0, at);
    const after = body.slice(at + 1);
    if (new Set(seps.map((m) => m[0])).size === 2) {
      // both kinds: the last is the decimal separator, the others must group thousands
      const other = ch === '.' ? ',' : '.';
      if (head.includes(ch) || !isGroups(head, other) || !/^\d+$/.test(after)) return { ok: false, reason: 'unclear' };
      int = head.split(other).join('');
      dec = after;
    } else if (seps.length > 1) {
      // one kind several times: thousands groups ("1.250.000")
      if (!isGroups(body, ch)) return { ok: false, reason: 'unclear' };
      int = body.split(ch).join('');
    } else if (after.length === 3 && !(ch === decimal && precision >= 3)) {
      int = head + after; // "1.250" = 1250
    } else if (after.length <= Math.max(2, precision) || ch === decimal) {
      int = head;
      dec = after; // "12,5", "1250.50", "12," (and more decimals than allowed with the field's own separator)
    } else {
      return { ok: false, reason: 'unclear' };
    }
  }
  // without decimals the cents are dropped, not glued onto the whole number
  const raw = (negative ? '-' : '') + (int || '0') + (precision > 0 && dec ? decimal + dec : '');
  return { ok: true, raw };
}

/**
 * A "." or "," typed where the field's decimal separator would go (some phone keypads have only "."):
 * returns the typed text with that key read as the decimal separator, or null to leave it as is.
 * Only when the field takes decimals, has none yet, and at most `precision` digits follow the key.
 */
export function typedDecimal(before: string, after: string, caret: number | null, options: CurrencyFormat = {}): string | null {
  const { decimal, precision } = { ...DEFAULTS, ...options };
  if (precision <= 0 || caret === null || caret < 1 || after.length !== before.length + 1 || before.includes(decimal)) return null;
  const key = after[caret - 1];
  if ((key !== '.' && key !== ',') || key === decimal) return null;
  if (after.slice(0, caret - 1) + after.slice(caret) !== before) return null;
  if (digitCount(after.slice(caret)) > precision) return null;
  return after.slice(0, caret - 1) + decimal + after.slice(caret);
}

/**
 * Delete just before (or Backspace just after) a thousands separator would only remove the separator,
 * which formatting puts back: nothing happens. This removes the digit on the other side of it instead.
 * Returns the new text and the caret position in it, or null when the key works as usual.
 */
export function deleteAcrossGroup(
  text: string,
  start: number | null,
  end: number | null,
  key: string,
  group: string = DEFAULTS.group,
): { raw: string; pos: number } | null {
  if (start === null || start !== end) return null;
  const digit = (i: number) => i >= 0 && i < text.length && text[i] >= '0' && text[i] <= '9';
  if (key === 'Delete' && text[start] === group && digit(start + 1)) return { raw: text.slice(0, start + 1) + text.slice(start + 2), pos: start };
  if (key === 'Backspace' && text[start - 1] === group && digit(start - 2)) return { raw: text.slice(0, start - 2) + text.slice(start - 1), pos: start - 2 };
  return null;
}

/** How many digits / decimal separators sit left of position `pos`: used to put the caret back after formatting. */
export function significantBefore(text: string, pos: number, decimal: string = DEFAULTS.decimal): number {
  let n = 0;
  for (let i = 0; i < pos && i < text.length; i++) if (/\d/.test(text[i]) || text[i] === decimal) n++;
  return n;
}

/** Position in `text` right after its n-th digit / decimal separator (the inverse of significantBefore). */
export function positionAfter(text: string, n: number, decimal: string = DEFAULTS.decimal): number {
  if (n <= 0) return text.startsWith('-') ? 1 : 0;
  let seen = 0;
  for (let i = 0; i < text.length; i++) {
    if (/\d/.test(text[i]) || text[i] === decimal) seen++;
    if (seen === n) return i + 1;
  }
  return text.length;
}
