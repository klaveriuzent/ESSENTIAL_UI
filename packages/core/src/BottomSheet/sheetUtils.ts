/*
 * Snap math for BottomSheet, kept free of React so tests/core/mobile.test.js can run it.
 * Heights are measured from the bottom of the screen (how much of the sheet shows).
 */

/**
 * Snap points as pixel heights, ascending, duplicates removed.
 * A point is a share of the viewport (0.4), a percentage string ('60%') or pixels (320, '320px').
 */
/** A snap point: a share of the viewport (0.4), a percentage string ('60%') or pixels (320, '320px'). */
export type SnapPoint = number | string;

export function snapHeights(points: SnapPoint[] | null | undefined, viewport: number): number[] {
  const px = (p: SnapPoint): number => {
    if (typeof p === 'string') {
      const s = p.trim();
      if (s.endsWith('%')) return (parseFloat(s) / 100) * viewport;
      return parseFloat(s);
    }
    return p <= 1 ? p * viewport : p;
  };
  const list = (points?.length ? points : [0.5, 1]).map(px).filter((h) => Number.isFinite(h) && h > 0).map((h) => Math.min(Math.round(h), viewport));
  return [...new Set(list)].sort((a, b) => a - b);
}

/**
 * Height while dragging: follows the finger, with a rubber band above the highest snap point and
 * nothing below 0.
 */
export function dragHeight(h: number, max: number): number {
  if (h <= 0) return 0;
  if (h <= max) return h;
  const over = h - max;
  return max + over / (1 + over / 80) ;
}

/**
 * Where a released drag settles: the snap index, or -1 to close.
 * The release speed (px per ms, positive = moving up) throws the sheet: the height is projected
 * ~200 ms ahead before picking the nearest snap point.
 */
export function settleSnap(height: number, velocity: number, snaps: number[], { dismissible = true }: { dismissible?: boolean } = {}): number {
  if (!snaps.length) return -1;
  const projected = height + velocity * 200;
  if (dismissible && (projected < snaps[0] / 2 || (velocity < -0.8 && height < snaps[0]))) return -1;
  let best = 0;
  for (let i = 1; i < snaps.length; i++) {
    if (Math.abs(snaps[i] - projected) < Math.abs(snaps[best] - projected)) best = i;
  }
  return best;
}

/** Next snap for the keyboard / handle button: up (+1) or down (-1); -1 = close when allowed. */
export function stepSnap(index: number, dir: number, count: number, { dismissible = true }: { dismissible?: boolean } = {}): number {
  const next = index + dir;
  if (next >= count) return count - 1;
  if (next < 0) return dismissible ? -1 : 0;
  return next;
}

/**
 * Space an on-screen keyboard covers at the bottom of the window (px), from the window height and the
 * visual viewport. A pinch zoom (scale above 1) also shrinks the visual viewport, so it counts as no keyboard.
 */
export function keyboardInset(windowHeight: number, viewportHeight: number, offsetTop = 0, scale = 1): number {
  if (!(windowHeight > 0) || !(viewportHeight > 0) || scale > 1.01) return 0;
  return Math.max(0, Math.round(windowHeight - viewportHeight - Math.max(0, offsetTop)));
}

/**
 * Whether a touch that starts on `target` has something of its own to scroll or drag inside `root`: an
 * element whose content overflows, or a range input.
 */
export function touchScrolls(target: Element | null, root: Element): boolean {
  for (let el = target; el && root.contains(el); el = el.parentElement) {
    if (el.matches('input[type="range"]')) return true;
    const { overflowY, overflowX } = getComputedStyle(el);
    if (el.scrollHeight > el.clientHeight && /auto|scroll/.test(overflowY)) return true;
    if (el.scrollWidth > el.clientWidth && /auto|scroll/.test(overflowX)) return true;
  }
  return false;
}

/**
 * Keeps a finger on the sheet or its mask from scrolling the page behind: iOS does that even with
 * `overflow: hidden` on <body>. A pinch (two fingers) is left alone. Returns the function that stops it.
 */
export function holdPageScroll(root: HTMLElement): () => void {
  const onMove = (e: TouchEvent) => {
    if (e.touches.length > 1 || !e.cancelable) return;
    if (!touchScrolls(e.target instanceof Element ? e.target : null, root)) e.preventDefault();
  };
  root.addEventListener('touchmove', onMove, { passive: false });
  return () => root.removeEventListener('touchmove', onMove);
}
