import { useMemo } from 'react';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { ArrowDownRight, ArrowUpRight, Minus, Star } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import Tiny from '../Chart/Tiny.tsx';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { DEFAULT_GRADES, gradeBandsText, gradeOf, rankVendors, scoredCount, trendOf, weightShares, weightedScore } from '@klaveriuzent/essential-ui-core/VendorScorecard/scoreUtils.js';
import type { PartProps, Slot } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, Key, ReactNode } from 'react';
import type { GradeBand, RankedVendor, ScoreCriterion, Scores } from '@klaveriuzent/essential-ui-core/VendorScorecard/scoreUtils.js';

export type { GradeBand, RankedVendor, Scores };

/** Parts of a VendorScorecard (classNames / styles keys; data-slot="vendor-scorecard-<part>"). */
export type VendorScorecardPart =
  | 'root'
  | 'header'
  | 'ring'
  | 'name'
  | 'grade'
  | 'description'
  | 'trend'
  | 'criteria'
  | 'criterion'
  | 'criterion-label'
  | 'bar'
  | 'fill'
  | 'value'
  | 'history';

/** Parts of a VendorScorecard.Compare (data-slot="vendor-scorecard-compare-<part>"). */
export type VendorScorecardComparePart = 'root' | 'table' | 'caption' | 'thead' | 'header-cell' | 'row' | 'cell' | 'select' | 'best' | 'grade' | 'empty' | 'legend';

/** A scoring criterion; weights in any unit (they are normalized), default 1 each. */
export interface VendorCriterion extends ScoreCriterion {
  /** Unique key, also the key in a vendor's scores */
  key: string;
  /** Name shown (default the key) */
  label?: ReactNode;
  /** Weight in any unit. @default 1 */
  weight?: number;
}

/** One point of a vendor's score history: { period, score } or just the score. */
export type VendorHistoryPoint = { period?: string; score: number } | number;

/** The vendor a VendorScorecard shows. */
export interface VendorScorecardVendor {
  /** Vendor name */
  name?: string;
  /** Line under the name */
  description?: ReactNode;
  /** Score per criterion key, on a 0..max scale */
  scores?: Scores;
  /** Overall score per period, oldest first */
  history?: VendorHistoryPoint[];
}

/** One vendor of a VendorScorecard.Compare. */
export interface VendorScorecardCompareVendor extends VendorScorecardVendor {
  /** Unique key (default the name) */
  key?: Key;
}

export interface VendorScorecardProps extends Omit<HTMLAttributes<HTMLElement>, 'className' | 'style' | 'children'>, PartProps<VendorScorecardPart> {
  /** The vendor and its score per criterion */
  vendor?: VendorScorecardVendor;
  /** Criteria and their weights (normalized); criteria without a score are left out. @default [] */
  criteria?: VendorCriterion[];
  /** Top of the criterion scale. @default 5 */
  max?: number;
  /** [minimum score, grade] pairs. @default A ≥ 85, B ≥ 70, C ≥ 55, D */
  grades?: GradeBand[];
  /** Content on the right of the header */
  extra?: ReactNode;
  /** Texts: score, grade, weight, trend, vendor, rank, overall, notScored, best, change(d), scoredOf(n, m) */
  locale?: ComponentLocaleProp<'VendorScorecard'>;
}

export interface VendorScorecardCompareProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children' | 'onSelect'>, PartProps<VendorScorecardComparePart> {
  /** Vendors to compare; sorted from the highest score. @default [] */
  vendors?: VendorScorecardCompareVendor[];
  /** Same as VendorScorecard */
  criteria?: VendorCriterion[];
  /** Same as VendorScorecard. @default 5 */
  max?: number;
  /** Same as VendorScorecard */
  grades?: GradeBand[];
  /** Same as VendorScorecard */
  locale?: ComponentLocaleProp<'VendorScorecard'>;
  /** Makes the vendor name a button (and the row clickable), e.g. to open that vendor's scorecard */
  onSelect?: { onSelect(vendor: RankedVendor<VendorScorecardCompareVendor>): void }['onSelect'];
  /** Rank vendors that miss a criterion score too; false leaves them without a rank, after the others. @default true */
  rankIncomplete?: boolean;
  /** Table name (shown above the table); without it the table is still named by locale.tableLabel */
  caption?: ReactNode;
  /** Shows placeholder rows while the vendors load. @default false */
  loading?: boolean;
  /** Text when there are no vendors (default locale.empty) */
  empty?: ReactNode;
  /** Key of the best-value star and how the score is calculated, under the table. @default true */
  legend?: boolean;
}

