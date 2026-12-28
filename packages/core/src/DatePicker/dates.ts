/*
 * Date helpers of DatePicker and RangePicker: local time, 'YYYY-MM-DD' strings (they compare correctly as text).
 */

export const pad = (n: number | string): string => String(n).padStart(2, '0');
export const toISO = (d: Date): string => `${String(d.getFullYear()).padStart(4, '0')}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function parseISO(s: string | null | undefined): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? '');
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  d.setFullYear(Number(m[1])); // years 0-99 would otherwise mean 1900-1999
  return d.getMonth() === Number(m[2]) - 1 ? d : null; // rejects 2026-02-31
}

export const addDays = (d: Date, n: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export function addMonths(d: Date, n: number): Date {
  const first = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return new Date(first.getFullYear(), first.getMonth(), Math.min(d.getDate(), last));
}

export const startOfToday = (): Date => {
  const t = new Date();
  return new Date(t.getFullYear(), t.getMonth(), t.getDate());
};

/** First day of the week of `d`; weekStart 0 = Sunday, 1 = Monday. */
export const startOfWeek = (d: Date, weekStart = 0): Date => addDays(d, -((d.getDay() - weekStart + 7) % 7));

/** The 42 days (6 weeks) shown for the month of `d`, from the week start (0 = Sunday, the default; 1 = Monday). */
export function monthGrid(d: Date, weekStart = 0): Date[] {
  const start = startOfWeek(new Date(d.getFullYear(), d.getMonth(), 1), weekStart);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

/** A Sunday-first list of 7 (weekday names) turned to start at `weekStart`. */
export const weekOrder = <T>(list: readonly T[], weekStart = 0): T[] => [...list.slice(weekStart % 7), ...list.slice(0, weekStart % 7)];

/** Full name of a day for screen readers, e.g. 'Thursday, 3 December 2026'. */
export const fullDate = (d: Date, weekdaysLong: readonly string[], monthsLong: readonly string[]): string =>
  `${weekdaysLong[d.getDay()] ?? ''}, ${d.getDate()} ${monthsLong[d.getMonth()] ?? ''} ${d.getFullYear()}`;

/** The texts dayLabel() uses (the DatePicker / RangePicker locale has them). */
export interface DayLabelTexts {
  weekdaysLong: readonly string[];
  monthsLong: readonly string[];
  todayMark: string;
  selectedMark: string;
}

/** Accessible name of a calendar day: 'Thursday, 3 December 2026, today, selected' (+ a note such as why it is blocked). */
export function dayLabel(d: Date, texts: DayLabelTexts, { today = false, selected = false, note }: { today?: boolean; selected?: boolean; note?: string | null } = {}): string {
  return [fullDate(d, texts.weekdaysLong, texts.monthsLong), today && texts.todayMark, selected && texts.selectedMark, note].filter(Boolean).join(', ');
}

// ---- typed dates ----

/** The order of day, month and year in a display format such as 'DD/MM/YYYY'. */
export type DateOrder = 'dmy' | 'mdy' | 'ymd';

/** Order of a format: where YYYY, MM and DD stand ('YYYY-MM-DD' -> 'ymd', 'DD/MM/YYYY' -> 'dmy'). */
export function formatOrder(format: string | null | undefined): DateOrder {
  const f = String(format ?? '').toUpperCase();
  const y = f.indexOf('Y');
  const m = f.indexOf('M');
  const d = f.indexOf('D');
  if (y < 0 || m < 0 || d < 0 || (y < m && y < d)) return 'ymd';
  return m < d ? 'mdy' : 'dmy';
}

/**
 * A 'YYYY-MM-DD' value as text in a display format: YYYY, MM, DD (and M, D without the leading zero).
 * 'YYYY-MM-DD' (the default) gives the value itself; a text that is not a date comes back unchanged.
 */
export function formatDate(iso: string | null | undefined, format = 'YYYY-MM-DD'): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? '');
  if (!m) return iso ?? '';
  const token: Record<string, string> = { YYYY: m[1], MM: m[2], DD: m[3], M: String(Number(m[2])), D: String(Number(m[3])) };
  return String(format || 'YYYY-MM-DD').replace(/YYYY|MM|DD|M|D/g, (t) => token[t]);
}

/** What parseDate() found in a typed text. */
export interface ParsedDate {
  /** the date as 'YYYY-MM-DD', or null when the text is not a date */
  iso: string | null;
  /** for a day past the end of its month (31/02/2026), the last day of that month ('2026-02-28'); else null */
  suggestion: string | null;
}

const isLeap = (y: number): boolean => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const monthDays = (y: number, m: number): number => [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];

/** A two-digit year: the nearest year with those last digits, at most 20 years ahead (26 -> 2026, 85 -> 1985). */
function fullYear(yy: number, now = new Date().getFullYear()): number {
  const y = Math.floor(now / 100) * 100 + yy;
  return y > now + 20 ? y - 100 : y;
}

/**
 * Reads a typed date in a loose way: '2026-12-25', '25/12/2026', '25-12-26', '25.12.2026', '25 12 2026',
 * '25122026'. Day and month follow the order of `format` (day first for 'DD/MM/YYYY' and for the ISO default,
 * month first for 'MM/DD/YYYY'); a text that starts with a 4-digit year is always year-month-day.
 */
export function parseDate(text: string | null | undefined, format = 'YYYY-MM-DD'): ParsedDate {
  const none: ParsedDate = { iso: null, suggestion: null };
  const t = String(text ?? '').trim();
  if (!t) return none;
  const fmt = formatOrder(format);
  let order: DateOrder = fmt === 'mdy' ? 'mdy' : 'dmy';
  let parts: string[] | null = null;
  const split = t.split(/[\s./-]+/);
  if (split.length === 3 && split.every((x) => /^\d+$/.test(x))) parts = split;
  else if (/^\d{8}$/.test(t)) parts = fmt === 'ymd' && /^(19|20)/.test(t) ? [t.slice(0, 4), t.slice(4, 6), t.slice(6)] : [t.slice(0, 2), t.slice(2, 4), t.slice(4)];
  else if (/^\d{6}$/.test(t)) parts = [t.slice(0, 2), t.slice(2, 4), t.slice(4)];
  if (!parts) return none;
  if (parts[0].length === 4) order = 'ymd';
  const [ys, ms, ds] = order === 'ymd' ? parts : order === 'mdy' ? [parts[2], parts[0], parts[1]] : [parts[2], parts[1], parts[0]];
  if ((ys.length !== 4 && ys.length !== 2) || ms.length > 2 || ds.length > 2) return none;
  const year = ys.length === 2 ? fullYear(Number(ys)) : Number(ys);
  const month = Number(ms);
  const day = Number(ds);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return none;
  const last = monthDays(year, month);
  const iso = (d: number) => `${String(year).padStart(4, '0')}-${pad(month)}-${pad(d)}`;
  return day <= last ? { iso: iso(day), suggestion: null } : { iso: null, suggestion: iso(last) };
}

/** Which days may be picked: min / max ('YYYY-MM-DD') and disabledDate (true, or a reason text, blocks a day). */
export interface DateRules {
  min?: string | null;
  max?: string | null;
  disabledDate?: ((date: string) => boolean | string | null | undefined) | null;
}

/** The message texts of a date field (the DatePicker / RangePicker locale has them). */
export interface DateMessages {
  invalid: (text: string, suggestion?: string) => string;
  minDate: (date: string) => string;
  maxDate: (date: string) => string;
  unavailable: (date: string) => string;
}

/** Why the day `iso` cannot be picked (a message naming the limit or the reason), or null when it can. */
export function dateBlocked(iso: string, rules: DateRules, texts: DateMessages, format = 'YYYY-MM-DD'): string | null {
  const { min, max, disabledDate } = rules;
  if (min && iso < min) return texts.minDate(formatDate(min, format));
  if (max && iso > max) return texts.maxDate(formatDate(max, format));
  const off = disabledDate ? disabledDate(iso) : false;
  if (typeof off === 'string' && off) return off;
  return off ? texts.unavailable(formatDate(iso, format)) : null;
}

/** A typed text checked: iso when it is a date that may be picked, else error (what is wrong, with a suggestion). */
export function readTypedDate(text: string, format: string, rules: DateRules, texts: DateMessages): { iso: string | null; error: string | null } {
  const { iso, suggestion } = parseDate(text, format);
  if (!iso) return { iso: null, error: texts.invalid(text.trim(), suggestion ? formatDate(suggestion, format) : undefined) };
  const error = dateBlocked(iso, rules, texts, format);
  return error ? { iso: null, error } : { iso, error: null };
}

// ---- typed months ('YYYY-MM') ----

/** The month part of a date format: 'DD/MM/YYYY' -> 'MM/YYYY', 'YYYY-MM-DD' -> 'YYYY-MM'. */
export function monthFormat(format: string | null | undefined): string {
  const f = String(format || 'YYYY-MM-DD');
  const out = /^D/.test(f) ? f.replace(/^D+[^A-Za-z]*/, '') : f.replace(/[^A-Za-z]*D+/, '');
  return /Y/.test(out) && /M/.test(out) ? out : 'YYYY-MM';
}

/** A 'YYYY-MM' value as text in a month format ('MM/YYYY' -> '12/2026'); other text comes back unchanged. */
export const formatMonth = (value: string | null | undefined, format = 'YYYY-MM'): string =>
  /^\d{4}-\d{2}$/.test(value ?? '') ? formatDate(`${value}-01`, format) : (value ?? '');

/** Reads a typed month: '2026-12', '12/2026', '12-26', '12.2026'. iso is 'YYYY-MM' or null. */
export function parseMonth(text: string | null | undefined): ParsedDate {
  const none: ParsedDate = { iso: null, suggestion: null };
  const parts = String(text ?? '').trim().split(/[\s./-]+/);
  if (parts.length !== 2 || !parts.every((x) => /^\d+$/.test(x))) return none;
  const [ys, ms] = parts[0].length === 4 ? parts : [parts[1], parts[0]];
  if ((ys.length !== 4 && ys.length !== 2) || ms.length > 2) return none;
  const year = ys.length === 2 ? fullYear(Number(ys)) : Number(ys);
  const month = Number(ms);
  return year < 1 || month < 1 || month > 12 ? none : { iso: `${String(year).padStart(4, '0')}-${pad(month)}`, suggestion: null };
}

// ---- ranges ----

/** The two dates in order. */
export const orderRange = <T extends string | number | Date>(a: T, b: T): [T, T] => (a <= b ? [a, b] : [b, a]);

/** A built-in quick range name. */
export type PresetName =
  | 'today'
  | 'yesterday'
  | 'last7Days'
  | 'last30Days'
  | 'thisWeek'
  | 'lastWeek'
  | 'thisMonth'
  | 'lastMonth'
  | 'thisQuarter'
  | 'lastQuarter'
  | 'thisYear'
  | 'lastYear';

/** A range end: a Date or a 'YYYY-MM-DD' string. */
type RangeEnd = Date | string;

/** A preset: a built-in name, or { value } with [start, end] or a function of today returning them. */
export type DatePreset =
  | PresetName
  | (string & {})
  | { value?: readonly [RangeEnd, RangeEnd] | ((today: Date) => readonly [RangeEnd, RangeEnd]) | null; [key: string]: unknown }
  | null
  | undefined;

/** Built-in quick ranges, as functions of today; weeks start on `ws` (0 Sunday, 1 Monday). */
const PRESETS: Record<PresetName, (t: Date, ws: number) => [Date, Date]> = {
  today: (t) => [t, t],
  yesterday: (t) => [addDays(t, -1), addDays(t, -1)],
  last7Days: (t) => [addDays(t, -6), t],
  last30Days: (t) => [addDays(t, -29), t],
  thisWeek: (t, ws) => [startOfWeek(t, ws), addDays(startOfWeek(t, ws), 6)],
  lastWeek: (t, ws) => [addDays(startOfWeek(t, ws), -7), addDays(startOfWeek(t, ws), -1)],
  thisMonth: (t) => [new Date(t.getFullYear(), t.getMonth(), 1), new Date(t.getFullYear(), t.getMonth() + 1, 0)],
  lastMonth: (t) => [new Date(t.getFullYear(), t.getMonth() - 1, 1), new Date(t.getFullYear(), t.getMonth(), 0)],
  thisQuarter: (t) => {
    const q = Math.floor(t.getMonth() / 3) * 3;
    return [new Date(t.getFullYear(), q, 1), new Date(t.getFullYear(), q + 3, 0)];
  },
  lastQuarter: (t) => {
    const q = Math.floor(t.getMonth() / 3) * 3 - 3;
    return [new Date(t.getFullYear(), q, 1), new Date(t.getFullYear(), q + 3, 0)];
  },
  thisYear: (t) => [new Date(t.getFullYear(), 0, 1), new Date(t.getFullYear(), 11, 31)],
  lastYear: (t) => [new Date(t.getFullYear() - 1, 0, 1), new Date(t.getFullYear() - 1, 11, 31)],
};

export const PRESET_NAMES = Object.keys(PRESETS) as PresetName[];

/** The presets shown for `presets={true}`. */
export const DEFAULT_PRESETS: PresetName[] = ['today', 'last7Days', 'last30Days', 'thisMonth', 'lastMonth', 'thisQuarter', 'thisYear'];

/**
 * A preset as [startISO, endISO]: a built-in name ('last7Days'), or { value } where value is
 * [start, end] (strings) or a function of today returning them. Unknown presets give null.
 * weekStart: the first day of 'thisWeek' / 'lastWeek' (1 = Monday, the default; 0 = Sunday); pass the locale's
 * so the weeks match the calendar.
 */
export function presetRange(preset: DatePreset, today: Date = startOfToday(), weekStart = 1): [string, string] | null {
  const builtIn = typeof preset === 'string' && Object.prototype.hasOwnProperty.call(PRESETS, preset) ? PRESETS[preset as PresetName] : null;
  const value: unknown = typeof preset === 'string' ? builtIn : preset?.value;
  if (!value) return null;
  const range: unknown = builtIn ? builtIn(today, weekStart) : typeof value === 'function' ? value(today) : value;
  if (!Array.isArray(range) || range.length !== 2) return null;
  const iso = (range as RangeEnd[]).map((d) => (d instanceof Date ? toISO(d) : d));
  return orderRange(iso[0], iso[1]);
}

/** Whether a range equals the preset's range today (to mark the active preset). */
export const isPreset = (range: readonly (string | null | undefined)[] | null | undefined, preset: DatePreset, today?: Date, weekStart = 1): boolean => {
  const p = presetRange(preset, today, weekStart);
  return !!(p && range && p[0] === range[0] && p[1] === range[1]);
};
