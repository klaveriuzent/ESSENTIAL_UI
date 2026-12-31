import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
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
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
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
  SCHEDULE_LEGEND_OFF,
  SCHEDULE_LEGEND_OVERLAY,
  SCHEDULE_LEGEND_ROW,
  SCHEDULE_ROOT,
  SCHEDULE_SUMMARY,
  SCHEDULE_SUMMARY_PLACE,
  SCHEDULE_SCROLL,
  SCHEDULE_TABLE,
  SCHEDULE_TIP,
  SCHEDULE_TITLE,
  SCHEDULE_TOGGLE,
  scheduleHeadClass,
  scheduleLeadClass,
  scheduleLegendItemClass,
  schedulePeriodClass,
  scheduleLevelClass,
} from '@klaveriuzent/essential-ui-core/recipes/s-curve-schedule.js';
import type { SCurveSchedulePart } from '@klaveriuzent/essential-ui-core/recipes/s-curve-schedule.js';
import { downloadBytes, writeXlsx } from '@klaveriuzent/essential-ui-core/xlsx/xlsx.js';
import { ChevronRight, ChevronsUpDown, Download, createIcon } from '../../lib/icons.tsx';
import { ArrowLeftRight, ZoomIn, ZoomOut } from '../../lib/icons.tsx';
import { flushSync } from 'react-dom';
import { useTextScale } from './ChartFrame.tsx';
import { canStepZoom, clampZoom, fitZoom, scheduleMonthLabel, scheduleZoomDetail, stepZoom, zoomLevels as sortZoomLevels, zoomScrollLeft, zoomedColumnWidth } from '@klaveriuzent/essential-ui-core/Chart/scheduleZoom.js';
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

/** A curve of the drawing, as the legend names it. */
export type ScheduleCurve = 'plan' | 'baseline' | 'actual' | 'forecast';

/** Where the legend goes, and whether its entries hide / show their curve. */
export interface ScheduleLegendOptions {
  /**
   * 'top-end' in the bar next to the buttons, 'top' its own row above the table, 'bottom' below the table,
   * 'overlay' a small box over the curve area (in the corner given by corner).
   * @default 'top-end'
   */
  position?: 'top-end' | 'top' | 'bottom' | 'overlay';
  /** The corner of the curve area for position 'overlay'. @default 'top-start' */
  corner?: 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end';
  /** Click an entry to hide or show its curve. @default true */
  interactive?: boolean;
}

/** One summary piece: actual vs plan, the deviation level, the expected finish, the earned value line. */
export type ScheduleSummaryItem = 'progress' | 'level' | 'finish' | 'earnedValue';

/** The numbers behind the summary (what a summary render gets). */
export interface ScheduleSummaryInfo {
  /** Cumulative actual (%) at the last report; null before the first. */
  actual: number | null;
  /** Cumulative plan (%) at the last report. */
  plan: number | null;
  /** actual − plan (percentage points; below 0 = behind). */
  gap: number | null;
  /** The deviation level (null with deviationAlert false or no report). */
  level: DeviationLevel | null;
  /** Index of the last reported period (-1 before the first). */
  reported: number;
  /** Expected finish date (YYYY-MM-DD) at the pace so far; null without forecast. */
  finishDate: string | null;
  /** Periods late (> 0) or early (< 0) against the plan's end; null without forecast. */
  delay: number | null;
  /** The delay as text, e.g. "2 weeks late" ('' when on time). */
  delayText: string;
  /** Earned value (with actualCost / budget or item values), else null. */
  earnedValue: ScheduleEarnedValue | null;
}

/** Where the summary goes and what it shows. */
export interface ScheduleSummaryOptions {
  /** 'top' in the bar above the table, 'bottom' below the table. @default 'top' */
  position?: 'top' | 'bottom';
  /** The pieces to show, in their usual order. @default every piece */
  items?: readonly ScheduleSummaryItem[];
  /** Draw it yourself: gets the numbers and the default content (return null to show nothing). */
  render?: (info: ScheduleSummaryInfo, node: ReactNode) => ReactNode;
}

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
  /**
   * Zoom of the timeline (controlled): the period columns are columnWidth × zoom wide (1 = 100%); the left
   * columns stay as they are. Narrow columns shorten their dates and keep the cell numbers for screen readers
   * and the tooltip. Not used with fit, nor when printing or in the Excel file.
   */
  zoom?: number;
  /** The zoom at first (uncontrolled). @default 1 */
  defaultZoom?: number;
  /** Called with the new zoom from the buttons, Ctrl/⌘ + + / - / 0, Ctrl/⌘ + wheel, or fitting to the width. */
  onZoomChange?: (zoom: number) => void;
  /**
   * The zoom buttons above the table (−, the zoom in % that resets to 100%, +, and fit to width) and the
   * Ctrl/⌘ shortcuts. Off with fit, which already scales the whole schedule.
   * @default true
   */
  zoomable?: boolean;
  /** The zoom steps of − and +. @default [0.5, 0.75, 1, 1.25, 1.5, 2] */
  zoomLevels?: readonly number[];
  /**
   * The curve legend (Plan, Original plan, Actual, Forecast): false hides it; an object places it
   * ({ position: 'top-end' | 'top' | 'bottom' | 'overlay', corner }) and interactive: false keeps its entries
   * from hiding their curve. A hidden curve stays hidden when printed; the Excel file always has every number.
   * @default { position: 'top-end', interactive: true }
   */
  legend?: boolean | ScheduleLegendOptions;
  /** The curves left out of the drawing and the tooltip (controlled); the legend shows their entries dimmed. */
  hiddenCurves?: readonly ScheduleCurve[];
  /** The curves hidden at first (uncontrolled). @default [] */
  defaultHiddenCurves?: readonly ScheduleCurve[];
  /** Called with the hidden curves when a legend entry is clicked. */
  onHiddenCurvesChange?: (curves: ScheduleCurve[]) => void;
  /**
   * The summary: actual vs plan with the deviation level, the expected finish, and the earned value line.
   * false hides it; an object moves it under the table (position: 'bottom'), picks its pieces (items) or
   * draws it (render(info, node)). The Excel file always has the full summary.
   * @default { position: 'top' }
   */
  summary?: boolean | ScheduleSummaryOptions;
  /**
   * The schedule is loading: before the first data a table-shaped placeholder (as tall as maxHeight, else
   * about eight rows), with data the table stays, dimmed. Read out politely.
   * @default false
   */
  loading?: boolean;
  /** Loading failed: true shows the default message, a node shows that message, in place of the schedule. */
  error?: boolean | ReactNode;
  /** With error: a "Reload" button that calls this. */
  onRetry?: () => void;
  /** What shows without work items. @default a line that there are no work items yet and how to add them */
  empty?: ReactNode;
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
  legend: 'Curves',
  summary: 'Progress summary',
  zoom: 'Zoom',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  zoomReset: (percent: string) => `Zoom ${percent}, reset to 100%`,
  zoomFit: 'Fit the timeline to the width',
  endBeforeStart: 'The end period is before the start period',
  progressBelow: (min: string) => `At least ${min}% (the progress of the period before)`,
  progressAbove: (max: string) => `At most ${max}% (the progress of a later period)`,
  changed: 'Change saved',
  undone: 'Change undone',
  undo: 'Undo',
  loading: 'Loading the schedule…',
  loadFailed: 'The schedule could not be loaded.',
  retry: 'Reload',
  empty: 'No work items yet',
  emptyHint: 'Add work items with a weight and a start and end date to build the schedule.',
};

