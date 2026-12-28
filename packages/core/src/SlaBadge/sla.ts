import { toDate } from '../time.ts';

/**
 * The state of a deadline at `now` (ms):
 * - remaining  ms until the deadline (negative = overdue); measured at doneAt when the work is finished
 * - elapsed    share of the time from start to deadline used, 0..1+ (null without start)
 * - tone       'ok' | 'warn' (deadline near) | 'over' (passed) | 'done' (finished in time) | 'late' (finished after it)
 *
 * The deadline is near when less than `warnBefore` ms remain; without warnBefore, when `warnAt` (default 75%)
 * of the time since start is used; without start, in the last hour.
 */
/** A point in time: a Date, a timestamp (ms), an ISO string or a plain 'YYYY-MM-DD'. */
type TimeValue = Date | number | string;

/** Deadline state tone (see slaState). */
export type SlaTone = 'ok' | 'warn' | 'over' | 'done' | 'late';

export function slaState({
  deadline,
  start,
  now = Date.now(),
  warnBefore,
  warnAt = 0.75,
  doneAt,
}: {
  deadline: TimeValue;
  start?: TimeValue | null;
  now?: number;
  warnBefore?: number | null;
  warnAt?: number;
  doneAt?: TimeValue | null;
}): { remaining: number; elapsed: number | null; tone: SlaTone } {
  const end = toDate(deadline).getTime();
  const at = doneAt ? toDate(doneAt).getTime() : now;
  const remaining = end - at;
  const from = start != null ? toDate(start).getTime() : null;
  const total = from != null ? end - from : 0;
  const elapsed = total > 0 && from != null ? Math.max(0, (at - from) / total) : null;
  let tone: SlaTone;
  if (doneAt) tone = remaining >= 0 ? 'done' : 'late';
  else if (remaining < 0) tone = 'over';
  else if (warnBefore != null) tone = remaining <= warnBefore ? 'warn' : 'ok';
  else if (elapsed != null) tone = elapsed >= warnAt ? 'warn' : 'ok';
  else tone = remaining <= 36e5 ? 'warn' : 'ok';
  return { remaining, elapsed, tone };
}

/** Unit words for spokenDuration: [one, many] per unit. */
export type DurationWords = Record<'d' | 'h' | 'm' | 's', readonly string[]>;

const DEFAULT_WORDS: DurationWords = { d: ['day', 'days'], h: ['hour', 'hours'], m: ['minute', 'minutes'], s: ['second', 'seconds'] };

/**
 * A duration in full words, for screen readers: its two largest units, like formatDuration ("2 days 5 hours",
 * "1 hour 15 minutes", "45 seconds"). Negative values use their absolute size.
 */
export function spokenDuration(ms: number, words: Partial<DurationWords> = DEFAULT_WORDS): string {
  const w = { ...DEFAULT_WORDS, ...words };
  let rest = Math.floor(Math.abs(ms) / 1000);
  const parts: Array<[number, readonly string[]]> = [
    [Math.floor(rest / 86400), w.d],
    [Math.floor((rest %= 86400) / 3600), w.h],
    [Math.floor((rest %= 3600) / 60), w.m],
    [rest % 60, w.s],
  ];
  const say = ([n, [one, many = one]]: [number, readonly string[]]) => `${n} ${n === 1 ? one : many}`;
  const first = parts.findIndex(([n]) => n > 0);
  if (first < 0) return say([0, w.s]);
  const shown = [parts[first]];
  if (first < 2 && parts[first + 1][0] > 0) shown.push(parts[first + 1]);
  return shown.map(say).join(' ');
}
