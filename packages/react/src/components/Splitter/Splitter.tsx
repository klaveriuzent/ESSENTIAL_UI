import { Children, isValidElement, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { collapse, expand, initialSizes, limitsOf, moveDivider, rescale } from '@klaveriuzent/essential-ui-core/Splitter/splitterUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { CSSProperties, HTMLAttributes, KeyboardEvent, PointerEvent, ReactElement, ReactNode } from 'react';
import type { PanelSize } from '@klaveriuzent/essential-ui-core/Splitter/splitterUtils.js';

export type { PanelSize };

/** Parts of a Splitter (classNames / styles keys; data-slot="splitter-<part>"). */
export type SplitterPart = 'root' | 'panel' | 'divider' | 'handle' | 'collapse';

export interface SplitterPanelProps {
  /** Starting size: px (240) or percent ('30%'); without it panels share the space left */
  defaultSize?: PanelSize;
  /** Controlled size; update it from onResize */
  size?: PanelSize;
  /** Smallest size, px or percent */
  min?: PanelSize;
  /** Largest size, px or percent */
  max?: PanelSize;
  /** A button on the divider folds the panel away and back (Enter on the divider too). @default false */
  collapsible?: boolean;
  /** false = the dividers next to it cannot be moved. @default true */
  resizable?: boolean;
  /** Panel class */
  className?: string;
  /** Panel style */
  style?: CSSProperties;
  /** Panel content */
  children?: ReactNode;
}

/** What handleRender gets: the divider's index, whether it is being dragged, and the layout. */
export interface SplitterHandleInfo {
  index: number;
  dragging: boolean;
  vertical: boolean;
}

export interface SplitterProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children' | 'onResize'>, PartProps<SplitterPart> {
  /** horizontal: panels side by side; vertical: stacked. @default 'horizontal' */
  layout?: 'horizontal' | 'vertical';
  /** When resizing starts; each panel size in px */
  onResizeStart?: (sizes: number[]) => void;
  /** While resizing runs; each panel size in px */
  onResize?: (sizes: number[]) => void;
  /** When resizing ends; each panel size in px */
  onResizeEnd?: (sizes: number[]) => void;
  /** When a panel is collapsed / expanded */
  onCollapse?: (collapsed: boolean[], sizes: number[]) => void;
  /** Texts: resize, collapse, expand */
  locale?: ComponentLocaleProp<'Splitter'>;
  /** Replaces the small grip in the middle of a divider, e.g. a dotted icon */
  handleRender?: (info: SplitterHandleInfo) => ReactNode;
  /** Splitter.Panel elements */
  children?: ReactNode;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, ChevronLeft, ChevronRight, ChevronUp };

const DEFAULT_LOCALE = {
  resize: 'Resize panels',
  collapse: 'Collapse panel',
  expand: 'Expand panel',
};

const DIVIDER = 1; // px the visible line takes
const KEY_STEP = 10; // px per arrow key (Shift: 5x)

/**
 * One panel of a Splitter. Its props are read by the Splitter.
 *
 * @param {number|string} defaultSize   starting size: px (240 / '240px') or '30%'
 * @param {number|string} size          controlled size (update it from onResize)
 * @param {number|string} min / max     limits, px or %
 * @param {boolean} collapsible         a button on the divider folds it away and back
 * @param {boolean} resizable           false = the dividers next to it cannot be dragged (default true)
 */
function Panel({ children }: SplitterPanelProps): ReactNode {
  return children;
}

/**
 * Panels side by side (or stacked) with dividers that can be dragged, moved with the arrow keys,
 * or double-clicked to go back to the starting sizes. Splitters can be nested.
 *
 * @param {'horizontal'|'vertical'} layout   horizontal: panels side by side (default)
 * @param {(sizes: number[]) => void} onResizeStart / onResize / onResizeEnd   sizes in px
 * @param {(collapsed: boolean[], sizes: number[]) => void} onCollapse
 * @param {object} locale
 * @param {(info: { index, dragging, vertical }) => ReactNode} handleRender   replaces the grip on a divider
 * @param {object} classNames / styles   class / style per part: root, panel, divider, handle, collapse
 *                                       (parts carry data-slot="splitter-<part>"); a Panel's own className / style
 *                                       go on its panel element
 * Defaults can come from <ConfigProvider components={{ Splitter: {...} }}>.
 */
