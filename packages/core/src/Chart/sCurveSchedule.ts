/*
 * S-curve schedule ("time schedule + kurva S"): a table of work items with their weight spread over the
 * weeks (or months) they run, totals per period, running totals of plan and actual and the deviation.
 * No JSX, so node:test can import it.
 */
import { dayDate, dayNumber } from './chartLayouts.ts';
import { monthStart } from './ganttUtils.ts';
import { colName } from '../xlsx/xlsx.ts';
import { xlsxChart } from '../xlsx/xlsxChart.ts';
import type { XlsxCell, XlsxSheet } from '../xlsx/xlsx.ts';

/** A work item; an item with children is a heading whose weight is theirs. */
export interface ScheduleItem {
  /** Unique key. @default its position, e.g. "1.2" */
  key?: string;
  /** Item number shown in the first column. @default I, II… / A, B… / 1, 2… / a, b… by level */
  code?: string;
  /** Work description. */
  name: string;
  /** Weight, % of the whole project. @default from value, else the sum of its plan cells */
  weight?: number;
  /** Amount (e.g. Rupiah); with values on the items, weights follow value / total value. */
  value?: number;
  /** First day: 'YYYY-MM-DD' or Date. */
  start?: Date | string;
  /** Last day (inclusive): 'YYYY-MM-DD' or Date. @default start */
  end?: Date | string;
  /**
   * Own split per period (index 0 = the first period) instead of spreading it evenly, e.g. from a spreadsheet.
   * With a weight (or value) the numbers are a ratio scaled to that weight; without one they are the weight.
   */
  plan?: readonly (number | null | undefined)[];
  /**
   * Progress reports: % of this item done (0–100, running total) at the end of each period, e.g. [0, 20, 45].
   * The project's actual per period then comes from weight × progress. Periods after its last number keep it.
   */
  progress?: readonly (number | null | undefined)[];
  /** Sub-items. */
  children?: readonly ScheduleItem[];
}

/** A stretch with no work (e.g. a holiday): periods inside it get no plan and the curve stays flat. */
export interface ScheduleHoliday {
  start: Date | string;
  end: Date | string;
  label?: string;
}

/** Options of scheduleLayout(). */
export interface ScheduleOptions {
  /** First day of the schedule; periods count from it. @default the earliest item start */
  start?: Date | string;
  /** Last day. @default the latest item end */
  end?: Date | string;
  /** Length of a period. @default 'week' */
  step?: 'week' | 'month';
  /** Periods without work. */
  holidays?: readonly ScheduleHoliday[];
  /** Actual weight (%) per period, from the progress reports; null or missing = not reported yet. @default from the items' progress */
  actual?: readonly (number | null | undefined)[];
}

/** One period (column) of the schedule. */
export interface SchedulePeriod {
  index: number;
  /** First and last day, 'YYYY-MM-DD'. */
  start: string;
  end: string;
  /** Year and month of the first day, 'YYYY-MM' (the month header). */
  month: string;
  /** The holiday label when the whole period is a holiday ('' when it has none), else null. */
  holiday: string | null;
}

/** One row of the schedule. */
export interface ScheduleRow {
  key: string;
  code: string;
  name: string;
  /** 0 for top-level items. */
  depth: number;
  /** Has sub-items. */
  group: boolean;
  /** Weight, % of the project. */
  weight: number;
  value: number | null;
  /** Number of periods with work (leaves only). */
  duration: number;
  /** Weight (%) per period; null where the item does not run. For a group: the sum of its items (shown when it is collapsed). */
  cells: (number | null)[];
  /** Weight (%) done in each reported period, from `progress`; null where nothing was done or not reported. */
  actualCells: (number | null)[];
  /** % of the item done at the last report (0–100), null without progress. */
  progress: number | null;
  /** % of the item planned to be done by the last report (0–100), null without reports. */
  planProgress: number | null;
}

/** What scheduleLayout() returns. */
export interface ScheduleLayout {
  periods: SchedulePeriod[];
  rows: ScheduleRow[];
  /** Sum of the weights of the top-level items (100 for a complete plan). */
  totalWeight: number;
  /** Sum of the values, when the items have values. */
  totalValue: number | null;
  planPerPeriod: number[];
  planCumulative: number[];
  /** null for periods not reported yet. */
  actualPerPeriod: (number | null)[];
  actualCumulative: (number | null)[];
  /** actualCumulative - planCumulative (below 0 = behind); null where there is no actual. */
  deviation: (number | null)[];
  /** Number of reported periods (the last one with an actual is reported - 1). */
  reported: number;
  /** The items carry progress reports. */
  itemProgress: boolean;
}

