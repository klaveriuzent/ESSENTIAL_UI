/*
 * EuiBubble: the shared base of <eui-tooltip>, <eui-popover> and <eui-popconfirm>: a bubble drawn into
 * <body> next to the element it wraps, with an arrow. Not an element of its own.
 *
 * It wraps the default slot in a box-less <span> (display: contents; a real box when the child is
 * disabled, so the pointer still reaches it), opens and closes from the triggers (./popup.ts
 * bindTriggers), places the bubble (./popup.ts Popup: flip, Esc through the shared layer stack, a press
 * outside, nested popups) and links the wrapped element for screen readers:
 *   role="tooltip": aria-describedby on the wrapped element (its first focusable part) while open;
 *   role="dialog" / "alertdialog": aria-haspopup, aria-expanded and (while open) aria-controls.
 * When the bubble closes while focus is inside it, focus goes back to the wrapped element.
 * A subclass whose _keyboardHint() is true (the tooltip): around a disabled element that cannot take
 * focus the wrapper takes the Tab stop and the description; wrapping nothing focusable warns in development.
 *
 * A subclass whose _tabBridge() is true (the popover): Tab on the wrapped element of an open bubble moves into it,
 * and Tab / Shift+Tab out of its last / first element go on after / back to the wrapped element. Tab out of both closes
 * a click / right click bubble (hover and focus ones close on blur).
 *
 * Subclasses declare the props (open, placement, arrow, trigger, mouse-enter-delay, mouse-leave-delay;
 * see tooltip.ts) and implement _hasContent(), _draw() (calling _frame() for the bubble and arrow),
 * and optionally _role(), _built(), _opened(), _escape(), _blocked().
 */
import { arrowStyle } from '@klaveriuzent/essential-ui-core/floating.js';
import { themeVars } from '@klaveriuzent/essential-ui-core/theme.js';
import { TOOLTIP_DISABLED_WRAP, warnTooltipTrigger } from '@klaveriuzent/essential-ui-core/recipes/tooltip.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { tabIntoPanel, tabOutOfPanel, watchTabOut } from '@klaveriuzent/essential-ui-core/Popover/keyboard.js';
import { EuiElement } from './base.ts';
import type { HostProps, OpenChangeDetail } from './base.ts';
import type { EuiOwned } from './config.ts';
import { h, setAttrs } from './dom.ts';
import { place } from './portal.ts';
import { Popup, bindTriggers } from './popup.ts';
import type { PopupTrigger, TriggerHandle } from './popup.ts';

/** Where a bubble shows next to the element; it flips to the other side when it does not fit. */
export type BubblePlacement = 'top' | 'topLeft' | 'topRight' | 'bottom' | 'bottomLeft' | 'bottomRight' | 'left' | 'leftTop' | 'leftBottom' | 'right' | 'rightTop' | 'rightBottom';

/** tsType of a placement prop */
export const PLACEMENT_TYPE = "import('./bubble.js').BubblePlacement";

/** The props every bubble element has. */
export type BubbleProps = HostProps & {
  open?: boolean | undefined;
  placement: BubblePlacement;
  arrow: boolean;
};

/** The look of the bubble for _frame(). */
export interface BubbleFrame {
  /** classes of the bubble (root part) */
  root: string;
  rootStyle?: Record<string, string | number | undefined>;
  /** classes / style of the arrow */
  arrow: string;
  arrowStyle?: Record<string, string | number | undefined>;
  /** classes of the box around the content */
  box: string;
  zIndex: number;
}

/** Focusable elements (the wrapped element's own part; what the bubble may hold). */
export const FOCUSABLE = 'button, a[href], input, select, textarea, [tabindex]';
const FOCUSABLE_INSIDE = 'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';
const FOCUSABLE_ENABLED = `${FOCUSABLE_INSIDE}, [contenteditable=""], [contenteditable="true"]`;

let uid = 0;

export class EuiBubble extends EuiElement {
  /** the open state when `open` is not given (follows every request) */
  declare _inner: boolean;
  declare _id: string;
  /** the event that asked to open (focus moves into a dialog bubble only for a click / key / right click) */
  declare _via: string;
  /** the element that carries the aria-* links */
  declare _linked: Element | null;
  /** the dialog attributes are on it */
  declare _dialog: boolean;
  /** the wrapper holds the Tab stop for a disabled child (see _keyboardHint) */
  declare _stop: boolean;
  /** the development check for a focusable child has run */
  declare _checked: boolean;
  // made on the first render
  declare _trigger: HTMLSpanElement | undefined;
  declare _panel: HTMLDivElement;
  declare _arrowEl: HTMLSpanElement;
  /** the box around the content */
  declare _box: HTMLDivElement;
  declare _popup: Popup;
  declare _trig: TriggerHandle;
  /** stops watching for Tab leaving the open bubble */
  declare _offTab: (() => void) | undefined;

  constructor() {
    super();
    this._inner = false;
    this._id = `eui-${(this.constructor as typeof EuiElement).part}-${++uid}`;
    this._via = '';
    this._linked = null;
    this._dialog = false;
    this._stop = false;
    this._checked = false;
  }

