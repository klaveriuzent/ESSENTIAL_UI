import { useRef } from 'react';
import type { CSSProperties, PointerEvent } from 'react';
import type { Box } from '@klaveriuzent/essential-ui-core/FlowDiagram/flow.js';

/** A block on the map, in diagram units. */
export interface MinimapItem extends Box {
  /** CSS color of the block */
  color: string;
  /** Slightly rounder corners (steps) */
  round?: boolean;
}

/** Zoom and offset of the diagram view. */
export interface MinimapView {
  zoom: number;
  x: number;
  y: number;
}

export interface MinimapProps {
  /** Steps, groups and notes as blocks, in diagram units */
  items: MinimapItem[];
  /** Zoom and offset of the diagram view */
  view: MinimapView;
  /** Size of the diagram area in px */
  size: { w: number; h: number };
  /** Center the view on this diagram point */
  onCenter: (x: number, y: number) => void;
  /** Name of the map for screen readers */
  label?: string;
  /** Extra style on the map */
  style?: CSSProperties;
}

const W = 168;
const H = 112;

const fillOf = (color: string) => `color-mix(in srgb, ${color} 40%, transparent)`;

/**
 * Small map of the whole diagram in a corner: steps, groups and notes as blocks, the visible part as a
 * frame. Pressing or dragging on it moves the view there.
 *
 * @param {{x, y, w, h, color}[]} items   in diagram units
 * @param {{zoom, x, y}} view
 * @param {{w, h}} size                   size of the diagram area in px
 * @param {(x, y) => void} onCenter       center the view on this diagram point
 */
export default function Minimap({ items, view, size, onCenter, label, style }: MinimapProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const frame = { x: -view.x / view.zoom, y: -view.y / view.zoom, w: size.w / view.zoom, h: size.h / view.zoom };
  // the map fits the diagram's content; the frame of the visible part is cut at its edges
  const all = items.length ? items : [frame];
  const x0 = Math.min(...all.map((r) => r.x));
  const y0 = Math.min(...all.map((r) => r.y));
  const x1 = Math.max(...all.map((r) => r.x + r.w));
  const y1 = Math.max(...all.map((r) => r.y + r.h));
  // one scale for both axes, centered, with a little room around
  const pad = 40;
  const k = Math.min(W / (x1 - x0 + pad * 2), H / (y1 - y0 + pad * 2));
  const ox = (W - (x1 - x0) * k) / 2 - x0 * k;
  const oy = (H - (y1 - y0) * k) / 2 - y0 * k;

  const centerAt = (e: PointerEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const r = svgRef.current.getBoundingClientRect();
    onCenter(((e.clientX - r.left) * (W / r.width) - ox) / k, ((e.clientY - r.top) * (H / r.height) - oy) / k);
  };

  return (
    <svg
      ref={svgRef}
      // a pointer shortcut only: the steps themselves are reachable by keyboard, so screen readers skip it
      aria-hidden="true"
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      className="absolute bottom-3 left-3 cursor-pointer rounded-md border border-line bg-surface/90 shadow-sm backdrop-blur dark:border-line-dark dark:bg-surface-dark/90"
      style={style}
      onPointerDown={(e) => {
        e.stopPropagation();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        centerAt(e);
      }}
      onPointerMove={(e) => e.buttons === 1 && centerAt(e)}
    >
      <title>{label}</title>
      {items.map((r, i) => (
        <rect key={i} x={ox + r.x * k} y={oy + r.y * k} width={Math.max(2, r.w * k)} height={Math.max(2, r.h * k)} rx={r.round ? 1.5 : 1} style={{ fill: fillOf(r.color) }} />
      ))}
      <rect
        x={Math.max(1, ox + frame.x * k)}
        y={Math.max(1, oy + frame.y * k)}
        width={Math.max(4, Math.min(W - 1, ox + (frame.x + frame.w) * k) - Math.max(1, ox + frame.x * k))}
        height={Math.max(4, Math.min(H - 1, oy + (frame.y + frame.h) * k) - Math.max(1, oy + frame.y * k))}
        rx={2}
        fill="none"
        strokeWidth={1.5}
        className="stroke-primary dark:stroke-primary-light"
      />
    </svg>
  );
}
