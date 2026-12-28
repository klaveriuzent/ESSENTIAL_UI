/*
 * Time math for Scheduler, kept free of React so tests/core/scheduler.test.js can run it.
 * Everything is local time. Days travel as 'YYYY-MM-DD', moments as 'YYYY-MM-DDTHH:mm' (or Date).
 */

/** A day or moment as events and props take it: a Date, 'YYYY-MM-DD', 'YYYY-MM-DDTHH:mm', or epoch ms. */
export type DateInput = Date | string | number | null | undefined;

/** The fields of a Scheduler event these helpers read (other fields are kept as they are). */
export interface SchedulerEventBase {
  start: DateInput;
  end: DateInput;
  resource?: unknown;
}

/** An event after normalizeEvents: start / end as Dates in _s / _e. */
export type NormalizedEvent<E extends SchedulerEventBase = SchedulerEventBase> = E & { _s: Date; _e: Date };

/** One slot of a working day. */
export interface Slot {
  index: number;
  minutes: number;
  label: string;
  hourStart: boolean;
}

/** A clipped range (clipRange). */
export interface ClippedRange {
  start: Date;
  end: Date;
  clippedStart: boolean;
  clippedEnd: boolean;
}

/** A busy stretch: start / end Dates. */
export interface BusyPart {
  start: Date;
  end: Date;
}

export type SchedulerView = 'day' | 'week' | (string & {});

const MIN = 6e4;
export const pad = (n: number): string => String(n).padStart(2, '0');

/** 'YYYY-MM-DD' of a local date. */
export const dayKey = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** 'HH:mm' of a local date. */
export const timeKey = (d: Date): string => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** 'YYYY-MM-DDTHH:mm' of a local date: the format onSlotClick hands back, and events accept. */
export const toLocalISO = (d: Date): string => `${dayKey(d)}T${timeKey(d)}`;

/**
 * A Date from a Date, a 'YYYY-MM-DD' day (local midnight), or a date-time string. Strings without a
 * zone ('2026-12-04T09:00') are local time; with 'Z' or an offset they follow it. Invalid → null.
 */
export function toDate(v: DateInput): Date | null {
  if (v == null || v === '') return null;
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : new Date(v.getTime());
  if (typeof v === 'number') return new Date(v);
  const s = String(v);
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (day) return new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3]));
  const local = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(s);
  if (local) return new Date(Number(local[1]), Number(local[2]) - 1, Number(local[3]), Number(local[4]), Number(local[5]), Number(local[6] ?? 0));
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Local midnight of a date. */
export const startOfDay = (d: Date): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** First day of the week holding `d`; weekStartsOn 0 = Sunday, 1 = Monday. */
export const startOfWeek = (d: Date, weekStartsOn = 1): Date => addDays(startOfDay(d), -((d.getDay() - weekStartsOn + 7) % 7));

/** The days shown: one for the day view, `weekDays` from the start of the week for the week view. */
export function visibleDays(
  date: DateInput,
  view: SchedulerView,
  { weekStartsOn = 1, weekDays = 7 }: { weekStartsOn?: number; weekDays?: number } = {},
): Date[] {
  const d = startOfDay(toDate(date) ?? new Date());
  if (view !== 'week') return [d];
  const first = startOfWeek(d, weekStartsOn);
  return Array.from({ length: weekDays }, (_, i) => addDays(first, i));
}

/** The date one step back or forward (a day or a week); 0 = today. */
export function stepDate(date: DateInput, view: SchedulerView, dir: number, today: Date = new Date()): Date {
  if (dir === 0) return startOfDay(today);
  return addDays(startOfDay(toDate(date) ?? today), dir * (view === 'week' ? 7 : 1));
}

/** Start and end of the working window of a day (endHour 24 = next midnight). */
export const dayWindow = (day: Date, startHour: number, endHour: number): [Date, Date] => [new Date(day.getFullYear(), day.getMonth(), day.getDate(), startHour), new Date(day.getFullYear(), day.getMonth(), day.getDate(), endHour)];

/** Slots of a working day: { index, minutes (from midnight), label 'HH:mm', hourStart }. */
export function buildSlots(startHour = 8, endHour = 17, slotMinutes = 30): Slot[] {
  const step = Math.max(5, slotMinutes);
  const out: Slot[] = [];
  for (let m = startHour * 60, i = 0; m < endHour * 60; m += step, i++) {
    out.push({
      index: i,
      minutes: m,
      label: `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`,
      hourStart: m % 60 === 0,
    });
  }
  return out;
}

