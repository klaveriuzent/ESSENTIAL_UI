/*
 * URL safety for attributes set from data (href, src, action, ...). Browsers ignore leading control
 * characters and spaces, and tabs / newlines anywhere, when they read a URL's scheme, so
 * " java\tscript:alert(1)" is still a script URL; the check below reads the scheme the same way.
 */

/** The URL as the browser reads its scheme: leading control characters / spaces and every tab or newline removed. */
// eslint-disable-next-line no-control-regex -- matching the control characters browsers skip is the point
export const normalizeUrl = (url: unknown): string => String(url).replace(/^[\u0000- ]+/, '').replace(/[\t\n\r]/g, '');

const SCRIPT = /^(javascript|vbscript):/i;
const DATA = /^data:/i;

/** What a blocked URL becomes: an inert link target. */
export const BLOCKED_URL = 'about:blank#blocked';

/** link: href, action, formaction; resource: src (images may be data: URLs). */
export type UrlKind = 'link' | 'resource';

/**
 * True when `url` would run script (javascript:, vbscript:) or, for navigation (`kind` 'link'),
 * load inline content (data:).
 * @param kind link: href, action, formaction; resource: src (images may be data: URLs)
 */
export function isUnsafeUrl(url: unknown, kind: UrlKind = 'link'): boolean {
  if (url === null || url === undefined) return false;
  const u = normalizeUrl(url);
  return SCRIPT.test(u) || (kind === 'link' && DATA.test(u));
}

/**
 * The URL when it is safe, else BLOCKED_URL (null / undefined stay as they are).
 */
export function safeUrl<T extends string | null | undefined>(url: T, kind: UrlKind = 'link'): T | string {
  return isUnsafeUrl(url, kind) ? BLOCKED_URL : url;
}

/** Attributes that hold a URL, with the kind of check each needs. */
export const URL_ATTRIBUTES: Readonly<Record<string, UrlKind>> = {
  href: 'link',
  'xlink:href': 'link',
  action: 'link',
  formaction: 'link',
  src: 'resource',
  poster: 'resource',
};
