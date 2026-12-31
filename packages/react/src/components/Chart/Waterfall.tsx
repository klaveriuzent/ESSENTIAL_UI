import { useMemo, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { Axes, ChartFrame, ChartPart, ChartTooltip, DataTable, cartesianLayout, fieldMeta, keyboardProps, useChartLocale } from './ChartFrame.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { formatLocaleNumber, waterfallBars, waterfallDomain } from '@klaveriuzent/essential-ui-core/Chart/chartLayouts.js';
import { barPath, textWidth, textPx } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import type { ChartCommonProps, ChartField, ChartPartName } from './ChartFrame.tsx';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { WaterfallBar } from '@klaveriuzent/essential-ui-core/Chart/chartLayouts.js';
import type { ReactNode } from 'react';

/** Parts of a Waterfall chart (classNames / styles keys; data-slot="chart-<part>"). */
export type WaterfallPart = ChartPartName;

/** CSS colors of the increase, decrease and total bars. */
export interface WaterfallColors {
  /** Increases. @default blue */
  rising?: string;
  /** Decreases. @default red */
  falling?: string;
  /** Totals and subtotals. @default grey */
  total?: string;
}

export interface WaterfallProps<T extends object = Record<string, unknown>> extends Omit<ChartCommonProps, 'color' | 'legend'> {
  /** Data rows, in order. @default [] */
  data?: readonly T[];
  /** Step name field */
  xField: ChartField<T>;
  /** Change field (or the amount, for a total row) */
  yField: ChartField<T>;
  /** Field holding 'total' / 'subtotal'. A total with a value starts the running sum; a total / subtotal without one shows the sum so far. @default 'type' */
  typeField?: ChartField<T> | 'type';
  /** CSS colors instead of blue (up) / red (down) / grey (total) */
  color?: WaterfallColors;
  /** Value above / below each bar when it fits; a bar without room gets a small ▲ / ▼ instead. @default true */
  label?: boolean;
  /** Maximum bar width (px). @default 40 */
  maxColumnWidth?: number;
  /** Chart height (px). @default 300 */
  height?: number;
  /** Texts: increase, decrease, total, runningTotal */
  locale?: ComponentLocaleProp<'Waterfall'>;
}

type Kind = WaterfallBar['kind'];

const DEFAULT_LOCALE = {
  increase: 'Increase',
  decrease: 'Decrease',
  total: 'Total',
  runningTotal: 'Running total',
  summary: (from: string, to: string, change: string) => `From ${from} to ${to} (${change})`,
};

// increase / decrease are the two poles of one scale (blue and red), totals are neutral grey
const KIND_CLASS: Record<Kind, string> = {
  rise: 'fill-[var(--color-chart-1)]',
  fall: 'fill-[var(--color-chart-8)]',
  total: 'fill-secondary dark:fill-secondary-light',
};
const KIND_BG: Record<Kind, string> = {
  rise: 'bg-[var(--color-chart-1)]',
  fall: 'bg-[var(--color-chart-8)]',
  total: 'bg-secondary dark:bg-secondary-light',
};

/**
 * Waterfall: how a starting amount becomes an end amount through increases and decreases, e.g.
 * budget → price changes, negotiation savings, exchange rate → realization.
 *
 * @param {object[]} data          rows in order
 * @param {string} xField          step name field
 * @param {string} yField          change (or, for a total row, its amount) field
 * @param {string} typeField       field holding 'total' | 'subtotal' for total rows (default 'type').
 *                                 A total with a value starts the running sum there; a total / subtotal
 *                                 without one shows the running sum so far.
 * @param {{rising?, falling?, total?}} color   CSS colors instead of blue / red / grey
 * @param {boolean} label          value above (or below) each bar when it fits (default true)
 * @param {object} meta            { [field]: { alias, formatter } }
 * @param {number} height          default 300
 */
export default function Waterfall<T extends object = Record<string, unknown>>(props: WaterfallProps<T>) {
  const {
  data = [],
  xField,
  yField,
  typeField = 'type',
  color,
  label = true,
  meta,
  maxColumnWidth = 40,
  height = 300,
  loading = false,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabelProp,
  ...rest // id, data-* reach the root element
  } = useComponentProps('Waterfall', props);
  const locale = useComponentLocale('Waterfall', DEFAULT_LOCALE, localeProp);
  const shared = useChartLocale();
  const ariaLabel = ariaLabelProp ?? shared.waterfall;
  const { numberLocale } = useFormatLocale();
  const bars = useMemo(() => waterfallBars(data, xField, yField, typeField), [data, xField, yField, typeField]);
  const [active, setActive] = useState<number | null>(null);
  const [pointerY, setPointerY] = useState<number | null>(null);

  const y = fieldMeta(meta, yField);
  const x = fieldMeta(meta, xField);
  const fmt = (v: number): ReactNode => (y.format ? y.format(v) : formatLocaleNumber(v, numberLocale));
  const signed = (v: number): ReactNode => (v > 0 ? `+${fmt(v)}` : v < 0 ? `−${fmt(-v)}` : fmt(0));
  const categories = bars.map((b) => b.name);
  const domain = waterfallDomain(bars);
  const custom: Record<Kind, string | undefined> = { rise: color?.rising, fall: color?.falling, total: color?.total };
  const kindName: Record<Kind, string> = { rise: locale.increase, fall: locale.decrease, total: locale.total };
  // the text summary: where it starts, where it ends and the change between
  const first = bars[0];
  const last = bars[bars.length - 1];
  const from = first ? (first.kind === 'total' ? first.end : first.start) : 0;
  const summaryText = first && last ? locale.summary(String(fmt(from)), String(fmt(last.end)), String(signed(last.end - from))) : null;

  const draw = (width: number) => {
    const layout = cartesianLayout({ width, height, domain, categories, format: y.format ?? ((v: number) => formatLocaleNumber(v, numberLocale, true)) });
    const { left, top, plotH, plotW, y: py } = layout;
    const n = bars.length;
    const band = plotW / n;
    const xAt = (i: number) => left + band * (i + 0.5);
    const w = Math.max(2, Math.min(maxColumnWidth, band * 0.62));

    const tip =
      active != null && active < n
        ? {
            x: xAt(active),
            y: pointerY ?? top + plotH / 3,
            title: bars[active].name,
            rows: [
              {
                name: kindName[bars[active].kind],
                color: custom[bars[active].kind] ?? (bars[active].kind === 'rise' ? 'var(--color-chart-1)' : bars[active].kind === 'fall' ? 'var(--color-chart-8)' : 'var(--color-secondary)'),
                value: bars[active].kind === 'total' ? fmt(bars[active].value) : signed(bars[active].value),
              },
              ...(bars[active].kind === 'total' ? [] : [{ name: locale.runningTotal, color: 'transparent', value: fmt(bars[active].end) }]),
            ],
          }
        : null;

    return (
      <>
        <svg width={width} height={height} className="block" aria-hidden="true">
          {active != null && active < n && <rect x={left + band * active} y={top} width={band} height={plotH} className="fill-ink/5 dark:fill-ink-dark/10" />}
          <Axes layout={layout} categories={categories} xAt={xAt} />
          {/* connectors: the running level carried from one bar to the next */}
          {bars.slice(0, -1).map((b, i) => (
            <line
              key={`l${i}`}
              x1={xAt(i) + w / 2}
              x2={xAt(i + 1) - w / 2}
              y1={py(b.end)}
              y2={py(b.end)}
              strokeDasharray="3 3"
              strokeWidth={1}
              shapeRendering="crispEdges"
              className="stroke-ink/40 dark:stroke-ink-dark/40"
            />
          ))}
          {bars.map((b, i) => {
            const lo = Math.min(b.start, b.end);
            const hi = Math.max(b.start, b.end);
            const y0 = py(hi);
            const h = Math.max(1, py(lo) - y0);
            // the value end is rounded: top for increases and positive totals, bottom for decreases
            const negative = b.kind === 'fall' || (b.kind === 'total' && b.end < 0);
            return (
              <path
                key={i}
                d={barPath(xAt(i) - w / 2, y0, w, h, 4, negative)}
                className={cx(!custom[b.kind] && KIND_CLASS[b.kind], active != null && active !== i && 'opacity-60', 'transition-opacity motion-reduce:transition-none')}
                style={custom[b.kind] ? { fill: custom[b.kind] } : undefined}
              />
            );
          })}
          {label && (
            <g className="text-[0.75rem]">
              {bars.map((b, i) => {
                const text = b.kind === 'total' ? fmt(b.value) : signed(b.value);
                const below = b.kind === 'fall' || (b.kind === 'total' && b.end < 0);
                if (textWidth(text) > band - 2) {
                  // no room for the value: a small triangle tells up from down without the color
                  if (b.kind === 'total') return null;
                  const cx0 = xAt(i);
                  const r = Math.max(2, Math.min(4, band / 2 - 1));
                  const tipY = below ? py(Math.min(b.start, b.end)) + 3 : py(Math.max(b.start, b.end)) - 3;
                  const d = below ? `M${cx0 - r},${tipY}L${cx0 + r},${tipY}L${cx0},${tipY + r * 1.5}Z` : `M${cx0 - r},${tipY}L${cx0 + r},${tipY}L${cx0},${tipY - r * 1.5}Z`;
                  return <path key={i} d={d} data-mark={b.kind} className="fill-ink/70 dark:fill-ink-dark/70" />;
                }
                const yy = below ? py(Math.min(b.start, b.end)) + textPx(14) : py(Math.max(b.start, b.end)) - 6;
                return (
                  <text key={i} x={xAt(i)} y={yy} textAnchor="middle" className={cx('tabular-nums', b.kind === 'total' ? 'fill-ink font-semibold dark:fill-ink-dark' : 'fill-ink/70 dark:fill-ink-dark/70')}>
                    {text}
                  </text>
                );
              })}
            </g>
          )}
          {bars.map((_, i) => (
            <rect
              key={`h${i}`}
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
        {tip && <ChartTooltip {...tip} width={width} height={height} />}
      </>
    );
  };

  const kinds = (['rise', 'fall', 'total'] as const).filter((k) => bars.some((b) => b.kind === k));
  const legendNode = (
    <ChartPart as="ul" part="legend" className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink/70 dark:text-ink-dark/70">
      {kinds.map((k) => (
        <ChartPart as="li" part="legend-item" key={k} className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className={cx('size-2.5 rounded-sm', !custom[k] && KIND_BG[k])} style={custom[k] ? { background: custom[k] } : undefined} />
          {k !== 'total' && <span aria-hidden="true">{k === 'rise' ? '▲' : '▼'}</span>}
          {kindName[k]}
        </ChartPart>
      ))}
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
      empty={!bars.length}
      legend={{ position: 'top', node: legendNode }}
      frameProps={{
        role: 'group',
        'aria-label': summaryText ? `${ariaLabel}: ${summaryText}` : ariaLabel,
        'aria-roledescription': 'chart',
        className: 'relative rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        onPointerLeave: () => {
          setActive(null);
          setPointerY(null);
        },
        ...keyboardProps(bars.length, active, (i) => {
          setPointerY(null);
          setActive(i);
        }),
      }}
      table={
        <DataTable
          caption={ariaLabel}
          head={[x.name, y.name, locale.runningTotal]}
          rows={bars.map((b) => [b.name, b.kind === 'total' ? fmt(b.value) : signed(b.value), fmt(b.end)])}
        />
      }
    >
      {draw}
    </ChartFrame>
  );
}
