/*
 * Time-of-day helpers for TimePicker (plain module, no React, tested with node --test).
 * A time is handled as seconds since midnight (0 .. 86399); values are 'HH:mm' or 'HH:mm:ss' strings (24h).
 */

/** Hour, minute and second of a time of day. */
export interface TimeParts {
  h: number;
  m: number;
  s: number;
}

/** The disabledTime() result: which hours / minutes / seconds may not be picked. */
export interface DisabledTimeRules {
  disabledHours?: () => number[];
  disabledMinutes?: (hour: number) => number[];
  disabledSeconds?: (hour: number, minute: number) => number[];
}

/** (h, m, s) => whether that time may be picked. */
export type TimeAllowed = (h: number, m?: number, s?: number) => boolean;

export interface MakeAllowedOptions {
  min?: string | null;
  max?: string | null;
  disabledTime?: () => DisabledTimeRules | null | undefined;
  filter?: (sec: number) => boolean;
}

export interface TimeGridOptions {
  hourStep?: number;
  minuteStep?: number;
  secondStep?: number;
  showSeconds?: boolean;
  allowed?: TimeAllowed;
}

/** Column lists and disabled checks of the popup (see timeGrid). */
export interface TimeGrid {
  hours: number[];
  minutes: number[];
  seconds: number[];
  hourOff: (h: number) => boolean;
  minuteOff: (h: number, m: number) => boolean;
  secondOff: (h: number, m: number, s: number) => boolean;
}

export const DAY = 86400;
export const pad = (n: number): string => String(n).padStart(2, '0');

/** h, m, s -> seconds since midnight. */
export const toSeconds = (h: number, m = 0, s = 0): number => h * 3600 + m * 60 + s;

/** seconds -> { h, m, s }. */
export const parts = (sec: number): TimeParts => ({ h: Math.floor(sec / 3600), m: Math.floor((sec % 3600) / 60), s: sec % 60 });

/** Strict value string: 'HH:mm' or 'HH:mm:ss' (also 'H:mm'). Returns seconds or null. */
export function parseValue(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(value.trim());
  if (!m) return null;
  const [h, mi, s] = [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)];
  return h < 24 && mi < 60 && s < 60 ? toSeconds(h, mi, s) : null;
}

