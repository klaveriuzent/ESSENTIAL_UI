import { useId, useMemo, useState } from 'react';
import { Axes, ChartFrame, ChartTooltip, DataTable, Legend, PlotClip, cartesianLayout, fieldMeta, keyboardProps, legendPosition, useChartLocale, useHidden } from './ChartFrame.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { valueAxis } from '@klaveriuzent/essential-ui-core/Chart/chartAxis.js';
import { formatLocaleNumber, formatPercent } from '@klaveriuzent/essential-ui-core/Chart/chartLayouts.js';
import { sCurvePoints, sCurveStatus } from '@klaveriuzent/essential-ui-core/Chart/sCurve.js';
import type { SCurveFromTasksOptions, SCurvePoint, SCurveStatus, SCurveTask, SCurveTaskRow } from '@klaveriuzent/essential-ui-core/Chart/sCurve.js';
import { colorAt, linePath, textPx } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import type { ChartCommonProps, ChartField, ChartPartName } from './ChartFrame.tsx';
import type { ReactNode } from 'react';

export type { SCurveFromTasksOptions, SCurvePoint, SCurveStatus, SCurveTask, SCurveTaskRow };

/** Parts of an SCurve chart (classNames / styles keys; data-slot="chart-<part>"). */
export type SCurvePart = ChartPartName;

export interface SCurveProps<T extends object = Record<string, unknown>> extends ChartCommonProps {
  /** Rows in period order: the plan and the actual of each period (or running totals with `cumulative`). @default [] */
  data?: readonly T[];
  /** Field of the period (x axis). @default 'period' */
  xField?: ChartField<T>;
  /** Field of the plan. @default 'plan' */
  planField?: ChartField<T>;
  /** Field of the actual; leave it empty for the periods still to come. @default 'actual' */
  actualField?: ChartField<T>;
  /** The values are already running totals. @default false */
  cumulative?: boolean;
  /** 100% of the curve, e.g. the contract value. @default the plan's end total */
  total?: number;
  /** Vertical axis: share of the total (0–100%) or the amounts. @default 'percent' */
  unit?: 'percent' | 'value';
  /**
   * Period of the "Today" line, or false for none. Left out, the line marks the last period with an actual and
   * reads "Data to {period}" (that period also shows in the summary).
   */
  today?: string | false;
  /** A gap this small (share, 0.01 = 1%) still counts as on track. @default 0.01 */
  tolerance?: number;
  /** The line above the chart: actual, plan and how far ahead or behind. @default true */
  summary?: boolean;
  /** Chart height (px); the width follows the container. @default 320 */
  height?: number;
  /** Texts. */
  locale?: Partial<typeof DEFAULT_LOCALE>;
}

const DEFAULT_LOCALE = {
  plan: 'Plan',
  actual: 'Actual',
  today: 'Today',
  dataUntil: (period: string) => `Data to ${period}`,
  gap: 'Gap',
  ahead: (gap: string) => `Ahead by ${gap}`,
  behind: (gap: string) => `Behind by ${gap}`,
  onTrack: 'On track',
};

/** Plan in a muted color (dashed, at least 3:1 on white), actual in the first palette color. */
const DEFAULT_COLORS = ['var(--color-gray-500)', 'var(--color-chart-1)'];

/**
 * S-curve: the running total of the plan against the running total of the actual over time, as a share of
 * the whole job, e.g. project progress or budget spent. A line marks today and the summary tells how far
 * ahead or behind the actual is. sCurveFromTasks() makes the rows from Gantt tasks.
 */
