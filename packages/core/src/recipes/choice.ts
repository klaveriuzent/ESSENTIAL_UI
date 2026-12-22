/*
 * Look of the library's checkbox and radio box, shared by every framework layer: a styled native input
 * (keyboard, forms and screen readers keep working) with the mark drawn on top. Checkbox: rounded
 * square, white check on the primary fill (a dash when indeterminate). Radio: the whole circle fills,
 * with a white dot. Used by Checkbox, Radio, the Table's selection column and Transfer.
 */
import { cx } from '../cx.ts';
import { FIELD_SIZES } from './field.ts';
import type { FieldSize } from './field.ts';

const BASE = cx(
  'peer size-[18px] shrink-0 cursor-pointer appearance-none border-[1.5px] border-ink/30 bg-surface transition-colors',
  'enabled:hover:border-primary checked:border-primary checked:bg-primary aria-invalid:border-danger',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
  'disabled:cursor-not-allowed disabled:not-checked:bg-black/5',
  'dark:border-ink-dark/30 dark:bg-surface-dark dark:disabled:not-checked:bg-white/5'
);
const SHAPE = {
  checkbox: 'rounded-[5px] indeterminate:border-primary indeterminate:bg-primary',
  radio: 'rounded-full',
};
const MARK = 'pointer-events-none absolute inset-0 m-auto text-white opacity-0 transition-opacity';

export const CHOICE_PARTS = {
  /** the wrapper around the input and its mark */
  wrapper: 'relative inline-flex shrink-0',
  /** radio: the white dot */
  dot: cx(MARK, 'size-1.5 rounded-full bg-white peer-checked:opacity-100'),
  /** checkbox: the check (shown when checked and not indeterminate) */
  check: cx(MARK, 'size-3 peer-[:checked:not(:indeterminate)]:opacity-100'),
  /** checkbox: the dash (shown when indeterminate) */
  dash: cx(MARK, 'size-3 peer-indeterminate:opacity-100'),
};

/** Classes of the native input. */
export const choiceInputClass = (type: 'checkbox' | 'radio' = 'checkbox'): string => cx(BASE, SHAPE[type] ?? SHAPE.checkbox);

/** Root (<label>) of a Checkbox or a Radio: the box and its label side by side. */
export const choiceRootClass = (disabled = false): string => cx('inline-flex items-center gap-2 select-none', disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer');

/** Root of a Checkbox.Group, and of a Radio.Group without the button look. */
export const CHOICE_GROUP_CLASS = 'flex flex-wrap gap-x-4 gap-y-2';

/** Root of a Radio.Group: options wrapped in rows, or (optionType 'button') segments of one grey track. */
export const radioGroupClass = (optionType: 'default' | 'button' = 'default'): string =>
  cx('isolate', optionType === 'button' ? 'relative inline-flex gap-0.5 rounded-lg bg-page p-0.5 dark:bg-white/5' : CHOICE_GROUP_CLASS);

// button radios sit inside a track with 2px padding, so each one is 4px lower than a field of that size
const SEGMENT_H: Record<FieldSize, string> = { small: 'h-5', middle: 'h-7', large: 'h-9' };

/** Options of radioButtonClass(). */
export interface RadioButtonLookOptions {
  size?: FieldSize;
  checked?: boolean;
  /** the chosen segment is filled with the primary color (buttonStyle 'solid') instead of raised white */
  solid?: boolean;
  disabled?: boolean;
  /** the group's sliding thumb (radioThumbClass) draws the chosen segment's background while it moves; the segment takes it over once the thumb has arrived */
  thumbReady?: boolean;
}

/**
 * With a sliding thumb the chosen side still gets its own background, but only once the thumb has
 * arrived (after 200 ms, at once): the slide looks the same, and the side's text is checked and read
 * against its real background. Leaving a side drops its background at once (the thumb still covers it).
 */
const SETTLE_IN = '[transition:color_200ms,background-color_0s_200ms,box-shadow_0s_200ms]';
const SETTLE_OUT = '[transition:color_200ms,background-color_0s,box-shadow_0s]';
const RAISED = 'bg-surface shadow-sm ring-1 ring-black/5 dark:bg-surface-dark dark:ring-white/10';
const FILLED = 'bg-primary shadow-sm';

/** Root (<label>) of a radio shown as a segment of a Radio.Group with optionType 'button'; its input is hidden (sr-only). */
export const radioButtonClass = ({ size = 'middle', checked = false, solid = false, disabled = false, thumbReady = false }: RadioButtonLookOptions = {}): string =>
  cx(
    'relative inline-flex items-center rounded-md px-3 select-none',
    thumbReady ? (checked ? SETTLE_IN : SETTLE_OUT) : 'transition-colors duration-200',
    SEGMENT_H[size] ?? SEGMENT_H.middle,
    (FIELD_SIZES[size] ?? FIELD_SIZES.middle).text,
    disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
    checked
      ? solid
        ? cx('font-medium text-white', FILLED)
        : cx('font-medium text-ink dark:text-ink-dark', RAISED)
      : 'text-ink/65 hover:text-ink dark:text-ink-dark/65 dark:hover:text-ink-dark',
    'has-focus-visible:ring-2 has-focus-visible:ring-primary/30'
  );

/**
 * The background of the chosen segment in a Radio.Group with optionType 'button' (thumb part): it sits
 * behind the segments and slides to the chosen one (left / top / width / height = its measured box).
 */
export const radioThumbClass = (solid = false): string =>
  cx('pointer-events-none absolute -z-10 rounded-md transition-[left,top,width,height] duration-200 ease-out motion-reduce:transition-none', solid ? FILLED : RAISED);
