/*
 * Radar chart geometry, with no framework in it: one spoke per category, starting at the top and going
 * clockwise; values measured from the center (the axis minimum) out to the radius (the axis maximum).
 */
import { textPx, textWidth } from './chartUtils.ts';

export type RadarGridShape = 'polygon' | 'circle';
type Point = readonly [number, number];

/** Angle of spoke `i` of `n` (radians, 0 = up, clockwise). */
export const spokeAngle = (i: number, n: number): number => (n > 0 ? (i / n) * Math.PI * 2 : 0);

/** A point `r` from the center along spoke angle `a`. */
export const spokePoint = (cx: number, cy: number, r: number, a: number): [number, number] => [cx + r * Math.sin(a), cy - r * Math.cos(a)];

/** Distance from the center of a value on an axis from min (center) to max (radius); clamped to the radius. */
export function radarRadius(v: number, axis: { min: number; max: number }, radius: number): number {
  const span = axis.max - axis.min || 1;
  return Math.min(radius, Math.max(0, ((v - axis.min) / span) * radius));
}

/**
 * Path of a closed shape through the points. Straight edges, or a smooth closed curve (a Catmull-Rom
 * spline as cubic curves), which passes through every point.
 */
export function closedPath(points: readonly Point[], smooth = false): string {
  const n = points.length;
  if (!n) return '';
  const f = (v: number) => Math.round(v * 100) / 100;
  if (!smooth || n < 3) return `M${points.map(([x, y]) => `${f(x)},${f(y)}`).join('L')}Z`;
  let d = `M${f(points[0][0])},${f(points[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${f(p2[0])},${f(p2[1])}`;
  }
  return `${d}Z`;
}

/** Path of one grid ring: a polygon through the spokes, or a circle. */
export function ringPath(cx: number, cy: number, r: number, n: number, shape: RadarGridShape = 'polygon'): string {
  if (shape === 'circle' || n < 3) {
    const f = (v: number) => Math.round(v * 100) / 100;
    return `M${f(cx)},${f(cy - r)}A${f(r)},${f(r)} 0 1 1 ${f(cx)},${f(cy + r)}A${f(r)},${f(r)} 0 1 1 ${f(cx)},${f(cy - r)}Z`;
  }
  return closedPath(Array.from({ length: n }, (_, i) => spokePoint(cx, cy, r, spokeAngle(i, n))));
}

/**
 * Center and radius for a box, leaving room for the category labels around it.
 * labelWidth: the widest label (px; capped, longer labels are cut).
 */
export function radarLayout(width: number, height: number, categories: readonly string[], maxLabel = textPx(128)): { cx: number; cy: number; radius: number; labelWidth: number } {
  // on narrow boxes the labels are cut rather than shrinking the circle: it keeps at least 60% of
  // the radius it would have without side labels (at least 40 px for a label)
  const room = Math.max(0, Math.min(width / 2 - 14, height / 2 - textPx(26)));
  const cap = Math.max(40, width / 2 - 14 - room * 0.6);
  const labelWidth = Math.min(maxLabel, cap, Math.max(0, ...categories.map((c) => textWidth(c))));
  const radius = Math.max(0, Math.min(width / 2 - labelWidth - 14, height / 2 - textPx(26)));
  return { cx: width / 2, cy: height / 2, radius, labelWidth };
}

/** Where a category label goes and how it is anchored, just outside the end of its spoke. */
export function labelPlacement(cx: number, cy: number, radius: number, a: number): { x: number; y: number; anchor: 'start' | 'middle' | 'end'; dy: string } {
  const [x, y] = spokePoint(cx, cy, radius + 12, a);
  const s = Math.sin(a);
  const c = Math.cos(a);
  return { x, y, anchor: s > 0.2 ? 'start' : s < -0.2 ? 'end' : 'middle', dy: c > 0.5 ? '0' : c < -0.5 ? '0.8em' : '0.35em' };
}

/** The spoke nearest to a point (for hover): its index, or null at the very center. */
export function nearestSpoke(x: number, y: number, cx: number, cy: number, n: number): number | null {
  const dx = x - cx;
  const dy = y - cy;
  if (n < 1 || Math.hypot(dx, dy) < 4) return null;
  let a = Math.atan2(dx, -dy);
  if (a < 0) a += Math.PI * 2;
  return Math.round(a / ((Math.PI * 2) / n)) % n;
}

/**
 * Runs of spokes that have a value, for drawing a shape with gaps: [[1, 2, 3], [5]] means spokes 1-3
 * are joined and 5 stands alone (go round: a run may wrap past the last spoke). Every spoke with a
 * value: one run of all spokes (closed: true). No values: no runs.
 */
export function radarRuns(values: readonly (number | null | undefined)[]): { runs: number[][]; closed: boolean } {
  const n = values.length;
  const has = (i: number) => values[i % n] != null;
  const gap = values.findIndex((v) => v == null);
  if (gap < 0) return { runs: n ? [values.map((_, i) => i)] : [], closed: n > 0 };
  const runs: number[][] = [];
  let run: number[] = [];
  for (let k = 1; k <= n; k++) {
    const i = (gap + k) % n;
    if (has(i)) run.push(i);
    else if (run.length) {
      runs.push(run);
      run = [];
    }
  }
  if (run.length) runs.push(run);
  return { runs, closed: false };
}

/** Dash pattern of series i (the first solid), so series differ by more than color. */
export const RADAR_DASHES = ['', '6 3', '2 3', '8 3 2 3', '1 4', '10 4', '4 2 1 2', '12 3 3 3'];
export const radarDash = (i: number): string | undefined => RADAR_DASHES[i % RADAR_DASHES.length] || undefined;
