import { useId, useMemo, useState } from 'react';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { Axes, ChartFrame, ChartTooltip, DataTable, PlotClip, cartesianLayout, fieldMeta, keyboardProps, legendPosition, useChartLocale, useChartNumber, useHidden } from './ChartFrame.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { clampTo, valueAxis } from '@klaveriuzent/essential-ui-core/Chart/chartAxis.js';
import { colorAt, cumulate, groupSeries, linePath, segmentsOf } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import { markerPath, markerShape, seriesDash } from '@klaveriuzent/essential-ui-core/Chart/chartMarks.js';
import { fillTimeGaps, formatTimeKey } from '@klaveriuzent/essential-ui-core/Chart/chartTime.js';
import { MarkLegend } from './seriesMarks.tsx';
import type { TimeUnit } from '@klaveriuzent/essential-ui-core/Chart/chartTime.js';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ChartAxisRange, ChartCommonProps, ChartField, ChartPartName } from './ChartFrame.tsx';
import type { ReactNode } from 'react';

export type { ChartAxisRange, ChartBarAxisRange, ChartCommonProps, ChartField, ChartFieldMeta, ChartLegend, ChartMeta, ChartPartName, ChartReferenceLine } from './ChartFrame.tsx';

/** Parts of a Line chart (classNames / styles keys; data-slot="chart-<part>"). */
export type LinePart = ChartPartName;

export interface LineProps<T extends object = Record<string, unknown>> extends ChartCommonProps {
  /** Data rows. @default [] */
  data?: readonly T[];
  /** x axis field (e.g. month), in data order */
  xField: ChartField<T>;
  /** Value field */
  yField: ChartField<T>;
  /** One line per value of this field; seriesField is accepted too */
  colorField?: ChartField<T>;
  /** Same as colorField */
  seriesField?: ChartField<T>;
  /** Curved line that never overshoots the data. @default false */
  smooth?: boolean;
  /** Dot on every data point (the hovered one always shows). @default false */
  point?: boolean;
  /** Light fill under the line. @default false */
  area?: boolean;
  /** Stack the series (each line sits on the one below; a missing value adds 0 and gets a hollow marker and "No data" in the tooltip). @default false */
  stack?: boolean;
  /** Fill opacity of the area. @default 0.2 stacked / 0.12 otherwise */
  areaOpacity?: number;
  /** Value axis range: zero: false fits the axis to the data (not with area: the fill always starts at 0); min / max fix the ends; values outside are clipped at the plot edge. @default { zero: true, nice: true } */
  yAxis?: ChartAxisRange;
  /** With 2+ series, each line also gets its own dash pattern and marker shape (legend too), so series stay apart without color. @default true */
  patterns?: boolean;
  /** x values are dates ('2026-03', '2026-03-15', Date): sorted, missing periods added as gaps (the line breaks), labels as dates ('Mar 2026'). */
  timeUnit?: TimeUnit;
  /** Chart height (px); the width follows the container. @default 300 */
  height?: number;
  /** Texts: noData */
  locale?: ComponentLocaleProp<'Line'>;
}

const DEFAULT_LOCALE = {
  noData: 'No data',
};

/**
 * Line chart. A missing value breaks the line there.
 *
 * @param {object[]} data
 * @param {string} xField          x axis field (e.g. month), in data order
 * @param {string} yField          value field
 * @param {string} colorField      one line per value of this field (alias: seriesField)
 * @param {boolean} smooth         curved line that never overshoots the data
 * @param {boolean} point          dot on every data point (always shown on the hovered one)
 * @param {boolean} area           light fill under the line
 * @param {boolean} stack          stack the series (each line sits on the one below; a missing value adds 0, is
 *                                 marked with a hollow dot and reads "No data" in the tooltip)
 * @param {object} yAxis           value axis range { min, max, zero = true, nice = true }: zero: false fits the axis
 *                                 to the data (a narrow band no longer draws flat); min / max fix the ends.
 *                                 Values outside are clipped at the plot edge (tooltip and table keep them).
 *                                 With area the axis keeps 0 (zero: false is ignored); when min / max leave 0
 *                                 out, no fill is drawn, so a fill never starts at a cut-off edge.
 * @param {boolean} patterns       2+ series: dash pattern and marker shape per series (default true)
 * @param {string} timeUnit        'day' | 'month' | 'year': x values are dates; missing periods break the line
 * @param {number} height          default 300 (the width follows the container)
 * @param {string|string[]} color  series colors; default: the theme palette (--color-chart-1..8)
 * @param {false|{position}} legend   'top' (default) | 'bottom'; shown for 2+ series
 * @param {object} meta            { [field]: { alias, formatter } }: display name and number format
 * @param {boolean} loading
 */
