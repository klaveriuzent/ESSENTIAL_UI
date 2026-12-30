/*
 * Date and layout math for Gantt (no JSX, so node:test can import it). Dates are whole days:
 * day numbers counted in UTC from 1970-01-01, so time zones and daylight saving never shift a bar.
 */
import { dayDate, dayNumber, weekdayOf } from './chartLayouts.ts';

export { dayDate, dayNumber, weekdayOf };

/** Pixels per day for each zoom level. */
export const SCALE_PX = { day: 32, week: 14, month: 4.5 };

/** Gantt zoom level. */
export type GanttScale = keyof typeof SCALE_PX;

/** A task as given: start / end are Dates or 'YYYY-MM-DD' strings (end inclusive). */
export interface GanttTaskInput {
  id?: string | number;
  name?: string;
  start?: unknown;
  end?: unknown;
  milestone?: boolean;
  progress?: number;
  group?: unknown;
}

/** Fields normalizeTasks() adds: s = start day, e = the day after the end, progress 0..1 or null. */
export interface GanttTaskDays {
  id: string | number | undefined;
  s: number;
  e: number;
  days: number;
  milestone: boolean;
  progress: number | null;
}

/** A header cell of headerCells(): day numbers from..to and the date it starts on. */
export interface GanttHeaderCell {
  from: number;
  to: number;
  date: Date;
  weekend?: boolean;
}

/** A display row of ganttRows(): a task, or a group summary. */
export type GanttRow<T> =
  | { type: 'task'; task: T }
  | { type: 'group'; name: string; s: number; e: number; progress: number | null; count: number; open: boolean };

/**
 * Tasks made ready to draw: [{ ...task, s, e, days, milestone }] with s = start day and e = the day
 * after the end (end is inclusive in the data). A task without an end, or a milestone, lasts 0 days at
 * its start. Tasks without a readable start are dropped.
 */
export function normalizeTasks<T extends GanttTaskInput>(tasks: readonly (T | null | undefined)[] | null | undefined): (Omit<T, keyof GanttTaskDays> & GanttTaskDays)[] {
  const out: (Omit<T, keyof GanttTaskDays> & GanttTaskDays)[] = [];
  for (const t of (Array.isArray(tasks) ? tasks : []) as readonly (T | null | undefined)[]) {
    const s = dayNumber(t?.start);
    if (s == null) continue;
    const task = t!; // a missing task has no start, so it was skipped above
    const endDay = dayNumber(task.end);
    const milestone = !!task.milestone || endDay == null;
    const e = milestone ? s : Math.max(s, endDay!) + 1;
    out.push({ ...task, id: task.id ?? task.name, s, e, days: e - s, milestone, progress: clamp01(task.progress) });
  }
  return out;
}

const clamp01 = (p: unknown): number | null => (Number.isFinite(p) ? Math.min(1, Math.max(0, (p as number) > 1 ? (p as number) / 100 : (p as number))) : null);

/** First day of the month / week (Monday) holding day n. */
export function monthStart(n: number): number {
  const d = dayDate(n);
  return dayNumber(new Date(d.getUTCFullYear(), d.getUTCMonth(), 1))!;
}
export const weekStart = (n: number): number => n - ((weekdayOf(n) + 6) % 7);

/** ISO week number (1..53) of day n: weeks start on Monday, week 1 holds the first Thursday of the year. */
export function weekNumber(n: number): number {
  const thursday = weekStart(n) + 3;
  const jan1 = dayNumber(new Date(dayDate(thursday).getUTCFullYear(), 0, 1))!;
  return Math.floor((thursday - jan1) / 7) + 1;
}

/** Days in the month that holds day n. */
export function monthLength(n: number): number {
  const d = dayDate(n);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
}

/**
 * Visible day range for the tasks at a zoom level, padded and aligned: [from, to) day numbers.
 * Day zoom: from the Monday before the first task to 7 days after the last; week zoom: whole weeks
 * plus one either side; month zoom: whole months plus one after.
 */
