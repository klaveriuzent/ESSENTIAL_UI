/*
 * Anchor: the logic shared by the React component and <eui-anchor>, with no framework in it.
 * Links point at sections of the same page ("#id"); the one whose section is at the top of the
 * scroll area is active, and a click scrolls there smoothly (instantly when the system asks for
 * reduced motion).
 */

/** One link; children are shown indented under it (vertical direction only). */
export interface AnchorLinkItem<T = unknown> {
  key?: unknown;
  /** "#id" of a section on this page. Other links are left to the browser. */
  href: string;
  title?: T;
  children?: AnchorLinkItem<T>[];
}

/** Where the sections scroll: the page (window) or an element with its own scrollbar. */
export type AnchorContainer = HTMLElement | Window;

const MAX_LINKS = 1000;

/**
 * The id a link points at: "#part-1" -> "part-1". Null for anything that is not a same-page hash
 * ("/page", "https://...", "#", "#/route" of a hash router), so those stay plain links.
 */
export function anchorId(href: unknown): string | null {
  if (typeof href !== 'string' || !href.startsWith('#') || href.length < 2 || href[1] === '/' || href[1] === '!') return null;
  try {
    return decodeURIComponent(href.slice(1));
  } catch {
    return href.slice(1);
  }
}

/** The links in reading order with their depth (0 = top level); at most 1000. */
export function flatAnchors<T>(items: readonly AnchorLinkItem<T>[] | null | undefined, depth = 0, out: { item: AnchorLinkItem<T>; depth: number }[] = []): { item: AnchorLinkItem<T>; depth: number }[] {
  if (!Array.isArray(items)) return out;
  for (const item of items) {
    if (out.length >= MAX_LINKS) break;
    if (!item || typeof item.href !== 'string') continue;
    out.push({ item, depth });
    if (Array.isArray(item.children) && depth < 10) flatAnchors(item.children, depth + 1, out);
  }
  return out;
}

const isWindow = (c: AnchorContainer): c is Window => typeof window !== 'undefined' && c === window;

/** Top edge of the scroll area on screen. */
const areaTop = (c: AnchorContainer): number => (isWindow(c) ? 0 : c.getBoundingClientRect().top);

/** Whether the scroll area is scrolled to its end (within a pixel or two). */
function atEnd(c: AnchorContainer): boolean {
  if (isWindow(c)) {
    const el = c.document.documentElement;
    const max = Math.max(el.scrollHeight, c.document.body?.scrollHeight ?? 0) - c.innerHeight;
    return max > 0 && c.scrollY >= max - 2;
  }
  const max = c.scrollHeight - c.clientHeight;
  return max > 0 && c.scrollTop >= max - 2;
}

/** The section element of a link, or null. */
export function anchorTarget(href: string, doc: Document = document): HTMLElement | null {
  const id = anchorId(href);
  return id === null ? null : doc.getElementById(id);
}

/**
 * The link that is active now: the last section whose top has passed `offset + bounds` from the top
 * of the scroll area. At the very end of the scroll area the last section that shows wins, so a
 * short final section can still be reached. '' when no section has been reached.
 */
export function activeAnchor(hrefs: readonly string[], { container, offset = 0, bounds = 5, doc = document }: { container: AnchorContainer; offset?: number; bounds?: number; doc?: Document }): string {
  const top = areaTop(container);
  const limit = offset + bounds;
  let best = '';
  let bestTop = -Infinity;
  const seen: { href: string; top: number }[] = [];
  for (const href of hrefs) {
    const el = anchorTarget(href, doc);
    if (!el) continue;
    const at = el.getBoundingClientRect().top - top;
    seen.push({ href, top: at });
    if (at <= limit && at >= bestTop) {
      best = href;
      bestTop = at;
    }
  }
  if (seen.length && atEnd(container)) {
    const height = isWindow(container) ? container.innerHeight : container.clientHeight;
    const shown = seen.filter((s) => s.top < height);
    if (shown.length) return shown.reduce((a, b) => (b.top >= a.top ? b : a)).href;
  }
  return best;
}

