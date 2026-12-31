import { useEffect, useId, useMemo, useState } from 'react';
import { ChartFrame, ChartTooltip, DataTable, Legend, fieldMeta, legendPosition, useHidden } from './ChartFrame.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { arcPath, colorAt, groupSeries, midPoint, pieSlices, textWidth, textPx } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import { formatLocaleNumber } from '@klaveriuzent/essential-ui-core/Chart/chartLayouts.js';
import { foldSlices, labelInk, paletteSize, percentText } from '@klaveriuzent/essential-ui-core/Chart/chartPie.js';
import type { ChartCommonProps, ChartField, ChartPartName } from './ChartFrame.tsx';
import type { KeyboardEvent, MouseEvent, ReactNode } from 'react';

/** Parts of a Pie chart (classNames / styles keys; data-slot="chart-<part>"). */
export type PiePart = ChartPartName;

/** The slice passed to onSliceClick. */
export interface PieSliceInfo {
  /** Category, or the "Other" text for the folded slice */
  name: string;
  /** The categories behind the slice: one, or every category folded into "Other" */
  names: string[];
  value: number;
  /** Share of the slices shown, 0..1 */
  percent: number;
  /** The slice sums the smallest categories (maxSlices) */
  other: boolean;
}

export interface PieProps<T extends object = Record<string, unknown>> extends ChartCommonProps {
  /** Data rows. @default [] */
  data?: readonly T[];
  /** Value field (slice size) */
  angleField: ChartField<T>;
  /** Name field (one slice per value) */
  colorField: ChartField<T>;
  /** 0..1; above 0 makes a donut with the total in the middle. @default 0 */
  innerRadius?: number;
  /** Circle size, 0..1 of the available space. @default 1 */
  radius?: number;
  /** Donut center; default: the total, or the hovered slice. false hides it */
  statistic?: { title?: ReactNode; content?: ReactNode } | false;
  /** Percentage inside slices wide enough for it. @default true */
  label?: boolean;
  /** Chart height (px); the width follows the container. @default 300 */
  height?: number;
  /**
   * Most slices drawn: the smallest categories beyond it are summed into one "Other" slice (the table
   * still lists every category). Never more than the number of colors, so no two slices share one.
   * false draws every category. @default 6
   */
  maxSlices?: number | false;
  /** When a slice is clicked, or Enter / Space is pressed on the slice picked with the arrow keys, e.g. to open a filtered list */
  onSliceClick?: (slice: PieSliceInfo, e: MouseEvent<SVGElement> | KeyboardEvent<HTMLElement>) => void;
  /** Texts: ariaLabel, total, totalShown, other, clickHint */
  locale?: { ariaLabel?: string; total?: string; totalShown?: string; other?: string; clickHint?: string };
}

const DEFAULT_LOCALE = {
  ariaLabel: 'Pie chart',
  total: 'Total',
  totalShown: 'Total (shown)',
  other: 'Other',
  clickHint: 'Left / right arrows pick a slice, Enter opens it.',
};

/** Legend / hidden-set key of the "Other" slice (cannot clash with a category name from data). */
const OTHER = '\u0000other';


/**
 * Pie or donut chart. Best for a few parts of one whole
 * (e.g. requests per status); keep it to about 6 slices.
 *
 * @param {object[]} data
 * @param {string} angleField      value field (slice size)
 * @param {string} colorField      name field (one slice per value)
 * @param {number} innerRadius     0..1; above 0 makes a donut with the total in the middle
 * @param {number} radius          0..1 of the available space, default 1
 * @param {false|{title, content}} statistic   donut center; default: total, or the hovered slice
 * @param {boolean} label          percentage inside each slice that has room for it (default true)
 * @param {number} height          default 300
 * @param {string|string[]} color  slice colors; default: the theme palette (--color-chart-1..8)
 * @param {false|{position}} legend   'top' (default) | 'bottom'
 * @param {object} meta            { [field]: { alias, formatter } }
 * @param {boolean} loading
 */
