/*
 * <eui-popover>: the Popover component as a custom element: a card-like bubble with a title and
 * content, next to the element it wraps.
 *   <eui-popover title="PR-0012" content="Office chairs, 12 units"><eui-button>Details</eui-button></eui-popover>
 *   <eui-popover trigger="click" placement="bottomLeft">
 *     <span slot="title">Vendor</span>
 *     <div slot="content">PT Sinar Maju Abadi <a href="/vendors/12">Open</a></div>
 *     <eui-button>Vendor</eui-button>
 *   </eui-popover>
 *
 * Props: title (consumed attribute, so the browser's own tooltip never shows; or slot="title"),
 * content (text; or slot="content"), trigger ('hover' (also opens on keyboard focus) | 'focus' |
 * 'click' | 'contextMenu', or a JSON list of them), placement (12 names as in eui-tooltip; flips when
 * it does not fit), open (controlled: when given, it alone decides), arrow (default true),
 * mouse-enter-delay / mouse-leave-delay (seconds, default 0.1). No title and no content: nothing shows.
 * Slots: default (the element that opens it), slot="title", slot="content".
 * Parts: root (the bubble; popup is the same part), arrow, title, content (data-slot="popover", ...).
 * The host's class / style go to the bubble, as className does in React.
 *
 * The bubble renders into <body> (data-popup) and takes the theme of the surrounding
 * <eui-config-provider>. Esc closes it (only the popover, also inside a modal); with a click or
 * contextmenu trigger a press outside closes it. Accessibility: with a click / contextmenu trigger and
 * something focusable inside, the bubble is role="dialog" (labelled by its title), the wrapped element
 * gets aria-haspopup / aria-expanded / aria-controls and focus moves to the first focusable element
 * inside on opening; otherwise it is role="tooltip" and linked with aria-describedby. Focus inside it
 * goes back to the wrapped element when it closes.
 * Events: open-change (detail { open }) whenever it asks to open or close; without `open` the element
 * follows itself.
 */
import { POPOVER_PARTS, POPOVER_Z_INDEX, popoverTitleClass } from '@klaveriuzent/essential-ui-core/recipes/popover.js';
import type { ElementProps, EventDefs, PropDefs } from './base.ts';
import { EuiBubble, PLACEMENT_TYPE } from './bubble.ts';
import type { BubblePlacement } from './bubble.ts';
import { h, setAttrs } from './dom.ts';
import { place } from './portal.ts';
import type { PopupTrigger } from './popup.ts';

/** How a popover opens. */
export type PopoverTrigger = PopupTrigger;

export class EuiPopover extends EuiBubble {
  static override part = 'popover';
  static override preset = 'Popover';
  static override events = {
    'open-change': "import('./base.js').OpenChangeDetail",
  } satisfies EventDefs;
  static override props = {
    title: { type: 'string', consume: true },
    content: { type: 'string' },
    placement: { type: 'string', default: 'top', tsType: PLACEMENT_TYPE },
    trigger: { type: 'json', default: 'hover', tsType: "import('./popover.js').PopoverTrigger | import('./popover.js').PopoverTrigger[]" },
    open: { type: 'boolean' },
    arrow: { type: 'boolean', default: true },
    mouseEnterDelay: { type: 'number', attribute: 'mouse-enter-delay', default: 0.1 },
    mouseLeaveDelay: { type: 'number', attribute: 'mouse-leave-delay', default: 0.1 },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts). title is an HTMLElement member.
  declare content: string | undefined;
  declare placement: BubblePlacement;
  declare trigger: PopoverTrigger | PopoverTrigger[];
  declare open: boolean | undefined;
  declare arrow: boolean;
  declare mouseEnterDelay: number;
  declare mouseLeaveDelay: number;

  // made by _built()
  declare _titleEl: HTMLDivElement;
  declare _contentEl: HTMLDivElement;
  declare _titleText: Text;
  declare _contentText: Text;

  override _built(): void {
    this._titleEl = h('div', { attrs: { id: `${this._id}-title` } });
    this._contentEl = h('div');
    this._titleText = document.createTextNode('');
    this._contentText = document.createTextNode('');
    for (const n of [this._titleEl, this._contentEl, this._titleText, this._contentText]) this.mark(n);
    this._box.append(this._titleEl, this._contentEl);
    this.slotTarget('title', this._titleEl);
    this.slotTarget('content', this._contentEl);
  }

  override _hasContent(p: ElementProps<typeof EuiPopover>): boolean {
    return !!p.title || !!p.content || this.hasSlotted('title') || this.hasSlotted('content');
  }

  /** A dialog when a click / right click opens it and it holds something focusable; otherwise a tooltip. */
  override _role(): string {
    const t = this._triggers();
    return (t.includes('click') || t.includes('contextMenu')) && this._focusable() ? 'dialog' : 'tooltip';
  }

  override _opened(): void {
    // elements inside (an <eui-button>) draw their focusable part once they are in the page: after this
    // render. Then the role is known and focus can move in.
    void Promise.resolve().then(() => {
      if (!this._popup.isOpen) return;
      this.requestUpdate();
      const p = this.props as ElementProps<typeof EuiPopover>;
      if (this._role() === 'dialog' && ['click', 'contextmenu'].includes(this._via)) {
        this._link(p, true);
        this._panel.setAttribute('role', 'dialog');
        this._focusable()?.focus({ preventScroll: true });
      }
    });
  }

  /** The bubble, the title row and the content. */
  override _draw(p: ElementProps<typeof EuiPopover>): void {
    const part = this.parts(p);
    const hasTitle = !!p.title || this.hasSlotted('title');
    const hasContent = !!p.content || this.hasSlotted('content');
    place(this._box, [hasTitle && this._titleEl, hasContent && this._contentEl], [this._titleEl, this._contentEl]);
    if (hasTitle) {
      this.applyPart(this._titleEl, part('title', popoverTitleClass(hasContent)));
      setAttrs(this._titleEl, { id: `${this._id}-title` });
      this._text(this._titleEl, this._titleText, this.hasSlotted('title') ? '' : p.title);
    }
    if (hasContent) {
      this.applyPart(this._contentEl, part('content', POPOVER_PARTS.content));
      this._text(this._contentEl, this._contentText, this.hasSlotted('content') ? '' : p.content);
    }
    this._frame(p, { root: POPOVER_PARTS.root, arrow: POPOVER_PARTS.arrow, box: POPOVER_PARTS.box, zIndex: POPOVER_Z_INDEX });
    setAttrs(this._panel, { 'aria-labelledby': hasTitle && this._role() === 'dialog' ? `${this._id}-title` : null });
  }

  /** Shows `value` as the first text of `el` (nothing when empty). */
  _text(el: HTMLElement, node: Text, value: string | undefined): void {
    if (!value) {
      node.remove();
      return;
    }
    if (node.data !== value) node.data = value;
    if (node.parentNode !== el) el.prepend(node);
  }
}

EuiPopover.define('eui-popover');
