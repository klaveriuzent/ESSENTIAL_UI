/*
 * <eui-tooltip>: the Tooltip component as a custom element: a small hint shown on hover / keyboard
 * focus of the element it wraps.
 *   <eui-tooltip title="Approve this request"><eui-button type="primary">Approve</eui-button></eui-tooltip>
 *   <eui-tooltip placement="bottomLeft" color="danger" trigger="click">
 *     <span slot="title">Budget <b>92%</b> used</span>
 *     <eui-badge dot><span>Budget</span></eui-badge>
 *   </eui-tooltip>
 *
 * Props: title (consumed attribute, so the browser's own tooltip never shows; or slot="title" for
 * rich content; empty = no tooltip), placement (top (default), topLeft, topRight, bottom, bottomLeft,
 * bottomRight, left, leftTop, leftBottom, right, rightTop, rightBottom; flips to the other side when
 * it does not fit), trigger ('hover' (also opens on keyboard focus) | 'focus' | 'click', or a JSON
 * list of them), open (controlled: when given, it alone decides), color (theme color name or any CSS
 * color), arrow (default true), mouse-enter-delay / mouse-leave-delay (seconds, default 0.1).
 * Slots: default (the element the hint belongs to), slot="title".
 * Parts: root (the bubble; popup is the same part), arrow (data-slot="tooltip", "tooltip-arrow").
 * The host's class / style go to the bubble, as className does in React.
 *
 * The bubble renders into <body> (data-popup, role="tooltip") and takes the theme of the surrounding
 * <eui-config-provider>. While it is open the wrapped element (its first focusable part) gets
 * aria-describedby pointing at it; Esc closes it (only the tooltip, not a dialog around it).
 * A disabled child still shows the hint on hover (it gets a box that receives the pointer); when it
 * cannot take focus, that box takes the Tab stop and the description, so keyboard users get it too.
 * A light hex color gets dark text. Wrapping nothing that takes focus warns in development.
 * Events: open-change (detail { open }) whenever it asks to open or close; without `open` the
 * element follows itself.
 */
import { TOOLTIP_PARTS, TOOLTIP_Z_INDEX, tooltipLook } from '@klaveriuzent/essential-ui-core/recipes/tooltip.js';
import type { ElementProps, EventDefs, PropDefs } from './base.ts';
import { EuiBubble, PLACEMENT_TYPE } from './bubble.ts';
import type { BubblePlacement } from './bubble.ts';

/** How a tooltip opens. */
export type TooltipTrigger = 'hover' | 'focus' | 'click';

export class EuiTooltip extends EuiBubble {
  static override part = 'tooltip';
  static override preset = 'Tooltip';
  static override events = {
    'open-change': "import('./base.js').OpenChangeDetail",
  } satisfies EventDefs;
  static override props = {
    title: { type: 'string', consume: true },
    placement: { type: 'string', default: 'top', tsType: PLACEMENT_TYPE },
    trigger: { type: 'json', default: 'hover', tsType: "import('./tooltip.js').TooltipTrigger | import('./tooltip.js').TooltipTrigger[]" },
    open: { type: 'boolean' },
    color: { type: 'string' },
    arrow: { type: 'boolean', default: true },
    mouseEnterDelay: { type: 'number', attribute: 'mouse-enter-delay', default: 0.1 },
    mouseLeaveDelay: { type: 'number', attribute: 'mouse-leave-delay', default: 0.1 },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts). title is an HTMLElement member.
  declare placement: BubblePlacement;
  declare trigger: TooltipTrigger | TooltipTrigger[];
  declare open: boolean | undefined;
  declare color: string | undefined;
  declare arrow: boolean;
  declare mouseEnterDelay: number;
  declare mouseLeaveDelay: number;

  // Internal state
  declare _titleText: Text;

  override _built(): void {
    this._titleText = this.mark(document.createTextNode(''));
    this.slotTarget('title', this._box);
  }

  override _keyboardHint(): boolean {
    return true;
  }

  override _hasContent(p: ElementProps<typeof EuiTooltip>): boolean {
    return !!p.title || this.hasSlotted('title');
  }

  /** The bubble's look, content and position (the last one the popup worked out). */
  override _draw(p: ElementProps<typeof EuiTooltip>): void {
    const look = tooltipLook(p.color);
    this._frame(p, {
      root: look.className,
      rootStyle: { background: look.background },
      arrow: TOOLTIP_PARTS.arrow,
      arrowStyle: { background: look.background },
      box: TOOLTIP_PARTS.content,
      zIndex: TOOLTIP_Z_INDEX,
    });
    if (!this.hasSlotted('title') && p.title) {
      if (this._titleText.data !== p.title) this._titleText.data = p.title;
      if (this._titleText.parentNode !== this._box) this._box.prepend(this._titleText);
    } else this._titleText.remove();
  }
}

EuiTooltip.define('eui-tooltip');
