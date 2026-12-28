import { Fragment, useRef, useState } from 'react';
import { ChevronDown, ChevronRight } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { BREADCRUMB_PARTS, breadcrumbMenuClass, breadcrumbVisible } from '@klaveriuzent/essential-ui-core/recipes/breadcrumb.js';
import Dropdown from '../Dropdown/Dropdown.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ButtonHTMLAttributes, HTMLAttributes, Key, KeyboardEvent, MouseEvent, ReactNode } from 'react';
import type { DropdownMenu } from '../Dropdown/Dropdown.tsx';

/** Parts of a Breadcrumb (classNames / styles keys; data-slot="breadcrumb-<part>"). */
export type BreadcrumbPart = 'root' | 'list' | 'item' | 'link' | 'current' | 'text' | 'separator';

export interface BreadcrumbItem {
  /** Unique key (defaults to the position) */
  key?: Key;
  /** Text, may contain an icon */
  title?: ReactNode;
  /** Link URL */
  href?: string;
  /** Path segment; joined with the previous items */
  path?: string;
  /** Called when clicked */
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
  /** Dropdown menu of sibling pages (Dropdown menu shape) */
  menu?: DropdownMenu;
  /** Custom divider after this item */
  separator?: ReactNode;
  /** Extra class on this item's <li> */
  className?: string;
}

export interface BreadcrumbProps extends Omit<HTMLAttributes<HTMLElement>, 'className' | 'style' | 'children'>, PartProps<BreadcrumbPart> {
  /** Trail items. @default [] */
  items?: BreadcrumbItem[];
  /** Divider. @default small chevron (›) */
  separator?: ReactNode;
  /** Custom item rendering, e.g. router links */
  itemRender?: { itemRender(item: BreadcrumbItem, params: Record<string, unknown>, items: BreadcrumbItem[], paths: string[]): ReactNode }['itemRender'];
  /** Passed to itemRender. @default {} */
  params?: Record<string, unknown>;
  /** Longest trail shown: beyond it the middle items fold into a "…" button that shows them again (the first item and the last maxItems - 1 stay). @default no limit */
  maxItems?: number;
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'Breadcrumb'>;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, ChevronRight };

const DEFAULT_LOCALE = {
  label: 'Breadcrumb',
  // the chevron button next to a link that also has a menu of sibling pages
  menu: 'Other pages',
  // the "…" button of a trail shortened by maxItems
  expand: 'Show the whole path',
};

type MenuButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { 'data-slot'?: string };

/**
 * A button that opens an item's menu: on click or tap (not on hover), and from the keyboard with Enter, Space or
 * ArrowDown, which also put the focus on the first entry. Escape and a pick give the focus back to the button.
 */
function MenuButton({ menu, children, ...buttonProps }: { menu: DropdownMenu; children: ReactNode } & MenuButtonProps) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const focusFirst = () =>
    requestAnimationFrame(() => popupRef.current?.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])')?.focus());
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'ArrowDown') return;
    // handled here: no click from Enter / Space, and the Dropdown around does not open it a second time
    e.preventDefault();
    e.stopPropagation();
    setOpen(true);
    focusFirst();
  };
  return (
    <Dropdown
      menu={menu}
      trigger={['click']}
      placement="bottomLeft"
      open={open}
      onOpenChange={(next) => {
        // a pick or Escape inside the menu: the focus goes back to the button, not to the page
        if (!next && popupRef.current?.contains(document.activeElement)) buttonRef.current?.focus();
        setOpen(next);
      }}
      popupRender={(node) => <div ref={popupRef}>{node}</div>}
    >
      <button
        type="button"
        ref={buttonRef}
        aria-haspopup="menu"
        aria-expanded={open}
        {...buttonProps}
        onKeyDown={onKeyDown}
        onKeyUp={(e) => e.key === ' ' && e.preventDefault()}
      >
        {children}
      </button>
    </Dropdown>
  );
}

/**
 * Breadcrumb trail.
 *
 * @param {{title, href?, onClick?, menu?, className?}[]} items
 *        menu = Dropdown menu ({ items, onClick }) to jump to sibling pages
 * @param {React.ReactNode} separator   default a small chevron (›); '/' or any element works too
 * @param {(item, params, items, paths) => React.ReactNode} itemRender  custom rendering, e.g. router links
 * @param {object} params        passed to itemRender
 * @param {number} maxItems      longest trail shown; the middle folds into a "…" button that shows it again
 * An item with a menu: the title is a button that opens it (click / tap, Enter, Space, ArrowDown); an item with
 * both a link and a menu keeps its link and gets a chevron button for the menu.
 * @param {object} classNames / styles   class / style per part: root, list, item, link, current, text, separator
 *                                       (parts carry data-slot="breadcrumb-<part>")
 * Defaults can come from <ConfigProvider components={{ Breadcrumb: {...} }}>.
 */
