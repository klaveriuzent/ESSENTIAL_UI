import { useEffect, useMemo, useRef, useState } from 'react';
import { ChartFrame, ChartTooltip, DataTable, Legend, fieldMeta, legendPosition, useHidden } from './ChartFrame.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { treemapBeside, treemapLayout, treemapValue } from '@klaveriuzent/essential-ui-core/Chart/chartShapes.js';
import type { TreemapDirection, TreemapNode, TreemapTile } from '@klaveriuzent/essential-ui-core/Chart/chartShapes.js';
import { colorAt, textWidth, truncate, textPx } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import { formatLocaleNumber } from '@klaveriuzent/essential-ui-core/Chart/chartLayouts.js';
import { labelInk, paletteSize, percentText } from '@klaveriuzent/essential-ui-core/Chart/chartPie.js';
import type { ChartCommonProps, ChartPartName } from './ChartFrame.tsx';
import type { KeyboardEvent, ReactNode } from 'react';

export type { TreemapNode };

/** Parts of a Treemap chart (classNames / styles keys; data-slot="chart-<part>"). */
export type TreemapPart = ChartPartName;

export interface TreemapProps extends ChartCommonProps {
  /**
   * The items: { name, value } each, or groups { name, children: [...] } whose tiles hold their
   * children's. A single root { name, children } is accepted too. Deeper levels are summed into their
   * group; Enter (or a click) opens a group to show them.
   */
  data?: readonly TreemapNode[] | TreemapNode;
  /** Name and value text inside tiles that are big enough. @default true */
  label?: boolean;
  /** Chart height (px); the width follows the container. @default 320 */
  height?: number;
  /** Group legend (shown when the data has groups); click an item to hide a group. false hides it. @default { position: 'top' } */
  legend?: ChartCommonProps['legend'];
  /** Texts: ariaLabel, value, item, groupItem, subtotal, all, levels */
  locale?: { ariaLabel?: string; value?: string; item?: string; groupItem?: string; subtotal?: string; all?: string; levels?: string };
}

const DEFAULT_LOCALE = {
  ariaLabel: 'Treemap',
  value: 'Value',
  item: 'Item',
  groupItem: 'Group / Item',
  subtotal: 'subtotal',
  all: 'All',
  levels: 'Treemap levels',
};

// tile keys: the names on the path, joined with a character that does not occur in names
const SEP = '\u001f';
const DIRECTIONS: Partial<Record<string, TreemapDirection>> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };

/** Nodes at the opened path; stops at the deepest group that still exists (data may change). */
function nodesAt(root: readonly TreemapNode[], path: readonly string[]): { nodes: readonly TreemapNode[]; path: string[] } {
  let nodes = root;
  const found: string[] = [];
  for (const name of path) {
    const next = nodes.find((n) => n.name === name && n.children?.length);
    if (!next) break;
    nodes = next.children!;
    found.push(name);
  }
  return { nodes, path: found };
}

/**
 * Treemap: parts of a whole as rectangles whose areas follow the values, optionally in groups, e.g.
 * spending per category and item. Good for many parts where a Pie would be unreadable.
 * meta.value sets the name and format of the values.
 */
