/*
 * InputNumber look, shared by every framework layer: the bordered box with − / + buttons at both ends
 * (controlsLayout 'sides') or small ▲ / ▼ buttons at the right (controlsLayout 'stacked'). The prefix,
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
  /** root without addons, around the box */
  root: 'inline-flex w-full',
  /** stacked: the column holding ▲ and ▼, shown on hover and focus */
  controls:
    'flex h-full w-6 shrink-0 flex-col border-l border-line opacity-0 transition-opacity group-hover/field:opacity-100 group-focus-within/field:opacity-100 dark:border-line-dark [@media(hover:none)]:opacity-100',
  /** stacked: one ▲ / ▼ button */
  stackedButton:
    'flex flex-1 cursor-pointer items-center justify-center text-ink/65 dark:text-ink-dark/65 first:border-b first:border-line hover:bg-black/5 hover:text-primary dark:hover:bg-white/10 dark:hover:text-primary-light dark:first:border-line-dark',
  /** stacked: the ▲ / ▼ icon */
  stackedIcon: 'size-3',
};

/** The bordered box. */
export function inputNumberBox({ size = 'middle', status, disabled, variant, controls = 'sides', addonBefore = false, addonAfter = false }: InputNumberBoxOptions = {}): string {
  const s = FIELD_SIZES[size] ?? FIELD_SIZES.middle;
  return cx(
    'group/field relative flex w-full items-center gap-2 overflow-hidden',
    // between addons the box may get narrower than its input, so the addons stay in view on small screens
    (addonBefore || addonAfter) && 'min-w-0',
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