const ROMAN: [number, string][] = [
  [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
];
/** 4 -> "IV". */
export function romanNumeral(n: number): string {
  let out = '';
  let v = Math.max(0, Math.trunc(n));
  for (const [k, s] of ROMAN) while (v >= k) {
    out += s;
    v -= k;
  }
  return out;
}
/** 1 -> "A", 27 -> "AA". */
export function letterCode(n: number): string {
  let out = '';
  for (let v = Math.max(1, Math.trunc(n)); v > 0; v = Math.floor((v - 1) / 26)) out = String.fromCharCode(65 + ((v - 1) % 26)) + out;
  return out;
}
/** Item number by level: I, A, 1, a, then 1 again. */
export function scheduleCode(depth: number, n: number): string {
  if (depth === 0) return romanNumeral(n);
  if (depth === 1) return letterCode(n);
  if (depth === 3) return letterCode(n).toLowerCase();
  return String(n);
}

const num = (v: unknown): number | null => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const clamp = (v: number): number => Math.min(100, Math.max(0, v));
const lastIndex = (a: readonly unknown[] | undefined): number => {
  for (let i = (a?.length ?? 0) - 1; i >= 0; i--) if (num(a![i]) !== null) return i;
  return -1;
};
const firstNull = (a: readonly (number | null)[]): number => {
  const i = a.indexOf(null);
  return i < 0 ? a.length : i;
};
const iso = (n: number): string => dayDate(n).toISOString().slice(0, 10);
const nextMonth = (n: number): number => {
  const d = dayDate(n);
  return dayNumber(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)))!;
};

/** Every item in order, with its depth (headings before their children). */
function walk(items: readonly ScheduleItem[], depth = 0, path = ''): { item: ScheduleItem; depth: number; key: string; n: number }[] {
  return items.flatMap((item, i) => {
    const key = item.key ?? (path ? `${path}.${i + 1}` : String(i + 1));
    return [{ item, depth, key, n: i + 1 }, ...(item.children?.length ? walk(item.children, depth + 1, key) : [])];
  });
}

/**
 * The schedule table: periods from `start` (weeks start on that day), rows with each item's weight spread
 * evenly over its working periods (holidays skipped) or taken from its own `plan`, totals per period,
 * running totals, and with `actual` the actual running total and the deviation.
 */
