/*
 * Time helpers shared by CommentThread, NotificationCenter, SlaBadge and Statistic.Countdown.
 * Values may be a Date, a timestamp (ms), an ISO string, or a plain 'YYYY-MM-DD' (read as local midnight).
 */

/** A Date, a timestamp (ms), an ISO string, or a plain 'YYYY-MM-DD'. */
export type DateInput = Date | number | string;
/** The day groups of dayBucket(), newest first. */
export type DayBucket = 'today' | 'yesterday' | 'week' | 'older';
/** The letters formatDuration() puts after each unit. */
export interface DurationUnits {
  d: string;
  h: string;
  m: string;
  s: string;
}

export function toDate(value: DateInput): Date {
  if (value instanceof Date) return value;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T00:00:00`);
  return new Date(value);
}

const UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ['year', 365 * 864e5],
  ['month', 30 * 864e5],
  ['week', 7 * 864e5],
  ['day', 864e5],
  ['hour', 36e5],
  ['minute', 6e4],
];

/** "2 hours ago", "in 3 days", "now" in the given language (Intl.RelativeTimeFormat). */
export function relativeTime(value: DateInput, now: DateInput = new Date(), lang = 'en'): string {
  const diff = +toDate(value) - +toDate(now);
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
  if (abs < 45e3) return rtf.format(0, 'second');
  for (const [unit, ms] of UNITS) if (abs >= ms) return rtf.format(Math.round(diff / ms), unit);
  return rtf.format(Math.sign(diff), 'minute');
}

/** The time for a <time dateTime>, or undefined for an invalid one. */
export const isoTime = (value: DateInput): string | undefined => {
  const d = toDate(value);
  return Number.isNaN(+d) ? undefined : d.toISOString();
};

/** Full local date and time, for a title attribute next to a relative time. */
export const fullTime = (value: DateInput, lang = 'en'): string => toDate(value).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' });

const midnight = (d: Date): number => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Which day group a time falls in, seen from `now`: 'today' | 'yesterday' | 'week' (last 7 days) | 'older'. */
export function dayBucket(value: DateInput, now: DateInput = new Date()): DayBucket {
  const days = Math.round((midnight(toDate(now)) - midnight(toDate(value))) / 864e5);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return 'week';
  return 'older';
}

/** Items grouped by dayBucket of `item[field]`, groups in time order, item order kept; empty groups left out. */
export function groupByDay<T extends object>(items: Iterable<T>, field = 'time', now: DateInput = new Date()): Array<{ bucket: DayBucket; items: T[] }> {
  const order: DayBucket[] = ['today', 'yesterday', 'week', 'older'];
  const groups = Object.fromEntries(order.map((b) => [b, [] as T[]])) as Record<DayBucket, T[]>;
  for (const it of items) groups[dayBucket((it as Record<string, unknown>)[field] as DateInput, now)].push(it);
  return order.filter((b) => groups[b].length).map((bucket) => ({ bucket, items: groups[bucket] }));
}

const DEFAULT_UNITS: DurationUnits = { d: 'd', h: 'h', m: 'm', s: 's' };

/**
 * A duration as its two largest units: "2d 3h", "2h 15m", "15m", "45s". Negative values use their
 * absolute size (the caller says "overdue"). `units` renames the letters, e.g. { d: 'h', h: 'j', m: 'm', s: 'd' }.
 */
export function formatDuration(ms: number, units: Partial<DurationUnits> = DEFAULT_UNITS): string {
  const u = { ...DEFAULT_UNITS, ...units };
  let rest = Math.floor(Math.abs(ms) / 1000);
  const parts: Array<[number, string]> = [
    [Math.floor(rest / 86400), u.d],
    [Math.floor((rest %= 86400) / 3600), u.h],
    [Math.floor((rest %= 3600) / 60), u.m],
    [rest % 60, u.s],
  ];
  const first = parts.findIndex(([n]) => n > 0);
  if (first < 0) return `0${u.s}`;
  if (first === 3) return `${parts[3][0]}${u.s}`;
  const shown = [parts[first]];
  if (first < 2 && parts[first + 1][0] > 0) shown.push(parts[first + 1]);
  return shown.map(([n, label]) => `${n}${label}`).join(' ');
}

/**
 * Countdown text in a token format: D (days), H / HH (hours), m / mm (minutes), s / ss (seconds),
 * SSS (milliseconds); text in [brackets] stays as is. A missing unit folds into the next smaller one.
 */
export function formatCountdown(ms: number, format = 'HH:mm:ss'): string {
  let rest = Math.max(0, ms);
  const literals: string[] = [];
  const fmt = format.replace(/\[([^\]]*)\]/g, (_, text) => `{${literals.push(text) - 1}}`);
  const take = (size: number): number => {
    const n = Math.floor(rest / size);
    rest -= n * size;
    return n;
  };
  // a unit missing from the format folds into the next smaller one (no H: the minutes hold the hours)
  const values: Record<string, number> = {};
  for (const [token, size] of [['D', 864e5], ['H', 36e5], ['m', 6e4], ['s', 1e3]] as const) if (fmt.includes(token)) values[token] = take(size);
  // milliseconds stay below 1000 (a format without seconds drops them, rather than reading 5500 as '550')
  values.S = rest % 1000;
  return fmt
    .replace(/D+|H+|m+|s+|S+/g, (token) => {
      const v = values[token[0]];
      return String(token[0] === 'S' ? String(v).padStart(3, '0').slice(0, token.length) : v).padStart(token[0] === 'S' ? 0 : token.length, '0');
    })
    .replace(/\{(\d+)\}/g, (_, i) => literals[Number(i)]);
}