export function timeRange(tasks: readonly { s: number; e: number }[], scale?: GanttScale | string, today?: number | null): [number, number] {
  if (!tasks.length) {
    const t = today ?? dayNumber(new Date())!;
    return [weekStart(t), weekStart(t) + 28];
  }
  let lo = Math.min(...tasks.map((t) => t.s));
  let hi = Math.max(...tasks.map((t) => t.e));
  if (today != null && today >= lo - 31 && today <= hi + 31) {
    lo = Math.min(lo, today);
    hi = Math.max(hi, today + 1);
  }
  if (scale === 'month') {
    const from = monthStart(lo);
    let to = monthStart(hi - 1);
    to += monthLength(to);
    return [from, to + monthLength(to)];
  }
  if (scale === 'week') return [weekStart(lo) - 7, weekStart(hi - 1) + 14];
  return [weekStart(lo), hi + 7];
}

/**
 * Header cells for a range: { top: [{ from, to, date }], bottom: [{ from, to, date }] } where top is
 * months (day / week zoom) or years (month zoom) and bottom is days, weeks or months. from / to are
 * day numbers, clipped to the range.
 */
export function headerCells(from: number, to: number, scale?: GanttScale | string): { top: GanttHeaderCell[]; bottom: GanttHeaderCell[] } {
  const top: GanttHeaderCell[] = [];
  const bottom: GanttHeaderCell[] = [];
  const clip = (a: number, b: number): [number, number] => [Math.max(from, a), Math.min(to, b)];
  if (scale === 'month') {
    for (let m = monthStart(from); m < to; m += monthLength(m)) {
      const [a, b] = clip(m, m + monthLength(m));
      bottom.push({ from: a, to: b, date: dayDate(m) });
    }
    let y = dayNumber(new Date(dayDate(from).getUTCFullYear(), 0, 1))!;
    while (y < to) {
      const next = dayNumber(new Date(dayDate(y).getUTCFullYear() + 1, 0, 1))!;
      const [a, b] = clip(y, next);
      top.push({ from: a, to: b, date: dayDate(y) });
      y = next;
    }
    return { top, bottom };
  }
  if (scale === 'week') {
    for (let w = weekStart(from); w < to; w += 7) {
      const [a, b] = clip(w, w + 7);
      bottom.push({ from: a, to: b, date: dayDate(w) });
    }
  } else {
    for (let d = from; d < to; d++) bottom.push({ from: d, to: d + 1, date: dayDate(d), weekend: weekdayOf(d) === 0 || weekdayOf(d) === 6 });
  }
  for (let m = monthStart(from); m < to; m += monthLength(m)) {
    const [a, b] = clip(m, m + monthLength(m));
    top.push({ from: a, to: b, date: dayDate(m) });
  }
  return { top, bottom };
}

/**
 * Rows in display order: tasks grouped by `group` (first-seen order), each group preceded by a
 * summary row { type: 'group', name, s, e, progress, count } unless the group is collapsed.
 * Tasks without a group come first, ungrouped.
 */
export function ganttRows<T extends { group?: unknown; s: number; e: number; days: number; milestone: boolean; progress: number | null }>(
  tasks: readonly T[],
  collapsed: ReadonlySet<string> = new Set(),
): GanttRow<T>[] {
  const loose = tasks.filter((t) => t.group == null);
  const groups: string[] = [];
  const byName = new Map<string, T[]>();
  for (const t of tasks) {
    if (t.group == null) continue;
    const name = String(t.group);
    if (!byName.has(name)) {
      byName.set(name, []);
      groups.push(name);
    }
    byName.get(name)!.push(t);
  }
  const rows = loose.map((t): GanttRow<T> => ({ type: 'task', task: t }));
  for (const name of groups) {
    const list = byName.get(name)!;
    const s = Math.min(...list.map((t) => t.s));
    const e = Math.max(...list.map((t) => t.e));
    const timed = list.filter((t) => !t.milestone && t.progress != null);
    const total = timed.reduce((sum, t) => sum + t.days, 0);
    const progress = total ? timed.reduce((sum, t) => sum + t.days * t.progress!, 0) / total : null;
    rows.push({ type: 'group', name, s, e, progress, count: list.length, open: !collapsed.has(name) });
    if (!collapsed.has(name)) for (const t of list) rows.push({ type: 'task', task: t });
  }
  return rows;
}

