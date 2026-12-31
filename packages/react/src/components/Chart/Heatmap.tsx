import { useEffect, useMemo, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { ChartFrame, ChartPart, ChartTooltip, DataTable, fieldMeta, useTextScale } from './ChartFrame.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { bucketOf, calendarCells, dayDate, dayNumber, formatLocaleNumber, heatGrid } from '@klaveriuzent/essential-ui-core/Chart/chartLayouts.js';
import { EMPTY_BG, EMPTY_FILL, SEQUENTIAL_BG, SEQUENTIAL_FILL } from '@klaveriuzent/essential-ui-core/Chart/chartRamps.js';
import { labelStep, textWidth, truncate, textPx } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import type { ChartCommonProps, ChartField, ChartPartName } from './ChartFrame.tsx';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { KeyboardEvent, ReactNode } from 'react';

/** Parts of a Heatmap (classNames / styles keys; data-slot="chart-<part>"). */
export type HeatmapPart = Extract<ChartPartName, 'root' | 'legend' | 'plot' | 'tooltip'>;

/** A calendar day: a Date or a 'YYYY-MM-DD' string. */
export type HeatmapDay = Date | string;

export interface HeatmapProps<T extends object = Record<string, unknown>> extends Omit<ChartCommonProps<HeatmapPart>, 'color' | 'legend'> {
  /** Data rows. @default [] */
  data?: readonly T[];
  /** Column category; with calendar: the date field ('YYYY-MM-DD' or Date) */
  xField: ChartField<T>;
  /** Row category (grid mode) */
  yField?: ChartField<T>;
  /** Value field; colorField is accepted too */
  valueField?: ChartField<T>;
  /** Same as valueField */
  colorField?: ChartField<T>;
  /** Column order (default: first seen) */
  xCategories?: readonly string[];
  /** Row order (default: first seen) */
  yCategories?: readonly string[];
  /** Value range for the color steps. @default data min..max */
  domain?: readonly [number, number];
  /** Calendar mode: weeks across, weekdays down. @default false */
  calendar?: boolean;
  /** Calendar mode: first and last day. @default the year up to the last date */
  range?: readonly [HeatmapDay | null | undefined, HeatmapDay | null | undefined];
  /** Calendar mode: 1 = Monday first row, 0 = Sunday. @default 1 */
  firstDayOfWeek?: 0 | 1;
  /** Calendar mode: cell size (px). @default 13 */
  cellSize?: number;
  /** The Less → More scale below. @default true */
  legend?: boolean;
  /** Height (grid mode); calendar mode sizes itself. @default 300 */
  height?: number;
  /** Texts: name, roleDescription, less, more, noData */
  locale?: ComponentLocaleProp<'Heatmap'>;
}

type Row = Record<string, unknown> | null | undefined;

const DEFAULT_LOCALE = { name: 'Heatmap', roleDescription: 'chart', less: 'Less', more: 'More', noData: 'No data' };
// a cell with no value gets an outline, so it is not mistaken for the lightest step
const EMPTY_LINE = 'stroke-ink/25 dark:stroke-ink-dark/30';
const STEPS = SEQUENTIAL_FILL.length;
const GAP = 2;

/**
 * Heatmap: a value for every pair of two categories (e.g. weekday × hour of PR submissions), drawn as
 * a grid of cells in one hue from light (low) to dark (high). With `calendar`, a year-style grid of
 * days instead: weeks as columns, weekdays as rows.
 *
 * @param {object[]} data
 * @param {string} xField           column category (grid) — with `calendar`: the date field ('YYYY-MM-DD' or Date)
 * @param {string} yField           row category (grid only)
 * @param {string} valueField       value field (alias: colorField)
 * @param {string[]} xCategories    column order (default: first seen)
 * @param {string[]} yCategories    row order (default: first seen)
 * @param {[number, number]} domain value range for the color steps (default: data min..max)
 * @param {boolean} calendar        calendar mode
 * @param {[date, date]} range      calendar mode: first and last day (default: the year up to the last date)
 * @param {0|1} firstDayOfWeek      calendar mode: 1 = Monday rows first (default), 0 = Sunday
 * @param {number} cellSize         calendar mode: cell size in px (default 13)
 * @param {boolean} legend          the Less → More scale (default true)
 * @param {object} meta             { [field]: { alias, formatter } }
 * @param {number} height           grid mode: default 300
 */
export default function Heatmap<T extends object = Record<string, unknown>>(props: HeatmapProps<T>) {
  const {
  data = [],
  xField,
  yField,
  valueField,
  colorField,
  xCategories,
  yCategories,
  domain,
  calendar = false,
  range,
  firstDayOfWeek = 1,
  cellSize = 13,
  legend = true,
  meta,
  height: heightProp = 300,
  loading = false,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabelProp,
  ...rest // id, data-* reach the root element
  } = useComponentProps('Heatmap', props);
  const locale = useComponentLocale('Heatmap', DEFAULT_LOCALE, localeProp);
  const ariaLabel = ariaLabelProp ?? locale.name;
  const { numberLocale, lang } = useFormatLocale();
  const vField = valueField ?? colorField;
  const v = fieldMeta(meta, vField);
  const xm = fieldMeta(meta, xField);
  const ym = fieldMeta(meta, yField);
  const fmt = (n: number | null | undefined): ReactNode => (n == null ? locale.noData : v.format ? v.format(n) : formatLocaleNumber(n, numberLocale));
  const [active, setActive] = useState<[number, number] | number | null>(null); // grid: [xi, yi]; calendar: day number
  const [pointer, setPointer] = useState<number | null>(null);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [now] = useState(() => dayNumber(new Date())!); // a current Date always has a day number
  const scroller = useRef<HTMLDivElement | null>(null);
  const keyed = useRef(false); // the last move came from the keyboard: scroll the cell into view

  // ---- data for either mode
  const grid = useMemo(
    () => (calendar ? null : heatGrid(data, xField, yField ?? '', vField ?? '', xCategories, yCategories)),
    [calendar, data, xField, yField, vField, xCategories, yCategories]
  );
  const cal = useMemo(() => {
    if (!calendar) return null;
    const values = new Map<number, number>();
    let last: number | null = null;
    for (const row of (Array.isArray(data) ? data : []) as readonly Row[]) {
      const d = dayNumber(row?.[xField]);
      const n = Number(row?.[vField ?? '']);
      if (d == null || !Number.isFinite(n)) continue;
      values.set(d, (values.get(d) ?? 0) + n);
      if (last == null || d > last) last = d;
    }
    const to = dayNumber(range?.[1]) ?? last ?? now;
    const from = dayNumber(range?.[0]) ?? to - 364;
    const layout = calendarCells(values, from, to, firstDayOfWeek);
    let min = Infinity;
    let max = -Infinity;
    for (const c of layout.cells) {
      if (c.value == null) continue;
      min = Math.min(min, c.value);
      max = Math.max(max, c.value);
    }
    if (min === Infinity) [min, max] = [0, 0];
    return { ...layout, from, to, min, max };
  }, [calendar, data, xField, vField, range, firstDayOfWeek, now]);

  const [lo, hi] = domain ?? (calendar ? [Math.min(0, cal!.min), cal!.max] : [Math.min(0, grid!.min), grid!.max]);
  const bucket = (n: number | null | undefined) => bucketOf(n, lo, hi, STEPS);
  const empty = calendar ? !cal!.cells.length : !grid!.xs.length || !grid!.ys.length;

  const dateText = (day: number, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(lang ?? 'en-US', { timeZone: 'UTC', ...opts }).format(dayDate(day));

  // ---- calendar mode
  useTextScale(); // the label margins follow the text size
  const step = cellSize + 3;
  const calTop = textPx(18);
  const calLeft = textPx(30);
  const calHeight = calendar ? calTop + 7 * step : 0;
  const height = calendar ? calHeight : heightProp;

  // calendar: keep the cell picked with the arrows inside the scrolled box (narrow screens, zoom)
  useEffect(() => {
    const el = scroller.current;
    if (!keyed.current || !el || typeof active !== 'number') return;
    keyed.current = false;
    const cell = cal?.cells.find((c) => c.day === active);
    if (!cell) return;
    const view = el.clientWidth || el.getBoundingClientRect().width;
    if (!view) return;
    const x0 = calLeft + cell.col * step;
    const x1 = x0 + cellSize;
    let next = el.scrollLeft;
    if (x0 - calLeft < next) next = Math.max(0, x0 - calLeft);
    else if (x1 + 8 > next + view) next = x1 + 8 - view;
    if (next !== el.scrollLeft) {
      el.scrollLeft = next;
      setScrollLeft(next);
    }
  }, [active, cal, calLeft, step, cellSize]);

  const drawCalendar = (width: number) => {
    if (!cal) return null; // drawn in calendar mode only, where cal is set
    const svgW = Math.max(width, calLeft + cal.weeks * step);
    const byDay = new Map(cal.cells.map((c) => [c.day, c]));
    const act = typeof active === 'number' ? byDay.get(active) : null;
    const tip = act
      ? {
          // kept inside the visible box: the tooltip never points at a cell scrolled out of view
          x: Math.min(width, Math.max(0, calLeft + act.col * step + cellSize / 2 - scrollLeft)),
          y: calTop + act.row * step + cellSize / 2,
          title: dateText(act.day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
          rows: [{ name: v.name, color: 'transparent', value: fmt(act.value) }],
        }
      : null;
    // weekday labels on every other row: Mon / Wed / Fri when the week starts on Monday
    const firstRowDay = cal.cells[0].day - cal.cells[0].row;
    return (
      <>
        <div ref={scroller} className="overflow-x-auto overflow-y-hidden" onScroll={(e) => setScrollLeft(e.currentTarget.scrollLeft)}>
          <svg width={svgW} height={calHeight} className="block" aria-hidden="true">
            {cal.months.map((m) => (
              <text key={`${m.year}-${m.month}`} x={calLeft + m.col * step} y={textPx(11)} className="fill-ink/60 text-[0.6875rem] dark:fill-ink-dark/60">
                {new Intl.DateTimeFormat(lang ?? 'en-US', { month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(m.year, m.month, 1)))}
              </text>
            ))}
            {(firstDayOfWeek === 1 ? [0, 2, 4] : [1, 3, 5]).map((r) => (
              <text key={r} x={calLeft - 6} y={calTop + r * step + cellSize / 2} dy="0.32em" textAnchor="end" className="fill-ink/60 text-[0.6875rem] dark:fill-ink-dark/60">
                {dateText(firstRowDay + r, { weekday: 'short' })}
              </text>
            ))}
            {cal.cells.map((c) => {
              const b = bucket(c.value);
              return (
                <rect
                  key={c.day}
                  x={calLeft + c.col * step}
                  y={calTop + c.row * step}
                  width={cellSize}
                  height={cellSize}
                  rx={2}
                  className={cx(b == null ? EMPTY_FILL : SEQUENTIAL_FILL[b], active === c.day ? 'stroke-ink dark:stroke-ink-dark' : b == null && EMPTY_LINE)}
                  strokeWidth={active === c.day ? 1.5 : b == null ? 1 : 0}
                  onPointerEnter={() => setActive(c.day)}
                />
              );
            })}
          </svg>
        </div>
        {tip && <ChartTooltip {...tip} width={width} height={calHeight} />}
      </>
    );
  };

  // ---- grid mode
  const drawGrid = (width: number) => {
    if (!grid) return null; // drawn in grid mode only, where grid is set
    const { xs, ys, cells } = grid;
    const xLabel = (c: string): string => (xm.format ? String(xm.format(c)) : c);
    const yLabel = (c: string): string => (ym.format ? String(ym.format(c)) : c);
    const left = Math.min(width * 0.3, Math.max(...ys.map((c) => textWidth(yLabel(c))))) + 10;
    const bottom = textPx(24);
    const plotW = Math.max(0, width - left);
    const plotH = Math.max(0, height - bottom);
    const cw = plotW / xs.length;
    const ch = plotH / ys.length;
    const stepX = labelStep(xs.length, plotW, Math.max(...xs.map((c) => textWidth(xLabel(c)))));
    const at = active && Array.isArray(active) ? active : null;
    const tip = at
      ? {
          x: left + cw * (at[0] + 0.5),
          y: pointer ?? ch * (at[1] + 0.5),
          title: `${yLabel(ys[at[1]])} · ${xLabel(xs[at[0]])}`,
          rows: [{ name: v.name, color: 'transparent', value: fmt(cells.get(`${xs[at[0]]}|${ys[at[1]]}`) ?? null) }],
        }
      : null;
    return (
      <>
        <svg width={width} height={height} className="block" aria-hidden="true">
          {ys.map((yc, yi) => (
            <text key={yc} x={left - 8} y={ch * (yi + 0.5)} dy="0.32em" textAnchor="end" className="fill-ink/60 text-[0.75rem] dark:fill-ink-dark/60">
              {truncate(yLabel(yc), left - 10)}
            </text>
          ))}
          {xs.map((xc, xi) =>
            xi % stepX ? null : (
              <text key={xc} x={left + cw * (xi + 0.5)} y={plotH + textPx(17)} textAnchor="middle" className="fill-ink/60 text-[0.75rem] dark:fill-ink-dark/60">
                {xLabel(xc)}
              </text>
            )
          )}
          {ys.map((yc, yi) =>
            xs.map((xc, xi) => {
              const val = cells.get(`${xc}|${yc}`);
              const b = bucket(val);
              const on = at && at[0] === xi && at[1] === yi;
              return (
                <rect
                  key={`${xc}|${yc}`}
                  x={left + cw * xi + GAP / 2}
                  y={ch * yi + GAP / 2}
                  width={Math.max(1, cw - GAP)}
                  height={Math.max(1, ch - GAP)}
                  rx={Math.min(3, cw / 4, ch / 4)}
                  className={cx(b == null ? EMPTY_FILL : SEQUENTIAL_FILL[b], on ? 'stroke-ink dark:stroke-ink-dark' : b == null && EMPTY_LINE)}
                  strokeWidth={on ? 1.5 : b == null ? 1 : 0}
                  onPointerEnter={() => setActive([xi, yi])}
                  onPointerMove={(e) => setPointer(e.clientY - e.currentTarget.ownerSVGElement!.getBoundingClientRect().top)}
                />
              );
            })
          )}
        </svg>
        {tip && <ChartTooltip {...tip} width={width} height={height} />}
      </>
    );
  };

  // ---- keyboard: arrows move over the cells, Esc clears
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (empty) return;
    const keys: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (e.key === 'Escape') setActive(null);
    else if (keys[e.key]) {
      const [dx, dy] = keys[e.key];
      if (calendar) {
        const { from, to } = cal!;
        const cur = typeof active === 'number' ? active : from;
        const next = Math.min(to, Math.max(from, active == null ? from : cur + dx * 7 + dy));
        keyed.current = true;
        setActive(next);
      } else {
        const [xi, yi] = Array.isArray(active) ? active : [-dx, -dy];
        setActive([Math.min(grid!.xs.length - 1, Math.max(0, xi + dx)), Math.min(grid!.ys.length - 1, Math.max(0, yi + dy))]);
      }
      setPointer(null);
    } else return;
    e.preventDefault();
  };

  const legendNode = legend && !empty && (
    <ChartPart part="legend" className="mt-2 flex items-center justify-end gap-1.5 text-xs text-ink/65 dark:text-ink-dark/65">
      <span className="tabular-nums">{fmt(lo)}</span>
      <span>{locale.less}</span>
      {SEQUENTIAL_BG.map((c) => (
        <span key={c} aria-hidden="true" className={cx('size-2.5 rounded-sm', c)} />
      ))}
      <span>{locale.more}</span>
      <span className="tabular-nums">{fmt(hi)}</span>
      <span aria-hidden="true" className={cx('ml-2 size-2.5 rounded-sm border border-ink/25 dark:border-ink-dark/30', EMPTY_BG)} />
      <span>{locale.noData}</span>
    </ChartPart>
  );

  const table = empty ? null : calendar ? (
    <DataTable
      caption={ariaLabel}
      head={[xm.name, v.name]}
      rows={cal!.cells.filter((c) => c.value != null).map((c) => [dateText(c.day, { day: 'numeric', month: 'long', year: 'numeric' }), fmt(c.value)])}
    />
  ) : (
    <DataTable caption={ariaLabel} head={[ym.name, ...grid!.xs]} rows={grid!.ys.map((yc) => [yc, ...grid!.xs.map((xc) => fmt(grid!.cells.get(`${xc}|${yc}`) ?? null))])} />
  );

  return (
    <ChartFrame
      className={className}
      style={style}
      classNames={classNames}
      styles={styles}
      rootProps={rest}
      height={height}
      loading={loading}
      empty={empty}
      legend={legendNode ? { position: 'bottom', node: legendNode } : null}
      frameProps={{
        role: 'group',
        'aria-label': ariaLabel,
        'aria-roledescription': locale.roleDescription,
        tabIndex: 0,
        className: 'relative rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        onKeyDown,
        // reached with the keyboard: the first cell is marked at once (a click or a drag of the scrollbar moves nothing)
        onFocus: (e) => {
          if (e.target !== e.currentTarget || active !== null || empty || !e.currentTarget.matches(':focus-visible')) return;
          keyed.current = true;
          setActive(calendar ? cal!.from : [0, 0]);
        },
        onBlur: () => setActive(null),
        onPointerLeave: () => {
          setActive(null);
          setPointer(null);
        },
      }}
      table={table}
    >
      {calendar ? drawCalendar : drawGrid}
    </ChartFrame>
  );
}
