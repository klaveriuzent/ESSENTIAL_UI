import { isValidElement, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Check, CircleCheck, CircleX, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { HTMLAttributes, ReactNode } from 'react';

/** Parts of a Progress (classNames / styles keys; data-slot="progress-<part>"). */
export type ProgressPart = 'root' | 'rail' | 'track' | 'success' | 'step' | 'text';

/** Progress status. */
export type ProgressStatus = 'normal' | 'active' | 'success' | 'exception';

/** A gradient: { from, to } or stops by percentage, e.g. { '0%': '#108ee9', '100%': '#87d068' }. */
export type ProgressGradient = { from: string; to: string } | { [stop: `${number}%`]: string };

export interface ProgressProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>, PartProps<ProgressPart> {
  /** Percentage 0-100; null = the amount is unknown (a sliding segment and "Loading…", no aria-valuenow). @default 0 */
  percent?: number | null;
  /** Shape. @default 'line' */
  type?: 'line' | 'circle' | 'dashboard';
  /** bold: thicker bar / ring, a bold percentage colored by status; classic: thinner, with ✓ / ✕ icons. @default 'bold' */
  variant?: 'bold' | 'classic';
  /** Status; 100% becomes success automatically */
  status?: ProgressStatus;
  /** Show the percentage / icon. @default true */
  showInfo?: boolean;
  /** Custom text */
  format?: (percent: number, successPercent: number) => ReactNode;
  /** Color or gradient; with steps also one color per block */
  strokeColor?: string | string[] | ProgressGradient;
  /** Bar background color */
  trailColor?: string;
  /** Bar ends. @default 'round' */
  strokeLinecap?: 'round' | 'square' | 'butt';
  /** Bar: height or [width, height]; circle: diameter. @default 'default' */
  size?: 'default' | 'small' | number | [width: number, height: number];
  /** Thickness in px: the bar height, or the ring thickness on circle / dashboard */
  strokeWidth?: number;
  /** Split the bar into blocks */
  steps?: number;
  /** Green segment in front */
  success?: { percent: number; strokeColor?: string };
  /** Dashboard: size of the bottom gap. @default 75 */
  gapDegree?: number;
  /** Bar only: type 'inner' puts the percentage inside the filled part; align start / center / end. @default { type: 'outer', align: 'end' } */
  percentPosition?: { type?: 'inner' | 'outer'; align?: 'start' | 'center' | 'end' };
  /** Name for screen readers, e.g. what is measured. Without it and without aria-labelledby the built-in "Progress" is used */
  'aria-label'?: string;
  /** Text read by screen readers instead of the number (aria-valuetext). By default the shown text plus the status, e.g. "70%, Failed" */
  valueText?: string | ((percent: number, successPercent: number) => string);
  /** Announce progress politely to screen readers: 25 / 50 / 75 %, and "Done" or "Failed" once. @default false */
  announce?: boolean;
  /** Texts: label, done, failed, loading */
  locale?: ComponentLocaleProp<'Progress'>;
}

const DEFAULT_LOCALE = { label: 'Progress', done: 'Done', failed: 'Failed', loading: 'Loading…', active: 'in progress' };

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, CircleCheck, CircleX, X };

// --fg-* switch to the lighter shade in dark mode, so the bar keeps 3:1 against its track there too
const STATUS_COLOR: Record<ProgressStatus, string> = {
  normal: 'var(--fg-primary)',
  active: 'var(--fg-primary)',
  success: 'var(--fg-success)',
  exception: 'var(--fg-danger)',
};
const TRAIL = 'color-mix(in srgb, currentColor 10%, transparent)';
// the light track gets a thin edge (3:1 against the page), so the part still to go is seen; the fill covers it
const EDGE = 'inset-ring inset-ring-line-field dark:inset-ring-line-field-dark';

const clamp = (n: unknown): number => Math.max(0, Math.min(100, Number(n) || 0));

/** The number to show: below 100 it is rounded down (99.6 is not "100"), one decimal at most. */
const shownPercent = (v: number): number => (v >= 100 ? 100 : Math.floor(v * 10 + 1e-9) / 10);

/** Plain text of a rendered node (for aria-valuetext of a custom format); elements without text count as a space. */
function textOf(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (isValidElement(node)) {
    const children = (node.props as { children?: ReactNode }).children;
    return children == null ? ' ' : textOf(children);
  }
  return '';
}

// steps: blocks fill (or empty) one after another, in the direction of the change; the whole run
// takes at most BLOCKS_MAX_MS, each block at most BLOCK_MS
const BLOCK_MS = 150;
const BLOCKS_MAX_MS = 600;

