import { cloneElement, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { arrowStyle, computePosition } from '@klaveriuzent/essential-ui-core/floating.js';
import { POPOVER_PARTS, POPOVER_Z_INDEX, popoverTitleClass } from '@klaveriuzent/essential-ui-core/recipes/popover.js';
import { TOOLTIP_DISABLED_WRAP, warnTooltipTrigger } from '@klaveriuzent/essential-ui-core/recipes/tooltip.js';
import { firstPanelFocusable, keyboardFocusWithin, tabIntoPanel, tabOutOfPanel, warnHoverInteractive, watchTabOut } from '@klaveriuzent/essential-ui-core/Popover/keyboard.js';
import { focusFallbacks, restoreFocus } from '@klaveriuzent/essential-ui-core/Popconfirm/focus.js';
import { inNestedPopup, useEscapeLayer } from '../../lib/overlay.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartClassNames, PartProps, PartStyles, Slot } from '../ConfigProvider/componentProps.ts';
import type { CSSProperties, FocusEvent, HTMLAttributes, KeyboardEvent, ReactElement, ReactNode } from 'react';
import type { Placement, PopupPosition } from '@klaveriuzent/essential-ui-core/floating.js';

export type { Placement };

/** How a floating popup opens: hover (also opens on keyboard focus), focus or click. */
export type FloatingTriggerType = 'hover' | 'focus' | 'click';

/** One trigger or several. */
export type FloatingTriggerProp = FloatingTriggerType | FloatingTriggerType[];

/** Extra attributes of the popup element (data-slot, id, aria-*, data-*). */
export type FloatingPanelAttrs = HTMLAttributes<HTMLDivElement> & { 'data-slot'?: string };

/** data-slot and style of the arrow. */
export interface FloatingArrowAttrs {
  'data-slot'?: string;
  style?: CSSProperties;
}

/** Props of the shared floating engine (Tooltip, Popover, Popconfirm). */
export interface FloatingTriggerProps {
  /** Open state (controlled) */
  open?: boolean;
  /** Called when the popup wants to open or close */
  onOpenChange?: (open: boolean) => void;
  /** How it opens. @default 'hover' */
  trigger?: FloatingTriggerProp;
  /** Position next to the trigger; flips when it does not fit. @default 'top' */
  placement?: Placement;
  /** Show the arrow. @default true */
  arrow?: boolean;
  /** Show delay (seconds). @default 0.1 */
  mouseEnterDelay?: number;
  /** Hide delay (seconds). @default 0.1 */
  mouseLeaveDelay?: number;
  /** Never open. @default false */
  disabled?: boolean;
  /** Role of the popup element. @default 'tooltip' */
  role?: string;
  /** false: the popup only repeats the trigger's name, so it is not linked as its description. @default true */
  describes?: boolean;
  /** Popup content; empty = not shown */
  popup?: ReactNode;
  /** Class of the popup element */
  panelClassName?: string;
  /** Style of the popup element */
  panelStyle?: CSSProperties;
  /** Class of the arrow */
  arrowClassName?: string;
  /** Extra attributes for the popup element; its id replaces the generated one */
  panelAttrs?: FloatingPanelAttrs;
  /** data-slot and style of the arrow */
  arrowAttrs?: FloatingArrowAttrs;
  /** Class of the box around popup. @default 'relative' */
  contentClassName?: string;
  /** z-index of the popup. @default 1070 */
  zIndex?: number;
  /** Move focus to the first button of the popup when it opens. @default false */
  autoFocusPanel?: boolean;
  /** Role used instead of `role` while the open panel holds something focusable (Popover: 'dialog') */
  interactiveRole?: string;
  /**
   * Popover keyboard handling: a click on the trigger moves focus to the first focusable element of the panel,
   * Tab moves between the trigger and the panel, and focus inside the panel goes back to the trigger when it
   * closes. Warns in development when a hover-only panel holds focusable content. @default false
   */
  keyboardPanel?: boolean;
  /**
   * Popconfirm: when the trigger is removed while it (or the panel) holds focus, e.g. its table row was deleted,
   * focus moves to this element, else to the nearest element after (or before) the trigger. @default false
   */
  focusFallback?: boolean | (() => HTMLElement | null | undefined);
  /** The trigger */
  children?: ReactNode;
}

/** Whether an element has left the window, or a scroll box around it, completely. */
function scrolledAway(el: Element, rect: DOMRect): boolean {
  if (!rect.width && !rect.height) return false; // nothing measured (no layout)
  const outside = (top: number, left: number, bottom: number, right: number) => rect.bottom <= top || rect.top >= bottom || rect.right <= left || rect.left >= right;
  if (outside(0, 0, window.innerHeight, window.innerWidth)) return true;
  for (let box: Element | null = el; box && box !== document.body; box = box.parentElement) {
    const { overflowX, overflowY, position } = getComputedStyle(box);
    if (box !== el && /auto|scroll|hidden|clip/.test(overflowX + overflowY)) {
      const b = box.getBoundingClientRect();
      if (outside(b.top, b.left, b.bottom, b.right)) return true;
    }
    if (position === 'fixed') return false; // the boxes further out do not clip it
  }
  return false;
}

/** Elements that take keyboard focus (enabled, not taken out of the Tab order). */
const FOCUSABLE_ENABLED =
  'button:not(:disabled), a[href], input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [contenteditable=""], [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

/**
 * Shared engine for Tooltip, Popover, and Popconfirm: trigger handling, positioning, and the arrow.
 * Not exported from '@/components'; use the three components instead.
 *
 * trigger: 'hover' (also opens on keyboard focus), 'focus', or 'click' (single value or array).
 * panelAttrs: extra attributes for the popup element (data-slot, id, data-*); its `id` replaces the generated one.
 * arrowAttrs: { 'data-slot', style } for the arrow. contentClassName: class of the box around `popup`.
 */
export function FloatingTrigger({
  open: openProp,
  onOpenChange,
  trigger = 'hover',
  placement = 'top',
  arrow = true,
  mouseEnterDelay = 0.1,
  mouseLeaveDelay = 0.1,
  disabled = false,
  role = 'tooltip',
  describes = true,
  popup,
  panelClassName,
  panelStyle,
  arrowClassName,
  panelAttrs,
  arrowAttrs,
  contentClassName = 'relative',
  zIndex = 1070,
  autoFocusPanel = false,
  interactiveRole,
  keyboardPanel = false,
  focusFallback = false,
  children,
}: FloatingTriggerProps) {
  const [innerOpen, setInnerOpen] = useState(false);
  const open = !disabled && (openProp ?? innerOpen) && popup !== null && popup !== undefined && popup !== '';
  const [pos, setPos] = useState<PopupPosition | null>(null);
  const [away, setAway] = useState(false); // the trigger is scrolled out of view
  const triggerRef = useRef<HTMLSpanElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const overPanel = useRef(false); // pointer is over the panel
  const genId = useId();
  const id = panelAttrs?.id ?? genId;
  const triggers: FloatingTriggerType[] = ([] as FloatingTriggerType[]).concat(trigger);
  // the open panel holds something focusable (kept after closing, so the trigger keeps announcing a dialog)
  const [interactive, setInteractive] = useState(false);
  const panelRole = interactive && interactiveRole ? interactiveRole : role;
  const via = useRef(''); // what opened the panel: 'click' moves focus inside (keyboardPanel)
  const focusInside = useRef(false); // focus was inside the panel (it may be gone when the panel unmounts)
  const openRef = useRef(open);
  openRef.current = open;

  // An element child is wrapped in a box-less span (display: contents), so a full-width Input or
  // <Button block> keeps its width. A disabled child needs a real box instead: disabled buttons
  // swallow mouse events, so the wrapper has to receive them (a Tooltip on a disabled button).
  const childDisabled = isValidElement<{ disabled?: unknown }>(children) && !!children.props.disabled;
  const boxless = isValidElement(children) && !childDisabled;
  const anchor = (): Element | null => (boxless ? triggerRef.current?.firstElementChild : null) ?? triggerRef.current;
  // A tooltip on a disabled element that cannot take focus (a native disabled button): the wrapper takes
  // the Tab stop and the description instead, so keyboard and screen reader users get the hint too.
  // A child that stays focusable while disabled (aria-disabled, Button disabledReason) keeps its own.
  const tooltip = role === 'tooltip' && !interactiveRole;
  const [wrapStop, setWrapStop] = useState(tooltip && childDisabled);
  useLayoutEffect(() => {
    setWrapStop(tooltip && childDisabled && !triggerRef.current?.querySelector(FOCUSABLE_ENABLED));
  }, [tooltip, childDisabled]);

  const setOpen = useCallback(
    (next: boolean) => {
      clearTimeout(timer.current);
      if (openProp === undefined) setInnerOpen(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange]
  );
  const later = (next: boolean, seconds: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(next), seconds * 1000);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  // Development: a hover / focus tooltip around nothing that takes focus is mouse-only.
  useEffect(() => {
    const wrapper = triggerRef.current;
    if (!tooltip || openProp !== undefined || !wrapper || !(triggers.includes('hover') || triggers.includes('focus'))) return;
    // a part of a slider (a star of Rate) is no Tab stop of its own: the slider takes the focus and says its value
    if (!wrapStop && !wrapper.querySelector(FOCUSABLE_ENABLED) && !wrapper.closest('[role="slider"]')) warnTooltipTrigger();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Position once the panel has a size, and follow the trigger on scroll / resize.
  useLayoutEffect(() => {
    if (!open) {
      setAway(false);
      setPos(null);
      return;
    }
    const panel = panelRef.current;
    const update = () => {
      const target = anchor();
      const rect = target?.getBoundingClientRect();
      // a panel that holds the focus stays, so nobody types into something invisible
      setAway(!!target && !!rect && !panel?.contains(document.activeElement) && scrolledAway(target, rect));
      if (rect && panel) setPos(computePosition(rect, panel.offsetWidth, panel.offsetHeight, placement, arrow ? 10 : 6, true));
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    // content that changes size (async content, a loading button) keeps the panel placed correctly
    const ro = new ResizeObserver(update);
    if (panel) ro.observe(panel);
    if (autoFocusPanel) requestAnimationFrame(() => panel?.querySelector('button')?.focus());
    focusInside.current = false;
    if (keyboardPanel) {
      const first = firstPanelFocusable(panel);
      setInteractive(!!first);
      if (first && !triggers.includes('click')) warnHoverInteractive();
      // opened by a click (or Enter / Space on the trigger): focus moves in once the panel is placed and visible
      if (first && via.current === 'click') requestAnimationFrame(() => panel?.isConnected && firstPanelFocusable(panel)?.focus({ preventScroll: true }));
    }
    via.current = '';
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
      overPanel.current = false; // no mouseleave when the panel disappears under the pointer
      // the panel moved focus inside (Popconfirm): give it back to the trigger when it closes
      const active = document.activeElement;
      const lost = active === document.body || active === null;
      if ((autoFocusPanel || keyboardPanel) && (panel?.contains(active) || (lost && (autoFocusPanel || focusInside.current))) && (autoFocusPanel || !openRef.current)) {
        const FOCUSABLE = 'button, a[href], input, [tabindex]';
        const target = anchor();
        (target?.matches(FOCUSABLE) ? (target as HTMLElement) : target?.querySelector<HTMLElement>(FOCUSABLE))?.focus({ preventScroll: true });
      }
    };
  }, [open, placement, arrow, autoFocusPanel, keyboardPanel]); // eslint-disable-line react-hooks/exhaustive-deps

  // focusFallback: the trigger is removed while it or the panel holds focus (its row was deleted). This cleanup
  // runs before React takes the nodes out of the page, so the neighbours can still be found.
  const fallbackRef = useRef(focusFallback);
  fallbackRef.current = focusFallback;
  useLayoutEffect(
    () => () => {
      const fallback = fallbackRef.current;
      const wrapper = triggerRef.current;
      if (!fallback || !wrapper || typeof document === 'undefined') return;
      const active = document.activeElement;
      if (!active || !(wrapper.contains(active) || panelRef.current?.contains(active))) return;
      const candidates = focusFallbacks(wrapper, panelRef.current);
      setTimeout(() => restoreFocus(candidates, typeof fallback === 'function' ? fallback() : null));
    },
    []
  );

  // Any trigger: close on Escape (only this popup, not a Modal around it).
  useEscapeLayer(open, () => setOpen(false));

  // Click trigger: close on outside click.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) =>
      triggers.includes('click') &&
      !triggerRef.current?.contains(e.target as Node | null) &&
      !panelRef.current?.contains(e.target as Node | null) &&
      !inNestedPopup(e.target, panelRef.current) && // e.g. picking from a Select list inside the panel
      setOpen(false);
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open, setOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Click popover: Tab out of the trigger and the panel closes it (hover / focus ones close on blur, below).
  useEffect(() => {
    if (!open || !keyboardPanel || !triggers.includes('click')) return;
    return watchTabOut(panelRef.current, () => [triggerRef.current, panelRef.current], () => setOpen(false));
  }, [open, keyboardPanel, setOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  // A disabled child (e.g. <Button disabled>) must not open a click popup such as Popconfirm.
  // Hover still works, so a Tooltip can explain why the button is disabled.
  const toggle = () => {
    if (disabled || triggerRef.current?.firstElementChild?.matches(':disabled, [aria-disabled="true"]')) return;
    via.current = open ? '' : 'click';
    setOpen(!open);
  };

  const hover = triggers.includes('hover');
  const focus = hover || triggers.includes('focus');
  const closeOnBlur = focus && !triggers.includes('click');
  // Focus left the trigger or the panel: close, unless it went into the other one, or the pointer is
  // on the panel (pressing a link / button / input inside it blurs the trigger first).
  const onBlurClose = (e: FocusEvent<HTMLElement>) => {
    const to = e.relatedTarget;
    if (triggerRef.current?.contains(to) || panelRef.current?.contains(to) || overPanel.current) return;
    setOpen(false);
  };
  // The pointer left: close, unless keyboard focus still holds it open (the blur closes it then).
  const onLeave = () => {
    if (closeOnBlur && keyboardFocusWithin(triggerRef.current, panelRef.current)) clearTimeout(timer.current);
    else later(false, mouseLeaveDelay);
  };
  const arrowProps = arrowStyle(pos);
  // The trigger's own focusable part (focus goes back to it from the panel).
  const triggerFocusable = (): HTMLElement | null => {
    const target = anchor();
    if (wrapStop) return triggerRef.current;
    return target?.matches('button, a[href], input, select, textarea, [tabindex]') ? (target as HTMLElement) : (target?.querySelector<HTMLElement>('button, a[href], input, select, textarea, [tabindex]') ?? null);
  };
  // keyboardPanel: Tab reaches the panel at the end of <body> as if it sat right after the trigger.
  const onTriggerKey = keyboardPanel && open ? (e: KeyboardEvent<HTMLElement>) => tabIntoPanel(e, panelRef.current) : undefined;
  const onPanelKey = keyboardPanel ? (e: KeyboardEvent<HTMLElement>) => tabOutOfPanel(e, panelRef.current, triggerRef.current, triggerFocusable()) : undefined;

  // Link the popup to the trigger element for screen readers, keeping the element's own descriptions.
  let child = children;
  if (isValidElement<Record<string, unknown>>(children) && panelRole === 'tooltip') {
    const own = typeof children.props['aria-describedby'] === 'string' ? (children.props['aria-describedby'] as string) : undefined;
    const ids = [own, open && !wrapStop && describes ? id : undefined].filter(Boolean).join(' ') || undefined;
    if (ids !== own) child = cloneElement(children as ReactElement<Record<string, unknown>>, { 'aria-describedby': ids });
  } else if (isValidElement<Record<string, unknown>>(children) && panelRole !== 'tooltip' && children.props['aria-expanded'] === undefined && children.props['aria-haspopup'] === undefined) {
    // A dialog panel: the trigger says it opens one, whether it is open, and (while open) which element it is.
    // A trigger with its own aria-expanded / aria-haspopup keeps them.
    child = cloneElement(children as ReactElement<Record<string, unknown>>, { 'aria-haspopup': 'dialog', 'aria-expanded': open, 'aria-controls': open ? id : undefined });
  }

  return (
    <>
      <span
        ref={triggerRef}
        className={boxless ? 'contents' : wrapStop ? TOOLTIP_DISABLED_WRAP : 'inline-flex [&>*:disabled]:pointer-events-none'}
        tabIndex={wrapStop ? 0 : undefined}
        aria-describedby={wrapStop && open ? id : undefined}
        onMouseEnter={hover ? () => later(true, mouseEnterDelay) : undefined}
        onMouseLeave={hover ? onLeave : undefined}
        onFocus={focus ? () => setOpen(true) : undefined}
        onBlur={closeOnBlur ? onBlurClose : undefined}
        onClick={triggers.includes('click') ? toggle : undefined}
        onKeyDown={onTriggerKey}
      >
        {child}
      </span>
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            data-popup
            {...panelAttrs}
            ref={panelRef}
            id={id}
            role={panelRole}
            onKeyDown={onPanelKey}
            onFocus={() => (focusInside.current = true)}
            onMouseEnter={() => {
              overPanel.current = true;
              if (hover) clearTimeout(timer.current);
            }}
            onMouseLeave={() => {
              overPanel.current = false;
              if (hover) onLeave();
            }}
            onBlur={closeOnBlur ? onBlurClose : undefined}
            style={{ position: 'fixed', top: pos?.top ?? -9999, left: pos?.left ?? -9999, zIndex, ...panelStyle }}
            className={cx('transition-opacity duration-100 starting:opacity-0', (!pos || away) && 'invisible', panelClassName)}
          >
            {arrow && (
              <span
                aria-hidden="true"
                data-slot={arrowAttrs?.['data-slot']}
                style={{ ...arrowProps.style, ...(panelStyle?.background ? { background: panelStyle.background } : {}), ...arrowAttrs?.style }}
                className={cx(arrowProps.className, arrowClassName)}
              />
            )}
            <div className={contentClassName}>{popup}</div>
          </div>,
          document.body
        )}
    </>
  );
}

/** Other names for className / style of a floating bubble. */
export interface BubbleAliasProps {
  /** Other name for className: styles the bubble (so does classNames.popup) */
  popupClassName?: string;
  /** Other name for style: styles the bubble (so does styles.popup) */
  popupStyle?: CSSProperties;
}

/** Parts of a Popover (classNames / styles keys; data-slot="popover-<part>"); popup = root. */
export type PopoverPart = 'root' | 'arrow' | 'title' | 'content' | 'popup';

export interface PopoverProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'content' | 'className' | 'style' | 'children'>,
    PartProps<PopoverPart>,
    BubbleAliasProps {
  /** Title */
  title?: ReactNode;
  /** Content */
  content?: ReactNode;
  /** How it opens. @default 'hover' */
  trigger?: FloatingTriggerProp;
  /** 12 positions; flips when it does not fit. @default 'top' */
  placement?: Placement;
  /** Open state (controlled) */
  open?: boolean;
  /** Called when the popover opens or closes */
  onOpenChange?: (open: boolean) => void;
  /** Show the arrow. @default true */
  arrow?: boolean;
  /** Show delay (seconds). @default 0.1 */
  mouseEnterDelay?: number;
  /** Hide delay (seconds). @default 0.1 */
  mouseLeaveDelay?: number;
  /** The trigger element */
  children?: ReactNode;
}

/**
 * className / style / classNames / styles for a floating bubble. The bubble is the component's own
 * box (its root); `classNames.popup` / `popupClassName` (and the style versions) are other names for it.
 */
export function bubbleSlots<P extends string>(
  name: string,
  { className, style, classNames, styles, popupClassName, popupStyle }: PartProps<P | 'root' | 'popup'> & BubbleAliasProps
): Slot<P | 'root' | 'popup'> {
  const aliasCls = classNames?.popup || popupClassName;
  const aliasSty = styles?.popup || popupStyle;
  const partClassNames: PartClassNames<string> | undefined = aliasCls ? { ...classNames, root: tw(classNames?.root, classNames?.popup, popupClassName) } : classNames;
  const partStyles: PartStyles<string> | undefined = aliasSty ? { ...styles, root: { ...styles?.root, ...styles?.popup, ...popupStyle } } : styles;
  return slots<P | 'root' | 'popup'>(name, { className, style, classNames: partClassNames, styles: partStyles });
}

/** Props for FloatingTrigger from a bubble's slot helper: the root on the popup element, plus the arrow. */
export function bubbleProps<P extends string>(
  slot: Slot<P | 'root' | 'arrow'>,
  rootBase: string,
  arrowBase: string,
  rest: HTMLAttributes<HTMLDivElement>,
  rootStyle?: CSSProperties
): Pick<FloatingTriggerProps, 'panelClassName' | 'panelStyle' | 'panelAttrs' | 'arrowClassName' | 'arrowAttrs'> {
  const root = slot('root', rootBase, rootStyle);
  const arrow = slot('arrow', arrowBase);
  return {
    panelClassName: root.className,
    panelStyle: root.style,
    panelAttrs: { ...rest, 'data-slot': root['data-slot'] },
    arrowClassName: arrow.className,
    arrowAttrs: { 'data-slot': arrow['data-slot'], style: arrow.style },
  };
}

/**
 * Card-like bubble with a title and content.
 * A click popover (or one holding something focusable) is a dialog named by its title: the trigger gets
 * aria-haspopup / aria-expanded / aria-controls, a click moves focus inside, closing gives it back, and Tab
 * reaches the panel. Text-only hover / focus popovers are tooltips that describe the trigger.
 *
 * @param {React.ReactNode} title
 * @param {React.ReactNode} content
 * @param {'hover'|'focus'|'click'|string[]} trigger
 * @param {string} placement      top, topLeft, topRight, bottom..., left, leftTop, leftBottom, right...
 * @param {boolean} open / onOpenChange
 * @param {boolean} arrow
 * @param {object} classNames / styles   class / style per part: root (the bubble), arrow, title, content
 *                                       (parts carry data-slot="popover-<part>"); popup = root
 * Defaults for every Popover can come from <ConfigProvider components={{ Popover: {...} }}>.
 */
export default function Popover(props: PopoverProps) {
  const {
    title,
    content,
    trigger = 'hover',
    placement = 'top',
    open,
    onOpenChange,
    arrow = true,
    mouseEnterDelay,
    mouseLeaveDelay,
    className,
    style,
    classNames,
    styles,
    popupClassName,
    popupStyle,
    children,
    ...rest // id, aria-*, data-* reach the bubble
  } = useComponentProps('Popover', props);
  const slot = bubbleSlots('popover', { className, style, classNames, styles, popupClassName, popupStyle });
  const titleId = `${useId()}-title`;
  const popup =
    title || content ? (
      <>
        {/* the title gets its own header row with a line under it */}
        {title && (
          <div id={titleId} {...slot('title', popoverTitleClass(!!content))}>
            {title}
          </div>
        )}
        {content && <div {...slot('content', POPOVER_PARTS.content)}>{content}</div>}
      </>
    ) : null;

  return (
    <FloatingTrigger
      trigger={trigger}
      placement={placement}
      open={open}
      onOpenChange={onOpenChange}
      arrow={arrow}
      mouseEnterDelay={mouseEnterDelay}
      mouseLeaveDelay={mouseLeaveDelay}
      // a click popover is a dialog (named by its title); a hover / focus one is a tooltip that describes the
      // trigger, and turns into a dialog once it holds something focusable (reachable with Tab)
      role={([] as FloatingTriggerType[]).concat(trigger).includes('click') ? 'dialog' : 'tooltip'}
      interactiveRole="dialog"
      keyboardPanel
      zIndex={POPOVER_Z_INDEX}
      popup={popup}
      contentClassName={POPOVER_PARTS.box}
      {...bubbleProps(slot, POPOVER_PARTS.root, POPOVER_PARTS.arrow, {
        ...(title && !rest['aria-label'] ? { 'aria-labelledby': titleId } : {}),
        ...rest,
      })}
    >
      {children}
    </FloatingTrigger>
  );
}