export function scheduleLayout(items: readonly ScheduleItem[] | null | undefined, options: ScheduleOptions = {}): ScheduleLayout {
  const list = walk(Array.isArray(items) ? items : []);
  const leaves = list.filter((x) => !x.item.children?.length);
  const dated = leaves.map((x) => ({ s: dayNumber(x.item.start), e: dayNumber(x.item.end ?? x.item.start) }));
  const starts = dated.map((d) => d.s).filter((d): d is number => d !== null);
  const ends = dated.map((d) => d.e ?? d.s).filter((d): d is number => d !== null);
  const step = options.step ?? 'week';
  let first = dayNumber(options.start) ?? (starts.length ? Math.min(...starts) : null);
  const ownPlanLength = Math.max(0, ...leaves.map((x) => x.item.plan?.length ?? 0));
  const last = dayNumber(options.end) ?? (ends.length ? Math.max(...ends) : null);

  // periods
  const periods: SchedulePeriod[] = [];
  if (first !== null) {
    if (step === 'month') first = monthStart(first);
    const holidays = (options.holidays ?? [])
      .map((h) => ({ s: dayNumber(h.start), e: dayNumber(h.end ?? h.start), label: h.label ?? '' }))
      .filter((h): h is { s: number; e: number; label: string } => h.s !== null && h.e !== null);
    for (let a = first, i = 0; (last !== null && a <= last) || i < ownPlanLength || (last === null && i === 0); i++) {
      const b = step === 'month' ? nextMonth(a) : a + 7; // the day after the period
      const h = holidays.find((x) => x.s <= a && x.e >= b - 1);
      periods.push({ index: i, start: iso(a), end: iso(b - 1), month: iso(a).slice(0, 7), holiday: h ? h.label : null });
      a = b;
      if (i > 2000) break; // a runaway range
    }
  }
  const n = periods.length;
  const firstDay = (p: SchedulePeriod) => dayNumber(p.start)!;
  const lastDay = (p: SchedulePeriod) => dayNumber(p.end)!;

  // weights: from the values when the items have them
  const totalValue = leaves.some((x) => num(x.item.value) !== null) ? leaves.reduce((s, x) => s + (num(x.item.value) ?? 0), 0) : null;
  const leafRows = new Map<string, ScheduleRow>();
  for (const [k, x] of leaves.entries()) {
    const own = x.item.plan;
    const value = num(x.item.value);
    const cells: (number | null)[] = Array(n).fill(null);
    let weight = num(x.item.weight) ?? (totalValue && value !== null ? (value / totalValue) * 100 : null);
    if (own?.length) {
      own.forEach((v, i) => {
        if (i < n && num(v) !== null) cells[i] = num(v);
      });
      // with a known weight the cells are a ratio, scaled to add up to it; else they are the weight
      const sum = cells.reduce<number>((s, v) => s + (v ?? 0), 0);
      if (weight === null) weight = sum;
      else if (sum > 0) for (let i = 0; i < n; i++) if (cells[i] !== null) cells[i] = (cells[i]! * weight) / sum;
    } else {
      const { s, e } = dated[k];
      const work = s === null ? [] : periods.filter((p) => p.holiday === null && firstDay(p) <= (e ?? s) && lastDay(p) >= s);
      const share = (weight ?? 0) / Math.max(1, work.length);
      for (const p of work) cells[p.index] = share;
    }
    leafRows.set(x.key, {
      key: x.key,
      code: x.item.code ?? scheduleCode(x.depth, x.n),
      name: x.item.name,
      depth: x.depth,
      group: false,
      weight: weight ?? 0,
      value,
      duration: cells.filter((c) => c !== null && c !== 0).length,
      cells,
      actualCells: Array(n).fill(null),
      progress: null,
      planProgress: null,
    });
  }

  // progress reports of the items -> the weight done per period
  const itemProgress = leaves.some((x) => x.item.progress?.some((v) => num(v) !== null));
  const reportedByItems = itemProgress ? Math.min(n, Math.max(...leaves.map((x) => lastIndex(x.item.progress) + 1))) : 0;
  const ownActual = (options.actual ?? []).map(num);
  const reported = options.actual ? Math.min(n, firstNull(ownActual)) : reportedByItems;
  for (const x of leaves) {
    const row = leafRows.get(x.key)!;
    const pct = row.weight ? (row.cells.slice(0, reported).reduce<number>((a, v) => a + (v ?? 0), 0) / row.weight) * 100 : 0;
    row.planProgress = reported ? pct : null;
    if (!itemProgress) continue;
    let before = 0;
    for (let i = 0; i < reportedByItems; i++) {
      const now = clamp(num(x.item.progress?.[i]) ?? before);
      const done = (row.weight * (now - before)) / 100;
      row.actualCells[i] = Math.abs(done) > 1e-12 ? done : null;
      before = now;
    }
    row.progress = before;
  }
  // the list is in reading order: an item's descendants are the rows after it with a greater depth
  const rows: ScheduleRow[] = list.map((x, i) => {
    if (!x.item.children?.length) return leafRows.get(x.key)!;
    let weight = 0;
    let value = 0;
    let doneWeight = 0;
    let planWeight = 0;
    const cells: (number | null)[] = Array(n).fill(null);
    const actualCells: (number | null)[] = Array(n).fill(null);
    const add = (to: (number | null)[], v: number | null, k: number) => {
      if (v !== null) to[k] = (to[k] ?? 0) + v;
    };
    for (let j = i + 1; j < list.length && list[j].depth > x.depth; j++) {
      const leaf = leafRows.get(list[j].key);
      if (!leaf) continue;
      weight += leaf.weight;
      value += leaf.value ?? 0;
      doneWeight += ((leaf.progress ?? 0) * leaf.weight) / 100;
      planWeight += ((leaf.planProgress ?? 0) * leaf.weight) / 100;
      leaf.cells.forEach((v, k) => add(cells, v, k));
      leaf.actualCells.forEach((v, k) => add(actualCells, v, k));
    }
    return {
      key: x.key,
      code: x.item.code ?? scheduleCode(x.depth, x.n),
      name: x.item.name,
      depth: x.depth,
      group: true,
      weight,
      value: totalValue === null ? null : value,
      duration: 0,
      cells,
      actualCells,
      progress: itemProgress && weight ? (doneWeight / weight) * 100 : null,
      planProgress: reported && weight ? (planWeight / weight) * 100 : null,
    };
  });

  const planPerPeriod = periods.map((_, i) => [...leafRows.values()].reduce((s, r) => s + (r.cells[i] ?? 0), 0));
  let run = 0;
  const planCumulative = planPerPeriod.map((v) => (run += v));
  const actualPerPeriod: (number | null)[] = options.actual
    ? periods.map((_, i) => num(options.actual?.[i]))
    : periods.map((_, i) => (i < reportedByItems ? [...leafRows.values()].reduce((a, r) => a + (r.actualCells[i] ?? 0), 0) : null));
  let done = 0;
  let open = true;
  const actualCumulative = actualPerPeriod.map((v) => {
    if (v === null) open = false;
    if (!open) return null;
    return (done += v!);
  });
  const deviation = actualCumulative.map((a, i) => (a === null ? null : a - planCumulative[i]));
  return {
    periods,
    rows,
    totalWeight: [...leafRows.values()].reduce((s, r) => s + r.weight, 0),
    totalValue,
    planPerPeriod,
    planCumulative,
    actualPerPeriod,
    actualCumulative,
    deviation,
    reported,
    itemProgress,
  };
}

/**
 * The running total of an earlier plan (e.g. the one before an addendum) over the periods of `layout`:
 * from its own items (spread like scheduleLayout, with the same holidays) or from a weight per period.
 */
export function baselineCumulative(
  layout: ScheduleLayout,
  baseline: readonly ScheduleItem[] | readonly (number | null | undefined)[] | null | undefined,
  options: Pick<ScheduleOptions, 'step' | 'holidays'> = {},
): number[] {
  const n = layout.periods.length;
  if (!n || !baseline?.length) return [];
  let perPeriod: number[];
  if (typeof baseline[0] === 'object' && baseline[0] !== null) {
    const b = scheduleLayout(baseline as readonly ScheduleItem[], {
      ...options,
      start: layout.periods[0].start,
      end: layout.periods[n - 1].end,
    });
    perPeriod = layout.periods.map((_, i) => b.planPerPeriod[i] ?? 0);
  } else perPeriod = layout.periods.map((_, i) => num((baseline as readonly unknown[])[i]) ?? 0);
  let run = 0;
  return perPeriod.map((v) => (run += v));
}

