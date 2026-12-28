// Amounts in words, Indonesian ("terbilang") and English (plain .js so node:test can check it).

const ID = {
  units: ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan'],
  scales: ['', 'ribu', 'juta', 'miliar', 'triliun', 'kuadriliun', 'kuintiliun', 'sekstiliun', 'septiliun', 'oktiliun', 'noniliun', 'desiliun'],
  zero: 'nol',
  minus: 'minus',
  point: 'koma',
  and: '',
};

const EN = {
  units: ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'],
  teens: ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'],
  tens: ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'],
  scales: ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion', 'nonillion', 'decillion'],
  zero: 'zero',
  minus: 'minus',
  point: 'point',
  and: 'and',
};

/** 0..999 in Indonesian: 100 -> "seratus", 11 -> "sebelas", 15 -> "lima belas". */
function idHundreds(n: number): string {
  const { units } = ID;
  const out: string[] = [];
  const h = Math.floor(n / 100);
  const rest = n % 100;
  if (h === 1) out.push('seratus');
  else if (h > 1) out.push(`${units[h]} ratus`);
  if (rest === 10) out.push('sepuluh');
  else if (rest === 11) out.push('sebelas');
  else if (rest > 11 && rest < 20) out.push(`${units[rest - 10]} belas`);
  else if (rest >= 20) {
    out.push(`${units[Math.floor(rest / 10)]} puluh`);
    if (rest % 10) out.push(units[rest % 10]);
  } else if (rest > 0) out.push(units[rest]);
  return out.join(' ');
}

/** 0..999 in English (no "and"): 250 -> "two hundred fifty", 21 -> "twenty-one". */
function enHundreds(n: number): string {
  const out: string[] = [];
  const h = Math.floor(n / 100);
  const rest = n % 100;
  if (h) out.push(`${EN.units[h]} hundred`);
  if (rest >= 10 && rest < 20) out.push(EN.teens[rest - 10]);
  else if (rest >= 20) out.push(EN.tens[Math.floor(rest / 10)] + (rest % 10 ? `-${EN.units[rest % 10]}` : ''));
  else if (rest > 0) out.push(EN.units[rest]);
  return out.join(' ');
}

/** A string of digits in words (no sign, no currency). */
function intWords(digits: string, lang: string): string {
  const d = digits.replace(/^0+/, '');
  const dict = lang === 'en' ? EN : ID;
  if (!d) return dict.zero;
  const groups: number[] = [];
  for (let end = d.length; end > 0; end -= 3) groups.unshift(Number(d.slice(Math.max(0, end - 3), end)));
  if (groups.length > dict.scales.length) throw new RangeError(`terbilang: number too large (${d.length} digits)`);
  const out: string[] = [];
  groups.forEach((g, i) => {
    if (!g) return;
    const scale = dict.scales[groups.length - 1 - i];
    if (lang !== 'en' && g === 1 && scale === 'ribu') out.push('seribu');
    else out.push(lang === 'en' ? enHundreds(g) : idHundreds(g), scale);
  });
  return out.filter(Boolean).join(' ');
}

/** Rounds a digit string fraction half-up to `precision` digits; returns the new int/frac strings. */
function roundDigits(int: string, frac: string, precision: number): { int: string; frac: string } {
  if (frac.length <= precision) return { int, frac };
  const roundUp = Number(frac[precision]) >= 5;
  let digits = int + frac.slice(0, precision);
  if (roundUp) {
    const arr = digits.split('');
    let i = arr.length - 1;
    while (i >= 0) {
      if (arr[i] === '9') {
        arr[i] = '0';
        i--;
      } else {
        arr[i] = String(Number(arr[i]) + 1);
        break;
      }
    }
    digits = (i < 0 ? '1' : '') + arr.join('');
  }
  const cut = digits.length - precision;
  return { int: digits.slice(0, cut) || '0', frac: digits.slice(cut) };
}

/**
 * Drops thousands separators from a numeric string and returns it with '.' as the decimal point.
 * decimal '.': only grouping that cannot be read as a decimal point ("1,000,000.50", "1.000.000", "1.250.000,50");
 * "1.000" stays one and "1,000" stays an error. decimal ',': "1.000" is one thousand and "1,5" is one and a half.
 */
function normalize(s: string, decimal: '.' | ','): string {
  const sign = /^[+-]/.test(s) ? s[0] : '';
  const body = sign ? s.slice(1) : s;
  const dotGroups = (b: string) => b.replace(/\./g, '').replace(',', '.');
  if (decimal === ',') {
    if (/^\d{1,3}(\.\d{3})+(,\d*)?$/.test(body) || /^\d*,\d*$/.test(body)) return sign + dotGroups(body);
    return s;
  }
  if (/^\d{1,3}(,\d{3}){2,}(\.\d*)?$/.test(body) || /^\d{1,3}(,\d{3})+\.\d*$/.test(body)) return sign + body.replace(/,/g, '');
  if (/^\d{1,3}(\.\d{3}){2,}(,\d*)?$/.test(body) || /^\d{1,3}(\.\d{3})+,\d*$/.test(body)) return sign + dotGroups(body);
  return s;
}

/**
 * True for a JavaScript number too big to hold every digit exactly (above Number.MAX_SAFE_INTEGER):
 * its words may not match the amount meant. Pass such amounts as a string or bigint.
 */
