/*
 * While a fullscreen spinner shows, the rest of the page must not be reachable by Tab or Enter.
 * blockPage(layer) makes everything outside `layer` inert (the siblings of the layer and of each of its
 * parents up to <body>), takes focus off the page and gives back a function that undoes it and returns
 * focus to the element that had it. Several layers at once are counted, so the page stays inert until
 * the last one is gone. Browser only: call it from an effect, never during server render.
 */

/** How many layers hold each element inert (elements that were inert before are never touched). */
const held = new Map<Element, number>();

/** An element focus can go back to: still in the page and not inside an inert or hidden part. */
function canFocus(el: Element | null): el is HTMLElement {
  return !!el && el.isConnected && typeof (el as HTMLElement).focus === 'function' && !el.closest('[inert], [hidden], [aria-hidden="true"]');
}

/** Makes the page outside `layer` inert; the returned function undoes it and restores focus. */
export function blockPage(layer: Element): () => void {
  const doc = layer.ownerDocument;
  const before = doc.activeElement;
  const mine: Element[] = [];
  for (let node: Element | null = layer; node && node !== doc.body && node.parentElement; node = node.parentElement) {
    for (const sib of Array.from(node.parentElement.children)) {
      if (sib === node || /^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(sib.tagName)) continue;
      const n = held.get(sib);
      if (n === undefined && sib.hasAttribute('inert')) continue; // inert for its own reason
      held.set(sib, (n ?? 0) + 1);
      sib.setAttribute('inert', '');
      mine.push(sib);
    }
  }
  // the browser drops focus out of an inert part by itself; do it here too so no key reaches it
  if (before instanceof HTMLElement && before !== doc.body && !layer.contains(before) && before.closest('[inert]')) before.blur();
  let done = false;
  return () => {
    if (done) return;
    done = true;
    for (const el of mine) {
      const n = (held.get(el) ?? 1) - 1;
      if (n > 0) held.set(el, n);
      else {
        held.delete(el);
        el.removeAttribute('inert');
      }
    }
    // back to where the person was, unless focus has moved somewhere on purpose meanwhile
    const now = doc.activeElement;
    if (held.size === 0 && canFocus(before) && (!now || now === doc.body || layer.contains(now))) before.focus({ preventScroll: true });
  };
}
