import { createContext, useContext, useLayoutEffect, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots } from '../ConfigProvider/componentProps.ts';
import Empty from '../Empty/Empty.tsx';
import Spin from '../Spin/Spin.tsx';
import { scaleOf, valueAxis } from '@klaveriuzent/essential-ui-core/Chart/chartAxis.js';
import { CHART_COLORS, formatNumber, labelStep, textWidth } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import { textOn } from '@klaveriuzent/essential-ui-core/colors.js';
import type { PartProps, Slot } from '../ConfigProvider/componentProps.ts';
import type { ValueAxis } from '@klaveriuzent/essential-ui-core/Chart/chartAxis.js';
import type { CSSProperties, ElementType, FocusEvent, HTMLAttributes, KeyboardEvent, ReactNode, RefObject } from 'react';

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
  /** Show a loading indicator over the last drawing. @default false */
  loading?: boolean;
  /** Chart name for screen readers */
  'aria-label'?: string;
}

/*
 * Parts shared by every chart: root, legend, legend-item, plot (the measured drawing box), axis, tooltip.
 * They carry data-slot="chart" / "chart-<part>", and take classNames / styles from the chart's props.
 * ChartFrame puts the part helper in context so Legend, ChartTooltip, Axes and ChartPart reach it.
 */
const NO_PARTS = slots<ChartPartName>('chart');
/** Context holding the part helper; ChartFrame fills it (Gantt fills it itself). */
export const ChartParts = createContext<Slot<ChartPartName>>(NO_PARTS);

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

/** Width of an element, kept up to date with ResizeObserver: charts redraw to fit their container. */
export function useWidth(): [RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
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

function Swatch({ shape, color }: { shape: 'rect' | 'line'; color: string }) {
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
}

export function Legend({
  items,
  shape = 'rect',
  hidden,
  onToggle,
  className,
}: {
  items: LegendEntry[];
  shape?: 'rect' | 'line';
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
                'inline-flex items-center gap-1.5 rounded px-0.5 text-ink/70 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary dark:text-ink-dark/70 dark:hover:text-ink-dark',
                off && 'opacity-40'
              )}
            >
              <Swatch shape={shape} color={item.color} />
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
  const flip = x > width / 2;
  const top = Math.min(Math.max(y, 24), Math.max(24, height - 24));
  return (
    <div
      role="presentation"
      {...slot(
        'tooltip',
        'pointer-events-none absolute z-10 min-w-32 rounded-md border border-line bg-surface px-3 py-2 text-xs whitespace-nowrap shadow-lg dark:border-line-dark dark:bg-surface-dark',
        { left: x, top, transform: `translate(${flip ? 'calc(-100% - 12px)' : '12px'}, -50%)` }
      )}
    >
      {title != null && <div className="mb-1 text-ink/65 dark:text-ink-dark/65">{title}</div>}
      <ul className="space-y-0.5">
        {rows.map((row) => (
          <li key={row.name} className="flex items-center gap-2">
            <span aria-hidden="true" className="h-0.5 w-3 shrink-0 rounded-full" style={{ background: row.color }} />
            <span className="font-semibold text-ink tabular-nums dark:text-ink-dark">{row.value}</span>
            <span className="text-ink/65 dark:text-ink-dark/65">{row.name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The same data as a table for screen readers: every value is reachable without hovering. */
export function DataTable({ caption, head, rows }: { caption: ReactNode; head: ReactNode[]; rows: ReactNode[][] }) {
  return (
    // the wrapper is what hides it: a <table> ignores the 1px box of sr-only and keeps its full width
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (j === 0 ? <th key={j} scope="row">{cell}</th> : <td key={j}>{cell}</td>))}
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
}: {
  width: number;
  height: number;
  axis?: ValueAxis;
  domain?: Iterable<unknown>;
  categories: string[];
  format?: ((value: number) => ReactNode) | null;
  xLabel?: (category: string) => string;
}) {
  const ax = axis ?? valueAxis(domain);
  const { ticks } = ax;
  const compact = Math.max(...ticks.map(Math.abs)) >= 10000;
  const tickText = (v: number): string => (format ? String(format(v)) : formatNumber(v, compact));
  const left = Math.ceil(Math.max(...ticks.map((t) => textWidth(tickText(t))))) + 12;
  const right = 12;
  const top = 12;
  const bottom = 28;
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
    <g aria-hidden="true" {...slot('axis', 'text-[12px]')}>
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
          <text key={i} x={xAt(i)} y={top + plotH + 18} textAnchor="middle" className="fill-ink/60 dark:fill-ink-dark/60">
            {xLabel(c)}
          </text>
        )
      )}
    </g>
  );
}