/** Start and end Date of slots a..b (inclusive, either order) on `day`. */
export function slotRange(day: Date, a: number, b: number, startHour: number, slotMinutes: number): [Date, Date] {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  // wall-clock minutes (the Date constructor carries them over), so a daylight saving change keeps the labels
  const at = (m: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), startHour, m);
  return [at(lo * slotMinutes), at((hi + 1) * slotMinutes)];
}

/** Events with start / end as Dates; events without a valid range are dropped, end before start is swapped. */
export function normalizeEvents<E extends SchedulerEventBase>(events: readonly E[] = []): NormalizedEvent<E>[] {
  const out: NormalizedEvent<E>[] = [];
  for (const e of events) {
    let s = toDate(e.start);
    let en = toDate(e.end);
    if (!s || !en) continue;
    if (en < s) [s, en] = [en, s];
    out.push({ ...e, _s: s, _e: en });
  }
  return out;
}

/**
 * The part of [start, end) inside [from, to), or null when they do not meet. A zero-length event
 * (start = end) inside the window still shows, as a sliver.
 */
export function clipRange(start: Date, end: Date, from: Date, to: Date): ClippedRange | null {
  const s = start.getTime();
  const e = end.getTime();
  if (e < from.getTime() || s >= to.getTime() || (e === from.getTime() && e !== s)) return null;
  return {
    start: new Date(Math.max(s, from.getTime())),
    end: new Date(Math.min(e, to.getTime())),
    clippedStart: s < from.getTime(),
    clippedEnd: e > to.getTime(),
  };
}

/** Minutes from `from` to `d`, as a share (0..1) of `total` minutes. */
export const share = (d: Date, from: Date, totalMinutes: number): number => (d.getTime() - from.getTime()) / MIN / totalMinutes;

/**
 * Lays out overlapping items side by side. Items need `start` and `end` (Date or number). Returns
 * the items (sorted by start) with `col` (0-based) and `cols` (columns in its overlap cluster), so
 * an item takes 1/cols of the space at position col. Items that only touch (end = next start) do
 * not overlap.
 */
export function overlapColumns<T extends { start: Date | number; end: Date | number }>(items: readonly T[]): (T & { col: number; cols: number })[] {
  const t = (v: Date | number): number => (v instanceof Date ? v.getTime() : v);
  const sorted = [...items].sort((a, b) => t(a.start) - t(b.start) || t(b.end) - t(a.end));
  const out: (T & { col: number; cols: number })[] = [];
  let cluster: (T & { col: number; cols: number })[] = [];
  let colEnds: number[] = []; // end time per column in the current cluster
  let clusterEnd = -Infinity;
  const close = () => {
    for (const it of cluster) it.cols = colEnds.length;
    cluster = [];
    colEnds = [];
  };
  for (const item of sorted) {
    const s = t(item.start);
    const e = Math.max(t(item.end), s + 1); // zero-length items still take a column
    if (cluster.length && s >= clusterEnd) close();
    let col = colEnds.findIndex((end) => end <= s);
    if (col === -1) {
      col = colEnds.length;
      colEnds.push(e);
    } else colEnds[col] = e;
    const placed = { ...item, col, cols: 1 };
    cluster.push(placed);
    out.push(placed);
    clusterEnd = cluster.length === 1 ? e : Math.max(clusterEnd, e);
  }
  close();
  return out;
}

/** Most columns any cluster needs. */
export const maxColumns = (laid: readonly { cols: number }[]): number => laid.reduce((m, it) => Math.max(m, it.cols), 1);

/** Events of one resource that meet [from, to), clipped to it and sorted by start. */
export function eventsIn<E extends SchedulerEventBase>(
  events: readonly NormalizedEvent<E>[],
  resource: unknown,
  from: Date,
  to: Date,
): ({ event: NormalizedEvent<E> } & ClippedRange)[] {
  const out: ({ event: NormalizedEvent<E> } & ClippedRange)[] = [];
  for (const e of events) {
    if (e.resource !== resource) continue;
    const c = clipRange(e._s, e._e, from, to);
    if (c) out.push({ event: e, ...c });
  }
  return out.sort((a, b) => a.start.getTime() - b.start.getTime() || b.end.getTime() - a.end.getTime());
}

/** Busy stretches merged into non-overlapping [start, end] pairs (Dates), for an occupancy strip. */
export function mergeBusy(parts: readonly BusyPart[]): BusyPart[] {
  const sorted = [...parts].sort((a, b) => a.start.getTime() - b.start.getTime());
  const out: BusyPart[] = [];
  for (const p of sorted) {
    const last = out[out.length - 1];
    if (last && p.start <= last.end) {
      if (p.end > last.end) last.end = p.end;
    } else out.push({ start: p.start, end: p.end });
  }
  return out;
}

