/*
 * Layout math of the Scatter, Treemap and Sankey charts (no JSX, so node:test can import it).
 */

// ---------------------------------------------------------------- Scatter

/**
 * Radius of a bubble whose area (not radius) follows the value, between rMin and rMax px.
 * A value outside [min, max] is clamped; missing sizes get rMin.
 */
export function bubbleRadius(value: number | null | undefined, min: number, max: number, rMin = 4, rMax = 24): number {
  if (value === null || value === undefined || !Number.isFinite(value)) return rMin;
  if (max <= min) return (rMin + rMax) / 2;
  const t = Math.min(1, Math.max(0, (value - min) / (max - min)));
  return Math.sqrt(rMin * rMin + t * (rMax * rMax - rMin * rMin));
}

/** Index of the point nearest to (x, y) within `reach` px, else -1. */
export function nearestPoint(points: readonly { x: number; y: number }[], x: number, y: number, reach = Infinity): number {
  let best = -1;
  let bestD = reach * reach;
  points.forEach((p, i) => {
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d <= bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

// ---------------------------------------------------------------- Treemap

/** A rectangle of a treemap. */
export interface TreemapRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Aspect ratio of the worst rectangle in a row of areas laid along a side of length `side`. */
function worst(areas: readonly number[], side: number): number {
  let sum = 0;
  let max = 0;
  let min = Infinity;
  for (const a of areas) {
    sum += a;
    if (a > max) max = a;
    if (a < min) min = a;
  }
  const s2 = side * side;
  return Math.max((s2 * max) / (sum * sum), (sum * sum) / (s2 * min));
}

/**
 * Squarified treemap: splits the box into one rectangle per value, areas in proportion to the values,
 * as close to squares as it can. The result is in the order of `values`; values <= 0 get an empty
 * rectangle. Bigger values are placed first (top left).
 */
export function squarify(values: readonly (number | null | undefined)[], x: number, y: number, w: number, h: number): TreemapRect[] {
  const out: TreemapRect[] = values.map(() => ({ x, y, w: 0, h: 0 }));
  const order = values
    .map((v, i) => [Number(v) || 0, i] as const)
    .filter(([v]) => v > 0)
    .sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  const total = order.reduce((s, [v]) => s + v, 0);
  if (!total || w <= 0 || h <= 0) return out;
  const scale = (w * h) / total;
  let rx = x;
  let ry = y;
  let rw = w;
  let rh = h;
  let row: number[] = []; // positions in `order`

  const place = (items: number[]) => {
    const areas = items.map((k) => order[k][0] * scale);
    const sum = areas.reduce((s, a) => s + a, 0);
    if (rw >= rh) {
      // a column on the left
      const cw = rh > 0 ? sum / rh : 0;
      let cy = ry;
      items.forEach((k, j) => {
        const ch = cw > 0 ? areas[j] / cw : 0;
        out[order[k][1]] = { x: rx, y: cy, w: cw, h: ch };
        cy += ch;
      });
      rx += cw;
      rw = Math.max(0, rw - cw);
    } else {
      // a row along the top
      const rowH = rw > 0 ? sum / rw : 0;
      let cx = rx;
      items.forEach((k, j) => {
        const cw = rowH > 0 ? areas[j] / rowH : 0;
        out[order[k][1]] = { x: cx, y: ry, w: cw, h: rowH };
        cx += cw;
      });
      ry += rowH;
      rh = Math.max(0, rh - rowH);
    }
  };

  for (let k = 0; k < order.length; ) {
    const side = Math.min(rw, rh);
    const area = (j: number) => order[j][0] * scale;
    const current = row.map(area);
    if (!row.length || worst([...current, area(k)], side) <= worst(current, side)) {
      row.push(k);
      k++;
    } else {
      place(row);
      row = [];
    }
  }
  if (row.length) place(row);
  return out;
}

/** A node of Treemap data: a leaf has a value, a group has children (its value is their sum). */
export interface TreemapNode {
  name: string;
  value?: number | null;
  children?: readonly TreemapNode[] | null;
}

/** A drawn tile of a treemap. */
export interface TreemapTile extends TreemapRect {
  name: string;
  value: number;
  /** Index of the top-level group (for its color). */
  group: number;
  /** Names from the top level down to this tile. */
  path: string[];
  /** 0 for a top-level node, 1 for its children. */
  depth: number;
  /** A tile with no children drawn inside it. */
  leaf: boolean;
}

/** The value of a node: its own value, else the sum of its children's. */
export function treemapValue(node: TreemapNode): number {
  if (node.children?.length) return node.children.reduce((s, c) => s + treemapValue(c), 0);
  const v = Number(node.value);
  return Number.isFinite(v) && v > 0 ? v : 0;
}

/**
 * Tiles of a two-level treemap: the top-level nodes split the box, and the children of a group split
 * the group's tile below a header of `header` px (when the tile is tall enough), `gap` px apart.
 * Deeper levels are summed into their level-1 ancestor.
 */
export function treemapLayout(
  nodes: readonly TreemapNode[],
  width: number,
  height: number,
  { gap = 2, header = 20 }: { gap?: number; header?: number } = {},
): TreemapTile[] {
  const tiles: TreemapTile[] = [];
  const values = nodes.map(treemapValue);
  const half = gap / 2;
  squarify(values, 0, 0, width, height).forEach((r, g) => {
    const node = nodes[g];
    if (r.w <= 0 || r.h <= 0) return;
    const kids = node.children?.filter((c) => treemapValue(c) > 0) ?? [];
    const box = { x: r.x + half, y: r.y + half, w: Math.max(0, r.w - gap), h: Math.max(0, r.h - gap) };
    const leaf = kids.length === 0;
    tiles.push({ ...box, name: node.name, value: values[g], group: g, path: [node.name], depth: 0, leaf });
    if (leaf) return;
    const head = box.h > header * 2 && box.w > 40 ? header : 0;
    const inner = { x: box.x + 1, y: box.y + head + 1, w: Math.max(0, box.w - 2), h: Math.max(0, box.h - head - 2) };
    squarify(kids.map(treemapValue), inner.x, inner.y, inner.w, inner.h).forEach((c, k) => {
      if (c.w <= 0 || c.h <= 0) return;
      tiles.push({
        x: c.x + half,
        y: c.y + half,
        w: Math.max(0, c.w - gap),
        h: Math.max(0, c.h - gap),
        name: kids[k].name,
        value: treemapValue(kids[k]),
        group: g,
        path: [node.name, kids[k].name],
        depth: 1,
        leaf: true,
      });
    });
  });
  return tiles;
}

// ---------------------------------------------------------------- Sankey

/** A node of a laid-out Sankey chart. */
export interface SankeyNode {
  id: string;
  /** Column (0 = the sources). */
  depth: number;
  /** Larger of the flow in and the flow out. */
  value: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** Indexes into the links. */
  incoming: number[];
  outgoing: number[];
}

/** A link of a laid-out Sankey chart. */
export interface SankeyLink {
  source: string;
  target: string;
  value: number;
  /** Index of the data row it came from. */
  row: number;
  /** Band width in px. */
  width: number;
  /** Top of the band where it leaves the source / reaches the target. */
  sy: number;
  ty: number;
}

/** Options of sankeyLayout(). */
export interface SankeyOptions {
  /** Width of a node bar. @default 12 */
  nodeWidth?: number;
  /** Space between nodes of one column. @default 12 */
  nodePadding?: number;
  /** justify: nodes with no way out go to the last column; left: every node as far left as it can. @default 'justify' */
  align?: 'justify' | 'left';
  /** Rounds of moving nodes toward their neighbours (fewer crossings). @default 6 */
  iterations?: number;
}

/**
 * Sankey layout: nodes in columns by how many steps they are from a source, heights in proportion to
 * the flow, links as bands between them. Links back to an earlier node (a cycle), to the node itself,
 * or with no positive value are left out (`dropped` holds their row indexes).
 */
export function sankeyLayout(
  rows: readonly { source: string; target: string; value: number }[],
  width: number,
  height: number,
  { nodeWidth = 12, nodePadding = 12, align = 'justify', iterations = 6 }: SankeyOptions = {},
): { nodes: SankeyNode[]; links: SankeyLink[]; dropped: number[] } {
  const nodes: SankeyNode[] = [];
  const byId = new Map<string, SankeyNode>();
  const node = (id: string) => {
    let n = byId.get(id);
    if (!n) {
      n = { id, depth: 0, value: 0, x0: 0, x1: 0, y0: 0, y1: 0, incoming: [], outgoing: [] };
      byId.set(id, n);
      nodes.push(n);
    }
    return n;
  };
  const links: SankeyLink[] = [];
  const dropped: number[] = [];
  const reaches = (from: SankeyNode, to: SankeyNode): boolean => {
    const seen = new Set<SankeyNode>();
    const stack = [from];
    while (stack.length) {
      const n = stack.pop()!;
      if (n === to) return true;
      if (seen.has(n)) continue;
      seen.add(n);
      for (const l of n.outgoing) stack.push(byId.get(links[l].target)!);
    }
    return false;
  };
  rows.forEach((r, i) => {
    const v = Number(r.value);
    const s = String(r.source);
    const t = String(r.target);
    if (!(v > 0) || s === t) {
      dropped.push(i);
      return;
    }
    const a = node(s);
    const b = node(t);
    if (reaches(b, a)) {
      dropped.push(i);
      return;
    }
    const k = links.push({ source: s, target: t, value: v, row: i, width: 0, sy: 0, ty: 0 }) - 1;
    a.outgoing.push(k);
    b.incoming.push(k);
  });
  if (!nodes.length) return { nodes, links, dropped };

  // columns: the longest path from a source
  const indeg = new Map(nodes.map((n) => [n, n.incoming.length]));
  const queue = nodes.filter((n) => !n.incoming.length);
  while (queue.length) {
    const n = queue.shift()!;
    for (const l of n.outgoing) {
      const t = byId.get(links[l].target)!;
      t.depth = Math.max(t.depth, n.depth + 1);
      indeg.set(t, indeg.get(t)! - 1);
      if (!indeg.get(t)) queue.push(t);
    }
  }
  const last = Math.max(...nodes.map((n) => n.depth));
  if (align === 'justify') for (const n of nodes) if (!n.outgoing.length) n.depth = last;
  for (const n of nodes) {
    const sum = (ls: number[]) => ls.reduce((s, l) => s + links[l].value, 0);
    n.value = Math.max(sum(n.incoming), sum(n.outgoing));
  }

  const columns: SankeyNode[][] = Array.from({ length: last + 1 }, () => []);
  for (const n of nodes) columns[n.depth].push(n);
  const step = last > 0 ? (width - nodeWidth) / last : 0;
  for (const n of nodes) {
    n.x0 = last > 0 ? n.depth * step : (width - nodeWidth) / 2;
    n.x1 = n.x0 + nodeWidth;
  }

  // vertical scale: the fullest column fits the height
  const ky = Math.min(
    ...columns.filter((c) => c.length).map((c) => (height - (c.length - 1) * nodePadding) / Math.max(1e-9, c.reduce((s, n) => s + n.value, 0))),
  );
  const scale = Math.max(0, ky);
  for (const c of columns) {
    let y = 0;
    for (const n of c) {
      n.y0 = y;
      n.y1 = y + n.value * scale;
      y = n.y1 + nodePadding;
    }
  }
  for (const l of links) l.width = l.value * scale;

  const center = (n: SankeyNode) => (n.y0 + n.y1) / 2;
  const settle = (c: SankeyNode[]) => {
    c.sort((a, b) => a.y0 - b.y0);
    let y = 0;
    for (const n of c) {
      const dy = y - n.y0;
      if (dy > 0) {
        n.y0 += dy;
        n.y1 += dy;
      }
      y = n.y1 + nodePadding;
    }
    // pushed past the bottom: move back up
    let over = y - nodePadding - height;
    for (let i = c.length - 1; i >= 0 && over > 0; i--) {
      const n = c[i];
      n.y0 -= over;
      n.y1 -= over;
      over = i > 0 ? c[i - 1].y1 + nodePadding - n.y0 : -n.y0;
    }
  };
  for (let it = 0, alpha = 1; it < iterations; it++, alpha *= 0.99) {
    const move = (c: SankeyNode[], ins: boolean) => {
      for (const n of c) {
        const ls = ins ? n.incoming : n.outgoing;
        if (!ls.length) continue;
        let sum = 0;
        let weight = 0;
        for (const l of ls) {
          const other = byId.get(ins ? links[l].source : links[l].target)!;
          sum += center(other) * links[l].value;
          weight += links[l].value;
        }
        const dy = (sum / weight - center(n)) * alpha;
        n.y0 += dy;
        n.y1 += dy;
      }
      settle(c);
    };
    for (let d = 1; d <= last; d++) move(columns[d], true);
    for (let d = last - 1; d >= 0; d--) move(columns[d], false);
  }

  // where each band leaves and arrives, in the order of the other end (fewer crossings)
  for (const n of nodes) {
    n.outgoing.sort((a, b) => byId.get(links[a].target)!.y0 - byId.get(links[b].target)!.y0);
    n.incoming.sort((a, b) => byId.get(links[a].source)!.y0 - byId.get(links[b].source)!.y0);
    let y = n.y0;
    for (const l of n.outgoing) {
      links[l].sy = y;
      y += links[l].width;
    }
    y = n.y0;
    for (const l of n.incoming) {
      links[l].ty = y;
      y += links[l].width;
    }
  }
  return { nodes, links, dropped };
}

/** SVG path of a Sankey band from (x0, sy) to (x1, ty), `w` px thick. */
export function sankeyLinkPath(x0: number, sy: number, x1: number, ty: number, w: number): string {
  const xm = (x0 + x1) / 2;
  const r = (v: number) => Math.round(v * 100) / 100;
  return `M${r(x0)},${r(sy)}C${r(xm)},${r(sy)} ${r(xm)},${r(ty)} ${r(x1)},${r(ty)}L${r(x1)},${r(ty + w)}C${r(xm)},${r(ty + w)} ${r(xm)},${r(sy + w)} ${r(x0)},${r(sy + w)}Z`;
}

export type TreemapDirection = 'left' | 'right' | 'up' | 'down';

/**
 * The leaf tile beside `from` in a direction, for the arrow keys: of the tiles that share a side with it
 * (or are the nearest that way), the one level with its center. Null at the edge of the map.
 */
export function treemapBeside(tiles: readonly TreemapTile[], from: TreemapTile, dir: TreemapDirection): TreemapTile | null {
  const across = dir === 'left' || dir === 'right';
  const center = across ? from.y + from.h / 2 : from.x + from.w / 2;
  const near: { tile: TreemapTile; gap: number; off: number }[] = [];
  for (const t of tiles) {
    if (!t.leaf || t === from) continue;
    const gap = dir === 'right' ? t.x - from.x - from.w : dir === 'left' ? from.x - t.x - t.w : dir === 'down' ? t.y - from.y - from.h : from.y - t.y - t.h;
    const start = across ? t.y : t.x;
    const end = start + (across ? t.h : t.w);
    const beside = across ? Math.min(end, from.y + from.h) > Math.max(start, from.y) : Math.min(end, from.x + from.w) > Math.max(start, from.x);
    if (gap >= 0 && beside) near.push({ tile: t, gap, off: Math.max(0, start - center, center - end) });
  }
  if (!near.length) return null;
  // a group's header sits between its tiles and the ones above: allow for it
  const reach = Math.min(...near.map((n) => n.gap)) + 32;
  return near.filter((n) => n.gap <= reach).sort((a, b) => a.off - b.off || a.gap - b.gap)[0].tile;
}
