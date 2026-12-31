import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { readableTextOn } from '@klaveriuzent/essential-ui-core/Calendar/calendarUtils.js';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { allowedOffset, gestureAxis, isFullSwipe, resist, resolveFullSwipe, settle, velocityOf } from '@klaveriuzent/essential-ui-core/SwipeAction/swipeUtils.js';
import { EllipsisVertical } from '../../lib/icons.tsx';
import Dropdown from '../Dropdown/Dropdown.tsx';
import type { DropdownMenu } from '../Dropdown/Dropdown.tsx';
import type { SwipeSide } from '@klaveriuzent/essential-ui-core/SwipeAction/swipeUtils.js';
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
  /** Name read by screen readers when the text alone is not clear (e.g. "Reject PO-001") */
  ariaLabel?: string;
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
export type SwipeActionPart = 'root' | 'actions' | 'action' | 'action-icon' | 'action-text' | 'content' | 'menu';

/** How an action was run, the third argument of onAction. */
export interface SwipeActionInfo {
  /** Run by a long swipe (no tap), so the app should offer Undo */
  full: boolean;
}

export interface SwipeActionProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>, PartProps<SwipeActionPart> {
  /** Actions uncovered by swiping right; the first one is the outer action. @default [] */
  leftActions?: SwipeActionItem[];
  /** Actions uncovered by swiping left; the last one is the outer action. @default [] */
  rightActions?: SwipeActionItem[];
  /**
   * A long swipe runs the outer action without a tap; can be limited to one side. Not set: every side
   * except one whose outer action is 'danger'. When a long swipe can run an action, offer Undo.
   */
  fullSwipe?: boolean | SwipeSide;
  /** Share of the row width a long swipe needs. @default 0.6 */
  fullRatio?: number;
  /** The row closes after an action ran. @default true */
  closeOnAction?: boolean;
  /** Called when an action runs (tapped, picked from the menu or long swipe); info.full = run by a long swipe */
  onAction?: (action: SwipeActionItem, side: SwipeSide, info: SwipeActionInfo) => void;
  /** The uncovered side changed */
  onOpenChange?: (side: SwipeSide | null) => void;
  /** Cannot be swiped; the actions cannot be run. @default false */
  disabled?: boolean;
  /** Name of the row (e.g. the document number), so screen readers hear "Actions for PO-001" */
  label?: string;
  /**
   * A visible button at the end of the row that opens a menu with every action, so they can be run with
   * one click or tap, without swiping. true = an icon with the text "Actions"; a node = its content. @default false
   */
  actionsButton?: boolean | ReactNode;
  /** Control from outside: { open(side), close(), swipeOut(side) } */
  ref?: Ref<SwipeActionRef>;
  /** Texts: actions (name of the action group for screen readers), actionsFor(label), menu (text of actionsButton) */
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
  actionsFor: (label: string) => `Actions for ${label}`,
  menu: 'Actions',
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
 * Works with touch and mouse drag; keyboard and screen reader users Tab to the actions (the row slides
 * open to show them) and Esc closes it, focus going back to the row. actionsButton adds a visible button
 * with a menu of every action, for people who cannot or do not swipe.
 *
 * @param {{ key, text, icon?, color?, onClick?, className?, style? }[]} leftActions    uncovered by swiping right
 * @param {{ key, text, icon?, color?, onClick?, className?, style? }[]} rightActions   uncovered by swiping left
 *        color: success / danger / warning / primary / info / default, or any CSS color; className / style
 *        style that one action button
 * @param {boolean|'left'|'right'} fullSwipe   a long swipe runs the outer action (not set = each side whose
 *        outer action is not 'danger')
 * @param {number} fullRatio     share of the row width a full swipe needs (0.6)
 * @param {boolean} closeOnAction  slide back after an action ran (default true)
 * @param {(action, side, { full }) => void} onAction    any action ran; full = by a long swipe
 * @param {string} label   row name for the action group ("Actions for <label>")
 * @param {boolean|ReactNode} actionsButton   visible button with a menu of every action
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
  fullSwipe,
  fullRatio = 0.6,
  closeOnAction = true,
  onAction,
  onOpenChange,
  disabled = false,
  label,
  actionsButton = false,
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
  const contentRef = useRef<HTMLDivElement>(null);
  const pointerFocus = useRef(false); // a pointer is pressed: focus that follows is not from Tab / a screen reader

  // a fly-out still running when the row unmounts must not run its action
  useEffect(() => () => clearTimeout(flyTimer.current), []);

  const fullSides = resolveFullSwipe(fullSwipe, { left: leftActions[0]?.color, right: rightActions[rightActions.length - 1]?.color });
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

  // focus on an action that a closing row covers moves to the row itself, not to a hidden button or <body>
  const focusContent = () => {
    const active = typeof document !== 'undefined' ? document.activeElement : null;
    if (active && active !== contentRef.current && rootRef.current?.contains(active)) contentRef.current?.focus();
  };

  const run = (action: SwipeActionItem, side: SwipeSide, full = false) => {
    action.onClick?.();
    onAction?.(action, side, { full });
    if (closeOnAction) {
      close();
      focusContent();
    }
  };