export default function Pie<T extends object = Record<string, unknown>>(props: PieProps<T>) {
  const {
  data = [],
  angleField,
  colorField,
  innerRadius = 0,
  radius = 1,
  statistic,
  label = true,
  height = 300,
  color,
  legend,
  meta,
  loading = false,
  maxSlices = 6,
  onSliceClick,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabelProp,
  ...rest // id, data-* reach the root element
  } = useComponentProps('Pie', props);
  const locale = useComponentLocale('Pie', DEFAULT_LOCALE, localeProp);
  const { numberLocale } = useFormatLocale();
  const ariaLabel = ariaLabelProp ?? locale.ariaLabel;
  const { categories, values } = useMemo(() => {
    const g = groupSeries(data, colorField, angleField);
    return { categories: g.categories, values: g.series[0]?.values ?? [] };
  }, [data, colorField, angleField]);
  // at most maxSlices slices, and never more than there are colors (no repeated color)
  const colors = paletteSize(color);
  const cap = maxSlices === false ? Infinity : Math.min(maxSlices > 0 ? maxSlices : 6, colors);
  const fold = useMemo(() => foldSlices(values, cap), [values, cap]);
  const folded = fold.folded.length > 0;
  // what is drawn: the kept categories, then "Other"; keys index the hidden set and the legend
  const shown = folded
    ? [...fold.kept.map((i) => ({ key: categories[i], value: values[i] })), { key: OTHER, value: fold.other as number | null }]
    : categories.map((c, i) => ({ key: c, value: values[i] }));
  const tooMany = maxSlices === false && shown.filter((s) => (s.value ?? 0) > 0).length > colors;
  useEffect(() => {
    if (tooMany) console.warn(`Pie: more slices than colors (${colors}); slices repeat colors. Set maxSlices to fold the smallest into "Other".`);
  }, [tooMany, colors]);
  const negative = values.some((v) => v != null && v < 0);
  useEffect(() => {
    if (negative) console.warn('Pie: negative values have no slice and are left out of the total (the table still lists them). Use Column or Bar for them.');
  }, [negative]);
  const [hidden, toggle, showAll] = useHidden();
  const [active, setActive] = useState<number | null>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);

  const value = fieldMeta(meta, angleField);
  const name = fieldMeta(meta, colorField);
  const fmt = (v: number): ReactNode => (value.format ? value.format(v) : formatLocaleNumber(v, numberLocale));
  const pct = (r: number): string => percentText(r, numberLocale);
  const nameText = (c: string): string => (c === OTHER ? locale.other : name.format ? String(name.format(c)) : c);

  // slice.index points into `shown`
  const { total, slices } = pieSlices(shown.map((s) => (hidden.has(s.key) ? null : s.value)));
  const allTotal = values.reduce<number>((sum, v) => sum + (v != null && v > 0 ? v : 0), 0);
  const percentOf = new Map(slices.map((s) => [s.index, s.percent]));
  const items = shown.map((s, i) => ({
    name: s.key,
    label: nameText(s.key),
    color: colorAt(i, color),
    extra: percentOf.has(i) ? pct(percentOf.get(i)!) : null,
  }));
  const hintId = `pie-hint${useId().replace(/[^\w-]/g, '')}`;
  const pick = (s: (typeof slices)[number], e: MouseEvent<SVGElement> | KeyboardEvent<HTMLElement>) => {
    const { key } = shown[s.index];
    const other = key === OTHER;
    onSliceClick?.({ name: other ? locale.other : key, names: other ? fold.folded.map((i) => categories[i]) : [key], value: s.value, percent: s.percent, other }, e);
  };
  const activeSlice = slices.find((s) => s.index === active);

  const position = legendPosition(legend);
  const legendNode = position && (
    <Legend
      items={items}
      hidden={hidden}
      onToggle={toggle}
      className={position === 'top' ? 'mb-3' : 'mt-3'}
    />
  );

  const draw = (width: number) => {
    const r = Math.max(0, (Math.min(width, height) / 2 - 8) * Math.min(1, Math.max(0.1, radius)));
    const r0 = r * Math.min(0.9, Math.max(0, innerRadius));
    const cx = width / 2;
    const cy = height / 2;

    const center =
      r0 > 0 && statistic !== false
        ? {
            title: statistic?.title ?? (activeSlice ? nameText(shown[activeSlice.index].key) : hidden.size ? locale.totalShown : locale.total),
            content: statistic?.content ?? fmt(activeSlice ? activeSlice.value : total),
          }
        : null;

    return (
      <>
        <svg width={width} height={height} className="block" aria-hidden="true">
          <g transform={`translate(${cx} ${cy})`}>
            {slices.map((s) => {
              const lifted = s.index === active && slices.length > 1;
              const [dx, dy] = lifted ? midPoint(s, 6) : [0, 0];
              const fill = colorAt(s.index, color);
              const mid = (r + r0) / 2 || r * 0.6;
              const [lx, ly] = midPoint(s, r0 > 0 ? mid : r * 0.62);
              const text = pct(s.percent);
              // a label only where it fits and reaches 4.5:1 on its fill (else the legend and tooltip carry the %)
              const ink = labelInk(s.index, color);
              const room = !!ink && (s.endAngle - s.startAngle) * (r0 > 0 ? mid : r * 0.62) > textWidth(text) + 8 && r - r0 >= textPx(18);
              return (
                <g
                  key={s.index}
                  transform={`translate(${dx} ${dy})`}
                  className={onSliceClick ? 'cursor-pointer transition-transform' : 'transition-transform'}
                  onClick={onSliceClick && ((e) => pick(s, e))}
                  onPointerEnter={() => setActive(s.index)}
                  onPointerMove={(e) => {
                    const box = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
                    setPointer({ x: e.clientX - box.left, y: e.clientY - box.top });
                  }}
                >
                  <path
                    d={arcPath(0, 0, r, r0, s.startAngle, s.endAngle)}
                    fillRule="evenodd"
                    style={{ fill }}
                    strokeWidth={slices.length > 1 ? 2 : 0}
                    strokeLinejoin="round"
                    className="stroke-surface dark:stroke-surface-dark"
                  />
                  {label && room && (
                    <text x={lx} y={ly} dy="0.32em" textAnchor="middle" className={`pointer-events-none text-[0.75rem] font-medium tabular-nums ${ink.className ?? ''}`} style={ink.fill ? { fill: ink.fill } : undefined}>
                      {text}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
        {center && (
          <div
            className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center"
            style={{ left: cx, top: cy, maxWidth: r0 * 1.6 }}
          >
            <div className="max-w-full truncate text-xs text-ink/65 dark:text-ink-dark/65">{center.title}</div>
            <div className="max-w-full truncate text-xl font-semibold dark:text-ink-dark">{center.content}</div>
          </div>
        )}
        {activeSlice && (
          <ChartTooltip
            x={pointer?.x ?? cx + midPoint(activeSlice, r * 0.7)[0]}
            y={pointer?.y ?? cy + midPoint(activeSlice, r * 0.7)[1]}
            width={width}
            height={height}
            rows={[
              {
                name: `${nameText(shown[activeSlice.index].key)} · ${pct(activeSlice.percent)}`,
                color: colorAt(activeSlice.index, color),
                value: fmt(activeSlice.value),
              },
            ]}
          />
        )}
      </>
    );
  };

  const order = slices.map((s) => s.index);
  const step = (dir: number) => {
    if (!order.length) return;
    const at = order.indexOf(active ?? -1);
    setPointer(null);
    setActive(order[at < 0 ? 0 : Math.min(order.length - 1, Math.max(0, at + dir))]);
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
      empty={!categories.length || !allTotal}
      allHidden={allTotal > 0 && !slices.length}
      onShowAll={showAll}
      header={onSliceClick && <span id={hintId} hidden>{locale.clickHint}</span>}
      legend={position && { position, node: legendNode }}
      frameProps={{
        role: 'group',
        'aria-describedby': onSliceClick ? hintId : undefined,
        'aria-label': ariaLabel,
        'aria-roledescription': 'chart',
        className: 'relative rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        tabIndex: 0,
        onFocus: (e) => e.target === e.currentTarget && active == null && step(0),
        onBlur: () => setActive(null),
        onPointerLeave: () => {
          setActive(null);
          setPointer(null);
        },
        onKeyDown: (e) => {
          if (e.key === 'ArrowRight') step(1);
          else if (e.key === 'ArrowLeft') step(-1);
          else if ((e.key === 'Enter' || e.key === ' ') && onSliceClick && activeSlice) pick(activeSlice, e);
          else if ((e.key === 'Home' || e.key === 'End') && order.length) {
            setPointer(null);
            setActive(order[e.key === 'Home' ? 0 : order.length - 1]);
          } else if (e.key === 'Escape') setActive(null);
          else return;
          e.preventDefault();
        },
      }}
      table={
        <DataTable
          caption={ariaLabel}
          head={[name.name, value.name, '%']}
          rows={categories.map((c, i) => [nameText(c), values[i] == null ? '' : fmt(values[i]), allTotal && (values[i] ?? 0) > 0 ? pct(values[i]! / allTotal) : ''])}
        />
      }
    >
      {draw}
    </ChartFrame>
  );
}