/** A payment stage or milestone on the schedule. */
export interface ScheduleMilestone {
  /** Text, e.g. "Termin 1". */
  label: string;
  /** A running total (%) to reach: a level line on the curve scale. */
  value?: number;
  /** A day: an upright line. */
  date?: Date | string;
}

/** When the plan and the actual reach a milestone value: the period index (fractional), or null if not (yet). */
export function milestoneReach(layout: ScheduleLayout, value: number): { plan: number | null; actual: number | null } {
  const reach = (values: readonly (number | null)[]): number | null => {
    let before = 0;
    for (let i = 0; i < values.length; i++) {
      const v = values[i];
      if (v === null) return null;
      if (v >= value - 1e-9) return i + (v > before ? (value - before) / (v - before) : 1);
      before = v;
    }
    return null;
  };
  return { plan: reach(layout.planCumulative), actual: reach(layout.actualCumulative) };
}

/** How serious a deviation is. */
export type DeviationLevel = 'ok' | 'warning' | 'critical';
/** Fixed limits (percentage points behind the plan), or a function of the deviation and the planned running total. */
export type DeviationAlert = { warning?: number; critical?: number } | ((deviation: number, plan: number) => DeviationLevel);

/**
 * The default rule, as in the critical-contract rule of public works contracts: behind by more than 10% while
 * the plan is at most 70%, or by more than 5% after that, is critical; behind by more than half of that is a
 * warning. Ahead is always ok.
 */
export function criticalContractLevel(deviation: number, plan: number): DeviationLevel {
  const limit = plan > 70 ? 5 : 10;
  if (deviation < -limit) return 'critical';
  if (deviation < -limit / 2) return 'warning';
  return 'ok';
}

/** The level of a deviation (actual - plan, in percentage points) by a rule. @default criticalContractLevel */
export function deviationLevel(deviation: number | null, plan: number, rule: DeviationAlert = criticalContractLevel): DeviationLevel | null {
  if (deviation === null || !Number.isFinite(deviation)) return null;
  if (typeof rule === 'function') return rule(deviation, plan);
  if (rule.critical !== undefined && deviation < -rule.critical) return 'critical';
  if (rule.warning !== undefined && deviation < -rule.warning) return 'warning';
  return 'ok';
}

/** What scheduleForecast() returns. Times count in periods from the start (2.5 = halfway through period 3). */
export interface ScheduleForecast {
  /** Periods reported so far. */
  elapsed: number;
  /** Earned schedule: when the plan reached what is done now. */
  earned: number;
  /** Schedule performance: earned / elapsed (below 1 = slower than planned). */
  spi: number;
  /** When the plan ends, and its last day. */
  plannedFinish: number;
  plannedFinishDate: string;
  /** When the work ends at this pace, and that day. */
  finish: number;
  finishDate: string;
  /** finish - plannedFinish (above 0 = late), in periods. */
  delay: number;
  /** The expected running total at the end of each period from the last report on; null before it. */
  values: (number | null)[];
}

/**
 * Forecast by earned schedule: the work goes on at its pace so far (spi), along the shape of the plan.
 * null before the first report or when nothing is done yet.
 */
export function scheduleForecast(layout: ScheduleLayout): ScheduleForecast | null {
  const { periods, planCumulative, planPerPeriod, actualCumulative } = layout;
  const n = periods.length;
  const at = layout.reported;
  const done = at > 0 ? actualCumulative[at - 1] : null;
  if (!n || !at || done === null || done <= 0) return null;
  const total = planCumulative[n - 1];
  let end = 0;
  planPerPeriod.forEach((v, i) => {
    if (v > 1e-12) end = i + 1;
  });
  const planAt = (t: number): number => {
    if (t <= 0) return 0;
    if (t >= n) return total;
    const k = Math.floor(t);
    const before = k ? planCumulative[k - 1] : 0;
    return before + (planCumulative[k] - before) * (t - k);
  };
  let earned = end;
  if (done < total - 1e-9) {
    const k = planCumulative.findIndex((v) => v >= done);
    const before = k ? planCumulative[k - 1] : 0;
    earned = k + (planCumulative[k] > before ? (done - before) / (planCumulative[k] - before) : 0);
  }
  const spi = earned / at;
  const finish = done >= total - 1e-9 ? at : at + (end - earned) / spi;
  const values = periods.map((_, i) => (i < at - 1 ? null : i === at - 1 ? done : planAt(Math.min(end, earned + (i + 1 - at) * spi))));
  const dateAt = (t: number): string => {
    const len = (i: number) => dayNumber(periods[i].end)! - dayNumber(periods[i].start)! + 1;
    if (t > n) {
      // past the table: periods of the average length (7 days, or about a month)
      const extra = (dayNumber(periods[n - 1].end)! - dayNumber(periods[0].start)! + 1) / n;
      return iso(dayNumber(periods[n - 1].end)! + Math.round((t - n) * extra));
    }
    const i = Math.max(0, Math.ceil(t) - 1);
    return iso(dayNumber(periods[i].start)! + Math.max(0, Math.round((t - i) * len(i)) - 1));
  };
  return { elapsed: at, earned, spi, plannedFinish: end, plannedFinishDate: dateAt(end), finish, finishDate: dateAt(finish), delay: finish - end, values };
}

