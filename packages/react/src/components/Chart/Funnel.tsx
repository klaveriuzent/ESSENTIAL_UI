import { useMemo, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { ChartFrame, ChartPart, ChartTooltip, DataTable, fieldMeta, keyboardProps } from './ChartFrame.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { formatLocaleNumber, formatPercent, funnelStages, rampIndex } from '@klaveriuzent/essential-ui-core/Chart/chartLayouts.js';
import { ORDINAL_BG, ORDINAL_FILL } from '@klaveriuzent/essential-ui-core/Chart/chartRamps.js';
import { textWidth, truncate, textPx } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import type { ChartCommonProps, ChartField, ChartPartName } from './ChartFrame.tsx';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { FunnelStage } from '@klaveriuzent/essential-ui-core/Chart/chartLayouts.js';
import type { ReactNode } from 'react';

/** Parts of a Funnel chart (classNames / styles keys; data-slot="chart-<part>"). */
export type FunnelPart = Exclude<ChartPartName, 'axis'>;

export interface FunnelProps<T extends object = Record<string, unknown>> extends Omit<ChartCommonProps<FunnelPart>, 'color' | 'legend'> {
  /** Data rows, one per stage (data order = stage order). @default [] */
  data?: readonly T[];
  /** Stage name field */
  xField: ChartField<T>;
  /** Value field */
  yField: ChartField<T>;
  /** A second value per stage (e.g. last period), drawn as a dashed outline */
  compareField?: ChartField<T>;
  /** vertical: stages top to bottom; horizontal: left to right. @default 'vertical' */
  layout?: 'vertical' | 'horizontal';
  /** Show the conversion % between stages. @default true */
  conversion?: boolean;
  /** One color for every stage instead of the blue steps, or a list with one color per stage (in data order) */
  color?: string | string[];
  /** Chart height (px). @default 300 */
  height?: number;
  /** Texts: conversion, ofFirst, stage, next (conversion text in the drawing), ariaLabel */
  locale?: ComponentLocaleProp<'Funnel'>;
}

const DEFAULT_LOCALE = {
  conversion: 'Conversion',
  ofFirst: 'Of first stage',
  stage: 'Stage',
  next: (percent: string) => `${percent} continue`,
  ariaLabel: 'Funnel chart',
};

// steps of the ordinal ramp used: the lighter ones fall below 3:1 against the surface
const RAMP_STEPS = 5;
// horizontal columns narrower than this switch to the vertical layout (labels would be cut)
const MIN_COLUMN = 72;

/**
 * Funnel: how many items reach each stage of a process (e.g. PR → PO → GR → Invoice), with the
 * conversion from one stage to the next. Stages are ordered, so they take one hue in steps.
 *
 * @param {object[]} data
 * @param {string} xField           stage name field (stages keep the data order)
 * @param {string} yField           value field
 * @param {string} compareField     optional second value per stage (e.g. last period), drawn as a dashed outline
 * @param {'vertical'|'horizontal'} layout   vertical: stages top to bottom (default); horizontal: left to right
 * @param {boolean} conversion      show the conversion % between stages (default true)
 * @param {string|string[]} color   one color for every stage instead of the blue steps, or one per stage
 * @param {object} meta             { [field]: { alias, formatter } }
 * @param {number} height           default 300
 */
export default function Funnel<T extends object = Record<string, unknown>>(props: FunnelProps<T>) {
  const {
  data = [],
  xField,
  yField,
  compareField,
  layout = 'vertical',
  conversion = true,
  color,
  meta,
  height = 300,
  loading = false,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabelProp,
  ...rest // id, data-* reach the root element
  } = useComponentProps('Funnel', props);
  const locale = useComponentLocale('Funnel', DEFAULT_LOCALE, localeProp);
  const ariaLabel = ariaLabelProp ?? locale.ariaLabel;
  const { numberLocale } = useFormatLocale();
  const stages = useMemo(() => funnelStages(data, xField, yField, compareField), [data, xField, yField, compareField]);
  const [active, setActive] = useState<number | null>(null);
  const [pointer, setPointer] = useState<number | null>(null);

  const y = fieldMeta(meta, yField);
  const cmp = fieldMeta(meta, compareField);
  const x = fieldMeta(meta, xField, locale.stage);
  const fmt = (v: number | null): ReactNode => (v == null ? '' : y.format ? y.format(v) : formatLocaleNumber(v, numberLocale));
  const pct = (r: number | null): string => formatPercent(r, numberLocale);
  const n = stages.length;
  const max = Math.max(0, ...stages.map((s) => Math.max(s.value ?? 0, s.compare ?? 0)));
  const colorAt = (i: number): string | undefined => (Array.isArray(color) ? (color.length ? color[i % color.length] : undefined) : color);
  const fillClass = (i: number): string => (colorAt(i) ? '' : ORDINAL_FILL[rampIndex(i, n, RAMP_STEPS)]);
  const nextText = (r: number | null): string => (typeof locale.next === 'function' ? locale.next(pct(r)) : `${pct(r)} ${locale.next ?? ''}`.trim());

  const tipRows = (s: FunnelStage, i: number) => [
    { name: y.name, color: colorAt(i) ?? 'var(--color-chart-1)', value: fmt(s.value) },
    ...(compareField ? [{ name: cmp.name, color: 'var(--color-ink)', value: fmt(s.compare) }] : []),
    ...(s.ofFirst != null ? [{ name: locale.ofFirst, color: 'transparent', value: pct(s.ofFirst) }] : []),
    ...(s.fromPrev != null ? [{ name: locale.conversion, color: 'transparent', value: pct(s.fromPrev) }] : []),
  ];

  const draw = (width: number) => {
    // on a narrow screen a horizontal funnel is drawn top to bottom
    const vertical = layout !== 'horizontal' || (n > 0 && (width - 12 * (n - 1)) / n < MIN_COLUMN);
    if (vertical) {
      const gap = textPx(10);
      const rowH = n ? (height - gap * (n - 1)) / n : 0;
      const twoLines = rowH >= textPx(34);
      const labelW = Math.min(width * 0.35, Math.max(...stages.map((s) => Math.max(textWidth(s.name), textWidth(fmt(s.value)) + (twoLines ? 0 : textWidth(s.name) + 12)))) + 16);
      const convW = conversion && n > 1 ? Math.min(width * 0.3, Math.max(...stages.map((s) => (s.fromPrev == null ? 0 : textWidth(nextText(s.fromPrev))))) + 12) : 0;
      const areaX = labelW;
      const areaW = Math.max(0, width - labelW - convW - 8);
      const cx0 = areaX + areaW / 2;
      const wOf = (v: number | null) => (max > 0 && v != null && v > 0 ? Math.max(2, (v / max) * areaW) : 0);
      const top = (i: number) => i * (rowH + gap);

      const tip =
        active != null && active < n
          ? { x: cx0 + wOf(stages[active].value) / 2, y: pointer ?? top(active) + rowH / 2, title: stages[active].name, rows: tipRows(stages[active], active) }
          : null;

      return (
        <>
          <svg width={width} height={height} className="block" aria-hidden="true">
            {active != null && <rect x={0} y={top(active) - gap / 2} width={width} height={rowH + gap} className="fill-ink/5 dark:fill-ink-dark/10" />}
            {/* connectors: the narrowing between two stages */}
            {stages.slice(1).map((s, k) => {
              const a = stages[k];
              const wa = wOf(a.value);
              const wb = wOf(s.value);
              const y0 = top(k) + rowH;
              const y1 = top(k + 1);
              return (
                <path
                  key={`c${k}`}
                  d={`M${cx0 - wa / 2} ${y0}L${cx0 + wa / 2} ${y0}L${cx0 + wb / 2} ${y1}L${cx0 - wb / 2} ${y1}Z`}
                  className="fill-ink/[0.07] dark:fill-ink-dark/10"
                />
              );
            })}
            {stages.map((s, i) => {
              const w = wOf(s.value);
              return (
                <g key={s.name}>
                  {w > 0 && (
                    <rect
                      x={cx0 - w / 2}
                      y={top(i)}
                      width={w}
                      height={rowH}
                      rx={Math.min(4, rowH / 2)}
                      className={cx(fillClass(i), active != null && active !== i && 'opacity-60', 'transition-opacity')}
                      style={colorAt(i) ? { fill: colorAt(i) } : undefined}
                    />
                  )}
                  {compareField && s.compare != null && s.compare > 0 && (
                    <rect
                      x={cx0 - wOf(s.compare) / 2}
                      y={top(i) + 1}
                      width={wOf(s.compare)}
                      height={rowH - 2}
                      rx={Math.min(4, rowH / 2)}
                      fill="none"
                      strokeWidth={1.5}
                      strokeDasharray="4 3"
                      className="stroke-ink/60 dark:stroke-ink-dark/70"
                    />
                  )}
                  <text x={labelW - 12} y={top(i) + rowH / 2} textAnchor="end" className="text-[0.75rem]">
                    {twoLines ? (
                      <>
                        <tspan x={labelW - 12} dy="-0.25em" className="fill-ink/70 dark:fill-ink-dark/70">
                          {truncate(s.name, labelW - 16)}
                        </tspan>
                        <tspan x={labelW - 12} dy="1.25em" className="fill-ink font-semibold tabular-nums dark:fill-ink-dark">
                          {fmt(s.value)}
                        </tspan>
                      </>
                    ) : (
                      <tspan dy="0.32em">
                        <tspan className="fill-ink/70 dark:fill-ink-dark/70">{truncate(s.name, Math.max(16, labelW - 24 - textWidth(fmt(s.value))))} </tspan>
                        <tspan className="fill-ink font-semibold tabular-nums dark:fill-ink-dark">{fmt(s.value)}</tspan>
                      </tspan>
                    )}
                  </text>
                  {conversion && i > 0 && s.fromPrev != null && (
                    <text x={width - 4} y={top(i) - gap / 2} dy="0.32em" textAnchor="end" className="fill-ink/70 text-[0.75rem] tabular-nums dark:fill-ink-dark/70">
                      {truncate(nextText(s.fromPrev), convW - 4)}
                    </text>
                  )}
                </g>
              );
            })}
            {stages.map((s, i) => (
              <rect
                key={`h${i}`}
                x={0}
                y={top(i) - gap / 2}
                width={width}
                height={rowH + gap}
                fill="transparent"
                onPointerEnter={() => setActive(i)}
                onPointerMove={(e) => setPointer(e.clientY - e.currentTarget.ownerSVGElement!.getBoundingClientRect().top)}
              />
            ))}
          </svg>
          {tip && <ChartTooltip {...tip} width={width} height={height} />}
        </>
      );
    }

    // horizontal: stages left to right, bars centered vertically
    const gap = 12;
    const labelH = textPx(40);
    const convH = conversion && n > 1 ? textPx(20) : 0;
    const colW = n ? (width - gap * (n - 1)) / n : 0;
    const areaTop = convH;
    const areaH = Math.max(0, height - labelH - convH);
    const cy0 = areaTop + areaH / 2;
    const hOf = (v: number | null) => (max > 0 && v != null && v > 0 ? Math.max(2, (v / max) * areaH) : 0);
    const left = (i: number) => i * (colW + gap);
    const tip =
      active != null && active < n
        ? { x: left(active) + colW / 2, y: pointer ?? cy0, title: stages[active].name, rows: tipRows(stages[active], active) }
        : null;
    return (
      <>
        <svg width={width} height={height} className="block" aria-hidden="true">
          {active != null && <rect x={left(active) - gap / 2} y={0} width={colW + gap} height={height} className="fill-ink/5 dark:fill-ink-dark/10" />}
          {stages.slice(1).map((s, k) => {
            const ha = hOf(stages[k].value);
            const hb = hOf(s.value);
            const x0 = left(k) + colW;
            const x1 = left(k + 1);
            return (
              <path key={`c${k}`} d={`M${x0} ${cy0 - ha / 2}L${x1} ${cy0 - hb / 2}L${x1} ${cy0 + hb / 2}L${x0} ${cy0 + ha / 2}Z`} className="fill-ink/[0.07] dark:fill-ink-dark/10" />
            );
          })}
          {stages.map((s, i) => {
            const h = hOf(s.value);
            return (
              <g key={s.name}>
                {h > 0 && (
                  <rect
                    x={left(i)}
                    y={cy0 - h / 2}
                    width={colW}
                    height={h}
                    rx={Math.min(4, colW / 2)}
                    className={cx(fillClass(i), active != null && active !== i && 'opacity-60', 'transition-opacity')}
                    style={colorAt(i) ? { fill: colorAt(i) } : undefined}
                  />
                )}
                {compareField && s.compare != null && s.compare > 0 && (
                  <rect
                    x={left(i) + 1}
                    y={cy0 - hOf(s.compare) / 2}
                    width={colW - 2}
                    height={hOf(s.compare)}
                    rx={Math.min(4, colW / 2)}
                    fill="none"
                    strokeWidth={1.5}
                    strokeDasharray="4 3"
                    className="stroke-ink/60 dark:stroke-ink-dark/70"
                  />
                )}
                <text x={left(i) + colW / 2} y={height - labelH + textPx(16)} textAnchor="middle" className="fill-ink/70 text-[0.75rem] dark:fill-ink-dark/70">
                  {truncate(s.name, colW + gap - 4)}
                </text>
                <text x={left(i) + colW / 2} y={height - labelH + textPx(32)} textAnchor="middle" className="fill-ink text-[0.75rem] font-semibold tabular-nums dark:fill-ink-dark">
                  {fmt(s.value)}
                </text>
                {conversion && i > 0 && s.fromPrev != null && (
                  <text x={left(i) - gap / 2} y={textPx(12)} textAnchor="middle" className="fill-ink/70 text-[0.75rem] tabular-nums dark:fill-ink-dark/70">
                    {truncate(nextText(s.fromPrev), colW + gap - 4)}
                  </text>
                )}
              </g>
            );
          })}
          {stages.map((s, i) => (
            <rect
              key={`h${i}`}
              x={left(i) - gap / 2}
              y={0}
              width={colW + gap}
              height={height}
              fill="transparent"
              onPointerEnter={() => setActive(i)}
              onPointerMove={(e) => setPointer(e.clientY - e.currentTarget.ownerSVGElement!.getBoundingClientRect().top)}
            />
          ))}
        </svg>
        {tip && <ChartTooltip {...tip} width={width} height={height} />}
      </>
    );
  };

  const legendNode = compareField && (
    <ChartPart as="ul" part="legend" className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink/70 dark:text-ink-dark/70">
      <ChartPart as="li" part="legend-item" className="inline-flex items-center gap-1.5">
        <span aria-hidden="true" className={cx('size-2.5 rounded-sm', Array.isArray(color) ? 'bg-ink/45 dark:bg-ink-dark/50' : !color && ORDINAL_BG[2])} style={typeof color === 'string' && color ? { background: color } : undefined} />
        {y.name}
      </ChartPart>
      <ChartPart as="li" part="legend-item" className="inline-flex items-center gap-1.5">
        <span aria-hidden="true" className="size-2.5 rounded-sm border-[1.5px] border-dashed border-ink/60 dark:border-ink-dark/70" />
        {cmp.name}
      </ChartPart>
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
      empty={!n || max <= 0}
      legend={legendNode ? { position: 'top', node: legendNode } : null}
      frameProps={{
        role: 'group',
        'aria-label': ariaLabel,
        'aria-roledescription': 'chart',
        className: 'relative rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        onPointerLeave: () => {
          setActive(null);
          setPointer(null);
        },
        ...keyboardProps(n, active, (i) => {
          setPointer(null);
          setActive(i);
        }),
      }}
      table={
        <DataTable
          caption={ariaLabel}
          head={[x.name, y.name, ...(compareField ? [cmp.name] : []), locale.ofFirst, locale.conversion]}
          rows={stages.map((s) => [s.name, fmt(s.value), ...(compareField ? [fmt(s.compare)] : []), pct(s.ofFirst), pct(s.fromPrev)])}
        />
      }
    >
      {draw}
    </ChartFrame>
  );
}
