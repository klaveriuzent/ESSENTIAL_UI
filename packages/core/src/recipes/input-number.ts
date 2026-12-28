/*
 * InputNumber look, shared by every framework layer: the bordered box with − / + buttons at both ends
 * (controlsLayout 'sides') or a ▲ / ▼ pair at the right (controlsLayout 'stacked'). The prefix,
 * the addon group and the addon boxes are those of the Input (recipes/input.ts).
 */
import { cx } from '../cx.ts';
import { FIELD_SIZES, fieldBox, innerInput } from './field.ts';
import type { FieldSize, FieldStatus, FieldVariant } from './field.ts';
import { inputRadius } from './input.ts';

/** Options of inputNumberBox(). */
export interface InputNumberBoxOptions {
  size?: FieldSize;
  status?: FieldStatus;
  disabled?: boolean;
  variant?: FieldVariant;
  /** where the step buttons are; null: none (controls off or disabled) */
  controls?: 'sides' | 'stacked' | null;
  addonBefore?: boolean;
  addonAfter?: boolean;
}

/** Classes of the parts that do not depend on the props. */
export const INPUT_NUMBER_PARTS = {
  /** root without addons, around the box; the message wraps onto its own line below */
  root: 'inline-flex w-full flex-wrap',
  /** stacked: the ▲ / ▼ pair at the right, always shown; each button is at least 24 × 24 px */
  controls: 'flex h-full shrink-0 border-l border-line dark:border-line-dark',
  /** stacked: one ▲ / ▼ button */
  stackedButton:
    'flex h-full min-h-6 w-6 shrink-0 cursor-pointer items-center justify-center text-ink/65 transition-colors first:border-r first:border-line hover:bg-black/5 hover:text-primary disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-ink/65 dark:text-ink-dark/65 dark:first:border-line-dark dark:hover:bg-white/10 dark:hover:text-primary-light',
  /** stacked: the ▲ / ▼ icon */
  stackedIcon: 'size-3',
};

/**
 * The message under the field: 'error' (a number out of range, unreadable text), 'notice' (the number was
 * changed to a bound) or null (nothing to say: kept as an empty, visually hidden live region).
 */
export const inputNumberMessage = (kind: 'error' | 'notice' | null): string =>
  kind === null
    ? 'sr-only'
    : cx('mt-1 block basis-full text-xs', kind === 'error' ? 'text-danger dark:text-danger-light' : 'text-ink/75 dark:text-ink-dark/75');

/** The bordered box. */
export function inputNumberBox({ size = 'middle', status, disabled, variant, controls = 'sides', addonBefore = false, addonAfter = false }: InputNumberBoxOptions = {}): string {
  const s = FIELD_SIZES[size] ?? FIELD_SIZES.middle;
  return cx(
    'group/field relative flex w-full items-center gap-2 overflow-hidden',
    // between addons the box may get narrower than its input, so the addons stay in view on small screens;
    // flex-1 (not its full width) sizes it, so the addons stay on its line in the wrapping root
    (addonBefore || addonAfter) && 'min-w-0 flex-1',
    s.h,
    controls === 'sides' ? null : controls === 'stacked' ? s.pl : s.px,
    s.text,
    fieldBox({ status, disabled, variant, rounded: inputRadius(addonBefore, addonAfter) })
  );
}

/** The native input; with the side buttons the number is centered. */
export const inputNumberInput = (sides = true): string => cx(innerInput, sides && 'text-center tabular-nums');

/** A − (dir -1) or + (dir 1) button of the 'sides' layout. */
export const inputNumberSideButton = (dir: 1 | -1, size: FieldSize = 'middle'): string =>
  cx(
    'flex h-full shrink-0 cursor-pointer items-center justify-center border-line text-ink/65 transition-colors hover:bg-black/5 hover:text-primary dark:hover:text-primary-light disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent dark:border-line-dark dark:text-ink-dark/65 dark:hover:bg-white/10',
    { small: 'w-6', middle: 'w-8', large: 'w-10' }[size] ?? 'w-8',
    dir > 0 ? 'border-l' : 'border-r'
  );

/** The icon of a side button. */
export const inputNumberSideIcon = (size: FieldSize = 'middle'): string => (size === 'small' ? 'size-3' : 'size-3.5');