export default function SCurve<T extends object = Record<string, unknown>>(props: SCurveProps<T>): ReactNode {
  const {
    data = [],
    xField = 'period' as ChartField<T>,
    planField = 'plan' as ChartField<T>,
    actualField = 'actual' as ChartField<T>,
    cumulative = false,
    total: totalProp,
    unit = 'percent',
    today,
    tolerance = 0.01,
    summary = true,
    height = 320,
    color,
    legend,
    meta,
    loading = false,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    'aria-label': ariaLabelProp,
    ...rest // id, data-* reach the root element
  } = useComponentProps('SCurve', props);
  const locale = useComponentLocale('SCurve', DEFAULT_LOCALE, localeProp);
  const shared = useChartLocale();
  const ariaLabel = ariaLabelProp ?? shared.sCurve;
  const { numberLocale } = useFormatLocale();
  const { points, total } = useMemo(
    () => sCurvePoints(data, { periodField: xField, planField, actualField, cumulative, total: totalProp }),
    [data, xField, planField, actualField, cumulative, totalProp]
  );
  const [hidden, toggle, showAll] = useHidden();
  const [active, setActive] = useState<number | null>(null);
  const [pointerY, setPointerY] = useState<number | null>(null);
  const clipId = `chart-clip${useId().replace(/[^\w-]/g, '')}`;

  const x = fieldMeta(meta, xField);
  const vm = fieldMeta(meta, planField);
  const xLabel = (c: string): string => (x.format ? String(x.format(c)) : c);
  const pct = (r: number | null) => formatPercent(r, numberLocale);
  const amount = (v: number): ReactNode => (vm.format ? vm.format(v) : formatLocaleNumber(v, numberLocale));

  const colors = Array.isArray(color) ? color : color ? [DEFAULT_COLORS[0], color] : DEFAULT_COLORS;
  const series = [
    { name: locale.plan, color: colorAt(0, colors), key: 'plan' as const },
    { name: locale.actual, color: colorAt(1, colors), key: 'actual' as const },
  ];
  const showPlan = !hidden.has(locale.plan);
  const showActual = !hidden.has(locale.actual);

  const status = sCurveStatus(points, null, tolerance);
  const todayIndex = today === false ? -1 : today !== undefined ? points.findIndex((p) => p.period === today) : (status?.index ?? -1);
  // without today the line marks the last report, so it says so instead of "Today"
  const dataUntil = today === undefined && status ? locale.dataUntil(xLabel(points[status.index].period)) : null;
  const gapText = (s: SCurveStatus) => pct(Math.abs(s.gap));
  const verdict = (s: SCurveStatus) => (s.status === 'ahead' ? locale.ahead(gapText(s)) : s.status === 'behind' ? locale.behind(gapText(s)) : locale.onTrack);

  const asPercent = unit === 'percent';
  const valueOf = (p: SCurvePoint, k: 'plan' | 'actual') => (asPercent ? (k === 'plan' ? p.planShare : p.actualShare) : k === 'plan' ? p.plan : p.actual);
  const top = Math.max(0, ...points.map((p) => Math.max(valueOf(p, 'plan') ?? 0, valueOf(p, 'actual') ?? 0)));
  const axis = valueAxis([0, top], asPercent ? { min: 0, max: Math.max(1, top), nice: true } : { zero: true });
  const tickFormat = asPercent ? (v: number) => pct(v) : (v: number) => amount(v);

  const position = legendPosition(legend);
  const legendNode = position && <Legend items={series} shape="line" hidden={hidden} onToggle={toggle} className={position === 'top' ? 'mb-3' : 'mt-3'} />;
  const categories = points.map((p) => p.period);

  const draw = (width: number) => {
    const layout = cartesianLayout({ width, height, axis, categories, format: tickFormat, xLabel });
    const { left, top: plotTop, plotH, plotW, y } = layout;
    const n = categories.length;
    const band = plotW / n;
    const xAt = (i: number) => left + band * (i + 0.5);
    const line = (k: 'plan' | 'actual') => {
      const pts = points.flatMap((p, i): [number, number][] => {
        const v = valueOf(p, k);
        return v === null ? [] : [[xAt(i), y(v)]];
      });
      return pts;
    };
    const planPts = line('plan');
    const actualPts = line('actual');
    const base = y(0);

    const p = active !== null && active < n ? points[active] : null;
    const s = p ? sCurveStatus(points, active, tolerance) : null;
    const tip = p
      ? {
          x: xAt(active!),
          y: pointerY ?? plotTop + plotH / 3,
          title: xLabel(p.period),
          rows: [
            ...(showPlan ? [{ name: locale.plan, color: series[0].color, value: asPercent ? `${pct(p.planShare)} · ${String(amount(p.plan))}` : amount(p.plan) }] : []),
            ...(showActual && p.actual !== null
              ? [{ name: locale.actual, color: series[1].color, value: asPercent ? `${pct(p.actualShare)} · ${String(amount(p.actual))}` : amount(p.actual) }]
              : []),
            ...(s ? [{ name: locale.gap, color: 'transparent', value: `${s.gap < 0 ? '−' : '+'}${gapText(s)}` }] : []),
          ],
        }
      : null;

    return (
      <>
        <svg width={width} height={height} className="block" aria-hidden="true">
          <Axes layout={layout} categories={categories} xAt={xAt} xLabel={xLabel} />
          {todayIndex >= 0 && todayIndex < n && (
            <g className="text-[0.6875rem]">
              <line x1={xAt(todayIndex)} x2={xAt(todayIndex)} y1={plotTop} y2={plotTop + plotH} className="stroke-danger" strokeDasharray="3 3" strokeWidth={1} />
              <text x={xAt(todayIndex) + 4} y={plotTop + textPx(10)} className="fill-danger dark:fill-danger-light">
                {dataUntil ?? locale.today}
              </text>
            </g>
          )}
          {p && <line x1={xAt(active!)} x2={xAt(active!)} y1={plotTop} y2={plotTop + plotH} className="stroke-ink/30 dark:stroke-ink-dark/30" strokeWidth={1} />}
          <PlotClip id={clipId} width={width} top={plotTop} plotH={plotH} />
          <g clipPath={`url(#${clipId})`}>
            {showActual && actualPts.length > 1 && (
              <path d={`${linePath(actualPts, true)}L${actualPts[actualPts.length - 1][0]},${base}L${actualPts[0][0]},${base}Z`} style={{ fill: series[1].color }} fillOpacity={0.1} />
            )}
            {showPlan && planPts.length > 0 && (
              <path d={linePath(planPts, true)} fill="none" style={{ stroke: series[0].color }} strokeWidth={2} strokeDasharray="6 4" strokeLinecap="round" />
            )}
            {showActual && actualPts.length > 0 && (
              <path d={linePath(actualPts, true)} fill="none" style={{ stroke: series[1].color }} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
            )}
            {showActual &&
              actualPts.map(([cx0, cy0], i) => (
                <circle key={i} cx={cx0} cy={cy0} r={i === active ? 5 : 3} style={{ fill: series[1].color }} strokeWidth={2} className="stroke-surface dark:stroke-surface-dark" />
              ))}
            {p && showPlan && <circle cx={xAt(active!)} cy={y(valueOf(p, 'plan')!)} r={4} style={{ fill: series[0].color }} strokeWidth={2} className="stroke-surface dark:stroke-surface-dark" />}
          </g>
          {categories.map((_, i) => (
            <rect
              key={i}
              x={left + band * i}
              y={plotTop}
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

  const head =
    summary && status ? (
      <div className="mb-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
        <span>
          <span className="text-ink/65 dark:text-ink-dark/65">{locale.actual} </span>
          <span className="font-semibold tabular-nums">{pct(status.actualShare)}</span>
        </span>
        <span>
          <span className="text-ink/65 dark:text-ink-dark/65">{locale.plan} </span>
          <span className="font-semibold tabular-nums">{pct(status.planShare)}</span>
        </span>
        <span
          className={cx(
            'rounded-full px-2 py-0.5 text-xs font-medium',
            status.status === 'behind'
              ? 'bg-danger/10 text-danger-strong dark:bg-danger/20 dark:text-danger-light'
              : status.status === 'ahead'
                ? 'bg-success/10 text-success-strong dark:bg-success/20 dark:text-success-light'
                : 'bg-black/5 text-ink/75 dark:bg-white/10 dark:text-ink-dark/75'
          )}
        >
          {verdict(status)}
        </span>
        {dataUntil && <span className="text-xs text-ink/65 dark:text-ink-dark/65">{dataUntil}</span>}
      </div>
    ) : null;

  return (
    <ChartFrame
      className={className}
      style={style}
      classNames={classNames}
      styles={styles}
      rootProps={rest}
      height={height}
      loading={loading}
      empty={!points.length}
      allHidden={!showPlan && !showActual}
      onShowAll={showAll}
      header={head}
      legend={position && { position, node: legendNode }}
      frameProps={{
        role: 'group',
        'aria-label': status ? `${ariaLabel}: ${locale.actual} ${pct(status.actualShare)}, ${locale.plan} ${pct(status.planShare)}, ${verdict(status)}${dataUntil ? `, ${dataUntil}` : ''}` : ariaLabel,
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
          caption={total ? `${ariaLabel} (100% = ${String(amount(total))})` : ariaLabel}
          head={[x.name, locale.plan, locale.actual, `${locale.plan} %`, `${locale.actual} %`]}
          rows={points.map((q) => [xLabel(q.period), amount(q.plan), q.actual === null ? '' : amount(q.actual), pct(q.planShare), q.actual === null ? '' : pct(q.actualShare)])}
        />
      }
    >
      {draw}
    </ChartFrame>
  );
}
