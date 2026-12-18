import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { allowedOffset, gestureAxis, isFullSwipe, resist, settle, velocityOf } from '@klaveriuzent/essential-ui-core/SwipeAction/swipeUtils.js';
import type { FullSwipe, SwipeSide } from '@klaveriuzent/essential-ui-core/SwipeAction/swipeUtils.js';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { CSSProperties, FocusEvent, HTMLAttributes, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode, Ref } from 'react';

export type { SwipeSide };

/** Theme colors of a swipe action besides any CSS color. */
export type SwipeActionColor = 'success' | 'danger' | 'warning' | 'primary' | 'info' | 'default';

/** One action button uncovered by a swipe. */
export interface SwipeActionItem {
  /** Unique key */
  key?: string | number;
  /** Button text */
  text?: ReactNode;
  /** Icon above the text */
  icon?: ReactNode;
  /** Action color: a theme color name or any CSS color. @default 'default' */
  color?: SwipeActionColor | (string & {});
  /** Called when this action runs */
  onClick?: () => void;
  /** Extra class of this action button */
  className?: string;
  /** Extra style of this action button */
  style?: CSSProperties;
}

/** What the SwipeAction ref gives. */
export interface SwipeActionRef {
  /** Slides a side open */
  open: (side: SwipeSide) => void;
  /** Slides back */
  close: () => void;
  /** Flies the content out to a side and runs that side's outer action, as a long swipe does */
  swipeOut: (side: SwipeSide) => void;
}

/** Parts of a SwipeAction (classNames / styles keys; data-slot="swipe-action-<part>"). */
export type SwipeActionPart = 'root' | 'actions' | 'action' | 'action-icon' | 'action-text' | 'content';

export interface SwipeActionProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>, PartProps<SwipeActionPart> {
  /** Actions uncovered by swiping right; the first one is the outer action. @default [] */
  leftActions?: SwipeActionItem[];
  /** Actions uncovered by swiping left; the last one is the outer action. @default [] */
  rightActions?: SwipeActionItem[];
  /** A long swipe runs the outer action without a tap; can be limited to one side. @default true */
  fullSwipe?: boolean | SwipeSide;
  /** Share of the row width a long swipe needs. @default 0.6 */
  fullRatio?: number;
  /** The row closes after an action ran. @default true */
  closeOnAction?: boolean;
  /** Called when an action runs (tapped or long swipe) */
  onAction?: (action: SwipeActionItem, side: SwipeSide) => void;
  /** The uncovered side changed */
  onOpenChange?: (side: SwipeSide | null) => void;
  /** Cannot be swiped. @default false */
  disabled?: boolean;
  /** Control from outside: { open(side), close(), swipeOut(side) } */
  ref?: Ref<SwipeActionRef>;
  /** Texts: actions (name of the action group for screen readers) */
  locale?: ComponentLocaleProp<'SwipeAction'>;
  /** The row content */
  children?: ReactNode;
}

/** A drag in progress. */
interface SwipeDrag {
  id: number;
  sx: number;
  sy: number;
  start: number;
  axis: 'horizontal' | 'vertical' | null;
  samples: { x: number; t: number }[];
}

const DEFAULT_LOCALE = {
  actions: 'Actions',
};

// action colors: background + text, full literal classes for Tailwind
const COLORS: Record<string, string | undefined> = {
  success: 'bg-success text-white',
  danger: 'bg-danger text-white',
  warning: 'bg-warning text-ink',
  primary: 'bg-primary text-white',
  info: 'bg-info text-ink',
  default: 'bg-neutral-500 text-white dark:bg-neutral-600',
};

const REDUCE = '(prefers-reduced-motion: reduce)';
const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.(REDUCE).matches;

/** Short vibration where the device supports it, the "click" felt when a full swipe locks in. */
const buzz = () => {
  try {
    navigator.vibrate?.(8);
  } catch {
    /* not allowed (e.g. no user gesture yet) */
  }
};

/** Width of an action group: its buttons side by side (the part reaching under the content is not counted). */
function groupWidth(el: HTMLElement | null): number {
  if (!el) return 0;
  let w = 0;
  for (const child of Array.from(el.children)) w += (child as HTMLElement).offsetWidth;
  return w;
}

/**
 * A row or card that slides sideways to uncover actions, e.g. swipe right to approve, left to reject.
 * Works with touch and mouse drag; keyboard users Tab to the actions (the row slides open to show
 * them) and Esc closes it.
 *
 * @param {{ key, text, icon?, color?, onClick?, className?, style? }[]} leftActions    uncovered by swiping right
 * @param {{ key, text, icon?, color?, onClick?, className?, style? }[]} rightActions   uncovered by swiping left
 *        color: success / danger / warning / primary / info / default, or any CSS color; className / style
 *        style that one action button
 * @param {boolean|'left'|'right'} fullSwipe   a long swipe runs the outer action (default true = both sides)
 * @param {number} fullRatio     share of the row width a full swipe needs (0.6)
 * @param {boolean} closeOnAction  slide back after an action ran (default true)
 * @param {(action, side) => void} onAction    any action ran (tap or full swipe)
 * @param {(side|null) => void} onOpenChange   a side was uncovered or closed
 * @param {boolean} disabled
 * @param ref    { open(side), close(), swipeOut(side) }: swipeOut flies out and runs the outer action
 * @param {object} classNames / styles   class / style per part: root, actions (each side's group, with
 *                                       data-side="left" / "right"), action, action-icon, action-text, content
 *                                       (data-slot="swipe-action-<part>")
 * Defaults for every SwipeAction can come from <ConfigProvider components={{ SwipeAction: {...} }}>.
 */
