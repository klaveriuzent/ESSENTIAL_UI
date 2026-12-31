import { useId, useMemo, useState } from 'react';
import { Axes, REFERENCE_LABEL, REFERENCE_LINE, ChartFrame, ChartPattern, ChartTooltip, DataTable, Legend, PlotClip, cartesianLayout, fieldMeta, keyboardProps, legendPosition, referenceLines, useChartLocale, useChartNumber, useHidden } from './ChartFrame.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { clampTo, valueAxis } from '@klaveriuzent/essential-ui-core/Chart/chartAxis.js';
import { barPath, colorAt, groupSeries, stackSegments, textWidth, truncate, textPx } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import type { ChartBarAxisRange, ChartCommonProps, ChartField, ChartPartName, ChartReferenceLine } from './ChartFrame.tsx';
import type { ReactElement, ReactNode } from 'react';

/** Parts of a Column chart (classNames / styles keys; data-slot="chart-<part>"). */
export type ColumnPart = ChartPartName;

/** Props of the Column chart (ColumnProps is the EditableGrid column). */
export interface ColumnChartProps<T extends object = Record<string, unknown>> extends ChartCommonProps {
  /** Data rows. @default [] */
  data?: readonly T[];
  /** Category field (x axis) */
  xField: ChartField<T>;
  /** Value field (y axis) */
  yField: ChartField<T>;
  /** Field that splits rows into series; seriesField is accepted too */
  colorField?: ChartField<T>;
  /** Same as colorField */
  seriesField?: ChartField<T>;
  /** Stack the series; otherwise they sit side by side. @default false */
  stack?: boolean;
  /** Value above each column (or stack total) when it fits. @default false */
  label?: boolean;
  /** Maximum column width (px). @default 24 */
  maxColumnWidth?: number;
  /** Fill each series with its own hatch pattern (also in the legend), so series differ without color. @default false */
  pattern?: boolean;
  /** Value axis range. The axis always keeps 0: min / max can only widen it; values past a set max are clipped at the edge of the plot */
  yAxis?: ChartBarAxisRange;
  /** Dashed line(s) at a fixed value, e.g. a target or a budget: { value, label, color } or a list. Also in the tooltip and the table caption */
  referenceLine?: ChartReferenceLine | readonly ChartReferenceLine[];
  /** Chart height (px); the width follows the container. @default 300 */
  height?: number;
}

const GAP = 2; // surface gap between touching columns and stacked segments

/**
 * Column chart (vertical bars).
 *
 * @param {object[]} data
 * @param {string} xField          category field (x axis)
 * @param {string} yField          value field (y axis)
 * @param {string} colorField      splits rows into series (alias: seriesField); side by side unless `stack`
 * @param {boolean} stack          stack the series on top of each other
 * @param {number} height          default 300 (the width follows the container)
 * @param {string|string[]} color  series colors; default: the theme palette (--color-chart-1..8)
 * @param {false|{position}} legend   'top' (default) | 'bottom'; shown for 2+ series
 * @param {boolean} label          value above each column (or each stack's total) when it fits
 * @param {object} meta            { [field]: { alias, formatter } }: display name and number format
 * @param {object} yAxis           value axis range { min, max, nice }. The axis always keeps 0 so column
 *                                 lengths stay honest: min / max can only widen it (min <= 0 <= max) and
 *                                 zero: false is ignored. Values past a set max are clipped at the plot edge.
 * @param {number} maxColumnWidth  default 24
 * @param {boolean} loading
 */
