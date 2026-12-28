/*
 * Keyboard reach of a popover panel, shared by the React and Web Components popovers.
 * The panel is drawn at the end of <body>, so Tab from the trigger would never reach it:
 *   tabIntoPanel():  Tab on the trigger while the panel is open moves to the panel's first focusable element;
 *   tabOutOfPanel(): Shift+Tab on the first element goes back to the trigger, Tab on the last one goes on to the
 *                    element after the trigger (as if the panel sat right after it).
 * warnHoverInteractive() tells the developer once that a hover-only popover holds links or buttons.
 */

/** Elements inside a panel that Tab can reach. */
const PANEL_FOCUSABLE =
  'button:not(:disabled), a[href], input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [contenteditable=""], [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

/** The parts of a keyboard event these helpers read; a DOM KeyboardEvent or a framework's wrapper fits. */
export interface TabEventLike {
  key: string;
  shiftKey: boolean;
  defaultPrevented?: boolean;
  preventDefault(): void;
}

/** Elements inside `root` that Tab can reach, in DOM order (skips hidden and inert parts). */
export function panelFocusables(root: ParentNode | null | undefined): HTMLElement[] {
  if (!root) return [];
  return [...root.querySelectorAll<HTMLElement>(PANEL_FOCUSABLE)].filter((el) => el.tabIndex >= 0 && !el.closest('[hidden], [inert]'));
}

/** The first element of `root` that Tab can reach, or null. */
export function firstPanelFocusable(root: ParentNode | null | undefined): HTMLElement | null {
  return panelFocusables(root)[0] ?? null;
}

/** The first element Tab can reach after `trigger` in the page, skipping the trigger's own parts and `panel`. */
export function nextTabbableAfter(trigger: Element, panel: Element | null): HTMLElement | null {
  const doc = trigger.ownerDocument;
  for (const el of panelFocusables(doc)) {
    if (trigger.contains(el) || panel?.contains(el)) continue;
    if (trigger.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) return el;
  }
  return null;
}

/** Tab on the trigger of an open panel: focus moves to the panel's first element. True when it moved. */
export function tabIntoPanel(e: TabEventLike, panel: Element | null | undefined): boolean {
  if (e.key !== 'Tab' || e.shiftKey || e.defaultPrevented || !panel) return false;
  const first = firstPanelFocusable(panel);
  if (!first) return false;
  e.preventDefault();
  first.focus({ preventScroll: true });
  return true;
}

/**
 * Tab inside the panel: Shift+Tab on the first element focuses `back` (the trigger's focusable part), Tab on the
 * last element focuses the element after `trigger`. True when it moved the focus.
 */
export function tabOutOfPanel(e: TabEventLike, panel: Element | null | undefined, trigger: Element | null | undefined, back: HTMLElement | null | undefined): boolean {
  if (e.key !== 'Tab' || e.defaultPrevented || !panel || !trigger) return false;
  const items = panelFocusables(panel);
  const active = panel.ownerDocument.activeElement;
  if (e.shiftKey) {
    if (!back || (items.length && active !== items[0] && active !== panel)) return false;
    e.preventDefault();
    back.focus({ preventScroll: true });
    return true;
  }
  if (items.length && active !== items[items.length - 1]) return false;
  const next = nextTabbableAfter(trigger, panel);
  if (!next) return false;
  e.preventDefault();
  next.focus({ preventScroll: true });
  return true;
}

let warned = false;

/** Tells the developer (once, not in production) that a popover opening on hover only holds focusable content. */
export function warnHoverInteractive(): void {
  if (warned || typeof console === 'undefined') return;
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.NODE_ENV;
  if (env === 'production') return;
  warned = true;
  console.warn(
    'essential-ui Popover: the panel holds links or buttons but opens on hover only. Touch and screen reader users may never reach them; use trigger="click" for interactive content.'
  );
}

/** Lets the hover warning show again (tests). */
export function resetPopoverWarning(): void {
  warned = false;
}
