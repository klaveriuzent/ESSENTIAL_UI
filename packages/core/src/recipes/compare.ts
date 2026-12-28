/*
 * Compare: the look shared by the React component and <eui-compare>.
 * The after layer sets the size; the before layer covers it and is clipped at the divider, so both
 * keep exactly the same size and position (a map or video lines up pixel for pixel).
 */
import { cx } from '../cx.ts';
import type { CompareLayout } from '../Compare/compare.ts';

/** Parts (classNames / styles keys; data-slot="compare-<part>"). */
export type ComparePart = 'root' | 'before' | 'after' | 'divider' | 'handle' | 'label';

export const COMPARE_ROOT = 'relative isolate block overflow-hidden';
export const COMPARE_AFTER = 'relative h-full w-full [&>img]:block [&>img]:h-full [&>img]:w-full [&>img]:object-cover [&>video]:block [&>video]:h-full [&>video]:w-full [&>video]:object-cover';
export const COMPARE_BEFORE = cx('absolute inset-0 z-[1]', COMPARE_AFTER.replace('relative ', ''));

/**
 * Glide of the divider and the clipped layer when the position jumps (buttons, a controlled value,
 * the keyboard). Off while dragging or following the pointer, so the line stays under it.
 */
export const compareMotion = (animate: boolean): string =>
  animate ? 'transition-[left,top,clip-path] duration-300 ease-out motion-reduce:transition-none' : '';

/** The line at the divider; it lets clicks through except on its handle. */
export const compareDividerClass = (layout: CompareLayout): string =>
  cx(
    'pointer-events-none absolute z-[2] bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.25)]',
    layout === 'vertical' ? 'inset-x-0 h-0.5 -translate-y-1/2' : 'inset-y-0 w-0.5 -translate-x-1/2'
  );

/**
 * The slider people drag or move with the keyboard: a clear strip along the whole line (the line itself
 * is what you grab, nothing covers the content), or with `handle` on a round handle with arrows.
 */
export const compareHandleClass = (layout: CompareLayout, dragging: boolean, handle = false): string =>
  handle
    ? cx(
        'pointer-events-auto absolute top-1/2 left-1/2 flex size-9 -translate-x-1/2 -translate-y-1/2 touch-none items-center justify-center rounded-full border border-black/10 bg-white text-ink shadow-md outline-none transition-transform',
        'focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white [&_svg]:size-4',
        layout === 'vertical' ? 'cursor-ns-resize flex-col' : 'cursor-ew-resize',
        dragging && 'scale-110'
      )
    : cx(
        // 24 px to grab; the focus ring is white then primary, so it shows on light and dark content alike
        'pointer-events-auto absolute touch-none outline-none transition-colors hover:bg-white/25 focus-visible:bg-primary/40 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white',
        layout === 'vertical' ? 'inset-x-0 top-1/2 h-6 -translate-y-1/2 cursor-ns-resize' : 'inset-y-0 left-1/2 w-6 -translate-x-1/2 cursor-ew-resize',
        dragging && 'bg-white/25'
      );

/** A corner label ("Before" / "After"); it fades when the divider is about to cover it. */
export const compareLabelClass = (side: 'before' | 'after', layout: CompareLayout, hidden: boolean): string =>
  cx(
    'pointer-events-none absolute z-[3] rounded bg-black/60 px-2 py-0.5 text-xs font-medium text-white transition-opacity',
    layout === 'vertical' ? (side === 'before' ? 'top-2 left-2' : 'bottom-2 left-2') : side === 'before' ? 'top-2 left-2' : 'top-2 right-2',
    hidden && 'opacity-0'
  );

/** Whether a label would sit under the divider (within 15% of its edge). */
export const compareLabelHidden = (side: 'before' | 'after', value: number): boolean => (side === 'before' ? value < 15 : value > 85);