export default function Column<T extends object = Record<string, unknown>>(props: ColumnChartProps<T>) {
  const {
  data = [],
  xField,
  yField,
  colorField,
  seriesField,
  stack = false,
  height = 300,
  color,
  legend,
  label = false,
  meta,
  yAxis,
  referenceLine,
  maxColumnWidth = 24,
  pattern = false,
  loading = false,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabelProp,
  ...rest // id, data-* reach the root element
  } = useComponentProps('Column', props);
  const field = colorField ?? seriesField;
  const { categories, series } = useMemo(() => groupSeries(data, xField, yField, field), [data, xField, yField, field]);
  const [hidden, toggle, showAll] = useHidden();
  const locale = useChartLocale();
  const num = useChartNumber();
  const ariaLabel = ariaLabelProp ?? locale.column;
  const [active, setActive] = useState<number | null>(null);
  const [pointerY, setPointerY] = useState<number | null>(null);

  const y = fieldMeta(meta, yField);
  const x = fieldMeta(meta, xField);
  const fmt = (v: number): ReactNode => (y.format ? y.format(v) : num.format(v));
  const xLabel = (c: string): string => (x.format ? String(x.format(c)) : c);

  const all = series.map((s, i) => ({ ...s, name: field ? s.name : y.name, color: colorAt(i, color), pattern: pattern ? i : undefined }));
  const visible = all.filter((s) => !hidden.has(s.name));
  const stacked = stack ? stackSegments(visible.map((s) => s.values)) : null;
  const plotted = stacked ? stacked.flat().flatMap((seg) => (seg ? [seg.lo, seg.hi] : [])) : visible.flatMap((s) => s.values);
  const lines = referenceLines(referenceLine, locale.target, (v) => plain(v));
  const axis = valueAxis([...plotted, ...lines.map((l) => l.value)], yAxis, { baseline: true });
  const clipId = `chart-clip${useId().replace(/[^\w-]/g, '')}`;
  const totals = categories.map((_, i) => visible.reduce((sum, s) => sum + (s.values[i] ?? 0), 0));

  const caption = lines.length ? `${ariaLabel} (${lines.map((l) => l.full).join(', ')})` : ariaLabel;

  // one sentence for screen readers: highest and lowest category (total of the visible series)
  function plain(v: number): string {
    const t = fmt(v);
    return typeof t === 'string' || typeof t === 'number' ? String(t) : num.format(v);
  }
  let autoSummary: string | undefined;
  if (categories.length > 1 && visible.length) {
    let hi = 0;
    let lo = 0;
    totals.forEach((t, i) => {
      if (t > totals[hi]) hi = i;
      if (t < totals[lo]) lo = i;
    });
    autoSummary = locale.summary(`${xLabel(categories[hi])} (${plain(totals[hi])})`, `${xLabel(categories[lo])} (${plain(totals[lo])})`);
  }

  const position = all.length > 1 ? legendPosition(legend) : null;
  const legendNode = position && (
    <Legend items={all} hidden={hidden} onToggle={toggle} className={position === 'top' ? 'mb-3' : 'mt-3'} />
  );

  const draw = (width: number) => {
    const layout = cartesianLayout({ width, height, axis, categories, format: y.format, xLabel, locale: num.numberLocale });
    const { left, top, plotH, plotW, y: py } = layout;
    const n = categories.length;
    const band = plotW / n;
    const xAt = (i: number) => left + band * (i + 0.5);
    const k = stack ? 1 : Math.max(1, visible.length);
    const w = Math.max(1, Math.min(maxColumnWidth, (band * 0.7 - GAP * (k - 1)) / k));
    const groupW = w * k + GAP * (k - 1);
    const zero = py(0);

    const bars: ReactElement[] = [];
    visible.forEach((s, j) => {
      s.values.forEach((v, i) => {
        if (v == null) return;
        const bx = xAt(i) - groupW / 2 + (stack ? 0 : j * (w + GAP));
        let top0: number;
        let h: number;
        let radius = 4;
        let negative = v < 0;
        if (stacked) {
          const seg = stacked[j][i];
          if (!seg) return;
          negative = seg.negative;
          top0 = py(seg.hi);
          h = py(seg.lo) - top0;
          if (!seg.outermost) radius = 0;
          if (!seg.atBaseline) {
            h -= GAP;
            if (negative) top0 += GAP;
          }
        } else {
          top0 = negative ? zero : py(v);
          h = Math.abs(py(v) - zero);
        }
        if (h <= 0) return;
        bars.push(
          <path
            key={`${j}-${i}`}
            d={barPath(bx, top0, w, h, radius, negative)}
            style={{ fill: s.pattern != null ? `url(#${clipId}-p${s.pattern})` : s.color }}
            className={active != null && active !== i ? 'opacity-60 transition-opacity' : 'transition-opacity'}
          />
        );
      });
    });

    const labels: { key: string | number; x: number; v: number }[] = [];
    if (label) {
      if (stack) {
        totals.forEach((t, i) => {
          if (!t || textWidth(fmt(t)) > band - 4) return;
          labels.push({ key: i, x: xAt(i), v: t });
        });
      } else {
        visible.forEach((s, j) =>
          s.values.forEach((v, i) => {
            if (v == null || textWidth(fmt(v)) > (k > 1 ? w + GAP : band - 4)) return;
            labels.push({ key: `${j}-${i}`, x: xAt(i) - groupW / 2 + j * (w + GAP) + w / 2, v });
          })
        );
      }
    }

    const tip =
      active != null && active < n
        ? {
            x: xAt(active),
            y: pointerY ?? top + plotH / 3,
            title: xLabel(categories[active]),
            rows: [
              ...visible.filter((s) => s.values[active] != null).map((s) => ({ name: s.name, color: s.color, value: fmt(s.values[active]!) })),
              ...lines.map((l) => ({ name: l.name, color: l.color, value: l.text })),
            ],
          }
        : null;

    return (
      <>
        <svg width={width} height={height} className="block" aria-hidden="true">
          {active != null && active < n && (
            <rect x={left + band * active} y={top} width={band} height={plotH} className="fill-ink/5 dark:fill-ink-dark/10" />
          )}
          <Axes layout={layout} categories={categories} xAt={xAt} xLabel={xLabel} />
          <PlotClip id={clipId} width={width} top={top} plotH={plotH} />
          {pattern && (
            <defs>
              {all.map((s) => (
                <ChartPattern key={s.name} id={`${clipId}-p${s.pattern}`} kind={s.pattern ?? 0} color={s.color} />
              ))}
            </defs>
          )}
          <g clipPath={`url(#${clipId})`}>{bars}</g>
          {lines.map((l, i) => {
            const ly = py(l.value);
            if (ly < top - 1 || ly > top + plotH + 1) return null;
            // labels take turns at the right and left end, so two close lines do not write over each other
            const end = i % 2 === 0;
            return (
              <g key={`ref${i}`} data-reference={l.value}>
                <line x1={left} x2={left + plotW} y1={ly} y2={ly} style={{ stroke: l.color }} {...REFERENCE_LINE} />
                <text x={end ? left + plotW : left + 4} y={ly < top + textPx(14) ? ly + textPx(14) : ly - 5} textAnchor={end ? 'end' : 'start'} strokeWidth={3} strokeLinejoin="round" className={REFERENCE_LABEL}>
                  {truncate(l.full, plotW)}
                </text>
              </g>
            );
          })}
          {/* values keep an outline when a reference line may cross them */}
          <g className={lines.length ? 'stroke-surface text-[0.75rem] [paint-order:stroke] dark:stroke-surface-dark' : 'text-[0.75rem]'} strokeWidth={lines.length ? 3 : 0} strokeLinejoin="round">
            {labels.map((l) => (
              <text key={l.key} x={l.x} y={l.v < 0 ? Math.min(top + plotH - 4, py(clampTo(axis, l.v)) + textPx(14)) : Math.max(top, py(clampTo(axis, l.v)) - 6)} textAnchor="middle" className="fill-ink/70 tabular-nums dark:fill-ink-dark/70">
                {fmt(l.v)}
              </text>
            ))}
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
      autoSummary={autoSummary}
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
          caption={caption}
          head={[x.name, ...all.map((s) => s.name)]}
          rows={categories.map((c, i) => [xLabel(c), ...all.map((s) => (s.values[i] == null ? '' : fmt(s.values[i])))])}
        />
      }
    >
      {draw}
    </ChartFrame>
  );
}