  // ---------- for subclasses

  /** The triggers in use. Default: the `trigger` prop ('hover' when not given). */
  _triggers(): PopupTrigger[] {
    return ([] as PopupTrigger[]).concat((this.prop('trigger') as PopupTrigger | PopupTrigger[] | undefined) ?? 'hover');
  }

  /** True when there is something to show. */
  _hasContent(_p: BubbleProps): boolean {
    return false;
  }

  /** Draws the bubble (call _frame()) and its content; the position is this._popup.pos. */
  _draw(_p: BubbleProps): void {}

  /** role of the bubble. */
  _role(_p: BubbleProps): string {
    return 'tooltip';
  }

  /** Makes the content parts (once, after the bubble's own parts). */
  _built(): void {}

  /** The bubble has just opened and been placed. */
  _opened(): void {}

  /** Esc while the bubble is the top layer. */
  _escape(_e: KeyboardEvent): void {
    this._setOpen(false);
  }

  /** True: a disabled child that cannot take focus gets a focusable wrapper, and no focusable child warns. */
  _keyboardHint(): boolean {
    return false;
  }

  /** True: Tab reaches the open bubble from the wrapped element and leaves it in page order (see the top of this file). */
  _tabBridge(): boolean {
    return false;
  }

  /** True: a click / right click does not open it. Default: the wrapped element is disabled. */
  _blocked(): boolean {
    const first = this._trigger?.firstElementChild;
    return !!first?.matches(':disabled, [aria-disabled="true"], [disabled]');
  }

  // ---------- rendering

  override render(p: BubbleProps): void {
    if (!this._trigger) this._build();
    const trigger = this._trigger as HTMLSpanElement;
    // a disabled child swallows pointer events: the wrapper then needs a box of its own to get them
    const first = this.slotted('default').find((n): n is Element => n.nodeType === 1);
    const childDisabled = !!first && (first.hasAttribute('disabled') || first.matches(':disabled'));
    // a disabled child that cannot take focus (no disabled-reason): the wrapper takes the Tab stop instead
    const stop = childDisabled && this._keyboardHint() && !first.hasAttribute('disabled-reason') && !trigger.querySelector(FOCUSABLE_ENABLED);
    this._stop = stop;
    trigger.className = childDisabled ? (stop ? TOOLTIP_DISABLED_WRAP : 'inline-flex [&>*:disabled]:pointer-events-none') : 'contents';
    if (stop) trigger.tabIndex = 0;
    else trigger.removeAttribute('tabindex');
    if (!this._checked && this._keyboardHint()) {
      this._checked = true;
      // after the children have drawn their own parts (an <eui-button> makes its <button>)
      setTimeout(() => {
        const t = this._triggers();
        if (!this.isConnected || this.prop('open') !== undefined || !(t.includes('hover') || t.includes('focus'))) return;
        if (!this._stop && !trigger.querySelector(FOCUSABLE_ENABLED)) warnTooltipTrigger();
      });
    }

    const open = (p.open ?? this._inner) && this._hasContent(p);
    if (!open) {
      this._hide();
      this._link(p, false);
      return;
    }
    const opening = !this._popup.isOpen;
    this._popup.open();
    this._draw(p);
    this._link(p, true);
    this._popup.update();
    if (opening) {
      if (this._tabBridge()) {
        this._offTab?.();
        this._offTab = watchTabOut(this._panel, () => [trigger, this._panel], () => {
          const t = this._triggers();
          if (t.includes('click') || t.includes('contextMenu')) this._setOpen(false);
        });
      }
      this._opened();
    }
  }

  override disconnected(): void {
    this._trig?.reset();
    this._inner = false;
    this._hide();
    this._unlink();
  }

  _build(): void {
    const trigger = h('span');
    this._trigger = trigger;
    this.own(trigger);
    this.slotTarget('default', trigger);
    const panel = h('div', { attrs: { 'data-popup': '', id: this._id } });
    (panel as EuiOwned).euiOwner = this;
    this._panel = panel;
    this._arrowEl = h('span', { attrs: { 'aria-hidden': 'true' } });
    this._box = h('div');
    for (const n of [panel, this._arrowEl, this._box]) this.mark(n);
    this._popup = new Popup({
      panel,
      anchor: () => this._anchor(),
      placement: () => this.prop('placement') as string,
      gap: () => (this.prop('arrow') ? 10 : 6),
      turn: true,
      onPosition: () => this._draw(this.props as BubbleProps),
      onEscape: (e) => this._escape(e),
      onOutside: () => (this._triggers().includes('click') || this._triggers().includes('contextMenu')) && this._setOpen(false),
      inside: () => [this._trigger],
    });
    this._trig = bindTriggers({
      trigger,
      panel,
      triggers: () => this._triggers(),
      delays: () => [this.prop('mouseEnterDelay') as number, this.prop('mouseLeaveDelay') as number],
      isOpen: () => !!((this.prop('open') as boolean | undefined) ?? this._inner),
      setOpen: (next, e) => this._setOpen(next, e),
      blocked: () => this._blocked(),
    });
    // the bubble sits at the end of <body>: Tab from the wrapped element would never reach it
    trigger.addEventListener('keydown', (e) => this._tabBridge() && this._popup.isOpen && tabIntoPanel(e, this._box));
    panel.addEventListener('keydown', (e) => this._tabBridge() && tabOutOfPanel(e, panel, trigger, this._target() as HTMLElement | null));
    this._built();
  }

