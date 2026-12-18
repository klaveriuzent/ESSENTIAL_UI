import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { baselineCumulative, deviationLevel, milestoneReach, scheduleEarnedValue, scheduleForecast, scheduleLayout, scheduleXlsxSheet, shiftScheduleDate, updateScheduleItem } from '@klaveriuzent/essential-ui-core/Chart/sCurveSchedule.js';
import type {
  DeviationAlert,
  DeviationLevel,
  ScheduleEarnedValue,
  ScheduleForecast,
  ScheduleHoliday,
  ScheduleItem,
  ScheduleLayout,
  ScheduleMilestone,
  SchedulePeriod,
  ScheduleRow,
} from '@klaveriuzent/essential-ui-core/Chart/sCurveSchedule.js';
import { dayNumber } from '@klaveriuzent/essential-ui-core/Chart/chartLayouts.js';
import {
  SCHEDULE_BAR,
  SCHEDULE_BAR_CELL,
  SCHEDULE_ACTUAL_CELL,
  SCHEDULE_CURVE,
  SCHEDULE_EDGE,
  SCHEDULE_EDIT_BUTTON,
  SCHEDULE_GROUP_CELL,
  SCHEDULE_HEAD,
  SCHEDULE_HOVER_BAND,
  SCHEDULE_LEGEND,
  SCHEDULE_ROOT,
  SCHEDULE_SCROLL,
  SCHEDULE_TABLE,
  SCHEDULE_TIP,
  SCHEDULE_TITLE,
  SCHEDULE_TOGGLE,
  scheduleHeadClass,
  scheduleLeadClass,
  schedulePeriodClass,
  scheduleLevelClass,
} from '@klaveriuzent/essential-ui-core/recipes/s-curve-schedule.js';
import type { SCurveSchedulePart } from '@klaveriuzent/essential-ui-core/recipes/s-curve-schedule.js';
import { downloadBytes, writeXlsx } from '@klaveriuzent/essential-ui-core/xlsx/xlsx.js';
import { ChevronRight, ChevronsUpDown, Download, createIcon } from '../../lib/icons.tsx';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import Button from '../Button/Button.tsx';
import ScheduleEditor from './ScheduleEditor.tsx';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';

export type {
  DeviationAlert,
  DeviationLevel,
  ScheduleEarnedValue,
  ScheduleForecast,
  ScheduleHoliday,
  ScheduleItem,
  ScheduleLayout,
  ScheduleMilestone,
  SchedulePeriod,
  ScheduleRow,
  SCurveSchedulePart,
};

export interface SCurveScheduleProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'title'>, PartProps<SCurveSchedulePart> {
  /** Work items: { name, weight or value, start, end } or headings { name, children }; plan gives an item's own weight per period. */
  items?: readonly ScheduleItem[];
  /** First day; weeks start on it. @default the earliest item start */
  start?: Date | string;
  /** Last day. @default the latest item end */
  end?: Date | string;
  /** Length of a period. @default 'week' */
  step?: 'week' | 'month';
  /** Periods without work (e.g. a holiday): no plan there and the curve stays flat. */
  holidays?: readonly ScheduleHoliday[];
  /** Actual weight (%) per period from the progress reports; leave the periods still to come out. */
  actual?: readonly (number | null | undefined)[];
  /** A line at this day (e.g. the report date). */
  today?: Date | string;
  /** Title above the table. */
  title?: ReactNode;
  /** Decimals of the weights. @default 3 */
  precision?: number;
  /** Width of a period column (px). @default 56 */
  columnWidth?: number;
  /** Width of the work item column (px). @default 260 */
  nameWidth?: number;
  /** Format of the item values (the value column shows when items have a value). */
  valueFormatter?: (value: number) => ReactNode;
  /** The S-curve over the table. @default true */
  curve?: boolean;
  /** Height of the scroll area; the header stays in view. @default none (full height) */
  maxHeight?: number | string;
  /**
   * A "Download Excel" button. The sheet has the title, the colored table (plan blue, actual orange, holidays
   * yellow, deviation by level), totals and running totals as formulas, the summary below, frozen headers, and
   * prints on A3 landscape, and under it a native Excel chart: plan and actual per period as columns, their
   * running totals (and the original plan, dashed) as lines on a 0–100 % axis; chart: false leaves it out.
   * title / subtitle override the sheet's top lines.
   * @default false
   */
  exportable?: boolean | { fileName?: string; title?: string; subtitle?: string; chart?: boolean };
  /** Keys of the open groups (controlled); a closed group shows the sum of its items per period. Keys are ScheduleItem.key or the position, e.g. "1" or "3.2". */
  expandedRowKeys?: readonly string[];
  /** Groups open at first. @default every group */
  defaultExpandedRowKeys?: readonly string[];
  /** Called with the open group keys when a group opens or closes. */
  onExpandedRowsChange?: (keys: string[]) => void;
  /**
   * When a deviation is a warning or critical: { warning, critical } limits (percentage points behind), a
   * function (deviation, plan) => 'ok' | 'warning' | 'critical', or false for no colors.
   * @default the critical-contract rule: behind by more than 10% while the plan is at most 70%, or 5% after that; a warning at half of that
   */
  deviationAlert?: DeviationAlert | false;
  /** The expected finish at the pace so far: a dashed curve and the date in the summary. @default true */
  forecast?: boolean;
  /**
   * An earlier plan to compare with (e.g. the one before an addendum): its items, or its weight per period. It
   * shows as a faint curve and a row of its running total; the deviation stays against the current plan.
   */
  baseline?: readonly ScheduleItem[] | readonly (number | null)[];
  /** Payment stages or milestones: { label, value } a level on the curve scale (e.g. Termin 1 at 30%), { label, date } a day. */
  milestones?: readonly ScheduleMilestone[];
  /** Money spent per period; with a budget it adds the earned value line: planned and earned value, cost, SPI, CPI and the estimate at completion. */
  actualCost?: readonly (number | null)[];
  /** The whole job's amount for the earned value. @default the items' total value */
  budget?: number;
  /**
   * Scale the whole schedule (table and curve) down to the width of its container instead of scrolling,
   * e.g. on an A3 sheet in PrintLayout or in a dashboard card. The headers then no longer need to stick.
   * @default false
   */
  fit?: boolean;
  /**
   * Edit in the table: click an item's period cell (or its Progress cell, also with the keyboard) for a dialog
   * with its weight, start and end period, and its progress at the end of a period; drag its blue cells to
   * move it, or their ends to change the dates. Every change calls onItemsChange with the new items; without
   * it the changes stay inside the component.
   * @default false
   */
  editable?: boolean;
  /** Called with the changed items after an edit (pass them back as items to keep them). */
  onItemsChange?: (items: ScheduleItem[]) => void;
  /** Texts. */
  locale?: Partial<typeof DEFAULT_LOCALE>;
}

