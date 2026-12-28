/*
 * Steps look, shared by every framework layer: the numbered circle / dot / custom icon per status,
 * the title colors, the connector lines and the "bar" type's segments. The React component and
 * <eui-steps> draw from this, so they look the same.
 * A change of step is animated, one step after another in the direction of the move (stepMoveTiming):
 * moving on, the current step's bar / line fills up first, then the next one; moving back, the current
 * step empties first, then the one before. Colors fade (STEP_FADE), a connector line fills from its start
 * (a primary ::after over the gray track) and the bar type's fill slides. The timing reaches the parts as
 * CSS variables on the step's item (stepMoveVars). React keeps its elements, so CSS transitions do it;
 * <eui-steps> draws new elements and plays the same change from the old look. The system "reduce motion"
 * setting turns it off (theme.css).
 */
import { cx } from '../cx.ts';

/** Color fade of a step's circle, dot, title and texts when its status changes (after the step's delay). */
export const STEP_FADE = 'transition-[color,background-color,border-color] duration-300 delay-[var(--eui-step-delay,0ms)]';

/** Time per step when the current step moves (ms). */
export const STEP_MOVE_MS = 400;
/** A long jump shares this time (ms) between its steps, so it does not drag on. */
export const STEP_MOVE_MAX_MS = 1600;

/** When and how fast step `i` changes as the current step moves from `from` to `to`. */
export interface StepMoveTiming {
  /** wait before the change (ms) */
  delay: number;
  /** length of a bar fill / line fill (ms) */
  ms: number;
  /** easing of the fills: linear while a move runs over several steps, so they join into one sweep */
  ease: string;
}

/**
 * Timing of step `i` when the current step moves from `from` to `to`: the steps in between change one
 * after another in the direction of the move (moving on: `from` fills up first; moving back: `from`
 * empties first). Steps outside the move change at once.
 */
export function stepMoveTiming(from: number, to: number, i: number): StepMoveTiming {
  const span = Math.abs(to - from) + 1;
  const ms = Math.round(Math.min(STEP_MOVE_MS, STEP_MOVE_MAX_MS / span));
  const order = to >= from ? i - from : from - i;
  return { delay: order > 0 && order < span ? order * ms : 0, ms, ease: span > 1 ? 'linear' : 'ease-out' };
}

/** The timing as CSS variables for the step's item element; the transitions of this recipe read them. */
export const stepMoveVars = (t: StepMoveTiming): Record<string, string> => ({ '--eui-step-delay': `${t.delay}ms`, '--eui-step-ms': `${t.ms}ms`, '--eui-step-ease': t.ease });

/** Status of a step. */
export type StepStatus = 'wait' | 'process' | 'finish' | 'error';

/** Below this width (px) horizontal steps turn vertical (responsive). */
export const STEPS_NARROW_PX = 532;

/** The numbered circle per status. */
export const STEP_CIRCLE: Record<StepStatus, string> = {
  finish: 'border-primary bg-surface text-primary dark:text-primary-light dark:bg-surface-dark',
  process: 'border-primary bg-primary text-white',
  wait: 'border-line bg-surface text-ink/65 dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark/65',
  error: 'border-danger bg-surface text-danger dark:text-danger-light dark:bg-surface-dark',
};

/** The title per status. */
export const STEP_TITLE: Record<StepStatus, string> = {
  finish: 'text-ink dark:text-ink-dark',
  process: 'font-medium text-ink dark:text-ink-dark',
  wait: 'text-ink/65 dark:text-ink-dark/65',
  error: 'text-danger dark:text-danger-light',
};

/** Fixed classes (layout wrappers have no part name). */
export const STEPS_PARTS = {
  /** the bar type: a row of equal segments */
  barRoot: 'flex gap-2',
  barItem: 'min-w-0 flex-1',
  subtitle: 'ml-2 text-sm font-normal text-ink/65 dark:text-ink-dark/65',
  /** vertical: icon column, text column */
  verticalBody: 'flex gap-3 text-left',
  verticalRail: 'flex flex-col items-center',
  /** labels below the icons */
  belowBody: 'flex flex-col items-center text-center',
  belowRail: 'relative flex w-full items-center justify-center',
  belowText: 'mt-2 px-2',
  /** default: icon, title, then a line filling the row */
  rowBody: 'flex items-start gap-2 text-left',
  rowText: 'min-w-0 flex-1',
  rowTitleLine: 'flex items-start gap-3',
  rowTitle: 'min-w-0 break-words',
  /** the status in words after the title ("Finished", "Failed", ...), for screen readers */
  status: 'sr-only',
  /** bar type: the cross before the caption of a failed step, so it differs from a finished one without color */
  barErrorIcon: 'mr-1 inline-block size-3 align-[-2px]',
};

/** The status of step `i`: its own, else finish before the current one, `status` on it, wait after. */
export const stepStatusOf = (own: StepStatus | undefined, i: number, current: number, status: StepStatus = 'process'): StepStatus =>
  own ?? (i < current ? 'finish' : i === current ? status : 'wait');

/** Root of the numbered look. */
export const stepsRootClass = (vertical: boolean): string => cx('flex', vertical ? 'flex-col' : 'items-start');

/** One step's box in the numbered look. */
export const stepItemClass = ({ vertical = false, below = false, last = false }: { vertical?: boolean; below?: boolean; last?: boolean } = {}): string =>
  vertical ? '' : below ? 'min-w-0 flex-1' : cx('min-w-0', last ? 'flex-initial' : 'flex-1', !last && 'mr-3');

