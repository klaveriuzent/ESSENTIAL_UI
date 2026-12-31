import { Fragment, useId } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import Countdown from './Countdown.tsx';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps, SlotProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import type { DateInput } from '@klaveriuzent/essential-ui-core/time.js';

/** Parts of a Statistic (classNames / styles keys; data-slot="statistic-<part>"). */
export type StatisticPart = 'root' | 'icon' | 'body' | 'title' | 'value' | 'prefix' | 'suffix' | 'trend' | 'meta' | 'error';

/** Theme colors of the tile icon square. */
export type StatisticThemeColor = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info';

/** Change against an earlier period. */
export interface StatisticTrend {
  /** The change, e.g. 12 or -3.5 */
  value: number;
  /** After the number. @default '%' */
  suffix?: ReactNode;
  /** The comparison, e.g. 'vs last month' */
  label?: ReactNode;
  /** Which direction is good (green): 'down' for numbers that are better when lower. @default 'up' */
  good?: 'up' | 'down';
}

export interface StatisticProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'prefix' | 'color' | 'className' | 'style' | 'children'>, PartProps<StatisticPart> {
  /** Title above the value */
  title?: ReactNode;
  /** Value to display */
  value?: number | string;
  /** Before the value, e.g. "Rp" or an icon */
  prefix?: ReactNode;
  /** After the value, e.g. "%" */
  suffix?: ReactNode;
  /** Decimal places */
  precision?: number;
  /** Thousands separator. @default ',' */
  groupSeparator?: string;
  /** Decimal separator. @default '.' */
  decimalSeparator?: string;
  /** Value style, e.g. color */
  valueStyle?: CSSProperties;
  /** Custom value rendering */
  formatter?: (value: number | string | undefined) => ReactNode;
  /** Show a placeholder. @default false */
  loading?: boolean;
  /** tile (extra): icon in a colored square left of the number, for KPI cards. @default 'default' */
  variant?: 'default' | 'tile';
  /** Icon for the tile variant */
  icon?: ReactNode;
  /** Tile icon square color: a theme color or any CSS color. @default 'primary' */
  color?: StatisticThemeColor | (string & {});
  /** Change against an earlier period (extra): green when it moves the good way, red when not */
  trend?: StatisticTrend;
  /** The period the number covers, e.g. 'November 2026'; shown under the value */
  period?: ReactNode;
  /** When the data was taken: a Date is formatted in the locale ("As of 9 Nov, 10.42"), other nodes are shown after "As of" */
  asOf?: Date | ReactNode;
  /** The number could not be loaded: shows "–" and this text (true: the locale text) */
  error?: ReactNode;
  /** Texts (up, down, better, worse, loading, empty, error, asOf, finished); defaults from ConfigProvider locale */
  locale?: ComponentLocaleProp<'Statistic'>;
}

// precision / separators are left out: the countdown text comes from `format` only
export interface StatisticCountdownProps extends Omit<StatisticProps, 'value' | 'formatter' | 'onChange' | 'precision' | 'groupSeparator' | 'decimalSeparator'> {
  /** The deadline */
  value: DateInput;
  /** D (days), H/HH, m/mm, s/ss, SSS and [text]; a missing unit folds into the next smaller one. @default 'HH:mm:ss' */
  format?: string;
  /** Once, at zero */
  onFinish?: () => void;
  /** Every tick, with the ms left */
  onChange?: (remaining: number) => void;
  /** Shown instead of the time at zero (default: locale "Time is up"); null keeps the zero time */
  finishedText?: ReactNode;
  /** Stops the display (the deadline does not move): the time shown stays until it resumes. @default false */
  paused?: boolean;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ArrowDownRight, ArrowUpRight, Minus };

