import { useContext } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { markerPath } from '@klaveriuzent/essential-ui-core/Chart/chartMarks.js';
import { ChartParts } from './ChartFrame.tsx';
import type { MarkerShape } from '@klaveriuzent/essential-ui-core/Chart/chartMarks.js';

/** A legend entry whose swatch repeats the series' dash pattern and / or marker shape. */
export interface MarkLegendEntry {
  name: string;
  color: string;
  /** Dash pattern of the line (undefined = solid) */
  dash?: string;
  /** Marker shape, drawn in the middle of the swatch */
  shape?: MarkerShape;
}

/** Swatch drawing the series mark: a short line with its dash pattern, a marker, or both. */
export function SeriesSwatch({ color, dash, shape, line = true }: { color: string; dash?: string; shape?: MarkerShape; line?: boolean }) {
  const w = line ? 22 : 12;
  return (
    <svg aria-hidden="true" width={w} height={12} viewBox={`0 0 ${w} 12`} className="shrink-0 overflow-visible">
      {line && <line x1={1} x2={w - 1} y1={6} y2={6} style={{ stroke: color }} strokeWidth={2} strokeDasharray={dash} strokeLinecap={dash ? 'butt' : 'round'} />}
      {shape && <path d={markerPath(shape, w / 2, 6, line ? 3.5 : 4.5)} style={{ fill: color }} className={line ? 'stroke-surface dark:stroke-surface-dark' : undefined} strokeWidth={line ? 1 : 0} />}
    </svg>
  );
}

/** Legend like the shared one (buttons that hide / show a series), with dash and marker swatches. */
export function MarkLegend({
  items,
  line = true,
  hidden,
  onToggle,
  className,
}: {
  items: MarkLegendEntry[];
  /** Draw the line part of the swatch (false: marker only, for Scatter) */
  line?: boolean;
  hidden: ReadonlySet<string>;
  onToggle: (name: string) => void;
  className?: string;
}) {
  const slot = useContext(ChartParts);
  const itemPart = slot('legend-item');
  return (
    <ul {...slot('legend', cx('flex flex-wrap gap-x-4 gap-y-1 text-xs', className))}>
      {items.map((item) => {
        const off = hidden.has(item.name);
        return (
          <li key={item.name} {...itemPart}>
            <button
              type="button"
              aria-pressed={!off}
              onClick={() => onToggle(item.name)}
              className={cx(
                'inline-flex min-h-6 items-center gap-1.5 rounded px-0.5 pointer-coarse:min-h-11 text-ink/70 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary dark:text-ink-dark/70 dark:hover:text-ink-dark',
                off && 'opacity-40'
              )}
            >
              <SeriesSwatch color={item.color} dash={item.dash} shape={item.shape} line={line} />
              <span className={cx(off && 'line-through')}>{item.name}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
