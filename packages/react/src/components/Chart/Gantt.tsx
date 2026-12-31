import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { ChevronDown, ChevronRight } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import Button from '../Button/Button.tsx';
import { ChartParts, ChartTooltip, DataTable, useChartLocale, useTextScale, useTouchLeave, useWidth } from './ChartFrame.tsx';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { colorAt, truncate, textPx } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import { SCALE_PX, dayDate, dayNumber, dependencyPath, ganttRows, ganttTaskText, headerCells, isLate, normalizeTasks, timeRange, weekNumber } from '@klaveriuzent/essential-ui-core/Chart/ganttUtils.js';
import type { ChartPartName, ChartTooltipRow } from './ChartFrame.tsx';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { GanttHeaderCell, GanttScale, GanttTaskDays } from '@klaveriuzent/essential-ui-core/Chart/ganttUtils.js';
import type { HTMLAttributes, KeyboardEvent, ReactNode } from 'react';

export type { GanttScale };

/** Parts of a Gantt chart (classNames / styles keys; data-slot="chart-<part>"). */
export type GanttPart = 'root' | 'toolbar' | 'list' | 'plot' | 'tooltip';

/** A Gantt task. */
export interface GanttTask {
  /** Unique id (dependencies refer to it); the name when left out */
  id?: string | number;
  /** Task name */
  name: string;
  /** Start day: 'YYYY-MM-DD' or Date */
  start: Date | string;
  /** Last day (inclusive): 'YYYY-MM-DD' or Date; without it the task is a milestone */
  end?: Date | string;
  /** Progress 0..1 or 0..100 */
  progress?: number;
  /** Group name; grouped tasks get a collapsible summary row */
  group?: string;
  /** Ids of earlier tasks (finish → start arrows) */
  dependencies?: (string | number)[];
  /** Draw as a milestone (a diamond at the start). @default false */
  milestone?: boolean;
  /** Bar color; default: a palette color per group */
  color?: string;
}

/** A task as drawn and passed to onTaskClick: the task's own fields plus s / e (day numbers), days, and progress 0..1 or null. */
export type GanttTaskData<T extends GanttTask = GanttTask> = Omit<T, keyof GanttTaskDays> & GanttTaskDays;

export interface GanttProps<T extends GanttTask = GanttTask> extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>, PartProps<GanttPart> {
  /** Tasks. start / end: 'YYYY-MM-DD' or Date, end inclusive; progress 0..1 or 0..100; dependencies: ids of earlier tasks (finish → start); no end or milestone: true = a milestone. @default [] */
  tasks?: readonly T[];
  /** Zoom (controlled) */
  scale?: GanttScale;
  /** Initial zoom (uncontrolled). @default 'week' */
  defaultScale?: GanttScale;
  /** When the zoom changes */
  onScaleChange?: (scale: GanttScale) => void;
  /** Day / Week / Month and Today buttons. @default true */
  zoomControl?: boolean;
  /** Today line; false hides it. @default the current date */
  today?: Date | string | false;
  /** Row height (px). @default 36 */
  rowHeight?: number;
  /** Width of the task list on the left (px). @default 220 */
  listWidth?: number;
  /** When a task bar or name is clicked (or Enter) */
  onTaskClick?: { f(task: GanttTaskData<T>): void }['f'];
  /** Show a loading state: a row-shaped placeholder while there are no tasks yet, else the chart dimmed. @default false */
  loading?: boolean;
  /** Loading failed: shows this message (true: the built-in text) and a reload button (with onRetry) in place of the chart */
  error?: ReactNode;
  /** Called by the reload button of the error state */
  onRetry?: () => void;
  /** Text of the empty state (no tasks). @default locale.empty */
  emptyText?: ReactNode;
  /** Texts: task, day, week, month, today, start, end, duration(n), progress, milestone, after, zoom, expand, collapse, group, durationLabel, taskCount(n), expandedState, collapsedState, late, lateCount(n), hiddenIn(group), todayIs(date), scrollToday, empty, loading, weekNumber(n) */
  locale?: ComponentLocaleProp<'Gantt'>;
  /** Name for screen readers; up / down arrows, Page Up / Page Down, Home and End move between tasks, left / right fold groups */
  'aria-label'?: string;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, ChevronRight };

