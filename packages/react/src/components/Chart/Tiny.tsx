import { useId, useState } from 'react';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { useWidth } from './ChartFrame.tsx';
import { axisOptions } from '@klaveriuzent/essential-ui-core/Chart/chartAxis.js';
import { barPath, colorAt, formatNumber, linePath, toNumber } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { FunctionComponent, HTMLAttributes, PointerEvent, ReactNode } from 'react';

/** Parts of a tiny chart (classNames / styles keys; data-slot="chart-<part>"). */
export type TinyPart = 'root' | 'tooltip';

export interface TinyChartProps extends Omit<HTMLAttributes<HTMLDivElement>, 'color' | 'className' | 'style' | 'children'>, PartProps<TinyPart> {
  /** Values in order; null leaves a gap. @default [] */
  data?: readonly (number | null | undefined)[];
  /** Height (px); the width follows the container. @default 48 */
  height?: number;
  /** Color; default: the first chart color */
  color?: string;
  /** Line / Area: curved line. @default false */
  smooth?: boolean;
  /** Value on hover; formatter sets its format, false hides it */
  tooltip?: { formatter?: (value: number) => ReactNode } | false;
  /** Fixed value range, e.g. { min: 0, max: 100 } so several tiles share one scale. Without it Line / Area fit their data; Column always keeps 0. Values outside the range are clipped */
  yAxis?: { min?: number; max?: number };
  /** Name for screen readers; default: the chart type and the last value */
  'aria-label'?: string;
}

const PAD = 4; // room for the end dot and its ring

/**
 * Shared body of the tiny charts: a small chart without axes or legend for a Card or table cell
 * (Tiny.Line / Tiny.Area / Tiny.Column). Hover or arrow keys show one value.
 */
