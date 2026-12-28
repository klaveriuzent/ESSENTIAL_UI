/*
 * Time categories of the Line and Area charts: dates turned into period keys ('2026', '2026-03',
 * '2026-03-15'), sorted, and periods with no row added as gaps (null), so a missing month breaks the
 * line instead of vanishing silently (no JSX, so node:test can import it).
 */

/** Period of a time axis. */
export type TimeUnit = 'day' | 'month' | 'year';

const pad = (n: number) => String(n).padStart(2, '0');

function keyOf(y: number, m: number, d: number, unit: TimeUnit): string {
  return unit === 'year' ? String(y) : unit === 'month' ? `${y}-${pad(m)}` : `${y}-${pad(m)}-${pad(d)}`;
}

/**
 * Period key of a date value: a Date, an ISO text ('2026', '2026-03', '2026-03-15', '2026-03-15T08:00')
 * or a text Date.parse reads. null when it is not a date, or when it is less precise than `unit`
 * (e.g. '2026' on a month axis).
 */
export function timeKey(value: unknown, unit: TimeUnit): string | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : keyOf(value.getFullYear(), value.getMonth() + 1, value.getDate(), unit);
  if (typeof value !== 'string') return null;
  const s = value.trim();
  const iso = /^(\d{4})(?:-(\d{1,2})(?:-(\d{1,2}))?)?(?:[T ].*)?$/.exec(s);
  if (iso) {
    const [, y, m, d] = iso;
    if ((unit !== 'year' && m === undefined) || (unit === 'day' && d === undefined)) return null;
    const mm = Number(m ?? 1);
    const dd = Number(d ?? 1);
    if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
    return keyOf(Number(y), mm, dd, unit);
  }
  if (!/[a-z]/i.test(s)) return null; // plain numbers are not dates
  const t = Date.parse(s);
  if (Number.isNaN(t)) return null;
  const dt = new Date(t);
  return keyOf(dt.getFullYear(), dt.getMonth() + 1, dt.getDate(), unit);
}

/** The period after `key`. */
function next(key: string, unit: TimeUnit): string {
  const [y, m = 1, d = 1] = key.split('-').map(Number);
  if (unit === 'year') return String(y + 1);
  if (unit === 'month') return m === 12 ? `${y + 1}-01` : `${y}-${pad(m + 1)}`;
  const dt = new Date(Date.UTC(y, m - 1, d + 1));
  return keyOf(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate(), unit);
}

/**
 * Categories turned into a full run of periods from the first to the last, in time order, with the
 * values moved along: a period without a row gets null in every series. Rows of the same period are
 * summed. Returns null (keep the categories as they are) when a category is not a date or the run
 * would be longer than `limit` periods.
 */
export function fillTimeGaps(
  categories: readonly string[],
  seriesValues: readonly (readonly (number | null | undefined)[])[],
  unit: TimeUnit,
  limit = 1000,
): { categories: string[]; values: (number | null)[][] } | null {
  if (!categories.length) return null;
  const keys = categories.map((c) => timeKey(c, unit));
  if (keys.some((k) => k === null)) return null;
  const sorted = [...new Set(keys as string[])].sort();
  const all: string[] = [];
  for (let k = sorted[0]; ; k = next(k, unit)) {
    all.push(k);
    if (k >= sorted[sorted.length - 1]) break;
    if (all.length >= limit) return null;
  }
  const at = new Map(all.map((k, i) => [k, i]));
  const values = seriesValues.map((vs) => {
    const out: (number | null)[] = all.map(() => null);
    keys.forEach((k, i) => {
      const v = vs[i];
      if (v == null) return;
      const j = at.get(k as string)!;
      out[j] = (out[j] ?? 0) + v;
    });
    return out;
  });
  return { categories: all, values };
}

/** A period key as text for people, e.g. 'Mar 2026' / 'Mar 2026' (id) / '15 Mar 2026'. */
export function formatTimeKey(key: string, unit: TimeUnit, locale?: string): string {
  const [y, m = 1, d = 1] = key.split('-').map(Number);
  if (!Number.isFinite(y)) return key;
  if (unit === 'year') return String(y);
  const opts: Intl.DateTimeFormatOptions = unit === 'month' ? { month: 'short', year: 'numeric', timeZone: 'UTC' } : { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' };
  try {
    return new Intl.DateTimeFormat(locale || 'id-ID', opts).format(new Date(Date.UTC(y, m - 1, d)));
  } catch {
    return key;
  }
}
