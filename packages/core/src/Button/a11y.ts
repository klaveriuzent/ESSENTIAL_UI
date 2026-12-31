/*
 * Screen reader helpers of the buttons (React and Web Components), kept outside the button itself so its
 * text and layout stay as they are:
 *   announce(text, from)  says a short message through a polite live region
 *   describe(text)        the id of a hidden element holding the text, for aria-describedby
 *                         (undescribe(text) when done with it)
 *   showReason(el, text)  why a disabled button cannot be used, in a small bubble next to it
 * They do nothing during server render (no document).
 */

import { BUTTON_REASON } from '../recipes/button.ts';

const SR_ONLY = 'position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';

// one live region per host: the page, or an open modal dialog (screen readers may skip anything outside it)
const regions = new WeakMap<Element, HTMLElement>();
const timers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

function regionIn(host: Element): { region: HTMLElement; fresh: boolean } {
  const known = regions.get(host);
  if (known && known.isConnected && known.parentNode === host) return { region: known, fresh: false };
  const region = document.createElement('div');
  region.setAttribute('aria-live', 'polite');
  region.setAttribute('aria-atomic', 'true');
  region.setAttribute('data-eui-announcer', '');
  region.style.cssText = SR_ONLY;
  host.appendChild(region);
  regions.set(host, region);
  return { region, fresh: true };
}

/**
 * Says `text` through a polite live region. `from` (the button) picks the region: inside an open modal
 * dialog when the button is in one, else at the end of <body>. The same text said twice is said twice.
 */
export function announce(text: string, from?: Element | null): void {
  if (typeof document === 'undefined' || !text) return;
  const host = from?.closest?.('dialog[open], [aria-modal="true"]') ?? document.body;
  if (!host) return;
  const { region, fresh } = regionIn(host);
  clearTimeout(timers.get(region));
  region.textContent = '';
  // a short wait: a region that was just added, or the same text again, is then still announced
  timers.set(
    region,
    setTimeout(() => {
      region.textContent = text;
    }, fresh ? 100 : 30)
  );
}

const descriptions = new Map<string, { el: HTMLElement; users: number }>();
let seq = 0;
const prefix = `eui-desc-${Math.random().toString(36).slice(2, 7)}`;

/**
 * The id of a hidden element (at the end of <body>) that holds `text`, for aria-describedby; one element
 * per text, shared by every button that uses it. Each call counts as one user: call undescribe(text)
 * when done (unmount, other text), and the element goes once nobody uses it. Undefined without a
 * document or text.
 */
export function describe(text: string | null | undefined): string | undefined {
  if (typeof document === 'undefined' || !text || !document.body) return undefined;
  let entry = descriptions.get(text);
  if (!entry || !entry.el.isConnected) {
    const el = document.createElement('div');
    el.id = `${prefix}-${++seq}`;
    el.hidden = true;
    el.setAttribute('data-eui-description', '');
    el.textContent = text;
    document.body.appendChild(el);
    entry = { el, users: entry?.users ?? 0 };
    descriptions.set(text, entry);
  }
  entry.users++;
  return entry.el.id;
}

/** One user of describe(text) is done with it; the element is removed when it was the last one. */
export function undescribe(text: string | null | undefined): void {
  if (!text) return;
  const entry = descriptions.get(text);
  if (!entry) return;
  entry.users--;
  if (entry.users <= 0) {
    entry.el.remove();
    descriptions.delete(text);
  }
}

/** How long a first click from a screen reader (no press and hold) waits for the second one, in ms. */
export const HOLD_CONFIRM_MS = 5000;

/** A click that comes this long after a pointer press or release belongs to that press (ms). */
export const POINTER_CLICK_MS = 1000;

let hideReason: (() => void) | undefined;

/**
 * Shows `text` in a small bubble above `el` (below it without room above) until the pointer leaves, the
 * focus moves on, Escape, or `el` scrolls out of view. One bubble at a time; screen readers get the text from
 * describe(). Returns what takes it away (e.g. on unmount).
 */
export function showReason(el: HTMLElement, text: string): () => void {
  hideReason?.();
  const doc = el.ownerDocument;
  const tip = doc.createElement('div');
  tip.setAttribute('aria-hidden', 'true');
  tip.dataset.slot = 'button-reason';
  tip.className = BUTTON_REASON;
  tip.textContent = text;
  // inside an open <dialog>, which covers everything else
  (el.closest('dialog[open]') ?? doc.body).appendChild(tip);
  const place = () => {
    const box = el.getBoundingClientRect();
    const above = box.top - tip.offsetHeight - 6;
    tip.style.top = `${above < 4 ? box.bottom + 6 : above}px`;
    tip.style.left = `${Math.max(8, Math.min(box.left + (box.width - tip.offsetWidth) / 2, innerWidth - tip.offsetWidth - 8))}px`;
  };
  place();
  const stop = new AbortController();
  const hide = () => {
    tip.remove();
    stop.abort();
  };
  const { signal } = stop;
  for (const type of ['pointerleave', 'blur']) el.addEventListener(type, hide, { signal });
  // tabbing to a button out of view scrolls it into view: the bubble follows; a scroll elsewhere does not matter
  const onScroll = (e: Event) => {
    const area = e.target as Document | Element;
    if (!area.contains(el)) return;
    const box = el.getBoundingClientRect();
    const view = area === doc ? { top: 0, bottom: innerHeight } : (area as Element).getBoundingClientRect();
    const inView = box.bottom > view.top && box.top < view.bottom;
    if (inView) place();
    else if (shown) hide();
    shown ||= inView;
  };
  let shown = false; // a smooth scroll may start with the button still out of view
  doc.addEventListener('scroll', onScroll, { capture: true, signal });
  doc.addEventListener('keydown', (e) => e.key === 'Escape' && hide(), { capture: true, signal });
  hideReason = hide;
  return hide;
}