const DEFAULT_LOCALE = {
  task: 'Task',
  day: 'Day',
  week: 'Week',
  month: 'Month',
  today: 'Today',
  start: 'Start',
  end: 'End',
  duration: (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`,
  progress: 'Progress',
  milestone: 'Milestone',
  after: 'After',
  zoom: 'Zoom',
  expand: 'Expand',
  collapse: 'Collapse',
  group: 'Group',
  durationLabel: 'Duration',
  taskCount: (n: number) => `${n} ${n === 1 ? 'task' : 'tasks'}`,
  expandedState: 'expanded',
  collapsedState: 'collapsed',
  late: 'Late',
  lateCount: (n: number) => `${n} late`,
  hiddenIn: (group: string) => `hidden in group ${group}`,
  todayIs: (date: string) => `Today, ${date}`,
  scrollToday: 'Scroll to today',
  empty: 'No tasks to show yet.',
  loading: 'Loading tasks…',
  weekNumber: (n: number) => `Week ${n}`,
};

const HEADER_H = 44; // two header rows of 22px (they grow with the user's text size)

/**
 * Gantt chart: tasks on a timeline, e.g. a procurement project or a delivery schedule. Tasks can be
 * grouped (collapsible, with a summary bar), show progress, depend on each other (finish-to-start
 * arrows) and be milestones. Zoom by day, week or month; the timeline scrolls sideways.
 *
 * @param {{id, name, start, end?, progress?, group?, dependencies?, milestone?, color?}[]} tasks
 *        start / end: 'YYYY-MM-DD' or Date, end inclusive; progress 0..1 or 0..100
 * @param {'day'|'week'|'month'} scale    controlled zoom; defaultScale for uncontrolled (default 'week')
 * @param {(scale) => void} onScaleChange
 * @param {boolean} zoomControl            Day / Week / Month buttons and a Today button (default true)
 * @param {Date|string|false} today        today line (default: the current date; false hides it)
 * @param {number} rowHeight               default 36
 * @param {number} listWidth               width of the task list on the left (default 220)
 * @param {(task) => void} onTaskClick
 * @param {object} locale
 * @param {object} classNames / styles   class / style per part: root, toolbar, list (task list), plot (the
 *                                        timeline), tooltip (data-slot="chart-<part>")
 * Defaults for every Gantt can come from <ConfigProvider components={{ Gantt: {...} }}>.
 */
export default function Gantt<T extends GanttTask = GanttTask>(props: GanttProps<T>) {
  const {
  tasks = [],
  scale: scaleProp,
  defaultScale = 'week',
  onScaleChange,
  zoomControl = true,
  today: todayProp,
  rowHeight: rowHeightProp = 36,
  listWidth: listWidthProp = 220,
  onTaskClick,
  loading = false,
  error,
  onRetry,
  emptyText,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabelProp,
  ...rest // id, data-* reach the root element
  } = useComponentProps('Gantt', props);
  // the chart parts (tooltip, ...) reach the same helper through ChartParts
  const slot = slots<GanttPart | ChartPartName>('chart', { className, style, classNames, styles });
  const { ChevronDown, ChevronRight } = useIcons(ICONS);
  const locale = useComponentLocale('Gantt', DEFAULT_LOCALE, localeProp);
  const chartLocale = useChartLocale();
  const ariaLabel = ariaLabelProp ?? chartLocale.gantt;
  const uid = useId().replace(/[^\w-]/g, '');
  const { lang } = useFormatLocale();
  const [innerScale, setInnerScale] = useState<GanttScale>(defaultScale);
  const scale = scaleProp ?? innerScale;
  const setScale = (s: GanttScale) => {
    if (scaleProp === undefined) setInnerScale(s);
    onScaleChange?.(s);
  };
  const [now] = useState(() => dayNumber(new Date()));
  const today = todayProp === false ? null : todayProp == null ? now : dayNumber(todayProp);
  const list = useMemo(() => normalizeTasks(tasks), [tasks]);
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set());
  const rows = useMemo(() => ganttRows(list, collapsed), [list, collapsed]);
  const [from, to] = useMemo(() => timeRange(list, scale, today), [list, scale, today]);
  // days, header, rows and list grow with the user's text size
  const px = (SCALE_PX[scale] ?? SCALE_PX.week) * useTextScale();
  const xOf = (day: number) => (day - from) * px;
  const timelineW = (to - from) * px;
  const HEADER = textPx(HEADER_H);
  const rowHeight = textPx(rowHeightProp);
  const bodyH = rows.length * rowHeight;
  const head = useMemo(() => headerCells(from, to, scale), [from, to, scale]);

  const groups = useMemo(() => [...new Set(list.filter((t) => t.group != null).map((t) => String(t.group)))], [list]);
  const colorOf = (t: GanttTaskData<T>) => t.color ?? colorAt(t.group == null ? 0 : groups.indexOf(String(t.group)), undefined);
  const rowOf = useMemo(() => {
    const m = new Map<GanttTaskDays['id'], number>();
    rows.forEach((r, i) => r.type === 'task' && m.set(r.task.id, i));
    return m;
  }, [rows]);
  const byId = useMemo(() => new Map(list.map((t) => [t.id, t])), [list]);
  // the row of a task, or of the collapsed group it hides in
  const shownRowOf = (id: GanttTaskDays['id']) => {
    const r = rowOf.get(id);
    if (r != null) return r;
    const g = byId.get(id)?.group;
    return g == null ? undefined : rows.findIndex((x) => x.type === 'group' && x.name === String(g));
  };

  const [rootRef, rootW] = useWidth();
  // narrow screens: the task list takes at most 40% of the width (never less than 96px)
  const listWidth = rootW > 0 ? Math.min(textPx(listWidthProp), Math.max(96, Math.round(rootW * 0.4))) : textPx(listWidthProp);
  // the timeline fills the pane when the range is shorter than the space
  const svgW = Math.max(timelineW, rootW - listWidth - 1);
  const paneRef = useRef<HTMLDivElement>(null);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [pointed, setPointed] = useState<number | null>(null); // row index under the pointer
  const [picked, setPicked] = useState<number | null>(null); // row index reached by keyboard: hovering another row does not move it
  const hover = pointed ?? picked; // the row the tooltip describes
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null); // { x, y } relative to the root, for the tooltip
  const [message, setMessage] = useState(''); // polite live text: the row reached by keyboard

  const fmtDate = (day: number, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) => new Intl.DateTimeFormat(lang ?? 'en-US', { timeZone: 'UTC', ...opts }).format(dayDate(day));

  const lower = (text: string) => {
    try {
      return text.toLocaleLowerCase(lang || undefined);
    } catch {
      return text.toLowerCase();
    }
  };
  // what a screen reader hears for a row reached by keyboard
  const rowText = (r: (typeof rows)[number], open?: boolean): string => {
    if (r.type === 'task') {
      return ganttTaskText(r.task, {
        locale,
        date: (d) => fmtDate(d),
        today,
        lang,
        dependency: (id) => {
          const p = byId.get(id);
          if (!p) return null;
          return { name: p.name, hiddenIn: !rowOf.has(id) && p.group != null ? String(p.group) : null };
        },
      });
    }
    const parts = [r.name, `${lower(locale.group)}, ${locale.taskCount(r.count)}`, `${lower(locale.start)} ${fmtDate(r.s)}`, `${lower(locale.end)} ${fmtDate(r.e - 1)}`];
    if (r.progress != null) parts.push(`${lower(locale.progress)} ${Math.round(r.progress * 100)}%`);
    parts.push((open ?? r.open) ? locale.expandedState : locale.collapsedState);
    return parts.join(', ');
  };

  // start the view at today (or the first task), a little before it
  const scrollTo = (day: number, smooth = false) => {
    const el = paneRef.current;
    if (!el) return;
    const left = Math.max(0, xOf(day) - Math.min(el.clientWidth / 4, px * (scale === 'day' ? 3 : 7)));
    el.scrollTo({ left, behavior: smooth ? 'smooth' : 'auto' });
  };
  useLayoutEffect(() => {
    const anchor = today != null && today >= from && today < to ? today : list[0]?.s;
    if (anchor != null) scrollTo(anchor);
    // re-anchor when the zoom changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scale]);

  const onLeave = useTouchLeave(rootRef, () => {
    setPointed(null);
    setPointer(null);
  });

  const toggleGroup = (name: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });

  // ---- tooltip for the hovered / focused row
  const row = hover != null ? rows[hover] : null;
  let tip: { x: number; y: number; title: ReactNode; rows: ChartTooltipRow[] } | null = null;
  if (row && hover != null) {
    const s = row.type === 'task' ? row.task.s : row.s;
    const e = row.type === 'task' ? row.task.e : row.e;
    const t = row.type === 'task' ? row.task : null;
    const barEnd = listWidth + xOf(Math.max(e, s + (t?.milestone ? 1 : 0))) - scrollLeft;
    const rowsOut: ChartTooltipRow[] = t?.milestone
      ? [{ name: locale.milestone, color: colorOf(t), value: fmtDate(s) }]
      : [
          { name: locale.start, color: 'transparent', value: fmtDate(s) },
          { name: locale.end, color: 'transparent', value: `${fmtDate(e - 1)} · ${locale.duration(e - s)}` },
        ];
    const progress = row.type === 'task' ? row.task.progress : row.progress;
    if (progress != null) rowsOut.push({ name: locale.progress, color: 'transparent', value: `${Math.round(progress * 100)}%` });
    if (t?.dependencies?.length) {
      rowsOut.push({ name: locale.after, color: 'transparent', value: t.dependencies.map((id) => byId.get(id)?.name ?? id).join(', ') });
    }
    tip = {
      x: pointer?.x ?? Math.min(rootW - 8, Math.max(listWidth, barEnd)),
      y: HEADER + hover * rowHeight + rowHeight / 2,
      title: row.type === 'task' ? row.task.name : row.name,
      rows: rowsOut,
    };
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!rows.length) return;
    // a button inside (zoom, fold) keeps its own Enter / Space
    if ((e.key === 'Enter' || e.key === ' ') && e.target !== e.currentTarget) return;
    const at = picked ?? pointed;
    const row = at != null ? rows[at] : null;
    const moves: Record<string, number> = { ArrowDown: (at ?? -1) + 1, ArrowUp: (at ?? 0) - 1, PageDown: (at ?? 0) + 10, PageUp: (at ?? 0) - 10, Home: 0, End: rows.length - 1 };
    if (e.key in moves) {
      const next = Math.min(rows.length - 1, Math.max(0, moves[e.key]));
      setPicked(next);
      setPointed(null);
      setPointer(null);
      const r = rows[next];
      setMessage(rowText(r));
      scrollTo(r.type === 'task' ? r.task.s : r.s, true);
    } else if ((e.key === 'Enter' || e.key === ' ') && row) {
      if (row.type === 'group') {
        toggleGroup(row.name);
        setMessage(rowText(row, !row.open));
      } else onTaskClick?.(row.task);
    } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && row?.type === 'group') {
      if ((e.key === 'ArrowLeft') === row.open) {
        toggleGroup(row.name);
        setMessage(rowText(row, !row.open));
      }
    } else if (e.key === 'Escape') {
      setPicked(null);
      setPointed(null);
    }
    else return;
    e.preventDefault();
  };

  const zoomButton = (s: GanttScale) => (
    <button
      key={s}
      type="button"
      aria-pressed={scale === s}
      onClick={() => setScale(s)}
      className={cx(
        'cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primary',
        scale === s ? 'bg-surface text-ink shadow-sm dark:bg-white/15 dark:text-ink-dark' : 'text-ink/65 hover:text-ink dark:text-ink-dark/65 dark:hover:text-ink-dark'
      )}
    >
      {locale[s]}
    </button>
  );

  const bottomLabel = (c: GanttHeaderCell) =>
    scale === 'day' ? fmtDate(c.from, { day: 'numeric' }) : scale === 'week' ? fmtDate(c.from, { day: 'numeric', month: 'short' }) : fmtDate(c.from, { month: 'short' });
  const topLabel = (c: GanttHeaderCell) => (scale === 'month' ? fmtDate(c.from, { year: 'numeric' }) : fmtDate(c.from, { month: 'long', year: 'numeric' }));

  const failed = error != null && error !== false;
  const empty = !list.length;
  const lateCount = useMemo(() => list.filter((t) => isLate(t, today)).length, [list, today]);
  const todayText = today != null ? [locale.todayIs(fmtDate(today)), lateCount ? locale.lateCount(lateCount) : ''].filter(Boolean).join(' · ') : '';
  const zoomLabelId = `gantt-zoom${uid}`;
  // the polite live region: the state (error, loading, empty) or the row reached by keyboard
  const live: ReactNode = failed ? (error === true ? chartLocale.error : error) : loading ? locale.loading : empty ? (emptyText ?? locale.empty) : message;
  const stateH = HEADER + Math.max(4, rows.length) * rowHeight;

  let state: ReactNode = null;
  if (failed) {
    state = (
      <div className="flex flex-col items-center justify-center gap-3 p-4 text-center text-sm" style={{ minHeight: stateH }}>
        <p className="text-ink/80 dark:text-ink-dark/80">{error === true ? chartLocale.error : error}</p>
        {onRetry && (
          <Button size="small" onClick={onRetry}>
            {chartLocale.retry}
          </Button>
        )}
      </div>
    );
  } else if (empty && loading) {
    // row-shaped placeholder the size of the chart (decorative; the live region says it loads)
    state = (
      <div aria-hidden="true" data-chart-skeleton="" className="flex flex-col gap-3 px-3" style={{ minHeight: stateH, paddingTop: HEADER }}>
        {[60, 45, 75, 35, 55].map((w, i) => (
          <div key={i} className="flex items-center gap-3" style={{ height: rowHeight - 12 }}>
            <div className="h-3 shrink-0 rounded bg-ink/8 motion-safe:animate-pulse dark:bg-ink-dark/12" style={{ width: listWidth - 40 }} />
            <div className="h-4 rounded bg-ink/8 motion-safe:animate-pulse dark:bg-ink-dark/12" style={{ width: `${w}%`, marginLeft: `${(i * 7) % 30}%` }} />
          </div>
        ))}
      </div>
    );
  } else if (empty) {
    state = (
      <div className="flex items-center justify-center p-4 text-center text-sm text-ink/70 dark:text-ink-dark/70" style={{ minHeight: stateH }}>
        {emptyText ?? locale.empty}
      </div>
    );
  }

  return (
    <ChartParts.Provider value={slot}>
    <div
      {...rest}
      ref={rootRef}
      role="group"
      aria-label={ariaLabel}
      aria-roledescription="chart"
      aria-busy={loading || undefined}
      tabIndex={state ? undefined : 0}
      onKeyDown={state ? undefined : onKeyDown}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setPicked(null)}
      onPointerLeave={onLeave}
      {...slot(
        'root',
        'relative overflow-hidden rounded-lg border border-line bg-surface text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark'
      )}
    >
      {zoomControl && !state && (
        <div {...slot('toolbar', 'flex min-h-10 flex-wrap items-center gap-x-2 gap-y-1 border-b border-line px-3 py-1 dark:border-line-dark')}>
          <span id={zoomLabelId} className="text-xs text-ink/65 dark:text-ink-dark/65">
            {locale.zoom}
          </span>
          <div role="group" aria-labelledby={zoomLabelId} className="inline-flex rounded-md bg-black/[0.05] p-0.5 dark:bg-white/[0.07]">
            {(['day', 'week', 'month'] as const).map(zoomButton)}
          </div>
          {today != null && (
            <span data-gantt-today="" className="ml-auto text-xs text-ink/70 dark:text-ink-dark/70">
              {locale.todayIs(fmtDate(today))}
              {lateCount > 0 && <span className="font-medium text-danger dark:text-danger-light"> · {locale.lateCount(lateCount)}</span>}
            </span>
          )}
          {today != null && (
            <button
              type="button"
              aria-label={locale.scrollToday}
              title={locale.scrollToday}
              onClick={() => scrollTo(today, true)}
              className="cursor-pointer rounded-md border border-line px-2.5 py-1 text-xs font-medium hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-primary dark:border-line-dark dark:hover:text-primary-light"
            >
              {locale.today}
            </button>
          )}
        </div>
      )}
      {!zoomControl && !state && todayText && <p className="sr-only">{todayText}</p>}

      {state ?? (
      <div className={cx('relative flex', loading && 'opacity-60')}>
        {/* task list */}
        <div {...slot('list', 'shrink-0 border-r border-line dark:border-line-dark', { width: listWidth })}>
          <div className="flex items-end border-b border-line bg-page px-3 pb-1.5 text-xs font-medium text-ink/65 dark:border-line-dark dark:bg-page-dark dark:text-ink-dark/65" style={{ height: HEADER }}>
            {locale.task}
          </div>
          {rows.map((r, i) => {
            const isGroup = r.type === 'group';
            const name = isGroup ? r.name : r.task.name;
            const late = !isGroup && isLate(r.task, today);
            const byKey = picked === i;
            const active = byKey || pointed === i;
            return (
              <div
                key={isGroup ? `g:${r.name}` : `t:${r.task.id}`}
                data-gantt-row=""
                data-active={active && byKey ? 'keyboard' : active ? '' : undefined}
                onPointerEnter={() => {
                  setPointed(i);
                  setPointer(null);
                }}
                onClick={() => (isGroup ? toggleGroup(r.name) : onTaskClick?.(r.task))}
                className={cx(
                  'relative flex cursor-pointer items-center gap-1.5 border-b border-line/60 px-3 text-sm dark:border-line-dark/60',
                  active && (byKey ? 'bg-primary/10 dark:bg-primary/20' : 'bg-ink/5 dark:bg-ink-dark/10'),
                  isGroup && 'font-semibold'
                )}
                style={{ height: rowHeight }}
                title={name}
              >
                {/* keyboard focus marker: a solid bar on the left, not only a tint */}
                {active && byKey && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[3px] bg-primary" />}
                {isGroup ? (
                  <button
                    type="button"
                    aria-label={`${r.open ? locale.collapse : locale.expand}: ${r.name}`}
                    aria-expanded={r.open}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleGroup(r.name);
                    }}
                    className="-ml-2 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-ink/65 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none dark:text-ink-dark/65"
                  >
                    {r.open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                  </button>
                ) : (
                  r.task.group != null && <span className="w-4 shrink-0" />
                )}
                {!isGroup && <span aria-hidden="true" className={cx('size-2 shrink-0', r.task.milestone ? 'rotate-45 rounded-[1px]' : 'rounded-full')} style={{ background: colorOf(r.task) }} />}
                <span className="min-w-0 flex-1 truncate">{truncate(name, listWidth - textPx(48))}</span>
                {isGroup && <span className="shrink-0 text-xs font-normal text-ink/65 tabular-nums dark:text-ink-dark/65">{r.count}</span>}
                {!isGroup && r.task.progress != null && (
                  <span className="shrink-0 text-xs text-ink/65 tabular-nums dark:text-ink-dark/65">{Math.round(r.task.progress * 100)}%</span>
                )}
                {late && (
                  <span data-gantt-late="" className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-danger dark:text-danger-light">
                    <span aria-hidden="true">!</span>
                    {locale.late}
                  </span>
                )}
              </div>
            );
          })}
        </div>
        {/* timeline */}
        <div ref={paneRef} {...slot('plot', 'min-w-0 flex-1 overflow-x-auto')} onScroll={(e) => setScrollLeft(e.currentTarget.scrollLeft)}>
          <svg width={svgW} height={HEADER + bodyH} className="block" aria-hidden="true">
            <defs>
              <marker id={`gantt-arrow${uid}`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0 0L8 4L0 8Z" className="fill-ink/45 dark:fill-ink-dark/50" />
              </marker>
            </defs>
            {/* header */}
            <rect x={0} y={0} width={svgW} height={HEADER} className="fill-page dark:fill-page-dark" />
            {head.top.map((c) => (
              <g key={`t${c.from}`}>
                <line x1={xOf(c.from)} x2={xOf(c.from)} y1={0} y2={HEADER / 2} className="stroke-line dark:stroke-line-dark" shapeRendering="crispEdges" />
                <text x={xOf(c.from) + 6} y={textPx(15)} className="fill-ink/70 text-[0.6875rem] font-medium dark:fill-ink-dark/70">
                  {(c.to - c.from) * px > textPx(60) ? topLabel(c) : ''}
                </text>
              </g>
            ))}
            {head.bottom.map((c) => (
              <g key={`b${c.from}`}>
                {/* hover text of a week: its number and dates */}
                {scale === 'week' && (
                  <rect x={xOf(c.from)} y={HEADER / 2} width={(c.to - c.from) * px} height={HEADER / 2} fill="transparent">
                    <title>{`${locale.weekNumber(weekNumber(c.from))}: ${fmtDate(c.from)} – ${fmtDate(c.to - 1)}`}</title>
                  </rect>
                )}
                {c.weekend && <rect x={xOf(c.from)} y={HEADER} width={px} height={bodyH} className="fill-ink/[0.03] dark:fill-ink-dark/[0.04]" />}
                <line x1={xOf(c.from)} x2={xOf(c.from)} y1={HEADER / 2} y2={HEADER + bodyH} className="stroke-line/70 dark:stroke-line-dark/60" shapeRendering="crispEdges" />
                <text
                  x={xOf(c.from) + ((c.to - c.from) * px) / 2}
                  y={HEADER - textPx(7)}
                  textAnchor="middle"
                  className={cx('pointer-events-none text-[0.6875rem] tabular-nums', c.weekend ? 'fill-ink/35 dark:fill-ink-dark/35' : 'fill-ink/55 dark:fill-ink-dark/55')}
                >
                  {(c.to - c.from) * px >= textPx(scale === 'week' ? 44 : scale === 'month' ? 28 : 18) ? bottomLabel(c) : ''}
                </text>
              </g>
            ))}
            <line x1={0} x2={svgW} y1={HEADER - 0.5} y2={HEADER - 0.5} className="stroke-line dark:stroke-line-dark" />
            <line x1={0} x2={svgW} y1={HEADER / 2} y2={HEADER / 2} className="stroke-line/70 dark:stroke-line-dark/60" shapeRendering="crispEdges" />

            {/* rows: hover band + separators, the full width of the timeline */}
            {rows.map((r, i) => (
              <rect
                key={`r${i}`}
                x={0}
                y={HEADER + i * rowHeight}
                width={svgW}
                height={rowHeight}
                className={hover === i || picked === i ? (picked === i ? 'fill-primary/10 dark:fill-primary/20' : 'fill-ink/5 dark:fill-ink-dark/10') : 'fill-transparent'}
                onPointerEnter={() => {
                  setPointed(i);
                }}
              />
            ))}

            {/* today */}
            {today != null && today >= from && today < to && (
              <g>
                <line x1={xOf(today) + px / 2} x2={xOf(today) + px / 2} y1={HEADER} y2={HEADER + bodyH} strokeWidth={1.5} className="stroke-primary" />
                <circle cx={xOf(today) + px / 2} cy={HEADER} r={3.5} className="fill-primary" />
              </g>
            )}

            {/* dependencies */}
            <g fill="none" strokeWidth={1.25} className="stroke-ink/45 dark:stroke-ink-dark/50">
              {list.flatMap((t) =>
                (t.dependencies ?? []).map((dep) => {
                  const p = byId.get(dep);
                  // a task in a collapsed group: the arrow ends at its group's summary row
                  const ri = shownRowOf(t.id);
                  const pi = shownRowOf(dep);
                  if (!p || ri == null || pi == null || ri < 0 || pi < 0 || ri === pi) return null;
                  const x1 = xOf(p.milestone ? p.s : p.e) + (p.milestone ? px / 2 + 6 : 0);
                  const x2 = xOf(t.s) + (t.milestone ? px / 2 - 6 : 0);
                  const y1 = HEADER + pi * rowHeight + rowHeight / 2;
                  const y2 = HEADER + ri * rowHeight + rowHeight / 2;
                  return <path key={`${dep}>${t.id}`} d={dependencyPath(x1, y1, x2, y2, rowHeight)} markerEnd={`url(#gantt-arrow${uid})`} />;
                })
              )}
            </g>

            {/* bars */}
            {rows.map((r, i) => {
              const yMid = HEADER + i * rowHeight + rowHeight / 2;
              if (r.type === 'group') {
                const x = xOf(r.s);
                const w = Math.max(2, (r.e - r.s) * px);
                return (
                  <g key={`gb${r.name}`} className="fill-ink/70 dark:fill-ink-dark/70" onPointerEnter={() => setPointed(i)}>
                    <rect x={x} y={yMid - 3} width={w} height={6} rx={1} />
                    <path d={`M${x} ${yMid + 3}v5l5 -5Z`} />
                    <path d={`M${x + w} ${yMid + 3}v5l-5 -5Z`} />
                  </g>
                );
              }
              const t = r.task;
              const c = colorOf(t);
              const late = isLate(t, today);
              if (t.milestone) {
                const mx = xOf(t.s) + px / 2;
                return (
                  <g key={`tb${t.id}`} onClick={() => onTaskClick?.(t)} className="cursor-pointer" onPointerEnter={() => setPointed(i)}>
                    <rect x={mx - 6} y={yMid - 6} width={12} height={12} rx={2} transform={`rotate(45 ${mx} ${yMid})`} style={{ fill: c }} className={late ? 'stroke-danger' : 'stroke-surface dark:stroke-surface-dark'} strokeWidth={2} />
                  </g>
                );
              }
              const x = xOf(t.s);
              const w = Math.max(3, t.days * px - 2);
              const barH = Math.min(20, rowHeight - 14);
              const done = t.progress != null ? w * t.progress : w;
              return (
                <g key={`tb${t.id}`} onClick={() => onTaskClick?.(t)} className="cursor-pointer" onPointerEnter={() => setPointed(i)}>
                  {/* the unfinished part keeps a solid outline, so the bar's length shows without relying on the faint fill */}
                  <rect
                    x={x + 1.5}
                    y={yMid - barH / 2 + 0.5}
                    width={Math.max(2, w - 1)}
                    height={barH - 1}
                    rx={4}
                    style={{ fill: c, stroke: c }}
                    fillOpacity={t.progress != null ? 0.3 : 1}
                    strokeWidth={t.progress != null ? 1 : 0}
                  />
                  {t.progress != null && done > 0 && <rect x={x + 1} y={yMid - barH / 2} width={done} height={barH} rx={4} style={{ fill: c }} />}
                  {/* late: a dashed red frame, besides the "Late" text in the list and the table */}
                  {late && <rect x={x - 1} y={yMid - barH / 2 - 2} width={w + 4} height={barH + 4} rx={5} fill="none" strokeWidth={1.5} strokeDasharray="4 2" className="stroke-danger" />}
                </g>
              );
            })}
          </svg>
        </div>

        {tip && <ChartTooltip {...tip} width={rootW} height={HEADER + bodyH} />}
      </div>
      )}

      {!state && (
        <DataTable
          caption={ariaLabel}
          head={[locale.task, locale.group, locale.start, locale.end, locale.durationLabel, locale.progress, locale.after]}
          rows={list.map((t) => [
            t.name,
            t.group != null ? String(t.group) : '',
            fmtDate(t.s),
            t.milestone ? locale.milestone : fmtDate(t.e - 1),
            t.milestone ? locale.milestone : locale.duration(t.days),
            [t.progress != null ? `${Math.round(t.progress * 100)}%` : '', isLate(t, today) ? locale.late : ''].filter(Boolean).join(', '),
            (t.dependencies ?? []).map((id) => byId.get(id)?.name ?? String(id)).join(', '),
          ])}
        />
      )}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {live}
      </div>
    </div>
    </ChartParts.Provider>
  );
}