/** Transition of block i when the number of filled blocks went from `from` to `to`. */
function blockTiming(from: number, to: number, i: number): { transitionDuration: string; transitionDelay: string } {
  const span = Math.abs(to - from);
  const ms = span ? Math.round(Math.min(BLOCK_MS, BLOCKS_MAX_MS / span)) : BLOCK_MS;
  // growing: the first new block goes first; shrinking: the last filled block empties first
  const order = to > from ? i - from : from - 1 - i;
  return { transitionDuration: `${ms}ms`, transitionDelay: `${order > 0 && order < span ? order * ms : 0}ms` };
}

/** strokeColor may be a color, or a gradient { from, to } / { '0%': c, '100%': c }. */
function gradientStops(strokeColor: ProgressProps['strokeColor']): Array<[number, string]> | null {
  if (!strokeColor || typeof strokeColor === 'string') return null;
  if ('from' in strokeColor && strokeColor.from) return [[0, strokeColor.from], [100, strokeColor.to]];
  return Object.entries(strokeColor)
    .map(([k, v]): [number, string] => [parseFloat(k), v])
    .sort((a, b) => a[0] - b[0]);
}

/**
 * Progress bar or circle.
 *
 * @param {number} percent
 * @param {'line'|'circle'|'dashboard'} type
 * @param {'normal'|'active'|'success'|'exception'} status   100% becomes success automatically
 * @param {boolean} showInfo                 percentage / status icon
 * @param {(percent, successPercent) => ReactNode} format
 * @param {string|{from,to}|object} strokeColor   color or gradient
 * @param {string} trailColor
 * @param {'round'|'square'|'butt'} strokeLinecap
 * @param {'default'|'small'|number|[width, height]} size   line: height or [width, height]; circle: diameter
 * @param {number} strokeWidth               line: bar height in px; circle / dashboard: ring thickness in px
 * @param {number} steps                     line made of separate blocks
 * @param {{percent, strokeColor?}} success  a second, green segment (e.g. done vs in progress)
 * @param {number} gapDegree                 dashboard: size of the gap at the bottom
 * @param {{type?: 'inner'|'outer', align?: 'start'|'center'|'end'}} percentPosition   line only:
 *        inner puts the percentage inside the filled part (the bar gets taller); outer + align 'start'
 *        puts it before the bar
 * @param {'bold'|'classic'} variant          bold (default): thicker bar / ring and a bold percentage
 *        colored by status (green when done, red when failed); classic: thinner, with ✓ / ✕ status icons
 * @param {object} classNames / styles   class / style per part: root, rail, track, success, step, text
 *                                       (parts carry data-slot="progress-<part>")
 * Defaults for every Progress can come from <ConfigProvider components={{ Progress: {...} }}>.
 */
