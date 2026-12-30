/*
 * Overlay plumbing shared by every framework layer: body scroll lock, the Esc layer stack and focus
 * handling for open overlays. Plain DOM, no framework. The stack is module state, so overlays from
 * different framework layers on one page still close top-first.
 */
import { trapTab } from './focus.ts';

// Open layers (overlays and popups), newest last: only the top one reacts to Esc.
const layers: object[] = [];
let locks = 0;
let saved: { overflow: string; paddingRight: string } | null = null; // body styles before the first lock

export interface Layer {
  /** True while this layer is the newest one. */
  isTop: () => boolean;
  /** Removes the layer from the stack. */
  close: () => void;
}

/** Options of openOverlay(). */
export interface OverlayOptions {
  /** Called on Esc while this overlay is on top. */
  onEscape?: (e: KeyboardEvent) => void;
  /**
   * Esc closes (default true). A function is read on every key press, so a setting changed while
   * the overlay is open counts. When off, Esc is left to the page (not stopped, onEscape not called).
   */
  keyboard?: boolean | (() => boolean);
  /** Keeps Tab inside the panel (default true). A function is read on every key press, like keyboard. */
  trapFocus?: boolean | (() => boolean);
  /** Locks the page scroll (default true). */
  lockScroll?: boolean;
}

/**
 * Adds a layer on top of the stack. Returns { isTop(), close() }.
 */
export function openLayer(): Layer {
  const token = {};
  layers.push(token);
  return {
    isTop: () => layers.at(-1) === token,
    close() {
      const i = layers.indexOf(token);
      if (i >= 0) layers.splice(i, 1);
    },
  };
}

/**
 * Body scroll lock, counted so nested overlays unlock only when the last one closes. The scrollbar's
 * width is added as padding, so the page does not shift sideways when the scrollbar disappears.
 */
export function lockScroll(): void {
  if (locks++ > 0) return;
  const body = document.body;
  const scrollbar = window.innerWidth - document.documentElement.clientWidth;
  saved = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
  if (scrollbar > 0) body.style.paddingRight = `${(parseFloat(getComputedStyle(body).paddingRight) || 0) + scrollbar}px`;
  body.style.overflow = 'hidden';
}

/**
 * Undoes one lockScroll(); the page scrolls again after the last one.
 */
export function unlockScroll(): void {
  if (--locks > 0 || !saved) return;
  document.body.style.overflow = saved.overflow;
  document.body.style.paddingRight = saved.paddingRight;
  saved = null;
}

/**
 * True when `target` is inside a portaled popup opened after `panel`, e.g. the list of a Select
 * placed in a Popover. Popups are appended to <body> in opening order, so "later in the document"
 * means "opened from inside". A press there is not an outside click for `panel`.
 */
export function inNestedPopup(target: EventTarget | null, panel: Element | null | undefined): boolean {
  const popup = target instanceof Element ? target.closest('[data-popup]') : null;
  if (!popup || !panel || popup === panel || panel.contains(popup)) return false;
  return !!(panel.compareDocumentPosition(popup) & Node.DOCUMENT_POSITION_FOLLOWING);
}

/**
 * Esc handling for a popup (select list, dropdown, popover, ...). It shares the layer stack with
 * modal overlays, so Esc in a popup inside a dialog closes only the popup. onEscape is optional:
 * a popup that handles Esc itself still registers, so the layers below ignore the key.
 * Returns the function that removes the layer again.
 */
/** Esc while an IME is composing cancels the composition, not the popup or dialog. */
export function isComposing(e: KeyboardEvent): boolean {
  return e.isComposing || e.keyCode === 229;
}

export function escapeLayer(onEscape?: (e: KeyboardEvent) => void): () => void {
  const layer = openLayer();
  // Every listener for the same key event still sees this layer on top: closing happens later,
  // and the layer is only removed by the returned function.
  const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !isComposing(e) && layer.isTop() && onEscape?.(e);
  document.addEventListener('keydown', onKey);
  return () => {
    document.removeEventListener('keydown', onKey);
    layer.close();
  };
}

/**
 * Remembers the focused element, for an overlay that opens. The returned function focuses it again.
 * When it has left the page meanwhile (e.g. the row that opened a dialog was deleted) and focus would
 * fall to <body>, focus goes to the nearest spot around where it was: the first focusable element in
 * its closest ancestor still in the page. Pass the closing panel: focus left inside it counts as lost.
 */
export function rememberFocus(): (panel?: Element | null) => void {
  const previous = document.activeElement;
  const ancestors: Element[] = [];
  for (let p = previous?.parentElement; p && p !== document.body; p = p.parentElement) ancestors.push(p);
  return (panel) => {
    if (!(previous instanceof HTMLElement) || previous === document.body) return;
    if (previous.isConnected) {
      previous.focus({ preventScroll: true });
      return;
    }
    const active = document.activeElement;
    // focus already moved somewhere on purpose (not left on <body> or in the closing panel)
    if (active && active !== document.body && active.isConnected && !panel?.contains(active)) return;
    const place = ancestors.find((a) => a.isConnected);
    if (!place) return;
    const candidates = [place, ...place.querySelectorAll('a[href],button,input,select,textarea,[tabindex],[contenteditable="true"]')];
    for (const el of candidates) {
      if (!(el instanceof HTMLElement) || el.tabIndex < 0 || (el as HTMLButtonElement).disabled || el.closest('[inert],[hidden]')) continue;
      el.focus({ preventScroll: true });
      if (document.activeElement === el) return; // a hidden one does not take focus: try the next
    }
  };
}

/**
 * Body scroll lock + Esc + focus management for an open overlay (dialog, drawer, sheet).
 * getPanel returns the panel element (read when needed, so it may be set later). trapFocus keeps
 * Tab inside the panel; lockScroll = false leaves the page scrollable. Focus goes to the panel and
 * back to the element focused before when the returned function runs (or near it, when it left the page).
 * @returns Closes the overlay handling again.
 */
export function openOverlay(
  getPanel: () => HTMLElement | null | undefined,
  { onEscape, keyboard = true, trapFocus = true, lockScroll: lock = true }: OverlayOptions = {}
): () => void {
  if (lock) lockScroll();
  const layer = openLayer();
  const restoreFocus = rememberFocus();
  getPanel()?.focus({ preventScroll: true });

  const onKey = (e: KeyboardEvent) => {
    if (!layer.isTop()) return;
    if (e.key === 'Escape' && !isComposing(e) && (typeof keyboard === 'function' ? keyboard() : keyboard)) {
      e.stopPropagation();
      onEscape?.(e);
    } else if (typeof trapFocus === 'function' ? trapFocus() : trapFocus) {
      trapTab(e, getPanel());
    }
  };
  document.addEventListener('keydown', onKey);

  return () => {
    document.removeEventListener('keydown', onKey);
    layer.close();
    if (lock) unlockScroll();
    restoreFocus(getPanel());
  };
}
