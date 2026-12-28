/*
 * Segmented: the look shared by every framework layer. A row of options in one grey track; the chosen one
 * sits on a white thumb that slides to the next choice. Each option is a native radio button, so the
 * arrow keys, forms and screen readers work as with any radio group.
 */
import { cx } from '../cx.ts';

export type SegmentedSize = 'small' | 'middle' | 'large';
export type SegmentedShape = 'default' | 'round';
/** Parts (classNames / styles keys; data-slot="segmented-<part>"). */
export type SegmentedPart = 'root' | 'item' | 'label' | 'icon' | 'thumb';
export type SegmentedValue = string | number;

/** An option as given: a plain value (its own label) or an object. */
export interface SegmentedOptionInput<L = unknown, I = unknown> {
  value: SegmentedValue;
  label?: L;
  icon?: I;
  disabled?: boolean;
  /** Native tooltip text. */
  title?: string;
  /** With disabled: why the option cannot be chosen (its description for screen readers, and the tooltip). */
  disabledReason?: string;
  className?: string;
}

/** An option after normalizing. */
export interface SegmentedOption<L = unknown, I = unknown> {
  value: SegmentedValue;
  label: L | SegmentedValue | undefined;
  icon?: I;
  disabled: boolean;
  title?: string;
  /** Set only when the option is disabled and the reason is not blank. */
  disabledReason?: string;
  className?: string;
}

/** Options as objects; plain values become { value, label: value }. Duplicated values keep the first. */
export function segmentedOptions<L, I>(options: readonly (SegmentedValue | SegmentedOptionInput<L, I>)[] | null | undefined): SegmentedOption<L, I>[] {
  const out: SegmentedOption<L, I>[] = [];
  const seen = new Set<string>();
  for (const o of options ?? []) {
    const opt: SegmentedOption<L, I> =
      typeof o === 'object' && o !== null
        ? {
            value: o.value,
            label: o.label === undefined && o.icon === undefined ? o.value : o.label,
            icon: o.icon,
            disabled: !!o.disabled,
            title: o.title,
            disabledReason: o.disabled && typeof o.disabledReason === 'string' && o.disabledReason.trim() ? o.disabledReason : undefined,
            className: o.className,
          }
        : { value: o, label: o, disabled: false };
    const key = String(opt.value);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(opt);
  }
  return out;
}

/** The chosen value when it is one of the options, else the first enabled option's value (or undefined). */
export function segmentedValue(options: readonly SegmentedOption[], value: SegmentedValue | null | undefined): SegmentedValue | undefined {
  const hit = options.find((o) => o.value === value);
  if (hit) return hit.value;
  return options.find((o) => !o.disabled)?.value;
}

/** True when an option shows only its icon (no label text). */
export function segmentedIconOnly(option: SegmentedOption): boolean {
  return option.icon !== undefined && option.icon !== null && (option.label === undefined || option.label === null || option.label === '');
}

/**
 * The accessible name of an icon-only option: its title, else its value as text (a fallback: a visible text
 * label is better, as a title does not show on focus or touch). undefined for options with a label.
 */
export function segmentedIconName(option: SegmentedOption): string | undefined {
  if (!segmentedIconOnly(option)) return undefined;
  return option.title?.trim() ? option.title : String(option.value);
}

/**
 * The option Home / End moves to: the first / last enabled one. undefined when the key is another one or no
 * option is enabled.
 */
export function segmentedEdgeValue(options: readonly SegmentedOption[], key: string): SegmentedValue | undefined {
  const enabled = options.filter((o) => !o.disabled);
  if (key === 'Home') return enabled[0]?.value;
  if (key === 'End') return enabled[enabled.length - 1]?.value;
  return undefined;
}

/**
 * The scrollLeft that brings an option fully into a row that scrolls sideways (with some room at the edges);
 * the current scrollLeft when it already shows.
 */
export function segmentedRevealLeft(scrollLeft: number, clientWidth: number, itemLeft: number, itemWidth: number, room = 24): number {
  if (itemLeft - room < scrollLeft) return Math.max(0, itemLeft - room);
  if (itemLeft + itemWidth + room > scrollLeft + clientWidth) return itemLeft + itemWidth + room - clientWidth;
  return scrollLeft;
}

/**
 * A CSS mask that fades an edge of the row where more options are hidden, so people see the row scrolls
 * sideways. '' when everything fits.
 */
