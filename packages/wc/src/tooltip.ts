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
 * A disabled child still shows the hint on hover (it gets a box that receives the pointer).
 * Events: open-change (detail { open }) whenever it asks to open or close; without `open` the
 * element follows itself.
 */
import { TOOLTIP_PARTS, TOOLTIP_Z_INDEX, tooltipLook } from '@klaveriuzent/essential-ui-core/recipes/tooltip.js';
import { arrowStyle, computePosition } from '@klaveriuzent/essential-ui-core/floating.js';
import type { PopupPosition } from '@klaveriuzent/essential-ui-core/floating.js';
import { escapeLayer, inNestedPopup } from '@klaveriuzent/essential-ui-core/overlay.js';
import { themeVars } from '@klaveriuzent/essential-ui-core/theme.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { EuiElement } from './base.ts';
import type { ElementProps, EventDefs, OpenChangeDetail, PropDefs } from './base.ts';
import type { EuiOwned } from './config.ts';
import { h, setAttrs } from './dom.ts';
import { place } from './portal.ts';

/** How a tooltip opens. */
export type TooltipTrigger = 'hover' | 'focus' | 'click';

const PLACEMENT = "'top' | 'topLeft' | 'topRight' | 'bottom' | 'bottomLeft' | 'bottomRight' | 'left' | 'leftTop' | 'leftBottom' | 'right' | 'rightTop' | 'rightBottom'";
const FOCUSABLE = 'button, a[href], input, select, textarea, [tabindex]';

let uid = 0;

export class EuiTooltip extends EuiElement {
  static override part = 'tooltip';
  static override preset = 'Tooltip';
  static override events = {
    'open-change': "import('./base.js').OpenChangeDetail",
  } satisfies EventDefs;
  static override props = {
    title: { type: 'string', consume: true },
    placement: { type: 'string', default: 'top', tsType: PLACEMENT },
    trigger: { type: 'json', default: 'hover', tsType: "import('./tooltip.js').TooltipTrigger | import('./tooltip.js').TooltipTrigger[]" },
    open: { type: 'boolean' },
    color: { type: 'string' },
    arrow: { type: 'boolean', default: true },
    mouseEnterDelay: { type: 'number', attribute: 'mouse-enter-delay', default: 0.1 },
    mouseLeaveDelay: { type: 'number', attribute: 'mouse-leave-delay', default: 0.1 },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts). title is an HTMLElement member.
  declare placement: 'top' | 'topLeft' | 'topRight' | 'bottom' | 'bottomLeft' | 'bottomRight' | 'left' | 'leftTop' | 'leftBottom' | 'right' | 'rightTop' | 'rightBottom';
  declare trigger: TooltipTrigger | TooltipTrigger[];
  declare open: boolean | undefined;
  declare color: string | undefined;
  declare arrow: boolean;
  declare mouseEnterDelay: number;
  declare mouseLeaveDelay: number;

  // Internal state
  /** the open state when `open` is not given (follows every request) */
  declare _inner: boolean;
  declare _timer: ReturnType<typeof setTimeout> | undefined;
  /** the pointer is over the bubble */
  declare _overPanel: boolean;
  declare _id: string;
  declare _pos: PopupPosition | null;
  /** removes the listeners added while open */
  declare _cleanup: (() => void) | null;
  /** the element that carries aria-describedby while open */
  declare _described: Element | null;
  // made on the first render
  declare _trigger: HTMLSpanElement | undefined;
  declare _popup: HTMLDivElement;
  declare _arrowEl: HTMLSpanElement;
  declare _content: HTMLDivElement;
  declare _titleText: Text;

  constructor() {
    super();
    this._inner = false;
    this._overPanel = false;
    this._id = `eui-tooltip-${++uid}`;
    this._pos = null;
    this._cleanup = null;
    this._described = null;
  }

