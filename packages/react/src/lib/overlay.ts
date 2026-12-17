import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { escapeLayer, openOverlay } from '@klaveriuzent/essential-ui-core/overlay.js';

// plain DOM parts live in the core package; re-exported for the components that import them from here
export { inNestedPopup, lockScroll, unlockScroll } from '@klaveriuzent/essential-ui-core/overlay.js';

/**
 * Keeps an overlay mounted while it animates out.
 * Returns { mounted, visible }: render while `mounted`, use the "shown" classes while `visible`.
 *
 * The enter animation needs no timers: shown classes are paired with Tailwind's `starting:` variant
 * (CSS @starting-style), so the browser animates from the hidden look by itself.
 */
export function usePresence(open: boolean, duration = 200): { mounted: boolean; visible: boolean } {
  const [closing, setClosing] = useState(false);
  const wasOpen = useRef(open);

  useLayoutEffect(() => {
    if (open) {
      setClosing(false);
    } else if (wasOpen.current) {
      setClosing(true);
      const t = setTimeout(() => setClosing(false), duration);
      wasOpen.current = open;
      return () => clearTimeout(t);
    }
    wasOpen.current = open;
  }, [open, duration]);

  return { mounted: open || closing, visible: open };
}

/**
 * True one frame after `open` turns true, false as soon as it turns false. For panels that slide in
 * with an inline transform (or are already in the DOM, hidden): paint the hidden look first, then the
 * shown one, so the transition plays every time and on browsers without @starting-style.
 */
export function useEntered(open: boolean): boolean {
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    if (!open) {
      setEntered(false);
      return undefined;
    }
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setEntered(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [open]);
  return open && entered;
}

/**
 * Esc handling for popups (Select list, Dropdown, Popover, ...). They share the layer stack with
 * Modal / Drawer, so Esc in a popup inside a Modal closes only the popup. onEscape is optional:
 * popups that handle Esc in their own onKeyDown still register, so the layers below ignore it.
 */
export function useEscapeLayer(active: boolean, onEscape?: (e: KeyboardEvent) => void): void {
  const escapeRef = useRef(onEscape);
  escapeRef.current = onEscape;

  useEffect(() => (active ? escapeLayer((e) => escapeRef.current?.(e)) : undefined), [active]);
}

/** Options of useOverlay(). */
export interface UseOverlayOptions {
  /** Called on Esc while this overlay is on top. */
  onEscape?: (e: KeyboardEvent) => void;
  /** Esc closes (default true). */
  keyboard?: boolean;
  /** The panel that gets focus (and keeps it with trapFocus). */
  panelRef?: RefObject<HTMLElement | null>;
  /** Keeps Tab inside the panel (default true). */
  trapFocus?: boolean;
  /** Locks the page scroll (default true). */
  lockScroll?: boolean;
}

/**
 * Body scroll lock + Escape handling + focus management for an open overlay.
 * trapFocus keeps Tab inside the panel (modal dialogs); the topmost overlay wins when they stack.
 * lockScroll = false leaves the page scrollable (e.g. a Drawer without a mask).
 */
export function useOverlay(open: boolean, { onEscape, keyboard = true, panelRef, trapFocus = true, lockScroll: lock = true }: UseOverlayOptions): void {
  const escapeRef = useRef(onEscape);
  escapeRef.current = onEscape;

  useEffect(() => {
    if (!open) return undefined;
    return openOverlay(() => panelRef?.current, { onEscape: (e) => escapeRef.current?.(e), keyboard, trapFocus, lockScroll: lock });
  }, [open, keyboard, panelRef, trapFocus, lock]);
}