/** The button (clickable) or box inside a step. */
export const stepActionClass = ({ clickable = false, disabled = false, bar = false }: { clickable?: boolean; disabled?: boolean; bar?: boolean } = {}): string =>
  cx(
    'block w-full',
    bar && 'text-left',
    clickable && 'cursor-pointer rounded-md outline-none transition-opacity hover:opacity-75 focus-visible:ring-2 focus-visible:ring-primary/30',
    disabled && 'cursor-not-allowed opacity-50'
  );

/** The box around the icon / circle / dot. */
export const stepIconBoxClass = (small: boolean): string => cx('flex shrink-0 items-center justify-center', small ? 'size-6' : 'size-8');

/** A dot (progressDot). A failed step's dot is a diamond, so it differs from a finished one without color. */
export const stepDotClass = (status: StepStatus): string =>
  cx(
    'block transition-all duration-300 delay-[var(--eui-step-delay,0ms)]',
    status === 'error' ? 'size-2.5 rotate-45 rounded-[1px]' : cx('rounded-full', status === 'process' ? 'size-2.5' : 'size-2'),
    status === 'error' ? 'bg-danger' : status === 'wait' ? 'bg-black/20 dark:bg-white/25' : 'bg-primary'
  );

/** A custom icon in place of the circle. */
export const stepCustomIconClass = (status: StepStatus, small: boolean): string =>
  cx(
    'flex items-center justify-center',
    STEP_FADE,
    small ? 'size-6 [:where(&)_svg]:size-5' : 'size-8 [:where(&)_svg]:size-6',
    status === 'wait' ? 'text-ink/65 dark:text-ink-dark/65' : status === 'error' ? 'text-danger dark:text-danger-light' : 'text-primary dark:text-primary-light'
  );

/** The numbered circle. */
export const stepCircleClass = (status: StepStatus, small: boolean): string =>
  cx('flex items-center justify-center rounded-full border', STEP_FADE, small ? 'size-6 text-xs' : 'size-8 text-sm', STEP_CIRCLE[status]);

/** The check / cross inside a finished / failed circle. */
export const stepMarkClass = (small: boolean): string => (small ? 'size-3.5' : 'size-4');

/** The title. */
export const stepTitleClass = (status: StepStatus, small: boolean): string => cx(STEP_FADE, small ? 'text-sm leading-6' : 'text-base leading-8', STEP_TITLE[status]);

/** The description. */
export const stepDescriptionClass = (status: StepStatus, below = false): string =>
  cx('block text-sm', STEP_FADE, status === 'error' ? 'text-danger dark:text-danger-light' : 'text-ink/65 dark:text-ink-dark/65', below && 'mt-0.5');

/** A connector line: primary when the step before it is finished. */
export const stepLineColor = (done: boolean): string => (done ? 'bg-primary' : 'bg-line dark:bg-line-dark');

/**
 * The connector of each layout: vertical (down to the next step), before / after the icon (labels below), row
 * (after the title). A gray track with a primary fill (::after) that grows from the start of the line when the
 * step before it is finished, and shrinks back when it no longer is.
 */
export const stepConnectorClass = (kind: 'vertical' | 'before' | 'after' | 'row', done: boolean, small = false): string =>
  cx(
    kind === 'vertical'
      ? 'relative my-1 min-h-6 w-px flex-1'
      : kind === 'before'
        ? 'absolute top-1/2 right-1/2 left-0 mr-5 h-px'
        : kind === 'after'
          ? 'absolute top-1/2 right-0 left-1/2 ml-5 h-px'
          : cx('relative h-px min-w-6 flex-1', small ? 'mt-3' : 'mt-4'),
    stepLineColor(false),
    'after:absolute after:inset-0 after:bg-primary after:transition-transform after:duration-[var(--eui-step-ms,400ms)] after:ease-[var(--eui-step-ease,ease-out)] after:delay-[var(--eui-step-delay,0ms)]',
    kind === 'vertical' ? cx('after:origin-top', done ? 'after:scale-y-100' : 'after:scale-y-0') : cx('after:origin-left', done ? 'after:scale-x-100' : 'after:scale-x-0')
  );

/** Text column of a vertical step (space before the next one). */
export const stepVerticalTextClass = (last: boolean): string => cx('min-w-0', !last && 'pb-5');

/** The bar type: track, fill, caption ("Step N"), title, description. */
export const stepBarTrackClass = (status: StepStatus, small: boolean): string =>
  cx('block overflow-hidden rounded-full transition-colors duration-300 delay-[var(--eui-step-delay,0ms)]', small ? 'h-1' : 'h-1.5', status === 'error' ? 'bg-danger/20' : status === 'wait' ? 'bg-line dark:bg-line-dark' : 'bg-primary/20');

/** The fill: done = full, current = half (or `percent`), error = full red, waiting = empty. */
export const stepBarFillClass = (status: StepStatus, percent = false): string =>
  cx(
    'block h-full rounded-full transition-[width,background-color] duration-[var(--eui-step-ms,400ms)] ease-[var(--eui-step-ease,ease-out)] delay-[var(--eui-step-delay,0ms)]',
    status === 'finish' ? 'w-full bg-primary' : status === 'process' ? (percent ? 'bg-primary' : 'w-1/2 bg-primary') : status === 'error' ? 'w-full bg-danger' : 'w-0'
  );

export const stepBarLabelClass = (status: StepStatus): string =>
  cx('mt-2 block text-xs font-medium tracking-wide uppercase', STEP_FADE, status === 'error' ? 'text-danger dark:text-danger-light' : status === 'wait' ? 'text-ink/65 dark:text-ink-dark/65' : 'text-primary dark:text-primary-light');

/** The bar title wraps (a long title is read whole, not cut off). */
export const stepBarTitleClass = (status: StepStatus, small: boolean): string => cx('block break-words', STEP_FADE, small ? 'text-sm' : 'text-base', STEP_TITLE[status]);
