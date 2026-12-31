/*
 * SCurveSchedule: the look shared by every framework layer. A schedule table (work items × weeks) with the
 * S-curve drawn over it; the left columns stay in place while the weeks scroll sideways.
 */
import { cx } from '../cx.ts';

/** Parts (classNames / styles keys; data-slot="s-curve-schedule-<part>"). */
export type SCurveSchedulePart = 'root' | 'bar' | 'summary' | 'legend' | 'legend-item' | 'scroll' | 'table' | 'head' | 'row' | 'cell' | 'foot' | 'curve' | 'tooltip' | 'state';

export const SCHEDULE_ROOT = 'text-ink dark:text-ink-dark';
export const SCHEDULE_BAR = 'mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm';
export const SCHEDULE_TITLE = 'me-auto text-base font-semibold';
/** The legend: one entry per curve. */
export const SCHEDULE_LEGEND = 'flex flex-wrap items-center gap-x-4 gap-y-1 text-xs';
/** Where the legend sits outside the bar: its own row above or below the table. */
export const SCHEDULE_LEGEND_ROW = { top: 'mb-2', bottom: 'mt-2' } as const;
/**
 * The legend as a small box over the curve area (placed by the component). Its offsets add the scroll box's
 * scrollbars (--schedule-bar-x / -y, set on the root); a printout has none.
 */
export const SCHEDULE_LEGEND_OVERLAY =
  'absolute z-[12] max-w-[calc(100%-1rem)] rounded-md border border-line bg-surface/95 px-2 py-1 shadow-sm dark:border-line-dark dark:bg-surface-dark/95 print:[--schedule-bar-x:0px] print:[--schedule-bar-y:0px]';
/** A legend entry: a button that hides / shows its curve, or plain text when the legend is not interactive. */
export function scheduleLegendItemClass(interactive: boolean, off: boolean): string {
  return cx(
    'inline-flex items-center gap-1.5 text-ink/70 dark:text-ink-dark/70',
    interactive && 'cursor-pointer rounded px-0.5 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary dark:hover:text-ink-dark',
    // a hidden curve: struck through (the text keeps its contrast)
    off && 'line-through'
  );
}
/** A legend entry whose curve is hidden: left out of the printout, like its curve. */
export const SCHEDULE_LEGEND_OFF = 'print:hidden';
/** The summary (progress, level, expected finish, earned value): lines in the bar, or under the table. */
export const SCHEDULE_SUMMARY = 'flex flex-col gap-y-2 text-sm';
export const SCHEDULE_SUMMARY_PLACE = { top: 'order-last basis-full', bottom: 'mt-3' } as const;
/**
 * The scroll box. A height limit comes in as --schedule-max-h (not an inline max-height, which would beat the
 * print rule): a printout shows the whole table.
 */
export const SCHEDULE_SCROLL =
  'relative max-h-(--schedule-max-h) overflow-auto rounded-lg border border-line bg-surface dark:border-line-dark dark:bg-surface-dark print:max-h-none print:overflow-visible';
// no transitions on the cells: the curve is measured from their sizes as soon as the zoom changes them (a
// reduce-motion page gives every element a tiny transition, which would hand the measurement the old sizes)
export const SCHEDULE_TABLE = 'relative table-fixed border-separate border-spacing-0 text-[0.6875rem] leading-tight [&_td]:transition-none [&_th]:transition-none';

const EDGE = 'border-b border-e border-line dark:border-line-dark';
/** The header block: stays at the top while the rows scroll. */
export const SCHEDULE_HEAD = 'sticky top-0 z-20';
/** Header cells: opaque, so what scrolls under them stays hidden; the left ones also stay in place sideways. */
export function scheduleHeadClass(sticky: boolean): string {
  return cx(EDGE, 'bg-neutral-100 px-1 py-1 text-center font-semibold dark:bg-neutral-800', sticky && 'sticky z-30');
}
/** A cell of the left (fixed) columns. */
export function scheduleLeadClass({ group = false, foot = false, align = 'start' }: { group?: boolean; foot?: boolean; align?: 'start' | 'end' | 'center' } = {}): string {
  return cx(
    EDGE,
    'sticky z-10 px-1.5 py-1',
    foot ? 'bg-neutral-100 font-semibold dark:bg-neutral-800' : 'bg-surface dark:bg-surface-dark',
    group ? 'font-semibold' : !foot && 'font-normal', // a row header (th) is bold by default
    align === 'end' ? 'text-end tabular-nums' : align === 'center' ? 'text-center' : 'text-start'
  );
}
/** A period cell. */
export function schedulePeriodClass({ holiday = false, foot = false }: { holiday?: boolean; foot?: boolean } = {}): string {
  return cx(EDGE, 'p-0 text-center tabular-nums', holiday ? 'bg-warning/35 dark:bg-warning/25' : foot && 'bg-neutral-100 font-semibold dark:bg-neutral-800');
}
/** The filled part of a period cell: the item runs in that period. */
export const SCHEDULE_BAR_CELL = 'm-px rounded-[2px] bg-primary/20 px-0.5 py-0.5 text-ink dark:bg-primary/35 dark:text-ink-dark';
/** The weight done in a period (from the items' progress), under the planned weight; in the actual curve's color. */
export const SCHEDULE_ACTUAL_CELL =
  'm-px rounded-[2px] bg-[color-mix(in_srgb,var(--color-chart-2)_22%,transparent)] px-0.5 py-0.5 text-ink dark:bg-[color-mix(in_srgb,var(--color-chart-2)_35%,transparent)] dark:text-ink-dark';
/** Colors of a deviation level (a cell or a tag); '' for ok or none. */
export function scheduleLevelClass(level: 'ok' | 'warning' | 'critical' | null | undefined): string {
  if (level === 'critical') return 'bg-danger/15 text-danger-strong dark:bg-danger/25 dark:text-danger-light';
  if (level === 'warning') return 'bg-warning/30 text-ink dark:bg-warning/25 dark:text-ink-dark';
  return '';
}
/** A collapsed group's period cell: the sum of its items. */
export const SCHEDULE_GROUP_CELL = 'm-px rounded-[2px] bg-primary/35 px-0.5 py-0.5 font-semibold text-ink dark:bg-primary/55 dark:text-ink-dark';
/** The open / close button of a group: fills the name cell. */
export const SCHEDULE_TOGGLE =
  'flex w-full cursor-pointer items-center gap-1 py-1 pe-1.5 text-start font-semibold hover:bg-black/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary dark:hover:bg-white/10';
export const SCHEDULE_CURVE = 'pointer-events-none absolute start-0 top-0 z-[5] overflow-visible transition-none';
/** The box with the numbers of the period under the pointer. */
export const SCHEDULE_TIP =
  'pointer-events-none absolute z-[15] min-w-40 rounded-md border border-line bg-surface px-3 py-2 text-xs whitespace-nowrap shadow-lg dark:border-line-dark dark:bg-surface-dark';
/** The column under the pointer. */
export const SCHEDULE_HOVER_BAND = 'fill-primary/10 dark:fill-primary/15';
/** The Progress cell as the button that opens the editor: it fills the cell. */
export const SCHEDULE_EDIT_BUTTON =
  'block w-full cursor-pointer px-1.5 py-1 text-end tabular-nums underline decoration-dotted underline-offset-2 hover:bg-black/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary dark:hover:bg-white/10';
/** The grip on the first / last blue cell that changes the start / end when dragged. */
export const SCHEDULE_EDGE = 'absolute inset-y-0 w-1.5 cursor-ew-resize rounded-[2px] hover:bg-primary/40';
