import { useId, useMemo, useState } from 'react';
import { REFERENCE_LABEL, REFERENCE_LINE, ChartFrame, ChartPart, ChartPattern, ChartTooltip, DataTable, Legend, fieldMeta, keyboardProps, legendPosition, referenceLines, useChartLocale, useChartNumber, useHidden, useTextScale } from './ChartFrame.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { clampTo, scaleOf, valueAxis } from '@klaveriuzent/essential-ui-core/Chart/chartAxis.js';
import { colorAt, groupSeries, hbarPath, labelStep, stackSegments, textWidth, truncate, textPx } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import type { ChartBarAxisRange, ChartCommonProps, ChartField, ChartPartName, ChartReferenceLine } from './ChartFrame.tsx';
import type { ReactElement, ReactNode } from 'react';

/** Parts of a Bar chart (classNames / styles keys; data-slot="chart-<part>"). */
export type BarPart = ChartPartName;

export interface BarProps<T extends object = Record<string, unknown>> extends ChartCommonProps {
  /** Data rows. @default [] */
  data?: readonly T[];
  /** Value field (x axis) */
  xField: ChartField<T>;
  /** Category field (y axis), top to bottom in data order */
  yField: ChartField<T>;
  /** Field that splits rows into series; seriesField is accepted too */
  colorField?: ChartField<T>;
  /** Same as colorField */
  seriesField?: ChartField<T>;
  /** Stack the series; otherwise they sit side by side. @default false */
  stack?: boolean;
  /** Value at the end of each bar (or stack total). @default false */
  label?: boolean;
  /** Maximum bar thickness (px). @default 24 */
  maxBarWidth?: number;
  /** Fill each series with its own hatch pattern (also in the legend), so series differ without color. @default false */
  pattern?: boolean;
  /** Value axis range. The axis always keeps 0: min / max can only widen it; values past a set max are clipped at the edge of the plot */
  xAxis?: ChartBarAxisRange;
  /** Dashed line(s) at a fixed value, e.g. a target or a budget: { value, label, color } or a list. Also in the tooltip and the table caption */
  referenceLine?: ChartReferenceLine | readonly ChartReferenceLine[];
  /** Chart height (px); by default it grows with the number of categories */
  height?: number;
}

const GAP = 2; // surface gap between touching bars and stacked segments

/**
 * Bar chart (horizontal bars). Good for rankings and long
 * category names, e.g. spend per vendor. Categories run top to bottom in data order.
 *
 * @param {object[]} data
 * @param {string} xField          value field (x axis)
 * @param {string} yField          category field (y axis)
 * @param {string} colorField      splits rows into series (alias: seriesField); side by side unless `stack`
 * @param {boolean} stack
 * @param {boolean} label          value at the end of each bar (or each stack's total) when it fits
 * @param {number} maxBarWidth     maximum bar thickness, default 24
 * @param {number} height          default: grows with the number of categories
 * @param {string|string[]} color
 * @param {false|{position}} legend
 * @param {object} meta            { [field]: { alias, formatter } }
 * @param {object} xAxis           value axis range { min, max, nice } (named after xField, which holds the
 *                                 values). The axis always keeps 0 so bar lengths stay honest: min / max can
 *                                 only widen it and zero: false is ignored. Values past a set max are clipped.
 * @param {boolean} loading
 */
