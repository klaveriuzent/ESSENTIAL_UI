import { useId, useMemo, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { ChartFrame, ChartPart, ChartTooltip, DataTable, PlotClip, fieldMeta, keyboardProps, useChartLocale, useHidden } from './ChartFrame.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { alignedAxis, axisOptions, scaleOf, valueAxis } from '@klaveriuzent/essential-ui-core/Chart/chartAxis.js';
import { formatLocaleNumber } from '@klaveriuzent/essential-ui-core/Chart/chartLayouts.js';
import { barPath, colorAt, groupSeries, labelStep, linePath, textWidth, textPx } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import type { ChartAxisRange, ChartBarAxisRange, ChartCommonProps, ChartField, ChartPartName } from './ChartFrame.tsx';
import type { ReactNode } from 'react';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';

/** Parts of a DualAxes chart (classNames / styles keys; data-slot="chart-<part>"). */
export type DualAxesPart = ChartPartName;

export interface DualAxesProps<T extends object = Record<string, unknown>> extends Omit<ChartCommonProps, 'color' | 'legend'> {
  /** Data rows. @default [] */
  data?: readonly T[];
  /** Category field */
  xField: ChartField<T>;
  /** [column field (left axis), line field (right axis)] */
  yField: readonly [ChartField<T>, ChartField<T>];
  /** Column and line colors. @default palette slots 1 and 2 */
  color?: readonly [string, string];
  /** Curved line. @default false */
  smooth?: boolean;
  /** The legend doubles as the left / right axis captions and hides a series on click; false = captions only. @default true */
  legend?: boolean;
  /** Maximum column width (px). @default 28 */
  maxColumnWidth?: number;
  /** Axis ranges [left, right], like yField. The left (column) axis always keeps 0 and min / max only widen it; the right (line) axis takes zero: false and min / max */
  yAxis?: readonly [ChartBarAxisRange | null | undefined, ChartAxisRange | null | undefined];
  /** Chart height (px). @default 300 */
  height?: number;
  /** Texts: notFromZero */
  locale?: ComponentLocaleProp<'DualAxes'>;
}

const DEFAULT_LOCALE = {
  notFromZero: 'Axis does not start at 0',
};

/**
 * Columns on the left axis and a line on the right axis, for two related measures of a different
 * kind over the same categories (e.g. PO value in Rp and the number of POs per month). Each axis is
 * captioned with its series' swatch. When the two measures are unrelated, two charts read better.
 *
 * @param {object[]} data
 * @param {string} xField                 category field
 * @param {[string, string]} yField       [column field (left axis), line field (right axis)]
 * @param {[string, string]} color        colors of the columns and the line (default: palette slots 1 and 2)
 * @param {boolean} smooth                curved line
 * @param {boolean} legend               the legend doubles as the axis captions (column series over the left
 *                                       axis, line over the right) and toggles them; false keeps the captions only
 * @param {object} meta                   { [field]: { alias, formatter } }
 * @param {[object, object]} yAxis       value axis ranges [left, right], each { min, max, zero, nice }. The left
 *                                       (column) axis always keeps 0 and can only be widened. The right (line)
 *                                       axis takes zero: false to fit its data and min / max; it shares the
 *                                       gridlines, so its top lands on the last gridline unless nice: false
 *                                       (with min and max) makes both ends exact. Line values outside are clipped.
 * @param {number} height                 default 300
 */
export default function DualAxes<T extends object = Record<string, unknown>>(props: DualAxesProps<T>) {
  const {
  data = [],
  xField,
  yField = [],
  color,
  smooth = false,
  legend,
  meta,
  yAxis,
  maxColumnWidth = 28,
  height = 300,
  loading = false,
  className,
  style,
  classNames,
  styles,
  locale: localeProp,
  'aria-label': ariaLabelProp,
  ...rest // id, data-* reach the root element
  } = useComponentProps('DualAxes', props);
  // the [] default only guards untyped callers: the type requires both fields
  const [leftField, rightField] = yField as readonly [ChartField<T>, ChartField<T>];
  const { numberLocale } = useFormatLocale();
  const t = useComponentLocale('DualAxes', DEFAULT_LOCALE, localeProp);
  const shared = useChartLocale();
  const ariaLabel = ariaLabelProp ?? shared.dualAxes;
  const left = useMemo(() => groupSeries(data, xField, leftField), [data, xField, leftField]);
  const right = useMemo(() => groupSeries(data, xField, rightField), [data, xField, rightField]);
  const categories = left.categories.length >= right.categories.length ? left.categories : right.categories;
  const leftValues = categories.map((c) => left.series[0]?.values[left.categories.indexOf(c)] ?? null);
  const rightValues = categories.map((c) => right.series[0]?.values[right.categories.indexOf(c)] ?? null);
  const [hidden, toggle, showAll] = useHidden();
  const [active, setActive] = useState<number | null>(null);
  const [pointerY, setPointerY] = useState<number | null>(null);

  const lm = fieldMeta(meta, leftField);
  const rm = fieldMeta(meta, rightField);
  const xm = fieldMeta(meta, xField);
  const xLabel = (c: string): string => (xm.format ? String(xm.format(c)) : c);
  const colLeft = colorAt(0, color);
  const colRight = colorAt(1, color);
  const fmtL = (v: number | null): ReactNode => (v == null ? '' : lm.format ? lm.format(v) : formatLocaleNumber(v, numberLocale));
  const fmtR = (v: number | null): ReactNode => (v == null ? '' : rm.format ? rm.format(v) : formatLocaleNumber(v, numberLocale));
  const showL = !hidden.has(lm.name);
  const showR = !hidden.has(rm.name);
  const position = legend !== false;
  const [leftAxis, rightAxis] = Array.isArray(yAxis) ? yAxis : [];
  const clipId = `chart-clip${useId().replace(/[^\w-]/g, '')}`;
  // columns: 0 stays on the axis and a set min / max only widens it, rounded to the shared gridlines
  const lo = axisOptions(leftAxis);
  const axisL = valueAxis([...leftValues, lo.min, lo.max], null, { baseline: true });
  const axisR = alignedAxis(rightValues, rightAxis, axisL.ticks.length);
  // a right axis without 0 exaggerates changes: the axis gets a break mark and its caption a note
  const rightCut = showR && (axisR.min > 0 || axisR.max < 0);

  const draw = (width: number) => {
    const lt = axisL.ticks;
    const rt = axisR.ticks;
    const compactL = Math.max(...lt.map(Math.abs)) >= 10000;
    const compactR = Math.max(...rt.map(Math.abs)) >= 10000;
    const tickL = (v: number): string => (lm.format ? String(lm.format(v)) : formatLocaleNumber(v, numberLocale, compactL));
    const tickR = (v: number): string => (rm.format ? String(rm.format(v)) : formatLocaleNumber(v, numberLocale, compactR));
    const padL = Math.ceil(Math.max(...lt.map((t) => textWidth(tickL(t))))) + 12;
    const padR = Math.ceil(Math.max(...rt.map((t) => textWidth(tickR(t))))) + 12;
    const top = textPx(10);
    const bottom = textPx(28);
    const plotW = Math.max(0, width - padL - padR);
    const plotH = Math.max(0, height - top - bottom);
    const pyL = scaleOf(axisL, top + plotH, top);
    const pyR = scaleOf(axisR, top + plotH, top);
    const n = categories.length;
    const band = plotW / n;
    const xAt = (i: number) => padL + band * (i + 0.5);
    const w = Math.max(2, Math.min(maxColumnWidth, band * 0.6));
    const step = labelStep(n, plotW, Math.max(0, ...categories.map((c) => textWidth(xLabel(c)))));
    const pts = rightValues.map((v, i): [number, number] | null => (v == null ? null : [xAt(i), pyR(v)]));
    const runs: [number, number][][] = [];
    let run: [number, number][] | null = null;
    pts.forEach((p) => {
      if (!p) run = null;
      else {
        if (!run) runs.push((run = []));
        run.push(p);
      }
    });

    const tip =
      active != null && active < n
        ? {
            x: xAt(active),
            y: pointerY ?? top + plotH / 3,
            title: xLabel(categories[active]),
            rows: [
              ...(showL && leftValues[active] != null ? [{ name: lm.name, color: colLeft, value: fmtL(leftValues[active]) }] : []),
              ...(showR && rightValues[active] != null ? [{ name: rm.name, color: colRight, value: fmtR(rightValues[active]) }] : []),
            ],
          }
        : null;

    return (
      <>
        <svg width={width} height={height} className="block" aria-hidden="true">
          {active != null && active < n && <rect x={padL + band * active} y={top} width={band} height={plotH} className="fill-ink/5 dark:fill-ink-dark/10" />}
          <ChartPart as="g" part="axis" className="text-[0.75rem]">
            {lt.map((t, k) => (
              <g key={k}>
                <line
                  x1={padL}
                  x2={padL + plotW}
                  y1={pyL(t)}
                  y2={pyL(t)}
                  strokeWidth={1}
                  shapeRendering="crispEdges"
                  className={t === 0 ? 'stroke-ink/30 dark:stroke-ink-dark/30' : 'stroke-line dark:stroke-line-dark'}
                />
                {showL && (
                  <text x={padL - 8} y={pyL(t)} dy="0.32em" textAnchor="end" className="fill-ink/60 tabular-nums dark:fill-ink-dark/60">
                    {tickL(t)}
                  </text>
                )}
                {showR && (
                  <text x={padL + plotW + 8} y={pyL(t)} dy="0.32em" className="fill-ink/60 tabular-nums dark:fill-ink-dark/60">
                    {tickR(rt[k])}
                  </text>
                )}
              </g>
            ))}
            {categories.map((c, i) =>
              i % step ? null : (
                <text key={c} x={xAt(i)} y={top + plotH + textPx(18)} textAnchor="middle" className="fill-ink/60 dark:fill-ink-dark/60">
                  {xLabel(c)}
                </text>
              )
            )}
            {/* each axis line in its series' color ties the numbers to the series, even when the captions wrap */}
            {showL && <line x1={padL} x2={padL} y1={top} y2={top + plotH} strokeWidth={2} style={{ stroke: colLeft }} data-axis="left" />}
            {showR && <line x1={padL + plotW} x2={padL + plotW} y1={top} y2={top + plotH} strokeWidth={2} style={{ stroke: colRight }} data-axis="right" />}
            {rightCut && (
              <path
                d={`M${padL + plotW - 5} ${top + plotH - 10}l10 -4M${padL + plotW - 5} ${top + plotH - 5}l10 -4`}
                strokeWidth={2}
                className="stroke-ink/70 dark:stroke-ink-dark/70"
                data-axis-break=""
              />
            )}
          </ChartPart>
          {showL &&
            leftValues.map((v, i) => {
              if (v == null) return null;
              const zero = pyL(0);
              const neg = v < 0;
              const y0 = neg ? zero : pyL(v);
              const h = Math.abs(pyL(v) - zero);
              if (h <= 0) return null;
              return (
                <path
                  key={i}
                  d={barPath(xAt(i) - w / 2, y0, w, h, 4, neg)}
                  style={{ fill: colLeft }}
                  className={cx('transition-opacity', active != null && active !== i && 'opacity-60')}
                />
              );
            })}
          <PlotClip id={clipId} width={width} top={top} plotH={plotH} />
          {showR && (
            <g clipPath={`url(#${clipId})`}>
              {runs.map((r, k) => (
                <path key={k} d={linePath(r, smooth)} fill="none" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" style={{ stroke: colRight }} />
              ))}
              {pts.map((p, i) =>
                p ? (
                  <circle key={i} cx={p[0]} cy={p[1]} r={active === i ? 5 : 3.5} strokeWidth={2} style={{ fill: colRight }} className="stroke-surface dark:stroke-surface-dark" />
                ) : null
              )}
            </g>
          )}
          {categories.map((_, i) => (
            <rect
              key={`h${i}`}
              x={padL + band * i}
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

  // the legend doubles as the axis captions: the column series over the left axis, the line over the right
  const item = (name: string, swatch: ReactNode, end = false) => {
    const off = hidden.has(name);
    const note = end && rightCut && (
      <span className="block text-ink/65 dark:text-ink-dark/65" data-axis-note="">
        {t.notFromZero}
      </span>
    );
    if (!position)
      return (
        <ChartPart as="li" part="legend-item" key={name} className={cx('px-0.5 text-ink/70 dark:text-ink-dark/70', end && 'text-right')}>
          <span className={cx('inline-flex items-center gap-1.5', end && 'flex-row-reverse')}>
            {swatch}
            {name}
          </span>
          {note}
        </ChartPart>
      );
    return (
      <ChartPart as="li" part="legend-item" key={name} className={cx(end && 'text-right')}>
        <button
          type="button"
          aria-pressed={!off}
          onClick={() => toggle(name)}
          className={cx(
            'inline-flex min-h-6 items-center gap-1.5 rounded px-0.5 pointer-coarse:min-h-11 text-left text-ink/70 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary dark:text-ink-dark/70 dark:hover:text-ink-dark',
            end && 'flex-row-reverse text-right',
            off && 'opacity-40'
          )}
        >
          {swatch}
          <span className={cx(off && 'line-through')}>{name}</span>
        </button>
        {note}
      </ChartPart>
    );
  };
  // two fixed columns: the left caption stays over the left axis and the right one over the right axis,
  // also on a narrow screen (a long name wraps inside its own column instead of moving the other one)
  const legendNode = (
    <ChartPart as="ul" part="legend" className="mb-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
      {item(`${lm.name}`, <span aria-hidden="true" className="size-2.5 shrink-0 rounded-sm" style={{ background: colLeft }} />)}
      {item(`${rm.name}`, <span aria-hidden="true" className="h-0.5 w-3 shrink-0 rounded-full" style={{ background: colRight }} />, true)}
    </ChartPart>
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
      empty={!categories.length}
      allHidden={!showL && !showR}
      onShowAll={showAll}
      legend={{ position: 'top', node: legendNode }}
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
      table={<DataTable caption={ariaLabel} head={[xm.name, lm.name, rm.name]} rows={categories.map((c, i) => [xLabel(c), fmtL(leftValues[i]), fmtR(rightValues[i])])} />}
    >
      {draw}
    </ChartFrame>
  );
}