export function isImpreciseAmount(value: unknown): boolean {
  return typeof value === 'number' && Number.isFinite(value) && Math.abs(value) > Number.MAX_SAFE_INTEGER;
}

/** number | bigint | numeric string -> { negative, int, frac } as digit strings. */
function parse(value: unknown, decimal: '.' | ',' = '.'): { negative: boolean; int: string; frac: string } {
  let s: string;
  if (typeof value === 'bigint') s = value.toString();
  else if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new TypeError(`terbilang: not a finite number (${value})`);
    s = String(value);
    if (/e/i.test(s)) s = Number.isInteger(value) ? BigInt(value).toString() : value.toFixed(20);
  } else if (typeof value === 'string') s = normalize(value.trim().replace(/_/g, ''), decimal);
  else throw new TypeError(`terbilang: expected a number, bigint or numeric string, got ${typeof value}`);
  const m = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(s);
  if (!m || (!m[2] && !m[3])) throw new TypeError(`terbilang: not a number ("${value}")`);
  return { negative: m[1] === '-', int: m[2] || '0', frac: m[3] || '' };
}

/** Letter case of terbilang's result. */
export type TerbilangCase = 'sentence' | 'title' | 'upper' | 'lower';

/** Options of terbilang. */
export interface TerbilangOptions {
  /** Language (default 'id'). */
  lang?: 'id' | 'en';
  /** Word after the amount (default 'rupiah'); '' for none. */
  currency?: string;
  /** Decimals as "koma dua lima" / "point two five" ('point', default), or 'cents': "... rupiah dua puluh lima sen". */
  fraction?: 'point' | 'cents';
  /** Word for the cents in 'cents' mode (default 'sen'). */
  centWord?: string;
  /** Decimals kept (rounded half up, default 2); 0 drops them. */
  precision?: number;
  /** Letter case (default 'sentence'). */
  capitalize?: TerbilangCase;
  /** Appended text, e.g. 'saja' / 'only'. */
  suffix?: string;
  /**
   * Decimal mark of string amounts (default '.'). With ',' strings in Indonesian format are read:
   * "1.000.000" and "1.250.000,50". With '.' only grouping that cannot be a decimal point is accepted
   * ("1.000.000", "1.250.000,50", "1,000,000.50"); "1.000" is one.
   */
  decimalSeparator?: '.' | ',';
}

const CASES: Record<TerbilangCase, (t: string) => string> = {
  sentence: (t) => t.charAt(0).toUpperCase() + t.slice(1),
  title: (t) => t.replace(/(^|[\s-])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase()),
  upper: (t) => t.toUpperCase(),
  lower: (t) => t.toLowerCase(),
};

/**
 * An amount in words. Indonesian by default ("satu juta dua ratus lima puluh ribu rupiah"),
 * English with lang 'en' ("one million two hundred fifty thousand rupiah").
 *
 * @param amount  e.g. 1250000, 1250000.5, "1000000000000000000" (strings keep big values exact)
 * @param options.lang  'id' (default) or 'en'
 * @param options.currency  word after the amount ('rupiah'); '' for none
 * @param options.fraction  decimals as "koma dua lima" / "point two five" ('point', default),
 *        or 'cents': "... rupiah dua puluh lima sen" ("... rupiah and twenty-five sen")
 * @param options.centWord  word for the cents in 'cents' mode ('sen')
 * @param options.precision  decimals kept (rounded half up, default 2); 0 drops them
 * @param options.capitalize  'sentence' (default), 'title', 'upper' or 'lower'
 * @param options.suffix  appended text, e.g. 'saja' / 'only'
 * @param options.decimalSeparator  decimal mark of string amounts ('.' default, ',' reads "1.250.000,50")
 */
export function terbilang(amount: number | bigint | string, options: TerbilangOptions = {}): string {
  const { lang = 'id', currency = 'rupiah', fraction = 'point', centWord = 'sen', precision = 2, capitalize = 'sentence', suffix, decimalSeparator = '.' } = options;
  const dict = lang === 'en' ? EN : ID;
  const p = fraction === 'cents' ? Math.min(2, precision) : Math.max(0, precision);
  const parsed = parse(amount, decimalSeparator === ',' ? ',' : '.');
  let { int, frac } = roundDigits(parsed.int, parsed.frac, p);
  if (fraction === 'cents') frac = frac.padEnd(2, '0').slice(0, 2);
  frac = frac.replace(/0+$/, '');
  const isZero = !/[1-9]/.test(int) && !frac;
  const parts: string[] = [];
  if (parsed.negative && !isZero) parts.push(dict.minus);

  if (fraction === 'cents' && frac) {
    const cents = Number(frac.padEnd(2, '0'));
    const hasInt = /[1-9]/.test(int);
    if (hasInt) parts.push(intWords(int, lang), currency);
    if (hasInt && dict.and) parts.push(dict.and);
    parts.push(intWords(String(cents), lang), centWord);
  } else {
    parts.push(intWords(int, lang));
    if (frac) parts.push(dict.point, ...frac.split('').map((ch) => (ch === '0' ? dict.zero : dict.units[Number(ch)])));
    parts.push(currency);
  }
  if (suffix) parts.push(suffix);
  const text = parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  return (CASES[capitalize] ?? CASES.sentence)(text);
}

export default terbilang;
