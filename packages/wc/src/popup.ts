/*
 * Shared plumbing for popups drawn into <body> next to an element (eui-tooltip, eui-popover,
 * eui-popconfirm; any other floating panel): no element of its own.
 *
 *   const popup = new Popup({ panel, anchor: () => button, placement: () => 'bottomLeft', onPosition: redraw,
 *                             onEscape: () => close(), onOutside: () => close(), inside: () => [wrapper] });
 *   popup.open();    // puts the panel into <body>, listens (Esc, scroll / resize, a press outside, size changes)
 *   popup.update();  // measures and places it (flipped when it does not fit); onPosition(pos) on a change
 *   popup.close();   // removes it and stops listening
 *
 *   const triggers = bindTriggers({ trigger: wrapper, panel, triggers: () => ['hover'], delays: () => [0.1, 0.1],
 *                                   isOpen, setOpen, blocked: () => childDisabled });
 *   triggers.reset(); // when the panel closes (pending timer, pointer-over-panel state)
 *
 * Esc goes through the shared layer stack of the core overlay module, so Esc in a popup inside a modal
 * closes only the popup; a press inside a popup opened from this one (a select list in a popover) is
 * not a press outside.
 */
import { computePosition } from '@klaveriuzent/essential-ui-core/floating.js';
import type { PopupPosition } from '@klaveriuzent/essential-ui-core/floating.js';
import { keyboardFocusWithin } from '@klaveriuzent/essential-ui-core/Popover/keyboard.js';
import { escapeLayer, inNestedPopup } from '@klaveriuzent/essential-ui-core/overlay.js';

/** How a popup opens: hover (also keyboard focus), focus, click, or contextmenu (right click). */
export type PopupTrigger = 'hover' | 'focus' | 'click' | 'contextMenu';

/** Options of a Popup. Functions are read when needed, so they may return the current props. */
export interface PopupOptions {
  /** the floating panel; it is appended to <body> while open */
  panel: HTMLElement;
  /** the element the panel points at */
  anchor: () => Element | null | undefined;
  /** placement name (top, topLeft, ..., rightBottom). Default 'top'. */
  placement?: () => string;
  /** space between the anchor and the panel, in px. Default 8. */
  gap?: () => number;
  /** when neither the chosen side nor its opposite has room, try the sides at a right angle. Default false. */
  turn?: boolean;
  /** a new position was worked out (draw the panel and its arrow there) */
  onPosition?: (pos: PopupPosition) => void;
  /** Esc while this popup is the top layer */
  onEscape?: (e: KeyboardEvent) => void;
  /** a press outside the panel, the `inside` nodes and popups opened from the panel */
  onOutside?: (e: MouseEvent) => void;
  /** nodes besides the panel where a press is not outside (the trigger) */
  inside?: () => (Node | null | undefined)[];
}

/** A panel in <body>, placed next to an anchor while open. */
export class Popup {
  /** the last position worked out (null while closed or not measured yet) */
  pos: PopupPosition | null = null;
  readonly o: PopupOptions;
  _off: (() => void) | null = null;

  constructor(options: PopupOptions) {
    this.o = options;
  }

  /** True while open (listening). */
  get isOpen(): boolean {
    return !!this._off;
  }

  /** Puts the panel into <body> (not placed yet: call update() after drawing it) and starts listening. */
  open(): void {
    const { panel } = this.o;
    if (panel.parentNode !== document.body) {
      this.pos = null;
      document.body.append(panel);
    }
    if (!this._off) this._off = this._listen();
  }

  /** Removes the panel and stops listening. */
  close(): void {
    this._off?.();
    this._off = null;
    this.pos = null;
    this.o.panel.remove();
  }

  /** Measures and places the panel; calls onPosition when the position changed. */
  update(): void {
    const { panel, anchor, placement, gap, turn, onPosition } = this.o;
    const el = anchor();
    if (!panel.isConnected || !el) return;
    const pos = computePosition(el.getBoundingClientRect(), panel.offsetWidth, panel.offsetHeight, placement?.() ?? 'top', gap?.() ?? 8, turn);
    const prev = this.pos;
    this.pos = pos;
    if (!prev || prev.top !== pos.top || prev.left !== pos.left || prev.side !== pos.side || prev.arrowX !== pos.arrowX || prev.arrowY !== pos.arrowY) onPosition?.(pos);
  }