/** Whether the user asked the system for less motion. */
export const reducedMotion = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Scrolls the area so the target sits `offset` px below its top. Smooth unless the system asks for less
 * motion; pass `behavior` to force one (e.g. 'auto' for the hash on page load).
 */
export function scrollToAnchor(container: AnchorContainer, target: Element, offset = 0, behavior: ScrollBehavior = reducedMotion() ? 'auto' : 'smooth'): void {
  const now = isWindow(container) ? container.scrollY : container.scrollTop;
  const y = Math.max(0, now + target.getBoundingClientRect().top - areaTop(container) - offset);
  if (typeof container.scrollTo === 'function') container.scrollTo({ top: y, behavior });
  else if (!isWindow(container)) container.scrollTop = y;
}

/**
 * Writes the link to the address bar without jumping: a new history entry, or the current one replaced.
 * The link already in the address bar is not added again, so clicking it twice needs one Back, not two.
 */
export function writeHash(href: string, replace = false): void {
  if (typeof history === 'undefined') return;
  try {
    if (typeof location !== 'undefined' && location.hash === href) return;
    if (replace) history.replaceState(history.state, '', href);
    else history.pushState(null, '', href);
  } catch {
    // sandboxed frames may refuse; the scroll still happened
  }
}

/**
 * Moves keyboard and screen-reader focus to a section after its link was used, without scrolling again,
 * so the next Tab goes on inside that section. A section that cannot take focus gets tabindex="-1".
 */
export function focusAnchorTarget(target: HTMLElement): void {
  if (typeof target.focus !== 'function') return;
  if (!target.hasAttribute('tabindex') && !target.matches('a[href], button, input, select, textarea, summary, [contenteditable="true"]')) target.setAttribute('tabindex', '-1');
  try {
    target.focus({ preventScroll: true });
  } catch {
    target.focus();
  }
}

/** The link of the list that the address bar's hash points at ("#a%20b" matches "#a b"), or ''. */
export function hashAnchor(hrefs: readonly string[], hash: string): string {
  const id = anchorId(hash);
  if (id === null) return '';
  return hrefs.find((href) => anchorId(href) === id) ?? '';
}

const warned = new Set<string>();

/** Tells the developer (once per link) that a link names a section id that is not on the page. */
export function warnMissingAnchor(href: string): void {
  if (warned.has(href) || typeof console === 'undefined') return;
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.NODE_ENV;
  if (env === 'production') return;
  warned.add(href);
  console.warn(`essential-ui Anchor: no element with id "${anchorId(href) ?? href}" for the link "${href}".`);
}

/** Scrolls a row of links sideways (only that row) so the given link shows, with a little room at the edges. */
export function revealInRow(row: HTMLElement, link: HTMLElement, room = 24): void {
  const r = row.getBoundingClientRect();
  const l = link.getBoundingClientRect();
  if (!r.width || row.scrollWidth <= row.clientWidth) return;
  if (l.left < r.left + room) row.scrollLeft += l.left - r.left - room;
  else if (l.right > r.right - room) row.scrollLeft += l.right - r.right + room;
}

/**
 * A CSS mask that fades the edge of a row of links where more links are hidden, so people see the row
 * scrolls sideways. '' when everything fits.
 */
export function rowEdgeMask(row: HTMLElement, fade = 24): string {
  const max = row.scrollWidth - row.clientWidth;
  if (max <= 1) return '';
  const start = row.scrollLeft > 1 ? 'transparent' : '#000';
  const end = row.scrollLeft < max - 1 ? 'transparent' : '#000';
  return `linear-gradient(to right, ${start}, #000 ${fade}px, #000 calc(100% - ${fade}px), ${end})`;
}

/** Sets (or clears, with '') the edge mask of a row of links. */
export function setRowMask(row: HTMLElement, mask: string): void {
  row.style.setProperty('mask-image', mask || null);
  row.style.setProperty('-webkit-mask-image', mask || null);
}
