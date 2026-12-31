import { useEffect, useMemo } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { ChartFrame, ChartPart } from './ChartFrame.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { GAUGE_END, GAUGE_START, bandOf, formatLocaleNumber, gaugeAngle, gaugeBands } from '@klaveriuzent/essential-ui-core/Chart/chartLayouts.js';
import { statusColor } from '@klaveriuzent/essential-ui-core/Chart/chartRamps.js';
import { arcPath, textPx } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import type { ChartCommonProps, ChartPartName } from './ChartFrame.tsx';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { GaugeRange } from '@klaveriuzent/essential-ui-core/Chart/chartLayouts.js';
import type { ReactNode } from 'react';

export type { GaugeRange };

/** Parts of a Gauge (classNames / styles keys; data-slot="chart-<part>"). */
export type GaugePart = Exclude<ChartPartName, 'axis' | 'tooltip'>;

export interface GaugeProps extends Omit<ChartCommonProps<GaugePart>, 'color' | 'legend' | 'meta' | 'title'> {
  /** Value */
  value?: number;
  /** Range start. @default 0 */
  min?: number;
  /** Range end. @default 100 */
  max?: number;
  /** Bands up to each `to`; color: 'success' | 'warning' | 'danger' | 'info' | 'primary' or a CSS color; the label shows under the value */
  ranges?: GaugeRange[];
  /** Marker on the arc, e.g. a target */
  target?: number;
  /** Center value text */
  formatter?: (value: number) => ReactNode;
  /** Text under the value */
  title?: ReactNode;
  /** default 220px, small 140px. @default 'default' */
  size?: 'default' | 'small';
  /** Height, overrides size */
  height?: number;
  /** Value arc color without ranges. @default 'var(--color-primary)' */
  color?: string;
  /** Texts: name, target, noData */
  locale?: ComponentLocaleProp<'Gauge'>;
}

const DEFAULT_LOCALE = { name: 'Gauge', target: 'Target', noData: 'No data yet' };

// developer warnings, once per message per page
const warned = new Set<string>();
function warnOnce(message: string) {
  if (warned.has(message) || typeof console === 'undefined') return;
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.NODE_ENV;
  if (env === 'production') return;
  warned.add(message);
  console.warn(`essential-ui Gauge: ${message}`);
}

/**
 * Gauge: one value against its range, e.g. the share of a budget already used. Optional colored
 * bands (e.g. safe / watch / over) give the value a state, shown as a colored dot plus its label.
 *
 * @param {number} value
 * @param {number} min                default 0
 * @param {number} max                default 100
 * @param {{to, color?, label?}[]} ranges   bands up to each `to`; color: 'success' | 'warning' | 'danger' |
 *                                    'info' | 'primary' or any CSS color
 * @param {number} target             marker on the arc (e.g. the planned level)
 * @param {(value) => ReactNode} formatter   center text (default: the number)
 * @param {ReactNode} title           text under the value
 * @param {'default'|'small'} size    default 220px tall, small 140px
 * @param {number} height             overrides the size's height
 * @param {string} color              value arc color when there are no bands (default primary)
 */
