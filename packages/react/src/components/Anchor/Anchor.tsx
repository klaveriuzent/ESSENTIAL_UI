import { useCallback, useEffect, useRef, useState } from 'react';
import {
  activeAnchor,
  anchorId,
  anchorTarget,
  flatAnchors,
  focusAnchorTarget,
  hashAnchor,
  revealInRow,
  rowEdgeMask,
  scrollToAnchor,
  setRowMask,
  warnMissingAnchor,
  writeHash,
} from '@klaveriuzent/essential-ui-core/Anchor/anchor.js';
import type { AnchorContainer } from '@klaveriuzent/essential-ui-core/Anchor/anchor.js';
import { ANCHOR_ITEM, anchorIndent, anchorLinkClass, anchorListClass, anchorRootClass, anchorRootStyle } from '@klaveriuzent/essential-ui-core/recipes/anchor.js';
import type { AnchorDirection, AnchorPart } from '@klaveriuzent/essential-ui-core/recipes/anchor.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, Key, MouseEvent, ReactNode } from 'react';

export type { AnchorContainer, AnchorDirection, AnchorPart };

/** One link of an Anchor. */
export interface AnchorItem {
  /** Unique key. @default href */
  key?: Key;
  /** "#id" of a section on this page; other links are left to the browser. */
  href: string;
  /** Link text. */
  title: ReactNode;
  /** Links shown indented under this one (vertical direction only). */
  children?: AnchorItem[];
}

export interface AnchorProps extends Omit<HTMLAttributes<HTMLElement>, 'className' | 'style' | 'onClick' | 'onChange'>, PartProps<AnchorPart> {
  /** The links. */
  items?: AnchorItem[];
  /** vertical: a list with a rail on the left (beside the content); horizontal: a row of links (above it). @default 'vertical' */
  direction?: AnchorDirection;
  /** Stays in view while the page scrolls (position: sticky, offsetTop from the top); a long vertical list scrolls by itself. @default true */
  affix?: boolean;
  /** Distance from the top while affixed, e.g. the height of a fixed header (px). @default 0 */
  offsetTop?: number;
  /** Space left above a section after a click, and where a section counts as reached (px). @default offsetTop */
  targetOffset?: number;
  /** Extra margin for reaching a section (px). @default 5 */
  bounds?: number;
  /** The scroll area holding the sections. @default the page (window) */
  getContainer?: () => AnchorContainer | null | undefined;
  /** Change the active link, e.g. to keep one always marked. Gets the link found by scrolling ('' for none). */
  getCurrentAnchor?: (activeHref: string) => string;
  /** A link was clicked; call e.preventDefault() to stop the scroll. */
  onClick?: (e: MouseEvent<HTMLAnchorElement>, link: { href: string; title: ReactNode }) => void;
  /** The active link changed. */
  onChange?: (activeHref: string) => void;
  /** Replace the current history entry instead of adding one. Either way, Back scrolls to the section it names. @default false */
  replace?: boolean;
  /**
   * Write the link to the address bar, and follow it: the section in the address on page load and after Back /
   * Forward is scrolled to (with targetOffset). Turn off for apps whose router uses the hash (#/page). @default true
   */
  updateHash?: boolean;
  /** Texts. */
  locale?: Partial<typeof DEFAULT_LOCALE>;
}

const DEFAULT_LOCALE = { label: 'On this page' };

/**
 * Links to the sections of a long page (a "On this page" list): the section in view is marked while
 * the page scrolls, and a click scrolls to its section. For long forms, detail pages, policies, or help
 * pages. Vertical beside the content, or horizontal above it. After a click, focus moves to the section, so
 * the next Tab goes on inside it. Renders nothing when there are no links.
 * Defaults for every Anchor can come from <ConfigProvider components={{ Anchor: {...} }}>.
 */
