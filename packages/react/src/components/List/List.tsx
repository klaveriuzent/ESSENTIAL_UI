import { Children, createContext, Fragment, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import {
  LIST_ALL_LOADED,
  LIST_EMPTY,
  LIST_ITEM_ACTION,
  LIST_ITEM_MAIN,
  LIST_ITEM_MAIN_HORIZONTAL,
  LIST_META_AVATAR,
  LIST_META_CONTENT,
  LIST_META_DESCRIPTION,
  LIST_META_ROOT,
  LIST_META_TITLE,
  LIST_SKELETON_AVATAR,
  LIST_SKELETON_BAR,
  LIST_SKELETON_ITEM,
  LIST_SR_ONLY,
  LIST_STATE,
  LIST_STATE_ERROR_IMAGE,
  LIST_STATE_IMAGE,
  LIST_STATE_TEXT,
  LIST_STATE_TITLE,
  listBandClass,
  listBodyState,
  listGridColumns,
  listItemActionsClass,
  listItemClass,
  listItemExtraClass,
  listItemsClass,
  listLoadMoreClass,
  listPageRange,
  listPaginationClass,
  listRootClass,
  listSkeletonCount,
  listText,
} from '@klaveriuzent/essential-ui-core/recipes/list.js';
import type { ListItemLayout, ListItemMetaPart, ListItemPart, ListPart, ListSize } from '@klaveriuzent/essential-ui-core/recipes/list.js';
import { pickResponsive, useBreakpoint } from '../../lib/breakpoints.ts';
import { CircleAlert, FilterX, RotateCw, SearchX } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import Button from '../Button/Button.tsx';
import Empty from '../Empty/Empty.tsx';
import Pagination from '../Pagination/Pagination.tsx';
import type { PaginationProps } from '../Pagination/Pagination.tsx';
import Spin from '../Spin/Spin.tsx';
import type { SpinProps } from '../Spin/Spin.tsx';
import type { HTMLAttributes, Key, ReactNode } from 'react';

export type { ListItemLayout, ListItemMetaPart, ListItemPart, ListPart, ListSize };

/** Items as a grid of cards: columns per screen width and the gap. */
export interface ListGridConfig {
  /** Gap between cards in pixels: one number, or [horizontal, vertical]. @default 16 */
  gutter?: number | [number, number];
  /** Columns from sm up (the widths below win); a phone (xs) gets one column unless xs is set. */
  column?: number;
  xs?: number;
  sm?: number;
  md?: number;
  lg?: number;
  xl?: number;
  xxl?: number;
}

/** Paging of a List: Pagination props plus where it sits. */
export interface ListPaginationConfig extends PaginationProps {
  /** Above, below or both. @default 'bottom' */
  position?: 'top' | 'bottom' | 'both';
}

/** Texts of a List (all optional; the ConfigProvider locale fills the rest). */
export interface ListLocale {
  /** No items: a text (shown in an Empty) or any element. */
  emptyText?: ReactNode;
  /** No items while a search or filter is active. */
  noResultsText?: ReactNode;
  /** No items for the search term `filtered`. */
  noResultsFor?: string | ((query: string) => string);
  clearFilters?: string;
  loadError?: string;
  retry?: string;
  loadMore?: string;
  allLoaded?: string;
  /** Read out after a load-more brought new items. */
  loadedMore?: string | ((count: number) => string);
  /** Read out after a page change. */
  rangeTotal?: string | ((from: number, to: number, total: number) => string);
}

export interface ListProps<T = unknown> extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>, PartProps<ListPart> {
  /** The items. */
  dataSource?: T[];
  /** Draws one item, usually a <List.Item>. Name icon-only or repeated actions after the item, e.g. aria-label="Open PR-0456". */
  renderItem?: (item: T, index: number) => ReactNode;
  /** Key of an item: a field name or a function. @default 'key', then the index */
  rowKey?: keyof T | ((item: T) => Key);
  /** Band above the items; it also names the list for screen readers. */
  header?: ReactNode;
  /** Band below the items. */
  footer?: ReactNode;
  /** Border around the list. @default false */
  bordered?: boolean;
  /** Lines between items. @default true */
  split?: boolean;
  /** Spacing of items. @default 'default' */
  size?: ListSize;
  /** horizontal: actions on the right (under the content on a phone); vertical: actions under the content and room for a large extra (an image). @default 'horizontal' */
  itemLayout?: ListItemLayout;
  /** Items as a grid of cards. */
  grid?: ListGridConfig;
  /** Loading: placeholder items while there are no items yet, a spinner over the items otherwise (true or Spin props). The items cannot be reached while loading. */
  loading?: boolean | SpinProps;
  /** The items could not be loaded: true, or the reason to show (text or element). Shows the message and a "Reload" button (with onRetry). @default false */
  error?: boolean | ReactNode;
  /** Called by the "Reload" button of the error state; without it the button is left out. */
  onRetry?: () => void;
  /** A search or filter is active: an empty list says "no results" instead of "no data". A text is the search term, named in the message. */
  filtered?: boolean | string;
  /** Called by the "Clear filters" button of the no-results state; without it the button is left out. */
  onClearFilters?: () => void;
  /** Paging: Pagination props, or false for none. Shows "1–10 of 25" unless showTotal is false. With `total` the data is one server page and is not cut. @default false */
  pagination?: false | ListPaginationConfig;
  /** Under the items, e.g. a "Load more" button of your own (wins over onLoadMore). */
  loadMore?: ReactNode;
  /** A built-in "Load more" button under the items. Return the promise of the load: the button shows it is loading and ignores clicks until it settles. The new items are read out. */
  onLoadMore?: () => void | Promise<unknown>;
  /** More items can be loaded; false swaps the button for "All items are shown". @default true */
  hasMore?: boolean;
  /** The load-more is running (when onLoadMore does not return a promise). */
  loadingMore?: boolean;
  /** Texts: emptyText is a text (shown in an Empty) or any element. */
  locale?: ListLocale;
  /** Items written by hand instead of dataSource. */
  children?: ReactNode;
}

const DEFAULT_LOCALE = {
  emptyText: 'No data' as ReactNode,
  noResultsText: 'No items match the search or filters' as ReactNode,
  noResultsFor: (query: string) => `No items match “${query}”`,
  clearFilters: 'Clear filters',
  loadError: 'The items could not be loaded',
  retry: 'Reload',
  loadMore: 'Load more',
  allLoaded: 'All items are shown',
  loadedMore: (count: number) => (count === 1 ? '1 new item loaded' : `${count} new items loaded`),
  rangeTotal: (from: number, to: number, total: number) => `Items ${from}–${to} of ${total}`,
};
type ResolvedLocale = Required<ListLocale>;

const ICONS = { CircleAlert, FilterX, RotateCw, SearchX };

interface ListContextValue {
  size: ListSize;
  bordered: boolean;
  split: boolean;
  layout: ListItemLayout;
  grid: boolean;
}
const ListContext = createContext<ListContextValue>({ size: 'default', bordered: false, split: true, layout: 'horizontal', grid: false });

const keyOf = <T,>(item: T, index: number, rowKey?: keyof T | ((item: T) => Key)): Key => {
  if (typeof rowKey === 'function') return rowKey(item);
  const field = rowKey ?? ('key' as keyof T);
  const v = item && typeof item === 'object' ? (item as Record<PropertyKey, unknown>)[field as PropertyKey] : undefined;
  return typeof v === 'string' || typeof v === 'number' ? v : index;
};

const isThenable = (v: unknown): v is PromiseLike<unknown> => !!v && typeof (v as PromiseLike<unknown>).then === 'function';

/**
 * A simple list of items: people, files, notifications, recent documents. Each item is a
 * <List.Item> with <List.Item.Meta> (avatar, title, description), actions and an extra. Lighter than
 * a Table when the rows need no columns; `grid` lays the items out as cards.
 * Defaults for every List can come from <ConfigProvider components={{ List: {...} }}>.
 */
function List<T = unknown>(props: ListProps<T>) {
  const {
    dataSource,
    renderItem,
    rowKey,
    header,
    footer,
    bordered = false,
    split = true,
    size = 'default',
    itemLayout = 'horizontal',
    grid,
    loading = false,
    error = false,
    onRetry,
    filtered = false,
    onClearFilters,
    pagination = false,
    loadMore,
    onLoadMore,
    hasMore = true,
    loadingMore,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    children,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('List', props);
  const locale = useComponentLocale('List', DEFAULT_LOCALE, localeProp as Partial<typeof DEFAULT_LOCALE> | undefined) as ResolvedLocale;
  const icons = useIcons(ICONS);
  const slot = slots('list', { className, style, classNames, styles });
  const screens = useBreakpoint();
  const headerId = useId();
  const rootRef = useRef<HTMLDivElement>(null);

  const paged = pagination !== false && pagination !== undefined;
  const [innerPage, setInnerPage] = useState(paged ? (pagination.defaultCurrent ?? 1) : 1);
  const [innerSize, setInnerSize] = useState(paged ? (pagination.pageSize ?? pagination.defaultPageSize ?? 10) : 10);
  const data = dataSource ?? [];
  const total = paged && pagination.total !== undefined ? pagination.total : data.length;
  const current = paged ? (pagination.current ?? innerPage) : 1;
  const pageSize = paged ? (pagination.pageSize ?? innerSize) : data.length || 1;
  // with `total` the data is already one page from the server
  const [start, end] = paged && pagination.total === undefined ? listPageRange(data.length, current, pageSize) : [0, data.length];
  const shown = data.slice(start, end);

  const columns = grid ? (pickResponsive<number>(listGridColumns(grid), screens, grid.column ?? 1) ?? 1) : 0;
  const [gapX, gapY] = grid ? (Array.isArray(grid.gutter) ? grid.gutter : [grid.gutter ?? 16, grid.gutter ?? 16]) : [0, 0];

  const ctx: ListContextValue = { size, bordered, split, layout: itemLayout, grid: !!grid };
  const items = renderItem
    ? shown.map((item, i) => <Fragment key={keyOf(item, start + i, rowKey)}>{renderItem(item, start + i)}</Fragment>)
    : children;
  const empty = renderItem ? shown.length === 0 : !children || (Array.isArray(children) && children.length === 0);
  const spin = loading === true ? {} : loading || null;
  const state = listBodyState({ loading: !!spin, error: error !== false && error !== null && error !== undefined, count: empty ? 0 : 1, filtered: !!filtered });

  // --- what screen readers hear: new items after a load-more, the range after a page change
  const [announce, setAnnounce] = useState('');
  // the same text again is still read out
  const say = useCallback((text: string) => setAnnounce((prev) => (prev === text ? `${text}\u00a0` : text)), []);

  // --- the built-in "Load more"
  const builtInMore = (loadMore === undefined || loadMore === null) && !!onLoadMore;
  const itemCount = renderItem ? data.length : Children.count(children);
  const [pending, setPending] = useState(false);
  const busy = loadingMore ?? pending;
  const busyRef = useRef(false);
  const mounted = useRef(true);
  const waiting = useRef<number | null>(null); // the item count when the last load-more started
  const [clicks, setClicks] = useState(0);
  const moreHadFocus = useRef(false);
  const doneRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const runLoadMore = () => {
    if (busyRef.current || busy || !onLoadMore) return;
    waiting.current = itemCount;
    setClicks((n) => n + 1);
    const result = onLoadMore();
    if (!isThenable(result)) return;
    busyRef.current = true;
    setPending(true);
    const settle = () => {
      busyRef.current = false;
      if (mounted.current) setPending(false);
    };
    // a rejected load only ends the loading state; show the failure with `error`
    result.then(settle, () => {
      waiting.current = null;
      settle();
    });
  };
  useEffect(() => {
    if (waiting.current === null || busy) return;
    const added = itemCount - waiting.current;
    waiting.current = null;
    if (added > 0) say(listText(locale.loadedMore, added) + (hasMore ? '' : `. ${locale.allLoaded}`));
  }, [itemCount, busy, clicks, hasMore, locale.loadedMore, locale.allLoaded, say]);
  // the button went away while focused (all items loaded): the focus goes to "All items are shown", not to the page
  useLayoutEffect(() => {
    if (hasMore || !moreHadFocus.current) return;
    moreHadFocus.current = false;
    const active = typeof document === 'undefined' ? null : document.activeElement;
    if (!active || active === document.body) doneRef.current?.focus();
  }, [hasMore]);

  // --- after a page change from the pager below the items: back to the start of the list
  const scrollToTop = useRef(false);
  useEffect(() => {
    if (!scrollToTop.current) return;
    scrollToTop.current = false;
    const root = rootRef.current;
    if (root && root.getBoundingClientRect().top < 0) root.scrollIntoView?.({ block: 'start' });
  }, [current]);

  const pager = (top: boolean) => {
    if (!paged) return null;
    const { position = 'bottom', onChange, onShowSizeChange, align = 'end', showTotal = true, ...pagerProps } = pagination;
    if (top ? position === 'bottom' : position === 'top') return null;
    return (
      <div {...slot('pagination', listPaginationClass(align, top))}>
        <Pagination
          {...pagerProps}
          showTotal={showTotal}
          current={current}
          pageSize={pageSize}
          total={total}
          onChange={(page, sizeNow) => {
            if (pagination.current === undefined) setInnerPage(page);
            if (pagination.pageSize === undefined) setInnerSize(sizeNow);
            if (!top) scrollToTop.current = true;
            const from = total > 0 ? (page - 1) * sizeNow + 1 : 0;
            say(listText(locale.rangeTotal, Math.min(from, total), Math.min(total, page * sizeNow), total));
            onChange?.(page, sizeNow);
          }}
          onShowSizeChange={onShowSizeChange}
        />
      </div>
    );
  };

  const hasHeader = header !== undefined && header !== null;
  let body: ReactNode;
  if (state === 'skeleton') {
    body = (
      <ul aria-hidden="true" {...slot('skeleton', listItemsClass())}>
        {Array.from({ length: listSkeletonCount(paged ? pageSize : undefined) }, (_, i) => (
          <li key={i} className={cx(listItemClass({ size, bordered, split, layout: 'horizontal' }), LIST_SKELETON_ITEM)}>
            <span className={LIST_SKELETON_AVATAR} />
            <span className="flex min-w-0 flex-1 flex-col gap-2">
              <span className={LIST_SKELETON_BAR} style={{ width: `${55 - i * 10}%` }} />
              <span className={LIST_SKELETON_BAR} style={{ width: `${80 - i * 8}%` }} />
            </span>
          </li>
        ))}
      </ul>
    );
  } else if (state === 'error') {
    body = (
      <div role="alert" {...slot('error', LIST_STATE)}>
        <span aria-hidden="true" className={LIST_STATE_ERROR_IMAGE}>
          <icons.CircleAlert />
        </span>
        <span className={LIST_STATE_TITLE}>{locale.loadError}</span>
        {error !== true && <span className={LIST_STATE_TEXT}>{error as ReactNode}</span>}
        {onRetry && (
          <Button icon={<icons.RotateCw />} onClick={onRetry} className="mt-1">
            {locale.retry}
          </Button>
        )}
      </div>
    );
  } else if (state === 'noResults') {
    const query = typeof filtered === 'string' ? filtered.trim() : '';
    body = (
      <div {...slot('empty', LIST_EMPTY)}>
        <Empty
          image={
            <span aria-hidden="true" className={LIST_STATE_IMAGE}>
              <icons.SearchX />
            </span>
          }
          description={query ? listText(locale.noResultsFor, query) : locale.noResultsText}
        >
          {onClearFilters && (
            <Button icon={<icons.FilterX />} onClick={onClearFilters}>
              {locale.clearFilters}
            </Button>
          )}
        </Empty>
      </div>
    );
  } else if (state === 'empty') {
    body = <div {...slot('empty', LIST_EMPTY)}>{typeof locale.emptyText === 'string' ? <Empty description={locale.emptyText} image="simple" /> : locale.emptyText}</div>;
  } else {
    body = (
      <ul
        aria-labelledby={hasHeader ? headerId : undefined}
        {...slot('items', listItemsClass({ grid: !!grid }), grid ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, columnGap: gapX, rowGap: gapY } : undefined)}
      >
        {items}
      </ul>
    );
  }

  let moreBand: ReactNode = null;
  if (!builtInMore) moreBand = loadMore;
  else if (hasMore)
    moreBand = (
      <span
        className="contents"
        onFocus={() => (moreHadFocus.current = true)}
        onBlur={(e) => {
          // a blur to another element (not the button being removed) clears the mark
          if (e.relatedTarget) moreHadFocus.current = false;
        }}
      >
        <Button loading={busy} onClick={runLoadMore}>
          {locale.loadMore}
        </Button>
      </span>
    );
  else if (state === 'items')
    moreBand = (
      <span ref={doneRef} tabIndex={-1} className={LIST_ALL_LOADED}>
        {locale.allLoaded}
      </span>
    );

  return (
    <ListContext.Provider value={ctx}>
      <div {...rest} ref={rootRef} {...slot('root', listRootClass({ bordered }))}>
        {hasHeader && (
          <div id={headerId} {...slot('header', listBandClass({ bordered, size }))}>
            {header}
          </div>
        )}
        {pager(true)}
        {spin ? (
          <Spin spinning {...spin}>
            {/* the items behind the spinner cannot be clicked nor reached with Tab */}
            <div inert>{body}</div>
          </Spin>
        ) : (
          body
        )}
        {moreBand !== undefined && moreBand !== null && moreBand !== false && <div {...slot('loadMore', listLoadMoreClass(bordered))}>{moreBand}</div>}
        {pager(false)}
        {footer !== undefined && footer !== null && <div {...slot('footer', listBandClass({ bordered, size, footer: true }))}>{footer}</div>}
        {(paged || builtInMore) && (
          <div role="status" className={LIST_SR_ONLY}>
            {announce}
          </div>
        )}
      </div>
    </ListContext.Provider>
  );
}

export interface ListItemProps extends Omit<HTMLAttributes<HTMLLIElement>, 'className' | 'style' | 'children'>, PartProps<ListItemPart> {
  /** Actions: at the end (horizontal) or under the content (vertical), with a line between them. */
  actions?: ReactNode[];
  /** Extra content: at the end, e.g. an amount or a status; in the vertical layout a picture on the right. */
  extra?: ReactNode;
  children?: ReactNode;
}

/** One item of a List. */
function ListItem(props: ListItemProps) {
  const { actions, extra, className, style, classNames, styles, children, ...rest } = useComponentProps('List.Item', props);
  const ctx = useContext(ListContext);
  const slot = slots('list-item', { className, style, classNames, styles });
  const actionList =
    actions && actions.length > 0 ? (
      <ul {...slot('actions', listItemActionsClass(ctx.layout))}>
        {actions.map((a, i) => (
          <li key={i} {...slot('action', LIST_ITEM_ACTION)}>
            {a}
          </li>
        ))}
      </ul>
    ) : null;
  const extraBox = extra !== undefined && extra !== null ? <div {...slot('extra', listItemExtraClass(ctx.layout))}>{extra}</div> : null;
  const itemClass = listItemClass({ size: ctx.size, bordered: ctx.bordered, split: ctx.split, layout: ctx.layout, grid: ctx.grid });
  if (ctx.layout === 'vertical') {
    return (
      <li {...rest} {...slot('root', itemClass)}>
        <div {...slot('main', LIST_ITEM_MAIN)}>
          {children}
          {actionList}
        </div>
        {extraBox}
      </li>
    );
  }
  return (
    <li {...rest} {...slot('root', itemClass)}>
      <div {...slot('main', LIST_ITEM_MAIN_HORIZONTAL)}>{children}</div>
      {extraBox}
      {actionList}
    </li>
  );
}

export interface ListItemMetaProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'title' | 'children'>, PartProps<ListItemMetaPart> {
  /** Picture on the left, usually an Avatar. */
  avatar?: ReactNode;
  /** Title (a link to the record, a name). */
  title?: ReactNode;
  /** Line(s) under the title. */
  description?: ReactNode;
}

/** Avatar, title and description of a List.Item. */
function ListItemMeta(props: ListItemMetaProps) {
  const { avatar, title, description, className, style, classNames, styles, ...rest } = useComponentProps('List.Item.Meta', props);
  const slot = slots('list-item-meta', { className, style, classNames, styles });
  return (
    <div {...rest} {...slot('root', LIST_META_ROOT)}>
      {avatar !== undefined && avatar !== null && <div {...slot('avatar', LIST_META_AVATAR)}>{avatar}</div>}
      <div {...slot('content', LIST_META_CONTENT)}>
        {title !== undefined && title !== null && <div {...slot('title', LIST_META_TITLE)}>{title}</div>}
        {description !== undefined && description !== null && <div {...slot('description', LIST_META_DESCRIPTION)}>{description}</div>}
      </div>
    </div>
  );
}

ListItem.Meta = ListItemMeta;
List.Item = ListItem;

export default List;
