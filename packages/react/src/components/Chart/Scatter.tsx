import { useContext, useId, useMemo, useState } from 'react';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { ChartFrame, ChartParts, ChartTooltip, DataTable, PlotClip, fieldMeta, legendPosition, useChartLocale, useChartNumber, useHidden } from './ChartFrame.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { scaleOf, valueAxis } from '@klaveriuzent/essential-ui-core/Chart/chartAxis.js';
import { bubbleRadius, nearestPoint } from '@klaveriuzent/essential-ui-core/Chart/chartShapes.js';
import { colorAt, extent, textWidth, toNumber, textPx } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import { linearTrend, markerPath, markerShape, overlapCount } from '@klaveriuzent/essential-ui-core/Chart/chartMarks.js';
import { MarkLegend } from './seriesMarks.tsx';
import type { MarkerShape } from '@klaveriuzent/essential-ui-core/Chart/chartMarks.js';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ChartAxisRange, ChartCommonProps, ChartField, ChartPartName } from './ChartFrame.tsx';
import type { KeyboardEvent, ReactNode } from 'react';

/** Parts of a Scatter chart (classNames / styles keys; data-slot="chart-<part>"). */
export type ScatterPart = ChartPartName;

export interface ScatterProps<T extends object = Record<string, unknown>> extends ChartCommonProps {
  /** Data rows, one point each. @default [] */
  data?: readonly T[];
  /** Field of the horizontal value */
  xField: ChartField<T>;
  /** Field of the vertical value */
  yField: ChartField<T>;
  /** One color (and legend item) per value of this field */
  colorField?: ChartField<T>;
  /** Bubble size from this field: the area follows the value */
  sizeField?: ChartField<T>;
  /** Field naming each point in the tooltip (e.g. the vendor) */
  labelField?: ChartField<T>;
  /** Dot radius, or [smallest, largest] bubble radius with sizeField. @default 5 / [4, 24] */
  size?: number | [number, number];
  /** Horizontal axis range. @default { zero: false, nice: true } */
  xAxis?: ChartAxisRange;
  /** Vertical axis range. @default { zero: false, nice: true } */
  yAxis?: ChartAxisRange;
  /** Dashed lines splitting the plot into four quadrants, e.g. at the averages */
  quadrant?: { x?: number; y?: number };
  /** Straight line that fits the points best: true = one through all shown points, 'series' = one per series in its color. A sentence for screen readers tells the direction and the fit (R²). @default false */
  trend?: boolean | 'series';
  /** Axis titles from meta alias (or the field name): x below the plot, y above it. Put the unit in the alias, e.g. 'Harga (Rp juta)'. @default true */
  axisTitle?: boolean;
  /** With 2+ series, each series also gets its own marker shape (legend too), so series stay apart without color. @default true */
  patterns?: boolean;
  /** Chart height (px); the width follows the container. @default 320 */
  height?: number;
  /** Texts: morePoints, trend */
  locale?: ComponentLocaleProp<'Scatter'>;
}

const DEFAULT_LOCALE = {
  morePoints: (count: number) => `+${count} more ${count === 1 ? 'point' : 'points'} here`,
  trend: (direction: 'up' | 'down' | 'none', x: string, y: string, fit: string) =>
    direction === 'none' ? `No clear trend between ${x} and ${y} (R² ${fit}).` : `${y} tends to ${direction === 'up' ? 'rise' : 'fall'} as ${x} rises (R² ${fit}).`,
};

interface Pt {
  row: number;
  x: number;
  y: number;
  size: number | null;
  series: string;
  label: string;
}

/**
 * Scatter (and bubble) chart: one point per row against two values, e.g. vendors by price and delivery
 * time. sizeField turns the points into bubbles; colorField groups them into series.
 */