/** What scheduleEarnedValue() returns: amounts at the last report. */
export interface ScheduleEarnedValue {
  /** Budget at completion: the whole job. */
  budget: number;
  /** Planned value: the budget of the work planned by now. */
  planned: number;
  /** Earned value: the budget of the work done by now. */
  earned: number;
  /** Actual cost so far. */
  cost: number;
  /** earned / planned: below 1 = slower than planned. */
  spi: number;
  /** earned / cost: below 1 = paying more than the work is worth. */
  cpi: number | null;
  /** Estimate at completion at the cost pace so far: budget / cpi. */
  estimate: number | null;
  /** budget - estimate: below 0 = over budget. */
  variance: number | null;
}

/**
 * Earned value at the last report: the budget (default: the items' total value) times the planned and the
 * actual running totals, against the actual cost per period. null before the first report or without a budget.
 */
export function scheduleEarnedValue(
  layout: ScheduleLayout,
  options: { actualCost?: readonly (number | null | undefined)[]; budget?: number } = {},
): ScheduleEarnedValue | null {
  const budget = num(options.budget) ?? layout.totalValue;
  const at = layout.reported;
  if (!budget || !at || layout.actualCumulative[at - 1] === null) return null;
  const planned = (layout.planCumulative[at - 1] / 100) * budget;
  const earned = (layout.actualCumulative[at - 1]! / 100) * budget;
  const costs = (options.actualCost ?? []).slice(0, at).map(num);
  const cost = costs.reduce<number>((s, v) => s + (v ?? 0), 0);
  const known = costs.some((v) => v !== null) && cost > 0;
  const cpi = known ? earned / cost : null;
  const estimate = cpi ? budget / cpi : null;
  return { budget, planned, earned, cost, spi: planned ? earned / planned : 0, cpi, estimate, variance: estimate === null ? null : budget - estimate };
}

/**
 * A copy of the items with the one under `key` (ScheduleItem.key, or its position such as "3.2") changed
 * by `change`; the other items stay the same objects.
 */
export function updateScheduleItem(
  items: readonly ScheduleItem[],
  key: string,
  change: (item: ScheduleItem) => ScheduleItem,
  path = '',
): ScheduleItem[] {
  return items.map((item, i) => {
    const k = item.key ?? (path ? `${path}.${i + 1}` : String(i + 1));
    if (k === key) return change(item);
    if (item.children?.length) {
      const children = updateScheduleItem(item.children, key, change, k);
      return children.some((c, j) => c !== item.children![j]) ? { ...item, children } : item;
    }
    return item;
  });
}

/**
 * The progress list with `percent` at period `index`: the periods before it that have no number yet take
 * the last known one, so the running total stays continuous. null clears that period and those after it.
 */
export function setProgressAt(progress: readonly (number | null | undefined)[] | undefined, index: number, percent: number | null): (number | null)[] {
  const out: (number | null)[] = (progress ?? []).map((v) => num(v));
  if (percent === null) return out.slice(0, index);
  let last = 0;
  for (let i = 0; i < index; i++) {
    if (out[i] === null || out[i] === undefined) out[i] = last;
    last = out[i]!;
  }
  out[index] = clamp(percent);
  return out;
}

/** A day ('YYYY-MM-DD') moved by whole periods: 7 days per week, or calendar months (the day kept where it can be). */
export function shiftScheduleDate(date: Date | string, periods: number, step: 'week' | 'month' = 'week'): string {
  const d = dayNumber(date);
  if (d === null) return typeof date === 'string' ? date : '';
  if (step === 'week') return iso(d + 7 * periods);
  const x = dayDate(d);
  const y = x.getUTCFullYear();
  const m = x.getUTCMonth() + periods;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return iso(dayNumber(new Date(Date.UTC(y, m, Math.min(x.getUTCDate(), last))))!);
}

/** Texts of the summary rows and headers of scheduleSheet(). */
export interface ScheduleSheetTexts {
  no: string;
  name: string;
  weight: string;
  value: string;
  duration: string;
  period: (index: number) => string;
  planPerPeriod: string;
  planCumulative: string;
  actualPerPeriod: string;
  actualCumulative: string;
  deviation: string;
}

/** The schedule as spreadsheet rows (header, items, summary rows), e.g. for writeXlsx(). */
export function scheduleSheet(layout: ScheduleLayout, t: ScheduleSheetTexts): (string | number | null)[][] {
  const withValue = layout.totalValue !== null;
  const lead = (a: string) => [null, a, null, ...(withValue ? [null] : []), null];
  const head = [t.no, t.name, t.weight, ...(withValue ? [t.value] : []), t.duration, ...layout.periods.map((p) => `${t.period(p.index + 1)} (${p.start} – ${p.end})`)];
  const body = layout.rows.map((r) => [
    r.code,
    `${'  '.repeat(r.depth)}${r.name}`,
    r.weight,
    ...(withValue ? [r.value] : []),
    r.group ? null : r.duration,
    ...layout.periods.map((p) => (r.group ? null : r.cells[p.index])),
  ]);
  const hasActual = layout.actualCumulative.some((v) => v !== null);
  return [
    head,
    ...body,
    [...lead(t.planPerPeriod), ...layout.planPerPeriod],
    [...lead(t.planCumulative), ...layout.planCumulative],
    ...(hasActual
      ? [
          [...lead(t.actualPerPeriod), ...layout.actualPerPeriod],
          [...lead(t.actualCumulative), ...layout.actualCumulative],
          [...lead(t.deviation), ...layout.deviation],
        ]
      : []),
  ];
}