export default function Progress(props: ProgressProps) {
  const {
  percent = 0,
  type = 'line',
  status: statusProp,
  showInfo = true,
  format,
  strokeColor,
  trailColor,
  strokeLinecap = 'round',
  size = 'default',
  steps,
  success,
  gapDegree = 75,
  percentPosition,
  variant = 'bold',
  strokeWidth: strokeWidthProp,
  valueText,
  announce = false,
  locale: localeProp,
  'aria-label': ariaLabel,
  className,
  style,
  classNames,
  styles,
  ...rest // id, aria-label, aria-labelledby, data-* reach the root element
  } = useComponentProps('Progress', props);
  const slot = slots('progress', { className, style, classNames, styles });
  const { Check, CircleCheck, CircleX, X } = useIcons(ICONS);
  const classic = variant === 'classic';
  const gradientId = useId();
  const locale = useComponentLocale('Progress', DEFAULT_LOCALE, localeProp);
  const { numberLocale } = useFormatLocale();
  const numberFormat = useMemo(() => new Intl.NumberFormat(numberLocale || 'en-US', { maximumFractionDigits: 1 }), [numberLocale]);
  const indeterminate = percent === null;
  const value = indeterminate ? 0 : clamp(percent);
  const successPercent = success && !indeterminate ? clamp(success.percent) : 0;
  const status: ProgressStatus = statusProp ?? (value >= 100 ? 'success' : 'normal');
  const shown = shownPercent(value);
  const pctText = `${numberFormat.format(shown)}%`;
  // a name is always there: the built-in "Progress" unless the app names it
  const name = ariaLabel ?? (rest['aria-labelledby'] ? undefined : locale.label);
  const formatted = format && !indeterminate ? format(value, successPercent) : null;
  const statusWord = status === 'exception' ? locale.failed : status === 'success' ? locale.done : status === 'active' ? locale.active : '';
  // what screen readers read: the same text as shown (also a custom format) plus the status
  const ariaValueText = indeterminate
    ? locale.loading
    : valueText != null
      ? typeof valueText === 'function'
        ? valueText(value, successPercent)
        : valueText
      : [(format ? textOf(formatted).replace(/\s+/g, ' ').trim() : '') || pctText, statusWord].filter(Boolean).join(', ');
  const a11y = {
    role: 'progressbar',
    'aria-valuenow': indeterminate ? undefined : shown,
    'aria-valuemin': 0,
    'aria-valuemax': 100,
    'aria-valuetext': ariaValueText,
    'aria-label': name,
  } as const;
  const solid = typeof strokeColor === 'string' ? strokeColor : STATUS_COLOR[status];
  const stops = gradientStops(strokeColor);
  const successColor = success?.strokeColor ?? 'var(--color-success)';
  const round = strokeLinecap === 'round';
  // status icons: 16px next to a line, about a third of the diameter inside a circle
  const iconPx = type === 'line' ? 16 : (typeof size === 'number' ? size : Array.isArray(size) ? size[0] : size === 'small' ? 80 : 120) * 0.3;
  const iconStyle = { width: iconPx, height: iconPx };
  // steps: the filled-block count before the last change, so blocks fill in turn
  const filled = steps ? Array.from({ length: steps }, (_, i) => (i + 1) / steps <= value / 100 + 1e-9).filter(Boolean).length : 0;
  const move = useRef({ from: filled, to: filled });
  if (move.current.to !== filled) move.current = { from: move.current.to, to: filled };

  // announce: 25 / 50 / 75 % once each per run, "Done" / "Failed" when the status turns to it
  const [said, setSaid] = useState('');
  const heard = useRef<{ step: number; max: number; status: ProgressStatus; indeterminate: boolean } | null>(null);
  useEffect(() => {
    if (!announce) return;
    const step = indeterminate ? 0 : Math.floor(value / 25) * 25;
    const prev = heard.current;
    const max = !prev || value === 0 ? step : Math.max(prev.max, step);
    heard.current = { step, max, status, indeterminate };
    if (!prev) return; // nothing on first render
    let msg = '';
    if (status === 'exception' && prev.status !== 'exception') msg = locale.failed;
    else if (status === 'success' && prev.status !== 'success') msg = locale.done;
    else if (!indeterminate && status !== 'exception' && status !== 'success' && step > prev.max && step > 0 && step < 100) msg = `${numberFormat.format(step)}%`;
    if (msg) setSaid(name ? `${name}, ${msg}` : msg);
  }, [announce, value, status, indeterminate, locale, numberFormat, name]);
  const liveRegion = announce ? (
    <span className="sr-only" role="status">
      {said}
    </span>
  ) : null;

  // inner text: put inside the fill only when it really fits (measured in px; percent rule before the first measure)
  const inner = type === 'line' && percentPosition?.type === 'inner' && !steps && showInfo && !indeterminate;
  const railRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const [railW, setRailW] = useState(0);
  const [labelW, setLabelW] = useState(0);
  useEffect(() => {
    const el = railRef.current;
    if (!inner || !el) return;
    const measure = () => setRailW(el.clientWidth);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [inner]);
  useLayoutEffect(() => {
    const w = inner && labelRef.current ? labelRef.current.offsetWidth : 0;
    if (w && w !== labelW) setLabelW(w);
    // the label's text changes with the shown text and status (ariaValueText follows both)
  }, [inner, ariaValueText, classic, size, labelW]);

  const tone = status === 'success' ? 'text-success dark:text-success-light' : status === 'exception' ? 'text-danger dark:text-danger-light' : 'text-ink dark:text-ink-dark';
  // bold look: a small ✓ / ✕ next to the number, so the status does not rely on color alone
  const mark = status === 'exception' ? <X className="size-[0.9em] shrink-0" strokeWidth={3} /> : status === 'success' ? <Check className="size-[0.9em] shrink-0" strokeWidth={3} /> : null;
  const info =
    showInfo &&
    (indeterminate ? (
      <span className={classic ? undefined : 'font-medium'}>{locale.loading}</span>
    ) : format ? (
      formatted
    ) : !classic ? (
      <span className={cx('inline-flex items-center gap-0.5 font-semibold tabular-nums', tone)}>
        {mark}
        <span>
          {numberFormat.format(shown)}
          <span className="text-[0.75em] font-medium">%</span>
        </span>
      </span>
    ) : status === 'exception' ? (
      type === 'line' ? <CircleX style={iconStyle} className="text-danger dark:text-danger-light" /> : <X style={iconStyle} className="text-danger dark:text-danger-light" />
    ) : status === 'success' ? (
      type === 'line' ? <CircleCheck style={iconStyle} className="text-success dark:text-success-light" /> : <Check style={iconStyle} className="text-success dark:text-success-light" />
    ) : (
      pctText
    ));

  // ---- line --------------------------------------------------------------
  if (type === 'line') {
    const align = percentPosition?.align ?? 'end';
    const baseHeight = strokeWidthProp !== undefined && strokeWidthProp > 0 ? strokeWidthProp : typeof size === 'number' ? size : Array.isArray(size) ? size[1] : size === 'small' ? 6 : classic ? 8 : 10;
    // inner text needs room: at least 14px (small) / 18px tall, more when the user's text size is larger
    const height = inner ? `max(${baseHeight}px, ${size === 'small' ? 0.875 : 1.125}rem)` : baseHeight;
    // too little fill for the text: show it just after the fill instead
    const roomInside = railW && labelW ? (railW * value) / 100 >= labelW + 12 : value >= (size === 'small' ? 14 : 10);
    const width = Array.isArray(size) ? size[0] : undefined;
    const fill = stops ? `linear-gradient(to right, ${stops.map(([p, c]) => `${c} ${p}%`).join(', ')})` : solid;

    return (
      <>
      <div
        {...a11y}
        {...rest}
        {...slot('root', cx('flex items-center gap-2', size === 'small' ? 'text-xs' : 'text-sm'), width ? { width } : undefined)}
      >
        {steps && !indeterminate ? (
          <div {...slot('rail', 'flex min-w-8 flex-1 gap-0.5')}>
            {Array.from({ length: steps }, (_, i) => {
              const on = (i + 1) / steps <= value / 100 + 1e-9;
              return (
                <span
                  key={i}
                  data-active={on || undefined}
                  {...slot('step', cx('flex-1 transition-colors ease-linear motion-reduce:transition-none', !on && !trailColor && EDGE), {
                    ...blockTiming(move.current.from, move.current.to, i),
                    height,
                    background: on ? (Array.isArray(strokeColor) ? strokeColor[i] : solid) : trailColor ?? TRAIL,
                  })}
                />
              );
            })}
          </div>
        ) : (
          <div ref={railRef} {...slot('rail', cx('relative min-w-8 flex-1 overflow-hidden', round && 'rounded-full', !trailColor && EDGE), { height, background: trailColor ?? TRAIL })}>
            <div
              {...slot(
                'track',
                cx(
                  'h-full transition-[width] duration-300',
                  round && 'rounded-full',
                  status === 'active' && !indeterminate && 'progress-active',
                  indeterminate && 'progress-indeterminate',
                  inner && 'flex items-center',
                  inner && { start: 'justify-start', center: 'justify-center', end: 'justify-end' }[align]
                ),
                { width: indeterminate ? '40%' : `${value}%`, background: fill }
              )}
            >
              {inner && roomInside && (
                // on the fill the colored status icons would vanish (green on green), so the inner label
                // uses plain icons / the number: white on the fill, dark on the lighter dark-mode fill
                <span {...slot('text', 'relative z-[1] flex items-center px-1.5 text-[0.6875rem] leading-none font-medium whitespace-nowrap text-white tabular-nums dark:text-ink')}>
                  <span ref={labelRef} className="inline-flex items-center gap-0.5">
                    {format ? (
                      info
                    ) : !classic ? (
                      <>
                        {mark}
                        {pctText}
                      </>
                    ) : status === 'success' ? (
                      <Check className="size-3" strokeWidth={3} />
                    ) : status === 'exception' ? (
                      <X className="size-3" strokeWidth={3} />
                    ) : (
                      info
                    )}
                  </span>
                </span>
              )}
            </div>
            {inner && !roomInside && (
              <span {...slot('text', 'absolute inset-y-0 flex items-center pl-1.5 text-[0.6875rem] leading-none font-medium text-ink/70 tabular-nums transition-[left] duration-300 dark:text-ink-dark/70', { left: `${value}%` })}>
                <span ref={labelRef} className="inline-flex items-center">
                  {info}
                </span>
              </span>
            )}
            {success && !indeterminate && (
              <div {...slot('success', cx('absolute inset-y-0 left-0 transition-[width] duration-300', round && 'rounded-full'), { width: `${successPercent}%`, background: successColor })} />
            )}
          </div>
        )}
        {/* In a narrow place (e.g. a slim table column) the bar keeps at least 32px and the text gives
            way: it shrinks first and is clipped, instead of the bar disappearing; it keeps about 4
            characters so the number stays readable when zoomed. */}
        {info && !inner && (
          <span
            {...slot(
              'text',
              cx(
                'flex min-w-[4ch] shrink-[999] items-center overflow-hidden whitespace-nowrap',
                classic && 'text-ink/70 dark:text-ink-dark/70',
                align === 'start' && percentPosition?.type !== 'inner' && percentPosition && '-order-1'
              )
            )}
          >
            <span className="inline-flex min-w-9 items-center">{info}</span>
          </span>
        )}
      </div>
      {liveRegion}
      </>
    );
  }

  // ---- circle / dashboard ------------------------------------------------
  const diameter = typeof size === 'number' ? size : Array.isArray(size) ? size[0] : size === 'small' ? 80 : 120;
  const strokeWidth = strokeWidthProp !== undefined && strokeWidthProp > 0 ? Math.min(strokeWidthProp, diameter / 2) : classic ? Math.max(4, Math.round(diameter * 0.06)) : Math.max(6, Math.round(diameter * 0.09));
  const r = 50 - (strokeWidth / diameter) * 50;
  const circumference = 2 * Math.PI * r;
  const dashboard = type === 'dashboard';
  const gap = dashboard ? (gapDegree / 360) * circumference : 0;
  const track = circumference - gap;
  // rotate so the gap sits at the bottom (dashboard) or the start is at the top (circle)
  const rotate = dashboard ? 90 + gapDegree / 2 : -90;
  const strokeUnits = (strokeWidth / diameter) * 100;
  const thin = 100 / diameter; // 1px in viewBox units
  // grows with the user's text size, up to what fits in the ring
  const textPx = Math.max(12, diameter * 0.16);
  const fontSize = `min(${textPx / 16}rem, ${Math.max(textPx, diameter * 0.24)}px)`;
  const arc = (pct: number, color: string, key: 'main' | 'success') => (
    <circle
      key={key}
      {...slot(key === 'main' ? 'track' : 'success', 'transition-[stroke-dasharray] duration-300')}
      cx="50"
      cy="50"
      r={r}
      fill="none"
      stroke={color}
      strokeWidth={strokeUnits}
      strokeLinecap={pct > 0 ? strokeLinecap : 'butt'}
      strokeDasharray={`${(track * pct) / 100} ${circumference}`}
      opacity={pct > 0 ? 1 : 0}
    />
  );

  return (
    <>
    <div
      {...a11y}
      {...rest}
      {...slot('root', 'relative inline-flex items-center justify-center', { width: diameter, height: diameter })}
    >
      {/* unknown amount: a quarter arc that turns (slowly with reduced motion) */}
      <div className={cx('absolute inset-0', indeterminate && 'animate-spin')}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" style={{ transform: `rotate(${rotate}deg)` }}>
        {stops && (
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
              {stops.map(([p, c]) => (
                <stop key={p} offset={`${p}%`} stopColor={c} />
              ))}
            </linearGradient>
          </defs>
        )}
        <circle
          {...slot('rail')}
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={trailColor ?? 'currentColor'}
          strokeOpacity={trailColor ? 1 : 0.1}
          strokeWidth={strokeUnits}
          strokeLinecap={dashboard ? strokeLinecap : 'butt'}
          strokeDasharray={`${track} ${circumference}`}
        />
        {/* the thin edges of the track, as on the line */}
        {!trailColor &&
          [r + (strokeUnits - thin) / 2, r - (strokeUnits - thin) / 2].map((edge) =>
            edge > 0 ? (
              <circle
                key={edge}
                cx="50"
                cy="50"
                r={edge}
                fill="none"
                strokeWidth={thin}
                pathLength={360}
                strokeDasharray={`${dashboard ? 360 - gapDegree : 360} 360`}
                className="stroke-line-field dark:stroke-line-field-dark"
              />
            ) : null
          )}
        {arc(indeterminate ? 25 : value, stops ? `url(#${gradientId})` : solid, 'main')}
        {success && !indeterminate && arc(successPercent, successColor, 'success')}
      </svg>
      </div>
      {info && (
        <span {...slot('text', 'relative flex items-center justify-center text-center text-ink dark:text-ink-dark', { fontSize })}>
          {info}
        </span>
      )}
    </div>
    {liveRegion}
    </>
  );
}
