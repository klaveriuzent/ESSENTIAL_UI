/*
 * Size math for Splitter, kept free of React so tests/core/splitter.test.js can run it.
 * All sizes here are pixels along the splitter's direction.
 */

/** A size prop: px (240, '240px') or a percentage ('30%'). */
export type PanelSize = number | string;

/** The size props of a Splitter panel read here. */
export interface SplitterPanel {
  size?: PanelSize | null;
  defaultSize?: PanelSize | null;
  min?: PanelSize | null;
  max?: PanelSize | null;
}

/** A size prop in px: 240, '240px' or '30%' (of `total`); empty = null (no size given). */
export function parseSize(value: PanelSize | null | undefined, total: number): number | null {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value === 'number') return value;
  const s = String(value).trim();
  const n = parseFloat(s);
  if (!Number.isFinite(n)) return null;
  return s.endsWith('%') ? (n / 100) * total : n;
}

export const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

/**
 * Minimums that fit `total`: when they add up to more than the space (a narrow screen), each is scaled down
 * by the same factor, so the panels still fill the container instead of running past its edge.
 */
export function roomyMin(min: number[], total: number): number[] {
  const sum = min.reduce((a, b) => a + b, 0);
  if (!(total > 0) || sum <= total) return min;
  const factor = total / sum;
  return min.map((m) => m * factor);
}

/** Limits per panel in px: { min: [...], max: [...] }. Minimums that do not fit `total` are loosened (roomyMin). */
export function limitsOf(panels: SplitterPanel[], total: number): { min: number[]; max: number[] } {
  return {
    min: roomyMin(
      panels.map((p) => Math.max(0, parseSize(p.min, total) ?? 0)),
      total
    ),
    max: panels.map((p) => parseSize(p.max, total) ?? Infinity),
  };
}

/**
 * Makes sizes fit `total` within each panel's limits: the difference is spread over the panels
 * that can still grow / shrink, a few rounds so a clamped panel passes its share on.
 * `locked` panels (e.g. collapsed ones) keep their size.
 */
export function fit(sizes: number[], total: number, minIn: number[], max: number[], locked: readonly boolean[] = []): number[] {
  // the space left for the panels that may change; their minimums must fit in it
  const room = total - sizes.reduce((a, s, i) => a + (locked[i] ? s : 0), 0);
  const free = roomyMin(
    minIn.map((m, i) => (locked[i] ? 0 : m)),
    Math.max(0, room)
  );
  const min = minIn.map((m, i) => (locked[i] ? m : free[i]));
  const out = sizes.map((s, i) => (locked[i] ? s : clamp(s, min[i], max[i])));
  for (let round = 0; round < 8; round++) {
    const diff = total - out.reduce((a, b) => a + b, 0);
    if (Math.abs(diff) < 0.5) break;
    const open = out.map((s, i) => !locked[i] && (diff > 0 ? s < max[i] : s > min[i]));
    const count = open.filter(Boolean).length;
    if (!count) break;
    out.forEach((s, i) => {
      if (open[i]) out[i] = clamp(s + diff / count, min[i], max[i]);
    });
  }
  return out;
}

/** Starting sizes: given sizes as stated, the rest share what is left equally. */
export function initialSizes(panels: SplitterPanel[], total: number): number[] {
  const given = panels.map((p) => parseSize(p.size ?? p.defaultSize, total));
  const used = given.reduce<number>((a, s) => a + (s ?? 0), 0);
  const free = given.filter((s) => s === null).length;
  const share = free ? Math.max(0, total - used) / free : 0;
  const { min, max } = limitsOf(panels, total);
  return fit(
    given.map((s) => s ?? share),
    total,
    min,
    max
  );
}

/**
 * Drags divider `i` (between panel i and i + 1) by `delta` px. Only those two panels change, and
 * each stays within its limits; their total stays the same.
 */
export function moveDivider(sizes: number[], i: number, delta: number, min: number[], max: number[]): number[] {
  const a = sizes[i];
  const b = sizes[i + 1];
  const pair = a + b;
  let na = clamp(a + delta, min[i], max[i]);
  let nb = pair - na;
  if (nb < min[i + 1]) nb = min[i + 1];
  if (nb > max[i + 1]) nb = max[i + 1];
  na = pair - nb;
  const out = [...sizes];
  out[i] = na;
  out[i + 1] = nb;
  return out;
}

/** Scales sizes to a new total (the container was resized), then fits them to the limits. */
export function rescale(sizes: number[], total: number, min: number[], max: number[], locked: readonly boolean[] = []): number[] {
  const sum = sizes.reduce((a, b) => a + b, 0);
  if (!sum) return sizes;
  const factor = total / sum;
  return fit(
    sizes.map((s, i) => (locked[i] ? s : s * factor)),
    total,
    min,
    max,
    locked
  );
}

/**
 * Collapses panel `i` to 0, giving its space to the neighbour on the side of divider `toward`
 * (the panel at i + 1 for 'end', i - 1 for 'start'). Returns the new sizes.
 */
export function collapse(sizes: number[], i: number, neighbour: number): number[] {
  const out = [...sizes];
  out[neighbour] += out[i];
  out[i] = 0;
  return out;
}

/** Restores panel `i` to `size`, taking the space back from `neighbour` (never below its min). */
export function expand(sizes: number[], i: number, size: number, neighbour: number, min: number[]): number[] {
  const out = [...sizes];
  const take = Math.min(size, out[neighbour] - (min[neighbour] ?? 0));
  out[neighbour] -= Math.max(0, take);
  out[i] = Math.max(0, take);
  return out;
}