const ICONS_SIZE = 14;
// the month header's forms when the zoomed-out columns are narrow (see scheduleMonthLabel)
const MONTH_FORMS: Record<'long' | 'short' | 'narrow' | 'none', Intl.DateTimeFormatOptions | null> = {
  long: { month: 'long', year: 'numeric' },
  short: { month: 'short', year: '2-digit' },
  narrow: { month: 'short' },
  none: null,
};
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
    <span className="flex flex-wrap gap-x-3 gap-y-0.5 tabular-nums">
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

/** The zoom buttons of the toolbar: −, the zoom in % (back to 100%), + and fit to width. */
function ZoomControls({
  zoom,
  levels,
  fitting,
  locale,
  onZoom,
  onFit,
}: {
  zoom: number;
  levels: readonly number[];
  fitting: boolean;
  locale: typeof DEFAULT_LOCALE;
  onZoom: (zoom: number) => void;
  onFit: () => void;
}) {
  const percent = `${Math.round(zoom * 100)}%`;
  const reset = locale.zoomReset(percent);
  return (
    <span role="group" aria-label={locale.zoom} className="inline-flex items-center rounded-md border border-line print:hidden dark:border-line-dark">
      <Button
        size="small"
        type="text"
        aria-label={locale.zoomOut}
        title={locale.zoomOut}
        disabled={!canStepZoom(zoom, -1, levels)}
        icon={<ZoomOut size={ICONS_SIZE} aria-hidden="true" />}
        onClick={() => onZoom(stepZoom(zoom, -1, levels))}
      />
      <Button size="small" type="text" aria-label={reset} title={reset} className="min-w-12 tabular-nums" onClick={() => onZoom(clampZoom(1, levels))}>
        {percent}
      </Button>
      <Button
        size="small"
        type="text"
        aria-label={locale.zoomIn}
        title={locale.zoomIn}
        disabled={!canStepZoom(zoom, 1, levels)}
        icon={<ZoomIn size={ICONS_SIZE} aria-hidden="true" />}
        onClick={() => onZoom(stepZoom(zoom, 1, levels))}
      />
      <Button
        size="small"
        type="text"
        aria-label={locale.zoomFit}
        title={locale.zoomFit}
        aria-pressed={fitting}
        className={fitting ? 'bg-primary/10 text-primary-strong dark:bg-primary/20 dark:text-primary-light' : undefined}
        icon={<ArrowLeftRight size={ICONS_SIZE} aria-hidden="true" />}
        onClick={onFit}
      />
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

/** The same items by content: dates by time, lists and plain objects by their fields, the rest by identity. */
function sameItems(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => sameItems(v, b[i]));
  const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype && !('$$typeof' in v);
  if (!plain(a) || !plain(b)) return false;
  // a field set to undefined counts as left out (a JSON round trip drops it)
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => sameItems(a[k], b[k]));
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
    columnWidth: columnWidthProp = 56,
    nameWidth: nameWidthProp = 260,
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
    zoom: zoomProp,
    defaultZoom = 1,
    onZoomChange,
    zoomable = true,
    zoomLevels: zoomLevelsProp,
    legend = true,
    hiddenCurves: hiddenCurvesProp,
    defaultHiddenCurves,
    onHiddenCurvesChange,
    summary = true,
    loading = false,
    error,
    onRetry,
    empty,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('SCurveSchedule', props);
  const locale = useComponentLocale('SCurveSchedule', DEFAULT_LOCALE, localeProp);
  // the columns are as wide as their texts need: they grow with the user's text size
  const textScale = useTextScale();
  const wide = (px: number) => Math.round(px * textScale);
  const columnWidth = wide(columnWidthProp);
  const nameWidth = wide(nameWidthProp);
  const { lang, numberLocale } = useFormatLocale();
  const slot = slots('s-curve-schedule', { className, style, classNames, styles });
  // edits made here (until new items come in), and the move being dragged (shown before it is dropped)
  const [edited, setEdited] = useState<ScheduleItem[] | null>(null);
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
  // undo: the items before each change (the last 20), and the notice after a change or an undo
  const [undoStack, setUndoStack] = useState<(readonly ScheduleItem[])[]>([]);
  const [notice, setNotice] = useState<'changed' | 'undone' | null>(null);
  const noticeRef = useRef<HTMLSpanElement>(null);
  const refocus = useRef(false);
  // new items from the parent: the edits made here end. Unless they are those edits handed back, Undo starts over too,
  // or it would bring back items from before the outside change
  const sent = useRef<readonly ScheduleItem[] | undefined>(items);
  useEffect(() => {
    setEdited(null);
    if (sameItems(items, sent.current)) return;
    sent.current = items;
    setUndoStack([]);
    setNotice(null);
  }, [items]);
  const commit = (next: ScheduleItem[], record = true) => {
    if (record) {
      setUndoStack((st) => [...st.slice(-19), data]);
      setNotice('changed');
    }
    sent.current = next;
    setEdited(next);
    onItemsChange?.(next);
  };
  const undo = (fromButton = false) => {
    const prev = undoStack[undoStack.length - 1];
    if (!prev) return;
    // the Undo button goes away with the last step: the focus moves to the notice, not to the page
    refocus.current = fromButton && undoStack.length === 1;
    setUndoStack((st) => st.slice(0, -1));
    setNotice('undone');
    commit(prev.slice(), false);
  };
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    noticeRef.current?.focus();
  }, [undoStack]);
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
  // date formats are made once per language and options (a big schedule formats hundreds of dates per render)
  const dateFormats = useMemo(() => new Map<string, Intl.DateTimeFormat>(), [lang]); // eslint-disable-line react-hooks/exhaustive-deps -- a new cache per language
  const dateText = (iso: string, opts: Intl.DateTimeFormatOptions) => {
    const key = JSON.stringify(opts);
    let f = dateFormats.get(key);
    if (!f) dateFormats.set(key, (f = new Intl.DateTimeFormat(lang ?? 'en-US', { timeZone: 'UTC', ...opts })));
    return f.format(new Date(`${iso}T00:00:00Z`));
  };

  // the fixed columns on the left
  const leads = [
    { key: 'no', label: locale.no, width: wide(44) },
    { key: 'name', label: locale.name, width: nameWidth },
    { key: 'weight', label: locale.weight, width: wide(64) },
    ...(withValue ? [{ key: 'value', label: locale.value, width: wide(104) }] : []),
    { key: 'duration', label: locale.duration, width: wide(60) },
    ...(layout.itemProgress || editable ? [{ key: 'progress', label: locale.progress, width: wide(64) }] : []),
  ];
  const leftOf = leads.map((_, i) => leads.slice(0, i).reduce((s, c) => s + c.width, 0));
  const leadIndex = { duration: leads.findIndex((c) => c.key === 'duration'), progress: leads.findIndex((c) => c.key === 'progress') };
  const fmtRatio = (v: number) => new Intl.NumberFormat(numberLocale ?? 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v);
  const fmtPct = (v: number) => new Intl.NumberFormat(numberLocale ?? 'en-US', { maximumFractionDigits: 1 }).format(v);
  const AXIS = wide(36);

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
  // a box too narrow to show the periods beside the fixed columns (a phone): the left columns scroll away too
  const [loose, setLoose] = useState(false);
  const clipCurve = () => {
    const box = scrollRef.current;
    const svg = svgRef.current;
    if (box && svg) svg.style.clipPath = `inset(0 0 0 ${(loose ? 0 : box.scrollLeft) + leadWidth}px)`;
  };
  useLayoutEffect(clipCurve);

  // zoom: the period columns get wider or narrower (not with fit, which scales everything, nor in print)
  const zoomOn = zoomable && !fit;
  const levelsKey = zoomLevelsProp?.join(',') ?? '';
  const levels = useMemo(() => sortZoomLevels(levelsKey ? levelsKey.split(',').map(Number) : undefined), [levelsKey]);
  const [innerZoom, setInnerZoom] = useState(() => clampZoom(defaultZoom, levels));
  const [printing, setPrinting] = useState(false);
  const [fitting, setFitting] = useState(false);
  const zoom = zoomOn ? clampZoom(zoomProp ?? innerZoom, levels) : 1;
  const colW = printing ? columnWidth : zoomedColumnWidth(columnWidth, zoom);
  // narrower than columnWidth: dates and numbers shorten to what fits
  const detail = colW < columnWidth ? scheduleZoomDetail(colW / textScale, precision) : null;
  const zoomNow = useRef({ zoom, colW });
  zoomNow.current = { zoom, colW };
  // the spot to keep under the pointer while the columns change width
  const anchor = useRef<{ scrollLeft: number; pointer: number; before: number } | null>(null);
  const setZoom = (next: number, pointer?: number) => {
    const z = clampZoom(next, levels);
    if (Math.abs(z - zoomNow.current.zoom) < 1e-6) return;
    const box = scrollRef.current;
    // by default the middle of the visible part of the timeline stays put
    anchor.current = box ? { scrollLeft: box.scrollLeft, pointer: pointer ?? leadWidth + Math.max(0, box.clientWidth - leadWidth) / 2, before: zoomNow.current.colW } : null;
    if (zoomProp === undefined) setInnerZoom(z);
    onZoomChange?.(z);
  };
  const setZoomRef = useRef(setZoom);
  setZoomRef.current = setZoom;
  const zoomBy = (direction: 1 | -1 | 0, pointer?: number) => {
    setFitting(false);
    setZoomRef.current(direction === 0 ? clampZoom(1, levels) : stepZoom(zoomNow.current.zoom, direction, levels), pointer);
  };
  const zoomByRef = useRef(zoomBy);
  zoomByRef.current = zoomBy;
  useLayoutEffect(() => {
    const a = anchor.current;
    const box = scrollRef.current;
    anchor.current = null;
    if (!a || !box) return;
    box.scrollLeft = zoomScrollLeft({ ...a, lead: leadWidth, after: colW });
    clipCurve();
  }, [colW]); // eslint-disable-line react-hooks/exhaustive-deps
  // fit to width: the zoom that fills the box with the periods, kept while the box changes size
  useLayoutEffect(() => {
    const box = scrollRef.current;
    if (!fitting || !zoomOn || !box) return;
    const update = () => setZoomRef.current(fitZoom(box.clientWidth - leadWidth - AXIS - 2, periods.length, columnWidth, levels));
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(box);
    return () => ro.disconnect();
  }, [fitting, zoomOn, leadWidth, periods.length, columnWidth, levels, AXIS]);
  // Ctrl/⌘ + + / - / 0 with the focus inside the schedule, Ctrl/⌘ + wheel over the table (around the pointer);
  // printing uses the plain column width
  useEffect(() => {
    const box = scrollRef.current;
    const root = box?.closest<HTMLElement>('[data-slot="s-curve-schedule"]') ?? box?.parentElement;
    if (!zoomOn || !box || !root) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const direction = e.key === '+' || e.key === '=' ? 1 : e.key === '-' || e.key === '_' ? -1 : e.key === '0' ? 0 : null;
      if (direction === null) return;
      e.preventDefault();
      zoomByRef.current(direction);
    };
    let wheel = 0;
    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault(); // not the browser's page zoom
      wheel += e.deltaY;
      if (Math.abs(wheel) < 40) return; // a pinch on a touchpad comes in small steps
      const direction = wheel < 0 ? 1 : -1;
      wheel = 0;
      zoomByRef.current(direction, e.clientX - box.getBoundingClientRect().left);
    };
    const onBeforePrint = () => flushSync(() => setPrinting(true));
    const onAfterPrint = () => setPrinting(false);
    root.addEventListener('keydown', onKey);
    box.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('beforeprint', onBeforePrint);
    window.addEventListener('afterprint', onAfterPrint);
    return () => {
      root.removeEventListener('keydown', onKey);
      box.removeEventListener('wheel', onWheel);
      window.removeEventListener('beforeprint', onBeforePrint);
      window.removeEventListener('afterprint', onAfterPrint);
    };
  }, [zoomOn]);
  const zoomControls = zoomOn && (
    <ZoomControls zoom={zoom} levels={levels} fitting={fitting} locale={locale} onZoom={(z) => (setFitting(false), setZoom(z))} onFit={() => setFitting((f) => !f)} />
  );

  useLayoutEffect(() => {
    const box = scrollRef.current;
    if (!box || fit) return setLoose(false);
    const update = () => setLoose(box.clientWidth > 0 && box.clientWidth - leadWidth < Math.max(2 * colW, 96));
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(box);
    return () => ro.disconnect();
  }, [fit, leadWidth, colW]);

  const uid = useId();
  const weightWarnId = `${uid}-weight`;
  const tipId = `${uid}-tip`;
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
  // the keyboard way to the tooltip: one tab stop in the period numbers, arrows move between them
  const [focusPeriod, setFocusPeriod] = useState(0);
  const [keyTip, setKeyTip] = useState(false);
  const showTipAt = (index: number) => {
    const box = scrollRef.current;
    setFocusPeriod(index);
    setKeyTip(true);
    setHover({ index, scrollTop: box?.scrollTop ?? 0, viewRight: box ? box.scrollLeft + box.clientWidth : Infinity });
  };
  const periodKeyDown = (e: React.KeyboardEvent<HTMLTableCellElement>, index: number) => {
    const last = periods.length - 1;
    const next =
      e.key === 'ArrowRight' ? Math.min(last, index + 1) : e.key === 'ArrowLeft' ? Math.max(0, index - 1) : e.key === 'Home' ? 0 : e.key === 'End' ? last : e.key === 'Escape' ? -2 : -1;
    if (next === -1) return;
    e.preventDefault();
    if (next === -2) return setHover(null);
    colRefs.current[next]?.focus();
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
  }, [periods, rows, curve, visibleKey, colW]);

  const scaleMax = Math.max(100, layout.totalWeight);
  const weightOff = rows.length > 0 && Math.abs(layout.totalWeight - 100) > 10 ** -precision / 2;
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
  // the legend: where it goes, and the curves its entries have hidden
  const legendOpts: ScheduleLegendOptions | null = legend === false ? null : legend === true ? {} : legend;
  const legendAt = legendOpts?.position ?? 'top-end';
  const legendInteractive = legendOpts?.interactive !== false;
  const [innerHidden, setInnerHidden] = useState<readonly ScheduleCurve[]>(defaultHiddenCurves ?? []);
  // a legend that is not interactive drops the clicks made before, keeping only the given curves hidden
  const hiddenCurves = new Set(hiddenCurvesProp ?? (legendInteractive ? innerHidden : (defaultHiddenCurves ?? [])));
  const showCurve = (c: ScheduleCurve) => !hiddenCurves.has(c);
  const toggleCurve = (c: ScheduleCurve) => {
    const next = hiddenCurves.has(c) ? [...hiddenCurves].filter((k) => k !== c) : [...hiddenCurves, c];
    if (hiddenCurvesProp === undefined) setInnerHidden(next);
    onHiddenCurvesChange?.(next);
  };
  // the overlay legend's offsets from the root's edges: inside the curve area, clear of the sticky header,
  // the fixed columns, the footer rows and the scrollbars; narrow = no room beside the fixed columns
  const [overlayBox, setOverlayBox] = useState<{ top: number; bottom: number; left: number; right: number; barX: number; barY: number; narrow: boolean } | null>(null);
  const overlayOn = !!legendOpts && legendAt === 'overlay' && curve;
  const overlayLead = leftOf[leads.length - 1] + leads[leads.length - 1].width;
  useLayoutEffect(() => {
    const box = scrollRef.current;
    const root = box?.parentElement;
    if (!overlayOn || !box || !root) return;
    const measure = () => {
      const scale = fitBox?.scale ?? 1;
      const GAP = 8;
      const head = geo ? geo.top * scale : 0;
      const foot = geo ? (geo.height - geo.bottom) * scale : 0;
      const barX = box.offsetHeight - box.clientHeight - 2 * box.clientTop; // a horizontal scrollbar
      const barY = box.offsetWidth - box.clientWidth - 2 * box.clientLeft;
      // a table narrower than its box: the curve area ends where the table does (before the % column)
      const spare = geo && geo.width * scale < box.clientWidth ? box.clientWidth - geo.width * scale + AXIS * scale : 0;
      // the scrollbars go in separately (CSS variables): a printout has none
      const next = {
        top: box.offsetTop + box.clientTop + head + GAP,
        bottom: root.clientHeight - (box.offsetTop + box.offsetHeight) + box.clientTop + foot + GAP,
        left: box.offsetLeft + box.clientLeft + overlayLead * scale + GAP,
        right: root.clientWidth - (box.offsetLeft + box.offsetWidth) + box.clientLeft + spare + GAP,
        barX,
        barY,
        narrow: box.clientWidth > 0 && box.clientWidth - overlayLead * scale < 220,
      };
      setOverlayBox((o) => (o && JSON.stringify(o) === JSON.stringify(next) ? o : next));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    ro.observe(root);
    return () => ro.disconnect();
  }, [overlayOn, geo, fitBox, overlayLead, AXIS]);
  const unit = locale.durationUnit[step];
  // an item's progress against its own plan by the last report (blank while it is not due to start)
  const rowTone = (r: ScheduleRow) => {
    if (r.progress === null || r.planProgress === null) return '';
    const l = level(r.progress - r.planProgress, r.planProgress);
    return l === 'critical' || l === 'warning' ? 'text-danger-strong dark:text-danger-light' : r.progress > r.planProgress + 1e-9 ? 'text-success-strong dark:text-success-light' : '';
  };
  // a deviation in words: "3.2% late" / "1.1% early" (on track: the number alone)
  const gapWords = (gap: number) => (gap < -1e-9 ? locale.late(`${fmt(-gap)}%`) : gap > 1e-9 ? locale.early(`${fmt(gap)}%`) : `${fmt(gap)}%`);
  const delayText = (f: ScheduleForecast) => {
    const amount = Math.abs(f.delay);
    if (amount < 0.05) return '';
    const text = `${new Intl.NumberFormat(numberLocale ?? 'en-US', { maximumFractionDigits: 1 }).format(amount)} ${unit}`;
    return f.delay > 0 ? locale.late(text) : locale.early(text);
  };

  const drawing = (() => {
    // the columns are measured after a render: until then (e.g. more periods after an undo) no curve
    if (!curve || !geo || !periods.length || geo.cols.length !== periods.length) return null;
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
      const muted = 'fill-ink/75 text-[0.625rem] font-medium dark:fill-ink-dark/75';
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
    const tickStep = [10, 20, 25, 50].find((t) => ((bottom - top) * t) / scaleMax >= 14 * textScale) ?? 100;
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
              className="fill-ink/70 text-[1.375rem] font-semibold tracking-[0.2em] uppercase dark:fill-ink-dark/70"
            >
              {r.label}
            </text>
          ) : null;
        })}
        {ticks.map((t) => (
          <text key={t} x={axisX} y={y(t)} dominantBaseline="central" className="fill-ink/60 text-[0.625rem] tabular-nums dark:fill-ink-dark/60">
            {t}
          </text>
        ))}
        {todayX !== null && (
          <g>
            <line x1={todayX} x2={todayX} y1={top} y2={bottom} className="stroke-danger" strokeDasharray="4 3" strokeWidth={1.5} />
            <text x={todayX + 4} y={top + 12 * textScale} className="fill-danger text-[0.6875rem] font-medium dark:fill-danger-light">
              {locale.today}
            </text>
          </g>
        )}
        {hover && cols[hover.index] && (
          <rect x={cols[hover.index][0]} y={top} width={cols[hover.index][1] - cols[hover.index][0]} height={bottom - top} className={SCHEDULE_HOVER_BAND} />
        )}
        {marks}
        {before.length > 0 && showCurve('baseline') && <path d={path(before)} fill="none" stroke={BASELINE_COLOR} strokeWidth={1.5} strokeDasharray="2 3" strokeLinejoin="round" />}
        {showCurve('plan') && <path d={path(layout.planCumulative)} fill="none" stroke={PLAN_COLOR} strokeWidth={2} strokeLinejoin="round" />}
        {hasActual && showCurve('actual') && (
          <>
            <path d={path(actualVals)} fill="none" stroke={ACTUAL_COLOR} strokeWidth={2.5} strokeLinejoin="round" />
            {actualVals.map((v, i) => (v === null ? null : <circle key={i} cx={cols[i][1]} cy={y(v)} r={3} fill={ACTUAL_COLOR} />))}
          </>
        )}
        {ahead && showCurve('forecast') && ahead.values.some((v, i) => v !== null && i >= ahead.elapsed) && (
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
      dragRef.current = { key: r.key, mode: edge === 'start' || edge === 'end' ? edge : 'move', x: e.clientX, width: e.currentTarget.getBoundingClientRect().width || colW, delta: 0 };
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
      ...(showCurve('plan') ? [{ name: locale.plan, value: `${fmt(layout.planCumulative[i])}%`, color: PLAN_COLOR }] : []),
      ...(before.length && showCurve('baseline') ? [{ name: locale.baseline, value: `${fmt(before[i])}%`, color: BASELINE_COLOR }] : []),
      ...(layout.actualCumulative[i] !== null && showCurve('actual') ? [{ name: locale.actual, value: `${fmt(layout.actualCumulative[i])}%`, color: ACTUAL_COLOR }] : []),
      ...(gap !== null ? [{ name: lvl && lvl !== 'ok' ? `${locale.deviation} · ${locale.level[lvl]}` : locale.deviation, value: gapWords(gap), tone: scheduleLevelClass(lvl) }] : []),
      ...(ahead && showCurve('forecast') && i >= ahead.elapsed && ahead.values[i] !== null ? [{ name: locale.forecast, value: `${fmt(ahead.values[i])}%`, color: ACTUAL_COLOR }] : []),
    ];
    return (
      <div
        role="presentation"
        id={tipId}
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
        `${locale.actual} ${fmt(status.actual)}% · ${locale.plan} ${fmt(status.plan)}% (${gapWords(status.gap)})${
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

  // loose: still positioned (their layers stay above the curve), but no longer stuck to the left
  const unstuck: CSSProperties | undefined = loose ? { position: 'relative', left: 0 } : undefined;
  const leadStyle = (i: number, extra?: CSSProperties): CSSProperties => ({
    left: leftOf[i],
    ...unstuck,
    width: leads[i].width,
    minWidth: leads[i].width,
    maxWidth: leads[i].width,
    ...extra,
  });
  const periodStyle: CSSProperties = { width: colW, minWidth: colW, maxWidth: colW };
  // a number that does not fit a narrow column stays for screen readers (the tooltip and title show it)
  const narrowCell = detail ? (detail.values ? ' overflow-hidden whitespace-nowrap' : ' min-h-4') : '';
  const cellText = (text: string) => (detail && !detail.values ? <span className="sr-only">{text}</span> : text);
  // a header too long for a narrow column: a shorter form (or none) on screen, the full text in title and for screen readers
  const short = (full: string, opts: Intl.DateTimeFormatOptions | null, format: (o: Intl.DateTimeFormatOptions) => string) => (
    <span title={full}>
      {opts && <span aria-hidden="true">{format(opts)}</span>}
      <span className="sr-only">{full}</span>
    </span>
  );
  const lastLead = leads.length;

  const footRows: { key: string; label: string; values: readonly (number | null)[]; tone?: (v: number, i: number) => string; words?: boolean }[] = [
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
            words: true,
            // the level colors the cell; without one, behind is red and ahead green
            tone: (v: number, i: number) =>
              scheduleLevelClass(level(v, layout.planCumulative[i])) ||
              (v < -1e-9 ? 'text-danger-strong dark:text-danger-light' : v > 1e-9 ? 'text-success-strong dark:text-success-light' : ''),
          },
        ]
      : []),
  ];

  const swatch = (color: string, dashed: boolean | string = false, off = false) => (
    <svg width="18" height="6" aria-hidden="true" className={off ? 'opacity-40' : undefined}>
      <line x1="0" x2="18" y1="3" y2="3" stroke={color} strokeWidth="2.5" strokeDasharray={typeof dashed === 'string' ? dashed : dashed ? '4 3' : undefined} />
    </svg>
  );

  // the summary: the status line (progress, level, expected finish) and the earned value line
  const summaryOpts: ScheduleSummaryOptions | null = summary === false ? null : summary === true ? {} : summary;
  const summaryAt = summaryOpts?.position === 'bottom' ? 'bottom' : 'top';
  const summaryHas = (piece: ScheduleSummaryItem) => !summaryOpts?.items || summaryOpts.items.includes(piece);
  const summaryBlock = (() => {
    if (!summaryOpts) return null;
    const muted = 'text-ink/65 dark:text-ink-dark/65';
    const progressPart = status && summaryHas('progress') && (
      <>
        <span className={muted}>{locale.actual} </span>
        <b>{fmt(status.actual)}%</b>
        <span className={muted}> · {locale.plan} </span>
        <b>{fmt(status.plan)}%</b>
        <span className={status.gap < -1e-9 ? 'text-danger-strong dark:text-danger-light' : status.gap > 1e-9 ? 'text-success-strong dark:text-success-light' : ''}>
          {' '}
          ({gapWords(status.gap)})
        </span>
      </>
    );
    const levelPart = status?.level && summaryHas('level') && (
      <span className={cx(progressPart && 'ms-2', 'rounded px-1.5 py-px text-xs font-semibold', scheduleLevelClass(status.level))}>{locale.level[status.level]}</span>
    );
    const finishPart = status && ahead && summaryHas('finish') && (
      <span className={muted}>
        {progressPart || levelPart ? ' · ' : ''}
        {locale.finish(dateText(ahead.finishDate, { day: 'numeric', month: 'short', year: 'numeric' }))}
        {delayText(ahead) && ` (${delayText(ahead)})`}
      </span>
    );
    const line = (progressPart || levelPart || finishPart) && (
      <span className="tabular-nums">
        {progressPart}
        {levelPart}
        {finishPart}
      </span>
    );
    const evLine = earned && summaryHas('earnedValue') && <EarnedValueLine ev={earned} money={money} ratio={fmtRatio} locale={locale} />;
    const node = line || evLine ? (
      <>
        {line}
        {evLine}
      </>
    ) : null;
    const info: ScheduleSummaryInfo = {
      actual: status?.actual ?? null,
      plan: status?.plan ?? null,
      gap: status?.gap ?? null,
      level: status?.level ?? null,
      reported: layout.reported - 1,
      finishDate: ahead?.finishDate ?? null,
      delay: ahead?.delay ?? null,
      delayText: ahead ? delayText(ahead) : '',
      earnedValue: earned,
    };
    const content = summaryOpts.render ? summaryOpts.render(info, node) : node;
    if (content === null || content === undefined || content === false) return null;
    // a status region: an edit that changes the numbers is read out (politely); hovering never changes it
    return (
      <div role="status" aria-label={locale.summary} data-position={summaryAt} {...slot('summary', cx(SCHEDULE_SUMMARY, SCHEDULE_SUMMARY_PLACE[summaryAt]))}>
        {content}
      </div>
    );
  })();

  // the legend: one entry per curve drawn; with interactive (the default) each entry hides / shows its curve
  const curveEntries: { key: ScheduleCurve; label: string; color: string; dashed?: boolean | string }[] = curve
    ? [
        { key: 'plan', label: locale.plan, color: PLAN_COLOR },
        ...(before.length > 0 ? [{ key: 'baseline' as const, label: locale.baseline, color: BASELINE_COLOR, dashed: '2 3' }] : []),
        ...(hasActual ? [{ key: 'actual' as const, label: locale.actual, color: ACTUAL_COLOR }] : []),
        ...(ahead ? [{ key: 'forecast' as const, label: locale.forecast, color: ACTUAL_COLOR, dashed: true }] : []),
      ]
    : [];
  // an overlay needs room beside the fixed columns; on a narrow screen it becomes a row above the table
  const legendPlace = legendAt === 'overlay' && overlayBox?.narrow ? 'top' : legendAt;
  const legendBlock = (() => {
    if (!legendOpts || !curveEntries.length) return null;
    let place = '';
    let placeStyle: CSSProperties | undefined;
    if (legendPlace === 'top' || legendPlace === 'bottom') place = SCHEDULE_LEGEND_ROW[legendPlace];
    else if (legendPlace === 'overlay') {
      const corner = legendOpts.corner ?? 'top-start';
      const o = overlayBox ?? { top: 0, bottom: 0, left: 0, right: 0 };
      place = SCHEDULE_LEGEND_OVERLAY;
      placeStyle = {
        ...(corner.startsWith('top') ? { top: o.top } : { bottom: `calc(${o.bottom}px + var(--schedule-bar-x, 0px))` }),
        ...(corner.endsWith('start') ? { left: o.left } : { right: `calc(${o.right}px + var(--schedule-bar-y, 0px))` }),
      };
    }
    return (
      <ul aria-label={locale.legend} data-position={legendPlace} {...slot('legend', cx(SCHEDULE_LEGEND, place), placeStyle)}>
        {curveEntries.map((c) => {
          const off = hiddenCurves.has(c.key);
          return (
            <li key={c.key} data-curve={c.key} {...slot('legend-item', off ? SCHEDULE_LEGEND_OFF : '')}>
              {legendInteractive ? (
                <button type="button" aria-pressed={!off} onClick={() => toggleCurve(c.key)} className={scheduleLegendItemClass(true, off)}>
                  {swatch(c.color, c.dashed, off)} {c.label}
                </button>
              ) : (
                <span className={scheduleLegendItemClass(false, off)}>
                  {swatch(c.color, c.dashed, off)} {c.label}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    );
  })();

  // loading, failed or empty: one block in place of the schedule
  const failed = !loading && error !== undefined && error !== null && error !== false;
  const stateBlock = (() => {
    if (failed) {
      return (
        <div {...slot('state', 'flex flex-col items-start gap-3 rounded-lg border border-line px-4 py-6 text-sm dark:border-line-dark')} data-state="error">
          <p className="font-medium text-danger-strong dark:text-danger-light">{error === true ? locale.loadFailed : error}</p>
          {onRetry && (
            <Button size="small" onClick={onRetry}>
              {locale.retry}
            </Button>
          )}
        </div>
      );
    }
    if (loading && !rows.length) {
      // a table-shaped placeholder as tall as the schedule will be (maxHeight, else about eight rows)
      return (
        <div
          aria-hidden="true"
          data-state="loading"
          {...slot('state', 'overflow-hidden rounded-lg border border-line dark:border-line-dark', { height: maxHeight ?? 340 })}
        >
          <div className="h-[76px] border-b border-line bg-neutral-100 dark:border-line-dark dark:bg-neutral-800" />
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="flex h-[33px] items-center gap-3 border-b border-line px-3 dark:border-line-dark">
              <span className="h-3 w-48 animate-pulse rounded bg-black/10 motion-reduce:animate-none dark:bg-white/10" />
              <span className="h-3 animate-pulse rounded bg-primary/15 motion-reduce:animate-none" style={{ marginInlineStart: 40 + ((i * 37) % 160), width: 60 + ((i * 53) % 120) }} />
            </div>
          ))}
        </div>
      );
    }
    if (!loading && !rows.length) {
      return (
        <div {...slot('state', 'rounded-lg border border-dashed border-line px-4 py-8 text-center text-sm dark:border-line-dark')} data-state="empty">
          {empty ?? (
            <>
              <p className="font-medium">{locale.empty}</p>
              <p className="mt-1 text-ink/65 dark:text-ink-dark/65">{locale.emptyHint}</p>
            </>
          )}
        </div>
      );
    }
    return null;
  })();
  // read out politely, the focus stays: loading, a failure, a change and its undo
  const live = loading ? locale.loading : failed ? (typeof error === 'string' ? error : locale.loadFailed) : notice ? locale[notice] : '';

  return (
    <div
      {...rest}
      aria-busy={loading || undefined}
      onKeyDown={(e) => {
        rest.onKeyDown?.(e);
        if (e.defaultPrevented || editing || !undoStack.length) return;
        if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'z') return;
        // a text field keeps its own undo
        const t = e.target as HTMLElement;
        if (t.closest?.('input, textarea, select, [contenteditable="true"]')) return;
        e.preventDefault();
        undo();
      }}
      {...slot(
        'root',
        cx(SCHEDULE_ROOT, legendPlace === 'overlay' && legendBlock && 'relative'),
        legendPlace === 'overlay' && overlayBox ? ({ '--schedule-bar-x': `${overlayBox.barX}px`, '--schedule-bar-y': `${overlayBox.barY}px` } as CSSProperties) : undefined,
      )}
    >
      <span role="status" className="sr-only">
        {live}
      </span>
      {stateBlock ? (
        <>
          {title && (
            <div {...slot('bar', SCHEDULE_BAR)}>
              <div className={SCHEDULE_TITLE}>{title}</div>
            </div>
          )}
          {stateBlock}
        </>
      ) : (
        <>
      <div {...slot('bar', SCHEDULE_BAR)}>
        {title ? <div className={SCHEDULE_TITLE}>{title}</div> : <span className="me-auto" />}
        {summaryAt === 'top' && summaryBlock}
        {notice && (
          <span ref={noticeRef} tabIndex={-1} className="order-last inline-flex basis-full items-center gap-2 text-xs text-ink/75 outline-none print:hidden dark:text-ink-dark/75">
            {locale[notice]}
            {undoStack.length > 0 && (
              <Button size="small" type="link" className="h-auto p-0 text-xs" onClick={() => undo(true)} aria-keyshortcuts="Control+Z">
                {locale.undo}
              </Button>
            )}
          </span>
        )}
        {editable && <span className="order-last basis-full text-xs text-ink/65 print:hidden dark:text-ink-dark/65">{locale.editHint}</span>}
        {weightOff && (
          <span id={weightWarnId} role="status" className="order-last basis-full text-xs font-medium text-danger-strong dark:text-danger-light">
            ⚠ {locale.weightTotal(fmt(layout.totalWeight))}
          </span>
        )}
        {legendPlace === 'top-end' && legendBlock}
        {zoomControls}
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
      {legendPlace === 'top' && legendBlock}
      <div
        ref={scrollRef}
        onScroll={clipCurve}
        {...slot(
          'scroll',
          SCHEDULE_SCROLL,
          // the height limit goes through a variable, so the print rule (print:max-h-none) can lift it
          fitBox
            ? { height: fitBox.height, overflow: 'hidden' }
            : maxHeight !== undefined
              ? ({ '--schedule-max-h': typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight } as CSSProperties)
              : undefined,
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
                  <th
                    key={c.key}
                    scope="col"
                    rowSpan={3}
                    className={cx(scheduleHeadClass(true), c.key === 'weight' && weightOff && 'text-danger-strong dark:text-danger-light')}
                    style={leadStyle(i)}
                    title={c.key === 'weight' && weightOff ? locale.weightTotal(fmt(layout.totalWeight)) : undefined}
                    aria-describedby={c.key === 'weight' && weightOff ? weightWarnId : undefined}
                  >
                    {c.key === 'weight' && weightOff && <span aria-hidden="true">⚠ </span>}
                    {c.label}
                    {c.key === 'duration' && <div className="font-normal opacity-70">({locale.durationUnit[step]})</div>}
                  </th>
                ))}
                {months.map((m) => (
                  <th key={m.month} scope="colgroup" colSpan={m.span} className={scheduleHeadClass(false)}>
                    {detail
                      ? short(dateText(`${m.month}-01`, { month: 'long', year: 'numeric' }), MONTH_FORMS[scheduleMonthLabel((m.span * colW) / textScale)], (o) => dateText(`${m.month}-01`, o))
                      : dateText(`${m.month}-01`, { month: 'long', year: 'numeric' })}
                  </th>
                ))}
                <th rowSpan={3} aria-hidden="true" className={scheduleHeadClass(false)} style={{ width: AXIS, minWidth: AXIS }}>
                  %
                </th>
              </tr>
              <tr>
                {periods.map((p) => (
                  <th key={p.index} data-period={p.index} scope="col" className={`${scheduleHeadClass(false)} font-normal whitespace-nowrap${detail ? ' overflow-hidden' : ''}`} style={periodStyle}>
                    {detail && detail.dates !== 'range' ? (
                      short(
                        `${dateText(p.start, { day: '2-digit', month: 'short' })} – ${dateText(p.end, { day: '2-digit', month: 'short' })}`,
                        detail.dates === 'day' ? { day: '2-digit' } : null,
                        (o) => dateText(p.start, o),
                      )
                    ) : (
                      <>
                        {dateText(p.start, { day: '2-digit', month: 'short' })}
                        <br />
                        {dateText(p.end, { day: '2-digit', month: 'short' })}
                      </>
                    )}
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
                    data-period={p.index}
                    aria-label={locale.period(p.index + 1)}
                    tabIndex={i === Math.min(focusPeriod, periods.length - 1) ? 0 : -1}
                    aria-describedby={keyTip && hover?.index === i ? tipId : undefined}
                    onFocus={() => showTipAt(i)}
                    onBlur={() => {
                      setKeyTip(false);
                      setHover(null);
                    }}
                    onKeyDown={(e) => periodKeyDown(e, i)}
                    className={cx(scheduleHeadClass(false), 'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary')}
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
                // the draggable run of the row, found once (not per cell)
                const rowRun = editable && !r.group ? planRun(r) : null;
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
                      const run = editHere ? rowRun : null;
                      const planned = v !== null && v !== undefined && v !== 0;
                      return (
                        <td
                          key={p.index}
                          data-period={p.index}
                          {...slot('cell', `${schedulePeriodClass({ holiday: p.holiday !== null })}${editHere ? ' cursor-cell' : ''}`)}
                          {...(editHere ? cellEditProps(r, p.index, planned && run !== null) : {})}
                        >
                          {planned && (
                            <div
                              className={`${closed ? SCHEDULE_GROUP_CELL : SCHEDULE_BAR_CELL}${run ? ' relative touch-none select-none cursor-grab' : ''}${narrowCell}`}
                              title={detail && !detail.values ? fmt(v) : undefined}
                            >
                              {cellText(fmt(v))}
                              {run && p.index === run[0] && <span data-edge="start" aria-hidden="true" className={`${SCHEDULE_EDGE} start-0`} />}
                              {run && p.index === run[1] && <span data-edge="end" aria-hidden="true" className={`${SCHEDULE_EDGE} end-0`} />}
                            </div>
                          )}
                          {done !== null && done !== undefined && (
                            <div className={`${SCHEDULE_ACTUAL_CELL}${narrowCell}`} title={detail && !detail.values ? `${locale.actual} ${fmt(done)}` : locale.actual}>
                              {cellText(fmt(done))}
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
                  <th scope="row" colSpan={lastLead} className={scheduleLeadClass({ foot: true })} style={{ left: 0, ...unstuck }}>
                    {f.label}
                  </th>
                  {periods.map((p) => {
                    const v = f.values[p.index];
                    return (
                      <td
                        key={p.index}
                        data-period={p.index}
                        title={f.words && v !== null ? gapWords(v) : undefined}
                        className={`${schedulePeriodClass({ foot: true })} px-0.5 py-1 ${v !== null && f.tone ? f.tone(v, p.index) : ''}${detail ? ' overflow-hidden whitespace-nowrap' : ''}`}
                      >
                        {cellText(fmt(v))}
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
          {loading && <div aria-hidden="true" data-state="loading" className="absolute inset-0 z-[16] cursor-wait bg-surface/60 dark:bg-surface-dark/60" />}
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
              otherWeight={layout.totalWeight - (rows.find((r) => r.key === editing.key)?.weight ?? 0)}
              format={(v) => fmtPct(v)}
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
      {legendPlace === 'overlay' && legendBlock}
      {legendPlace === 'bottom' && legendBlock}
      {summaryAt === 'bottom' && summaryBlock}
        </>
      )}
    </div>
  );
}
