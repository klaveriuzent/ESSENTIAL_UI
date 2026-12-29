/*
 * Gesture math for SwipeAction, kept free of React so tests/core/mobile.test.js can run it.
 *
 * Offsets: x > 0 means the content moved right, which uncovers the LEFT actions;
 * x < 0 uncovers the RIGHT actions.
 */

/**
 * Rubber band: past `limit` the content keeps following the finger, but slower and slower.
 * Inside the limit it moves 1:1.
 */
export function resist(x: number, limit: number): number {
  const a = Math.abs(x);
  if (limit <= 0) return x / 4;
  if (a <= limit) return x;
  const over = a - limit;
  return Math.sign(x) * (limit + over / (1 + over / limit));
}

/** Clamps x to the sides that have actions (no actions on a side = no movement towards it, only a nudge). */
export function allowedOffset(x: number, { left, right }: { left: number; right: number }): number {
  if (x > 0 && left <= 0) return Math.min(x, 0) + resist(x, 0) * 0.25;
  if (x < 0 && right <= 0) return Math.max(x, 0) + resist(x, 0) * 0.25;
  return x;
}

/** A side of the row whose actions a swipe uncovers. */
export type SwipeSide = 'left' | 'right';

/** Which sides trigger their outer action on a full swipe. */
export interface FullSwipe {
  left?: boolean;
  right?: boolean;
}

/**
 * Which sides a long swipe runs on. Not set (undefined): every side except one whose outer action is
 * 'danger', so a destructive action never runs from a swipe that went a little too far. true / false /
 * 'left' / 'right' set it as given.
 * @param outer  color of the outer action of each side
 */
export function resolveFullSwipe(fullSwipe: boolean | SwipeSide | undefined, outer: { left?: string; right?: string } = {}): FullSwipe {
  if (fullSwipe === undefined) return { left: outer.left !== 'danger', right: outer.right !== 'danger' };
  if (fullSwipe === true) return { left: true, right: true };
  return fullSwipe ? { [fullSwipe]: true } : {};
}

/** Where a released swipe settles (see settle). */
export type SwipeSettle = { type: 'close' } | { type: 'open'; side: SwipeSide } | { type: 'trigger'; side: SwipeSide };

/**
 * Where a released swipe settles.
 * @param x         offset at release
 * @param velocity  px per ms, positive = moving right
 * @param o         left, right: widths of the action groups, width: row width,
 *        fullSwipe: { left, right } booleans, fullRatio: share of the width (0.6)
 */
export function settle(
  x: number,
  velocity: number,
  {
    left = 0,
    right = 0,
    width = 0,
    fullSwipe = {},
    fullRatio = 0.6,
  }: { left?: number; right?: number; width?: number; fullSwipe?: FullSwipe; fullRatio?: number },
): SwipeSettle {
  const side: SwipeSide | null = x > 0 ? 'left' : x < 0 ? 'right' : null;
  if (!side) return { type: 'close' };
  const size = side === 'left' ? left : right;
  if (size <= 0) return { type: 'close' };
  const a = Math.abs(x);
  const dir = Math.sign(x);
  if (fullSwipe[side] && width > 0 && a >= width * fullRatio) return { type: 'trigger', side };
  // a flick in the opening direction opens; a flick back closes
  const flick = Math.abs(velocity) > 0.5;
  if (flick && Math.sign(velocity) === dir && a > 16) return { type: 'open', side };
  if (flick && Math.sign(velocity) === -dir) return { type: 'close' };
  return a >= size / 2 ? { type: 'open', side } : { type: 'close' };
}

/**
 * True once the drag is past the full-swipe point (the outer action takes the whole row).
 */
export const isFullSwipe = (
  x: number,
  { width = 0, fullSwipe = {}, fullRatio = 0.6 }: { width?: number; fullSwipe?: FullSwipe; fullRatio?: number },
): boolean =>
  width > 0 && Math.abs(x) >= width * fullRatio && !!fullSwipe[x > 0 ? 'left' : 'right'];

/**
 * Decides what a pointer move is: 'horizontal' (a swipe: clearly sideways, 1.5 times as far as up or down),
 * 'vertical' (a scroll, let it go) or null (not enough movement yet, or a slant that can still become either).
 */
export function gestureAxis(dx: number, dy: number, slop = 8): 'horizontal' | 'vertical' | null {
  if (Math.abs(dx) < slop && Math.abs(dy) < slop) return null;
  if (Math.abs(dy) >= Math.abs(dx)) return 'vertical';
  return Math.abs(dx) >= Math.abs(dy) * 1.5 ? 'horizontal' : null;
}

/** Speed of the last part of a drag from [{ x, t }] samples, px per ms. */
export function velocityOf<K extends string = 'x'>(
  samples: readonly ({ t: number } & Record<K, number>)[],
  key: K = 'x' as K,
  window = 100,
): number {
  if (samples.length < 2) return 0;
  const last = samples[samples.length - 1];
  let first = samples[0];
  for (let i = samples.length - 2; i >= 0; i--) {
    first = samples[i];
    if (last.t - samples[i].t >= window) break;
  }
  const dt = last.t - first.t;
  return dt > 0 ? (last[key] - first[key]) / dt : 0;
}
