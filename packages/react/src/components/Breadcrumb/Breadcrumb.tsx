import { Fragment } from 'react';
import { ChevronDown, ChevronRight } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { BREADCRUMB_PARTS, breadcrumbMenuClass } from '@klaveriuzent/essential-ui-core/recipes/breadcrumb.js';
import Dropdown from '../Dropdown/Dropdown.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, Key, MouseEvent, ReactNode } from 'react';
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
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'Breadcrumb'>;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, ChevronRight };

const DEFAULT_LOCALE = { label: 'Breadcrumb' };

/**
 * Breadcrumb trail.
 *
 * @param {{title, href?, onClick?, menu?, className?}[]} items
 *        menu = Dropdown menu ({ items, onClick }) to jump to sibling pages
 * @param {React.ReactNode} separator   default a small chevron (›); '/' or any element works too
 * @param {(item, params, items, paths) => React.ReactNode} itemRender  custom rendering, e.g. router links
 * @param {object} params        passed to itemRender
 * @param {object} classNames / styles   class / style per part: root, list, item, link, current, text, separator
 *                                       (parts carry data-slot="breadcrumb-<part>")
 * Defaults can come from <ConfigProvider components={{ Breadcrumb: {...} }}>.
 */
export default function Breadcrumb(props: BreadcrumbProps) {
  const { locale: localeProp, items = [], separator: separatorProp, itemRender, params = {}, className, style, classNames, styles, ...rest } = useComponentProps('Breadcrumb', props);
  const slot = slots('breadcrumb', { className, style, classNames, styles });
  const { ChevronDown, ChevronRight } = useIcons(ICONS);
  const separator = separatorProp === undefined ? <ChevronRight /> : separatorProp;
  const locale = useComponentLocale('Breadcrumb', DEFAULT_LOCALE, localeProp);
  const paths: string[] = [];

  return (
    <nav aria-label={locale.label} {...rest} {...slot('root', BREADCRUMB_PARTS.root)}>
      <ol {...slot('list', BREADCRUMB_PARTS.list)}>
        {items.map((item, i) => {
          const last = i === items.length - 1;
          if (item.path) paths.push(item.path.replace(/^\//, ''));
          const href = item.href ?? (item.path ? `#/${paths.join('/')}` : undefined);

          let node: ReactNode;
          if (itemRender) {
            node = itemRender(item, params, items, [...paths]);
          } else if (last) {
            node = (
              <span aria-current="page" {...slot('current', BREADCRUMB_PARTS.current)}>
                {item.title}
              </span>
            );
          } else if (href || item.onClick) {
            node = (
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
          } else {
            node = <span {...slot('text', BREADCRUMB_PARTS.text)}>{item.title}</span>;
          }

          if (item.menu && !itemRender) {
            // the title itself opens the menu; no extra link styling around it
            node = (
              <Dropdown menu={item.menu} placement="bottomLeft">
                <span {...slot(last ? 'current' : 'link', breadcrumbMenuClass(last))}>
                  {item.title}
                  <ChevronDown className={BREADCRUMB_PARTS.menuIcon} />
                </span>
              </Dropdown>
            );
          }

          return (
            <Fragment key={item.key ?? i}>
              <li {...slot('item', cx(BREADCRUMB_PARTS.item, item.className))}>{node}</li>
              {!last && (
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
