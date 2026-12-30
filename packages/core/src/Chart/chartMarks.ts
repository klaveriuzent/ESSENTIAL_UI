/*
 * Series marks besides color: a dash pattern per line and a marker shape per series, so series stay
 * apart in grayscale and for people who do not see the colors. Used by Line, Area and Scatter and their
 * legends (no JSX, so node:test can import it).
 */

/** Dash patterns (SVG stroke-dasharray) by series index: solid first, then dashes and dots. Room for 8 series. */
export const SERIES_DASHES: readonly string[] = ['', '8 5', '1 5', '12 5 1 5', '4 4', '16 5', '1 5 6 5', '8 5 1 5 1 5'];

/** Marker shapes by series index. */
export const MARKER_SHAPES = ['circle', 'square', 'triangle', 'diamond', 'triangle-down', 'cross', 'x', 'star'] as const;

/** A marker shape. */
export type MarkerShape = (typeof MARKER_SHAPES)[number];

/** Dash pattern of series i (undefined = solid). Patterns repeat after 8 series. */
export function seriesDash(i: number): string | undefined {
  const d = SERIES_DASHES[((i % SERIES_DASHES.length) + SERIES_DASHES.length) % SERIES_DASHES.length];
  return d || undefined;
}

/** Marker shape of series i. Shapes repeat after 8 series. */
export function markerShape(i: number): MarkerShape {
  return MARKER_SHAPES[((i % MARKER_SHAPES.length) + MARKER_SHAPES.length) % MARKER_SHAPES.length];
}

const f = (n: number) => Math.round(n * 100) / 100;

function polygon(cx: number, cy: number, radii: readonly number[], start: number): string {
  const step = (Math.PI * 2) / radii.length;
  return `${radii.map((r, k) => `${k ? 'L' : 'M'}${f(cx + r * Math.cos(start + step * k))} ${f(cy + r * Math.sin(start + step * k))}`).join('')}Z`;
}

function plus(cx: number, cy: number, r: number, turn: number): string {
  // arm length a, half width w; the 12 corners of a plus sign, turned by `turn` radians
  const a = r * 1.25;
  const w = r * 0.42;
  const pts: [number, number][] = [
    [-w, -a], [w, -a], [w, -w], [a, -w], [a, w], [w, w], [w, a], [-w, a], [-w, w], [-a, w], [-a, -w], [-w, -w],
  ];
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  return `${pts.map(([x, y], k) => `${k ? 'L' : 'M'}${f(cx + x * c - y * s)} ${f(cy + x * s + y * c)}`).join('')}Z`;
}

/**
 * SVG path of a marker centred on (cx, cy). `r` is the radius of the circle the shape stands in for;
 * the other shapes are sized to about the same area, so no series looks heavier.
 */
export function markerPath(shape: MarkerShape, cx: number, cy: number, r: number): string {
  const R = Math.max(0, r);
  switch (shape) {
    case 'square':
      return polygon(cx, cy, [R * 1.27, R * 1.27, R * 1.27, R * 1.27], Math.PI / 4);
    case 'triangle':
      return polygon(cx, cy, [R * 1.55, R * 1.55, R * 1.55], -Math.PI / 2);
    case 'triangle-down':
      return polygon(cx, cy, [R * 1.55, R * 1.55, R * 1.55], Math.PI / 2);
    case 'diamond':
      return polygon(cx, cy, [R * 1.3, R * 1.3, R * 1.3, R * 1.3], -Math.PI / 2);
    case 'cross':
      return plus(cx, cy, R, 0);
    case 'x':
      return plus(cx, cy, R, Math.PI / 4);
    case 'star':
      return polygon(cx, cy, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((k) => (k % 2 ? R * 1.55 : R * 0.65)), -Math.PI / 2);
    default:
      return `M${f(cx - R)} ${f(cy)}a${f(R)} ${f(R)} 0 1 0 ${f(R * 2)} 0a${f(R)} ${f(R)} 0 1 0 ${f(-R * 2)} 0Z`;
  }
}

/**
 * How many other points lie within `reach` px of point i (points drawn on top of each other).
 * Returns 0 for an index out of range.
 */
export function overlapCount(points: readonly { x: number; y: number }[], i: number, reach = 3): number {
  const p = points[i];
  if (!p) return 0;
  const r2 = reach * reach;
  let n = 0;
  points.forEach((q, k) => {
    if (k !== i && (q.x - p.x) ** 2 + (q.y - p.y) ** 2 <= r2) n++;
  });
  return n;
}

/** A straight line through points: y = intercept + slope * x, and how well it fits (0..1). */
export interface LinearTrend {
  slope: number;
  intercept: number;
  /** Share of the spread in y that the line explains, 0 (none) to 1 (all points on the line) */
  r2: number;
}

/** Least-squares line through the points, or null with fewer than 2 points or a single x value. */
export function linearTrend(points: readonly { x: number; y: number }[]): LinearTrend | null {
  const n = points.length;
  if (n < 2) return null;
  const mx = points.reduce((sum, p) => sum + p.x, 0) / n;
  const my = points.reduce((sum, p) => sum + p.y, 0) / n;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (const p of points) {
    sxx += (p.x - mx) ** 2;
    sxy += (p.x - mx) * (p.y - my);
    syy += (p.y - my) ** 2;
  }
  if (!(sxx > 0)) return null;
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx, r2: syy > 0 ? Math.min(1, (sxy * sxy) / (sxx * syy)) : 1 };
}