/**
 * Outer frame shared by every chart: legend, loading state (keeps the last drawing, dimmed),
 * empty state, and a measured box whose width is passed to `children(width)`.
 * className / style / classNames / styles style the chart parts; rootProps (id, data-*) reach the root.
 */
/** Props of ChartFrame. */
export interface ChartFrameProps extends PartProps<ChartPartName> {
  /** Props for the root element (id, data-*, ...) */
  rootProps?: HTMLAttributes<HTMLDivElement>;
  /** Height of the plot box */
  height?: number | string;
  loading?: boolean;
  /** Show the empty state instead of the drawing */
  empty?: boolean;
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

export function ChartFrame({ className, style, classNames, styles, rootProps, height, loading, empty, legend, header, children, table, frameProps }: ChartFrameProps) {
  const [ref, width] = useWidth();
  const slot = slots('chart', { className, style, classNames, styles });
  const { className: plotClass, style: plotStyle, ...plotProps } = frameProps ?? {};
  return (
    <ChartParts.Provider value={slot}>
      <div {...rootProps} {...slot('root', 'isolate text-ink dark:text-ink-dark')}>
        {!empty && header}
        {legend?.position === 'top' && legend.node}
        <Spin spinning={!!loading}>
          <div ref={ref} {...plotProps} {...slot('plot', cx(plotClass ?? 'relative', 'contain-inline-size'), { height, ...plotStyle })}>
            {empty ? (
              <div className="flex h-full items-center justify-center">
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
              </div>
            ) : (
              width > 0 && children(width)
            )}
          </div>
        </Spin>
        {legend?.position === 'bottom' && legend.node}
        {!empty && table}
      </div>
    </ChartParts.Provider>
  );
}

/** Text color on a filled shape: near-black on the light yellow palette slot, else measured from the color. */
export function inkOn(fill: string, i: number, color: string | readonly string[] | null | undefined): string {
  if (!color) return i % CHART_COLORS.length === 3 ? '#0b0b0b' : '#fff';
  return textOn(fill);
}

/** Hidden-series set + toggle, shared by the legends. */
export function useHidden(): [ReadonlySet<string>, (name: string) => void] {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set());
  const toggle = (name: string) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  return [hidden, toggle];
}

/**
 * Arrow-key navigation over categories for a focusable chart: Left/Right/Home/End move the
 * highlighted point, Esc clears it (Up/Down are left alone so the page still scrolls).
 * Returns props for the focusable element.
 */
export function keyboardProps(
  count: number,
  active: number | null | undefined,
  setActive: (index: number | null) => void,
): Pick<HTMLAttributes<HTMLElement>, 'tabIndex' | 'onFocus' | 'onBlur' | 'onKeyDown'> {
  return {
    tabIndex: 0,
    onFocus: (e: FocusEvent<HTMLElement>) => e.target === e.currentTarget && active == null && count && setActive(0),
    onBlur: () => setActive(null),
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if (!count) return;
      const keys: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };
      if (e.key in keys) setActive(Math.min(count - 1, Math.max(0, (active ?? -1) + keys[e.key])));
      else if (e.key === 'Home') setActive(0);
      else if (e.key === 'End') setActive(count - 1);
      else if (e.key === 'Escape') setActive(null);
      else return;
      e.preventDefault();
    },
  };
}