export default function Line<T extends object = Record<string, unknown>>(props: LineProps<T>) {
  const {
  data = [],
  xField,
  yField,
  colorField,
  seriesField,
  smooth = false,
  point = false,
  area = false,
  stack = false,
  areaOpacity,
  yAxis,
  patterns = true,
  timeUnit,
  height = 300,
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
  } = useComponentProps('Line', props);
  const field = colorField ?? seriesField;
  const { categories, series } = useMemo(() => {
    const g = groupSeries(data, xField, yField, field);
    // a time axis: sorted periods, the missing ones as gaps (null)
    const filled = timeUnit ? fillTimeGaps(g.categories, g.series.map((s) => s.values), timeUnit) : null;
    return filled ? { categories: filled.categories, series: g.series.map((s, i) => ({ ...s, values: filled.values[i] })) } : g;
  }, [data, xField, yField, field, timeUnit]);
  const [hidden, toggle, showAll] = useHidden();
  const [active, setActive] = useState<number | null>(null);
  const [pointerY, setPointerY] = useState<number | null>(null);
  const t = useComponentLocale('Line', DEFAULT_LOCALE, localeProp);
  const { lang } = useFormatLocale();
  const shared = useChartLocale();
  const num = useChartNumber();
  const ariaLabel = ariaLabelProp ?? shared.line;

  const y = fieldMeta(meta, yField);
  const x = fieldMeta(meta, xField);
  const fmt = (v: number): ReactNode => (y.format ? y.format(v) : num.format(v));
  const xLabel = (c: string): string => (x.format ? String(x.format(c)) : timeUnit ? formatTimeKey(c, timeUnit, lang) : c);

  // the series index (not the visible one) picks color, dash and marker, so hiding a series changes nothing else
  const marked = patterns && series.length > 1;
  const all = series.map((s, i) => ({
    ...s,
    name: field ? s.name : y.name,
    color: colorAt(i, color),
    dash: marked ? seriesDash(i) : undefined,
    shape: marked ? markerShape(i) : ('circle' as const),
  }));
  const visible = all.filter((s) => !hidden.has(s.name));
  // drawn position of each value: the value itself, or the running total when stacked
  const tops = stack ? cumulate(visible.map((s) => s.values)) : visible.map((s) => s.values);
  // an area always fills from 0: zero: false is ignored, and no fill is drawn when min / max leave 0 out
  const axis = valueAxis(tops.flat(), area ? { ...yAxis, zero: true } : yAxis);
  const fillable = !area || (axis.min <= 0 && axis.max >= 0);
  const clipId = `chart-clip${useId().replace(/[^\w-]/g, '')}`;
  const fill = areaOpacity ?? (stack ? 0.2 : 0.12);

  const position = all.length > 1 ? legendPosition(legend) : null;
  const legendNode = position && (
    <MarkLegend
      items={all.map((s) => ({ name: s.name, color: s.color, dash: s.dash, shape: marked && point ? s.shape : undefined }))}
      hidden={hidden}
      onToggle={toggle}
      className={position === 'top' ? 'mb-3' : 'mt-3'}
    />
  );

  const draw = (width: number) => {
    const layout = cartesianLayout({ width, height, axis, categories, format: y.format, xLabel, locale: num.numberLocale });
    const { left, top, plotH, plotW, y: py } = layout;
    const n = categories.length;
    const band = plotW / n;
    const xAt = (i: number) => left + band * (i + 0.5);
    // the area fills down to 0, or to the axis edge when 0 is outside the range
    const zero = py(clampTo(axis, 0));
    const dot = 'stroke-surface dark:stroke-surface-dark';

    const tip =
      active != null && active < n
        ? {
            x: xAt(active),
            y: pointerY ?? top + plotH / 3,
            title: xLabel(categories[active]),
            // a missing value is named, not left out, so a stacked total is not misread
            rows: [
              ...visible.map((s) => ({ name: s.name, color: s.color, value: s.values[active] == null ? <span className="font-normal italic">{t.noData}</span> : fmt(s.values[active]!) })),
              // stacked: the top edge is the total, so it is written out too
              ...(stack && visible.length > 1 && visible.some((s) => s.values[active] != null) ? [{ name: shared.total, color: 'transparent', value: fmt(tops[tops.length - 1][active]!) }] : []),
            ],
          }
        : null;
    const mark = (shape: (typeof all)[number]['shape'], cx: number, cy: number, r: number, c: string, key: string | number) => (
      <path key={key} d={markerPath(shape, cx, cy, r)} style={{ fill: c }} strokeWidth={2} className={dot} />
    );

    return (
      <>
        <svg width={width} height={height} className="block" aria-hidden="true">
          <Axes layout={layout} categories={categories} xAt={xAt} xLabel={xLabel} />
          {tip && <line x1={tip.x} x2={tip.x} y1={top} y2={top + plotH} className="stroke-ink/30 dark:stroke-ink-dark/30" strokeWidth={1} />}
          <PlotClip id={clipId} width={width} top={top} plotH={plotH} />
          <g clipPath={`url(#${clipId})`}>
            {visible.map((s, j) => {
              const ys = tops[j];
              // stacked lines never break: a missing value sits on the series below
              const runs = stack ? [ys.map((_, i) => i)] : segmentsOf(s.values);
              return runs.map((run) => {
                const pts = run.map((i): [number, number] => [xAt(i), py(ys[i]!)]);
                const d = linePath(pts, smooth);
                let areaD: string | null = null;
                if (area && fillable && pts.length > 1) {
                  const base: [number, number][] = stack && j > 0 ? run.map((i): [number, number] => [xAt(i), py(tops[j - 1][i]!)]).reverse() : [[pts[pts.length - 1][0], zero], [pts[0][0], zero]];
                  areaD = `${d}L${linePath(base, smooth && stack && j > 0).slice(1)}Z`;
                }
                return (
                  <g key={`${s.name}-${run[0]}`}>
                    {areaD && <path d={areaD} style={{ fill: s.color }} fillOpacity={fill} />}
                    <path
                      d={d}
                      fill="none"
                      style={{ stroke: s.color }}
                      strokeWidth={2}
                      strokeLinejoin="round"
                      strokeLinecap={s.dash ? 'butt' : 'round'}
                      strokeDasharray={s.dash}
                      data-dash={s.dash}
                    />
                    {(point || pts.length === 1) && run.map((i, p) => (s.values[i] == null ? null : mark(s.shape, pts[p][0], pts[p][1], 4, s.color, p)))}
                    {/* stacked: a missing value sits on the series below; a hollow ring says there is no data */}
                    {stack &&
                      run.map((i, p) =>
                        s.values[i] != null ? null : (
                          <circle
                            key={`gap${p}`}
                            cx={pts[p][0]}
                            cy={pts[p][1]}
                            r={4}
                            strokeWidth={2}
                            style={{ stroke: s.color }}
                            className="fill-surface dark:fill-surface-dark"
                            data-missing=""
                          />
                        )
                      )}
                  </g>
                );
              });
            })}
            {tip &&
              active != null &&
              visible.map((s, j) =>
                s.values[active] == null ? null : mark(s.shape, tip.x, py(tops[j][active]!), 5, s.color, s.name)
              )}
          </g>
          {categories.map((_, i) => (
            <rect
              key={i}
              x={left + band * i}
              y={top}
              width={band}
              height={plotH}
              fill="transparent"
              onPointerEnter={() => setActive(i)}
              onPointerMove={(e) => setPointerY(e.clientY - e.currentTarget.ownerSVGElement!.getBoundingClientRect().top)}
            />
          ))}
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
      empty={!categories.length}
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
          setPointerY(null);
        },
        ...keyboardProps(categories.length, active, (i) => {
          setPointerY(null);
          setActive(i);
        }),
      }}
      table={
        <DataTable
          caption={ariaLabel}
          head={[x.name, ...all.map((s) => s.name)]}
          rows={categories.map((c, i) => [xLabel(c), ...all.map((s) => (s.values[i] == null ? '' : fmt(s.values[i])))])}
        />
      }
    >
      {draw}
    </ChartFrame>
  );
}