const DEFAULT_LOCALE = {
  up: 'up',
  down: 'down',
  flat: 'no change',
  better: 'better',
  worse: 'worse',
  loading: 'Loading',
  empty: 'No data',
  error: 'Could not load',
  asOf: 'As of',
  finished: 'Time is up',
  timeLeft: (d: number, h: number, m: number, s: number) =>
    (
      [
        [d, 'day'],
        [h, 'hour'],
        [m, 'minute'],
        [s, 'second'],
      ] as const
    )
      .filter(([n]) => n > 0)
      .map(([n, unit]) => `${n} ${unit}${n === 1 ? '' : 's'}`)
      .join(' ') || '0 seconds',
};

const THEME: readonly string[] = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];
const colorVar = (c: string): string => (THEME.includes(c) ? `var(--color-${c})` : c);

/** A number as digits: no exponent (1e21) and no rounding noise (0.1 + 0.2 = 0.30000000000000004). */
function plainNumber(num: number, digits: number | undefined): string {
  if (!Number.isFinite(num)) return String(num);
  if (Math.abs(num) >= 1e21) return BigInt(num).toString() + (digits ? `.${'0'.repeat(digits)}` : '');
  if (digits !== undefined) return num.toFixed(digits);
  if (Number.isInteger(num)) return String(num);
  const text = String(Number(num.toPrecision(15)));
  return text.includes('e') ? num.toFixed(20).replace(/\.?0+$/, '') : text;
}

/** Break points after the thousands separators, so a number too long for its tile never splits inside a group. */
const breakable = (int: ReactNode, separator: string): ReactNode =>
  typeof int === 'string' && separator && int.includes(separator)
    ? int.split(separator).map((group, i, all) => (
        <Fragment key={i}>
          {group}
          {i < all.length - 1 && separator}
          {i < all.length - 1 && <wbr />}
        </Fragment>
      ))
    : int;

/** Formats numbers: precision + thousands separator. Non-numeric values are shown as-is. */
function formatValue(
  value: number | string | undefined,
  precision: number | undefined,
  groupSeparator: string,
  decimalSeparator: string,
): { int: number | string | undefined; decimal: string } {
  const num = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  if (Number.isNaN(num)) return { int: value, decimal: '' };
  // toFixed only accepts 0..100; anything else (negative, NaN) would throw and break the page
  const digits = precision !== undefined && Number.isFinite(precision) ? Math.min(100, Math.max(0, Math.trunc(precision))) : undefined;
  const fixed = plainNumber(num, digits);
  const [intPart, decimalPart] = fixed.split('.');
  const sign = intPart.startsWith('-') ? '-' : '';
  const grouped = intPart.replace('-', '').replace(/\B(?=(\d{3})+(?!\d))/g, groupSeparator);
  return { int: sign + grouped, decimal: decimalPart ? decimalSeparator + decimalPart : '' };
}

/**
 * Displays a number with a title. Put it inside a Card for a dashboard tile.
 *
 * @param {React.ReactNode} title
 * @param {number|string} value
 * @param {React.ReactNode} prefix   before the value, e.g. "Rp" or an icon
 * @param {React.ReactNode} suffix   after the value, e.g. "%"
 * @param {number} precision         decimal places
 * @param {string} groupSeparator    thousands separator
 * @param {string} decimalSeparator
 * @param {object} valueStyle        style of the value, e.g. { color: 'var(--fg-success)' } (the --fg-* colors
 *                                    switch to lighter shades in dark mode)
 * @param {(value) => React.ReactNode} formatter  fully custom value rendering
 * @param {boolean} loading
 * @param {'default'|'tile'} variant  tile: `icon` in a tinted square on the left,
 *                                    title and value on its right; for dashboard KPI cards
 * @param {React.ReactNode} icon      tile icon, e.g. icon={<ClipboardList />}
 * @param {string} color              tile color: a theme color ('primary', 'success', ...) or any CSS color
 * @param {{value: number, suffix?, label?, good?: 'up'|'down'}} trend  change against an earlier period
 *        (extra): ▲/▼ with the number, green when it moves the good way (good: 'down' for costs, late
 *        deliveries, ...), red otherwise; label is the comparison, e.g. 'vs last month'
 * @param {object} classNames / styles   class / style per part: root, icon, body (tile), title, value, prefix,
 *                                    suffix, trend (data-slot="statistic-<part>")
 * Defaults for every Statistic can come from <ConfigProvider components={{ Statistic: {...} }}>.
 */