/**
 * Finish-to-start arrow from a task bar's end (x1, y1) to another's start (x2, y2): an elbow path that
 * leaves to the right, drops to the target row and enters from the left, going around when the target
 * starts before the source ends.
 */
export function dependencyPath(x1: number, y1: number, x2: number, y2: number, rowHeight: number): string {
  const out = 8;
  if (x2 - x1 >= out * 2) {
    const mx = x1 + out;
    return `M${x1} ${y1}H${mx}V${y2}H${x2 - 1}`;
  }
  const mid = y1 + (y2 > y1 ? rowHeight / 2 : -rowHeight / 2);
  return `M${x1} ${y1}H${x1 + out}V${mid}H${x2 - out}V${y2}H${x2 - 1}`;
}

/**
 * True when a task should be done by `today` but is not: its last day (a milestone: its day) lies before
 * today and its progress is below 100%. A task without progress, or without a today, is never late.
 */
export function isLate(task: { s: number; e: number; milestone: boolean; progress: number | null }, today: number | null | undefined): boolean {
  if (today == null || task.progress == null || task.progress >= 1) return false;
  return task.milestone ? task.s < today : task.e <= today;
}

/** Texts ganttTaskText() needs (a subset of the Gantt locale). */
export interface GanttTextLocale {
  start: string;
  end: string;
  duration: (n: number) => string;
  progress: string;
  milestone: string;
  after: string;
  late: string;
  hiddenIn: (group: string) => string;
}

/**
 * One line that reads a task out, e.g. "Review bids, start 9 Dec 2026, end 15 Dec 2026, 7 days, progress 20%,
 * after Send RFQ". `date(day)` formats a day number; `dependency(id)` gives the name of an earlier task and the
 * collapsed group it hides in (if any); `lang` lowercases the labels the way the language does.
 */
export function ganttTaskText(
  task: { name?: string; s: number; e: number; days: number; milestone: boolean; progress: number | null; dependencies?: readonly (string | number)[] },
  opts: { locale: GanttTextLocale; date: (day: number) => string; dependency?: (id: string | number) => { name: string; hiddenIn?: string | null } | null; today?: number | null; lang?: string },
): string {
  const { locale, date, dependency, today, lang } = opts;
  const lower = (s: string) => {
    try {
      return s.toLocaleLowerCase(lang || undefined);
    } catch {
      return s.toLowerCase();
    }
  };
  const parts: string[] = [task.name ?? ''];
  if (task.milestone) parts.push(`${lower(locale.milestone)} ${date(task.s)}`);
  else parts.push(`${lower(locale.start)} ${date(task.s)}`, `${lower(locale.end)} ${date(task.e - 1)}`, locale.duration(task.days));
  if (task.progress != null) parts.push(`${lower(locale.progress)} ${Math.round(task.progress * 100)}%`);
  if (isLate(task, today)) parts.push(lower(locale.late));
  const deps = (task.dependencies ?? []).map((id) => {
    const d = dependency?.(id);
    if (!d) return String(id);
    return d.hiddenIn != null ? `${d.name} (${locale.hiddenIn(d.hiddenIn)})` : d.name;
  });
  if (deps.length) parts.push(`${lower(locale.after)} ${deps.join(', ')}`);
  return parts.filter(Boolean).join(', ');
}