  // fly out to a side, then run its outer action (a long swipe, a tap on that action, or swipeOut())
  const flyOut = (side: SwipeSide, full = false) => {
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
        run(action, side, full);
        if (!closeOnAction) open(side);
      },
      reducedMotion() ? 0 : 220
    );
  };

  useImperativeHandle(ref, () => ({ open, close, swipeOut: (side: SwipeSide) => flyOut(side) }));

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
    if (outcome.type === 'trigger') flyOut(outcome.side, true);
    else if (outcome.type === 'open') {
      setFull(false);
      open(outcome.side);
    } else close();
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape' && x !== 0) {
      e.stopPropagation();
      close();
      focusContent();
    }
  };

  // focus leaving the row (Tab to the next row, a screen reader moving on) closes it, so only one row stays open
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    const next = e.relatedTarget as Node | null;
    if (next && !rootRef.current?.contains(next) && xRef.current !== 0 && !leaving && !drag.current) close();
  };

  // a pointer press: the focus it brings must not open a side (the pointer has its own drag / tap)
  const onPointerDownCapture = () => {
    pointerFocus.current = true;
    if (typeof document === 'undefined') return;
    const release = () => setTimeout(() => (pointerFocus.current = false), 0);
    document.addEventListener('pointerup', release, { once: true });
    document.addEventListener('pointercancel', release, { once: true });
  };

  // focus on a hidden action from the keyboard or a screen reader slides its side open so it can be seen
  const onActionFocus = (side: SwipeSide) => () => {
    if (!pointerFocus.current && !dragging && !disabled) open(side);
  };

  // built-in color (any CSS color when not a named one), then styles.action, then the action's own style
  const actionStyle = (a: SwipeActionItem) => {
    const base = (a.color && COLORS[a.color]) || !a.color ? undefined : { background: a.color, color: readableTextOn(a.color) };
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
        aria-label={label ? locale.actionsFor(label) : locale.actions}
        data-side={side}
        inert={disabled || undefined}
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
              disabled={disabled}
              aria-label={a.ariaLabel}
              onFocus={onActionFocus(side)}
              // the outer action of a long-swipe side flies out as the long swipe does
              onClick={() => (outer && fullSides[side] ? flyOut(side) : run(a, side))}
              data-slot="swipe-action-action"
              className={tw(
                slot.cls(
                  'action',
                  cx(
                    'flex min-h-11 min-w-18 cursor-pointer flex-col items-center justify-center gap-1 px-3 text-sm font-medium disabled:cursor-not-allowed transition-[flex-grow,filter] duration-200 outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset motion-reduce:transition-none',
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

  // the visible alternative to swiping: a menu with every action, left side first
  const menuEntries: { a: SwipeActionItem; side: SwipeSide }[] = [
    ...leftActions.map((a) => ({ a, side: 'left' as const })),
    ...rightActions.map((a) => ({ a, side: 'right' as const })),
  ];
  const menu: DropdownMenu = {
    items: menuEntries.map(({ a, side }, i) => ({
      key: `${side}-${a.key ?? i}`,
      label: a.text,
      icon: a.icon,
      danger: a.color === 'danger',
      onClick: () => run(a, side),
    })),
  };
  const menuButton = !!actionsButton && menuEntries.length > 0 && (
    <Dropdown menu={menu} trigger={['click']} placement="bottomRight" disabled={disabled}>
      <button
        type="button"
        disabled={disabled}
        aria-label={label ? locale.actionsFor(label) : undefined}
        // a press on the button is not the start of a swipe
        onPointerDown={(e) => e.stopPropagation()}
        {...slot(
          'menu',
          'mr-1 inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-1 self-center rounded-md px-2 text-sm font-medium text-ink/75 outline-none hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 dark:text-ink-dark/75 dark:hover:bg-white/10 [&_svg]:size-4'
        )}
      >
        {actionsButton === true ? (
          <>
            <EllipsisVertical aria-hidden="true" />
            <span>{locale.menu}</span>
          </>
        ) : (
          actionsButton
        )}
      </button>
    </Dropdown>
  );

  return (
    <div
      ref={rootRef}
      {...rest}
      {...slot('root', 'relative flex flex-col overflow-hidden')}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
      onPointerDownCapture={onPointerDownCapture}
    >
      {group(leftActions, 'left')}
      {group(rightActions, 'right')}
      <div
        ref={contentRef}
        data-swipe-content=""
        tabIndex={-1}
        {...slot(
          'content',
          cx(
            'relative z-[1] min-h-0 flex-1 touch-pan-y rounded-[inherit] bg-surface outline-none select-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset dark:bg-surface-dark',
            !!menuButton && 'flex items-stretch',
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
            // a tap on an open row closes it instead of opening the row; the actions button still opens its menu
            if ((e.target as Element).closest?.('[data-slot="swipe-action-menu"]')) return close();
            e.preventDefault();
            e.stopPropagation();
            close();
          }
        }}
        onDragStart={(e) => e.preventDefault()}
      >
        {menuButton ? (
          <>
            <div className="min-w-0 flex-1">{children}</div>
            {menuButton}
          </>
        ) : (
          children
        )}
      </div>
    </div>
  );
}