function TinyChart({
  type,
  data = [],
  height = 48,
  color,
  smooth = false,
  tooltip,
  yAxis,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabel,
  ...rest
}: TinyChartProps & { type: 'line' | 'area' | 'column' }) {
  const slot = slots('chart', { className, style, classNames, styles });
  const [ref, width] = useWidth();
  const [active, setActive] = useState<number | null>(null);
  const clipId = `chart-clip${useId().replace(/[^\w-]/g, '')}`;
  const values = (Array.isArray(data) ? data : []).map(toNumber);
  const nums = values.filter((v) => v != null);
  const fill = colorAt(0, color);
  const fmt = (v: number): ReactNode => (tooltip && typeof tooltip.formatter === 'function' ? tooltip.formatter(v) : formatNumber(v));
  const n = values.length;
  const label = ariaLabel ?? `${type === 'column' ? 'Column' : 'Line'} trend${nums.length ? `, last value ${fmt(nums[nums.length - 1])}` : ''}`;

  let body: ReactNode = null;
  let at: ((i: number) => [number, number]) | null = null;
  if (width > 0 && nums.length) {
    // lines show the shape (min..max); columns start at 0 so their lengths stay honest
    // a set yAxis min / max fixes that end (columns keep 0 on the axis); values outside are clipped
    const ax = axisOptions(yAxis);
    let lo = type === 'column' ? Math.min(0, ...nums) : Math.min(...nums);
    let hi = type === 'column' ? Math.max(0, ...nums) : Math.max(...nums);
    if (ax.min != null) lo = type === 'column' ? Math.min(0, ax.min) : ax.min;
    if (ax.max != null) hi = type === 'column' ? Math.max(0, ax.max) : ax.max;
    if (lo > hi) [lo, hi] = [hi, lo];
    const y = (v: number) => PAD + (height - 2 * PAD) * (hi === lo ? 0.5 : 1 - (v - lo) / (hi - lo));
    if (type === 'column') {
      const band = width / n;
      const w = Math.max(1, Math.min(band - 2, band * 0.7));
      const zero = y(0);
      at = (i) => [band * (i + 0.5), values[i] == null ? zero : y(values[i]!)];
      body = values.map((v, i) =>
        v == null || v === 0 ? null : (
          <path
            key={i}
            d={barPath(band * (i + 0.5) - w / 2, v < 0 ? zero : y(v), w, Math.abs(y(v) - zero), 2, v < 0)}
            style={{ fill }}
            className={active != null && active !== i ? 'opacity-60' : undefined}
          />
        )
      );
    } else {
      const x = (i: number) => (n === 1 ? width / 2 : PAD + ((width - 2 * PAD) * i) / (n - 1));
      at = (i) => [x(i), values[i] == null ? height / 2 : y(values[i]!)];
      const pts = values.map((v, i): [number, number] | null => (v == null ? null : [x(i), y(v)])).filter((p): p is [number, number] => Boolean(p));
      const d = linePath(pts, smooth);
      const last = pts[pts.length - 1];
      body = (
        <>
          {type === 'area' && pts.length > 1 && <path d={`${d}L${last[0]} ${height}L${pts[0][0]} ${height}Z`} style={{ fill }} fillOpacity={0.15} />}
          <path d={d} fill="none" style={{ stroke: fill }} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={last[0]} cy={last[1]} r={3} style={{ fill }} strokeWidth={2} className="stroke-surface dark:stroke-surface-dark" />
        </>
      );
    }
  }

  const pick = (e: PointerEvent<HTMLDivElement>) => {
    if (!n || !width) return;
    const box = e.currentTarget.getBoundingClientRect();
    setActive(Math.min(n - 1, Math.max(0, Math.round(((e.clientX - box.left) / box.width) * n - 0.5))));
  };
  const point = active != null && at && values[active] != null ? at(active) : null;

  return (
    <div
      {...rest}
      ref={ref}
      role="img"
      aria-label={label}
      tabIndex={n ? 0 : undefined}
      {...slot('root', 'relative rounded contain-inline-size focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary', { height })}
      onPointerMove={pick}
      onPointerLeave={() => setActive(null)}
      onBlur={() => setActive(null)}
      onKeyDown={(e) => {
        const step = ({ ArrowRight: 1, ArrowLeft: -1 } as Partial<Record<string, number>>)[e.key];
        if (!step || !n) return;
        e.preventDefault();
        setActive((a) => Math.min(n - 1, Math.max(0, (a ?? (step > 0 ? -1 : n)) + step)));
      }}
    >
      {width > 0 && (
        <svg width={width} height={height} className="block overflow-visible" aria-hidden="true">
          <defs>
            <clipPath id={clipId}>
              <rect x={-PAD} y={-PAD} width={width + PAD * 2} height={height + PAD * 2} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            {body}
            {point && type !== 'column' && <circle cx={point[0]} cy={point[1]} r={4} style={{ fill }} strokeWidth={2} className="stroke-surface dark:stroke-surface-dark" />}
          </g>
        </svg>
      )}
      {point && tooltip !== false && (
        <div
          {...slot(
            'tooltip',
            'pointer-events-none absolute bottom-full z-10 mb-1 -translate-x-1/2 rounded bg-ink px-1.5 py-0.5 text-xs font-medium whitespace-nowrap text-white tabular-nums shadow dark:bg-ink-dark dark:text-ink',
            { left: Math.min(Math.max(point[0], 16), width - 16) }
          )}
        >
          {fmt(values[active!]!) /* point is set only for a value */}
        </div>
      )}
    </div>
  );
}

/**
 * Tiny charts for Statistic cards and table cells: <Tiny.Line data={[3, 5, 4, 8]} />.
 *
 * @param {number[]} data           values in order
 * @param {number} height           default 48 (the width follows the container)
 * @param {string} color            default: the first chart color
 * @param {boolean} smooth          Line / Area: monotone curve
 * @param {false|{formatter}} tooltip   value shown on hover; false hides it
 * @param {{min, max}} yAxis        fixed value range, e.g. { min: 0, max: 100 } to compare tiles on one
 *                                  scale. Lines fit their data by default; columns always keep 0.
 * @param {string} aria-label       default: the chart type and its last value
 * @param {object} classNames / styles   class / style per part: root, tooltip (data-slot="chart-<part>")
 * Defaults can come from <ConfigProvider components={{ 'Tiny.Line': {...} }}> (also 'Tiny.Area', 'Tiny.Column').
 */
const Tiny: { Line: FunctionComponent<TinyChartProps>; Area: FunctionComponent<TinyChartProps>; Column: FunctionComponent<TinyChartProps> } = {
  Line: (props) => <TinyChart {...useComponentProps('Tiny.Line', props)} type="line" />,
  Area: (props) => <TinyChart {...useComponentProps('Tiny.Area', props)} type="area" />,
  Column: (props) => <TinyChart {...useComponentProps('Tiny.Column', props)} type="column" />,
};
Tiny.Line.displayName = 'Tiny.Line';
Tiny.Area.displayName = 'Tiny.Area';
Tiny.Column.displayName = 'Tiny.Column';

export default Tiny;