export default function Scatter<T extends object = Record<string, unknown>>(props: ScatterProps<T>): ReactNode {
  const {
    data = [],
    xField,
    yField,
    colorField,
    sizeField,
    labelField,
    size,
    xAxis,
    yAxis,
    quadrant,
    trend = false,
    axisTitle = true,
    patterns = true,
    height = 320,
    color,
    legend,
    meta,
    loading = false,
    className,
    style,
    classNames,
    styles,
    locale: localeProp,
    'aria-label': ariaLabelProp,
    ...rest // id, data-* reach the root element
  } = useComponentProps('Scatter', props);
  const [hidden, toggle, showAll] = useHidden();
  const [active, setActive] = useState<number | null>(null);
  const t = useComponentLocale('Scatter', DEFAULT_LOCALE, localeProp);
  const num = useChartNumber();
  const shared = useChartLocale();
  const ariaLabel = ariaLabelProp ?? shared.scatter;
  const clipId = `chart-clip${useId().replace(/[^\w-]/g, '')}`;

  const { points, names } = useMemo(() => {
    const pts: Pt[] = [];
    const seen: string[] = [];
    data.forEach((d, row) => {
      const r = d as Record<string, unknown>;
      const x = toNumber(r[xField]);
      const y = toNumber(r[yField]);
      if (x === null || y === null) return;
      const series = colorField ? String(r[colorField] ?? '') : '';
      if (!seen.includes(series)) seen.push(series);
      pts.push({ row, x, y, size: sizeField ? toNumber(r[sizeField]) : null, series, label: labelField ? String(r[labelField] ?? '') : '' });
    });
    return { points: pts, names: seen };
  }, [data, xField, yField, colorField, sizeField, labelField]);

  const xm = fieldMeta(meta, xField);
  const ym = fieldMeta(meta, yField);
  const sm = fieldMeta(meta, sizeField);
  const cm = fieldMeta(meta, colorField);
  const fx = (v: number): ReactNode => (xm.format ? xm.format(v) : num.format(v));
  const fy = (v: number): ReactNode => (ym.format ? ym.format(v) : num.format(v));
  const fs = (v: number): ReactNode => (sm.format ? sm.format(v) : num.format(v));

  const marked = patterns && names.length > 1;
  const all = names.map((name, i) => ({ name: colorField ? name : ym.name, color: colorAt(i, color), shape: (marked ? markerShape(i) : 'circle') as MarkerShape }));
  const colorOf = (series: string) => all[names.indexOf(series)]?.color ?? colorAt(0, color);
  const shapeOf = (series: string): MarkerShape => all[names.indexOf(series)]?.shape ?? 'circle';
  const visible = points.filter((p) => !hidden.has(colorField ? p.series : ym.name));
  // trend lines: through all shown points, or one per shown series; drawn only as far as their points reach
  const trends = (!trend ? [] : trend === 'series' && colorField ? names.map((n) => visible.filter((p) => p.series === n)) : [visible]).flatMap((pts) => {
    const fit = linearTrend(pts);
    if (!fit) return [];
    const xs = pts.map((p) => p.x);
    const ownColor = trend === 'series';
    return [{ ...fit, from: Math.min(...xs), to: Math.max(...xs), name: ownColor && colorField ? pts[0].series : '', color: ownColor ? colorOf(pts[0].series) : 'currentColor' }];
  });
  // below R² 0.1 the line says next to nothing, so the text does not claim a direction
  const trendText = trends
    .map((l) => `${l.name ? `${l.name}: ` : ''}${t.trend(l.r2 < 0.1 || l.slope === 0 ? 'none' : l.slope > 0 ? 'up' : 'down', xm.name, ym.name, num.format(Math.round(l.r2 * 100) / 100))}`)
    .join(' ');
  // the axes keep their range when a series is hidden, so the other points do not jump
  const ax = valueAxis(points.map((p) => p.x), { zero: false, ...xAxis });
  const ay = valueAxis(points.map((p) => p.y), { zero: false, ...yAxis });
  const [sMin, sMax] = extent(points.map((p) => p.size));
  const [rMin, rMax] = Array.isArray(size) ? size : sizeField ? [4, 24] : [size ?? 5, size ?? 5];
  const radius = (p: Pt) => (sizeField ? bubbleRadius(p.size, sMin, sMax, rMin, rMax) : rMin);

  // keyboard order: left to right
  const order = visible.map((_, i) => i).sort((a, b) => visible[a].x - visible[b].x || visible[a].y - visible[b].y);
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (!order.length) return;
    const at = active === null ? -1 : order.indexOf(active);
    let to: number | null;
    if (e.key === 'ArrowRight') to = order[Math.min(order.length - 1, at + 1)];
    else if (e.key === 'ArrowLeft') to = order[Math.max(0, at - 1)];
    else if (e.key === 'Home') to = order[0];
    else if (e.key === 'End') to = order[order.length - 1];
    else if (e.key === 'Escape') to = null;
    else return;
    e.preventDefault();
    setActive(to);
  };

  const position = colorField && all.length > 1 ? legendPosition(legend) : null;
  const legendNode = position && (
    <MarkLegend items={all.map((s) => ({ ...s, shape: marked ? s.shape : 'circle' }))} line={false} hidden={hidden} onToggle={toggle} className={position === 'top' ? 'mb-3' : 'mt-3'} />
  );

  const render = (width: number) => {
    const compactY = Math.max(...ay.ticks.map(Math.abs)) >= 10000;
    const compactX = Math.max(...ax.ticks.map(Math.abs)) >= 10000;
    const yText = (v: number) => (ym.format ? String(ym.format(v)) : num.format(v, compactY));
    const xText = (v: number) => (xm.format ? String(xm.format(v)) : num.format(v, compactX));
    const left = Math.ceil(Math.max(...ay.ticks.map((t) => textWidth(yText(t))))) + 12;
    const right = 16;
    // axis titles: y above the plot (left aligned, so it fits a narrow screen), x centred below the tick labels
    const top = textPx(axisTitle ? 30 : 12);
    const bottom = textPx(axisTitle ? 46 : 28);
    const plotW = Math.max(0, width - left - right);
    const plotH = Math.max(0, height - top - bottom);
    const px = scaleOf(ax, left, left + plotW);
    const py = scaleOf(ay, top + plotH, top);
    const xy = visible.map((p) => ({ x: px(p.x), y: py(p.y) }));
    // fewer x labels when they would touch
    const widest = Math.max(...ax.ticks.map((t) => textWidth(xText(t)))) + 12;
    const every = Math.max(1, Math.ceil((ax.ticks.length * widest) / Math.max(1, plotW)));

    const p = active !== null && active < visible.length ? visible[active] : null;
    // points drawn on top of each other: the tooltip says how many more sit there
    const more = p ? overlapCount(xy, active!, 3) : 0;
    const tipTitle = [p?.label || (colorField ? p?.series : ''), more ? t.morePoints(more) : ''].filter(Boolean).join(' · ');
    const tip = p
      ? {
          x: xy[active!].x,
          y: xy[active!].y,
          title: tipTitle || undefined,
          rows: [
            { name: xm.name, color: colorOf(p.series), value: fx(p.x) },
            { name: ym.name, color: colorOf(p.series), value: fy(p.y) },
            ...(sizeField && p.size !== null ? [{ name: sm.name, color: colorOf(p.series), value: fs(p.size) }] : []),
            ...(colorField && p.label ? [{ name: cm.name, color: colorOf(p.series), value: p.series }] : []),
          ],
        }
      : null;

    // bigger bubbles first, so small ones stay on top and reachable
    const paint = visible.map((_, i) => i).sort((a, b) => radius(visible[b]) - radius(visible[a]));

    return (
      <>
        <svg
          width={width}
          height={height}
          className="block"
          aria-hidden="true"
          onPointerMove={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            const i = nearestPoint(xy, e.clientX - box.left, e.clientY - box.top, 32);
            setActive(i < 0 ? null : i);
          }}
        >
          <ChartAxesXY
            xTicks={ax.ticks}
            yTicks={ay.ticks}
            px={px}
            py={py}
            left={left}
            top={top}
            plotW={plotW}
            plotH={plotH}
            xText={xText}
            yText={yText}
            every={every}
            xTitle={axisTitle ? xm.name : undefined}
            yTitle={axisTitle ? ym.name : undefined}
            width={width}
            height={height}
          />
          {quadrant && (
            <g aria-hidden="true" className="stroke-ink/40 dark:stroke-ink-dark/40" strokeDasharray="4 4" strokeWidth={1}>
              {quadrant.x !== undefined && quadrant.x >= ax.min && quadrant.x <= ax.max && <line x1={px(quadrant.x)} x2={px(quadrant.x)} y1={top} y2={top + plotH} />}
              {quadrant.y !== undefined && quadrant.y >= ay.min && quadrant.y <= ay.max && <line x1={left} x2={left + plotW} y1={py(quadrant.y)} y2={py(quadrant.y)} />}
            </g>
          )}
          <PlotClip id={clipId} width={width} top={top} plotH={plotH} pad={rMax} />
          <g clipPath={`url(#${clipId})`}>
            {paint.map((i) => {
              const q = visible[i];
              const c = colorOf(q.series);
              const on = i === active;
              return (
                <path
                  key={q.row}
                  d={markerPath(shapeOf(q.series), xy[i].x, xy[i].y, radius(q) + (on ? 2 : 0))}
                  data-shape={shapeOf(q.series)}
                  data-r={radius(q) + (on ? 2 : 0)}
                  style={{ fill: c, stroke: on ? undefined : c }}
                  fillOpacity={sizeField ? 0.5 : 0.6}
                  strokeWidth={on ? 2 : 1}
                  className={on ? 'stroke-surface dark:stroke-surface-dark' : undefined}
                />
              );
            })}
            {trends.map((l, i) => (
              <line
                key={`trend${i}`}
                data-trend={l.name}
                x1={px(l.from)}
                x2={px(l.to)}
                y1={py(l.intercept + l.slope * l.from)}
                y2={py(l.intercept + l.slope * l.to)}
                strokeWidth={2}
                strokeDasharray="8 4"
                style={{ stroke: l.color }}
                className="pointer-events-none"
              />
            ))}
          </g>
        </svg>
        {tip && <ChartTooltip {...tip} width={width} height={height} />}
      </>
    );
  };

  return (
    <ChartFrame
      className={className}
      style={style}
      classNames={classNames}
      styles={styles}
      rootProps={rest}
      height={height}
      loading={loading}
      empty={!points.length}
      allHidden={points.length > 0 && all.every((s) => hidden.has(s.name))}
      onShowAll={showAll}
      autoSummary={trendText || undefined}
      legend={position && { position, node: legendNode }}
      frameProps={{
        role: 'group',
        'aria-label': ariaLabel,
        'aria-roledescription': 'chart',
        tabIndex: 0,
        className: 'relative rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        onPointerLeave: () => setActive(null),
        onFocus: (e) => e.target === e.currentTarget && active === null && order.length && setActive(order[0]),
        onBlur: () => setActive(null),
        onKeyDown,
      }}
      table={
        <DataTable
          caption={ariaLabel}
          head={[labelField ? fieldMeta(meta, labelField).name : '#', ...(colorField ? [cm.name] : []), xm.name, ym.name, ...(sizeField ? [sm.name] : [])]}
          rows={points.map((q, i) => [
            q.label || String(i + 1),
            ...(colorField ? [q.series] : []),
            fx(q.x),
            fy(q.y),
            ...(sizeField ? [q.size === null ? '' : fs(q.size)] : []),
          ])}
        />
      }
    >
      {render}
    </ChartFrame>
  );
}