/** Index of each slot that overlaps a busy part: Set of slot indexes. */
export function busySlots(parts: readonly BusyPart[], slots: readonly Slot[], day: Date, slotMinutes: number): Set<number> {
  const set = new Set<number>();
  for (const p of parts) {
    for (const s of slots) {
      const from = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, s.minutes);
      const to = new Date(from.getTime() + slotMinutes * MIN);
      if (p.start < to && (p.end > from || (p.start.getTime() === p.end.getTime() && p.start >= from))) set.add(s.index);
    }
  }
  return set;
}

/**
 * First free slot of a day, at or after `after` (a Date; e.g. now on today), or -1. Busy parts come
 * from eventsIn(); `skip(start, end)` can rule out more slots (e.g. disabled ones).
 */
export function firstFreeSlot(
  parts: readonly BusyPart[],
  slots: readonly Slot[],
  day: Date,
  slotMinutes: number,
  after?: Date | null,
  skip?: (start: Date, end: Date) => boolean,
): number {
  const busy = busySlots(parts, slots, day, slotMinutes);
  for (const s of slots) {
    const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, s.minutes);
    const end = new Date(start.getTime() + slotMinutes * MIN);
    if (after && end <= after) continue;
    if (!busy.has(s.index) && !skip?.(start, end)) return s.index;
  }
  return -1;
}

/**
 * Keyboard move in a rows × cols grid. Returns the new [row, col] or null when the key is not a
 * move. Home / End go to the first / last column (with Ctrl: first / last row too).
 */
export function moveCell([row, col]: [number, number], key: string, rows: number, cols: number, ctrl = false): [number, number] | null {
  const clamp = (v: number, max: number): number => Math.max(0, Math.min(max - 1, v));
  switch (key) {
    case 'ArrowLeft':
      return [row, clamp(col - 1, cols)];
    case 'ArrowRight':
      return [row, clamp(col + 1, cols)];
    case 'ArrowUp':
      return [clamp(row - 1, rows), col];
    case 'ArrowDown':
      return [clamp(row + 1, rows), col];
    case 'Home':
      return [ctrl ? 0 : row, 0];
    case 'End':
      return [ctrl ? rows - 1 : row, cols - 1];
    default:
      return null;
  }
}

const timeFormats = new Map<string, Intl.DateTimeFormat>();

/**
 * Clock time of a date in the habit of a language, 24-hour: '09.00' for 'id-ID', '09:00' for 'en-US'.
 * For display only; callbacks keep 'YYYY-MM-DDTHH:mm' (toLocalISO). An unknown language falls back to the default one.
 */
export function formatTime(d: Date, lang?: string): string {
  const k = lang ?? '';
  let f = timeFormats.get(k);
  if (!f) {
    const opts: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
    try {
      f = new Intl.DateTimeFormat(lang || undefined, opts);
    } catch {
      f = new Intl.DateTimeFormat(undefined, opts);
    }
    timeFormats.set(k, f);
  }
  return f.format(d);
}

/**
 * Bookings that overlap another booking of the same resource: a Map from each such event to the events it
 * clashes with. Cancelled events never clash; events that only touch (end = next start) do not either.
 */
export function conflictsOf<E extends SchedulerEventBase & { status?: unknown }>(events: readonly NormalizedEvent<E>[]): Map<NormalizedEvent<E>, NormalizedEvent<E>[]> {
  const byResource = new Map<unknown, NormalizedEvent<E>[]>();
  for (const e of events) {
    if (e.status === 'cancelled') continue;
    const group = byResource.get(e.resource);
    if (group) group.push(e);
    else byResource.set(e.resource, [e]);
  }
  const out = new Map<NormalizedEvent<E>, NormalizedEvent<E>[]>();
  const add = (a: NormalizedEvent<E>, b: NormalizedEvent<E>) => {
    const list = out.get(a);
    if (list) list.push(b);
    else out.set(a, [b]);
  };
  for (const group of byResource.values()) {
    const sorted = [...group].sort((a, b) => a._s.getTime() - b._s.getTime());
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length && sorted[j]._s < sorted[i]._e; j++) {
        if (sorted[j]._s.getTime() === sorted[j]._e.getTime()) continue; // a zero-length marker clashes with nothing
        add(sorted[i], sorted[j]);
        add(sorted[j], sorted[i]);
      }
    }
  }
  return out;
}
