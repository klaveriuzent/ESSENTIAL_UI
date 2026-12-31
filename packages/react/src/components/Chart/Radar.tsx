import { useMemo, useState } from 'react';
import { ChartFrame, ChartTooltip, DataTable, Legend, fieldMeta, keyboardProps, legendPosition, useHidden } from './ChartFrame.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { formatLocaleNumber } from '@klaveriuzent/essential-ui-core/Chart/chartLayouts.js';
import { valueAxis } from '@klaveriuzent/essential-ui-core/Chart/chartAxis.js';
import { closedPath, labelPlacement, nearestSpoke, radarDash, radarLayout, radarRadius, radarRuns, ringPath, spokeAngle, spokePoint } from '@klaveriuzent/essential-ui-core/Chart/chartRadar.js';
import type { RadarGridShape } from '@klaveriuzent/essential-ui-core/Chart/chartRadar.js';
import { colorAt, groupSeries, truncate } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import type { ChartAxisRange, ChartCommonProps, ChartField, ChartPartName } from './ChartFrame.tsx';
import type { ReactNode } from 'react';

export type { RadarGridShape };

/** Parts of a Radar chart (classNames / styles keys; data-slot="chart-<part>"). */
export type RadarPart = ChartPartName;

export interface RadarProps<T extends object = Record<string, unknown>> extends ChartCommonProps {
  /** Data rows. @default [] */
  data?: readonly T[];
  /** Category field: one spoke per value (e.g. a scoring criterion), in data order, clockwise from the top */
  xField: ChartField<T>;
  /** Value field */
  yField: ChartField<T>;
  /** One shape per value of this field (e.g. vendor or period); seriesField is accepted too */
  colorField?: ChartField<T>;
  /** Same as colorField */
  seriesField?: ChartField<T>;
  /** Smooth closed curves instead of straight edges. @default false */
  smooth?: boolean;
  /** Fill inside each shape. @default true */
  area?: boolean;
  /** Fill opacity. @default 0.25 */
  areaOpacity?: number;
  /** Dot on every value (the hovered spoke always shows them). @default true */
  point?: boolean;
  /** Grid rings: polygons through the spokes, or circles. @default 'polygon' */
  gridShape?: RadarGridShape;
  /** Value range from the center (min) to the edge (max); values outside are drawn at the edge. @default { zero: true, nice: true } */
  yAxis?: ChartAxisRange;
  /** Chart height (px); the width follows the container. @default 360 */
  height?: number;
  /** Texts: ariaLabel, noData */
  locale?: { ariaLabel?: string; noData?: string };
}

const DEFAULT_LOCALE = {
  ariaLabel: 'Radar chart',
  noData: 'No data',
};

/**
 * Radar (spider) chart: several measures of one or more things side by side, e.g. a vendor scorecard
 * (price, quality, delivery, service, ...) or the scores of teams. One spoke per category, one shape per
 * series. Hover or use the arrow keys to read a spoke's values; click a legend item to hide a series.
 * Defaults for every Radar can come from <ConfigProvider components={{ Radar: {...} }}>.
 */
