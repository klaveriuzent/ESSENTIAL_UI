import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import Button from '../Button/Button.tsx';
import Empty from '../Empty/Empty.tsx';
import Spin from '../Spin/Spin.tsx';
import { scaleOf, valueAxis } from '@klaveriuzent/essential-ui-core/Chart/chartAxis.js';
import { CHART_COLORS, formatNumber, getTextScale, labelStep, textPx, textWidth, watchTextScale } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import { textOn } from '@klaveriuzent/essential-ui-core/colors.js';
import type { PartProps, Slot } from '../ConfigProvider/componentProps.ts';
import type { ValueAxis } from '@klaveriuzent/essential-ui-core/Chart/chartAxis.js';
import type { CSSProperties, ElementType, FocusEvent, HTMLAttributes, KeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode, RefObject } from 'react';

/** Parts shared by every chart (classNames / styles keys; data-slot="chart-<part>"). */
export type ChartPartName = 'root' | 'legend' | 'legend-item' | 'plot' | 'axis' | 'tooltip';

/** Display name and value format of one data field. */
export interface ChartFieldMeta {
  /** Name shown in the legend, tooltip and table instead of the field name */
  alias?: string;
  /** Formats the field's values (axis ticks, tooltip, labels, table) */
  formatter?(value: number | string): ReactNode;
}

/** Display name and number format per field, e.g. { total: { alias: 'Total', formatter } }. */
export type ChartMeta = { [field: string]: ChartFieldMeta | undefined };

/** Legend position, or false to hide it. */
export type ChartLegend = false | { position?: 'top' | 'bottom' };

/** A value axis range: min / max fix the ends, zero keeps 0 in range, nice rounds the ends to a tick. */
export interface ChartAxisRange {
  /** Fixed lower end */
  min?: number;
  /** Fixed upper end */
  max?: number;
  /** Keep 0 inside the range. @default true */
  zero?: boolean;
  /** Round the ends taken from the data to a tick. @default true */
  nice?: boolean;
}

/** A value axis range of a bar / column chart: the axis always keeps 0, so zero is not offered. */
export type ChartBarAxisRange = Omit<ChartAxisRange, 'zero'>;

/** A line at a fixed value of a bar / column chart, e.g. a target or a budget. */
export interface ChartReferenceLine {
  /** Where the line sits on the value axis; the axis grows to keep it in view */
  value: number;
  /** Name in front of the value. @default 'Target' (locale Chart.target) */
  label?: string;
  /** Line color. @default the text color */
  color?: string;
}

/** Field names of a data row. */
export type ChartField<T> = Extract<keyof T, string>;

/** Props every chart shares: parts, size, colors, legend, meta, loading, name; id / data-* reach the root. */
export interface ChartCommonProps<P extends string = ChartPartName> extends Omit<HTMLAttributes<HTMLDivElement>, 'color' | 'className' | 'style' | 'children'>, PartProps<P> {
  /** Chart height (px); the width follows the container */
  height?: number;
  /** Series colors; default: the theme palette (--color-chart-1..8) */
  color?: string | string[];
  /** Legend position, or false. Click a legend item to hide that series. @default { position: 'top' } */
  legend?: ChartLegend;
  /** Display name and number format per field, e.g. { total: { alias: "Total", formatter } } */
  meta?: ChartMeta;
  /** Show a loading indicator over the last drawing; with no data yet a chart-shaped placeholder shows instead of the empty state. @default false */
  loading?: boolean;
  /** Chart name for screen readers; best phrased as the question the chart answers, e.g. "Which month sold most?" */
  'aria-label'?: string;
  /** Loading failed: shows this message (true: the built-in text) and a reload button (with onRetry) in place of the chart */
  error?: ReactNode;
  /** Called by the reload button of the error state */
  onRetry?: () => void;
  /** Text of the empty state (no data). @default the Empty text, "No data" */
  emptyText?: ReactNode;
  /** One sentence that sums the chart up, shown above it and read with it */
  summary?: ReactNode;
  /** Show a "Show table" button under the chart that reveals the data as a visible table. @default false */
  tableToggle?: boolean;
}

