/*
 * Zoom / pan math for the Image preview, kept free of React so tests/core/image.test.js can run it.
 * Offsets are measured from the center of the viewport, in screen pixels.
 */

export const MIN_SCALE = 0.25;
export const MAX_SCALE = 8;

export const clampScale = (s: number, min = MIN_SCALE, max = MAX_SCALE): number => Math.min(max, Math.max(min, s));

/** Size of the image box after rotating by `rotate` degrees (90 / 270 swap the sides). */
export function rotatedSize(width: number, height: number, rotate: number): { width: number; height: number } {
  const quarter = Math.abs(Math.round(rotate / 90)) % 2 === 1;
  return quarter ? { width: height, height: width } : { width, height };
}

/**
 * Keeps a panned image on screen: while it is larger than the viewport it can move until its edge
 * meets the viewport edge; while it is smaller it stays centered on that axis.
 */
export function clampOffset(
  { x, y }: { x: number; y: number },
  { width, height }: { width: number; height: number },
  scale: number,
  viewport: { width: number; height: number },
): { x: number; y: number } {
  const limitX = Math.max(0, (width * scale - viewport.width) / 2);
  const limitY = Math.max(0, (height * scale - viewport.height) / 2);
  return {
    x: Math.min(limitX, Math.max(-limitX, x)) || 0,
    y: Math.min(limitY, Math.max(-limitY, y)) || 0,
  };
}

/**
 * Zooms to `next` scale while the point under the cursor stays where it is.
 * `point` is the cursor position relative to the viewport center.
 */
export function zoomAt(
  { scale, x, y }: { scale: number; x: number; y: number },
  next: number,
  point: { x: number; y: number } = { x: 0, y: 0 },
): { scale: number; x: number; y: number } {
  const s = clampScale(next);
  const k = s / scale;
  return { scale: s, x: point.x - (point.x - x) * k, y: point.y - (point.y - y) * k };
}

/** Next zoom step: ×1.5 in, ÷1.5 out, snapping to 1 when it passes it. */
export function stepScale(scale: number, direction: number): number {
  const next = direction > 0 ? scale * 1.5 : scale / 1.5;
  if ((scale < 1 && next > 1) || (scale > 1 && next < 1)) return 1;
  return clampScale(next);
}

/** CSS transform for the preview image: move, then rotate, then scale (with flips as negative scale). */
export const transformOf = ({
  x,
  y,
  scale,
  rotate,
  flipX,
  flipY,
}: {
  x: number;
  y: number;
  scale: number;
  rotate: number;
  flipX?: boolean;
  flipY?: boolean;
}): string =>
  `translate3d(${x}px, ${y}px, 0) rotate(${rotate}deg) scale(${scale * (flipX ? -1 : 1)}, ${scale * (flipY ? -1 : 1)})`;

/** Index after moving `step` within `count` items (wraps when `loop`, otherwise stops at the ends). */
export function stepIndex(index: number, step: number, count: number, loop = false): number {
  if (count <= 0) return 0;
  const next = index + step;
  if (loop) return ((next % count) + count) % count;
  return Math.min(count - 1, Math.max(0, next));
}

/**
 * Offset after one keyboard / button pan step: `dx` / `dy` are -1, 0 or 1 (1 shows more of the right / bottom, so the
 * image moves the other way); a step is `fraction` of the viewport. Clamp the result with clampOffset.
 */
export function panOffset(
  { x, y }: { x: number; y: number },
  dx: number,
  dy: number,
  viewport: { width: number; height: number },
  fraction = 0.1,
): { x: number; y: number } {
  return { x: x - dx * viewport.width * fraction, y: y - dy * viewport.height * fraction };
}
