import { useRef } from 'react';
import { Check, Loader2, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps, SlotProps } from '../ConfigProvider/componentProps.ts';
import type { CSSProperties, HTMLAttributes, Key, ReactElement, ReactNode } from 'react';

/** Parts of a Timeline (classNames / styles keys; data-slot="timeline-<part>"). */
export type TimelinePart = 'root' | 'item' | 'dot' | 'tail' | 'label' | 'content';

/** Named dot colors and theme colors. */
export type TimelineColor = 'blue' | 'primary' | 'green' | 'success' | 'red' | 'danger' | 'gray' | 'secondary' | 'orange' | 'warning' | 'info';

/** One event of a Timeline. */
export interface TimelineItem {
  /** React key; the index when left out */
  key?: Key;
  /** Event content (content and children both work) */
  content?: ReactNode;
  /** Event content (content and children both work) */
  children?: ReactNode;
  /** Time or a short note (title and label both work). Default look: on the other side of the line; other variants: inside the event */
  title?: ReactNode;
  /** Time or a short note (title and label both work) */
  label?: ReactNode;
  /** Dot color: a named / theme color or any CSS color; green = finished (✓), red = failed (✕) in every look, read out by screen readers. @default 'blue' */
  color?: TimelineColor | (string & {});
  /** Icon instead of the dot */
  dot?: ReactNode;
  /** Force the content side (alternate/right mode) */
  position?: 'left' | 'right';
  /** Class for this event row */
  className?: string;
  /** Style for this event row */
  style?: CSSProperties;
}

export interface TimelineProps extends Omit<HTMLAttributes<HTMLUListElement>, 'className' | 'style' | 'children'>, PartProps<TimelinePart> {
  /** Events. @default [] */
  items?: TimelineItem[];
  /** Look: compact = dense with time chips, card = solid dots + cards, steps = numbered steps, classic = hollow dots with the time across the line ('default' is an older name for classic). @default 'compact'; 'classic' when mode is set */
  variant?: 'compact' | 'card' | 'steps' | 'classic' | 'default';
  /** Line direction; horizontal puts content below the line and labels above it. @default 'vertical' */
  orientation?: 'vertical' | 'horizontal';
  /** Content position relative to the line (horizontal: left = below, right = above) */
  mode?: 'left' | 'alternate' | 'right';
  /** Adds a last in-progress step */
  pending?: boolean | ReactNode;
  /** Icon of the pending step. @default <Loader2 /> */
  pendingDot?: ReactNode;
  /** Reverse order (newest first). @default false */
  reverse?: boolean;
  /** Texts: status words read by screen readers, the pending text, the list names. @default from ConfigProvider locale */
  locale?: Partial<TimelineLocale>;
}

/** Texts of a Timeline (ConfigProvider locale.Timeline or the `locale` prop). */
export interface TimelineLocale {
  /** read after a green event */
  finished: string;
  /** read after a red event */
  failed: string;
  /** text of the pending event (`pending={true}`); also read after a pending event with its own text */
  pending: string;
  /** added to the list's name when `reverse` is set */
  newestFirst: string;
  /** name of the list when it has no aria-label */
  label: string;
}

/** An item as drawn: content / label resolved, its number, and the pending flag. */
interface Entry extends Omit<TimelineItem, 'content' | 'children' | 'title' | 'label'> {
  content?: ReactNode;
  label?: ReactNode;
  number: number;
  pending?: boolean;
}

type Variant = 'classic' | 'card' | 'compact' | 'steps';
type Align = 'left' | 'right' | 'center';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, Loader2, X };

