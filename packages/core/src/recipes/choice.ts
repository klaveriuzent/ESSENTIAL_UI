/*
 * Look of the library's checkbox and radio box, shared by every framework layer: a styled native input
 * (keyboard, forms and screen readers keep working) with the mark drawn on top. Checkbox: rounded
 * square, white check on the primary fill (a dash when indeterminate). Radio: the whole circle fills,
 * with a white dot. Used by Checkbox, Radio, the Table's selection column and Transfer.
 */
import { cx } from '../cx.ts';
import { FIELD_SIZES } from './field.ts';
import type { FieldSize } from './field.ts';

// the empty box's line uses the field line token (3:1 on the surface, light and dark); `relative` keeps the
// input above the wrapper's larger hit area (CHOICE_PARTS.wrapper)
const BASE = cx(
  'peer relative size-[18px] shrink-0 cursor-pointer appearance-none border-[1.5px] border-line-field bg-surface transition-colors',
  'enabled:hover:border-primary checked:border-primary checked:bg-primary aria-invalid:border-danger',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
  'disabled:cursor-not-allowed disabled:not-checked:bg-black/5',
  'dark:border-line-field-dark dark:bg-surface-dark dark:disabled:not-checked:bg-white/5'
);
const SHAPE = {
  checkbox: 'rounded-[5px] indeterminate:border-primary indeterminate:bg-primary',
  radio: 'rounded-full',
};
const MARK = 'pointer-events-none absolute inset-0 m-auto text-white opacity-0';
const FADE = 'transition-opacity';

/*
 * The check is drawn from its short left end to the top right. Its line is about 22.6 long (in the icon's 24 units),
 * so one dash of 23 covers it, and an offset of -23 moves that dash past the end: nothing to see. Checked brings it
 * back in 200 ms. Unchecked fades out whole, and the offset goes back only after that (the delay). A box that starts
 * checked has nothing to change from, so it stands still; the reduce-motion rule in theme.css shows the check at once.
 */
const DRAW = cx(
  '[stroke-dasharray:23] [stroke-dashoffset:-23] [transition:opacity_150ms,stroke-dashoffset_0s_150ms]',
  'peer-[:checked:not(:indeterminate)]:opacity-100 peer-[:checked:not(:indeterminate)]:[stroke-dashoffset:0]',
  'peer-[:checked:not(:indeterminate)]:[transition:opacity_50ms,stroke-dashoffset_200ms_ease-out]'
);

export const CHOICE_PARTS = {
  /**
   * the wrapper around the input and its mark; its ::before reaches 3px past the 18px box, so inside a
   * <label> the hit area is 24px (the input itself sits above it)
   */
  wrapper: "relative inline-flex shrink-0 before:absolute before:-inset-[3px] before:content-['']",
  /** the label text and the description under it (only when there is a description) */
  text: 'flex min-w-0 flex-col',
  /** description / reason under the label (linked with aria-describedby) */
  description: 'text-xs text-ink/65 dark:text-ink-dark/65',
  /** the parts that fade while disabled, when the root itself does not (it has a description) */
  dimmed: 'opacity-50',
  /** radio: the white dot */
  dot: cx(MARK, FADE, 'size-1.5 rounded-full bg-white peer-checked:opacity-100'),
  /** checkbox: the check (shown when checked and not indeterminate) */
  check: cx(MARK, DRAW, 'size-3'),
  /** checkbox: added to the check of a box that is built already ticked (rows drawn again), so it is still drawn */
  checkStart: 'starting:opacity-0! starting:[stroke-dashoffset:-23]!',
  /** checkbox: the dash (shown when indeterminate) */
  dash: cx(MARK, FADE, 'size-3 peer-indeterminate:opacity-100'),
};

/** Classes of the native input. */
export const choiceInputClass = (type: 'checkbox' | 'radio' = 'checkbox'): string => cx(BASE, SHAPE[type] ?? SHAPE.checkbox);

/**
 * Root (<label>) of a Checkbox or a Radio: the box and its label side by side. With a description the
 * box sits at the first line and the root does not fade while disabled (the box and the label get
 * CHOICE_PARTS.dimmed instead), so the reason stays readable.
 */
export const choiceRootClass = (disabled = false, described = false): string =>
  described
    ? cx('inline-flex items-start gap-2 select-none [&>span:first-child]:mt-0.5', disabled ? 'cursor-not-allowed' : 'cursor-pointer')
    : cx('inline-flex items-center gap-2 select-none', disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer');

/** Root of a Checkbox.Group, and of a Radio.Group without the button look. */
export const CHOICE_GROUP_CLASS = 'flex flex-wrap gap-x-4 gap-y-2';

/**
 * Root of a Radio.Group: options wrapped in rows, or (optionType 'button') segments of one grey track
 * that wrap to a new row on a narrow screen.
 */
export const radioGroupClass = (optionType: 'default' | 'button' = 'default'): string =>
  cx('isolate', optionType === 'button' ? 'relative inline-flex max-w-full flex-wrap gap-0.5 rounded-lg bg-page p-0.5 dark:bg-white/5' : CHOICE_GROUP_CLASS);

// button radios sit inside a track with 2px padding, so each one is 4px lower than a field of that size;
// small stays 24px (the smallest target), and a minimum height lets a long label wrap at large zoom
const SEGMENT_H: Record<FieldSize, string> = { small: 'min-h-6', middle: 'min-h-7', large: 'min-h-9' };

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
// the raised segment's edge uses the field line token, so the chosen segment stands out at 3:1
const RAISED = 'bg-surface shadow-sm ring-1 ring-line-field dark:bg-surface-dark dark:ring-line-field-dark';
const FILLED = 'bg-primary shadow-sm';

/** Root (<label>) of a radio shown as a segment of a Radio.Group with optionType 'button'; its input is hidden (sr-only). */
export const radioButtonClass = ({ size = 'middle', checked = false, solid = false, disabled = false, thumbReady = false }: RadioButtonLookOptions = {}): string =>
  cx(
    'relative inline-flex items-center rounded-md px-3 py-0.5 select-none',
    thumbReady ? (checked ? SETTLE_IN : SETTLE_OUT) : 'transition-colors duration-200',
    SEGMENT_H[size] ?? SEGMENT_H.middle,
    (FIELD_SIZES[size] ?? FIELD_SIZES.middle).text,
    disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
    checked
      ? solid
        ? cx('font-medium text-white', FILLED)
        : cx('font-medium text-ink dark:text-ink-dark', RAISED)
      : 'text-ink/65 hover:text-ink dark:text-ink-dark/65 dark:hover:text-ink-dark',
    'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary'
  );

/**
 * The background of the chosen segment in a Radio.Group with optionType 'button' (thumb part): it sits
 * behind the segments and slides to the chosen one (left / top / width / height = its measured box).
 */
export const radioThumbClass = (solid = false): string =>
  cx('pointer-events-none absolute -z-10 rounded-md transition-[left,top,width,height] duration-200 ease-out motion-reduce:transition-none', solid ? FILLED : RAISED);