/** Grid lines and tick labels of a chart with two value axes. */
function ChartAxesXY({
  xTicks,
  yTicks,
  px,
  py,
  left,
  top,
  plotW,
  plotH,
  xText,
  yText,
  every,
  xTitle,
  yTitle,
  width,
  height,
}: {
  xTicks: number[];
  yTicks: number[];
  px: (v: number) => number;
  py: (v: number) => number;
  left: number;
  top: number;
  plotW: number;
  plotH: number;
  xText: (v: number) => string;
  yText: (v: number) => string;
  every: number;
  xTitle?: string;
  yTitle?: string;
  width: number;
  height: number;
}) {
  const slot = useContext(ChartParts);
  const grid = 'stroke-line dark:stroke-line-dark';
  const label = 'fill-ink/60 tabular-nums dark:fill-ink-dark/60';
  return (
    <g aria-hidden="true" {...slot('axis', 'text-[0.75rem]')}>
      {yTicks.map((t) => (
        <g key={`y${t}`}>
          <line x1={left} x2={left + plotW} y1={py(t)} y2={py(t)} className={grid} strokeWidth={1} shapeRendering="crispEdges" />
          <text x={left - 8} y={py(t)} dy="0.32em" textAnchor="end" className={label}>
            {yText(t)}
          </text>
        </g>
      ))}
      {xTicks.map((t, i) => (
        <g key={`x${t}`}>
          <line x1={px(t)} x2={px(t)} y1={top} y2={top + plotH} className={grid} strokeWidth={1} shapeRendering="crispEdges" />
          {i % every === 0 && (
            <text x={px(t)} y={top + plotH + textPx(18)} textAnchor="middle" className={label}>
              {xText(t)}
            </text>
          )}
        </g>
      ))}
      {yTitle && (
        <text x={0} y={textPx(12)} data-axis-title="y" className="fill-ink/75 font-medium dark:fill-ink-dark/75">
          {yTitle}
        </text>
      )}
      {xTitle && (
        <text x={Math.min(width - 4, Math.max(4, left + plotW / 2))} y={height - 6} textAnchor="middle" data-axis-title="x" className="fill-ink/75 font-medium dark:fill-ink-dark/75">
          {xTitle}
        </text>
      )}
    </g>
  );
}