// named colors plus the theme names
const COLORS: Partial<Record<string, string>> = {
  blue: 'var(--color-primary)',
  primary: 'var(--color-primary)',
  green: 'var(--color-success)',
  success: 'var(--color-success)',
  red: 'var(--color-danger)',
  danger: 'var(--color-danger)',
  gray: 'var(--color-secondary)',
  secondary: 'var(--color-secondary)',
  orange: 'var(--color-warning)',
  warning: 'var(--color-warning)',
  info: 'var(--color-info)',
};
const DONE = new Set<string | undefined>(['green', 'success']);
// Color changes play in turn: each changed event waits for the one before it (finishing steps go
// down the list, undoing them goes back up); TURN_MS per event, at most TURNS_MAX_MS in all.
const TURN_MS = 300;
const TURNS_MAX_MS = 1200;
// the dot's colors fade; the delay comes from --eui-tl-delay (set per event while colors change)
const FADE = 'transition-[background-color,border-color,color] duration-300 delay-[var(--eui-tl-delay,0ms)] motion-reduce:transition-none';
// steps look: the line is a grey track with a colored fill (::after) that grows from the top / left
const FILL =
  'after:absolute after:inset-0 after:rounded-full after:bg-[var(--eui-tl-fill)] after:transition-transform after:duration-[var(--eui-tl-ms,300ms)] after:delay-[var(--eui-tl-delay,0ms)] motion-reduce:after:transition-none';
const FAILED = new Set<string | undefined>(['red', 'danger']);
// light fills (below 3:1 on white): their dots get a darker edge, their step numbers a darker text
const LIGHT: Partial<Record<string, string>> = { orange: 'var(--fg-warning)', warning: 'var(--fg-warning)', info: 'var(--fg-info)' };

const DEFAULT_LOCALE = {
  // read by screen readers after a green / red / pending event
  finished: 'Finished',
  failed: 'Failed',
  pending: 'In progress',
  // added to the list's name when the order is reversed
  newestFirst: 'Newest first',
  label: 'Timeline',
};

/*
 * Per-variant geometry. size: dot diameter; top: dot offset from the item's first text line so they
 * line up; gap / gapPx: space after an item (class and px); line: connecting line thickness (px).
 */
const VARIANTS: Record<Variant, { size: number; top: number; gap: string; gapPx: number; hgap: string; line: number }> = {
  classic: { size: 16, top: 2, gap: 'pb-5', gapPx: 20, hgap: 'pt-2', line: 2 },
  card: { size: 24, top: 6, gap: 'pb-4', gapPx: 16, hgap: 'pt-3', line: 3 },
  compact: { size: 12, top: 4, gap: 'pb-3', gapPx: 12, hgap: 'pt-2', line: 2 },
  steps: { size: 28, top: 0, gap: 'pb-6', gapPx: 24, hgap: 'pt-2', line: 2 },
};

/**
 * List of events in time order: vertical (default) or horizontal, in four looks.
 *
 * @param {{children?, content?, label?, title?, color?, dot?, position?}[]} items
 *        content / children: the event (both names work)
 *        title / label:      its time or a short note (both names work)
 *        color: 'blue' | 'green' | 'red' | 'gray' | 'orange' (or a theme color / any CSS color)
 *        dot:   custom icon instead of the circle
 * @param {'compact'|'card'|'steps'|'classic'} variant   look (default compact; classic when `mode` is set):
 *        classic: hollow dots, label on the other side of the line
 *        card:    solid dots with an icon, each event in a card with its time in the corner
 *        compact: small square dots, the time as a chip before the text; dense, for activity logs
 *        steps:   numbered dots (✓ when green, ✕ when red), the line colored after finished steps
 * @param {'vertical'|'horizontal'} orientation   horizontal: dots along one line; scrolls
 *                                            sideways when narrow
 * @param {'left'|'right'|'alternate'} mode   where the content goes relative to the line (horizontal:
 *                                            left = below, right = above, alternate = taking turns)
 * @param {boolean|React.ReactNode} pending   adds a last "in progress" item
 * @param {React.ReactNode} pendingDot
 * @param {boolean} reverse                   newest first
 * @param {object} classNames / styles        class / style per part: root, item, dot, tail (the connecting line),
 *                                            label, content (data-slot="timeline-<part>"); an item may also carry
 *                                            its own className / style
 * Defaults for every Timeline can come from <ConfigProvider components={{ Timeline: {...} }}>.
 */