export interface VendorScorecardGradeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** The grade letter; nothing shows without it */
  grade?: string | null;
  /** Badge size. @default 'default' */
  size?: 'default' | 'small';
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ArrowDownRight, ArrowUpRight, Minus, Star };

const DEFAULT_LOCALE: ComponentLocale<'VendorScorecard'> = {
  score: 'Score',
  grade: 'Grade',
  weight: 'Weight',
  trend: 'Trend',
  vendor: 'Vendor',
  rank: 'Rank',
  overall: 'Overall',
  notScored: 'Not scored',
  best: 'Best in this criterion',
  // delta: the change as a number (for the sign); text: the same change formatted for the number locale
  change: (delta, text = String(delta)) => (delta === 0 ? 'No change since last period' : `${delta > 0 ? '+' : ''}${text} since last period`),
  of: (max) => `of ${max}`,
  tableLabel: 'Vendor comparison',
  open: (name) => `Open scorecard of ${name}`,
  scoredOf: (scored, total) => `scored ${scored} of ${total}`,
  notRanked: 'Not ranked: not fully scored',
  tie: 'tie',
  empty: 'No vendors to compare yet.',
  loading: 'Loading vendor data…',
  howCalculated: (max, bands) => `How it is calculated: overall = Σ(score ÷ ${max} × weight) ÷ Σ weight × 100; criteria not scored are left out. Grades: ${bands}.`,
  trendSummary: (name, values, change) => `Trend ${name}: ${values} (${change})`,
};

const signed = (delta: number, text: string): string => `${delta > 0 ? '+' : ''}${text}`;

// grade colors (with the letter itself always shown)
const GRADE_TONE: Partial<Record<string, string>> = {
  A: 'bg-success/15 text-success-strong dark:text-success-light',
  B: 'bg-primary/12 text-primary-strong dark:text-primary-light',
  C: 'bg-warning/15 text-[var(--fg-warning)]',
  D: 'bg-danger/12 text-danger-strong dark:text-danger-light',
};
const RING: Partial<Record<string, string>> = { A: 'var(--color-success)', B: 'var(--color-primary)', C: 'var(--fg-warning)', D: 'var(--color-danger)' };

const numberText = (v: number, numberLocale: string | undefined, digits = 1, fixed = false): string => {
  try {
    return new Intl.NumberFormat(numberLocale, { maximumFractionDigits: digits, minimumFractionDigits: fixed ? digits : 0 }).format(v);
  } catch {
    return String(v);
  }
};

function GradeBadge({ grade, size = 'default', className, style, ...rest }: VendorScorecardGradeProps) {
  if (!grade) return null;
  return (
    <span
      {...rest}
      className={tw(
        cx(
          'inline-flex items-center justify-center rounded-md font-semibold',
          size === 'small' ? 'h-6 min-w-6 px-1 text-xs' : 'h-8 min-w-8 px-1.5 text-sm',
          GRADE_TONE[grade] ?? 'bg-black/[0.06] dark:bg-white/10'
        ),
        className
      )}
      style={style}
    >
      {grade}
    </span>
  );
}

/** Circular score 0..100 with the number in the middle. */
function ScoreRing({ score, grade, label, numberLocale, slot }: { score: number | null; grade: string | null; label: string; numberLocale: string | undefined; slot: Slot<VendorScorecardPart> }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const filled = score === null ? 0 : (score / 100) * c;
  return (
    <div {...slot('ring', 'relative size-24 shrink-0')} role="img" aria-label={label}>
      <svg viewBox="0 0 80 80" className="size-full -rotate-90">
        <circle cx="40" cy="40" r={r} fill="none" strokeWidth="7" className="stroke-black/[0.07] dark:stroke-white/12" />
        <circle cx="40" cy="40" r={r} fill="none" strokeWidth="7" strokeLinecap="round" stroke={(grade === null ? undefined : RING[grade]) ?? 'var(--color-secondary)'} strokeDasharray={`${filled} ${c}`} />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl leading-none font-semibold tabular-nums">{score === null ? '—' : numberText(score, numberLocale)}</span>
        <span className="text-[11px] text-ink/65 dark:text-ink-dark/65">/ 100</span>
      </span>
    </div>
  );
}