export default function Bar<T extends object = Record<string, unknown>>(props: BarProps<T>) {
  const {
  data = [],
  xField,
  yField,
  colorField,
  seriesField,
  stack = false,
  label = false,
  maxBarWidth = 24,
  pattern = false,
  height: heightProp,
  color,
  legend,
  meta,
  xAxis,
  referenceLine,
  loading = false,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabelProp,
  ...rest // id, data-* reach the root element
  } = useComponentProps('Bar', props);
  const field = colorField ?? seriesField;
  // value on x, category on y: group by the category field
  const { categories, series } = useMemo(() => groupSeries(data, yField, xField, field), [data, xField, yField, field]);
  const [hidden, toggle, showAll] = useHidden();
  const locale = useChartLocale();
  const num = useChartNumber();
  const ariaLabel = ariaLabelProp ?? locale.bar;
  const [active, setActive] = useState<number | null>(null);
  const [pointerX, setPointerX] = useState<number | null>(null);

  const value = fieldMeta(meta, xField);
  const cat = fieldMeta(meta, yField);
  const fmt = (v: number): ReactNode => (value.format ? value.format(v) : num.format(v));
  const catLabel = (c: string): string => (cat.format ? String(cat.format(c)) : c);

  const all = series.map((s, i) => ({ ...s, name: field ? s.name : value.name, color: colorAt(i, color), pattern: pattern ? i : undefined }));
  const visible = all.filter((s) => !hidden.has(s.name));
  const stacked = stack ? stackSegments(visible.map((s) => s.values)) : null;
  const plotted = stacked ? stacked.flat().flatMap((seg) => (seg ? [seg.lo, seg.hi] : [])) : visible.flatMap((s) => s.values);
  const lines = referenceLines(referenceLine, locale.target, (v) => plain(v));
  const axis = valueAxis([...plotted, ...lines.map((l) => l.value)], xAxis, { baseline: true });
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
    autoSummary = locale.summary(`${catLabel(categories[hi])} (${plain(totals[hi])})`, `${catLabel(categories[lo])} (${plain(totals[lo])})`);
  }
  const k = stack ? 1 : Math.max(1, visible.length);
  useTextScale(); // the height follows the text size
  const height = heightProp ?? Math.max(160, categories.length * Math.min(56, 16 + k * 14) + textPx(40) + lines.length * textPx(16));

  const position = all.length > 1 ? legendPosition(legend) : null;
  const legendNode = position && (
    <Legend items={all} hidden={hidden} onToggle={toggle} className={position === 'top' ? 'mb-3' : 'mt-3'} />
  );

  const draw = (width: number) => {
    const { ticks } = axis;
    const compact = Math.max(...ticks.map(Math.abs)) >= 10000;
    const tickText = (v: number): string => (value.format ? String(value.format(v)) : num.format(v, compact));
    const labelMax = Math.min(Math.max(0, ...categories.map((c) => textWidth(catLabel(c)))), width * 0.35);
    const left = Math.ceil(labelMax) + 12;
    const valueRoom = label ? Math.max(0, ...visible.flatMap((s) => s.values).concat(totals).map((v) => (v == null ? 0 : textWidth(fmt(v))))) + 8 : 0;
    const right = Math.max(12, textWidth(tickText(ticks[ticks.length - 1])) / 2 + 4, valueRoom);
    // each reference line writes its label on its own row above the bars
    const top = 4 + lines.length * textPx(16);
    const bottom = textPx(24);
    const plotW = Math.max(0, width - left - right);
    const plotH = Math.max(0, height - top - bottom);
    const px = scaleOf(axis, left, left + plotW);
    // narrow charts: label every n-th tick so the numbers never run into each other (grid lines stay)
    const tickStep = labelStep(ticks.length, plotW, Math.max(0, ...ticks.map((tk) => textWidth(tickText(tk)))));
    const zero = px(0);
    const n = categories.length;
    const band = plotH / n;
    const yAt = (i: number) => top + band * (i + 0.5);
    const t = Math.max(1, Math.min(maxBarWidth, (band * 0.7 - GAP * (k - 1)) / k));
    const groupH = t * k + GAP * (k - 1);

    const bars: ReactElement[] = [];
    const labels: { key: string | number; y: number; v: number }[] = [];
    visible.forEach((s, j) => {
      s.values.forEach((v, i) => {
        if (v == null) return;
        const by = yAt(i) - groupH / 2 + (stack ? 0 : j * (t + GAP));
        let x0: number;
        let w: number;
        let radius = 4;
        let negative = v < 0;
        if (stacked) {
          const seg = stacked[j][i];
          if (!seg) return;
          negative = seg.negative;
          x0 = px(seg.lo);
          w = px(seg.hi) - x0;
          if (!seg.outermost) radius = 0;
          if (!seg.atBaseline) {
            w -= GAP;
            if (!negative) x0 += GAP;
          }
        } else {
          x0 = negative ? px(v) : zero;
          w = Math.abs(px(v) - zero);
          if (label && (k === 1 || t >= textPx(12))) labels.push({ key: `${j}-${i}`, y: by + t / 2, v });
        }
        if (w <= 0) return;
        bars.push(
          <path
            key={`${j}-${i}`}
            d={hbarPath(x0, by, w, t, radius, negative)}
            style={{ fill: s.pattern != null ? `url(#${clipId}-p${s.pattern})` : s.color }}
            className={active != null && active !== i ? 'opacity-60 transition-opacity' : 'transition-opacity'}
          />
        );
      });
    });
    if (label && stack) totals.forEach((v, i) => v && labels.push({ key: i, y: yAt(i), v }));

    const tip =
      active != null && active < n
        ? {
            x: pointerX ?? px(clampTo(axis, Math.max(0, totals[active]))),
            y: yAt(active),
            title: catLabel(categories[active]),
            rows: [
              ...visible.filter((s) => s.values[active] != null).map((s) => ({ name: s.name, color: s.color, value: fmt(s.values[active]!) })),
              ...lines.map((l) => ({ name: l.name, color: l.color, value: l.text })),
            ],
          }
        : null;

    return (
      <>
        <svg width={width} height={height} className="block" aria-hidden="true">
          {active != null && active < n && <rect x={left} y={top + band * active} width={plotW} height={band} className="fill-ink/5 dark:fill-ink-dark/10" />}
          <ChartPart as="g" part="axis" className="text-[0.75rem]">
            {ticks.map((tk, ti) => (
              <g key={tk}>
                <line
                  x1={px(tk)}
                  x2={px(tk)}
                  y1={top}
                  y2={top + plotH}
                  className={tk === 0 ? 'stroke-ink/30 dark:stroke-ink-dark/30' : 'stroke-line dark:stroke-line-dark'}
                  strokeWidth={1}
                  shapeRendering="crispEdges"
                />
                {ti % tickStep === 0 && (
                  <text x={px(tk)} y={top + plotH + textPx(16)} textAnchor="middle" className="fill-ink/60 tabular-nums dark:fill-ink-dark/60">
                    {tickText(tk)}
                  </text>
                )}
              </g>
            ))}
            {categories.map((c, i) => (
              <text key={i} x={left - 8} y={yAt(i)} dy="0.32em" textAnchor="end" className="fill-ink/60 dark:fill-ink-dark/60">
                {truncate(catLabel(c), labelMax)}
              </text>
            ))}
          </ChartPart>
          <defs>
            <clipPath id={clipId}>
              <rect x={left - 6} y={0} width={plotW + 12} height={height} />
            </clipPath>
            {pattern && all.map((s) => <ChartPattern key={s.name} id={`${clipId}-p${s.pattern}`} kind={s.pattern ?? 0} color={s.color} />)}
          </defs>
          <g clipPath={`url(#${clipId})`}>{bars}</g>
          {lines.map((l, i) => {
            const lx = px(l.value);
            if (lx < left - 1 || lx > left + plotW + 1) return null;
            const flip = lx > left + plotW / 2;
            return (
              <g key={`ref${i}`} data-reference={l.value}>
                <line x1={lx} x2={lx} y1={i * textPx(16) + 4} y2={top + plotH} style={{ stroke: l.color }} {...REFERENCE_LINE} />
                <text x={flip ? lx - 6 : lx + 6} y={i * textPx(16) + textPx(13)} textAnchor={flip ? 'end' : 'start'} strokeWidth={3} strokeLinejoin="round" className={REFERENCE_LABEL}>
                  {truncate(l.full, flip ? lx - 6 : width - lx - 6)}
                </text>
              </g>
            );
          })}
          {/* values keep an outline when a reference line may cross them */}
          <g className={lines.length ? 'stroke-surface text-[0.75rem] [paint-order:stroke] dark:stroke-surface-dark' : 'text-[0.75rem]'} strokeWidth={lines.length ? 3 : 0} strokeLinejoin="round">
            {labels.map((l) => (
              <text
                key={l.key}
                x={l.v < 0 ? px(clampTo(axis, l.v)) - 6 : px(clampTo(axis, l.v)) + 6}
                y={l.y}
                dy="0.32em"
                textAnchor={l.v < 0 ? 'end' : 'start'}
                className="fill-ink/70 tabular-nums dark:fill-ink-dark/70"
              >
                {fmt(l.v)}
              </text>
            ))}
          </g>
          {categories.map((_, i) => (
            <rect
              key={i}
              x={0}
              y={top + band * i}
              width={width}
              height={band}
              fill="transparent"
              onPointerEnter={() => setActive(i)}
              onPointerMove={(e) => setPointerX(e.clientX - e.currentTarget.ownerSVGElement!.getBoundingClientRect().left)}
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
          setPointerX(null);
        },
        ...keyboardProps(
          categories.length,
          active,
          (i) => {
            setPointerX(null);
            setActive(i);
          },
          'vertical'
        ),
      }}
      table={
        <DataTable
          caption={caption}
          head={[cat.name, ...all.map((s) => s.name)]}
          rows={categories.map((c, i) => [catLabel(c), ...all.map((s) => (s.values[i] == null ? '' : fmt(s.values[i])))])}
        />
      }
    >
      {draw}
    </ChartFrame>
  );
}
