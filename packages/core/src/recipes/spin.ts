/*
 * Spin look, shared by every framework layer: SPIN_RING is the indicator's shapes (a faint ring with a
 * quarter arc turning on it), spinLook() the classes of each part for a size and a light / dark
 * background, SPIN_PARTS the fixed classes. The React and Web Components spinners (also the loading
 * layer of the tables) draw from this, so they look the same.
 */
import { cx } from '../cx.ts';

/** Size of a spinner. */
export type SpinSize = 'small' | 'default' | 'large';

/** Indicator box and tip text per size. */
export const SPIN_SIZES: Record<SpinSize, { box: string; text: string }> = {
  small: { box: 'size-4', text: 'text-xs' },
  default: { box: 'size-6', text: 'text-sm' },
  large: { box: 'size-10', text: 'text-base' },
};

/** The ring as [tag, attributes] pairs on a 24x24 grid (stroke in currentColor). */
export const SPIN_RING = [
  ['circle', { cx: '12', cy: '12', r: '9.5', stroke: 'currentColor', 'stroke-opacity': '0.18', 'stroke-width': '3' }],
  ['path', { d: 'M21.5 12A9.5 9.5 0 0 0 12 2.5', stroke: 'currentColor', 'stroke-width': '3', 'stroke-linecap': 'round' }],
] as const;

/** Fixed classes: the screen reader status, the root on its own, wrapping content, over the whole page, and the mask over wrapped content. */
export const SPIN_PARTS = {
  /** the live region that says "Loading" to screen readers (the visible spinner is aria-hidden) */
  status: 'sr-only',
  /** a spinner on its own */
  inline: 'inline-flex',
  /** the root around wrapped content */
  nested: 'relative isolate',
  /** fullscreen: a dark layer over the page */
  fullscreen: 'fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 transition-opacity duration-200 starting:opacity-0',
  /** the layer over wrapped content that holds the spinner */
  mask: 'absolute inset-0 z-[4] flex max-h-[400px] items-center justify-center',
};

/** Options of spinLook(). */
export interface SpinLookOptions {
  size?: SpinSize | (string & {});
  /** white indicator and tip (fullscreen, on the dark layer) */
  light?: boolean;
  /** wrapped content is covered (spinning, after the delay); the wrapped content should also be inert then */
  shown?: boolean;
}

/**
 * Classes of the parts: status (the visible box, aria-hidden; SPIN_PARTS.status is the live region), ring (the built-in indicator), indicator (a
 * box around a custom indicator), tip, container (the wrapped content).
 */
export function spinLook({ size = 'default', light = false, shown = false }: SpinLookOptions = {}): {
  status: string;
  ring: string;
  indicator: string;
  tip: string;
  container: string;
} {
  const s = SPIN_SIZES[size as SpinSize] ?? SPIN_SIZES.default;
  const color = light ? 'text-white' : 'text-primary dark:text-primary-light';
  return {
    status: cx('flex flex-col items-center gap-2', color),
    ring: cx('animate-spin [animation-duration:0.8s]', s.box),
    indicator: cx('inline-flex', s.box, '[&_svg]:size-full'),
    tip: cx(s.text, color),
    container: cx('transition-opacity duration-300', shown && 'pointer-events-none opacity-40 blur-[1px] select-none'),
  };
}