/** Texts and options of scheduleXlsxSheet(). */
export interface ScheduleXlsxOptions extends ScheduleSheetTexts {
  /** Sheet name. @default 'S-curve' */
  sheetName?: string;
  /** Title on top, e.g. the project name. */
  title?: string;
  /** Second line, e.g. the report date. */
  subtitle?: string;
  /** Label of an item's actual row. @default 'Actual' */
  actual?: string;
  /** Header of the progress column. @default 'Progress (%)' */
  progress?: string;
  /** Label of the earlier plan's running total row. */
  baselineCumulative?: string;
  /** The earlier plan's running total per period (from baselineCumulative()). */
  baseline?: readonly number[];
  /** Level of each period's deviation, for its color. */
  levels?: readonly (DeviationLevel | null)[];
  /** Month header text of a 'YYYY-MM'. @default the 'YYYY-MM' */
  monthLabel?: (month: string) => string;
  /** Period header text of its first and last day ('YYYY-MM-DD'). */
  rangeLabel?: (start: string, end: string) => string;
  /** Decimals of the weights. @default 3 */
  precision?: number;
  /** Lines under the table, e.g. the summary and the forecast. */
  notes?: readonly string[];
  /**
   * A native chart under the table: plan and actual weight per period as columns, their running totals as
   * lines on a 0–100 % axis on the right (the earlier plan dashed). It reads the sheet's cells, so it follows
   * edits. @default false
   */
  chart?: boolean | { title?: string };
}

/**
 * A sum of column c over 1-based rows (ascending): neighbouring rows, and rows in `gaps` (blank in this
 * column) between them, merge into ranges, e.g. SUM(C8:C20,C25). null past 255 arguments or 8,000
 * characters (a spreadsheet formula holds at most 8,192).
 */
function sumFormula(c: string, list: readonly number[], gaps: ReadonlySet<number>): string | null {
  if (!list.length) return '0';
  const parts: string[] = [];
  let a = list[0];
  let b = a;
  const flush = () => parts.push(a === b ? `${c}${a}` : `${c}${a}:${c}${b}`);
  for (const r of list.slice(1)) {
    let k = b + 1;
    while (k < r && gaps.has(k)) k++;
    if (k === r) b = r;
    else {
      flush();
      a = b = r;
    }
  }
  flush();
  const f = parts.length === 1 && a === b ? parts[0] : `SUM(${parts.join(',')})`;
  return parts.length > 255 || f.length > 8000 ? null : f;
}

const XL = { plan: '#DBEAFE', actual: '#FFE4D1', group: '#F1F3F5', head: '#E9ECEF', holiday: '#FEF3C7', warning: '#FFF3BF', critical: '#FFE3E3', red: '#C92A2A', green: '#2B8A3E' };

/**
 * The schedule as a styled spreadsheet for writeXlsx(): title, a three-row header (months merged, dates,
 * period numbers), the items with their planned weight in blue cells (and, with progress, an actual row in
 * orange), groups in bold with their weight as a formula, holidays in yellow, and below the totals per
 * period, running totals and deviation as formulas, so changes made in the spreadsheet add up again. The
 * left columns and the header stay in view; it prints on A3 landscape, one page wide.
 */
