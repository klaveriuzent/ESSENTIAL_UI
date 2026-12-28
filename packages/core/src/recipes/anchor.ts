/*
 * Anchor: the look shared by the React component and <eui-anchor>.
 * Vertical: a thin rail on the left, the active link marked on it. Horizontal: a row of links with a
 * line under the active one, scrolling sideways when it does not fit.
 */
import { cx } from '../cx.ts';

export type AnchorDirection = 'vertical' | 'horizontal';
/** Parts (classNames / styles keys; data-slot="anchor-<part>"). */
export type AnchorPart = 'root' | 'list' | 'item' | 'link';

export const ANCHOR_DIRECTIONS: readonly AnchorDirection[] = ['vertical', 'horizontal'];

/** The nav; sticky while scrolling when affixed. */
export const anchorRootClass = ({ affix }: { affix: boolean }): string => cx('text-sm', affix && 'sticky z-10 self-start');

/**
 * Inline style of the nav: its sticky top, and for a sticky vertical list a height that fits the screen
 * (it scrolls by itself), so a long list is not cut off when zoomed in.
 */
export const anchorRootStyle = ({ affix, direction, top }: { affix: boolean; direction: AnchorDirection; top: number }): Record<string, string> | undefined => {
  if (!affix) return undefined;
  const t = Number.isFinite(top) ? top : 0;
  return direction === 'horizontal' ? { top: `${t}px` } : { top: `${t}px`, maxHeight: `calc(100vh - ${t}px)`, overflowY: 'auto', overscrollBehavior: 'contain' };
};

/** A list of links; the top vertical list draws the rail, nested lists sit on it. */
export const anchorListClass = ({ direction, nested }: { direction: AnchorDirection; nested: boolean }): string =>
  direction === 'horizontal'
    ? 'm-0 flex list-none gap-1 overflow-x-auto border-b border-line p-0 dark:border-line-dark'
    : cx('m-0 flex list-none flex-col p-0', !nested && 'border-l border-line dark:border-line-dark');

export const ANCHOR_ITEM = 'min-w-0';

/**
 * A link; the active one is colored and marked on the rail (vertical) or underlined (horizontal).
 * Vertical titles wrap; horizontal ones stay on one line (the link carries the full title as a tooltip).
 * Taller on touch screens.
 */
export const anchorLinkClass = ({ direction, active }: { direction: AnchorDirection; active: boolean }): string =>
  cx(
    'block transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset',
    direction === 'horizontal' ? '-mb-px truncate border-b-2 px-3 py-2 whitespace-nowrap pointer-coarse:py-3' : '-ml-px border-l-2 py-1 pr-2 break-words pointer-coarse:py-2',
    active
      ? 'border-primary font-medium text-primary-strong dark:border-primary-light dark:text-primary-light'
      : 'border-transparent text-ink/70 hover:text-ink dark:text-ink-dark/70 dark:hover:text-ink-dark'
  );

/** Left padding of a vertical link by depth (px). */
export const anchorIndent = (depth: number): string => `${12 + Math.min(depth, 6) * 12}px`;
