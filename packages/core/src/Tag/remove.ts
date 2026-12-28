/*
 * What happens to keyboard focus when a tag is closed, shared by the React Tag and <eui-tag>:
 * focus moves to the next tag (or anything focusable after it), else the one before, else the box
 * around the tags, so it never falls back to the page body.
 */

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]';

const usable = (el: Element): el is HTMLElement => (el as HTMLElement).tabIndex >= 0 && !el.closest('[hidden], [inert]');

/** The first (or last) element Tab reaches in `el`, `el` itself included; null when there is none. */
function focusableIn(el: Element, last: boolean): HTMLElement | null {
  const all = [...(el.matches(FOCUSABLE) ? [el] : []), ...el.querySelectorAll(FOCUSABLE)].filter(usable);
  return (last ? all[all.length - 1] : all[0]) ?? null;
}

/**
 * Where focus goes once `removed` (the tag's outer element) leaves the page: the next focusable element among
 * its siblings, else the previous one; when the siblings have none, the same is tried one or two levels up
 * (tags wrapped in their own boxes). Null when nothing is found.
 */
export function nextFocusTarget(removed: Element): HTMLElement | null {
  let el: Element | null = removed;
  for (let level = 0; el && level < 3; level++, el = el.parentElement) {
    for (let s = el.nextElementSibling; s; s = s.nextElementSibling) {
      const f = focusableIn(s, false);
      if (f) return f;
    }
    for (let s = el.previousElementSibling; s; s = s.previousElementSibling) {
      const f = focusableIn(s, true);
      if (f) return f;
    }
  }
  return null;
}

/**
 * Call just before a tag goes away. When focus is inside it (its close button was pressed), moves focus to
 * nextFocusTarget(), or else to the tag's parent (made focusable with tabindex="-1"). Returns the element
 * that got focus, or null when focus was elsewhere and stays where it is.
 */
export function focusAfterRemove(removed: Element | null | undefined): HTMLElement | null {
  if (!removed || typeof document === 'undefined') return null;
  const active = document.activeElement;
  if (!active || !removed.contains(active)) return null;
  let target = nextFocusTarget(removed);
  if (!target) {
    const parent = removed.parentElement;
    if (!parent || parent === document.body) return null;
    if (!parent.hasAttribute('tabindex')) parent.setAttribute('tabindex', '-1');
    target = parent;
  }
  target.focus({ preventScroll: true });
  return target;
}