function Statistic(props: StatisticProps) {
  const {
  title,
  value,
  prefix,
  suffix,
  precision,
  groupSeparator: groupProp,
  decimalSeparator: decimalProp,
  valueStyle,
  formatter,
  loading = false,
  variant = 'default',
  icon,
  color = 'primary',
  trend,
  period,
  asOf,
  error,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Statistic', props);
  const slot = slots('statistic', { className, style, classNames, styles });
  const titleId = useId();
  // title and value belong together: a group named by the title (an own name or role wins)
  const group = title && !rest['aria-label'] && !rest['aria-labelledby'] ? { role: 'group', 'aria-labelledby': titleId } : {};
  const fmt = useFormatLocale();
  const groupSeparator = groupProp ?? fmt.groupSeparator ?? ',';
  const decimalSeparator = decimalProp ?? fmt.decimalSeparator ?? '.';
  const t = useComponentLocale('Statistic', DEFAULT_LOCALE, localeProp);
  const { int, decimal } = formatValue(value, precision, groupSeparator, decimalSeparator);
  const failed = error !== undefined && error !== null && error !== false;
  const empty = !formatter && (value === undefined || value === null || (typeof value === 'string' && value.trim() === ''));
  const asOfText = asOf instanceof Date ? formatAsOf(asOf, fmt.numberLocale ?? fmt.lang) : asOf;
  const hasAsOf = asOfText !== undefined && asOfText !== null && asOfText !== false && asOfText !== '';
  const showAsOf = hasAsOf && !loading && !failed;
  // a dash for a missing number; the words go to screen readers
  const dash = (text: ReactNode) => (
    <span>
      <span aria-hidden="true">–</span>
      <span className="sr-only">{text}</span>
    </span>
  );
  const body = (
    <>
      {/* small caps title: the library's label look (same as Descriptions and the clean Table header) */}
      {title && <div id={titleId} {...slot('title', 'mb-1.5 text-xs font-medium tracking-wide text-ink/65 uppercase dark:text-ink-dark/65')}>{title}</div>}
      {loading ? (
        <>
          <div className="h-8 w-32 animate-pulse rounded bg-skeleton dark:bg-skeleton-dark" role="status" aria-busy="true">
            <span className="sr-only">{t.loading}</span>
          </div>
          {/* keep the trend line's room so the tile does not jump when the data arrives */}
          {trend && <div className="mt-1 h-4 w-24 animate-pulse rounded bg-skeleton dark:bg-skeleton-dark" aria-hidden="true" />}
        </>
      ) : (
        <div {...slot('value', 'flex flex-wrap items-center text-2xl leading-8 font-semibold break-words tabular-nums', valueStyle)}>
          {prefix && <span {...slot('prefix', 'mr-1 inline-flex items-center [&_svg]:size-5')}>{prefix}</span>}
          {failed ? (
            dash(t.error)
          ) : formatter ? (
            formatter(value)
          ) : empty ? (
            dash(t.empty)
          ) : (
            <span>
              {breakable(int, groupSeparator)}
              {decimal && <span className="text-base">{decimal}</span>}
            </span>
          )}
          {suffix && <span {...slot('suffix', 'ml-1 inline-flex items-center text-base [&_svg]:size-5')}>{suffix}</span>}
        </div>
      )}
      {failed && !loading && (
        <div {...slot('error', 'mt-1 text-xs text-danger dark:text-danger-light')}>{error === true ? t.error : error}</div>
      )}
      {trend && !loading && !failed && (
        <Trend {...trend} texts={t} groupSeparator={groupSeparator} decimalSeparator={decimalSeparator} slotProps={slot('trend', 'mt-1 flex flex-wrap items-center gap-x-1.5 text-xs')} />
      )}
      {(period || showAsOf) && (
        <div {...slot('meta', 'mt-1 text-xs text-ink/65 dark:text-ink-dark/65')}>
          {period}
          {period && showAsOf && ' · '}
          {showAsOf && (
            <>
              {t.asOf} {asOfText}
            </>
          )}
        </div>
      )}
    </>
  );

  if (variant === 'tile') {
    const c = colorVar(color);
    // the icon is text-like: a theme color uses its readable shade (lighter in dark mode); the tint keeps the base
    const fg = THEME.includes(color) ? `var(--fg-${color})` : c;
    return (
      <div {...group} {...rest} {...slot('root', 'flex items-center gap-4')}>
        {icon && (
          <span
            aria-hidden="true"
            {...slot('icon', 'flex size-12 shrink-0 items-center justify-center rounded-lg [:where(&)_svg]:size-6', {
              color: fg,
              background: `color-mix(in srgb, ${c} 14%, transparent)`,
            })}
          >
            {icon}
          </span>
        )}
        <div {...slot('body', 'min-w-0 flex-1')}>{body}</div>
      </div>
    );
  }
  return (
    <div {...group} {...rest} {...slot('root')}>
      {body}
    </div>
  );
}

/** "9 Nov, 10.42" in the locale's language. */
function formatAsOf(date: Date, lang: string | undefined): string {
  if (Number.isNaN(date.getTime())) return '';
  try {
    return date.toLocaleString(lang, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch {
    return date.toLocaleString();
  }
}

type TrendProps = StatisticTrend & { slotProps: SlotProps; texts: ComponentLocale<'Statistic'>; groupSeparator: string; decimalSeparator: string };

/**
 * ▲ 12% vs last month: green when the change goes the good way, red when not, grey when flat. Good and bad also
 * differ in shape (filled vs outlined) and screen readers hear "up 12%, better".
 */
function Trend({ value, suffix = '%', label, good = 'up', slotProps, texts, groupSeparator, decimalSeparator }: TrendProps) {
  const { ArrowDownRight, ArrowUpRight, Minus } = useIcons(ICONS);
  const n = Number(value) || 0;
  const better = n !== 0 && (n > 0) === (good === 'up');
  const tone =
    n === 0
      ? 'text-ink/65 dark:text-ink-dark/65'
      : better
        ? 'rounded bg-success/10 px-1 text-success-strong dark:bg-success/20 dark:text-success-light'
        : 'rounded px-1 text-danger ring-1 ring-current ring-inset dark:text-danger-light';
  const Icon = n > 0 ? ArrowUpRight : n < 0 ? ArrowDownRight : Minus;
  const { int, decimal } = formatValue(Math.abs(n), undefined, groupSeparator, decimalSeparator);
  const amount = `${int}${decimal}`;
  return (
    <div {...slotProps}>
      <span className={cx('inline-flex items-center gap-0.5 font-medium tabular-nums', tone)}>
        <Icon className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
        <span aria-hidden="true">
          {n > 0 ? '+' : n < 0 ? '-' : ''}
          {amount}
          {suffix}
        </span>
        <span className="sr-only">
          {n > 0 ? texts.up : n < 0 ? texts.down : texts.flat} {amount}
          {suffix}
          {n !== 0 && `, ${better ? texts.better : texts.worse}`}
        </span>
      </span>
      {label && <span className="text-ink/65 dark:text-ink-dark/65">{label}</span>}
    </div>
  );
}

/** Statistic.Countdown: counts down to a deadline (see Countdown.jsx). */
Statistic.Countdown = function StatisticCountdown(props: StatisticCountdownProps) {
  const own = useComponentProps('Statistic.Countdown', props);
  const t = useComponentLocale('Statistic', DEFAULT_LOCALE, own.locale);
  return <Countdown Statistic={Statistic} finishedLabel={t.finished} timeLeft={t.timeLeft} {...own} />;
};

export default Statistic;