export default function Anchor(props: AnchorProps) {
  const {
    items = [],
    direction = 'vertical',
    affix = true,
    offsetTop = 0,
    targetOffset,
    bounds = 5,
    getContainer,
    getCurrentAnchor,
    onClick,
    onChange,
    replace = false,
    updateHash = true,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the nav
  } = useComponentProps('Anchor', props);
  const slot = slots('anchor', { className, style, classNames, styles });
  const locale = useComponentLocale('Anchor', DEFAULT_LOCALE, localeProp);
  const horizontal = direction === 'horizontal';
  const offset = targetOffset ?? offsetTop;

  const [found, setFound] = useState('');
  // after a click the clicked link stays marked until the smooth scroll ends
  const locked = useRef<string | null>(null);
  const unlock = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hrefs = flatAnchors(items).map((x) => x.item.href);
  const hrefKey = hrefs.join('\n');
  const rowRef = useRef<HTMLUListElement>(null);

  const containerOf = useCallback((): AnchorContainer | null => (typeof window === 'undefined' ? null : (getContainer?.() ?? window)), [getContainer]);

  useEffect(() => {
    const container = containerOf();
    if (!container) return;
    const list = hrefKey ? hrefKey.split('\n') : [];
    let frame = 0;
    const update = () => {
      frame = 0;
      if (locked.current !== null) return;
      setFound(activeAnchor(list, { container, offset, bounds }));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const settle = () => {
      if (locked.current === null) return;
      clearTimeout(unlock.current);
      // a short pause after the last scroll event: the smooth scroll is over
      unlock.current = setTimeout(() => {
        locked.current = null;
        update();
      }, 120);
    };
    const onScroll = () => {
      settle();
      schedule();
    };
    update();
    container.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      container.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [containerOf, hrefKey, offset, bounds]);

  useEffect(() => () => clearTimeout(unlock.current), []);

  // the address bar: its section on page load, and again after Back / Forward
  const follow = useRef({ containerOf, hrefKey, offset });
  follow.current = { containerOf, hrefKey, offset };
  const loaded = useRef(false);
  useEffect(() => {
    if (!updateHash || typeof window === 'undefined') return;
    let frame = 0;
    const toHash = (behavior?: ScrollBehavior) => {
      frame = 0;
      const { containerOf: areaOf, hrefKey: key, offset: off } = follow.current;
      const href = hashAnchor(key ? key.split('\n') : [], window.location.hash);
      const target = href ? anchorTarget(href) : null;
      const container = areaOf();
      if (!target || !container) return;
      locked.current = href;
      setFound(href);
      scrollToAnchor(container, target, off, behavior);
      clearTimeout(unlock.current);
      unlock.current = setTimeout(() => {
        locked.current = null;
      }, 1000);
    };
    // popstate and hashchange can both come for one step back: one scroll
    const onHistory = () => {
      if (!frame) frame = requestAnimationFrame(() => toHash());
    };
    // once per mount; marked done only when it ran (a cancelled first effect run tries again)
    if (!loaded.current && !window.location.hash) loaded.current = true;
    else if (!loaded.current) {
      frame = requestAnimationFrame(() => {
        loaded.current = true;
        toHash('auto');
      });
    }
    window.addEventListener('popstate', onHistory);
    window.addEventListener('hashchange', onHistory);
    return () => {
      window.removeEventListener('popstate', onHistory);
      window.removeEventListener('hashchange', onHistory);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [updateHash]);

  const current = getCurrentAnchor ? getCurrentAnchor(found) : found;
  const reported = useRef(current);
  useEffect(() => {
    if (reported.current === current) return;
    reported.current = current;
    onChange?.(current);
  }, [current, onChange]);

  // horizontal row: fade the edges where more links hide, and keep the marked link in view (the row only)
  useEffect(() => {
    const row = rowRef.current;
    if (!horizontal || !row) return;
    const edge = () => setRowMask(row, rowEdgeMask(row));
    edge();
    row.addEventListener('scroll', edge, { passive: true });
    window.addEventListener('resize', edge);
    return () => {
      row.removeEventListener('scroll', edge);
      window.removeEventListener('resize', edge);
      setRowMask(row, '');
    };
  }, [horizontal, hrefKey]);
  useEffect(() => {
    const row = rowRef.current;
    const link = row?.querySelector<HTMLElement>('a[aria-current]');
    if (horizontal && row && link) revealInRow(row, link);
  }, [horizontal, current]);

  const go = (e: MouseEvent<HTMLAnchorElement>, item: AnchorItem) => {
    onClick?.(e, { href: item.href, title: item.title });
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const id = anchorId(item.href);
    const target = id === null ? null : document.getElementById(id);
    if (id !== null && !target) warnMissingAnchor(item.href);
    const container = containerOf();
    if (!target || !container) return;
    e.preventDefault();
    locked.current = item.href;
    setFound(item.href);
    scrollToAnchor(container, target, offset);
    if (updateHash) writeHash(item.href, replace);
    focusAnchorTarget(target);
    // no scroll at all (already there): unlock anyway
    clearTimeout(unlock.current);
    unlock.current = setTimeout(() => {
      locked.current = null;
    }, 1000);
  };

  const list = (links: AnchorItem[], depth: number): ReactNode => (
    <ul ref={depth === 0 ? rowRef : undefined} {...slot('list', anchorListClass({ direction, nested: depth > 0 }))}>
      {links.map((item) =>
        item && typeof item.href === 'string' ? (
          <li key={item.key ?? item.href} {...slot('item', ANCHOR_ITEM)}>
            <a
              href={item.href}
              onClick={(e) => go(e, item)}
              aria-current={item.href === current ? 'location' : undefined}
              title={horizontal && typeof item.title === 'string' ? item.title : undefined}
              {...slot('link', anchorLinkClass({ direction, active: item.href === current }), horizontal ? undefined : { paddingLeft: anchorIndent(depth) })}
            >
              {item.title}
            </a>
            {!horizontal && item.children?.length ? list(item.children, depth + 1) : null}
          </li>
        ) : null
      )}
    </ul>
  );

  if (!hrefs.length) return null;
  return (
    <nav aria-label={locale.label} {...rest} {...slot('root', anchorRootClass({ affix }), anchorRootStyle({ affix, direction, top: offsetTop }))}>
      {list(items, 0)}
    </nav>
  );
}