/** Built-in texts shared by every chart (locale key Chart). */
const DEFAULT_LOCALE = {
  column: 'Column chart',
  bar: 'Bar chart',
  line: 'Line chart',
  area: 'Area chart',
  scatter: 'Scatter chart',
  dualAxes: 'Dual axes chart',
  sCurve: 'S-curve',
  waterfall: 'Waterfall chart',
  gantt: 'Gantt chart',
  total: 'Total',
  target: 'Target',
  error: 'The chart could not be loaded.',
  retry: 'Reload',
  allHidden: 'All series are hidden.',
  showAll: 'Show all series',
  showTable: 'Show table',
  hideTable: 'Hide table',
  summary: (high: string, low: string) => `Highest: ${high}. Lowest: ${low}.`,
};

/** The shared chart texts (ConfigProvider locale.Chart overrides them). */
export function useChartLocale(): typeof DEFAULT_LOCALE {
  return useComponentLocale('Chart', DEFAULT_LOCALE);
}

/**
 * Number format of the ConfigProvider locale (locale.global.numberLocale, en-US without one):
 * format(12500) -> "12.500" and format(12500, true) -> "12,5 rb" under id-ID.
 */
export function useChartNumber(): { numberLocale: string; format: (value: number | null | undefined, compact?: boolean) => string } {
  const numberLocale = useFormatLocale().numberLocale || 'en-US';
  return useMemo(() => ({ numberLocale, format: (value, compact = false) => formatNumber(value, compact, numberLocale) }), [numberLocale]);
}

/** The `referenceLine` prop as a list ready to draw: named, colored, without entries that have no value. */
export function referenceLines(prop: ChartReferenceLine | readonly ChartReferenceLine[] | null | undefined, name: string, format: (v: number) => string) {
  const list = (Array.isArray(prop) ? prop : prop ? [prop] : []) as readonly ChartReferenceLine[];
  return list
    .filter((r) => Number.isFinite(r?.value))
    .map((r) => {
      const label = r.label ?? name;
      return { value: r.value, name: label, color: r.color ?? 'currentColor', text: format(r.value), full: `${label} ${format(r.value)}` };
    });
}

/** Look of a reference line and of its label (outlined in the surface color, so it reads over the bars). */
export const REFERENCE_LINE = { strokeWidth: 1.5, strokeDasharray: '6 4' };
export const REFERENCE_LABEL = 'fill-ink stroke-surface text-[0.75rem] font-medium tabular-nums [paint-order:stroke] dark:fill-ink-dark dark:stroke-surface-dark';

/*
 * Parts shared by every chart: root, legend, legend-item, plot (the measured drawing box), axis, tooltip.
 * They carry data-slot="chart" / "chart-<part>", and take classNames / styles from the chart's props.
 * ChartFrame puts the part helper in context so Legend, ChartTooltip, Axes and ChartPart reach it.
 */
const NO_PARTS = slots<ChartPartName>('chart');
/** Context holding the part helper; ChartFrame fills it (Gantt fills it itself). */
export const ChartParts = createContext<Slot<ChartPartName>>(NO_PARTS);

/** What ChartFrame shares with its tooltip and data table: the live-region announcer and whether the table shows. */
interface ChartFrameState {
  /** Reads `text` out through the frame's polite live region, only while focus is inside the chart */
  announce: (text: string) => void;
  /** The data table is shown on screen (tableToggle), not only to screen readers */
  tableShown: boolean;
}
const ChartFrameContext = createContext<ChartFrameState>({ announce: () => {}, tableShown: false });

/*
 * Fill patterns that tell series apart without color (Column / Bar `pattern`): series i gets kind
 * i % 8 drawn in white over its color. Kind 0 stays solid.
 */