  override render(p: ElementProps<typeof EuiTooltip>): void {
    if (!this._trigger) this._build();
    const trigger = this._trigger as HTMLSpanElement;
    // a disabled child swallows pointer events: the wrapper then needs a box of its own to get them
    const first = this.slotted('default').find((n): n is Element => n.nodeType === 1);
    const childDisabled = !!first && (first.hasAttribute('disabled') || first.matches(':disabled'));
    trigger.className = childDisabled ? 'inline-flex [&>*:disabled]:pointer-events-none' : 'contents';

    const hasTitle = !!p.title || this.hasSlotted('title');
    const open = (p.open ?? this._inner) && hasTitle;
    if (!open) {
      this._close();
      return;
    }
    const popup = this._popup;
    if (popup.parentNode !== document.body) {
      this._pos = null;
      document.body.append(popup);
    }
    this._draw(p);
    if (!this._cleanup) this._listen();
    this._describe();
    this._place();
  }

  override disconnected(): void {
    clearTimeout(this._timer);
    this._inner = false;
    this._close();
  }

  _build(): void {
    const trigger = h('span', {
      on: {
        mouseenter: () => this._hover() && this._later(true, this.prop('mouseEnterDelay')),
        mouseleave: () => this._hover() && this._later(false, this.prop('mouseLeaveDelay')),
        focusin: () => (this._hover() || this._triggers().includes('focus')) && this._setOpen(true),
        focusout: (e) => this._closeOnBlur() && this._blurred(e),
        click: () => this._triggers().includes('click') && this._toggle(),
      },
    });
    this._trigger = trigger;
    this.own(trigger);
    this.slotTarget('default', trigger);

    this._popup = h('div', {
      attrs: { 'data-popup': '', role: 'tooltip', id: this._id },
      on: {
        mouseenter: () => {
          this._overPanel = true;
          if (this._hover()) clearTimeout(this._timer);
        },
        mouseleave: () => {
          this._overPanel = false;
          if (this._hover()) this._later(false, this.prop('mouseLeaveDelay'));
        },
        focusout: (e) => this._closeOnBlur() && this._blurred(e),
      },
    });
    (this._popup as EuiOwned).euiOwner = this;
    this._arrowEl = h('span', { attrs: { 'aria-hidden': 'true' } });
    this._content = h('div', { className: TOOLTIP_PARTS.content });
    this._titleText = document.createTextNode('');
    for (const n of [this._popup, this._arrowEl, this._content, this._titleText]) this.mark(n);
    this.slotTarget('title', this._content);
  }

  /** The bubble's look, content and position (the last one _place() worked out). */
  _draw(p: ElementProps<typeof EuiTooltip>): void {
    const popup = this._popup;
    const part = this.parts(p);
    const look = tooltipLook(p.color);
    const pos = this._pos;
    this.applyPart(
      popup,
      part('root', cx(TOOLTIP_PARTS.popup, !pos && 'invisible', look.className), {
        ...themeVars(this.config.theme ?? {}),
        position: 'fixed',
        top: pos?.top ?? -9999,
        left: pos?.left ?? -9999,
        zIndex: TOOLTIP_Z_INDEX,
        background: look.background,
      })
    );
    setAttrs(popup, { 'data-popup': '', role: 'tooltip', id: this._id });
    if (p.arrow) {
      const a = arrowStyle(pos);
      this.applyPart(this._arrowEl, part('arrow', cx(a.className, TOOLTIP_PARTS.arrow), { ...a.style, background: look.background }));
    }
    place(popup, [p.arrow && this._arrowEl, this._content], [this._arrowEl, this._content]);
    if (!this.hasSlotted('title') && p.title) {
      if (this._titleText.data !== p.title) this._titleText.data = p.title;
      if (this._titleText.parentNode !== this._content) this._content.prepend(this._titleText);
    } else this._titleText.remove();
  }

  /** Puts the bubble next to the wrapped element (flipped when it does not fit). */
  _place(): void {
    const popup = this._popup;
    if (!popup?.isConnected) return;
    const rect = this._anchor().getBoundingClientRect();
    const p = this.props as ElementProps<typeof EuiTooltip>;
    const pos = computePosition(rect, popup.offsetWidth, popup.offsetHeight, p.placement, p.arrow ? 10 : 6);
    const prev = this._pos;
    this._pos = pos;
    if (!prev || prev.top !== pos.top || prev.left !== pos.left || prev.side !== pos.side || prev.arrowX !== pos.arrowX || prev.arrowY !== pos.arrowY) this._draw(p);
  }

