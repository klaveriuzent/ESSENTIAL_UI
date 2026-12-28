import { Fragment, useEffect, useId, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { useControlled } from '../Form/context.ts';
import Input from '../Input/Input.tsx';
import Select from '../Select/Select.tsx';
import { pageItems, pageJump, pageRange } from '@klaveriuzent/essential-ui-core/Pagination/pageItems.js';
import { PAGINATION_PARTS, paginationLook, paginationRootClass } from '@klaveriuzent/essential-ui-core/recipes/pagination.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps, SlotProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, MouseEventHandler, ReactNode } from 'react';

/** Parts of a Pagination (classNames / styles keys; data-slot="pagination-<part>"). */
export type PaginationPart =
  | 'root'
  | 'total'
  | 'prev'
  | 'next'
  | 'item'
  | 'item-active'
  | 'jump'
  | 'simple'
  | 'page-of'
  | 'size-changer'
  | 'quick-jumper';

/** Kind of button passed to itemRender. */
export type PaginationItemType = 'page' | 'prev' | 'next' | 'jump-prev' | 'jump-next';

export interface PaginationProps extends Omit<HTMLAttributes<HTMLElement>, 'onChange' | 'className' | 'style'>, PartProps<PaginationPart> {
  /** Current page (controlled) */
  current?: number;
  /** Initial page. @default 1 */
  defaultCurrent?: number;
  /** Items per page (controlled) */
  pageSize?: number;
  /** Initial items per page. @default 10 */
  defaultPageSize?: number;
  /** Total number of items. @default 0 */
  total?: number;
  /** Called when the page or page size changes */
  onChange?: (page: number, pageSize: number) => void;
  /** Called when the page size changes */
  onShowSizeChange?: (current: number, size: number) => void;
  /** Page size select. @default total > 50 */
  showSizeChanger?: boolean;
  /** Page size options. @default [10, 20, 50, 100] */
  pageSizeOptions?: number[];
  /** "Go to" box to jump to a page. @default false */
  showQuickJumper?: boolean;
  /** Item count text: a function, or true for the locale's "1–10 of 230" */
  showTotal?: boolean | ((total: number, range: [number, number]) => ReactNode);
  /** Compact "< 3 / 12 >" version. @default false */
  simple?: boolean;
  /** Look: outlined = numbers in rounded squares, current page outlined; pills = round numbers, current page filled; minimal = "Page 3 of 12" with labelled Previous / Next buttons. @default 'outlined' */
  variant?: 'outlined' | 'pills' | 'minimal';
  /** Size. @default 'default' */
  size?: 'default' | 'small';
  /** Alignment. @default 'end' */
  align?: 'start' | 'center' | 'end';
  /** Hide when there is only one page. @default false */
  hideOnSinglePage?: boolean;
  /** Disabled. @default false */
  disabled?: boolean;
  /** Override built-in texts */
  locale?: ComponentLocaleProp<'Pagination'>;
  /** Replace a button: page numbers, previous / next, and the jump-5-pages buttons. Return originalElement to keep the built-in one */
  itemRender?: (page: number, type: PaginationItemType, originalElement: ReactNode) => ReactNode;
}

interface JumpButtonProps extends Partial<SlotProps> {
  dir: number;
  onClick: MouseEventHandler<HTMLButtonElement>;
  label: string;
  disabled: boolean;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight };

const DEFAULT_LOCALE = {
  itemsPerPage: '/ page',
  pageSize: 'Items per page',
  jumpTo: 'Go to',
  prevPage: 'Previous page',
  nextPage: 'Next page',
  prev5: 'Previous 5 pages',
  next5: 'Next 5 pages',
  // variant="minimal"
  prevText: 'Previous',
  nextText: 'Next',
  pageOf: (current: number, count: number) => `Page ${current} of ${count}`,
  // accessible names of the <nav> and of the simple form's page field
  ariaLabel: 'Pagination',
  pageLabel: 'Page',
  // showTotal={true}: the item count, "1–10 of 230"
  totalText: (from: number, to: number, total: number) => `${from}–${to} of ${total}`,
  // under a page field when the typed page does not exist
  jumpInvalid: (count: number) => `Pages 1–${count} only`,
};

/** Ellipsis that turns into a double arrow on hover. */
function JumpButton({ dir, onClick, label, className, disabled, ...slotProps }: JumpButtonProps) {
  const { ChevronsLeft, ChevronsRight } = useIcons(ICONS);
  const Icon = dir < 0 ? ChevronsLeft : ChevronsRight;
  return (
    <button type="button" title={label} aria-label={label} disabled={disabled} onClick={onClick} {...slotProps} className={cx('group/jump', className)}>
      {/* the arrow also shows on keyboard focus, not only on hover */}
      <span className={PAGINATION_PARTS.jumpDots}>•••</span>
      <Icon className={PAGINATION_PARTS.jumpIcon} />
    </button>
  );
}

/**
 * Pagination.
 *
 * @param {number} current / defaultCurrent
 * @param {number} pageSize / defaultPageSize
 * @param {number} total                     number of items
 * @param {(page, pageSize) => void} onChange
 * @param {(current, size) => void} onShowSizeChange
 * @param {boolean} showSizeChanger          default: when total > 50
 * @param {number[]} pageSizeOptions
 * @param {boolean|(total, [from, to]) => ReactNode} showTotal   true: the locale's "1–10 of 230"
 * @param {boolean} showQuickJumper          "Go to [ ]" input; Enter jumps, a page that does not exist shows a message
 * @param {boolean} simple                   "< 3 / 12 >" only
 * @param {'outlined'|'pills'|'minimal'} variant   look: outlined (default) = rounded square numbers, the
 *                                           current one outlined; pills = round page numbers, the current one
 *                                           filled; minimal = "Page 3 of 12" between labelled
 *                                           Previous / Next buttons, for narrow places and mobile
 * @param {'default'|'small'} size
 * @param {'start'|'center'|'end'} align
 * @param {boolean} hideOnSinglePage
 * @param {boolean} disabled
 * @param {object} locale                    override texts
 * @param {(page, type, originalElement) => ReactNode} itemRender   replace a button; type is 'page' | 'prev' |
 *                                           'next' | 'jump-prev' | 'jump-next'; return originalElement to keep it
 * @param {object} classNames / styles       class / style per part: root, total, prev, next, item, item-active,
 *                                           jump, simple, page-of, size-changer, quick-jumper
 *                                           (parts carry data-slot="pagination-<part>")
 * Defaults can come from <ConfigProvider components={{ Pagination: {...} }}>.
 */
export default function Pagination(props: PaginationProps) {
  const {
  current: currentProp,
  defaultCurrent = 1,
  pageSize: pageSizeProp,
  defaultPageSize = 10,
  total = 0,
  onChange,
  onShowSizeChange,
  showSizeChanger,
  pageSizeOptions = [10, 20, 50, 100],
  showTotal,
  showQuickJumper = false,
  simple = false,
  variant = 'outlined',
  size = 'default',
  align = 'end',
  hideOnSinglePage = false,
  disabled = false,
  locale: localeProp,
  itemRender,
  className,
  style,
  classNames,
  styles,
  ...rest
  } = useComponentProps('Pagination', props);
  const slot = slots('pagination', { className, style, classNames, styles });
  const { ChevronLeft, ChevronRight } = useIcons(ICONS);
  const locale = useComponentLocale('Pagination', DEFAULT_LOCALE, localeProp);
  const [pageSize, setPageSize] = useControlled(pageSizeProp, defaultPageSize);
  const [rawCurrent, setCurrent] = useControlled(currentProp, defaultCurrent);
  const count = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, rawCurrent), count);
  // null = not typing; the simple field then shows the current page
  const [jump, setJump] = useState<string | null>(null);
  // the typed page does not exist: the field shows a message instead of quietly moving to the nearest page
  const [jumpError, setJumpError] = useState(false);
  const errorId = useId();
  const navRef = useRef<HTMLElement>(null);
  // set when a page change starts from inside the pager: the focus may need a new place after it
  const refocus = useRef(false);
  const small = size === 'small';

  // After a page change from the pager, a focused button that is now disabled (prev on page 1, next on the last page)
  // or gone (a ••• button) would drop the focus to the page: it moves to the current page's button instead.
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    const nav = navRef.current;
    const active = document.activeElement as HTMLElement | null;
    if (!nav || (active && active !== document.body && !(nav.contains(active) && (active as HTMLButtonElement).disabled))) return;
    // the current page's button; in the simple and minimal forms the arrow that still works
    const target =
      nav.querySelector<HTMLElement>('[aria-current="page"]') ??
      nav.querySelector<HTMLElement>('[data-slot="pagination-next"]:not(:disabled), [data-slot="pagination-prev"]:not(:disabled)') ??
      nav.querySelector<HTMLElement>('button:not(:disabled), input:not(:disabled)');
    target?.focus();
  });

  if (hideOnSinglePage && count <= 1) return null;

  const go = (page: number, size: number = pageSize) => {
    const pages = Math.max(1, Math.ceil(total / size));
    const next = Math.min(Math.max(1, page), pages);
    if (next === current && size === pageSize) return;
    if (typeof document !== 'undefined' && navRef.current?.contains(document.activeElement)) refocus.current = true;
    setJump(null);
    setJumpError(false);
    setCurrent(next);
    onChange?.(next, size);
  };
  const changeSize = (size: number) => {
    setPageSize(size);
    onShowSizeChange?.(current, size);
    go(current, size);
  };
  // Enter in the "Go to" / simple field; leaving the field does not move the page
  const jumpTo = () => {
    const n = pageJump(jump, count);
    if (n === 'invalid') return setJumpError(true);
    setJumpError(false);
    if (n === null || n === current) return setJump(null);
    go(n);
  };
  const typeJump = (value: string) => {
    setJump(value.replace(/\D/g, ''));
    setJumpError(false);
  };
  const jumpField = {
    size: small ? ('small' as const) : ('middle' as const),
    disabled,
    onChange: (e: { target: { value: string } }) => typeJump(e.target.value),
    onPressEnter: jumpTo,
    status: jumpError ? ('error' as const) : undefined,
    'aria-describedby': jumpError ? errorId : undefined,
  };
  const jumpMessage = jumpError && (
    <span id={errorId} role="alert" className={PAGINATION_PARTS.jumpError}>
      {locale.jumpInvalid(count)}
    </span>
  );

  const [from, to] = pageRange(current, pageSize, total);
  const look = paginationLook({ size, variant, simple });
  const { minimal, button } = look;
  const sizes = [...new Set([...pageSizeOptions, pageSize])].sort((a, b) => a - b);
  // part props computed once per render, not per page button
  const itemProps = slot('item', button);
  const activeProps = slot('item', look.active);
  if (classNames?.['item-active']) activeProps.className = tw(activeProps.className, classNames['item-active']);
  if (styles?.['item-active']) activeProps.style = { ...activeProps.style, ...styles['item-active'] };
  const jumpProps = slot('jump', button);
  const render = (page: number, type: PaginationItemType, el: ReactNode) => (itemRender ? itemRender(page, type, el) : el);
  const prevButton = minimal ? (
    <button
      type="button"
      aria-label={locale.prevPage}
      disabled={disabled || current <= 1}
      onClick={() => go(current - 1)}
      {...slot('prev', look.prev)}
    >
      <ChevronLeft className={PAGINATION_PARTS.arrow} />
      {locale.prevText}
    </button>
  ) : (
    <button type="button" aria-label={locale.prevPage} disabled={disabled || current <= 1} onClick={() => go(current - 1)} {...slot('prev', button)}>
      <ChevronLeft className={PAGINATION_PARTS.arrow} />
    </button>
  );
  const nextButton = minimal ? (
    <button
      type="button"
      aria-label={locale.nextPage}
      disabled={disabled || current >= count}
      onClick={() => go(current + 1)}
      {...slot('next', look.next)}
    >
      {locale.nextText}
      <ChevronRight className={PAGINATION_PARTS.arrow} />
    </button>
  ) : (
    <button type="button" aria-label={locale.nextPage} disabled={disabled || current >= count} onClick={() => go(current + 1)} {...slot('next', button)}>
      <ChevronRight className={PAGINATION_PARTS.arrow} />
    </button>
  );

  return (
    <nav
      aria-label={locale.ariaLabel}
      {...rest}
      ref={navRef}
      {...slot('root', paginationRootClass({ align, disabled }))}
    >
      {showTotal && (
        <span {...slot('total', PAGINATION_PARTS.total)}>{typeof showTotal === 'function' ? showTotal(total, [from, to]) : locale.totalText(from, to, total)}</span>
      )}
      {/* "Page 4 of 20" read out when the page changes (the minimal variant shows it instead) */}
      {!minimal && (
        <span className={PAGINATION_PARTS.live} aria-live="polite" aria-atomic="true">
          {locale.pageOf(current, count)}
        </span>
      )}

      {minimal ? (
        <>
          {render(current - 1, 'prev', prevButton)}
          <span {...slot('page-of', PAGINATION_PARTS.pageOf)} aria-live="polite">
            {locale.pageOf(current, count)}
          </span>
          {render(current + 1, 'next', nextButton)}
        </>
      ) : (
        render(current - 1, 'prev', prevButton)
      )}

      {minimal ? null : simple ? (
        <span {...slot('simple', PAGINATION_PARTS.simple)}>
          <Input {...jumpField} value={jump ?? String(current)} aria-label={locale.pageLabel} className="w-12 text-center" />
          <span className="text-ink/65 dark:text-ink-dark/65">/</span>
          <span>{count}</span>
          {jumpMessage}
        </span>
      ) : (
        pageItems(current, count).map((p) => (
          <Fragment key={p}>
            {typeof p === 'number'
              ? render(
                  p,
                  'page',
                  <button
                    type="button"
                    aria-current={p === current ? 'page' : undefined}
                    disabled={disabled}
                    onClick={() => go(p)}
                    {...(p === current ? activeProps : itemProps)}
                  >
                    {p}
                  </button>
                )
              : render(
                  Math.min(Math.max(1, current + (p === 'prev-more' ? -5 : 5)), count),
                  p === 'prev-more' ? 'jump-prev' : 'jump-next',
                  <JumpButton
                    dir={p === 'prev-more' ? -1 : 1}
                    label={p === 'prev-more' ? locale.prev5 : locale.next5}
                    disabled={disabled}
                    onClick={() => go(current + (p === 'prev-more' ? -5 : 5))}
                    {...jumpProps}
                  />
                )}
          </Fragment>
        ))
      )}

      {!minimal && render(current + 1, 'next', nextButton)}

      {!simple && (showSizeChanger ?? total > 50) && (
        <Select
          size={small ? 'small' : 'middle'}
          disabled={disabled}
          value={pageSize}
          onChange={changeSize}
          aria-label={locale.pageSize}
          options={sizes.map((s) => ({ label: `${s} ${locale.itemsPerPage}`, value: s }))}
          className={slot.cls('size-changer', PAGINATION_PARTS.sizeChanger)}
          style={slot.sty('size-changer')}
        />
      )}

      {!simple && showQuickJumper && (
        <span {...slot('quick-jumper', PAGINATION_PARTS.quickJumper)}>
          {locale.jumpTo}
          <Input {...jumpField} value={jump ?? ''} aria-label={locale.jumpTo} className="w-14" />
          {jumpMessage}
        </span>
      )}
    </nav>
  );
}