  _listen(): () => void {
    const { panel, onEscape, onOutside, inside } = this.o;
    const update = () => this.update();
    const releaseEsc = escapeLayer(onEscape);
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node | null;
      if (!onOutside || panel.contains(t) || inside?.().some((n) => n?.contains(t)) || inNestedPopup(t, panel)) return;
      onOutside(e);
    };
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    document.addEventListener('mousedown', onDown);
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null;
    ro?.observe(panel);
    return () => {
      releaseEsc();
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
      document.removeEventListener('mousedown', onDown);
      ro?.disconnect();
    };
  }
}

/** Options of bindTriggers(). */
export interface TriggerOptions {
  /** the box around the element that opens the popup */
  trigger: HTMLElement;
  /** the popup panel (hovering it keeps a hover popup open) */
  panel: HTMLElement;
  /** the triggers in use (read on every event) */
  triggers: () => PopupTrigger[];
  /** [open delay, close delay] in seconds for hover */
  delays: () => [number, number];
  isOpen: () => boolean;
  setOpen: (open: boolean, e?: Event) => void;
  /** true: a click / right click does not open it (a disabled child) */
  blocked?: () => boolean;
}

/** What bindTriggers() returns. */
export interface TriggerHandle {
  /** the pointer is over the panel */
  readonly overPanel: boolean;
  /** cancels a pending open / close */
  cancel(): void;
  /** forgets the pointer state (call when the panel closes: no mouseleave fires then) */
  reset(): void;
}

/**
 * Opens and closes a popup from pointer, focus and click events on `trigger` and `panel`:
 * hover (with delays; also keyboard focus), focus, click (toggle), contextmenu (opens instead of the
 * browser menu). Hover and focus popups close when focus leaves both the trigger and the panel.
 */
export function bindTriggers(o: TriggerOptions): TriggerHandle {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let over = false;
  const has = (t: PopupTrigger) => o.triggers().includes(t);
  const set = (next: boolean, e?: Event) => {
    clearTimeout(timer);
    o.setOpen(next, e);
  };
  const later = (next: boolean, seconds: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => set(next), Math.max(0, seconds || 0) * 1000);
  };
  const closeOnBlur = () => (has('hover') || has('focus')) && !has('click') && !has('contextMenu');
  // focus left the trigger or the panel: close, unless it went into the other one or the pointer is on the panel
  const blurred = (e: FocusEvent) => {
    if (!closeOnBlur()) return;
    const to = e.relatedTarget as Node | null;
    if (o.trigger.contains(to) || o.panel.contains(to) || over) return;
    set(false, e);
  };
  // the pointer left: close, unless keyboard focus still holds it open (the blur closes it then)
  const left = () => {
    if (!has('hover')) return;
    if (closeOnBlur() && keyboardFocusWithin(o.trigger, o.panel)) clearTimeout(timer);
    else later(false, o.delays()[1]);
  };
  const t = o.trigger;
  t.addEventListener('mouseenter', () => has('hover') && later(true, o.delays()[0]));
  t.addEventListener('mouseleave', left);
  t.addEventListener('focusin', (e) => (has('hover') || has('focus')) && set(true, e));
  t.addEventListener('focusout', blurred);
  t.addEventListener('click', (e) => has('click') && !o.blocked?.() && set(!o.isOpen(), e));
  t.addEventListener('contextmenu', (e) => {
    if (!has('contextMenu') || o.blocked?.()) return;
    e.preventDefault();
    set(true, e);
  });
  const p = o.panel;
  p.addEventListener('mouseenter', () => {
    over = true;
    if (has('hover')) clearTimeout(timer);
  });
  p.addEventListener('mouseleave', () => {
    over = false;
    left();
  });
  p.addEventListener('focusout', blurred);
  return {
    get overPanel() {
      return over;
    },
    cancel: () => clearTimeout(timer),
    reset() {
      clearTimeout(timer);
      over = false;
    },
  };
}
