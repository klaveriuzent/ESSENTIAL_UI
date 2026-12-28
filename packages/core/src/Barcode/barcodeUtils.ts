/*
 * Code 128 barcode encoder (code sets B and C, switching to C for runs of digits).
 * Kept free of React so tests/core/barcode.test.js can run it.
 */

// Bar / space widths of symbols 0..106 (bar first; 106 = stop, 7 elements).
export const PATTERNS = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112',
];

export const START_B = 104;
export const START_C = 105;
export const CODE_B = 100; // switch to code set B (from C)
export const CODE_C = 99; // switch to code set C (from B)
export const STOP = 106;

const isDigit = (c: string): boolean => c >= '0' && c <= '9';

/** Length of the run of digits starting at i. */
function digitRun(text: string, i: number): number {
  let j = i;
  while (j < text.length && isDigit(text[j])) j++;
  return j - i;
}

/**
 * Symbol values for text (printable ASCII 32-126), without checksum and stop.
 * Digits are packed two per symbol (code set C) when that makes the barcode shorter: a run of
 * 4+ digits at the start or end, 6+ in the middle, or a text of only digits (2+, even).
 */
export function encodeValues(text: unknown): number[] {
  const s = String(text ?? '');
  for (const ch of s) {
    const code = ch.charCodeAt(0);
    if (code < 32 || code > 126) throw new RangeError(`Code 128: character "${ch}" is not printable ASCII`);
  }
  const values: number[] = [];
  let set: 'B' | 'C';
  const lead = digitRun(s, 0);
  if (s.length && (lead === s.length ? lead >= 2 && lead % 2 === 0 : lead >= 4)) {
    set = 'C';
    values.push(START_C);
  } else {
    set = 'B';
    values.push(START_B);
  }

  let i = 0;
  while (i < s.length) {
    if (set === 'C') {
      if (digitRun(s, i) >= 2) {
        values.push(Number(s.slice(i, i + 2)));
        i += 2;
        continue;
      }
      values.push(CODE_B);
      set = 'B';
      continue;
    }
    const run = digitRun(s, i);
    const atEnd = i + run === s.length;
    if (run >= (atEnd ? 4 : 6)) {
      // odd run: one digit in B first so the rest pairs up
      if (run % 2 === 1) {
        values.push(s.charCodeAt(i) - 32);
        i++;
      }
      values.push(CODE_C);
      set = 'C';
      continue;
    }
    values.push(s.charCodeAt(i) - 32);
    i++;
  }
  return values;
}

/** Modulo 103 checksum: start value + each value times its position. */
export const checksum = (values: number[]): number => values.reduce((sum, v, i) => sum + v * (i === 0 ? 1 : i), 0) % 103;

/** All symbol values of the barcode: start, data, checksum, stop. */
export function code128(text: unknown): number[] {
  const values = encodeValues(text);
  return [...values, checksum(values), STOP];
}

/** Bar / space widths in modules (bar first), from the symbol values. */
export const widthsOf = (values: number[]): number[] => values.flatMap((v) => [...PATTERNS[v]].map(Number));

/** Bars as [x, width] in modules, after `margin` modules of quiet zone; and the total width. */
export function bars(text: unknown, margin = 10): { bars: [number, number][]; width: number } {
  const widths = widthsOf(code128(text));
  const out: [number, number][] = [];
  let x = margin;
  widths.forEach((w, i) => {
    if (i % 2 === 0) out.push([x, w]);
    x += w;
  });
  return { bars: out, width: x + margin };
}

/**
 * The first character Code 128 cannot encode (outside printable ASCII 32-126), or null when all fit.
 * Invisible characters (tab, line break, ...) come back as "U+0009" so a message can show them.
 */
export function invalidChar(text: unknown): string | null {
  for (const ch of String(text ?? '')) {
    const code = ch.codePointAt(0) ?? 0;
    if (code >= 32 && code <= 126) continue;
    return code < 32 || code === 127 || /\s/u.test(ch) ? `U+${code.toString(16).toUpperCase().padStart(4, '0')}` : ch;
  }
  return null;
}