const DEFAULT_LOCALE = {
  no: 'No',
  name: 'Work item',
  weight: 'Weight (%)',
  value: 'Value',
  duration: 'Duration',
  durationUnit: { week: 'weeks', month: 'months' },
  period: (n: number) => `Week ${n}`,
  planPerPeriod: 'Planned weight per period',
  planCumulative: 'Cumulative plan',
  actualPerPeriod: 'Actual weight per period',
  actualCumulative: 'Cumulative actual',
  deviation: 'Deviation (behind / ahead)',
  plan: 'Plan',
  actual: 'Actual',
  today: 'Today',
  export: 'Download Excel',
  sheet: 'S-curve',
  chartTitle: 'S-curve',
  expandAll: 'Expand all',
  collapseAll: 'Collapse all',
  progress: 'Progress (%)',
  level: { ok: 'On track', warning: 'Watch', critical: 'Critical' },
  forecast: 'Forecast',
  finish: (date: string) => `Expected finish ${date}`,
  late: (amount: string) => `${amount} late`,
  early: (amount: string) => `${amount} early`,
  baseline: 'Original plan',
  baselineCumulative: 'Cumulative original plan',
  weightTotal: (total: string) => `Total weight ${total}% (should be 100%)`,
  plannedValue: 'Planned value',
  earnedValue: 'Earned value',
  actualCost: 'Actual cost',
  spiHint: 'Schedule performance: earned / planned value; below 1 = slower than planned',
  cpiHint: 'Cost performance: earned value / actual cost; below 1 = paying more than the work is worth',
  estimate: 'Estimate at completion',
  overBudget: 'over by',
  underBudget: 'under by',
  edit: (name: string) => `Edit ${name}`,
  startPeriod: 'Starts in',
  endPeriod: 'Ends in',
  progressAt: 'Progress (%) at the end of',
  save: 'Save',
  cancel: 'Cancel',
  editHint: 'Click a cell to edit; drag the blue cells to move the work, or their ends to change the dates',
};

const ICONS_SIZE = 14;
// the folded pair of ChevronsUpDown, for "collapse all"
const ChevronsDownUp = /* @__PURE__ */ createIcon('ChevronsDownUp', [
  ['path', { d: 'm7 20 5-5 5 5' }],
  ['path', { d: 'm7 4 5 5 5-5' }],
]);
const PLAN_COLOR = 'var(--color-primary)';
const ACTUAL_COLOR = 'var(--color-chart-2)';
const BASELINE_COLOR = 'color-mix(in srgb, var(--color-primary) 45%, transparent)';

/** The earned value line of the summary. */
function EarnedValueLine({
  ev,
  money,
  ratio,
  locale,
}: {
  ev: ScheduleEarnedValue;
  money: (v: number | null) => ReactNode;
  ratio: (v: number) => string;
  locale: typeof DEFAULT_LOCALE;
}) {
  const muted = 'text-ink/65 dark:text-ink-dark/65';
  const tone = (v: number | null) => (v === null ? '' : v < 1 - 1e-9 ? 'text-danger-strong dark:text-danger-light' : 'text-success-strong dark:text-success-light');
  const part = (label: ReactNode, value: ReactNode, cls = '', hint?: string) => (
    <span title={hint}>
      <span className={muted}>{label} </span>
      <b className={cls}>{value}</b>
    </span>
  );
  return (
    <span className="order-last flex basis-full flex-wrap gap-x-3 gap-y-0.5 tabular-nums">
      {part(locale.plannedValue, money(ev.planned))}
      {part(locale.earnedValue, money(ev.earned))}
      {ev.cpi !== null && part(locale.actualCost, money(ev.cost))}
      {part('SPI', ratio(ev.spi), tone(ev.spi), locale.spiHint)}
      {ev.cpi !== null && part('CPI', ratio(ev.cpi), tone(ev.cpi), locale.cpiHint)}
      {ev.estimate !== null && ev.variance !== null && (
        <span>
          <span className={muted}>{locale.estimate} </span>
          <b>{money(ev.estimate)}</b>
          <span className={ev.variance < 0 ? 'text-danger-strong dark:text-danger-light' : 'text-success-strong dark:text-success-light'}>
            {' '}
            ({ev.variance < 0 ? locale.overBudget : locale.underBudget} {money(Math.abs(ev.variance))})
          </span>
        </span>
      )}
    </span>
  );
}

interface Geometry {
  /** Left and right edge of each period column, relative to the table. */
  cols: [number, number][];
  /** Top and bottom of the item rows. */
  top: number;
  bottom: number;
  width: number;
  height: number;
}

/**
 * S-curve schedule ("time schedule + kurva S"): the work items with their weight (%) and duration, their
 * weight spread over the weeks they run, the S-curve of the running plan (and actual) drawn over the table,
 * and the totals per week, running totals and deviation below. Holidays stay empty and keep the curve flat.
 */