  /** The element to point at: the first child with a box (an <eui-*> host takes no room itself). */
  _anchor(): Element {
    const trigger = this._trigger as HTMLSpanElement;
    if (trigger.className !== 'contents') return trigger;
    let el: Element | null = trigger.firstElementChild;
    while (el?.firstElementChild && getComputedStyle(el).display === 'contents') el = el.firstElementChild;
    return el ?? trigger;
  }

  /** Links the wrapped element (its first focusable part) to the bubble for screen readers. */
  _describe(): void {
    const first = (this._trigger as HTMLSpanElement).firstElementChild;
    const target = first?.matches(FOCUSABLE) ? first : (first?.querySelector(FOCUSABLE) ?? first);
    if (this._described && this._described !== target) this._undescribe();
    if (!target) return;
    const ids = (target.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
    if (!ids.includes(this._id)) target.setAttribute('aria-describedby', [...ids, this._id].join(' '));
    this._described = target;
  }

  _undescribe(): void {
    const target = this._described;
    this._described = null;
    if (!target) return;
    const ids = (target.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((x) => x && x !== this._id);
    if (ids.length) target.setAttribute('aria-describedby', ids.join(' '));
    else target.removeAttribute('aria-describedby');
  }

  /** While open: Esc, scroll / resize (follow the element), a press outside (click trigger), size changes. */
  _listen(): void {
    const update = () => this._place();
    const releaseEsc = escapeLayer(() => this._setOpen(false));
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node | null;
      if (!this._triggers().includes('click') || this._trigger?.contains(t) || this._popup.contains(t) || inNestedPopup(t, this._popup)) return;
      this._setOpen(false);
    };
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    document.addEventListener('mousedown', onDown);
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null;
    ro?.observe(this._popup);
    this._cleanup = () => {
      releaseEsc();
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
      document.removeEventListener('mousedown', onDown);
      ro?.disconnect();
    };
  }

  _close(): void {
    this._cleanup?.();
    this._cleanup = null;
    this._overPanel = false; // no mouseleave when the bubble disappears under the pointer
    this._undescribe();
    this._pos = null;
    this._popup?.remove();
  }

  _triggers(): TooltipTrigger[] {
    return ([] as TooltipTrigger[]).concat(this.prop('trigger') ?? 'hover');
  }

  _hover(): boolean {
    return this._triggers().includes('hover');
  }

  _closeOnBlur(): boolean {
    const t = this._triggers();
    return (t.includes('hover') || t.includes('focus')) && !t.includes('click');
  }

  /** Focus left the element or the bubble: close, unless it went into the other one or the pointer is on the bubble. */
  _blurred(e: FocusEvent): void {
    const to = e.relatedTarget as Node | null;
    if (this._trigger?.contains(to) || this._popup?.contains(to) || this._overPanel) return;
    this._setOpen(false);
  }

  _toggle(): void {
    const first = (this._trigger as HTMLSpanElement).firstElementChild;
    // a disabled child does not open a click tooltip
    if (first?.matches(':disabled, [aria-disabled="true"], [disabled]')) return;
    this._setOpen(!(this.prop('open') ?? this._inner));
  }

  _later(next: boolean, seconds: number): void {
    clearTimeout(this._timer);
    this._timer = setTimeout(() => this._setOpen(next), Math.max(0, seconds ?? 0) * 1000);
  }

  _setOpen(next: boolean): void {
    clearTimeout(this._timer);
    const current = this.prop('open') ?? this._inner;
    this._inner = next;
    if (current === next) return;
    this.requestUpdate();
    this.emit('open-change', { open: next } satisfies OpenChangeDetail);
  }
}

EuiTooltip.define('eui-tooltip');