/**
 * One vendor's evaluation: an overall score out of 100 and its grade, the score per criterion with
 * its weight, and the trend over the last periods.
 *
 * @param {{ name, description?, scores: {[criterionKey]: number}, history?: ({period, score}|number)[] }} vendor
 * @param {{ key, label, weight? }[]} criteria   weights in any unit (normalized), default 1 each
 * @param {number} max                          top of the criterion scale (default 5)
 * @param {[number, string][]} grades           [minimum score, grade] pairs (default A ≥ 85, B ≥ 70, C ≥ 55, D)
 * @param {React.ReactNode} extra               content on the right of the header
 * @param {object} locale
 * @param {object} classNames / styles   class / style per part: root, header, ring, name, grade, description, trend,
 *        criteria, criterion, criterion-label, bar, fill, value, history
 *        (parts carry data-slot="vendor-scorecard-<part>")
 * Defaults for every VendorScorecard can come from <ConfigProvider components={{ VendorScorecard: {...} }}>.
 */
export default function VendorScorecard(props: VendorScorecardProps) {
  const { vendor = {}, criteria = [], max = 5, grades = DEFAULT_GRADES, extra, locale: localeProp, className, style, classNames, styles, ...rest } = useComponentProps('VendorScorecard', props);
  const slot = slots('vendor-scorecard', { className, style, classNames, styles });
  const { ArrowDownRight, ArrowUpRight, Minus } = useIcons(ICONS);
  const locale = useComponentLocale('VendorScorecard', DEFAULT_LOCALE, localeProp);
  const { numberLocale } = useFormatLocale();
  const score = weightedScore(vendor.scores, criteria, max);
  const grade = gradeOf(score, grades);
  const shares = weightShares(criteria);
  const history: { period?: string; score: number }[] = (vendor.history ?? []).map((h) => (typeof h === 'number' ? { score: h } : h));
  const trend = trendOf(history);
  const { scored, total } = scoredCount(vendor.scores, criteria);
  const partial = score !== null && scored < total ? locale.scoredOf(scored, total) : null;

  return (
    <section
      aria-label={vendor.name}
      {...rest}
      {...slot('root', 'rounded-lg border border-line bg-surface p-4 text-ink sm:p-5 dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark')}
    >
      <div {...slot('header', 'flex flex-wrap items-center gap-4')}>
        <ScoreRing slot={slot} score={score} grade={grade} numberLocale={numberLocale} label={score === null ? locale.notScored : `${locale.score} ${numberText(score, numberLocale)} / 100, ${locale.grade} ${grade}${partial ? `, ${partial}` : ''}`} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 {...slot('name', 'truncate text-base font-semibold')}>{vendor.name}</h3>
            <GradeBadge grade={grade} {...slot('grade')} />
          </div>
          {vendor.description && <p {...slot('description', 'text-sm text-ink/65 dark:text-ink-dark/65')}>{vendor.description}</p>}
          {partial && <p className="text-xs text-ink/65 dark:text-ink-dark/65">{partial}</p>}
          {trend.delta !== null && (
            <p
              {...slot(
                'trend',
                cx(
                  'mt-1 inline-flex items-center gap-1 text-sm',
                  trend.delta === 0 ? 'text-ink/65 dark:text-ink-dark/65' : trend.delta > 0 ? 'text-success dark:text-success-light' : 'text-danger dark:text-danger-light'
                )
              )}
            >
              {trend.delta === 0 ? (
                <Minus className="size-4" aria-hidden="true" />
              ) : trend.delta > 0 ? (
                <ArrowUpRight className="size-4" aria-hidden="true" />
              ) : (
                <ArrowDownRight className="size-4" aria-hidden="true" />
              )}
              {locale.change(trend.delta, numberText(trend.delta, numberLocale))}
            </p>
          )}
        </div>
        {extra}
      </div>

      <dl {...slot('criteria', 'mt-5 grid gap-3')}>
        {criteria.map((c, i) => {
          const v = vendor.scores?.[c.key];
          const has = typeof v === 'number' && Number.isFinite(v);
          return (
            <div key={c.key} {...slot('criterion', 'grid grid-cols-[minmax(7rem,10rem)_1fr_auto] items-center gap-x-3')}>
              <dt {...slot('criterion-label', 'min-w-0 text-sm')}>
                <div className="truncate">{c.label ?? c.key}</div>
                <div className="text-xs text-ink/65 dark:text-ink-dark/65">
                  {locale.weight} {shares[i]}%
                </div>
              </dt>
              <dd {...slot('bar', 'h-2 overflow-hidden rounded-full bg-black/[0.07] dark:bg-white/12')} aria-hidden="true">
                {has && <div {...slot('fill', 'h-full rounded-full bg-primary', { width: `${(Math.min(max, Math.max(0, v)) / max) * 100}%` })} />}
              </dd>
              <dd {...slot('value', 'w-14 text-right text-sm font-medium tabular-nums')}>
                {has ? (
                  <>
                    {numberText(v, numberLocale, 1, true)}
                    <span className="text-xs font-normal text-ink/65 dark:text-ink-dark/65"> / {max}</span>
                  </>
                ) : (
                  <span className="text-ink/65 dark:text-ink-dark/65">
                    <span aria-hidden="true">—</span>
                    <span className="sr-only">{locale.notScored}</span>
                  </span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>

      {history.length > 1 && (
        <div {...slot('history', 'mt-5 border-t border-line pt-3 dark:border-line-dark')}>
          <div className="mb-1 flex items-center justify-between text-xs text-ink/65 dark:text-ink-dark/65">
            <span>{locale.trend}</span>
            <span>
              {history[0].period} – {history[history.length - 1].period}
            </span>
          </div>
          <Tiny.Area data={history.map((h) => h.score)} height={44} smooth aria-label={`${locale.trend}: ${history.map((h) => `${h.period ?? ''} ${numberText(h.score, numberLocale)}`).join(', ')}`} />
        </div>
      )}
    </section>
  );
}

/**
 * Several vendors side by side: one row per vendor, one column per criterion, the best value per
 * criterion marked, and the overall score, grade and rank. Best vendor first.
 *
 * @param {{ key, name, scores, history? }[]} vendors
 * @param {{ key, label, weight? }[]} criteria
 * @param {(vendor) => void} onSelect   makes the vendor name a button and the row clickable (e.g. open the vendor's scorecard)
 * @param {boolean} rankIncomplete       false: vendors missing a criterion score get no rank (default true)
 * @param {ReactNode} caption            table name shown above it (else locale.tableLabel, read by screen readers only)
 * @param {boolean} loading              placeholder rows while loading
 * @param {ReactNode} empty              text when there are no vendors
 * @param {boolean} legend               star key and how the score is calculated, under the table (default true)
 * @param {object} classNames / styles   class / style per part: root, table, caption, thead, header-cell, row, cell, select, best,
 *        grade, empty, legend
 *        (parts carry data-slot="vendor-scorecard-compare-<part>")
 * Defaults can come from <ConfigProvider components={{ 'VendorScorecard.Compare': {...} }}>.
 */
function VendorScorecardCompare(props: VendorScorecardCompareProps) {
  const {
    vendors = [],
    criteria = [],
    max = 5,
    grades = DEFAULT_GRADES,
    onSelect,
    rankIncomplete = true,
    caption,
    loading = false,
    empty,
    legend = true,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest
  } = useComponentProps('VendorScorecard.Compare', props);
  const slot = slots('vendor-scorecard-compare', { className, style, classNames, styles });
  const { Star } = useIcons(ICONS);
  const locale = useComponentLocale('VendorScorecard', DEFAULT_LOCALE, localeProp);
  const { numberLocale } = useFormatLocale();
  const rows = useMemo(() => rankVendors(vendors, criteria, { max, grades, rankIncomplete }), [vendors, criteria, max, grades, rankIncomplete]);
  const shares = weightShares(criteria);
  const fmt = (v: number): string => numberText(v, numberLocale);
  // part props worked out once, not per cell
  const rowProps = slot('row', cx('border-b border-line last:border-b-0 dark:border-line-dark', onSelect && 'group/row cursor-pointer hover:bg-black/[0.025] dark:hover:bg-white/[0.04]'));
  const cellCache: Record<string, string> = {};
  const cellCls = (base: string) => (cellCache[base] ??= slot.cls('cell', base));
  const cellSty = slot.sty('cell');
  const bestProps = slot('best', 'inline-flex items-center gap-1 bg-success/12 font-semibold text-success-strong dark:text-success-light');
  const selectProps = slot(
    'select',
    'rounded-sm text-left font-medium text-primary-strong underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:text-primary-light dark:focus-visible:outline-primary-light'
  );
  // rank and vendor stay in view while the criteria scroll sideways on narrow screens
  const stickyRank = 'sticky left-0 z-[1] w-12 min-w-12';
  const stickyName = 'sticky left-12 z-[1]';
  // the sticky cells cover what scrolls under them, so they take the row's hover shade as a solid color
  const stickyBody = cx(
    'bg-surface dark:bg-surface-dark',
    onSelect && 'group-hover/row:bg-[color-mix(in_srgb,var(--color-surface),black_2.5%)] dark:group-hover/row:bg-[color-mix(in_srgb,var(--color-surface-dark),white_4%)]'
  );
  const cols = criteria.length + 5;
  const anyBest = rows.some((r) => criteria.some((c) => r.best?.[c.key]));
  const notScored = (
    <span className="text-ink/65 dark:text-ink-dark/65">
      <span aria-hidden="true">—</span>
      <span className="sr-only">{locale.notScored}</span>
    </span>
  );

  return (
    <div {...rest} {...slot('root', 'relative overflow-hidden rounded-lg border border-line bg-surface text-ink dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark')}>
      <span className="sr-only" role="status">
        {loading ? locale.loading : ''}
      </span>
      <div className="relative overflow-x-auto">
        <table {...slot('table', 'w-full border-collapse text-sm')} aria-busy={loading || undefined}>
          <caption {...slot('caption', caption ? 'caption-top px-3 py-2 text-left font-medium' : 'sr-only')}>{caption ?? locale.tableLabel}</caption>
          <thead {...slot('thead', 'border-b border-line bg-page text-ink/70 dark:border-line-dark dark:bg-page-dark dark:text-ink-dark/70')}>
            <tr>
              <th scope="col" {...slot('header-cell', cx(stickyRank, 'bg-page px-3 py-2 text-center font-medium dark:bg-page-dark'))}>
                {locale.rank}
              </th>
              <th scope="col" {...slot('header-cell', cx(stickyName, 'bg-page px-3 py-2 text-left font-medium dark:bg-page-dark'))}>
                {locale.vendor}
              </th>
              {criteria.map((c, i) => (
                <th scope="col" key={c.key} {...slot('header-cell', 'px-3 py-2 text-right font-medium whitespace-nowrap')}>
                  {c.label ?? c.key}
                  <div className="text-xs font-normal text-ink/65 dark:text-ink-dark/65">
                    <span className="sr-only">{locale.weight} </span>
                    {shares[i]}%
                  </div>
                </th>
              ))}
              <th scope="col" {...slot('header-cell', 'px-3 py-2 text-right font-medium')}>
                {locale.overall}
              </th>
              <th scope="col" {...slot('header-cell', 'px-3 py-2 text-center font-medium')}>
                {locale.grade}
              </th>
              <th scope="col" {...slot('header-cell', 'w-36 min-w-32 px-3 py-2 text-left font-medium')}>
                {locale.trend}
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [0, 1, 2].map((i) => (
                <tr key={i} aria-hidden="true" className="border-b border-line last:border-b-0 dark:border-line-dark">
                  <td colSpan={cols} className="px-3 py-3">
                    <div className="h-4 rounded bg-black/[0.06] motion-safe:animate-pulse dark:bg-white/10" />
                  </td>
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={cols} {...slot('empty', 'px-3 py-8 text-center text-ink/65 dark:text-ink-dark/65')}>
                  {empty ?? locale.empty}
                </td>
              </tr>
            ) : (
              rows.map((v) => {
                const history = (v.history ?? []).map((h) => (typeof h === 'number' ? h : h.score));
                const delta = history.length > 1 ? trendOf(history).delta : null;
                const deltaText = delta === null ? '' : signed(delta, fmt(delta));
                const name = v.name ?? String(v.key ?? '');
                return (
                  <tr key={v.key ?? v.name} onClick={onSelect ? () => onSelect(v) : undefined} {...rowProps}>
                    <td
                      data-slot="vendor-scorecard-compare-cell"
                      className={cellCls(cx(stickyRank, stickyBody, 'px-3 py-2.5 text-center font-semibold text-ink/65 tabular-nums dark:text-ink-dark/65'))}
                      style={cellSty}
                    >
                      {v.rank === null ? (
                        <>
                          <span aria-hidden="true">—</span>
                          <span className="sr-only">{locale.notRanked}</span>
                        </>
                      ) : (
                        <>
                          {v.rank}
                          {v.tied && <span className="block text-[11px] font-normal">({locale.tie})</span>}
                        </>
                      )}
                    </td>
                    <th scope="row" data-slot="vendor-scorecard-compare-cell" className={cellCls(cx(stickyName, stickyBody, 'px-3 py-2.5 text-left font-medium'))} style={cellSty}>
                      {onSelect ? (
                        <button
                          type="button"
                          aria-label={locale.open(name)}
                          onClick={(e) => {
                            // the row's own click would select it a second time
                            e.stopPropagation();
                            onSelect(v);
                          }}
                          {...selectProps}
                        >
                          {v.name}
                        </button>
                      ) : (
                        v.name
                      )}
                      {v.description && <div className="text-xs font-normal text-ink/65 dark:text-ink-dark/65">{v.description}</div>}
                    </th>
                    {criteria.map((c) => {
                      const val = v.scores?.[c.key];
                      const best = v.best?.[c.key];
                      return (
                        <td key={c.key} data-slot="vendor-scorecard-compare-cell" className={cellCls('px-3 py-2.5 text-right tabular-nums')} style={cellSty}>
                          {typeof val === 'number' && Number.isFinite(val) ? (
                            <span {...(best ? { ...bestProps, className: tw('rounded px-1.5 py-0.5', bestProps.className) } : { className: 'rounded px-1.5 py-0.5' })} title={best ? locale.best : undefined}>
                              {best && <Star className="size-3.5 shrink-0" fill="currentColor" aria-hidden="true" />}
                              {numberText(val, numberLocale, 1, true)}
                              {best && <span className="sr-only"> ({locale.best})</span>}
                            </span>
                          ) : (
                            notScored
                          )}
                        </td>
                      );
                    })}
                    <td data-slot="vendor-scorecard-compare-cell" className={cellCls('px-3 py-2.5 text-right font-semibold tabular-nums')} style={cellSty}>
                      {v.score === null ? (
                        notScored
                      ) : (
                        <>
                          {fmt(v.score)}
                          {v.scored < v.total && <div className="text-xs font-normal whitespace-nowrap text-ink/65 dark:text-ink-dark/65">{locale.scoredOf(v.scored, v.total)}</div>}
                        </>
                      )}
                    </td>
                    <td data-slot="vendor-scorecard-compare-cell" className={cellCls('px-3 py-2.5 text-center')} style={cellSty}>
                      <GradeBadge grade={v.grade} size="small" {...slot('grade')} />
                    </td>
                    <td data-slot="vendor-scorecard-compare-cell" className={cellCls('px-3 py-1')} style={cellSty}>
                      {history.length > 1 ? (
                        <div className="flex items-center gap-2">
                          <div className="min-w-0 flex-1">
                            <Tiny.Line data={history} height={28} tooltip={false} aria-label={locale.trendSummary(name, history.map(fmt).join(', '), deltaText)} />
                          </div>
                          <span className="text-xs text-ink/65 tabular-nums dark:text-ink-dark/65" aria-hidden="true">
                            {deltaText}
                          </span>
                        </div>
                      ) : null}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {legend && !loading && rows.length > 0 && criteria.length > 0 && (
        <div {...slot('legend', 'grid gap-1 border-t border-line px-3 py-2 text-xs text-ink/65 dark:border-line-dark dark:text-ink-dark/65')}>
          {anyBest && (
            <p className="inline-flex items-center gap-1">
              <Star className="size-3.5 shrink-0 text-success-strong dark:text-success-light" fill="currentColor" aria-hidden="true" />
              {locale.best}
            </p>
          )}
          <p>{locale.howCalculated(fmt(max), gradeBandsText(grades, fmt))}</p>
        </div>
      )}
    </div>
  );
}

VendorScorecard.Compare = VendorScorecardCompare;
VendorScorecard.Grade = GradeBadge;
