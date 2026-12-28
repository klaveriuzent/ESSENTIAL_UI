/*
 * Character handling for InputOTP, kept free of React so tests/core/otp.test.js can run it.
 */

/** Which characters an InputOTP accepts. */
export type OtpType = 'numeric' | 'alphanumeric' | 'alphabetic';

const PATTERNS: Record<OtpType, RegExp> = {
  numeric: /[0-9]/,
  alphanumeric: /[0-9a-z]/i,
  alphabetic: /[a-z]/i,
};

/** Characters of `text` that the type allows, in order (spaces, dashes and other noise dropped). */
export function cleanChars(text: unknown, type: OtpType | (string & {}) = 'numeric', formatter?: ((char: string) => string) | null): string[] {
  const re = PATTERNS[type as OtpType] ?? PATTERNS.alphanumeric;
  const chars = [...String(text ?? '')].filter((c) => re.test(c));
  return formatter ? chars.map(formatter) : chars;
}

/** A value string as one character per box ('' for an empty box). */
export function toCells(value: unknown, length: number): string[] {
  const chars = [...String(value ?? '')].slice(0, length);
  return Array.from({ length }, (_, i) => chars[i] ?? '');
}

/**
 * Writes `chars` into the boxes starting at `index` (typing one character or pasting several).
 * Returns { cells, focus } with the box to focus next.
 */
export function fillFrom(cells: string[], index: number, chars: Iterable<string>): { cells: string[]; focus: number } {
  const next = [...cells];
  let i = index;
  for (const c of chars) {
    if (i >= next.length) break;
    next[i] = c;
    i++;
  }
  return { cells: next, focus: Math.min(i, next.length - 1) };
}

/** The boxes as a value string: filled boxes joined, stopping at the first empty one. */
export function toValue(cells: string[]): string {
  const firstEmpty = cells.indexOf('');
  return (firstEmpty === -1 ? cells : cells.slice(0, firstEmpty)).join('');
}

/**
 * The whole code in a pasted or autofilled text, or null when the text holds no code of exactly `length`
 * characters. Tried in order: every allowed character of the text ("482 913", "48-29-13"), then each run of
 * allowed characters (groups joined by one space or dash count as one run), so "valid 10 minutes, code 482913"
 * gives 482913 instead of 104829. A run with a digit wins over a word of letters of the same length.
 */
export function codeFromText(text: unknown, type: OtpType | (string & {}) = 'numeric', length = 6, formatter?: ((char: string) => string) | null): string[] | null {
  if (!(length > 0)) return null;
  const all = cleanChars(text, type, formatter);
  if (all.length === length) return all;
  if (all.length < length) return null;
  const re = PATTERNS[type as OtpType] ?? PATTERNS.alphanumeric;
  const runs: string[][] = [];
  let run: string[] = [];
  let group: string[] = [];
  let sep = false; // the last character was one space or dash inside a group
  const close = () => {
    if (run.length) runs.push(run);
    if (group.length > run.length) runs.push(group);
    run = [];
    group = [];
    sep = false;
  };
  for (const c of String(text ?? '')) {
    if (re.test(c)) {
      run.push(c);
      group.push(c);
      sep = false;
    } else if ((c === ' ' || c === '-') && run.length && !sep) {
      // a single space or dash may split one code into groups ("482 913"); the run itself ends here
      runs.push(run);
      run = [];
      sep = true;
    } else close();
  }
  close();
  const fit = runs.filter((r) => r.length === length);
  const pick = fit.find((r) => r.some((c) => /[0-9]/.test(c))) ?? fit[0];
  if (!pick) return null;
  return formatter ? pick.map(formatter) : [...pick];
}