export default function Gauge(props: GaugeProps) {
  const {
  value,
  min = 0,
  max = 100,
  ranges,
  target,
  formatter,
  title,
  size = 'default',
  height: heightProp,
  color,
  loading = false,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabelProp,
  ...rest // id, data-* reach the root element
  } = useComponentProps('Gauge', props);
  const locale = useComponentLocale('Gauge', DEFAULT_LOCALE, localeProp);
  const { numberLocale } = useFormatLocale();
  const small = size === 'small';
  const height = heightProp ?? (small ? 140 : 220);
  const bands = useMemo(() => gaugeBands(ranges, min, max), [ranges, min, max]);
  const band = bandOf(bands, value);
  const ariaLabel = ariaLabelProp ?? locale.name;
  // a band without a label is told apart by its color alone: a developer mistake
  const unlabeled = (ranges ?? []).some((r) => r && Number.isFinite(r.to) && !r.label?.trim());
  useEffect(() => {
    if (unlabeled) warnOnce('give every range a label (e.g. { to: 90, color: "warning", label: "Watch" }), so its state is not told by color alone.');
  }, [unlabeled]);
  // the band's bounds in words, e.g. "70–90", so the zones need not be remembered
  const bandRange = band ? `${formatLocaleNumber(band.from, numberLocale)}–${formatLocaleNumber(band.to, numberLocale)}` : '';
  const valueColor = band?.color ? statusColor(band.color) : (color ?? 'var(--color-primary)');
  const text = (v: number): ReactNode => (formatter ? formatter(v) : formatLocaleNumber(v, numberLocale));
  const has = value != null && Number.isFinite(value);
  const valueText = has ? text(value!) : locale.noData;

  const draw = (width: number) => {
    const pad = 6;
    const labelSpace = textPx(small ? 18 : 24); // min / max labels under the arc ends
    const r = Math.max(10, Math.min(width / 2 - pad, (height - pad - labelSpace) / 1.5));
    const used = pad + r * 1.5 + labelSpace;
    const cxp = width / 2;
    const cyp = Math.max(0, (height - used) / 2) + pad + r; // centered when the width limits the size
    const bandW = small ? 3 : 4;
    const t = Math.max(small ? 8 : 10, r * 0.13);
    const r1 = r - (bands.length ? bandW + 3 : 0);
    const r0 = r1 - t;
    const a = has ? gaugeAngle(value!, min, max) : GAUGE_START;
    const endY = cyp + r * Math.cos(Math.PI / 3);
    const tick = (ang: number, inner: number, outer: number) => [cxp + inner * Math.sin(ang), cyp - inner * Math.cos(ang), cxp + outer * Math.sin(ang), cyp - outer * Math.cos(ang)];
    const ta = target != null ? gaugeAngle(target, min, max) : null;

    // large text of the user only grows up to a share of the circle, so the value stays inside
    const fit = (rem: number, share: number) => (textPx(1) > 1 ? `min(${rem}rem, ${Math.max(11, Math.round(r0 * share))}px)` : `${rem}rem`);

    return (
      <svg width={width} height={height} className="block" aria-hidden="true">
        {bands.map((b, i) => (
          <path
            key={i}
            d={arcPath(cxp, cyp, r, r - bandW, gaugeAngle(b.from, min, max) + (i ? 0.012 : 0), gaugeAngle(b.to, min, max))}
            style={{ fill: (b.color === undefined ? undefined : statusColor(b.color)) ?? 'var(--color-chart-1)' }}
          />
        ))}
        <path d={arcPath(cxp, cyp, r1, r0, GAUGE_START, GAUGE_END)} className="fill-ink/10 dark:fill-ink-dark/15" />
        {has && a > GAUGE_START && <path d={arcPath(cxp, cyp, r1, r0, GAUGE_START, a)} style={{ fill: valueColor }} className="transition-[d] duration-500" />}
        {ta != null &&
          (() => {
            const [x1, y1, x2, y2] = tick(ta, r0 - 3, r1 + 3);
            return <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={2.5} strokeLinecap="round" className="stroke-ink dark:stroke-ink-dark" />;
          })()}
        <text x={cxp + (r1 - t / 2) * Math.sin(GAUGE_START)} y={endY + textPx(small ? 14 : 18)} textAnchor="middle" className="fill-ink/65 text-[0.6875rem] tabular-nums dark:fill-ink-dark/65">
          {text(min)}
        </text>
        <text x={cxp + (r1 - t / 2) * Math.sin(GAUGE_END)} y={endY + textPx(small ? 14 : 18)} textAnchor="middle" className="fill-ink/65 text-[0.6875rem] tabular-nums dark:fill-ink-dark/65">
          {text(max)}
        </text>
        <foreignObject className="overflow-visible" x={cxp - r0} y={cyp - r0 * 0.62} width={r0 * 2} height={r0 * 1.25}>
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className={cx('leading-tight tabular-nums', has ? 'font-semibold' : 'text-ink/65 dark:text-ink-dark/65', !has && (small ? 'text-xs' : 'text-sm'))} style={has ? { fontSize: fit(small ? 1.125 : 1.875, 0.4) } : undefined}>
              {valueText}
            </div>
            {title != null && <div className="mt-0.5 leading-tight text-ink/65 dark:text-ink-dark/65" style={{ fontSize: fit(small ? 0.6875 : 0.875, 0.19) }}>{title}</div>}
            {band && (
              <div className={cx('mt-1 inline-flex items-center gap-1.5', !small && 'leading-[1.334]')} style={{ fontSize: fit(small ? 0.6875 : 0.75, 0.19) }}>
                <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: valueColor }} />
                {band.label && <span className="font-medium">{band.label}</span>}
                <span className="text-ink/65 tabular-nums dark:text-ink-dark/65">{bandRange}</span>
              </div>
            )}
          </div>
        </foreignObject>
      </svg>
    );
  };

  const plainText = (v: number): string => {
    const out = text(v);
    return typeof out === 'string' || typeof out === 'number' ? String(out) : formatLocaleNumber(v, numberLocale);
  };
  const valueText2 = [
    has ? plainText(value!) : locale.noData,
    band ? (band.label ? `${band.label} (${bandRange})` : bandRange) : null,
    target != null ? `${locale.target} ${plainText(target)}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <ChartFrame
      className={className}
      style={style}
      classNames={classNames}
      styles={styles}
      rootProps={rest}
      height={height}
      loading={loading}
      empty={false}
      legend={
        target != null ? {
          position: 'bottom',
          node: (
            <ChartPart part="legend" className="mt-1 flex justify-center text-xs text-ink/65 dark:text-ink-dark/65">
              <ChartPart as="span" part="legend-item" className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-3 w-0.5 rounded-full bg-ink dark:bg-ink-dark" />
                {locale.target} {text(target)}
              </ChartPart>
            </ChartPart>
          ),
        } : null
      }
      frameProps={{
        role: 'meter',
        'aria-label': ariaLabel,
        'aria-valuemin': min,
        'aria-valuemax': max,
        'aria-valuenow': has ? value : undefined,
        'aria-valuetext': valueText2 || undefined,
        className: 'relative',
      }}
    >
      {draw}
    </ChartFrame>
  );
}
