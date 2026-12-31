import { FloatingTrigger, bubbleProps, bubbleSlots } from '../Popover/Popover.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { TOOLTIP_PARTS, tooltipLook } from '@klaveriuzent/essential-ui-core/recipes/tooltip.js';
import type { BubbleAliasProps, FloatingTriggerProp, Placement } from '../Popover/Popover.tsx';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import { isValidElement } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';

/** Theme color names a Tooltip takes besides any CSS color. */
export type TooltipPresetColor = 'primary' | 'success' | 'danger' | 'warning' | 'info' | 'secondary';

/** Parts of a Tooltip (classNames / styles keys; data-slot="tooltip-<part>"); popup = root. */
export type TooltipPart = 'root' | 'arrow' | 'popup';

export interface TooltipProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'color' | 'className' | 'style' | 'children'>,
    PartProps<TooltipPart>,
    BubbleAliasProps {
  /** Hint content; empty = not shown */
  title?: ReactNode;
  /** 12 positions; flips when it does not fit. @default 'top' */
  placement?: Placement;
  /** How it opens (hover also opens on keyboard focus). @default 'hover' */
  trigger?: FloatingTriggerProp;
  /** Open state (controlled) */
  open?: boolean;
  /** Called when the tooltip opens or closes */
  onOpenChange?: (open: boolean) => void;
  /** Theme color name or any CSS color; a light hex color gets dark text */
  color?: TooltipPresetColor | (string & {});
  /** Show the arrow. @default true */
  arrow?: boolean;
  /** Show delay (seconds). @default 0.1 */
  mouseEnterDelay?: number;
  /** Hide delay (seconds). @default 0.1 */
  mouseLeaveDelay?: number;
  /** The element the hint belongs to */
  children?: ReactNode;
}

/**
 * Small dark hint shown on hover / keyboard focus.
 * Around a disabled element that cannot take focus, the wrapper takes the Tab stop and the description,
 * so the reason reaches keyboard and screen reader users. Wrapping nothing focusable warns in development.
 *
 * @param {React.ReactNode} title          the hint; empty = no tooltip
 * @param {string} placement               top (default), topLeft, topRight, bottom..., left, leftTop, leftBottom, right...
 * @param {'hover'|'focus'|'click'|string[]} trigger
 * @param {boolean} open / onOpenChange    controlled
 * @param {string} color                   theme color name or any CSS color
 * @param {boolean} arrow
 * @param {number} mouseEnterDelay / mouseLeaveDelay   seconds
 * @param {object} classNames / styles     class / style per part: root (the bubble), arrow
 *                                         (parts carry data-slot="tooltip-<part>"); popup = root
 * @param {string} popupClassName / {object} popupStyle   same as className / style
 * Defaults for every Tooltip can come from <ConfigProvider components={{ Tooltip: {...} }}>.
 */
export default function Tooltip(props: TooltipProps) {
  const {
    title,
    placement = 'top',
    trigger = 'hover',
    open,
    onOpenChange,
    color,
    arrow = true,
    mouseEnterDelay = 0.1,
    mouseLeaveDelay = 0.1,
    className,
    style,
    classNames,
    styles,
    popupClassName,
    popupStyle,
    children,
    ...rest // id, aria-*, data-* reach the bubble
  } = useComponentProps('Tooltip', props);
  const slot = bubbleSlots('tooltip', { className, style, classNames, styles, popupClassName, popupStyle });
  // shared look: preset colors, and dark or white text by the brightness of a custom color
  const look = tooltipLook(color);
  const background = look.background;
  return (
    <FloatingTrigger
      trigger={trigger}
      placement={placement}
      open={open}
      onOpenChange={onOpenChange}
      arrow={arrow}
      mouseEnterDelay={mouseEnterDelay}
      mouseLeaveDelay={mouseLeaveDelay}
      role="tooltip"
      // the hint of an icon button is often its name too: not read a second time
      describes={!(typeof title === 'string' && isValidElement<{ 'aria-label'?: string }>(children) && children.props['aria-label'] === title)}
      zIndex={1070}
      popup={title}
      {...bubbleProps(
        slot,
        look.className,
        // the arrow takes the bubble's color, also one set through classNames / styles
        TOOLTIP_PARTS.arrow,
        rest,
        background ? { background } : undefined
      )}
    >
      {children}
    </FloatingTrigger>
  );
}