export function scheduleXlsxSheet(layout: ScheduleLayout, o: ScheduleXlsxOptions): XlsxSheet {
  const { periods, rows } = layout;
  const withValue = layout.totalValue !== null;
  const withProgress = layout.itemProgress;
  const fmt = `0.${'0'.repeat(Math.max(0, Math.min(6, o.precision ?? 3)))}`.replace(/\.$/, '');
  const leads = [o.no, o.name, o.weight, ...(withValue ? [o.value] : []), o.duration, ...(withProgress ? [o.progress ?? 'Progress (%)'] : [])];
  const L = leads.length;
  const col = (i: number) => colName(i); // 0-based sheet column
  const weightCol = col(2);
  const first = L; // first period column
  const border = { border: true };
  const head = { bold: true, fill: XL.head, align: 'center' as const, valign: 'center' as const, wrap: true, border: true };
  const out: (XlsxCell | null)[][] = [];
  const merges: string[] = [];
  const heights: (number | undefined)[] = [];
  const width = L + periods.length;

  // title
  out.push([{ value: o.title ?? '', style: { bold: true, size: 14 } }]);
  heights[0] = 22;
  merges.push(`A1:${col(width - 1)}1`);
  out.push([{ value: o.subtitle ?? '', style: { color: '#495057' } }]);
  merges.push(`A2:${col(width - 1)}2`);
  out.push([]);

  // header: rows 4-6
  const h1: (XlsxCell | null)[] = leads.map((t) => ({ value: t, style: head }));
  const h2: (XlsxCell | null)[] = leads.map(() => ({ style: head }));
  const h3: (XlsxCell | null)[] = leads.map(() => ({ style: head }));
  leads.forEach((_, i) => merges.push(`${col(i)}4:${col(i)}6`));
  let runStart = 0;
  periods.forEach((p, i) => {
    const c = first + i;
    const hol = p.holiday !== null ? { fill: XL.holiday } : {};
    h1[c] = { value: i === runStart ? (o.monthLabel ? o.monthLabel(p.month) : p.month) : null, style: head };
    h2[c] = { value: p.holiday ? p.holiday : o.rangeLabel ? o.rangeLabel(p.start, p.end) : `${p.start} – ${p.end}`, style: { ...head, bold: false, size: 9, ...hol } };
    h3[c] = { value: i + 1, style: { ...head, ...hol } };
    const next = periods[i + 1];
    if (!next || next.month !== p.month) {
      if (i > runStart) merges.push(`${col(first + runStart)}4:${col(c)}4`);
      runStart = i + 1;
    }
  });
  out.push(h1, h2, h3);
  heights[4] = 30;
  const headerRows = out.length; // 6

  // body
  const leafPlanRows: number[] = []; // 1-based sheet rows
  const leafActualRows: number[] = [];
  const rowOfKey = new Map<string, number>();
  const groupRefs: { at: number; depth: number; key: string }[] = [];
  rows.forEach((r) => {
    const at = out.length + 1;
    rowOfKey.set(r.key, at);
    const base = r.group ? { bold: true, fill: XL.group, ...border } : border;
    const lead: (XlsxCell | null)[] = [
      { value: r.code, style: { ...base, align: 'center' } },
      { value: r.name, style: { ...base, indent: r.depth } },
      { value: r.weight, style: { ...base, numFmt: fmt } },
      ...(withValue ? [{ value: r.value, style: { ...base, numFmt: '#,##0' } }] : []),
      { value: r.group ? null : r.duration || null, style: { ...base, align: 'center' as const } },
      ...(withProgress ? [{ value: r.progress === null ? null : Math.round(r.progress * 10) / 10, style: { ...base, numFmt: '0.0' } }] : []),
    ];
    const cells = periods.map((p, i): XlsxCell => {
      const v = r.group ? null : r.cells[i];
      const fill = p.holiday !== null ? XL.holiday : v ? XL.plan : r.group ? XL.group : undefined;
      return { value: v ?? null, style: { border: true, numFmt: fmt, ...(fill ? { fill } : {}) } };
    });
    out.push([...lead, ...cells]);
    if (r.group) groupRefs.push({ at, depth: r.depth, key: r.key });
    else {
      leafPlanRows.push(at);
      if (withProgress) {
        const a = out.length + 1;
        leafActualRows.push(a);
        const actualLead: (XlsxCell | null)[] = leads.map((_, i) => ({
          value: i === 1 ? o.actual ?? 'Actual' : null,
          style: { border: true, italic: true, color: '#495057', ...(i === 1 ? { indent: r.depth + 1 } : {}) },
        }));
        const actualCells = periods.map((p, i): XlsxCell => {
          const v = r.actualCells[i];
          const fill = p.holiday !== null ? XL.holiday : v ? XL.actual : undefined;
          return { value: v ?? null, style: { border: true, numFmt: fmt, ...(fill ? { fill } : {}) } };
        });
        out.push([...actualLead, ...actualCells]);
      }
    }
  });
  // a group's weight: the sum of its direct items' weight cells (the actual rows between them are blank there)
  const order = rows.map((r) => r.key);
  const actualSet = new Set(leafActualRows);
  for (const g of groupRefs) {
    const i = order.indexOf(g.key);
    const refs: number[] = [];
    for (let j = i + 1; j < rows.length && rows[j].depth > g.depth; j++) if (rows[j].depth === g.depth + 1) refs.push(rowOfKey.get(rows[j].key)!);
    const cell = out[g.at - 1][2] as XlsxCell;
    // a heading with more than 255 sub-headings: sums of up to 200 each
    const chunks: string[] = [];
    for (let k = 0; k < refs.length; k += 200) chunks.push(sumFormula(weightCol, refs.slice(k, k + 200), actualSet)!);
    if (refs.length) cell.formula = chunks.join('+');
  }
  const bodyFirst = headerRows + 1;
  const bodyLast = out.length;
  const groupSet = new Set(groupRefs.map((g) => g.at));

  // foot: formulas over the leaf rows
  const footLead = (label: string): (XlsxCell | null)[] => leads.map((_, i) => ({ value: i === 0 ? label : null, style: { bold: true, fill: XL.head, border: true } }));
  const footRow = (label: string, cell: (i: number, c: string, r: number) => XlsxCell) => {
    const r = out.length + 1;
    merges.push(`A${r}:${col(L - 1)}${r}`);
    out.push([...footLead(label), ...periods.map((_, i) => cell(i, col(first + i), r))]);
    return r;
  };
  const foot = { bold: true, border: true, numFmt: fmt, fill: XL.head };
  // the heading rows are blank in the period columns; past the formula limits (thousands of items with actual
  // rows between them) the plan is the sum of the rows with a weight, and the actual the rest
  const body = (c: string) => `${c}${bodyFirst}:${c}${bodyLast}`;
  const pp = footRow(o.planPerPeriod, (i, c) => ({
    value: layout.planPerPeriod[i],
    formula: sumFormula(c, leafPlanRows, groupSet) ?? `SUMIF($${weightCol}$${bodyFirst}:$${weightCol}$${bodyLast},"<>",${body(c)})`,
    style: foot,
  }));
  footRow(o.planCumulative, (i, c, r) => ({
    value: layout.planCumulative[i],
    formula: i ? `${col(first + i - 1)}${r}+${c}${pp}` : `${c}${pp}`,
    style: foot,
  }));
  const pc = pp + 1;
  const bl = o.baseline?.length ? out.length + 1 : 0;
  let ac = 0;
  if (o.baseline?.length) footRow(o.baselineCumulative ?? '', (i) => ({ value: o.baseline![i] ?? null, style: { ...foot, bold: false } }));
  if (layout.actualCumulative.some((v) => v !== null)) {
    const reported = (i: number) => layout.actualCumulative[i] !== null;
    const ap = footRow(o.actualPerPeriod, (i, c) =>
      reported(i)
        ? { value: layout.actualPerPeriod[i], ...(withProgress ? { formula: sumFormula(c, leafActualRows, groupSet) ?? `SUM(${body(c)})-${c}${pp}` } : {}), style: foot }
        : { style: foot }
    );
    ac = footRow(o.actualCumulative, (i, c, r) =>
      reported(i) ? { value: layout.actualCumulative[i], formula: i ? `${col(first + i - 1)}${r}+${c}${ap}` : `${c}${ap}`, style: foot } : { style: foot }
    );
    footRow(o.deviation, (i, c) => {
      const v = layout.deviation[i];
      if (v === null) return { style: foot };
      const lvl = o.levels?.[i] ?? null;
      const fill = lvl === 'critical' ? XL.critical : lvl === 'warning' ? XL.warning : XL.head;
      return { value: v, formula: `${c}${ac}-${c}${pc}`, style: { ...foot, fill, color: v < -1e-9 ? XL.red : v > 1e-9 ? XL.green : undefined } };
    });
  }
  if (o.notes?.length) {
    out.push([]);
    for (const n of o.notes) {
      const r = out.length + 1;
      out.push([{ value: n }]);
      merges.push(`A${r}:${col(width - 1)}${r}`);
    }
  }

  // the chart under everything, from the first period column (the left ones are frozen)
  const count = periods.length;
  const charts: XlsxSheet['charts'] = [];
  if (o.chart && count) {
    const across = (r: number) => `$${col(first)}$${r}:$${col(first + count - 1)}$${r}`;
    const line = (name: string, r: number, values: readonly (number | null)[], color: string, dash?: boolean) =>
      ({ name, nameRef: `$A$${r}`, ref: across(r), values, type: 'line', axis: 'secondary', color, dash }) as const;
    const top = out.length + 1;
    charts.push({
      from: [first, top],
      to: [first + Math.min(30, Math.max(10, count)), top + 20],
      xml: xlsxChart({
        title: (typeof o.chart === 'object' ? o.chart.title : undefined) ?? o.title ?? o.sheetName ?? 'S-curve',
        categories: { ref: across(headerRows), values: periods.map((_, i) => i + 1) },
        series: [
          { name: o.planPerPeriod, nameRef: `$A$${pp}`, ref: across(pp), values: layout.planPerPeriod, color: '#93C5FD' },
          ...(ac ? [{ name: o.actualPerPeriod, nameRef: `$A$${ac - 1}`, ref: across(ac - 1), values: layout.actualPerPeriod.map((v, i) => (layout.actualCumulative[i] === null ? null : v)), color: '#FDBA8C' }] : []),
          line(o.planCumulative, pc, layout.planCumulative, '#1D4ED8'),
          ...(bl ? [line(o.baselineCumulative ?? '', bl, periods.map((_, i) => o.baseline![i] ?? null), '#64748B', true)] : []),
          ...(ac ? [line(o.actualCumulative, ac, layout.actualCumulative, '#EA580C')] : []),
        ],
        secondaryMax: 100,
        percent: true,
      }),
    });
  }

  return {
    name: o.sheetName ?? 'S-curve',
    rows: out.map((r) => r.map((c) => c ?? null)),
    columns: [{ width: 6 }, { width: 40 }, { width: 10 }, ...(withValue ? [{ width: 16 }] : []), { width: 8 }, ...(withProgress ? [{ width: 10 }] : []), ...periods.map(() => ({ width: 10 }))],
    freeze: { rows: headerRows, cols: L },
    merges,
    rowHeights: heights,
    page: { paper: 'A3', orientation: 'landscape', fitToWidth: true },
    ...(charts.length ? { charts } : {}),
  };
}