export function segmentedEdgeMask(scrollLeft: number, scrollWidth: number, clientWidth: number, fade = 24): string {
  const max = scrollWidth - clientWidth;
  if (!(max > 1)) return '';
  const start = scrollLeft > 1 ? 'transparent' : '#000';
  const end = scrollLeft < max - 1 ? 'transparent' : '#000';
  return `linear-gradient(to right, ${start}, #000 ${fade}px, #000 calc(100% - ${fade}px), ${end})`;
}

// at least 44px on touch screens (coarse pointer)
const HEIGHT: Record<SegmentedSize, string> = {
  small: 'min-h-6 text-xs pointer-coarse:min-h-11',
  middle: 'min-h-8 text-sm pointer-coarse:min-h-11',
  large: 'min-h-10 text-base pointer-coarse:min-h-11',
};
const PAD: Record<SegmentedSize, string> = { small: 'px-2', middle: 'px-3', large: 'px-4' };

export function segmentedRootClass({ block = false, vertical = false, disabled = false, shape = 'default' }: { block?: boolean; vertical?: boolean; disabled?: boolean; shape?: SegmentedShape } = {}): string {
  return cx(
    'relative isolate max-w-full gap-0.5 bg-black/[.05] p-0.5 text-ink/70 dark:bg-white/[.08] dark:text-ink-dark/70',
    shape === 'round' ? 'rounded-full' : 'rounded-md',
    vertical ? 'inline-flex flex-col' : block ? 'flex' : 'inline-flex',
    !vertical && !block && 'overflow-x-auto',
    disabled && 'cursor-not-allowed opacity-60'
  );
}

export function segmentedItemClass({
  size = 'middle',
  active = false,
  disabled = false,
  block = false,
  vertical = false,
  thumbReady = false,
  shape = 'default',
}: { size?: SegmentedSize; active?: boolean; disabled?: boolean; block?: boolean; vertical?: boolean; thumbReady?: boolean; shape?: SegmentedShape } = {}): string {
  return cx(
    'relative z-10 flex cursor-pointer items-center justify-center gap-1.5 select-none transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary pointer-coarse:min-w-11',
    // block: options share the width, so a long label wraps instead of being cut off (zoom, narrow screens)
    block && !vertical ? 'py-0.5 text-center whitespace-normal' : 'whitespace-nowrap',
    shape === 'round' ? 'rounded-full' : 'rounded',
    HEIGHT[size] ?? HEIGHT.middle,
    PAD[size] ?? PAD.middle,
    block && !vertical && 'min-w-0 flex-1 basis-0',
    vertical && 'justify-start',
    active
      ? cx(
          'font-medium text-ink dark:text-ink-dark forced-colors:text-[HighlightText]',
          !thumbReady && 'bg-surface shadow-sm ring-1 ring-black/50 dark:bg-white/15 dark:ring-white/50 forced-colors:bg-[Highlight]'
        )
      : disabled
        ? 'cursor-not-allowed text-ink/35 dark:text-ink-dark/35'
        : 'hover:bg-black/[.05] hover:text-ink dark:hover:bg-white/[.06] dark:hover:text-ink-dark',
    disabled && 'cursor-not-allowed'
  );
}

/**
 * The sliding white thumb behind the chosen option. Its ring keeps at least 3:1 against the track in light
 * and dark mode, so the choice shows without relying on the faint fill (also in grey scale); in Windows high
 * contrast it takes the system highlight color.
 */
export function segmentedThumbClass(shape: SegmentedShape = 'default'): string {
  return cx(
    'pointer-events-none absolute z-0 bg-surface shadow-sm ring-1 ring-black/50 transition-[left,top,width,height] duration-200 ease-out motion-reduce:transition-none dark:bg-white/15 dark:ring-white/50 forced-colors:bg-[Highlight]',
    shape === 'round' ? 'rounded-full' : 'rounded'
  );
}

export const SEGMENTED_LABEL = 'min-w-0 truncate';

/** The label text: cut off with an ellipsis, except in block mode where it wraps to the next line. */
export function segmentedLabelClass({ block = false, vertical = false }: { block?: boolean; vertical?: boolean } = {}): string {
  return block && !vertical ? 'min-w-0 [overflow-wrap:anywhere]' : SEGMENTED_LABEL;
}
export const SEGMENTED_ICON = 'inline-flex shrink-0 items-center [:where(&)_svg]:size-4';
