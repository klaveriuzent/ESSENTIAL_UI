/*
 * Popconfirm focus helpers, shared by the React and Web Components versions.
 *   focusFallbacks(): where focus can go when the trigger disappears (e.g. its table row was deleted after OK):
 *                     the elements after the trigger, then the ones before it (nearest first), then a focusable
 *                     ancestor (a table with tabindex). Taken while the trigger is still in the page.
 *   restoreFocus():   focuses the first of them that is still in the page, when focus fell back to <body>.
 *   warnOkText():     tells the developer once that a danger OK button keeps the default "OK" text.
 */
import { panelFocusables } from '../Popover/keyboard.ts';

/** How many elements on each side of the trigger are kept as candidates. */
const SIDE = 12;

/**
 * Candidates for focus after `trigger` is removed: tabbable elements after it, then before it (nearest first),
 * then its focusable ancestors. Elements inside the trigger or `panel` are skipped.
 */
export function focusFallbacks(trigger: Element | null | undefined, panel?: Element | null): HTMLElement[] {
  if (!trigger || !trigger.isConnected) return [];
  const outside = panelFocusables(trigger.ownerDocument).filter((el) => !trigger.contains(el) && !panel?.contains(el));
  const after = outside.filter((el) => trigger.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING).slice(0, SIDE);
  const before = outside.filter((el) => trigger.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING).slice(-SIDE).reverse();
  const ancestors: HTMLElement[] = [];
  for (let el = trigger.parentElement; el && el !== trigger.ownerDocument.body; el = el.parentElement) {
    if (el.hasAttribute('tabindex')) ancestors.push(el);
  }
  return [...after, ...before, ...ancestors];
}

/** The page has no focused element (focus fell back to <body>). */
export function focusLost(doc: Document = document): boolean {
  const active = doc.activeElement;
  return !active || active === doc.body || active === doc.documentElement;
}

/**
 * When focus fell back to <body>: focuses `preferred` (when given and in the page), else the first candidate still
 * in the page and not hidden. True when it moved the focus.
 */
export function restoreFocus(candidates: readonly HTMLElement[], preferred?: HTMLElement | null): boolean {
  if (typeof document === 'undefined' || !focusLost()) return false;
  for (const el of preferred ? [preferred, ...candidates] : candidates) {
    if (!el.isConnected || el.closest('[hidden], [inert]') || (el as HTMLButtonElement).disabled) continue;
    el.focus({ preventScroll: false });
    if (document.activeElement === el) return true;
  }
  return false;
}

let warned = false;

/** Tells the developer (once, not in production) that a danger OK button says only "OK". */
export function warnOkText(): void {
  if (warned || typeof console === 'undefined') return;
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.NODE_ENV;
  if (env === 'production') return;
  warned = true;
  console.warn('essential-ui Popconfirm: the OK button is danger but keeps the default text. Name the action instead, e.g. okText="Delete PO-0001".');
}

/** Lets the okText warning show again (tests). */
export function resetPopconfirmWarning(): void {
  warned = false;
}