const PATTERN_KINDS = 8;
function PatternShape({ kind }: { kind: number }) {
  const line = { stroke: '#fff', strokeOpacity: 0.75, strokeWidth: 1.5 };
  switch (kind % PATTERN_KINDS) {
    case 1:
      return <path d="M0 6L6 0M-1 1L1 -1M5 7L7 5" {...line} />;
    case 2:
      return <circle cx={3} cy={3} r={1.2} fill="#fff" fillOpacity={0.8} />;
    case 3:
      return <path d="M0 3H6" {...line} />;
    case 4:
      return <path d="M0 0L6 6M-1 5L1 7M5 -1L7 1" {...line} />;
    case 5:
      return <path d="M0 6L6 0M0 0L6 6" {...line} strokeWidth={1} />;
    case 6:
      return <path d="M3 0V6" {...line} />;
    case 7:
      return <path d="M0 3H6M3 0V6" {...line} strokeWidth={1} />;
    default:
      return null;
  }
}

/** A <pattern> filling with `color` plus the marks of `kind`; use fill={`url(#${id})`}. */
export function ChartPattern({ id, kind, color }: { id: string; kind: number; color: string }) {
  return (
    <pattern id={id} patternUnits="userSpaceOnUse" width={6} height={6}>
      <rect width={6} height={6} style={{ fill: color }} />
      <PatternShape kind={kind} />
    </pattern>
  );
}

/** An element that is one of the chart parts: <ChartPart part="legend" as="ul" className="...">. */
export function ChartPart({
  part,
  as: Tag = 'div',
  className,
  style,
  children,
  ...rest
}: Omit<HTMLAttributes<HTMLElement>, 'className' | 'style'> & { part: ChartPartName; as?: ElementType; className?: string; style?: CSSProperties }) {
  const slot = useContext(ChartParts);
  return (
    <Tag {...rest} {...slot(part, className, style)}>
      {children}
    </Tag>
  );
}

const usualTextScale = () => 1;

/** The user's text size (1 = usual). The component renders again when it changes, with room for its texts (textPx). */
export const useTextScale = (): number => useSyncExternalStore(watchTextScale, getTextScale, usualTextScale);

/** Width of an element, kept up to date with ResizeObserver: charts redraw to fit their container. */
export function useWidth(): [RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useTextScale();
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(Math.floor(el.getBoundingClientRect().width));
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

/**
 * onPointerLeave for a chart with a tooltip. On touch, lifting the finger fires pointerleave: the tooltip
 * then stays until a tap lands outside the chart (`ref`).
 */
export function useTouchLeave(ref: RefObject<HTMLElement | null>, onLeave: ((e: ReactPointerEvent<HTMLDivElement>) => void) | undefined) {
  const held = useRef<((e: ReactPointerEvent<HTMLDivElement>) => void) | null>(null);
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const leave = held.current;
      if (!leave || ref.current?.contains(e.target as Node)) return;
      held.current = null;
      leave(e as unknown as ReactPointerEvent<HTMLDivElement>);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [ref]);
  return (
    onLeave &&
    ((e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'touch') {
        held.current = onLeave;
        return;
      }
      held.current = null;
      onLeave(e);
    })
  );
}

/** `meta`: { [field]: { alias, formatter } } -> display name and value formatter. */
export function fieldMeta(
  meta: ChartMeta | null | undefined,
  field: string | undefined,
  fallbackName: string = field ?? '',
): { name: string; format: ((value: number | string) => ReactNode) | null } {
  const m: ChartFieldMeta = (field === undefined ? undefined : meta?.[field]) ?? {};
  return { name: m.alias ?? fallbackName, format: typeof m.formatter === 'function' ? m.formatter : null };
}