export default function SCurveSchedule(props: SCurveScheduleProps): ReactNode {
  const {
    items,
    start,
    end,
    step = 'week',
    holidays,
    actual,
    today,
    title,
    precision = 3,
    columnWidth = 56,
    nameWidth = 260,
    valueFormatter,
    curve = true,
    maxHeight,
    exportable = false,
    expandedRowKeys,
    defaultExpandedRowKeys,
    onExpandedRowsChange,
    deviationAlert,
    forecast = true,
    baseline,
    milestones,
    actualCost,
    budget,
    fit = false,
    editable = false,
    onItemsChange,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('SCurveSchedule', props);
  const locale = useComponentLocale('SCurveSchedule', DEFAULT_LOCALE, localeProp);
  const { lang, numberLocale } = useFormatLocale();
  const slot = slots('s-curve-schedule', { className, style, classNames, styles });
  // edits made here (until new items come in), and the move being dragged (shown before it is dropped)
  const [edited, setEdited] = useState<ScheduleItem[] | null>(null);
  useEffect(() => setEdited(null), [items]);
  const data = edited ?? items ?? [];
  const [drag, setDrag] = useState<{ key: string; mode: 'move' | 'start' | 'end'; delta: number } | null>(null);
  const moveItem = (it: ScheduleItem, mode: 'move' | 'start' | 'end', delta: number): ScheduleItem => {
    if (!delta || it.start === undefined) return it;
    const s = mode === 'end' ? it.start : shiftScheduleDate(it.start, delta, step);
    const e = mode === 'start' ? (it.end ?? it.start) : shiftScheduleDate(it.end ?? it.start, delta, step);
    // a resize never turns the item inside out
    return s <= e ? { ...it, start: s, end: e } : it;
  };
  const shown = useMemo(() => (drag ? updateScheduleItem(data, drag.key, (it) => moveItem(it, drag.mode, drag.delta)) : data), [data, drag]); // eslint-disable-line react-hooks/exhaustive-deps
  const layout = useMemo(() => scheduleLayout(shown, { start, end, step, holidays, actual }), [shown, start, end, step, holidays, actual]);
  const commit = (next: ScheduleItem[]) => {
    setEdited(next);
    onItemsChange?.(next);
  };
  const [editing, setEditing] = useState<{ key: string; period: number } | null>(null);
  const itemOf = (key: string): ScheduleItem | null => {
    const walk = (list: readonly ScheduleItem[], path: string): ScheduleItem | null => {
      for (let i = 0; i < list.length; i++) {
        const k = list[i].key ?? (path ? `${path}.${i + 1}` : String(i + 1));
        if (k === key) return list[i];
        const inner = list[i].children?.length ? walk(list[i].children!, k) : null;
        if (inner) return inner;
      }
      return null;
    };
    return walk(data, '');
  };
  const { periods, rows } = layout;

  // open / closed groups; null = every group open
  const groupKeys = rows.filter((r) => r.group).map((r) => r.key);
  const [innerExpanded, setInnerExpanded] = useState<readonly string[] | null>(defaultExpandedRowKeys ?? null);
  const expanded = new Set(expandedRowKeys ?? innerExpanded ?? groupKeys);
  const setExpanded = (keys: string[]) => {
    if (expandedRowKeys === undefined) setInnerExpanded(keys);
    onExpandedRowsChange?.(keys);
  };
  const anyOpen = groupKeys.some((k) => expanded.has(k));
  const toggleGroup = (key: string) =>
    setExpanded(expanded.has(key) ? groupKeys.filter((k) => k !== key && expanded.has(k)) : [...groupKeys.filter((k) => expanded.has(k)), key]);
  // the rows under a closed group are left out
  const visible: ScheduleRow[] = [];
  let closedAt = Infinity;
  for (const r of rows) {
    if (r.depth > closedAt) continue;
    closedAt = r.group && !expanded.has(r.key) ? r.depth : Infinity;
    visible.push(r);
  }
  const visibleKey = visible.map((r) => r.key).join(',');

  const nf = useMemo(
    () => new Intl.NumberFormat(numberLocale ?? 'en-US', { minimumFractionDigits: precision, maximumFractionDigits: precision }),
    [numberLocale, precision],
  );
  const fmt = (v: number | null | undefined) => (v === null || v === undefined ? '' : nf.format(v));
  const withValue = layout.totalValue !== null;
  const money = (v: number | null) => (v === null ? '' : valueFormatter ? valueFormatter(v) : new Intl.NumberFormat(numberLocale ?? 'en-US').format(v));
  const dateText = (iso: string, opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(lang ?? 'en-US', { timeZone: 'UTC', ...opts }).format(new Date(`${iso}T00:00:00Z`));

  // the fixed columns on the left
  const leads = [
    { key: 'no', label: locale.no, width: 44 },
    { key: 'name', label: locale.name, width: nameWidth },
    { key: 'weight', label: locale.weight, width: 64 },
    ...(withValue ? [{ key: 'value', label: locale.value, width: 104 }] : []),
    { key: 'duration', label: locale.duration, width: 60 },
    ...(layout.itemProgress || editable ? [{ key: 'progress', label: locale.progress, width: 64 }] : []),
  ];
  const leftOf = leads.map((_, i) => leads.slice(0, i).reduce((s, c) => s + c.width, 0));
  const leadIndex = { duration: leads.findIndex((c) => c.key === 'duration'), progress: leads.findIndex((c) => c.key === 'progress') };
  const fmtRatio = (v: number) => new Intl.NumberFormat(numberLocale ?? 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v);
  const fmtPct = (v: number) => new Intl.NumberFormat(numberLocale ?? 'en-US', { maximumFractionDigits: 1 }).format(v);
  const AXIS = 36;

  // months: runs of periods that start in the same month
  const months: { month: string; span: number }[] = [];
  for (const p of periods) {
    const m = months[months.length - 1];
    if (m && m.month === p.month) m.span++;
    else months.push({ month: p.month, span: 1 });
  }

  // geometry for the curve, measured from the table
  const tableRef = useRef<HTMLTableElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  // fit: the scale that makes the table as wide as the box, and the scaled height the box keeps
  const [fitBox, setFitBox] = useState<{ scale: number; height: number } | null>(null);
  useLayoutEffect(() => {
    const box = scrollRef.current;
    const inner = innerRef.current;
    if (!fit || !box || !inner) {
      setFitBox(null);
      return;
    }
    const update = () => {
      const natural = inner.offsetWidth; // offset sizes ignore the transform
      const scale = natural > 0 ? Math.min(1, box.clientWidth / natural) : 1;
      const height = Math.ceil(inner.offsetHeight * scale);
      setFitBox((f) => (f && Math.abs(f.scale - scale) < 1e-4 && f.height === height ? f : { scale, height }));
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(box);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [fit]);
  const svgRef = useRef<SVGSVGElement>(null);
  // the curve stops at the edge of the fixed columns, so none of it shows through between their cells
  const leadWidth = leftOf[leads.length - 1] + leads[leads.length - 1].width;
  const clipCurve = () => {
    const box = scrollRef.current;
    const svg = svgRef.current;
    if (box && svg) svg.style.clipPath = `inset(0 0 0 ${box.scrollLeft + leadWidth}px)`;
  };
  useLayoutEffect(clipCurve);
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const colRefs = useRef<(HTMLTableCellElement | null)[]>([]);
  const [geo, setGeo] = useState<Geometry | null>(null);
  // the period under the pointer, and the visible part of the scroll box then (for the tooltip's place)
  const [hover, setHover] = useState<{ index: number; scrollTop: number; viewRight: number } | null>(null);
  const onPointer = (e: { target: EventTarget }) => {
    const cell = e.target instanceof Element ? e.target.closest('[data-period]') : null;
    const index = cell ? Number(cell.getAttribute('data-period')) : null;
    if (index === null) return setHover(null);
    const box = scrollRef.current;
    if (hover?.index !== index) setHover({ index, scrollTop: box?.scrollTop ?? 0, viewRight: box ? box.scrollLeft + box.clientWidth : Infinity });
  };
  useLayoutEffect(() => {
    const table = tableRef.current;
    const body = bodyRef.current;
    if (!table || !body || !curve) return;
    const measure = () => {
      let next: Geometry;
      if (table.offsetWidth > 0) {
        // offset sizes are layout sizes, untouched by the fit scale: the curve draws inside the scaled box too
        // (the cells' offsetParent is the table, which is positioned)
        next = {
          cols: periods.map((_, i): [number, number] => {
            const c = colRefs.current[i];
            return c ? [c.offsetLeft, c.offsetLeft + c.offsetWidth] : [0, 0];
          }),
          top: body.offsetTop,
          bottom: body.offsetTop + body.offsetHeight,
          width: table.offsetWidth,
          height: table.offsetHeight,
        };
      } else {
        // no layout sizes (e.g. a test DOM): screen boxes
        const t = table.getBoundingClientRect();
        const b = body.getBoundingClientRect();
        next = {
          cols: periods.map((_, i): [number, number] => {
            const r = colRefs.current[i]?.getBoundingClientRect();
            return r ? [r.left - t.left, r.right - t.left] : [0, 0];
          }),
          top: b.top - t.top,
          bottom: b.bottom - t.top,
          width: t.width,
          height: t.height,
        };
      }
      setGeo((g) => {
        return g && JSON.stringify(g) === JSON.stringify(next) ? g : next;
      });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(table);
    return () => ro.disconnect();
  }, [periods, rows, curve, visibleKey]);

  const scaleMax = Math.max(100, layout.totalWeight);
  const hasActual = layout.actualCumulative.some((v) => v !== null);
  const level = (gap: number | null, plan: number) => (deviationAlert === false ? null : deviationLevel(gap, plan, deviationAlert));
  const status = (() => {
    let i = -1;
    layout.actualCumulative.forEach((v, k) => {
      if (v !== null) i = k;
    });
    if (i < 0) return null;
    const gap = layout.deviation[i]!;
    return { plan: layout.planCumulative[i], actual: layout.actualCumulative[i]!, gap, level: level(gap, layout.planCumulative[i]) };
  })();
  const ahead = useMemo(() => (forecast ? scheduleForecast(layout) : null), [forecast, layout]);
  const earned = useMemo(() => scheduleEarnedValue(layout, { actualCost, budget }), [layout, actualCost, budget]);
  const before = useMemo(() => baselineCumulative(layout, baseline, { step, holidays }), [layout, baseline, step, holidays]);
  const unit = locale.durationUnit[step];
  // an item's progress against its own plan by the last report (blank while it is not due to start)
  const rowTone = (r: ScheduleRow) => {
    if (r.progress === null || r.planProgress === null) return '';
    const l = level(r.progress - r.planProgress, r.planProgress);
    return l === 'critical' || l === 'warning' ? 'text-danger-strong dark:text-danger-light' : r.progress > r.planProgress + 1e-9 ? 'text-success-strong dark:text-success-light' : '';
  };
  const delayText = (f: ScheduleForecast) => {
    const amount = Math.abs(f.delay);
    if (amount < 0.05) return '';
    const text = `${new Intl.NumberFormat(numberLocale ?? 'en-US', { maximumFractionDigits: 1 }).format(amount)} ${unit}`;
    return f.delay > 0 ? locale.late(text) : locale.early(text);
  };

  const drawing = (() => {
    if (!curve || !geo || !periods.length) return null;
    const { cols, top, bottom } = geo;
    const y = (v: number) => bottom - ((bottom - top) * v) / scaleMax;
    const path = (values: readonly (number | null)[]) => {
      const pts: string[] = [`M${cols[0][0]},${y(0)}`];
      values.forEach((v, i) => {
        if (v !== null) pts.push(`L${cols[i][1]},${y(v)}`);
      });
      return pts.join('');
    };
    const actualVals = layout.actualCumulative;
    // holiday runs, merged
    const runs: { from: number; to: number; label: string }[] = [];
    periods.forEach((p, i) => {
      if (p.holiday === null) return;
      const last = runs[runs.length - 1];
      if (last && last.to === i - 1 && last.label === p.holiday) last.to = i;
      else runs.push({ from: i, to: i, label: p.holiday });
    });
    const day = dayNumber(today);
    const todayX = (() => {
      if (day === null) return null;
      const i = periods.findIndex((p) => dayNumber(p.start)! <= day && dayNumber(p.end)! >= day);
      if (i < 0) return null;
      const len = dayNumber(periods[i].end)! - dayNumber(periods[i].start)! + 1;
      return cols[i][0] + ((day - dayNumber(periods[i].start)! + 0.5) / len) * (cols[i][1] - cols[i][0]);
    })();
    const axisX = cols[cols.length - 1][1] + 6;
    // x of a fractional period position (2.5 = halfway through the third period)
    const xAt = (t: number) => {
      const i = Math.min(cols.length - 1, Math.max(0, Math.floor(t)));
      return cols[i][0] + (cols[i][1] - cols[i][0]) * Math.min(1, Math.max(0, t - i));
    };
    const xOfDay = (d: number) => {
      const i = periods.findIndex((p) => dayNumber(p.start)! <= d && dayNumber(p.end)! >= d);
      if (i < 0) return null;
      const len = dayNumber(periods[i].end)! - dayNumber(periods[i].start)! + 1;
      return xAt(i + (d - dayNumber(periods[i].start)! + 0.5) / len);
    };
    const marks = (milestones ?? []).map((m, k) => {
      const muted = 'fill-ink/75 text-[10px] font-medium dark:fill-ink-dark/75';
      if (m.value !== undefined) {
        const at = milestoneReach(layout, m.value);
        const yy = y(m.value);
        return (
          <g key={k}>
            <line x1={cols[0][0]} x2={axisX - 4} y1={yy} y2={yy} className="stroke-ink/35 dark:stroke-ink-dark/40" strokeDasharray="2 3" />
            <text x={axisX - 6} y={yy - 3} textAnchor="end" className={muted}>
              {at.actual !== null ? '✓ ' : ''}
              {m.label} · {m.value}%
            </text>
            {at.plan !== null && <circle cx={xAt(at.plan)} cy={yy} r={3.5} className="fill-surface dark:fill-surface-dark" stroke={PLAN_COLOR} strokeWidth={1.5} />}
          </g>
        );
      }
      const d = dayNumber(m.date);
      const x = d === null ? null : xOfDay(d);
      if (x === null) return null;
      return (
        <g key={k}>
          <line x1={x} x2={x} y1={top} y2={bottom} className="stroke-ink/45 dark:stroke-ink-dark/50" strokeDasharray="6 3" />
          <text x={x + 4} y={bottom - 6} className={muted}>
            {m.label}
          </text>
        </g>
      );
    });
    // a tick every 10, or 20 / 25 / 50 when the rows are too short for that
    const tickStep = [10, 20, 25, 50].find((t) => ((bottom - top) * t) / scaleMax >= 14) ?? 100;
    const ticks = Array.from({ length: Math.floor(scaleMax / tickStep) + 1 }, (_, k) => k * tickStep);
    return (
      <svg ref={svgRef} width={geo.width} height={geo.height} aria-hidden="true" {...slot('curve', SCHEDULE_CURVE)}>
        {runs.map((r) => {
          const cx = (cols[r.from][0] + cols[r.to][1]) / 2;
          const cy = (top + bottom) / 2;
          return r.label ? (
            <text
              key={r.from}
              x={cx}
              y={cy}
              transform={`rotate(-90 ${cx} ${cy})`}
              textAnchor="middle"
              dominantBaseline="central"
              className="fill-ink/70 text-[22px] font-semibold tracking-[0.2em] uppercase dark:fill-ink-dark/70"
            >
              {r.label}
            </text>
          ) : null;
        })}
        {ticks.map((t) => (
          <text key={t} x={axisX} y={y(t)} dominantBaseline="central" className="fill-ink/60 text-[10px] tabular-nums dark:fill-ink-dark/60">
            {t}
          </text>
        ))}
        {todayX !== null && (
          <g>
            <line x1={todayX} x2={todayX} y1={top} y2={bottom} className="stroke-danger" strokeDasharray="4 3" strokeWidth={1.5} />
            <text x={todayX + 4} y={top + 12} className="fill-danger text-[11px] font-medium dark:fill-danger-light">
              {locale.today}
            </text>
          </g>
        )}
        {hover && cols[hover.index] && (
          <rect x={cols[hover.index][0]} y={top} width={cols[hover.index][1] - cols[hover.index][0]} height={bottom - top} className={SCHEDULE_HOVER_BAND} />
        )}
        {marks}
        {before.length > 0 && <path d={path(before)} fill="none" stroke={BASELINE_COLOR} strokeWidth={1.5} strokeLinejoin="round" />}
        <path d={path(layout.planCumulative)} fill="none" stroke={PLAN_COLOR} strokeWidth={2} strokeLinejoin="round" />
        {hasActual && (
          <>
            <path d={path(actualVals)} fill="none" stroke={ACTUAL_COLOR} strokeWidth={2.5} strokeLinejoin="round" />
            {actualVals.map((v, i) => (v === null ? null : <circle key={i} cx={cols[i][1]} cy={y(v)} r={3} fill={ACTUAL_COLOR} />))}
          </>
        )}
        {ahead && ahead.values.some((v, i) => v !== null && i >= ahead.elapsed) && (
          <path
            d={ahead.values.reduce<string>((d, v, i) => (v === null ? d : `${d}${d ? 'L' : 'M'}${cols[i][1]},${y(v)}`), '')}
            fill="none"
            stroke={ACTUAL_COLOR}
            strokeWidth={2}
            strokeDasharray="5 4"
            strokeLinejoin="round"
            opacity={0.8}
          />
        )}
      </svg>
    );
  })();

  // editing: where the dialog opens first (the period of today, else the next one to report)
  const todayIndex = (() => {
    const d = dayNumber(today);
    return d === null ? -1 : periods.findIndex((p) => dayNumber(p.start)! <= d && dayNumber(p.end)! >= d);
  })();
  const editPeriod = todayIndex >= 0 ? todayIndex : Math.min(Math.max(0, periods.length - 1), layout.reported);
  // the first and last period of an item's planned cells, when it can be dragged (dates, no own split)
  const planRun = (r: ScheduleRow): [number, number] | null => {
    const it = itemOf(r.key);
    if (!it || it.plan?.length || it.start === undefined) return null;
    const first = r.cells.findIndex((c) => c !== null && c !== 0);
    if (first < 0) return null;
    let last = first;
    r.cells.forEach((c, i) => {
      if (c !== null && c !== 0) last = i;
    });
    return [first, last];
  };
  const dragRef = useRef<{ key: string; mode: 'move' | 'start' | 'end'; x: number; width: number; delta: number } | null>(null);
  const cellEditProps = (r: ScheduleRow, index: number, draggable: boolean) => ({
    onPointerDown: (e: React.PointerEvent<HTMLTableCellElement>) => {
      moved.current = false; // a new press: an old drag no longer swallows its click
      if (e.button !== 0 || !draggable) return;
      const target = e.target as Element;
      if (!target.closest('[class*="cursor-grab"]')) return; // only the blue cells move
      e.preventDefault(); // no text selection while dragging
      const edge = target.closest('[data-edge]')?.getAttribute('data-edge');
      dragRef.current = { key: r.key, mode: edge === 'start' || edge === 'end' ? edge : 'move', x: e.clientX, width: e.currentTarget.getBoundingClientRect().width || columnWidth, delta: 0 };
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent<HTMLTableCellElement>) => {
      const d = dragRef.current;
      if (!d) return;
      const delta = Math.round((e.clientX - d.x) / d.width);
      if (delta !== d.delta) {
        d.delta = delta;
        setDrag({ key: d.key, mode: d.mode, delta });
      }
    },
    onPointerUp: () => {
      const d = dragRef.current;
      dragRef.current = null;
      setDrag(null);
      if (d && d.delta) {
        commit(updateScheduleItem(data, d.key, (it) => moveItem(it, d.mode, d.delta)));
        moved.current = true; // the click that follows is part of the drag
      }
    },
    onPointerCancel: () => {
      dragRef.current = null;
      setDrag(null);
    },
    onClick: () => {
      if (moved.current) {
        moved.current = false;
        return;
      }
      setEditing({ key: r.key, period: index });
    },
  });
  const moved = useRef(false);
  const editingItem = editing ? itemOf(editing.key) : null;

  const tip = (() => {
    if (!hover || !geo || !geo.cols[hover.index]) return null;
    const i = hover.index;
    const p = periods[i];
    const [left, right] = geo.cols[i];
    // on the left of the column when the right has no room in view
    const flip = right + 230 > Math.min(geo.width, hover.viewRight);
    const gap = layout.deviation[i];
    const lvl = gap === null ? null : level(gap, layout.planCumulative[i]);
    const rows: { name: string; value: string; color?: string; tone?: string }[] = [
      { name: locale.plan, value: `${fmt(layout.planCumulative[i])}%`, color: PLAN_COLOR },
      ...(before.length ? [{ name: locale.baseline, value: `${fmt(before[i])}%`, color: BASELINE_COLOR }] : []),
      ...(layout.actualCumulative[i] !== null ? [{ name: locale.actual, value: `${fmt(layout.actualCumulative[i])}%`, color: ACTUAL_COLOR }] : []),
      ...(gap !== null ? [{ name: lvl && lvl !== 'ok' ? `${locale.deviation} · ${locale.level[lvl]}` : locale.deviation, value: `${gap > 0 ? '+' : ''}${fmt(gap)}%`, tone: scheduleLevelClass(lvl) }] : []),
      ...(ahead && i >= ahead.elapsed && ahead.values[i] !== null ? [{ name: locale.forecast, value: `${fmt(ahead.values[i])}%`, color: ACTUAL_COLOR }] : []),
    ];
    return (
      <div
        role="presentation"
        {...slot('tooltip', SCHEDULE_TIP, {
          left: flip ? left - 8 : right + 8,
          top: hover.scrollTop + geo.top + 8,
          transform: flip ? 'translateX(-100%)' : undefined,
        })}
      >
        <div className="mb-1 text-ink/65 dark:text-ink-dark/65">
          {step === 'week' ? locale.period(i + 1) : dateText(p.start, { month: 'long', year: 'numeric' })} ·{' '}
          {dateText(p.start, { day: 'numeric', month: 'short' })} – {dateText(p.end, { day: 'numeric', month: 'short' })}
          {p.holiday !== null && p.holiday !== '' ? ` · ${p.holiday}` : ''}
        </div>
        <ul className="space-y-0.5">
          {rows.map((r) => (
            <li key={r.name} className="flex items-center gap-2">
              <span aria-hidden="true" className="h-0.5 w-3 shrink-0 rounded-full" style={{ background: r.color ?? 'transparent' }} />
              <span className={`rounded px-0.5 font-semibold tabular-nums ${r.tone ?? ''}`}>{r.value}</span>
              <span className="text-ink/65 dark:text-ink-dark/65">{r.name}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  })();

  const download = async () => {
    const todayDay = dayNumber(today);
    const opts = typeof exportable === 'object' ? exportable : {};
    const plain = (v: number) => new Intl.NumberFormat(numberLocale ?? 'en-US', { maximumFractionDigits: 0 }).format(v);
    const day = (iso: string) => dateText(iso, { day: 'numeric', month: 'short', year: 'numeric' });
    // the summary as plain lines under the table
    const notes = [
      status &&
        `${locale.actual} ${fmt(status.actual)}% · ${locale.plan} ${fmt(status.plan)}% (${status.gap > 0 ? '+' : ''}${fmt(status.gap)}%)${
          status.level && status.level !== 'ok' ? ` · ${locale.level[status.level]}` : ''
        }`,
      ahead && `${locale.finish(day(ahead.finishDate))}${delayText(ahead) ? ` (${delayText(ahead)})` : ''}`,
      earned &&
        [
          `${locale.plannedValue} ${plain(earned.planned)}`,
          `${locale.earnedValue} ${plain(earned.earned)}`,
          earned.cpi !== null && `${locale.actualCost} ${plain(earned.cost)}`,
          `SPI ${fmtRatio(earned.spi)}`,
          earned.cpi !== null && `CPI ${fmtRatio(earned.cpi)}`,
          earned.estimate !== null && `${locale.estimate} ${plain(earned.estimate)}`,
        ]
          .filter(Boolean)
          .join(' · '),
    ].filter((n): n is string => !!n);
    const sheet = scheduleXlsxSheet(layout, {
      ...locale,
      sheetName: locale.sheet,
      title: opts.title ?? (typeof title === 'string' || typeof title === 'number' ? String(title) : locale.sheet),
      subtitle: opts.subtitle ?? (todayDay !== null ? `${locale.today}: ${day(new Date(todayDay * 864e5).toISOString().slice(0, 10))}` : ''),
      precision,
      baseline: before,
      levels: layout.deviation.map((g, i) => level(g, layout.planCumulative[i])),
      monthLabel: (m) => dateText(`${m}-01`, { month: 'long', year: 'numeric' }),
      rangeLabel: (a, b) => `${dateText(a, { day: '2-digit', month: 'short' })} – ${dateText(b, { day: '2-digit', month: 'short' })}`,
      notes,
      chart: opts.chart !== false && { title: locale.chartTitle },
    });
    const bytes = await writeXlsx([sheet]);
    const name = opts.fileName ? opts.fileName : `${locale.sheet}.xlsx`;
    downloadBytes(bytes, name.endsWith('.xlsx') ? name : `${name}.xlsx`);
  };

  const leadStyle = (i: number, extra?: CSSProperties): CSSProperties => ({
    left: leftOf[i],
    width: leads[i].width,
    minWidth: leads[i].width,
    maxWidth: leads[i].width,
    ...extra,
  });
  const periodStyle: CSSProperties = { width: columnWidth, minWidth: columnWidth, maxWidth: columnWidth };
  const lastLead = leads.length;

  const footRows: { key: string; label: string; values: readonly (number | null)[]; tone?: (v: number, i: number) => string }[] = [
    { key: 'pp', label: locale.planPerPeriod, values: layout.planPerPeriod },
    { key: 'pc', label: locale.planCumulative, values: layout.planCumulative },
    ...(before.length ? [{ key: 'bc', label: locale.baselineCumulative, values: before }] : []),
    ...(hasActual
      ? [
          { key: 'ap', label: locale.actualPerPeriod, values: layout.actualPerPeriod },
          { key: 'ac', label: locale.actualCumulative, values: layout.actualCumulative },
          {
            key: 'dv',
            label: locale.deviation,
            values: layout.deviation,
            // the level colors the cell; without one, behind is red and ahead green
            tone: (v: number, i: number) =>
              scheduleLevelClass(level(v, layout.planCumulative[i])) ||
              (v < -1e-9 ? 'text-danger-strong dark:text-danger-light' : v > 1e-9 ? 'text-success-strong dark:text-success-light' : ''),
          },
        ]
      : []),
  ];

  const swatch = (color: string, dashed = false) => (
    <svg width="18" height="6" aria-hidden="true">
      <line x1="0" x2="18" y1="3" y2="3" stroke={color} strokeWidth="2.5" strokeDasharray={dashed ? '4 3' : undefined} />
    </svg>
  );

  return (
    <div {...rest} {...slot('root', SCHEDULE_ROOT)}>
      <div {...slot('bar', SCHEDULE_BAR)}>
        {title ? <div className={SCHEDULE_TITLE}>{title}</div> : <span className="me-auto" />}
        {status && (
          <span className="order-last basis-full tabular-nums">
            <span className="text-ink/65 dark:text-ink-dark/65">{locale.actual} </span>
            <b>{fmt(status.actual)}%</b>
            <span className="text-ink/65 dark:text-ink-dark/65"> · {locale.plan} </span>
            <b>{fmt(status.plan)}%</b>
            <span
              className={
                status.gap < -1e-9 ? ' text-danger-strong dark:text-danger-light' : status.gap > 1e-9 ? ' text-success-strong dark:text-success-light' : ''
              }
            >
              {' '}
              ({status.gap > 0 ? '+' : ''}
              {fmt(status.gap)}%)
            </span>
            {status.level && <span className={`ms-2 rounded px-1.5 py-px text-xs font-semibold ${scheduleLevelClass(status.level)}`}>{locale.level[status.level]}</span>}
            {ahead && (
              <span className="text-ink/65 dark:text-ink-dark/65">
                {' · '}
                {locale.finish(dateText(ahead.finishDate, { day: 'numeric', month: 'short', year: 'numeric' }))}
                {delayText(ahead) && ` (${delayText(ahead)})`}
              </span>
            )}
          </span>
        )}
        {earned && <EarnedValueLine ev={earned} money={money} ratio={fmtRatio} locale={locale} />}
        {editable && <span className="order-last basis-full text-xs text-ink/65 print:hidden dark:text-ink-dark/65">{locale.editHint}</span>}
        {rows.length > 0 && Math.abs(layout.totalWeight - 100) > 10 ** -precision / 2 && (
          <span role="status" className="order-last basis-full text-xs font-medium text-danger-strong dark:text-danger-light">
            ⚠ {locale.weightTotal(fmt(layout.totalWeight))}
          </span>
        )}
        {curve && (
          <span className={SCHEDULE_LEGEND}>
            {swatch(PLAN_COLOR)} {locale.plan}
          </span>
        )}
        {curve && before.length > 0 && (
          <span className={SCHEDULE_LEGEND}>
            {swatch(BASELINE_COLOR)} {locale.baseline}
          </span>
        )}
        {curve && hasActual && (
          <span className={SCHEDULE_LEGEND}>
            {swatch(ACTUAL_COLOR)} {locale.actual}
          </span>
        )}
        {curve && ahead && (
          <span className={SCHEDULE_LEGEND}>
            {swatch(ACTUAL_COLOR, true)} {locale.forecast}
          </span>
        )}
        {groupKeys.length > 0 && (
          // one button: closes every group while any is open, else opens them all
          <Button
            size="small"
            type="text"
            className="print:hidden"
            aria-label={anyOpen ? locale.collapseAll : locale.expandAll}
            title={anyOpen ? locale.collapseAll : locale.expandAll}
            icon={anyOpen ? <ChevronsDownUp size={ICONS_SIZE} aria-hidden="true" /> : <ChevronsUpDown size={ICONS_SIZE} aria-hidden="true" />}
            onClick={() => setExpanded(anyOpen ? [] : groupKeys)}
          />
        )}
        {exportable && (
          <Button size="small" icon={<Download size={ICONS_SIZE} aria-hidden="true" />} onClick={() => void download()} className="print:hidden">
            {locale.export}
          </Button>
        )}
      </div>
      <div
        ref={scrollRef}
        onScroll={clipCurve}
        {...slot(
          'scroll',
          SCHEDULE_SCROLL,
          fitBox ? { height: fitBox.height, overflow: 'hidden' } : maxHeight !== undefined ? { maxHeight } : undefined,
        )}
      >
        <div
          ref={innerRef}
          className="relative w-max"
          style={fitBox ? { transform: `scale(${fitBox.scale})`, transformOrigin: 'top left' } : undefined}
          onMouseOver={onPointer}
          onMouseLeave={() => setHover(null)}
        >
          <table ref={tableRef} {...slot('table', SCHEDULE_TABLE)}>
            <caption className="sr-only">{title ?? locale.sheet}</caption>
            <thead {...slot('head', SCHEDULE_HEAD)}>
              <tr>
                {leads.map((c, i) => (
                  <th key={c.key} scope="col" rowSpan={3} className={scheduleHeadClass(true)} style={leadStyle(i)}>
                    {c.label}
                    {c.key === 'duration' && <div className="font-normal opacity-70">({locale.durationUnit[step]})</div>}
                  </th>
                ))}
                {months.map((m) => (
                  <th key={m.month} scope="colgroup" colSpan={m.span} className={scheduleHeadClass(false)}>
                    {dateText(`${m.month}-01`, { month: 'long', year: 'numeric' })}
                  </th>
                ))}
                <th rowSpan={3} aria-hidden="true" className={scheduleHeadClass(false)} style={{ width: AXIS, minWidth: AXIS }}>
                  %
                </th>
              </tr>
              <tr>
                {periods.map((p) => (
                  <th key={p.index} data-period={p.index} scope="col" className={`${scheduleHeadClass(false)} font-normal whitespace-nowrap`} style={periodStyle}>
                    {dateText(p.start, { day: '2-digit', month: 'short' })}
                    <br />
                    {dateText(p.end, { day: '2-digit', month: 'short' })}
                  </th>
                ))}
              </tr>
              <tr>
                {periods.map((p, i) => (
                  <th
                    key={p.index}
                    ref={(el) => {
                      colRefs.current[i] = el;
                    }}
                    scope="col"
                    aria-label={locale.period(p.index + 1)}
                    className={scheduleHeadClass(false)}
                    style={periodStyle}
                  >
                    {p.index + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody ref={bodyRef}>
              {visible.map((r) => {
                const closed = r.group && !expanded.has(r.key);
                return (
                  <tr key={r.key} {...slot('row', '')}>
                    <td className={scheduleLeadClass({ group: r.group, align: 'center' })} style={leadStyle(0)}>
                      {r.code}
                    </td>
                    {r.group ? (
                      <th scope="row" className={scheduleLeadClass({ group: true })} style={leadStyle(1, { padding: 0 })}>
                        <button
                          type="button"
                          aria-expanded={!closed}
                          onClick={() => toggleGroup(r.key)}
                          className={SCHEDULE_TOGGLE}
                          style={{ paddingInlineStart: 2 + r.depth * 14 }}
                        >
                          <ChevronRight size={12} aria-hidden="true" className={`shrink-0 transition-transform ${closed ? '' : 'rotate-90'}`} />
                          <span className="truncate" title={r.name}>
                            {r.name}
                          </span>
                        </button>
                      </th>
                    ) : (
                      <th scope="row" className={scheduleLeadClass()} style={leadStyle(1, { paddingInlineStart: 6 + r.depth * 14 })}>
                        <span className="block truncate" title={r.name}>
                          {r.name}
                        </span>
                      </th>
                    )}
                    <td className={scheduleLeadClass({ group: r.group, align: 'end' })} style={leadStyle(2)}>
                      {fmt(r.weight)}
                    </td>
                    {withValue && (
                      <td className={scheduleLeadClass({ group: r.group, align: 'end' })} style={leadStyle(3)}>
                        {money(r.value)}
                      </td>
                    )}
                    <td className={scheduleLeadClass({ align: 'center' })} style={leadStyle(leadIndex.duration)}>
                      {r.group ? '' : r.duration || ''}
                    </td>
                    {leadIndex.progress >= 0 && (
                      <td
                        className={`${scheduleLeadClass({ group: r.group, align: 'end' })} ${r.progress === null ? '' : rowTone(r)}`}
                        style={leadStyle(leadIndex.progress, editable && !r.group ? { padding: 0 } : undefined)}
                        title={r.planProgress === null ? undefined : `${locale.plan} ${fmtPct(r.planProgress)}%`}
                      >
                        {editable && !r.group ? (
                          // the keyboard way into the editor: one button per item
                          <button
                            type="button"
                            data-edit={r.key}
                            aria-label={locale.edit(r.name)}
                            onClick={() => setEditing({ key: r.key, period: editPeriod })}
                            className={SCHEDULE_EDIT_BUTTON}
                          >
                            {r.progress === null ? '–' : fmtPct(r.progress)}
                          </button>
                        ) : r.progress === null || (r.progress === 0 && !r.planProgress) ? (
                          ''
                        ) : (
                          fmtPct(r.progress)
                        )}
                      </td>
                    )}
                    {periods.map((p) => {
                      // an open group leaves its cells to its items; a closed one shows their sum
                      const visibleCells = !r.group || closed;
                      const v = visibleCells ? r.cells[p.index] : null;
                      const done = visibleCells ? r.actualCells[p.index] : null;
                      const editHere = editable && !r.group;
                      const run = editHere ? planRun(r) : null;
                      const planned = v !== null && v !== undefined && v !== 0;
                      return (
                        <td
                          key={p.index}
                          data-period={p.index}
                          {...slot('cell', `${schedulePeriodClass({ holiday: p.holiday !== null })}${editHere ? ' cursor-cell' : ''}`)}
                          {...(editHere ? cellEditProps(r, p.index, planned && run !== null) : {})}
                        >
                          {planned && (
                            <div className={`${closed ? SCHEDULE_GROUP_CELL : SCHEDULE_BAR_CELL}${run ? ' relative touch-none select-none cursor-grab' : ''}`}>
                              {fmt(v)}
                              {run && p.index === run[0] && <span data-edge="start" aria-hidden="true" className={`${SCHEDULE_EDGE} start-0`} />}
                              {run && p.index === run[1] && <span data-edge="end" aria-hidden="true" className={`${SCHEDULE_EDGE} end-0`} />}
                            </div>
                          )}
                          {done !== null && done !== undefined && (
                            <div className={SCHEDULE_ACTUAL_CELL} title={locale.actual}>
                              {fmt(done)}
                            </div>
                          )}
                        </td>
                      );
                    })}
                    <td aria-hidden="true" className="border-b border-line dark:border-line-dark" />
                  </tr>
                );
              })}
            </tbody>
            <tfoot {...slot('foot', '')}>
              {footRows.map((f) => (
                <tr key={f.key}>
                  <th scope="row" colSpan={lastLead} className={scheduleLeadClass({ foot: true })} style={{ left: 0 }}>
                    {f.label}
                  </th>
                  {periods.map((p) => {
                    const v = f.values[p.index];
                    return (
                      <td key={p.index} data-period={p.index} className={`${schedulePeriodClass({ foot: true })} px-0.5 py-1 ${v !== null && f.tone ? f.tone(v, p.index) : ''}`}>
                        {fmt(v)}
                      </td>
                    );
                  })}
                  <td aria-hidden="true" className="border-b border-line bg-neutral-100 dark:border-line-dark dark:bg-neutral-800" />
                </tr>
              ))}
            </tfoot>
          </table>
          {drawing}
          {tip}
          {editing && editingItem && (
            <ScheduleEditor
              item={editingItem}
              periods={periods}
              period={editing.period}
              withValue={withValue}
              periodLabel={(p) =>
                `${step === 'week' ? locale.period(p.index + 1) : dateText(p.start, { month: 'long', year: 'numeric' })} · ${dateText(p.start, { day: 'numeric', month: 'short' })}`
              }
              texts={locale}
              onSave={(next) => {
                const key = editing.key;
                setEditing(null);
                commit(updateScheduleItem(data, key, () => next));
              }}
              onCancel={() => setEditing(null)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