/** seconds -> value string 'HH:mm' or 'HH:mm:ss'. */
export function toValue(sec: number | null | undefined, showSeconds = false): string | null {
  if (sec === null || sec === undefined) return null;
  const { h, m, s } = parts(sec);
  return showSeconds ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(h)}:${pad(m)}`;
}

/** 12-hour pieces of an hour: 0 -> { hour: 12, pm: false }, 13 -> { hour: 1, pm: true }. */
export const to12 = (h: number): { hour: number; pm: boolean } => ({ hour: h % 12 || 12, pm: h >= 12 });
/** 12-hour clock back to 0..23. */
export const from12 = (hour: number, pm: boolean): number => (hour % 12) + (pm ? 12 : 0);

/** seconds -> text shown in the field ('08:30', '08:30:15', '08:30 PM'); separator '.' writes '08.30'. */
export function formatTime(
  sec: number | null | undefined,
  { showSeconds = false, use12Hours = false, am = 'AM', pm = 'PM', separator = ':' }: { showSeconds?: boolean; use12Hours?: boolean; am?: string; pm?: string; separator?: string } = {},
): string {
  if (sec === null || sec === undefined) return '';
  const { h, m, s } = parts(sec);
  const tail = showSeconds ? `${separator}${pad(s)}` : '';
  if (!use12Hours) return `${pad(h)}${separator}${pad(m)}${tail}`;
  const t = to12(h);
  return `${pad(t.hour)}${separator}${pad(m)}${tail} ${t.pm ? pm : am}`;
}

/**
 * Typed text -> seconds, or null when it is not a time. Accepts '8:30', '08.30', '0830', '830',
 * '08:30:15', '083015', and with a period suffix '8:30 pm', '8 PM', '8:30 p.m.' (or the locale's am / pm words).
 * Without a suffix the hour is read as 24-hour.
 */
export function parseTime(text: unknown, { am = 'AM', pm = 'PM' }: { am?: string; pm?: string } = {}): number | null {
  if (typeof text !== 'string') return null;
  let t = text.trim().toLowerCase();
  if (!t) return null;
  let period: boolean | null = null;
  const suffixes: [string, boolean][] = [
    [pm.toLowerCase(), true],
    [am.toLowerCase(), false],
    ['p.m.', true],
    ['a.m.', false],
    ['pm', true],
    ['am', false],
  ];
  for (const [word, isPm] of suffixes) {
    if (word && t.endsWith(word)) {
      period = isPm;
      t = t.slice(0, -word.length).trim();
      break;
    }
  }
  let h: number;
  let m = 0;
  let s = 0;
  let match = /^(\d{1,2})(?:[:.](\d{2}))?(?:[:.](\d{2}))?$/.exec(t);
  if (match) {
    // an hour alone ('8') is only a time with a period ('8 pm')
    if (match[2] === undefined && period === null) return null;
    h = Number(match[1]);
    m = Number(match[2] ?? 0);
    s = Number(match[3] ?? 0);
  } else if ((match = /^(\d{1,2})(\d{2})(\d{2})?$/.exec(t))) {
    // compact: 830, 0830, 083015
    if (match[3] !== undefined && match[1].length === 1) return null;
    h = Number(match[1]);
    m = Number(match[2]);
    s = Number(match[3] ?? 0);
  } else return null;
  if (m > 59 || s > 59) return null;
  if (period !== null) {
    if (h < 1 || h > 12) return null;
    h = from12(h, period);
  }
  if (h > 23) return null;
  return toSeconds(h, m, s);
}

/** 0, step, 2*step, ... below `limit`. */
export function stepList(step = 1, limit = 60): number[] {
  const n = Math.max(1, Math.floor(step) || 1);
  const out: number[] = [];
  for (let v = 0; v < limit; v += n) out.push(v);
  return out;
}

/**
 * Rounds a time to the nearest allowed step of each part. When a minute / second step divides 60
 * the rounding carries into the next hour / minute (08:53 with step 15 -> 09:00); otherwise it stays
 * on the last step of that part. Never goes past the last step of the day.
 */
export function snapTime(
  sec: number | null | undefined,
  { hourStep = 1, minuteStep = 1, secondStep = 1, showSeconds = false }: Omit<TimeGridOptions, 'allowed'> = {},
): number | null {
  if (sec === null || sec === undefined) return null;
  let { h, m, s } = parts(sec);
  const hours = stepList(hourStep, 24);
  const minutes = stepList(minuteStep, 60);
  const seconds = showSeconds ? stepList(secondStep, 60) : [0];
  const near = (v: number, list: number[]): number => list.reduce((best, x) => (Math.abs(x - v) < Math.abs(best - v) ? x : best), list[0]);
  const round = (v: number, step: number, list: number[], limit: number): { v: number; carry: number } => {
    const r = Math.round(v / step) * step;
    if (r < limit) return { v: near(r, list), carry: 0 };
    return limit % step === 0 ? { v: 0, carry: 1 } : { v: list[list.length - 1], carry: 0 };
  };
  if (showSeconds) {
    const r = round(s, seconds[1] ?? 60, seconds, 60);
    s = r.v;
    m += r.carry;
  } else s = 0;
  if (m >= 60) {
    m = 0;
    h += 1;
  }
  const rm = round(m, minutes[1] ?? 60, minutes, 60);
  m = rm.v;
  h += rm.carry;
  if (h > 23) {
    // rounded past midnight: the last step of the day
    return toSeconds(hours[hours.length - 1], minutes[minutes.length - 1], seconds[seconds.length - 1]);
  }
  if (!hours.includes(h)) h = near(h, hours);
  return toSeconds(h, m, s);
}

/**
 * Builds the "may this time be picked" check from min / max ('HH:mm[:ss]', inclusive),
 * disabledTime() => { disabledHours?(), disabledMinutes?(hour), disabledSeconds?(hour, minute) }
 * and an extra (sec) => boolean filter (TimeRangePicker uses it for "end after start").
 * Returns (h, m, s) => boolean.
 */
export function makeAllowed({ min, max, disabledTime, filter }: MakeAllowedOptions = {}): TimeAllowed {
  const lo = parseValue(min ?? '');
  const hi = parseValue(max ?? '');
  const rules: DisabledTimeRules = disabledTime?.() ?? {};
  const hours = new Set(rules.disabledHours?.() ?? []);
  const minuteCache = new Map<number, Set<number>>();
  const minutesOf = (h: number): Set<number> => {
    if (!minuteCache.has(h)) minuteCache.set(h, new Set(rules.disabledMinutes?.(h) ?? []));
    return minuteCache.get(h)!;
  };
  return (h: number, m = 0, s = 0) => {
    const sec = toSeconds(h, m, s);
    if (lo !== null && sec < lo) return false;
    if (hi !== null && sec > hi) return false;
    if (hours.has(h) || minutesOf(h).has(m)) return false;
    if (rules.disabledSeconds && rules.disabledSeconds(h, m).includes(s)) return false;
    return filter ? filter(sec) !== false : true;
  };
}

/**
 * Column lists and disabled checks for the popup. options: { hourStep, minuteStep, secondStep, showSeconds, allowed }.
 * hourOff(h) / minuteOff(h, m) / secondOff(h, m, s) say whether no allowed time starts with those parts.
 */
export function timeGrid({ hourStep = 1, minuteStep = 1, secondStep = 1, showSeconds = false, allowed = () => true }: TimeGridOptions = {}): TimeGrid {
  const hours = stepList(hourStep, 24);
  const minutes = stepList(minuteStep, 60);
  const seconds = showSeconds ? stepList(secondStep, 60) : [0];
  const secondOff = (h: number, m: number, s: number): boolean => !allowed(h, m, s);
  const minuteOff = (h: number, m: number): boolean => seconds.every((s) => secondOff(h, m, s));
  const hourOff = (h: number): boolean => minutes.every((m) => minuteOff(h, m));
  return { hours, minutes, seconds, hourOff, minuteOff, secondOff };
}

/** The first time of the day that may be picked, or null. */
export function firstAllowed(grid: TimeGrid): number | null {
  for (const h of grid.hours) {
    if (grid.hourOff(h)) continue;
    for (const m of grid.minutes) {
      if (grid.minuteOff(h, m)) continue;
      for (const s of grid.seconds) if (!grid.secondOff(h, m, s)) return toSeconds(h, m, s);
    }
  }
  return null;
}

/**
 * Keeps the hour and adjusts the later parts to the nearest allowed ones (after a column change made
 * the time disabled, e.g. hour 09 with min 09:30 turns 09:00 into 09:30). Null when the hour has none.
 */
export function fitTime(h: number, m: number, s: number, grid: TimeGrid): number | null {
  if (!grid.secondOff(h, m, s)) return toSeconds(h, m, s);
  // prefer the same minute, then the closest minute at or after it, then any
  const order = (list: number[], v: number): number[] => [...list.filter((x) => x >= v), ...list.filter((x) => x < v).reverse()];
  for (const mm of order(grid.minutes, m)) {
    if (grid.minuteOff(h, mm)) continue;
    for (const ss of order(grid.seconds, mm === m ? s : 0)) if (!grid.secondOff(h, mm, ss)) return toSeconds(h, mm, ss);
  }
  return null;
}

/** Next enabled index from `index` going `dir` (+1 / -1), wrapping around; `index` itself when none. */
export function nextEnabled(count: number, index: number, dir: number, isOff: (index: number) => boolean): number {
  for (let i = 1; i <= count; i++) {
    const j = (((index + dir * i) % count) + count) % count;
    if (!isOff(j)) return j;
  }
  return index;
}

/** Whether a value string may be picked under the given rules (valid, on step, allowed). */
export function isTimeAllowed(value: string | null | undefined, options: TimeGridOptions & MakeAllowedOptions = {}): boolean {
  const sec = parseValue(value ?? '');
  if (sec === null) return false;
  const grid = timeGrid({ ...options, allowed: options.allowed ?? makeAllowed(options) });
  const { h, m, s } = parts(sec);
  return grid.hours.includes(h) && grid.minutes.includes(m) && grid.seconds.includes(options.showSeconds ? s : 0) && !grid.secondOff(h, m, s);
}