export default function Timeline(props: TimelineProps) {
  const {
    items = [],
    variant: variantProp,
    mode,
    orientation = 'vertical',
    pending,
    pendingDot,
    reverse = false,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Timeline', props);
  const slot = slots('timeline', { className, style, classNames, styles });
  const locale = useComponentLocale('Timeline', DEFAULT_LOCALE, localeProp);
  // `mode` (left / right / alternate) only exists in the classic look, so asking for it picks that look
  const { Check, Loader2, X } = useIcons(ICONS);
  const variant: Variant = variantProp === 'default' ? 'classic' : (variantProp ?? (mode ? 'classic' : 'compact'));
  const v = VARIANTS[variant] ?? VARIANTS.classic;
  const plain = !VARIANTS[variant] || variant === 'classic';

  let list = items.map((item, i): Entry => ({ ...item, content: item.content ?? item.children, label: item.title ?? item.label, number: i + 1 }));
  if (pending) {
    // pending={true}: the built-in "In progress" text, so the step never reads empty
    list.push({ content: pending === true ? locale.pending : pending, dot: pendingDot, pending: true, number: list.length + 1 });
  }
  if (reverse) list = list.reverse();

  // Default look: with labels and no mode, labels go left and content right.
  // The other looks keep the label inside the event, so only `mode` makes them two-sided.
  const hasLabel = plain && list.some((i) => i.label);
  const effectiveMode = mode ?? (hasLabel ? 'left' : undefined);
  const twoSided = effectiveMode === 'alternate' || effectiveMode === 'right' || hasLabel;

  const colorOf = (item: Entry): string | undefined => COLORS[item.color ?? 'blue'] ?? item.color;

  // which events changed color since the last change, so they can play in turn
  const colors = list.map((item) => `${item.key ?? ''}:${item.color ?? ''}`);
  const memory = useRef<{ now: string[]; delays: number[]; ms: number }>({ now: colors, delays: [], ms: TURN_MS });
  if (memory.current.now.join('|') !== colors.join('|')) {
    const prev = memory.current.now;
    const changed = colors.map((c, i) => i).filter((i) => prev[i] !== undefined && prev[i] !== colors[i]);
    // something became finished: play down the list; else (undone / other colors): back up
    if (!changed.some((i) => DONE.has(list[i].color))) changed.reverse();
    const ms = Math.round(Math.min(TURN_MS, TURNS_MAX_MS / Math.max(1, changed.length)));
    const delays: number[] = [];
    changed.forEach((i, n) => (delays[i] = n * ms));
    memory.current = { now: colors, delays, ms };
  }
  const delayVar = (i: number): CSSProperties => ({ '--eui-tl-delay': `${memory.current.delays[i] ?? 0}ms`, '--eui-tl-ms': `${memory.current.ms}ms` }) as CSSProperties;
  const done = (item: Entry): boolean => DONE.has(item.color);
  const muted = 'text-ink/65 dark:text-ink-dark/65';
  // a darker edge on light fills (warning / info), so the dot keeps 3:1 against the page
  const edge = (item: Entry): CSSProperties => {
    const dark = LIGHT[item.color ?? ''];
    return dark ? { outline: `1.5px solid ${dark}`, outlineOffset: '-1.5px' } : {};
  };
  // the status word screen readers read with the event (color alone does not say it)
  const statusOf = (item: Entry): string | undefined =>
    item.pending ? (item.content === locale.pending ? undefined : locale.pending) : done(item) ? locale.finished : FAILED.has(item.color) ? locale.failed : undefined;
  const srStatus = (item: Entry): ReactNode => {
    const text = statusOf(item);
    return text ? <span className="sr-only">{`, ${text}`}</span> : null;
  };

  const dotOf = (item: Entry, i: number): ReactElement => {
    const el = dotNode(item);
    return { ...el, props: { ...el.props, 'data-slot': 'timeline-dot', className: slot.cls('dot', el.props.className), style: slot.sty('dot', { ...delayVar(i), ...el.props.style }) } };
  };
  const dotNode = (item: Entry): ReactElement<{ className?: string; style?: CSSProperties }> => {
    const color = colorOf(item);
    const box = cx('relative z-10 flex shrink-0 items-center justify-center', FADE);
    const style = { width: v.size, height: v.size };
    if (item.pending && !item.dot) {
      return (
        <span className={box} style={style}>
          <Loader2 className="animate-spin text-primary dark:text-primary-light" style={{ width: Math.min(16, v.size), height: Math.min(16, v.size) }} />
        </span>
      );
    }
    if (variant === 'card') {
      const icon = item.dot ?? (done(item) ? <Check /> : FAILED.has(item.color) ? <X /> : <span className="size-2 rounded-full bg-white" />);
      return (
        <span className={cx(box, 'rounded-full text-white ring-4 ring-surface dark:ring-surface-dark [:where(&)_svg]:size-3.5')} style={{ ...style, background: color, ...edge(item) }}>
          {icon}
        </span>
      );
    }
    if (variant === 'compact') {
      return item.dot ? (
        <span className={cx(box, '[:where(&)_svg]:size-3')} style={{ ...style, color }}>
          {item.dot}
        </span>
      ) : (
        // finished / failed carry a mark, so they differ by shape too, not only by color
        <span className={cx(box, 'rounded-[3px] text-white [:where(&)_svg]:size-2.5')} style={{ ...style, background: color, ...edge(item) }}>
          {done(item) ? <Check strokeWidth={4} /> : FAILED.has(item.color) ? <X strokeWidth={4} /> : null}
        </span>
      );
    }
    if (variant === 'steps') {
      const solid = done(item) || FAILED.has(item.color);
      return (
        <span
          className={cx(box, 'rounded-full border-2 bg-surface text-xs font-semibold tabular-nums dark:bg-surface-dark [:where(&)_svg]:size-4')}
          style={{ ...style, borderColor: LIGHT[item.color ?? ''] ?? color, color: solid ? '#fff' : (LIGHT[item.color ?? ''] ?? color), background: solid ? color : undefined }}
        >
          {item.dot ?? (done(item) ? <Check strokeWidth={3} /> : FAILED.has(item.color) ? <X strokeWidth={3} /> : item.number)}
        </span>
      );
    }
    return (
      <span className={cx(box, '[:where(&)_svg]:size-4')} style={{ ...style, color }}>
        {item.dot ??
          (done(item) || FAILED.has(item.color) ? (
            // finished / failed: a filled dot with a mark, so they differ by shape too, not only by color
            <span className={cx('flex size-3.5 items-center justify-center rounded-full text-white [:where(&)_svg]:size-2.5', FADE)} style={{ background: color }}>
              {done(item) ? <Check strokeWidth={4} /> : <X strokeWidth={4} />}
            </span>
          ) : (
            <span className={cx('size-2.5 rounded-full border-2 bg-surface dark:bg-surface-dark', FADE)} style={{ borderColor: LIGHT[item.color ?? ''] ?? color }} />
          ))}
      </span>
    );
  };

  /**
   * Line after an event: a grey track; in the steps look a fill in the event's color grows over it once
   * that step is finished (and shrinks back when it is not).
   */
  const lineClass = (item: Entry, horizontal: boolean) =>
    cx(
      'bg-line dark:bg-line-dark',
      variant === 'steps' && cx(FILL, horizontal ? 'after:origin-left' : 'after:origin-top', done(item) ? (horizontal ? 'after:scale-x-100' : 'after:scale-y-100') : horizontal ? 'after:scale-x-0' : 'after:scale-y-0')
    );
  const lineStyle = (item: Entry, i: number): CSSProperties => (variant === 'steps' ? ({ ...delayVar(i), '--eui-tl-fill': colorOf(item) } as CSSProperties) : {});

  /** The event's own block: text plus, outside the classic look, its time / note. */
  const bodyOf = (item: Entry, align: Align): ReactNode => (
    <>
      {bodyInner(item, align)}
      {srStatus(item)}
    </>
  );
  const bodyInner = (item: Entry, align: Align): ReactNode => {
    const text = item.content != null && <div {...slot('content', cx('min-w-0', item.pending && muted))}>{item.content}</div>;
    const label = item.label != null && <div {...slot('label', cx('text-xs tabular-nums', muted))}>{item.label}</div>;
    if (variant === 'card') {
      if (item.pending) return text;
      return (
        <div className="rounded-md border border-line bg-surface px-3 py-2 text-left shadow-sm dark:border-line-dark dark:bg-surface-dark">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">{text}</div>
            {label && <div className="shrink-0 pt-0.5">{label}</div>}
          </div>
        </div>
      );
    }
    if (variant === 'compact') {
      return (
        // horizontal (centered): the chip always sits on its own line above the text, so every column
        // looks the same whatever the text length
        <div
          className={cx(
            'flex gap-x-2 gap-y-1',
            align === 'center' ? 'flex-col items-center' : 'flex-wrap items-baseline',
            align === 'right' && 'sm:justify-end'
          )}
        >
          {item.label != null && (
            <span {...slot('label', 'rounded bg-black/5 max-w-full px-1.5 py-px text-xs break-words text-ink/70 tabular-nums dark:bg-white/10 dark:text-ink-dark/70')}>{item.label}</span>
          )}
          {text}
        </div>
      );
    }
    if (variant === 'steps') {
      return (
        <div className={variant === 'steps' && orientation === 'vertical' ? 'pt-1' : undefined}>
          {text}
          {label && <div className="mt-0.5">{label}</div>}
        </div>
      );
    }
    return text;
  };

  /** An item's <li>: the item part plus that item's own className / style. */
  const itemProps = (item: Entry, base: string): SlotProps => {
    const own: SlotProps & { 'aria-current'?: 'step' } = slot('item', base);
    if (item.pending) own['aria-current'] = 'step';
    if (item.className) own.className = tw(own.className, item.className);
    if (item.style) own.style = { ...own.style, ...item.style };
    return own;
  };

  // on the content's usual side (right of a vertical line, below a horizontal one) or the other side
  const onUsualSide = (item: Entry, i: number): boolean =>
    effectiveMode === 'right' ? item.position === 'right' : effectiveMode === 'alternate' ? (item.position ? item.position === 'right' : i % 2 === 0) : item.position !== 'left';

  // the list's name: the given aria-label (or the built-in one), plus "Newest first" when reversed
  const labelledBy = rest['aria-labelledby'];
  const listName = (scrolls: boolean): string | undefined =>
    reverse && !labelledBy ? `${rest['aria-label'] ?? locale.label}, ${locale.newestFirst}` : (rest['aria-label'] ?? (scrolls && !labelledBy ? locale.label : undefined));

  if (orientation === 'horizontal') {
    const hasTop = list.some((item, i) => (onUsualSide(item, i) ? plain && item.label != null : true));
    const reach = `${v.size / 2 + 4}px`;
    const dotRow = hasTop ? 2 : 1;
    return (
      // A 2- or 3-row grid, one column per item (top text, dot, bottom text), so all dots sit on the same
      // line however long the texts are. Each cell has a fixed place, so the DOM keeps label before content.
      // It scrolls sideways when narrow, so it can take focus (keyboard scrolling) and carries a name.
      <ol
        {...rest}
        reversed={reverse || undefined}
        aria-label={listName(true)}
        tabIndex={rest.tabIndex ?? 0}
        {...slot('root', 'isolate grid list-none overflow-x-auto pb-1 text-sm text-ink [scrollbar-width:thin] dark:text-ink-dark', {
          gridTemplateColumns: `repeat(${list.length}, minmax(${variant === 'card' ? '10rem' : '7.5rem'}, 1fr))`,
          gridTemplateRows: hasTop ? 'auto auto auto' : 'auto auto',
        })}
      >
        {list.map((item, i) => {
          const bodyBelow = onUsualSide(item, i);
          const label = plain && item.label != null ? <div {...slot('label', muted)}>{item.label}</div> : null;
          const top = cx('flex min-w-0 items-end justify-center px-2 pb-2 text-center');
          const bottom = cx('min-w-0 px-2 text-center', v.hgap);
          const at = (row: number): CSSProperties => ({ gridColumn: i + 1, gridRow: row });
          return (
            // display: contents makes some browsers drop the list item role, so it is set
            <li key={item.key ?? i} role="listitem" {...itemProps(item, 'contents')}>
              {label && (
                <div className={bodyBelow ? top : bottom} style={at(bodyBelow ? 1 : dotRow + 1)}>
                  {label}
                </div>
              )}
              <div className="relative flex justify-center" style={at(dotRow)}>
                {i < list.length - 1 && (
                  <span
                    {...slot('tail', cx('absolute top-1/2 -translate-y-1/2 rounded-full', lineClass(item, true)), {
                      ...lineStyle(item, i),
                      left: `calc(50% + ${reach})`,
                      right: `calc(-50% + ${reach})`,
                      height: v.line,
                    })}
                  />
                )}
                {dotOf(item, i)}
              </div>
              <div className={bodyBelow ? bottom : top} style={at(bodyBelow ? dotRow + 1 : 1)}>
                {bodyOf(item, 'center')}
              </div>
            </li>
          );
        })}
      </ol>
    );
  }

  return (
    <ol {...rest} reversed={reverse || undefined} aria-label={listName(false)} {...slot('root', 'isolate list-none text-sm text-ink dark:text-ink-dark')}>
      {list.map((item, i) => {
        const last = i === list.length - 1;
        const axis = (cls?: string) => (
          <span className={cx('relative flex shrink-0 justify-center', cls)} style={{ width: v.size }}>
            {/* from just below this dot to just above the next one: across this item's bottom padding
                (gapPx) and `top` into the next item, where its dot sits */}
            {!last && (
              <span
                {...slot('tail', cx('absolute rounded-full', lineClass(item, false)), {
                  ...lineStyle(item, i),
                  top: v.top + v.size + 3,
                  bottom: -(v.gapPx + v.top - 3),
                  width: v.line,
                })}
              />
            )}
            <span style={{ marginTop: v.top }}>{dotOf(item, i)}</span>
          </span>
        );

        if (!twoSided) {
          return (
            <li key={item.key ?? i} {...itemProps(item, cx('flex gap-3', !last && v.gap))}>
              {axis()}
              <div className="min-w-0 flex-1">{bodyOf(item, 'left')}</div>
            </li>
          );
        }

        // two-sided from `sm` up: [left half] axis [right half]; below it one side, the label above the
        // content. Cells are placed by class, so the DOM (and reading order) is always label, then content.
        const bodyRight = onUsualSide(item, i);
        const label = plain && item.label != null ? <div {...slot('label', muted)}>{item.label}</div> : null;
        const side = (left: boolean) => cx('col-start-2 min-w-0 sm:row-start-1', left ? 'sm:col-start-1 sm:text-right' : 'sm:col-start-3');
        return (
          <li key={item.key ?? i} {...itemProps(item, cx('grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 sm:grid-cols-[1fr_auto_1fr] sm:gap-y-0', !last && v.gap))}>
            {axis(cx('col-start-1 row-start-1 sm:col-start-2', label && 'row-span-2 sm:row-span-1'))}
            {label && <div className={side(bodyRight)}>{label}</div>}
            <div className={side(!bodyRight)}>{bodyOf(item, bodyRight ? 'left' : 'right')}</div>
          </li>
        );
      })}
    </ol>
  );
}