export default function SwipeAction(props: SwipeActionProps) {
  const {
  leftActions = [],
  rightActions = [],
  fullSwipe = true,
  fullRatio = 0.6,
  closeOnAction = true,
  onAction,
  onOpenChange,
  disabled = false,
  locale: localeProp,
  ref,
  className,
  style,
  classNames,
  styles,
  children,
  ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('SwipeAction', props);
  const slot = slots('swipe-action', { className, style, classNames, styles });
  const locale = useComponentLocale('SwipeAction', DEFAULT_LOCALE, localeProp);
  const rootRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const [x, setXState] = useState(0);
  // the live offset: a release can come before the render of the last move
  const xRef = useRef(0);
  const setX = (next: number) => {
    xRef.current = next;
    setXState(next);
  };
  const [dragging, setDragging] = useState(false);
  const [sizes, setSizes] = useState({ left: 0, right: 0, width: 0 });
  const [full, setFull] = useState(false);
  const [leaving, setLeaving] = useState<SwipeSide | null>(null); // side flying out after a full swipe
  const drag = useRef<SwipeDrag | null>(null);
  const openSide = useRef<SwipeSide | null>(null);
  const swallowClick = useRef(false);
  const flyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // a fly-out still running when the row unmounts must not run its action
  useEffect(() => () => clearTimeout(flyTimer.current), []);

  const fullSides: FullSwipe = fullSwipe === true ? { left: true, right: true } : fullSwipe ? { [fullSwipe]: true } : {};
  const geometry = { ...sizes, fullSwipe: fullSides, fullRatio };

  // measure the action groups and the row
  useLayoutEffect(() => {
    const measure = () =>
      setSizes({
        left: groupWidth(leftRef.current),
        right: groupWidth(rightRef.current),
        width: rootRef.current?.offsetWidth ?? 0,
      });
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    if (rootRef.current) ro.observe(rootRef.current);
    return () => ro.disconnect();
  }, [leftActions.length, rightActions.length]);

  const report = (side: SwipeSide | null) => {
    if (openSide.current === side) return;
    openSide.current = side;
    onOpenChange?.(side);
  };

  const close = () => {
    setX(0);
    setFull(false);
    report(null);
  };
  const open = (side: SwipeSide) => {
    const size = side === 'left' ? sizes.left : sizes.right;
    if (!size) return;
    setX(side === 'left' ? size : -size);
    report(side);
  };

  const run = (action: SwipeActionItem, side: SwipeSide) => {
    action.onClick?.();
    onAction?.(action, side);
    if (closeOnAction) close();
  };

  // fly out to a side, then run its outer action (a long swipe, a tap on that action, or swipeOut())
  const flyOut = (side: SwipeSide) => {
    if (leaving) return;
    const list = side === 'left' ? leftActions : rightActions;
    const action = side === 'left' ? list[0] : list[list.length - 1];
    setFull(false);
    if (!action) return close();
    setLeaving(side);
    setX(side === 'left' ? sizes.width : -sizes.width);
    flyTimer.current = setTimeout(
      () => {
        setLeaving(null);
        run(action, side);
        if (!closeOnAction) open(side);
      },
      reducedMotion() ? 0 : 220
    );
  };

  useImperativeHandle(ref, () => ({ open, close, swipeOut: flyOut }));

  // tap outside closes an open row
  useEffect(() => {
    if (x === 0 || dragging) return undefined;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node | null)) close();
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [x, dragging]); // eslint-disable-line react-hooks/exhaustive-deps

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || leaving) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, start: x, axis: null, samples: [{ x: e.clientX, t: e.timeStamp }] };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (!d.axis) {
      d.axis = gestureAxis(dx, dy);
      if (!d.axis) return;
      if (d.axis === 'vertical') {
        drag.current = null; // a scroll: let the page have it
        return;
      }
      e.currentTarget.setPointerCapture?.(e.pointerId);
      setDragging(true);
    }
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.samples.length > 8) d.samples.shift();
    const raw = allowedOffset(d.start + dx, sizes);
    const next = resist(raw, sizes.width * 0.9);
    const nowFull = isFullSwipe(next, geometry);
    if (nowFull !== full) {
      if (nowFull) buzz();
      setFull(nowFull);
    }
    setX(next);
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.axis) return;
    setDragging(false);
    swallowClick.current = true;
    setTimeout(() => (swallowClick.current = false), 0);
    const v = e.type === 'pointerup' ? velocityOf(d.samples) : 0;
    const outcome = settle(xRef.current, v, geometry);
    if (outcome.type === 'trigger') flyOut(outcome.side);
    else if (outcome.type === 'open') {
      setFull(false);
      open(outcome.side);
    } else close();
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape' && x !== 0) {
      e.stopPropagation();
      close();
      rootRef.current?.querySelector<HTMLElement>('[data-swipe-content]')?.focus?.();
    }
  };

  // keyboard focus on a hidden action slides its side open so it can be seen
  const onActionFocus = (side: SwipeSide) => (e: FocusEvent<HTMLButtonElement>) => {
    if (e.currentTarget.matches(':focus-visible') && !dragging) open(side);
  };

  // built-in color (any CSS color when not a named one), then styles.action, then the action's own style
  const actionStyle = (a: SwipeActionItem) => {
    const base = (a.color && COLORS[a.color]) || !a.color ? undefined : { background: a.color, color: '#fff' };
    const s = slot.sty('action', base);
    return a.style ? { ...s, ...a.style } : s;
  };

  const group = (actions: SwipeActionItem[], side: SwipeSide) => {
    if (!actions.length) return null;
    const shown = side === 'left' ? Math.max(0, x) : Math.max(0, -x);
    const isFull = full || leaving === side;
    // the action next to the content (the outer one on a full swipe) reaches under it, so a rounded
    // content corner shows the action's color behind it instead of a notch
    const inner = isFull ? (side === 'left' ? 0 : actions.length - 1) : side === 'left' ? actions.length - 1 : 0;
    return (
      <div
        ref={side === 'left' ? leftRef : rightRef}
        role="group"
        aria-label={locale.actions}
        data-side={side}
        {...slot(
          'actions',
          cx('absolute inset-y-0 flex', side === 'left' ? 'left-0' : 'right-0', (side === 'left' ? x < 0 : x > 0) && 'invisible'),
          { width: Math.max(shown, side === 'left' ? sizes.left : sizes.right) || undefined }
        )}
      >
        {actions.map((a, i) => {
          // the outer action (first on the left, last on the right) takes the whole row on a full swipe;
          // DOM order = visual order, so Tab goes left to right
          const outer = side === 'left' ? i === 0 : i === actions.length - 1;
          return (
            <button
              key={a.key ?? i}
              type="button"
              tabIndex={disabled ? -1 : 0}
              onFocus={onActionFocus(side)}
              // the outer action of a long-swipe side flies out as the long swipe does
              onClick={() => (outer && fullSides[side] ? flyOut(side) : run(a, side))}
              data-slot="swipe-action-action"
              className={tw(
                slot.cls(
                  'action',
                  cx(
                    'flex min-w-18 cursor-pointer flex-col items-center justify-center gap-1 px-3 text-xs font-medium transition-[flex-grow,filter] duration-200 outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset motion-reduce:transition-none',
                    (a.color ? COLORS[a.color] : undefined) ?? COLORS.default,
                    outer ? 'grow' : 'grow-0',
                    i === inner && cx("relative before:absolute before:inset-y-0 before:w-6 before:bg-inherit before:content-['']", side === 'left' ? 'before:left-full' : 'before:right-full')
                  )
                ),
                a.className,
                // a full swipe hides the inner actions whatever the user's classes say
                isFull && !outer && 'hidden'
              )}
              style={actionStyle(a)}
            >
              {a.icon && <span {...slot('action-icon', cx('flex transition-transform duration-200 motion-reduce:transition-none [&_svg]:size-5', isFull && outer && 'scale-125'))}>{a.icon}</span>}
              <span {...slot('action-text', 'whitespace-nowrap')}>{a.text}</span>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div ref={rootRef} {...rest} {...slot('root', 'relative flex flex-col overflow-hidden')} onKeyDown={onKeyDown}>
      {group(leftActions, 'left')}
      {group(rightActions, 'right')}
      <div
        data-swipe-content=""
        {...slot(
          'content',
          cx(
            'relative z-[1] min-h-0 flex-1 touch-pan-y rounded-[inherit] bg-surface select-none dark:bg-surface-dark',
            !dragging && 'transition-transform duration-300 ease-[cubic-bezier(0.2,0.9,0.3,1.2)] motion-reduce:transition-none',
            leaving && 'duration-200 ease-in'
          ),
          { transform: `translate3d(${x}px, 0, 0)` }
        )}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={(e) => {
          if (swallowClick.current) {
            e.preventDefault();
            e.stopPropagation();
          } else if (x !== 0 && !leaving) {
            // a tap on an open row closes it instead of opening the row
            e.preventDefault();
            e.stopPropagation();
            close();
          }
        }}
        onDragStart={(e) => e.preventDefault()}
      >
        {children}
      </div>
    </div>
  );
}