export default function Splitter(props: SplitterProps) {
  const {
    layout = 'horizontal',
    onResizeStart,
    onResize,
    onResizeEnd,
    onCollapse,
    locale: localeProp,
    handleRender,
    className,
    style,
    classNames,
    styles,
    children,
    ...rest
  } = useComponentProps('Splitter', props);
  const slot = slots('splitter', { className, style, classNames, styles });
  // the user's root classes, to see whether they set a height / width
  const rootUser = cx(classNames?.root, className);
  const { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } = useIcons(ICONS);
  const locale = useComponentLocale('Splitter', DEFAULT_LOCALE, localeProp);
  const vertical = layout === 'vertical';
  const panels = Children.toArray(children)
    .filter((c): c is ReactElement<SplitterPanelProps> => isValidElement(c) && c.type === Panel)
    .map((c) => ({ key: c.key, ...c.props }));
  const n = panels.length;
  const controlled = panels.some((p) => p.size !== undefined);

  const rootRef = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState(0); // px for the panels (container minus the dividers)
  const [inner, setInner] = useState<number[] | null>(null);
  // panel key -> size before it was collapsed; by key, so it stays with its panel when others come or go
  const [collapsed, setCollapsed] = useState<Record<string, number>>({});
  const ids = panels.map((p, i) => String(p.key ?? i));
  const idOf = (i: number) => ids[i] ?? String(i);
  const isCollapsed = (i: number) => idOf(i) in collapsed;
  const [drag, setDrag] = useState<number | null>(null); // index of the divider being dragged
  // the drag in progress, read by move / up: set at once, so a move in the same batch as the press counts
  const dragStart = useRef<{ d: number; pos: number; sizes: number[] } | null>(null);
  const sizesRef = useRef<number[] | null>(null);

  const { min, max } = limitsOf(panels, avail);
  const locked = panels.map((_, i) => isCollapsed(i));
  const sizes = controlled && avail ? initialSizes(panels.map((p) => ({ ...p, defaultSize: p.size })), avail) : inner;
  sizesRef.current = sizes;

  // measure the container; keep the sizes' proportions when it changes size
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;
    const measure = () => {
      const space = (vertical ? el.clientHeight : el.clientWidth) - DIVIDER * Math.max(0, n - 1);
      setAvail((prev) => (Math.abs(prev - space) < 0.5 ? prev : Math.max(0, space)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [vertical, n]);

  const lastAvail = useRef(0);
  useLayoutEffect(() => {
    if (!avail) return;
    // read now: the updater below runs later, after lastAvail has already moved on
    const before = lastAvail.current;
    setInner((prev) => {
      if (!prev || prev.length !== n) {
        // new panels: start over, but panels still collapsed stay folded
        let next = initialSizes(panels, avail);
        panels.forEach((_, i) => {
          if (isCollapsed(i) && n > 1) next = collapse(next, i, i < n - 1 ? i + 1 : i - 1);
        });
        return next;
      }
      if (before === avail) return prev;
      return rescale(prev, avail, limitsOf(panels, avail).min, limitsOf(panels, avail).max, locked);
    });
    lastAvail.current = avail;
  }, [avail, n]); // eslint-disable-line react-hooks/exhaustive-deps

  const commit = (next: number[]) => {
    sizesRef.current = next; // key presses before the next render build on this
    if (!controlled) setInner(next);
    onResize?.(next);
  };

  const canResize = (d: number) => panels[d]?.resizable !== false && panels[d + 1]?.resizable !== false;

  // ---- dragging a divider
  const onPointerDown = (d: number) => (e: PointerEvent<HTMLDivElement>) => {
    if (!sizes || !canResize(d) || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    e.currentTarget.focus({ preventScroll: true });
    dragStart.current = { d, pos: vertical ? e.clientY : e.clientX, sizes };
    setDrag(d);
    onResizeStart?.(sizes);
  };

  const onPointerMove = (d: number) => (e: PointerEvent<HTMLDivElement>) => {
    if (dragStart.current?.d !== d) return;
    const delta = (vertical ? e.clientY : e.clientX) - dragStart.current.pos;
    const next = moveDivider(dragStart.current.sizes, d, delta, min, max);
    // dragging a collapsed panel open un-collapses it
    if (Object.keys(collapsed).length) {
      const still = Object.fromEntries(Object.entries(collapsed).filter(([id]) => next[ids.indexOf(id)] === 0));
      if (Object.keys(still).length !== Object.keys(collapsed).length) setCollapsed(still);
    }
    commit(next);
  };

  const endDrag = () => {
    if (!dragStart.current) return;
    setDrag(null);
    dragStart.current = null;
    onResizeEnd?.(sizesRef.current ?? []);
  };

  // the whole page shows the resize cursor while dragging, even off the divider
  useEffect(() => {
    if (drag === null) return undefined;
    const prev = document.body.style.cursor;
    document.body.style.cursor = vertical ? 'row-resize' : 'col-resize';
    return () => {
      document.body.style.cursor = prev;
    };
  }, [drag, vertical]);

  // ---- collapsing
  const toggleCollapse = (i: number, neighbour: number) => {
    if (!sizes) return;
    let next: number[];
    let nextCollapsed: Record<string, number>;
    if (isCollapsed(i)) {
      next = expand(sizes, i, collapsed[idOf(i)], neighbour, min);
      nextCollapsed = { ...collapsed };
      delete nextCollapsed[idOf(i)];
    } else {
      next = collapse(sizes, i, neighbour);
      nextCollapsed = { ...collapsed, [idOf(i)]: sizes[i] };
    }
    setCollapsed(nextCollapsed);
    commit(next);
    onResizeEnd?.(next);
    onCollapse?.(
      ids.map((id) => id in nextCollapsed),
      next
    );
  };

  const onKeyDown = (d: number) => (e: KeyboardEvent<HTMLDivElement>) => {
    const sizes = sizesRef.current;
    if (!sizes) return;
    const back = vertical ? 'ArrowUp' : 'ArrowLeft';
    const fwd = vertical ? 'ArrowDown' : 'ArrowRight';
    const step = e.shiftKey ? KEY_STEP * 5 : KEY_STEP;
    let delta: number | null = null;
    if (e.key === back) delta = -step;
    else if (e.key === fwd) delta = step;
    else if (e.key === 'Home') delta = -Infinity;
    else if (e.key === 'End') delta = Infinity;
    else if (e.key === 'Enter') {
      if (panels[d].collapsible) toggleCollapse(d, d + 1);
      else if (panels[d + 1].collapsible) toggleCollapse(d + 1, d);
      else return;
      e.preventDefault();
      return;
    }
    if (delta === null || !canResize(d)) return;
    e.preventDefault();
    const sum = sizes[d] + sizes[d + 1];
    const next = moveDivider(sizes, d, Number.isFinite(delta) ? delta : delta > 0 ? sum : -sum, min, max);
    commit(next);
    onResizeEnd?.(next);
  };

  const reset = (d: number) => {
    if (!avail || !canResize(d)) return;
    setCollapsed({});
    const next = initialSizes(panels, avail);
    commit(next);
    onResizeEnd?.(next);
  };

  // ---- render
  const panelStyle = (p: SplitterPanelProps, i: number): CSSProperties => {
    if (sizes) return { flex: `0 0 ${sizes[i]}px` };
    // before the first measurement: the stated size as CSS, the rest share the space
    const s = p.size ?? p.defaultSize;
    return s === undefined ? { flex: '1 1 0' } : { flex: `0 0 ${typeof s === 'number' ? `${s}px` : s}` };
  };

  const arrow = (towardStart: boolean) => (vertical ? (towardStart ? ChevronUp : ChevronDown) : towardStart ? ChevronLeft : ChevronRight);
  const collapseButton = (i: number, neighbour: number, towardStart: boolean) => {
    const folded = isCollapsed(i);
    // collapsed: the arrow points away, to pull the panel back out
    const Icon = arrow(folded ? !towardStart : towardStart);
    return (
      <button
        type="button"
        tabIndex={-1}
        aria-label={folded ? locale.expand : locale.collapse}
        title={folded ? locale.expand : locale.collapse}
        onPointerDown={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        onClick={() => toggleCollapse(i, neighbour)}
        {...slot('collapse', cx(
          'relative flex cursor-pointer items-center justify-center rounded-full border border-line bg-surface text-ink/65 shadow-sm transition-[opacity,color] hover:text-primary dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark/65',
          // a wider invisible target around the button, so a click a little off it still collapses
          // instead of landing on the divider and starting a drag
          "before:absolute before:-inset-1.5 before:content-['']",
          vertical ? 'h-5 w-7' : 'h-7 w-5',
          // hidden ones let the pointer through, so a drag can start anywhere on the divider;
          // touch screens have no hover, so there they always show
          folded
            ? 'opacity-100'
            : 'pointer-events-none opacity-0 group-hover/divider:pointer-events-auto group-hover/divider:opacity-100 group-focus-visible/divider:opacity-100 [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100',
          // a collapsed panel at either end leaves the divider on the edge: move the button inside
          folded && (i === 0 ? (vertical ? 'translate-y-3' : 'translate-x-3') : i === n - 1 ? (vertical ? '-translate-y-3' : '-translate-x-3') : '')
        ))}
      >
        <Icon className="size-3.5" strokeWidth={2.5} />
      </button>
    );
  };

  const out: ReactElement[] = [];
  panels.forEach((p, i) => {
    const folded = isCollapsed(i);
    out.push(
      <div
        key={p.key ?? `p${i}`}
        inert={folded || undefined}
        aria-hidden={folded || undefined}
        {...slot('panel', cx('relative min-h-0 min-w-0 overflow-auto', folded && 'overflow-hidden', p.className), panelStyle(p, i))}
        style={{ ...slot.sty('panel', panelStyle(p, i)), ...p.style }}
      >
        {p.children}
      </div>
    );
    if (i === n - 1) return;
    const d = i;
    const resizable = canResize(d);
    const percent = sizes && avail ? Math.round((sizes[d] / avail) * 100) : undefined;
    out.push(
      <div
        key={`d${d}`}
        role="separator"
        aria-orientation={vertical ? 'horizontal' : 'vertical'}
        aria-label={locale.resize}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-disabled={!resizable || undefined}
        tabIndex={resizable || p.collapsible || panels[d + 1].collapsible ? 0 : -1}
        onPointerDown={onPointerDown(d)}
        onPointerMove={onPointerMove(d)}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown(d)}
        onDoubleClick={() => reset(d)}
        {...slot('divider', cx(
          'group/divider relative z-10 flex shrink-0 touch-none items-center justify-center outline-none',
          // the visible line is 1px; the ::before area around it is what the pointer grabs
          "before:absolute before:content-['']",
          vertical ? 'h-px flex-row self-stretch before:inset-x-0 before:-inset-y-1.5' : 'w-px flex-col self-stretch before:inset-y-0 before:-inset-x-1.5',
          resizable && (vertical ? 'cursor-row-resize' : 'cursor-col-resize'),
          drag === d ? 'bg-primary' : 'bg-line hover:bg-primary/60 focus-visible:bg-primary dark:bg-line-dark'
        ))}
      >
        {/* the collapse buttons sit well apart from the grip so a click on one is not taken for a drag */}
        <span className={cx('flex items-center gap-3', vertical ? 'flex-row' : 'flex-col')}>
          {p.collapsible && collapseButton(d, d + 1, true)}
          {resizable &&
            (handleRender ? (
              <span aria-hidden="true" {...slot('handle', 'flex items-center justify-center')}>
                {handleRender({ index: d, dragging: drag === d, vertical })}
              </span>
            ) : (
              <span
                aria-hidden="true"
                {...slot(
                  'handle',
                  cx(
                    'rounded-full border bg-surface transition-colors dark:bg-surface-dark',
                    vertical ? 'h-[5px] w-6' : 'h-6 w-[5px]',
                    drag === d
                      ? 'border-primary'
                      : 'border-line group-hover/divider:border-primary/60 group-focus-visible/divider:border-primary group-focus-visible/divider:ring-3 group-focus-visible/divider:ring-primary/25 dark:border-line-dark'
                  )
                )}
              />
            ))}
          {panels[d + 1].collapsible && collapseButton(d + 1, d, false)}
        </span>
      </div>
    );
  });

  return (
    <div
      {...rest}
      ref={rootRef}
      {...slot(
        'root',
        cx(
          'flex overflow-hidden',
          // fills its parent unless the caller sets a height / width class (both would fight)
          !/(^|\s)h-/.test(rootUser) && 'h-full',
          !/(^|\s)(w-|max-w-)/.test(rootUser) && 'w-full',
          vertical ? 'flex-col' : 'flex-row',
          drag !== null && 'select-none'
        )
      )}
    >
      {out}
    </div>
  );
}

Splitter.Panel = Panel;