export default function Radar<T extends object = Record<string, unknown>>(props: RadarProps<T>) {
  const {
    data = [],
    xField,
    yField,
    colorField,
    seriesField,
    smooth = false,
    area = true,
    areaOpacity = 0.25,
    point = true,
    gridShape = 'polygon',
    yAxis,
    height = 360,
    color,
    legend,
    meta,
    loading = false,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    'aria-label': ariaLabelProp,
    ...rest // id, data-* reach the root element
  } = useComponentProps('Radar', props);
  const locale = useComponentLocale('Radar', DEFAULT_LOCALE, localeProp);
  const { numberLocale } = useFormatLocale();
  const ariaLabel = ariaLabelProp ?? locale.ariaLabel;
  const field = colorField ?? seriesField;
  const { categories, series } = useMemo(() => groupSeries(data, xField, yField, field), [data, xField, yField, field]);
  const [hidden, toggle, showAll] = useHidden();
  const [active, setActive] = useState<number | null>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);

  const y = fieldMeta(meta, yField);
  const x = fieldMeta(meta, xField);
  const fmt = (v: number): ReactNode => (y.format ? y.format(v) : formatLocaleNumber(v, numberLocale));
  const xLabel = (c: string): string => (x.format ? String(x.format(c)) : c);

  // each series has its own dash pattern too, so they differ by more than color
  const all = series.map((s, i) => ({ ...s, name: field ? s.name : y.name, color: colorAt(i, color), dash: radarDash(i) }));
  const visible = all.filter((s) => !hidden.has(s.name));
  const axis = valueAxis(
    visible.flatMap((s) => s.values),
    yAxis,
    { count: 5 }
  );
  const n = categories.length;

  const position = all.length > 1 ? legendPosition(legend) : null;
  const legendItems = all.map((s) => ({
    name: s.name,
    color: s.color,
    label: (
      <span className="inline-flex items-center gap-1.5">
        <svg width="18" height="6" aria-hidden="true" className="shrink-0">
          <line x1="1" y1="3" x2="17" y2="3" strokeWidth={2.5} strokeDasharray={s.dash} style={{ stroke: s.color }} />
        </svg>
        {s.name}
      </span>
    ),
  }));
  const legendNode = position && <Legend items={legendItems} shape="rect" hidden={hidden} onToggle={toggle} className={position === 'top' ? 'mb-3 justify-center' : 'mt-3 justify-center'} />;

  const draw = (width: number) => {
    const { cx, cy, radius, labelWidth } = radarLayout(width, height, categories.map(xLabel));
    const at = (v: number, i: number) => spokePoint(cx, cy, radarRadius(v, axis, radius), spokeAngle(i, n));
    const rings = axis.ticks.filter((t) => t > axis.min);
    const dot = 'stroke-surface dark:stroke-surface-dark';
    const tip =
      active != null && active < n
        ? {
            x: pointer?.x ?? at(axis.max, active)[0],
            y: pointer?.y ?? at(axis.max, active)[1],
            title: xLabel(categories[active]),
            rows: visible.map((s) => ({ name: s.name, color: s.color, value: s.values[active] == null ? locale.noData : fmt(s.values[active]!) })),
          }
        : null;

    return (
      <>
        <svg
          width={width}
          height={height}
          className="block"
          aria-hidden="true"
          onPointerMove={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            const px = e.clientX - box.left;
            const py = e.clientY - box.top;
            // only inside the chart circle (a little past the edge for the labels)
            if (Math.hypot(px - cx, py - cy) > radius + 24) {
              setActive(null);
              setPointer(null);
              return;
            }
            setPointer({ x: px, y: py });
            setActive(nearestSpoke(px, py, cx, cy, n));
          }}
        >
          {/* grid: rings, spokes, ring values along the top spoke */}
          <g aria-hidden="true" className="text-[0.6875rem]">
            {rings.map((t) => (
              <path key={t} d={ringPath(cx, cy, radarRadius(t, axis, radius), n, gridShape)} fill="none" className={t === axis.max ? 'stroke-ink/25 dark:stroke-ink-dark/30' : 'stroke-line dark:stroke-line-dark'} strokeDasharray={t === axis.max ? undefined : '3 3'} />
            ))}
            {categories.map((_, i) => {
              const [ex, ey] = spokePoint(cx, cy, radius, spokeAngle(i, n));
              return <line key={i} x1={cx} y1={cy} x2={ex} y2={ey} className={i === active ? 'stroke-ink/40 dark:stroke-ink-dark/40' : 'stroke-line dark:stroke-line-dark'} />;
            })}
            {axis.ticks.map((t) => (
              // just inside each ring, outlined in the surface color so they stay readable over the shapes
              <text key={t} x={cx + 4} y={cy - radarRadius(t, axis, radius)} dy="1.1em" paintOrder="stroke" strokeWidth={3} className="fill-ink/70 stroke-surface tabular-nums dark:fill-ink-dark/70 dark:stroke-surface-dark">
                {y.format ? String(y.format(t)) : formatLocaleNumber(t, numberLocale)}
              </text>
            ))}
            {categories.map((c, i) => {
              const l = labelPlacement(cx, cy, radius, spokeAngle(i, n));
              return (
                <text key={c} x={l.x} y={l.y} dy={l.dy} textAnchor={l.anchor} className={i === active ? 'fill-ink text-[0.75rem] font-medium dark:fill-ink-dark' : 'fill-ink/70 text-[0.75rem] dark:fill-ink-dark/70'}>
                  {truncate(xLabel(c), labelWidth)}
                </text>
              );
            })}
          </g>
          {/* one shape per series; a missing value is not drawn at the center: the outline breaks there */}
          {visible.map((s) => {
            const pts = categories.map((_, i) => (s.values[i] == null ? null : at(s.values[i]!, i)));
            const { runs, closed } = radarRuns(s.values);
            const present = pts.filter((p): p is [number, number] => p != null);
            // a CSS variable color only works through style, not the stroke attribute
            const line = { stroke: s.color, strokeWidth: 2.5, strokeDasharray: s.dash, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
            return (
              <g key={s.name} data-series={s.name}>
                {closed ? (
                  <path d={closedPath(present, smooth)} style={{ ...line, fill: area ? s.color : 'none' }} fillOpacity={area ? areaOpacity : 0} />
                ) : (
                  <path d={present.length >= 3 ? closedPath(present) : ''} style={{ fill: area ? s.color : 'none', stroke: 'none' }} fillOpacity={area ? areaOpacity : 0} />
                )}
                {!closed && (
                  <g data-gaps="">
                    {runs.map((run) =>
                      run.length > 1 ? (
                        <path key={run[0]} d={`M${run.map((i) => pts[i]!.join(',')).join('L')}`} style={{ ...line, fill: 'none' }} />
                      ) : point ? null : (
                        <circle key={run[0]} cx={pts[run[0]]![0]} cy={pts[run[0]]![1]} r={3.5} style={{ fill: s.color }} strokeWidth={1.5} className={dot} />
                      )
                    )}
                  </g>
                )}
                {point && pts.map((p, i) => (p == null ? null : <circle key={i} cx={p[0]} cy={p[1]} r={3.5} style={{ fill: s.color }} strokeWidth={1.5} className={dot} />))}
              </g>
            );
          })}
          {active != null &&
            visible.map((s) => {
              const v = s.values[active];
              if (v == null) return null;
              const [px, py] = at(v, active);
              return <circle key={s.name} cx={px} cy={py} r={5} style={{ fill: s.color }} strokeWidth={2} className={dot} />;
            })}
        </svg>
        {tip && tip.rows.length > 0 && <ChartTooltip {...tip} width={width} height={height} />}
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
      empty={!n}
      allHidden={all.length > 0 && !visible.length}
      onShowAll={showAll}
      legend={position && { position, node: legendNode }}
      frameProps={{
        role: 'group',
        'aria-label': ariaLabel,
        'aria-roledescription': 'chart',
        className: 'relative rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        onPointerLeave: () => {
          setActive(null);
          setPointer(null);
        },
        ...keyboardProps(n, active, (i) => {
          setPointer(null);
          setActive(i);
        }),
      }}
      table={
        <DataTable
          caption={ariaLabel}
          head={[x.name, ...all.map((s) => s.name)]}
          rows={categories.map((c, i) => [xLabel(c), ...all.map((s) => (s.values[i] == null ? locale.noData : fmt(s.values[i]!)))])}
        />
      }
    >
      {draw}
    </ChartFrame>
  );
}
