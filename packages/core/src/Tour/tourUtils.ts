/*
 * Geometry for Tour, kept free of React so tests/core/tour.test.js can run it.
 */

import { computePosition } from '../floating.ts';
import type { AnchorRect, Placement, PopupPosition } from '../floating.ts';

/** A box with edges, like a DOMRect. */
export interface EdgeRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Highlighted area of a step (see spotlightRect). */
export interface SpotlightRect extends EdgeRect {
  width: number;
  height: number;
}

/** A width / height pair (viewport or panel). */
export interface Size {
  width: number;
  height: number;
}

/** A step target: an element, a ref ({ current }), or a function returning either. */
export type TourTarget<E = Element> = TourTargetValue<E> | (() => TourTargetValue<E>);

/** A step target without the function form: an element or a ref ({ current }). */
export type TourTargetValue<E = Element> = E | { current: E | null | undefined } | null | undefined;

/**
 * The highlighted area around a target: its rect grown by `padding`, kept inside the viewport.
 * Returns null without a target rect (the step is shown centered, everything dimmed).
 */
export function spotlightRect(rect: EdgeRect | null | undefined, padding: number, viewport: Size): SpotlightRect | null {
  if (!rect) return null;
  const left = Math.max(0, rect.left - padding);
  const top = Math.max(0, rect.top - padding);
  const right = Math.min(viewport.width, rect.right + padding);
  const bottom = Math.min(viewport.height, rect.bottom + padding);
  if (right <= left || bottom <= top) return null; // fully off screen
  return { left, top, width: right - left, height: bottom - top, right, bottom };
}

/** Panel position for a step without a target: centered in the viewport. */
export function centered(panel: Size, viewport: Size): { left: number; top: number } {
  return {
    left: Math.max(8, (viewport.width - panel.width) / 2),
    top: Math.max(8, (viewport.height - panel.height) / 2),
  };
}

/** Resolves a step target: an element, a ref ({ current }), or a function returning either. */
export function resolveTarget<E = Element>(target: TourTarget<E>): E | null {
  const value = typeof target === 'function' ? (target as () => TourTargetValue<E>)() : target;
  if (!value) return null;
  if (typeof value === 'object' && 'current' in value) return value.current ?? null;
  return value as E;
}

/** Clamps a step index into the step list. */
export const clampStep = (i: number | null | undefined, count: number): number => Math.min(Math.max(0, count - 1), Math.max(0, i ?? 0));

/** How a tour was closed: the × button, the Skip button, the last step's Finish button, or Esc. */
export type TourCloseReason = 'close' | 'skip' | 'finish' | 'escape';

const overlap = (pos: { left: number; top: number }, w: number, h: number, r: AnchorRect): number =>
  Math.max(0, Math.min(pos.left + w, r.right) - Math.max(pos.left, r.left)) * Math.max(0, Math.min(pos.top + h, r.bottom) - Math.max(pos.top, r.top));

/**
 * Panel position next to the highlighted area. When the asked side does not fit (e.g. left / right on a
 * narrow phone) the clamped panel would cover the target, so it falls back to below or above the target;
 * if every side covers it, the side that covers the least wins. Needs window (browser only).
 */
export function placePanel(rect: AnchorRect, w: number, h: number, placement: Placement, gap: number): PopupPosition {
  const first = computePosition(rect, w, h, placement, gap);
  if (!overlap(first, w, h, rect)) return first;
  let best = first;
  let least = overlap(first, w, h, rect);
  for (const side of ['bottom', 'top'] as const) {
    const pos = computePosition(rect, w, h, side, gap);
    const o = overlap(pos, w, h, rect);
    if (!o) return pos;
    if (o < least) {
      best = pos;
      least = o;
    }
  }
  return best;
}