export default function Treemap(props: TreemapProps): ReactNode {
  const {
    data,
    label = true,
    height = 320,
    color,
    legend,
    meta,
    loading = false,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    'aria-label': ariaLabelProp,
    ...rest // id, data-* reach the root element
  } = useComponentProps('Treemap', props);
  const locale = useComponentLocale('Treemap', DEFAULT_LOCALE, localeProp);
  const { numberLocale } = useFormatLocale();
  const ariaLabel = ariaLabelProp ?? locale.ariaLabel;
  const root = useMemo<readonly TreemapNode[]>(() => (!data ? [] : Array.isArray(data) ? data : (data as TreemapNode).children ?? [data as TreemapNode]), [data]);
  const total = useMemo(() => root.reduce((s, n) => s + treemapValue(n), 0), [root]);
  // opened group (drill-down), then the nodes drawn at that level
  const [openPath, setOpenPath] = useState<string[]>([]);
  const { nodes: level, path } = useMemo(() => nodesAt(root, openPath), [root, openPath]);
  const [hidden, toggle, showAll] = useHidden();
  const drawn = useMemo(() => level.map((n, g) => ({ n, g })).filter(({ n }) => !hidden.has(n.name)), [level, hidden]);
  const grouped = level.some((n) => n.children?.length);
  // tiles are keyed by their path; the leaves in data order, for the arrow keys
  const [active, setActive] = useState<string | null>(null);
  const drawnTiles = useRef<TreemapTile[]>([]); // where the tiles are, for the arrow keys
  const leaves = useMemo(() => {
    const out: string[] = [];
    for (const { n } of drawn) {
      if (treemapValue(n) <= 0) continue;
      const kids = n.children?.filter((c) => treemapValue(c) > 0) ?? [];
      if (kids.length) for (const c of kids) out.push(`${n.name}${SEP}${c.name}`);
      else out.push(n.name);
    }
    return out;
  }, [drawn]);

  const groups = level.filter((n) => treemapValue(n) > 0).length;
  const tooMany = groups > paletteSize(color);
  useEffect(() => {
    if (tooMany) console.warn(`Treemap: more groups than colors (${paletteSize(color)}); groups repeat colors. Use the legend or fewer groups.`);
  }, [tooMany, color]);

  const open = (name: string) => {
    const node = level.find((n) => n.name === name);
    if (!node?.children?.length) return;
    setOpenPath([...path, name]);
    setActive(null);
  };
  const up = (depth = path.length - 1) => {
    if (!path.length) return;
    setOpenPath(path.slice(0, Math.max(0, depth)));
    setActive(null);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Backspace' && path.length) {
      e.preventDefault();
      up();
      return;
    }
    if (e.key === 'Enter' && active) {
      const group = active.split(SEP)[0];
      if (level.find((n) => n.name === group)?.children?.length) {
        e.preventDefault();
        open(group);
      }
      return;
    }
    if (!leaves.length) return;
    let to: string | null;
    const dir = DIRECTIONS[e.key];
    if (dir) {
      // to the tile beside it on the screen; the first press picks the first tile
      const from = drawnTiles.current.find((t) => t.leaf && t.path.join(SEP) === active);
      to = from ? (treemapBeside(drawnTiles.current, from, dir)?.path.join(SEP) ?? active) : leaves[0];
    } else if (e.key === 'Home') to = leaves[0];
    else if (e.key === 'End') to = leaves[leaves.length - 1];
    else if (e.key === 'Escape') to = null;
    else return;
    e.preventDefault();
    setActive(to);
  };

  const vm = fieldMeta(meta, 'value', locale.value);
  const fmt = (v: number): ReactNode => (vm.format ? vm.format(v) : formatLocaleNumber(v, numberLocale));
  const pct = (v: number): string => (total ? percentText(v / total, numberLocale) : '');
  // color of a tile: its group's place in the current level, so hiding a group does not shift colors
  const groupColor = (g: number) => colorAt(drawn[g]?.g ?? g, color);
  const groupIndex = (g: number) => drawn[g]?.g ?? g;

  const render = (width: number) => {
    const tiles = treemapLayout(
      drawn.map(({ n }) => n),
      width,
      height,
      { gap: 2, header: textPx(22) }
    );
    drawnTiles.current = tiles;
    const t = active !== null ? tiles.find((x) => x.leaf && x.path.join(SEP) === active) : undefined;
    const tip = t
      ? {
          x: t.x + t.w / 2,
          y: t.y + t.h / 2,
          title: [...path, ...t.path].join(' / '),
          rows: [{ name: pct(t.value), color: groupColor(t.group), value: fmt(t.value) }],
        }
      : null;

    const text = (tile: TreemapTile) => {
      if (!label || tile.w < 40 || tile.h < textPx(20)) return null;
      // only a label color that reaches 4.5:1 on the tile; otherwise the tooltip and table carry it
      const ink = labelInk(groupIndex(tile.group), color);
      if (!ink) return null;
      const name = truncate(tile.name, tile.w - 12);
      const value = String(vm.format ? vm.format(tile.value) : formatLocaleNumber(tile.value, numberLocale, tile.value >= 10000));
      const two = tile.h >= textPx(40) && textWidth(value) <= tile.w - 12;
      return (
        <text x={tile.x + 6} y={tile.y + textPx(15)} className={`pointer-events-none text-[0.75rem] ${ink.className ?? ''}`} style={ink.fill ? { fill: ink.fill } : undefined}>
          <tspan className="font-medium">{name}</tspan>
          {two && (
            <tspan x={tile.x + 6} dy={textPx(16)} className="tabular-nums">
              {value}
            </tspan>
          )}
        </text>
      );
    };

    return (
      <>
        <svg width={width} height={height} className="block" aria-hidden="true">
          {tiles.map((tile) => {
            const fill = groupColor(tile.group);
            const key = tile.path.join(SEP);
            const on = key === active;
            const canOpen = !!drawn[tile.group]?.n.children?.length;
            if (!tile.leaf)
              return (
                <g key={key} onClick={() => open(tile.name)} className="cursor-pointer">
                  <rect x={tile.x} y={tile.y} width={tile.w} height={tile.h} rx={3} style={{ fill }} fillOpacity={0.16} />
                  {tile.h > textPx(44) && tile.w > 40 && (
                    <text x={tile.x + 6} y={tile.y + textPx(15)} className="pointer-events-none fill-ink text-[0.75rem] font-semibold dark:fill-ink-dark">
                      {truncate(`${tile.name} · ${String(fmt(tile.value))}`, tile.w - 12)}
                    </text>
                  )}
                </g>
              );
            return (
              <g
                key={key}
                onPointerEnter={() => setActive(key)}
                onClick={canOpen && tile.depth > 0 ? () => open(tile.path[0]) : undefined}
                className={canOpen && tile.depth > 0 ? 'cursor-pointer' : undefined}
              >
                {/* full color always: the label keeps its contrast; the hovered tile gets an outline */}
                <rect x={tile.x} y={tile.y} width={tile.w} height={tile.h} rx={3} style={{ fill }} strokeWidth={on ? 2 : 0} className="stroke-ink dark:stroke-ink-dark" />
                {text(tile)}
              </g>
            );
          })}
        </svg>
        {tip && <ChartTooltip {...tip} width={width} height={height} />}
      </>
    );
  };

  // table: every item with its full path, and a subtotal row per group (whole data, not the opened level)
  const rows: ReactNode[][] = [];
  const walk = (list: readonly TreemapNode[], prefix: string[]) => {
    for (const n of list) {
      const names = [...prefix, n.name];
      const v = treemapValue(n);
      if (n.children?.length) {
        rows.push([`${names.join(' / ')} (${locale.subtotal})`, fmt(v), pct(v)]);
        walk(n.children, names);
      } else rows.push([names.join(' / '), fmt(v), pct(v)]);
    }
  };
  walk(root, []);
  const anyGroup = root.some((n) => n.children?.length);

  const position = grouped ? legendPosition(legend) : null;
  const legendNode = position && (
    <Legend
      items={level.map((n, g) => ({ name: n.name, color: colorAt(g, color), extra: pct(treemapValue(n)) }))}
      hidden={hidden}
      onToggle={toggle}
      className={position === 'top' ? 'mb-3' : 'mt-3'}
    />
  );
  const crumbs = path.length > 0 && (
    <nav aria-label={locale.levels} className="mb-2 text-xs">
      <ol className="flex flex-wrap items-center gap-1">
        {[locale.all, ...path].map((name, i) => (
          <li key={i} className="inline-flex items-center gap-1">
            {i > 0 && <span aria-hidden="true" className="text-ink/70 dark:text-ink-dark/70">/</span>}
            {i < path.length ? (
              <button
                type="button"
                onClick={(e) => {
                  // keep focus in the chart when this crumb goes away
                  e.currentTarget.closest('[data-slot="chart"]')?.querySelector<HTMLElement>('[aria-roledescription="chart"]')?.focus();
                  up(i);
                }}
                className="min-h-6 rounded px-1 py-0.5 text-primary pointer-coarse:min-h-11 hover:underline focus-visible:outline-2 focus-visible:outline-primary dark:text-primary-light dark:focus-visible:outline-primary-light">
                {name}
              </button>
            ) : (
              <span aria-current="location" className="px-1 font-medium">
                {name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );

  return (
    <ChartFrame
      className={className}
      style={style}
      classNames={classNames}
      styles={styles}
      rootProps={rest}
      height={height}
      loading={loading}
      empty={!total}
      allHidden={level.length > 0 && !drawn.length}
      onShowAll={showAll}
      header={crumbs || undefined}
      legend={position && { position, node: legendNode }}
      frameProps={{
        role: 'group',
        'aria-label': ariaLabel,
        'aria-roledescription': 'chart',
        tabIndex: 0,
        className: 'relative rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        onPointerLeave: () => setActive(null),
        onFocus: (e) => e.target === e.currentTarget && active === null && setActive(leaves[0] ?? null),
        onBlur: () => setActive(null),
        onKeyDown,
      }}
      table={<DataTable caption={ariaLabel} head={[anyGroup ? locale.groupItem : locale.item, vm.name, '%']} rows={rows} />}
    >
      {render}
    </ChartFrame>
  );
}