export default function Breadcrumb(props: BreadcrumbProps) {
  const { locale: localeProp, items = [], separator: separatorProp, itemRender, params = {}, maxItems, className, style, classNames, styles, ...rest } = useComponentProps('Breadcrumb', props);
  const slot = slots('breadcrumb', { className, style, classNames, styles });
  const { ChevronDown, ChevronRight } = useIcons(ICONS);
  const separator = separatorProp === undefined ? <ChevronRight /> : separatorProp;
  const locale = useComponentLocale('Breadcrumb', DEFAULT_LOCALE, localeProp);
  const [expanded, setExpanded] = useState(false);
  const listRef = useRef<HTMLOListElement>(null);
  const paths: string[] = [];
  // paths of every item, also the folded ones (an item's href joins the paths before it)
  const pathsAt = items.map((item) => {
    if (item.path) paths.push(item.path.replace(/^\//, ''));
    return [...paths];
  });
  const visible = breadcrumbVisible(items.length, maxItems, expanded);

  const expand = () => {
    setExpanded(true);
    // the focus goes to the first item that was folded away (the button is gone)
    requestAnimationFrame(() => {
      const li = listRef.current?.querySelectorAll<HTMLElement>(':scope > li:not([aria-hidden])')[1];
      const target = li?.querySelector<HTMLElement>('a[href], button') ?? li;
      if (target === li && li) li.tabIndex = -1;
      target?.focus();
    });
  };

  const renderItem = (item: BreadcrumbItem, i: number): ReactNode => {
    const last = i === items.length - 1;
    const itemPaths = pathsAt[i];
    const href = item.href ?? (item.path ? `#/${itemPaths.join('/')}` : undefined);
    if (itemRender) return itemRender(item, params, items, [...itemPaths]);

    const link = (href || item.onClick) && (
      <a
        href={href ?? '#'}
        onClick={(e) => {
          if (!href) e.preventDefault(); // onClick only: do not jump to "#"
          item.onClick?.(e);
        }}
        {...slot('link', BREADCRUMB_PARTS.link)}
      >
        {item.title}
      </a>
    );

    if (item.menu) {
      if (link && !last) {
        // a link with a menu: the link still goes to its page; a chevron button next to it opens the menu
        return (
          <>
            {link}
            <MenuButton menu={item.menu} aria-label={typeof item.title === 'string' ? `${locale.menu}: ${item.title}` : locale.menu} className={BREADCRUMB_PARTS.menuButton}>
              <ChevronDown />
            </MenuButton>
          </>
        );
      }
      // the title itself opens the menu; the last one is still the current page
      return (
        <MenuButton menu={item.menu} aria-current={last ? 'page' : undefined} {...slot(last ? 'current' : 'link', breadcrumbMenuClass(last))}>
          {item.title}
          <ChevronDown className={BREADCRUMB_PARTS.menuIcon} />
        </MenuButton>
      );
    }
    if (last) {
      return (
        <span aria-current="page" {...slot('current', BREADCRUMB_PARTS.current)}>
          {item.title}
        </span>
      );
    }
    return link || <span {...slot('text', BREADCRUMB_PARTS.text)}>{item.title}</span>;
  };

  return (
    <nav aria-label={locale.label} {...rest} {...slot('root', BREADCRUMB_PARTS.root)}>
      <ol ref={listRef} {...slot('list', BREADCRUMB_PARTS.list)}>
        {visible.map((i, at) => {
          const lastShown = at === visible.length - 1;
          if (i === null) {
            // the divider after the fold is the one of the last folded item
            const folded = items[(visible[at + 1] ?? 1) - 1];
            return (
              <Fragment key="eui-ellipsis">
                <li {...slot('item', BREADCRUMB_PARTS.item)}>
                  <button type="button" aria-label={locale.expand} title={locale.expand} onClick={expand} className={BREADCRUMB_PARTS.ellipsis}>
                    …
                  </button>
                </li>
                <li aria-hidden="true" {...slot('separator', BREADCRUMB_PARTS.separator)}>
                  {folded?.separator ?? separator}
                </li>
              </Fragment>
            );
          }
          const item = items[i];
          return (
            <Fragment key={item.key ?? i}>
              <li {...slot('item', cx(BREADCRUMB_PARTS.item, item.className))}>{renderItem(item, i)}</li>
              {!lastShown && (
                <li aria-hidden="true" {...slot('separator', BREADCRUMB_PARTS.separator)}>
                  {item.separator ?? separator}
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
