import { cloneElement, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { arrowStyle, computePosition } from '@klaveriuzent/essential-ui-core/floating.js';
import { POPOVER_PARTS, POPOVER_Z_INDEX, popoverTitleClass } from '@klaveriuzent/essential-ui-core/recipes/popover.js';
import { inNestedPopup, useEscapeLayer } from '../../lib/overlay.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartClassNames, PartProps, PartStyles, Slot } from '../ConfigProvider/componentProps.ts';
import type { CSSProperties, FocusEvent, HTMLAttributes, ReactElement, ReactNode } from 'react';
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
  /** The trigger */
  children?: ReactNode;
}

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
  popup,
  panelClassName,
  panelStyle,
  arrowClassName,
  panelAttrs,
  arrowAttrs,
  contentClassName = 'relative',
  zIndex = 1070,
  autoFocusPanel = false,
  children,
}: FloatingTriggerProps) {
  const [innerOpen, setInnerOpen] = useState(false);
  const open = !disabled && (openProp ?? innerOpen) && popup !== null && popup !== undefined && popup !== '';
  const [pos, setPos] = useState<PopupPosition | null>(null);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const overPanel = useRef(false); // pointer is over the panel
  const genId = useId();
  const id = panelAttrs?.id ?? genId;
  const triggers: FloatingTriggerType[] = ([] as FloatingTriggerType[]).concat(trigger);

  // An element child is wrapped in a box-less span (display: contents), so a full-width Input or
  // <Button block> keeps its width. A disabled child needs a real box instead: disabled buttons
  // swallow mouse events, so the wrapper has to receive them (a Tooltip on a disabled button).
  const childDisabled = isValidElement<{ disabled?: unknown }>(children) && !!children.props.disabled;
  const boxless = isValidElement(children) && !childDisabled;
  const anchor = (): Element | null => (boxless ? triggerRef.current?.firstElementChild : null) ?? triggerRef.current;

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

  // Position once the panel has a size, and follow the trigger on scroll / resize.
  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    const panel = panelRef.current;
    const update = () => {
      const rect = anchor()?.getBoundingClientRect();
      if (rect && panel) setPos(computePosition(rect, panel.offsetWidth, panel.offsetHeight, placement, arrow ? 10 : 6));
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    // content that changes size (async content, a loading button) keeps the panel placed correctly
    const ro = new ResizeObserver(update);
    if (panel) ro.observe(panel);
    if (autoFocusPanel) requestAnimationFrame(() => panel?.querySelector('button')?.focus());
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
      overPanel.current = false; // no mouseleave when the panel disappears under the pointer
      // the panel moved focus inside (Popconfirm): give it back to the trigger when it closes
      const active = document.activeElement;
      if (autoFocusPanel && (panel?.contains(active) || active === document.body || active === null)) {
        const FOCUSABLE = 'button, a[href], input, [tabindex]';
        const target = anchor();
        (target?.matches(FOCUSABLE) ? (target as HTMLElement) : target?.querySelector<HTMLElement>(FOCUSABLE))?.focus({ preventScroll: true });
      }
    };
  }, [open, placement, arrow, autoFocusPanel]); // eslint-disable-line react-hooks/exhaustive-deps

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

  // A disabled child (e.g. <Button disabled>) must not open a click popup such as Popconfirm.
  // Hover still works, so a Tooltip can explain why the button is disabled.
  const toggle = () => {
    if (disabled || triggerRef.current?.firstElementChild?.matches(':disabled, [aria-disabled="true"]')) return;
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
  const arrowProps = arrowStyle(pos);

  // Link the popup to the trigger element for screen readers.
  const child = isValidElement<Record<string, unknown>>(children) && role === 'tooltip' ? cloneElement(children as ReactElement<Record<string, unknown>>, { 'aria-describedby': open ? id : undefined }) : children;

  return (
    <>
      <span
        ref={triggerRef}
        className={boxless ? 'contents' : 'inline-flex [&>*:disabled]:pointer-events-none'}
        onMouseEnter={hover ? () => later(true, mouseEnterDelay) : undefined}
        onMouseLeave={hover ? () => later(false, mouseLeaveDelay) : undefined}
        onFocus={focus ? () => setOpen(true) : undefined}
        onBlur={closeOnBlur ? onBlurClose : undefined}
        onClick={triggers.includes('click') ? toggle : undefined}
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
            role={role}
            onMouseEnter={() => {
              overPanel.current = true;
              if (hover) clearTimeout(timer.current);
            }}
            onMouseLeave={() => {
              overPanel.current = false;
              if (hover) later(false, mouseLeaveDelay);
            }}
            onBlur={closeOnBlur ? onBlurClose : undefined}
            style={{ position: 'fixed', top: pos?.top ?? -9999, left: pos?.left ?? -9999, zIndex, ...panelStyle }}
            className={cx('transition-opacity duration-100 starting:opacity-0', !pos && 'invisible', panelClassName)}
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
  const popup =
    title || content ? (
      <>
        {/* the title gets its own header row with a line under it */}
        {title && <div {...slot('title', popoverTitleClass(!!content))}>{title}</div>}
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
      role="dialog"
      zIndex={POPOVER_Z_INDEX}
      popup={popup}
      contentClassName={POPOVER_PARTS.box}
      {...bubbleProps(slot, POPOVER_PARTS.root, POPOVER_PARTS.arrow, rest)}
    >
      {children}
    </FloatingTrigger>
  );
}