/** Legend position from the `legend` prop: false hides it, { position: 'bottom' } moves it. */
export const legendPosition = (legend: ChartLegend | null | undefined): 'top' | 'bottom' | null => (legend === false ? null : legend?.position === 'bottom' ? 'bottom' : 'top');

function PatternSwatch({ kind, color }: { kind: number; color: string }) {
  const id = `chart-swatch${useId().replace(/[^\w-]/g, '')}`;
  return (
    <svg aria-hidden="true" width={10} height={10} className="shrink-0 rounded-sm">
      <defs>
        <ChartPattern id={id} kind={kind} color={color} />
      </defs>
      <rect width={10} height={10} fill={`url(#${id})`} />
    </svg>
  );
}

function Swatch({ shape, color, pattern }: { shape: 'rect' | 'line' | 'dash'; color: string; pattern?: number }) {
  if (pattern != null && shape === 'rect') return <PatternSwatch kind={pattern} color={color} />;
  if (shape === 'dash') {
    return (
      <svg aria-hidden="true" width={14} height={4} className="shrink-0">
        <line x1={0} x2={14} y1={2} y2={2} strokeWidth={2} strokeDasharray="4 2" style={{ stroke: color }} />
      </svg>
    );
  }
  return shape === 'line' ? (
    <span aria-hidden="true" className="h-0.5 w-3 shrink-0 rounded-full" style={{ background: color }} />
  ) : (
    <span aria-hidden="true" className="size-2.5 shrink-0 rounded-sm" style={{ background: color }} />
  );
}

/** Legend items are buttons: clicking one hides or shows that series (colors never shift). */
/** One entry of a chart legend. */
export interface LegendEntry {
  /** Series name (also the key and what onToggle gets) */
  name: string;
  color: string;
  /** Shown instead of the name */
  label?: ReactNode;
  /** Small text after the label, e.g. a share */
  extra?: ReactNode;
  /** Fill pattern kind of the series (see ChartPattern), drawn in the swatch too */
  pattern?: number;
  /** Swatch look of this item; overrides the legend's shape (e.g. 'dash' for a dashed series) */
  shape?: 'rect' | 'line' | 'dash';
}

