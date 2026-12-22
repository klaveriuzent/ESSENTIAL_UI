/*
 * Switch look, shared by every framework layer: the pill track with its sliding knob, and the
 * segmented variant (both labels side by side, the current one filled). The React and Web Components
 * switches both draw from this, so they look the same.
 */
import { cx } from '../cx.ts';

/** Options of the switch looks. */
export interface SwitchLookOptions {
  /** on state */
  checked?: boolean;
  /** the small size */
  small?: boolean;
}

/** Classes of the inner parts that do not depend on the state. */
export const SWITCH_PARTS = {
  /** the check on the knob when on (default size only) */
  check: 'size-3 text-primary',
  /** segmented: the spinner on the current side while loading */
  segmentedSpinner: 'size-3 animate-spin',
};

/** Root of the pill switch (the button, which is also the track). */
export const switchRootClass = ({ checked = false, small = false }: SwitchLookOptions = {}): string =>
  cx(
    'relative inline-flex shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
    small ? 'h-4 min-w-7' : 'h-6 min-w-11',
    checked ? 'bg-primary' : 'bg-black/20 dark:bg-white/25'
  );

/** The text inside the pill (checkedChildren / unCheckedChildren); it leaves room for the knob. */
export const switchLabelClass = ({ checked = false, small = false }: SwitchLookOptions = {}): string =>
  cx(
    'block truncate text-xs text-white transition-[padding]',
    small ? 'leading-4' : 'leading-6',
    checked ? (small ? 'pr-5 pl-1.5' : 'pr-8 pl-2.5') : small ? 'pr-1.5 pl-5' : 'pr-2.5 pl-8'
  );

/** The knob. */
export const switchThumbClass = ({ checked = false, small = false }: SwitchLookOptions = {}): string =>
  cx(
    'absolute top-0.5 flex items-center justify-center rounded-full bg-white shadow transition-all',
    small ? 'size-3' : 'size-5',
    checked ? (small ? 'left-[calc(100%-14px)]' : 'left-[calc(100%-22px)]') : 'left-0.5'
  );

/** The spinner on the knob while loading. */
export const switchSpinnerClass = (small = false): string => cx('animate-spin text-primary', small ? 'size-2.5' : 'size-3');

/** Root of the segmented switch. */
export const SWITCH_SEGMENTED_ROOT = cx(
  'relative isolate inline-flex shrink-0 cursor-pointer rounded-md border border-line bg-surface p-0.5 text-xs font-medium select-none dark:border-line-dark dark:bg-surface-dark',
  'focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
  'enabled:hover:border-primary/50'
);

/**
 * With a sliding thumb the chosen side still gets its own background, but only once the thumb has
 * arrived (after 200 ms, at once): the slide looks the same, and the side's text is checked and read
 * against its real background. Leaving a side drops its background at once (the thumb still covers it).
 */
const SETTLE_IN = '[transition:color_200ms,background-color_0s_200ms,box-shadow_0s_200ms]';
const SETTLE_OUT = '[transition:color_200ms,background-color_0s,box-shadow_0s]';

/**
 * One side of the segmented switch; `active` is the current one. thumbReady: the primary fill is drawn by
 * the sliding thumb (SWITCH_SEGMENTED_THUMB) while it moves, and the active side takes it over once the
 * thumb has arrived (SETTLE_IN); before the thumb is measured the side simply keeps it.
 */
export const switchOptionClass = ({ active = false, small = false, thumbReady = false }: { active?: boolean; small?: boolean; thumbReady?: boolean } = {}): string =>
  cx(
    'flex items-center justify-center gap-1 rounded',
    thumbReady ? (active ? SETTLE_IN : SETTLE_OUT) : 'transition-colors duration-200',
    small ? 'min-w-6 px-1.5 py-px' : 'min-w-8 px-2 py-1',
    active ? 'bg-primary text-white' : 'text-ink/65 dark:text-ink-dark/65'
  );

/**
 * The primary fill of the segmented switch (thumb part): it sits behind the sides and slides to the
 * current one; left / width are the current side's measured offsetLeft / offsetWidth.
 */
export const SWITCH_SEGMENTED_THUMB =
  'pointer-events-none absolute inset-y-0.5 -z-10 rounded bg-primary transition-[left,width] duration-200 ease-out motion-reduce:transition-none';
