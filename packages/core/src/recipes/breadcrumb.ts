/*
 * Breadcrumb look, shared by every framework layer: the trail, its links, the current (last) item
 * and the separators. The React component and <eui-breadcrumb> draw from this, so they look the same.
 */
import { cx } from '../cx.ts';

/** Fixed classes of the parts. */
export const BREADCRUMB_PARTS = {
  root: 'text-sm',
  list: 'flex flex-wrap items-center gap-y-1',
  item: 'inline-flex items-center',
  /** the current (last) item: full text color and a heavier weight, not the muted link color */
  current: 'inline-flex items-center gap-1 font-medium text-ink dark:text-ink-dark [&_svg]:size-4',
  // at least 24px tall, 44px on touch screens (coarse pointer)
  link: 'inline-flex min-h-6 items-center gap-1 rounded px-1 -mx-1 text-ink/65 pointer-coarse:min-h-11 transition-colors hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-4',
  /** an item without a link */
  text: 'inline-flex items-center gap-1 text-ink/65 dark:text-ink-dark/65 [&_svg]:size-4',
  separator: 'mx-1.5 inline-flex items-center text-ink/65 dark:text-ink-dark/65 [&_svg]:size-3.5',
  /** the small chevron after a title that opens a menu */
  menuIcon: '!size-3.5',
  /** the chevron button after a link that also has a menu (the link keeps going to its page) */
  menuButton:
    'ml-1 inline-flex min-h-6 min-w-6 cursor-pointer items-center justify-center rounded text-ink/65 transition-colors hover:bg-black/5 hover:text-ink pointer-coarse:min-h-11 pointer-coarse:min-w-11 dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-3.5',
  /** the "…" button of a trail shortened by maxItems: shows the hidden items */
  ellipsis:
    'inline-flex min-h-6 min-w-6 cursor-pointer items-center justify-center rounded px-1 tracking-widest text-ink/65 transition-colors hover:bg-black/5 hover:text-ink pointer-coarse:min-h-11 pointer-coarse:min-w-11 dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark',
};

/** An item that opens a menu: the link or current look with a pointer. */
export const breadcrumbMenuClass = (last: boolean): string => cx(last ? BREADCRUMB_PARTS.current : BREADCRUMB_PARTS.link, 'cursor-pointer');

/** The href of each item: its own href, else its `path` joined with the paths before it ("#/a/b"). */
export function breadcrumbHrefs(items: readonly { href?: string; path?: string }[]): { hrefs: (string | undefined)[]; paths: string[][] } {
  const joined: string[] = [];
  const hrefs: (string | undefined)[] = [];
  const paths: string[][] = [];
  for (const item of items) {
    if (item.path) joined.push(item.path.replace(/^\//, ''));
    hrefs.push(item.href ?? (item.path ? `#/${joined.join('/')}` : undefined));
    paths.push([...joined]);
  }
  return { hrefs, paths };
}

/**
 * Which items a trail shortened to `maxItems` shows: the first one, then a "…" (null), then the last
 * maxItems - 1. Every item when the trail fits, maxItems is below 2 or not a number, or `expanded`.
 * Gives item indexes.
 */
export function breadcrumbVisible(count: number, maxItems: number | undefined, expanded = false): (number | null)[] {
  const all = Array.from({ length: Math.max(0, count) }, (_, i) => i);
  if (expanded || maxItems === undefined || !Number.isFinite(maxItems) || maxItems < 2 || count <= maxItems) return all;
  const tail = Math.floor(maxItems) - 1;
  return [0, null, ...all.slice(count - tail)];
}