export function Legend({
  items,
  shape = 'rect',
  hidden,
  onToggle,
  className,
}: {
  items: LegendEntry[];
  /** Swatch look: a square, a line, or a dashed line. @default 'rect' */
  shape?: 'rect' | 'line' | 'dash';
  hidden: ReadonlySet<string>;
  onToggle: (name: string) => void;
  className?: string;
}) {
  const slot = useContext(ChartParts);
  const itemPart = slot('legend-item');
  return (
    <ul {...slot('legend', cx('flex flex-wrap gap-x-4 gap-y-1 text-xs', className))}>
      {items.map((item) => {
        const off = hidden.has(item.name);
        return (
          <li key={item.name} {...itemPart}>
            <button
              type="button"
              aria-pressed={!off}
              onClick={() => onToggle(item.name)}
              className={cx(
                'inline-flex min-h-6 items-center gap-1.5 rounded px-0.5 pointer-coarse:min-h-11 text-ink/70 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary dark:text-ink-dark/70 dark:hover:text-ink-dark',
                off && 'opacity-40'
              )}
            >
              <Swatch shape={item.shape ?? shape} color={item.color} pattern={item.pattern} />
              <span className={cx(off && 'line-through')}>{item.label ?? item.name}</span>
              {item.extra != null && <span className="text-ink/65 tabular-nums dark:text-ink-dark/65">{item.extra}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Hover / focus readout. Sits right of the point, or left of it on the right half of the chart, so
 * it never needs measuring. Values lead (strong), series names follow.
 */
/** One row of a chart tooltip. */
export interface ChartTooltipRow {
  name: string;
  color: string;
  value: ReactNode;
}

export function ChartTooltip({
  x,
  y,
  width,
  height,
  title,
  rows,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  title?: ReactNode;
  rows: ChartTooltipRow[];
}) {
  const slot = useContext(ChartParts);
  const { announce } = useContext(ChartFrameContext);
  const ref = useRef<HTMLDivElement>(null);
  const flip = x > width / 2;
  const top = Math.min(Math.max(y, 24), Math.max(24, height - 24));
  // the text a screen reader hears for the active point: "Mar: 55 Orders, 40 Returns"
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const head = el.querySelector('[data-tip-title]')?.textContent?.trim();
    const parts = Array.from(el.querySelectorAll('li'), (li) =>
      Array.from(li.querySelectorAll('[data-tip-text]'), (t) => t.textContent?.trim())
        .filter(Boolean)
        .join(' ')
    ).filter(Boolean);
    const text = [head, parts.join(', ')].filter(Boolean).join(': ');
    if (text) announce(text);
  });
  return (
    <div
      ref={ref}
      role="presentation"
      {...slot(
        'tooltip',
        'pointer-events-none absolute z-10 min-w-32 rounded-md border border-line bg-surface px-3 py-2 text-xs whitespace-nowrap shadow-lg dark:border-line-dark dark:bg-surface-dark',
        { left: x, top, transform: `translate(${flip ? 'calc(-100% - 12px)' : '12px'}, -50%)` }
      )}
    >
      {title != null && (
        <div data-tip-title="" className="mb-1 text-ink/65 dark:text-ink-dark/65">
          {title}
        </div>
      )}
      <ul className="space-y-0.5">
        {rows.map((row, i) => (
          <li key={i} className="flex items-center gap-2">
            <span aria-hidden="true" className="h-0.5 w-3 shrink-0 rounded-full" style={{ background: row.color }} />
            <span data-tip-text="" className="font-semibold text-ink tabular-nums dark:text-ink-dark">
              {row.value}
            </span>
            <span data-tip-text="" className="text-ink/65 dark:text-ink-dark/65">
              {row.name}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The same data as a table for screen readers: every value is reachable without hovering. */
export function DataTable({ caption, head, rows }: { caption: ReactNode; head: ReactNode[]; rows: ReactNode[][] }) {
  const { tableShown } = useContext(ChartFrameContext);
  const cell = tableShown ? 'border-b border-line px-2 py-1 dark:border-line-dark' : undefined;
  return (
    // the wrapper is what hides it: a <table> ignores the 1px box of sr-only and keeps its full width
    <div className={tableShown ? 'mt-2 max-w-full overflow-x-auto' : 'sr-only'}>
      <table className={tableShown ? 'w-full border-collapse text-sm' : undefined}>
        <caption className={tableShown ? 'mb-1 text-left text-xs text-ink/65 dark:text-ink-dark/65' : undefined}>{caption}</caption>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col" className={cx(cell, tableShown && 'text-left font-semibold', tableShown && i > 0 && 'text-right')}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((value, j) =>
                j === 0 ? (
                  <th key={j} scope="row" className={cx(cell, tableShown && 'text-left font-normal')}>
                    {value}
                  </th>
                ) : (
                  <td key={j} className={cx(cell, tableShown && 'text-right tabular-nums')}>
                    {value}
                  </td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Layout of a chart with axes: margins sized from the tick labels, a y scale, and how many x labels
 * fit. `axis` is a value axis from valueAxis() (chartAxis.js); without it the axis covers
 * `domain` ([min, max] of the plotted values, including 0) with nice ticks.
 */
export function cartesianLayout({
  width,
  height,
  axis,
  domain,
  categories,
  format,
  xLabel = (c) => c,
  locale,
}: {
  width: number;
  height: number;
  axis?: ValueAxis;
  domain?: Iterable<unknown>;
  categories: string[];
  format?: ((value: number) => ReactNode) | null;
  xLabel?: (category: string) => string;
  /** Number locale of the tick labels when there is no format (useChartNumber().numberLocale). @default 'en-US' */
  locale?: string;
}) {
  const ax = axis ?? valueAxis(domain);
  const { ticks } = ax;
  const compact = Math.max(...ticks.map(Math.abs)) >= 10000;
  const tickText = (v: number): string => (format ? String(format(v)) : formatNumber(v, compact, locale));
  const left = Math.ceil(Math.max(...ticks.map((t) => textWidth(tickText(t))))) + 12;
  const right = 12;
  const top = textPx(12);
  const bottom = textPx(28);
  const plotW = Math.max(0, width - left - right);
  const plotH = Math.max(0, height - top - bottom);
  const y = scaleOf(ax, top + plotH, top);
  const step = labelStep(categories.length, plotW, Math.max(0, ...categories.map((c) => textWidth(xLabel(c)))));
  return { axis: ax, ticks, tickText, left, right, top, bottom, plotW, plotH, y, step };
}

/**
 * Clip region of the plot area: values outside a set axis range are cut off at its edge. It reaches
 * `pad` px past the top and bottom so a line, dot or column end that sits exactly on the edge stays whole.
 */
/** What cartesianLayout() returns. */
export type CartesianLayout = ReturnType<typeof cartesianLayout>;

export function PlotClip({ id, width, top, plotH, pad = 6 }: { id: string; width: number; top: number; plotH: number; pad?: number }) {
  return (
    <defs>
      <clipPath id={id}>
        <rect x={0} y={top - pad} width={width} height={plotH + pad * 2} />
      </clipPath>
    </defs>
  );
}

/** Recessive hairline grid, the 0 baseline, y tick labels and (every `step`-th) x labels. */
export function Axes({
  layout,
  categories,
  xAt,
  xLabel = (c) => c,
}: {
  layout: CartesianLayout;
  categories: string[];
  xAt: (index: number) => number;
  xLabel?: (category: string) => string;
}) {
  const { ticks, tickText, left, top, plotW, plotH, y, step } = layout;
  const slot = useContext(ChartParts);
  return (
    <g aria-hidden="true" {...slot('axis', 'text-[0.75rem]')}>
      {ticks.map((t) => (
        <g key={t}>
          <line
            x1={left}
            x2={left + plotW}
            y1={y(t)}
            y2={y(t)}
            className={t === 0 ? 'stroke-ink/30 dark:stroke-ink-dark/30' : 'stroke-line dark:stroke-line-dark'}
            strokeWidth={1}
            shapeRendering="crispEdges"
          />
          <text x={left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-ink/60 tabular-nums dark:fill-ink-dark/60">
            {tickText(t)}
          </text>
        </g>
      ))}
      {categories.map((c, i) =>
        i % step ? null : (
          <text key={i} x={xAt(i)} y={top + plotH + textPx(18)} textAnchor="middle" className="fill-ink/60 dark:fill-ink-dark/60">
            {xLabel(c)}
          </text>
        )
      )}
    </g>
  );
}

/**
 * Outer frame shared by every chart: legend, loading state (keeps the last drawing, dimmed; a chart-shaped
 * placeholder while there is no data yet), error and empty states, a polite live region that reads the
 * active point out, and a measured box whose width is passed to `children(width)`.
 * className / style / classNames / styles style the chart parts; rootProps (id, data-*) reach the root.
 * The shared props error, onRetry, emptyText, summary and tableToggle are taken from rootProps too, so
 * every chart that hands its other props over as rootProps gets them.
 */
/** Props of ChartFrame. */
export interface ChartFrameProps extends PartProps<ChartPartName> {
  /** Props for the root element (id, data-*, ...) */
  rootProps?: HTMLAttributes<HTMLDivElement> & Pick<ChartCommonProps, 'error' | 'onRetry' | 'emptyText' | 'summary' | 'tableToggle'>;
  /** Height of the plot box */
  height?: number | string;
  loading?: boolean;
  /** Show the empty state instead of the drawing */
  empty?: boolean;
  /** Every series is hidden through the legend: shows a message and a button that calls onShowAll */
  allHidden?: boolean;
  /** Shows every series again (the button of the allHidden state) */
  onShowAll?: () => void;
  /** Summary sentence for screen readers when no `summary` is given (e.g. the highest and lowest value) */
  autoSummary?: string;
  /** Legend element and where it goes */
  legend?: { position: 'top' | 'bottom'; node: ReactNode } | null;
  /** Content above everything else (e.g. a summary line) */
  header?: ReactNode;
  /** Draws the chart for the measured width */
  children: (width: number) => ReactNode;
  /** Hidden data table for screen readers */
  table?: ReactNode;
  /** Props for the measured plot box */
  frameProps?: HTMLAttributes<HTMLDivElement>;
}

/** Grey columns in the plot box while a chart loads its first data (decorative). */
function ChartSkeleton() {
  const bars = [45, 70, 55, 85, 40, 65];
  return (
    <div aria-hidden="true" data-chart-skeleton="" className="flex h-full items-end gap-[6%] border-b border-line px-[6%] pt-6 pb-px dark:border-line-dark">
      {bars.map((h, i) => (
        <div key={i} className="flex-1 rounded-t bg-ink/8 motion-safe:animate-pulse dark:bg-ink-dark/12" style={{ height: `${h}%` }} />
      ))}
    </div>
  );
}

export function ChartFrame({
  className,
  style,
  classNames,
  styles,
  rootProps,
  height,
  loading,
  empty,
  allHidden,
  onShowAll,
  autoSummary,
  legend,
  header,
  children,
  table,
  frameProps,
}: ChartFrameProps) {
  const [ref, width] = useWidth();
  const locale = useChartLocale();
  const slot = slots('chart', { className, style, classNames, styles });
  const { error, onRetry, emptyText, summary, tableToggle, ...root } = rootProps ?? {};
  const { className: plotClass, style: plotStyle, onPointerLeave, 'aria-describedby': describedBy, ...plotProps } = frameProps ?? {};
  const rootRef = useRef<HTMLDivElement>(null);
  const [message, setMessage] = useState('');
  const [tableShown, setTableShown] = useState(false);
  const uid = useId().replace(/[^\w-]/g, '');
  const failed = error != null && error !== false;
  const placeholder = !failed && !!loading && !!empty;
  const drawn = !failed && !empty;

  // a point read out by keyboard: only while focus is inside the chart, so hovering stays quiet
  const announce = useCallback((text: string) => {
    if (typeof document !== 'undefined' && rootRef.current?.contains(document.activeElement)) setMessage(text);
  }, []);

  const leaveHandler = useTouchLeave(ref, onPointerLeave);

  const frame = useMemo(() => ({ announce, tableShown: tableShown && !!tableToggle }), [announce, tableShown, tableToggle]);
  const summaryText = summary ?? autoSummary;
  const summaryId = drawn && summaryText ? `chart-summary${uid}` : undefined;
  const tableId = `chart-table${uid}`;

  let body: ReactNode;
  if (failed) {
    body = (
      <div role="alert" className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center text-sm">
        <p className="text-ink/80 dark:text-ink-dark/80">{error === true ? locale.error : error}</p>
        {onRetry && (
          <Button size="small" onClick={onRetry}>
            {locale.retry}
          </Button>
        )}
      </div>
    );
  } else if (placeholder) body = <ChartSkeleton />;
  else if (empty) {
    body = (
      <div className="flex h-full items-center justify-center">
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyText} />
      </div>
    );
  } else if (allHidden) {
    body = (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center text-sm">
        <p className="text-ink/70 dark:text-ink-dark/70">{locale.allHidden}</p>
        {onShowAll && (
          <Button size="small" onClick={onShowAll}>
            {locale.showAll}
          </Button>
        )}
      </div>
    );
  } else body = width > 0 && children(width);

  return (
    <ChartParts.Provider value={slot}>
      <ChartFrameContext.Provider value={frame}>
        <div ref={rootRef} {...root} {...slot('root', 'isolate text-ink dark:text-ink-dark')}>
          {drawn && header}
          {summaryId && (
            <p id={summaryId} className={summary != null ? 'mb-2 text-sm text-ink/80 dark:text-ink-dark/80' : 'sr-only'}>
              {summaryText}
            </p>
          )}
          {!failed && legend?.position === 'top' && legend.node}
          <Spin spinning={!!loading}>
            <div
              ref={ref}
              {...plotProps}
              {...(drawn && !allHidden ? {} : { tabIndex: undefined })}
              aria-describedby={cx(describedBy, summaryId) || undefined}
              onPointerLeave={leaveHandler}
              {...slot('plot', cx(plotClass ?? 'relative', 'contain-inline-size'), { height, ...plotStyle })}
            >
              {body}
            </div>
          </Spin>
          {!failed && legend?.position === 'bottom' && legend.node}
          {drawn && tableToggle && (
            <button
              type="button"
              aria-expanded={tableShown}
              aria-controls={tableShown ? tableId : undefined}
              onClick={() => setTableShown((v) => !v)}
              className="mt-2 min-h-6 rounded px-1 text-xs text-primary pointer-coarse:min-h-11 hover:underline focus-visible:outline-2 focus-visible:outline-primary dark:text-primary-light dark:focus-visible:outline-primary-light"
            >
              {tableShown ? locale.hideTable : locale.showTable}
            </button>
          )}
          {drawn && <div id={tableId}>{table}</div>}
          <div aria-live="polite" aria-atomic="true" className="sr-only">
            {message}
          </div>
        </div>
      </ChartFrameContext.Provider>
    </ChartParts.Provider>
  );
}

/** Text color on a filled shape: near-black on the light yellow palette slot, else measured from the color. */
export function inkOn(fill: string, i: number, color: string | readonly string[] | null | undefined): string {
  if (!color) return i % CHART_COLORS.length === 3 ? '#0b0b0b' : '#fff';
  return textOn(fill);
}

/** Hidden-series set + toggle, shared by the legends. */
export function useHidden(): [ReadonlySet<string>, (name: string) => void, () => void] {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set());
  const showAll = () => setHidden((prev) => (prev.size ? new Set() : prev));
  const toggle = (name: string) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  return [hidden, toggle, showAll];
}

/**
 * Arrow-key navigation over categories for a focusable chart: Left/Right/Home/End move the
 * highlighted point, Esc clears it (Up/Down are left alone so the page still scrolls).
 * With orientation 'vertical' (categories top to bottom, as in Bar) Up/Down move it too.
 * Returns props for the focusable element.
 */
export function keyboardProps(
  count: number,
  active: number | null | undefined,
  setActive: (index: number | null) => void,
  orientation: 'horizontal' | 'vertical' = 'horizontal',
): Pick<HTMLAttributes<HTMLElement>, 'tabIndex' | 'onFocus' | 'onBlur' | 'onKeyDown'> {
  return {
    tabIndex: 0,
    onFocus: (e: FocusEvent<HTMLElement>) => e.target === e.currentTarget && active == null && count && setActive(0),
    onBlur: () => setActive(null),
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if (!count) return;
      const keys: Record<string, number> = orientation === 'vertical' ? { ArrowDown: 1, ArrowUp: -1, ArrowRight: 1, ArrowLeft: -1 } : { ArrowRight: 1, ArrowLeft: -1 };
      if (e.key in keys) setActive(Math.min(count - 1, Math.max(0, (active ?? -1) + keys[e.key])));
      else if (e.key === 'Home') setActive(0);
      else if (e.key === 'End') setActive(count - 1);
      else if (e.key === 'Escape') setActive(null);
      else return;
      e.preventDefault();
    },
  };
}