  /** The bubble, its arrow and the content box: look, position, role. Content goes into this._box. */
  _frame(p: BubbleProps, look: BubbleFrame): void {
    const panel = this._panel;
    const part = this.parts(p);
    const pos = this._popup.pos;
    this.applyPart(
      panel,
      part('root', cx('transition-opacity duration-100 starting:opacity-0', !pos && 'invisible', look.root), {
        ...themeVars(this.config.theme ?? {}),
        position: 'fixed',
        top: pos?.top ?? -9999,
        left: pos?.left ?? -9999,
        zIndex: look.zIndex,
        ...look.rootStyle,
      })
    );
    setAttrs(panel, { 'data-popup': '', role: this._role(p), id: this._id });
    if (p.arrow) {
      const a = arrowStyle(pos);
      this.applyPart(this._arrowEl, part('arrow', cx(a.className, look.arrow), { ...a.style, ...look.arrowStyle }));
    }
    if (this._box.className !== look.box) this._box.className = look.box;
    place(panel, [p.arrow && this._arrowEl, this._box], [this._arrowEl, this._box]);
  }

  /** The element to point at: the first child with a box (an <eui-*> host takes no room itself). */
  _anchor(): Element {
    const trigger = this._trigger as HTMLSpanElement;
    if (trigger.className !== 'contents') return trigger;
    let el: Element | null = trigger.firstElementChild;
    while (el?.firstElementChild && getComputedStyle(el).display === 'contents') el = el.firstElementChild;
    return el ?? trigger;
  }

  /** The wrapped element's first focusable part (or the first child). */
  _target(): Element | null {
    if (this._stop) return this._trigger ?? null;
    const first = this._trigger?.firstElementChild ?? null;
    return first?.matches(FOCUSABLE) ? first : (first?.querySelector(FOCUSABLE) ?? first);
  }

  /** The first focusable element inside the bubble. */
  _focusable(): HTMLElement | null {
    return this._box.querySelector<HTMLElement>(FOCUSABLE_INSIDE);
  }

  /** Links the wrapped element to the bubble for screen readers (see the top of this file). */
  _link(p: BubbleProps, open: boolean): void {
    const target = this._target();
    if (this._linked && this._linked !== target) this._unlink();
    if (!target) return;
    this._linked = target;
    const dialog = this._role(p) !== 'tooltip';
    const ids = (target.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((x) => x && x !== this._id);
    // a hint that only repeats the element's name is not read a second time
    const repeats = !dialog && target.getAttribute('aria-label') === this._box.textContent?.trim();
    if (open && !dialog && !repeats) ids.push(this._id);
    setAttrs(target, { 'aria-describedby': ids.length ? ids.join(' ') : null });
    // the dialog attributes only when this bubble is (or was) a dialog: a tooltip leaves the app's own alone
    if (dialog || this._dialog) setAttrs(target, { 'aria-haspopup': dialog ? 'dialog' : null, 'aria-expanded': dialog ? String(open) : null, 'aria-controls': dialog && open ? this._id : null });
    this._dialog = dialog;
  }

  _unlink(): void {
    const target = this._linked;
    this._linked = null;
    if (!target) return;
    const ids = (target.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((x) => x && x !== this._id);
    setAttrs(target, { 'aria-describedby': ids.length ? ids.join(' ') : null });
    if (this._dialog) setAttrs(target, { 'aria-haspopup': null, 'aria-expanded': null, 'aria-controls': null });
    this._dialog = false;
  }

  /** Closes the bubble; focus inside it goes back to the wrapped element. */
  _hide(): void {
    if (!this._popup) return;
    this._offTab?.();
    this._offTab = undefined;
    const active = document.activeElement;
    const hadFocus = !!active && this._panel.contains(active);
    if (this._popup.isOpen || this._panel.isConnected) {
      this._popup.close();
      this._trig.reset(); // no mouseleave when the bubble disappears under the pointer
    }
    if (hadFocus) (this._target() as HTMLElement | null)?.focus?.({ preventScroll: true });
  }
  /** Asks to open or close: follows itself without `open`, and fires open-change. */
  _setOpen(next: boolean, e?: Event): void {
    this._trig?.cancel();
    const current = (this.prop('open') as boolean | undefined) ?? this._inner;
    this._inner = next;
    if (current === next) return;
    if (next) this._via = e?.type ?? '';
    this.requestUpdate();
    this.emit('open-change', { open: next } satisfies OpenChangeDetail);
  }
}
