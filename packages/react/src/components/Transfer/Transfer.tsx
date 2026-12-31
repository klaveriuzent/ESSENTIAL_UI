import { isValidElement, useContext, useEffect, useId, useRef, useState } from 'react';
import ChoiceBox from '../../lib/choiceBox.tsx';
import { ChevronLeft, ChevronRight, Search, X } from '../../lib/icons.tsx';
import { useNarrow } from '../../lib/useNarrow.ts';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { announce } from '@klaveriuzent/essential-ui-core/Button/a11y.js';
import Button from '../Button/Button.tsx';
import { FormItemContext, nameProps, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import Input from '../Input/Input.tsx';
import {
  filterItems,
  focusIndexAfterMove,
  hiddenTicked,
  moveKeys,
  pageOf,
  rowKeyStep,
  selectionState,
  splitLists,
  undoMove,
} from '@klaveriuzent/essential-ui-core/Transfer/transferUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { FieldStatus } from '../Form/context.ts';
import type { HTMLAttributes, KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react';
import type { TransferItem as CoreTransferItem, TransferKey, TransferMove } from '@klaveriuzent/essential-ui-core/Transfer/transferUtils.js';

export type { TransferKey };

/** Parts of a Transfer (classNames / styles keys; data-slot="transfer-<part>"). */
export type TransferPart =
  | 'root'
  | 'list'
  | 'list-header'
  | 'list-title'
  | 'search'
  | 'list-body'
  | 'item'
  | 'pagination'
  | 'list-footer'
  | 'operation'
  | 'notice';

/** Which list: the source (left) or the target (right). */
export type TransferDirection = 'left' | 'right';

/** One item of a Transfer; other fields pass through to render / filterOption. */
export interface TransferItem extends CoreTransferItem {
  /** Unique key */
  key: TransferKey;
  /** Row text */
  title?: ReactNode;
  /** Second line under the title */
  description?: ReactNode;
  /** Cannot be ticked or moved */
  disabled?: boolean;
  /** With disabled: why, shown under the row and read with its checkbox */
  disabledReason?: ReactNode;
}

export interface TransferProps<T extends TransferItem = TransferItem>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'className' | 'style'>,
    PartProps<TransferPart> {
  /** Every item. @default [] */
  dataSource?: T[];
  /** Keys in the right list (controlled) */
  targetKeys?: TransferKey[];
  /** Keys in the right list at the start. @default [] */
  defaultTargetKeys?: TransferKey[];
  /** After items move */
  onChange?: (targetKeys: TransferKey[], direction: TransferDirection, moveKeys: TransferKey[]) => void;
  /** Ticked keys on both sides (controlled) */
  selectedKeys?: TransferKey[];
  /** Ticked keys at the start. @default [] */
  defaultSelectedKeys?: TransferKey[];
  /** When the ticks change */
  onSelectChange?: (sourceSelectedKeys: TransferKey[], targetSelectedKeys: TransferKey[]) => void;
  /** Titles of both lists; their text also names the move buttons (else locale.source / locale.target) */
  titles?: ReactNode[];
  /** Custom row content (default: title + description) */
  render?: { bivarianceHack(item: T): ReactNode }['bivarianceHack'];
  /** Plain text of an item for screen reader texts such as the remove button (default: text of title, else key) */
  itemLabel?: { bivarianceHack(item: T): string }['bivarianceHack'];
  /** Search box above each list. Ticks stay when the search changes; the move button moves every ticked item, also ones the search hides. @default false */
  showSearch?: boolean;
  /** Custom match */
  filterOption?: { bivarianceHack(query: string, item: T): boolean }['bivarianceHack'];
  /** Only move right; right rows get a remove button. @default false */
  oneWay?: boolean;
  /** Height of each list body in px. @default 240 */
  listHeight?: number;
  /** Rows per page in each list; a pager ("1–50 of 320") shows under a longer list. Off when not set */
  pageSize?: number;
  /** After a move, a note "3 items moved to …" with an Undo button stays until closed. @default true */
  undo?: boolean;
  /** Content under each list, e.g. a button or a note; direction 'left' / 'right' tells which list. Return null for no footer */
  footer?: (info: { direction: TransferDirection }) => ReactNode;
  /** Disabled; can come from Form */
  disabled?: boolean;
  /** Validation status; can come from Form */
  status?: FieldStatus;
  /** Texts, e.g. moveTo(n, list), moved(n, list), selected(n, total), notFound, noMatch(query), source, target */
  locale?: ComponentLocaleProp<'Transfer'>;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronLeft, ChevronRight, Search, X };

// px: a Transfer narrower than this puts its lists above each other
const STACK_BELOW = 520;

const DEFAULT_LOCALE: ComponentLocale<'Transfer'> = {
  items: (n) => `${n} ${n === 1 ? 'item' : 'items'}`,
  selected: (n, total) => `${n} of ${total} selected`,
  hidden: (n) => `${n} hidden by search`,
  searchPlaceholder: 'Search',
  notFound: 'No items yet',
  noMatch: (query) => `Nothing matches "${query}"`,
  clearSearch: 'Clear search',
  selectAll: 'Select all',
  selectAllIn: (list) => `Select all in ${list}`,
  selectAllResults: (n, list) => `Select all ${n} results in ${list}`,
  moveRight: 'Move to the target list',
  moveLeft: 'Move to the source list',
  moveTo: (n, list) => (n ? `Move ${n} ${n === 1 ? 'item' : 'items'} to ${list}` : `Move to ${list}`),
  moveHint: 'Tick items first',
  moved: (n, list) => `${n} ${n === 1 ? 'item' : 'items'} moved to ${list}`,
  undo: 'Undo',
  dismiss: 'Close',
  remove: (title) => `Remove ${title}`,
  source: 'Available',
  target: 'Selected',
  range: (from, to, total) => `${from}–${to} of ${total}`,
  prevPage: 'Previous page',
  nextPage: 'Next page',
};

/** Plain text of a node: strings and numbers inside it, elements walked through their children. */
function textOf(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (isValidElement(node)) return textOf((node.props as { children?: ReactNode }).children);
  return '';
}

// the focusable control of a row (checkbox, or the remove button of a one-way target row)
const ROW_CONTROL = '[data-transfer-control]:not(:disabled)';

/**
 * Two lists side by side: tick items on one side and move them to the other, e.g. which users join
 * an approver group or which materials a contract covers. The value is the keys on the right.
 * Below 640 px the lists stack and the move buttons point down / up.
 *
 * @param {{ key, title, description?, disabled?, disabledReason? }[]} dataSource
 * @param {string[]} targetKeys / defaultTargetKeys    keys in the right list
 * @param {(targetKeys, direction: 'left'|'right', moveKeys) => void} onChange
 * @param {string[]} selectedKeys / defaultSelectedKeys  ticked keys on both sides
 * @param {(sourceSelectedKeys, targetSelectedKeys) => void} onSelectChange
 * @param {[ReactNode, ReactNode]} titles   also name the move buttons ("Move 3 items to <title>")
 * @param {(item) => ReactNode} render   row content (default: title + description)
 * @param {(item) => string} itemLabel   plain text of an item for screen reader texts
 * @param {boolean} showSearch  ticks survive a search; moving moves every ticked item, hidden or not
 * @param {(query, item) => boolean} filterOption
 * @param {boolean} oneWay       only move right; right rows get a remove button
 * @param {number} listHeight    height of each list body in px (default 240)
 * @param {number} pageSize      rows per page in each list (default: no paging)
 * @param {boolean} undo         note with Undo after a move (default true)
 * @param {(info: { direction: 'left'|'right' }) => ReactNode} footer   content under each list
 * @param {object} classNames / styles   class / style per part: root, list (each side), list-header,
 *                               list-title, search, list-body, item (one row), pagination, list-footer,
 *                               operation (the move buttons), notice (the note after a move)
 * Other props (aria-*, data-*, ...) reach the root. Defaults for every Transfer can come from
 * <ConfigProvider components={{ Transfer: {...} }}>.
 */
export default function Transfer<T extends TransferItem = TransferItem>(props: TransferProps<T>) {
  const {
    dataSource = [],
    targetKeys: targetProp,
    defaultTargetKeys = [],
    onChange,
    selectedKeys: selectedProp,
    defaultSelectedKeys = [],
    onSelectChange,
    titles = [],
    render,
    itemLabel,
    showSearch = false,
    filterOption,
    oneWay = false,
    listHeight = 240,
    pageSize,
    undo = true,
    footer,
    disabled: _disabled,
    status: statusProp,
    locale: localeProp,
    id: idProp,
    className,
    style,
    classNames,
    styles,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  } = useComponentProps('Transfer', props);
  const { ChevronLeft, ChevronRight, Search, X } = useIcons(ICONS);
  const locale = useComponentLocale('Transfer', DEFAULT_LOCALE, localeProp);
  const preset = useFieldPreset('Transfer');
  const field = useFieldProps({ disabled: props.disabled, status: statusProp, id: idProp, preset });
  const item = useContext(FormItemContext);
  const slot = slots('transfer', { className, style, classNames, styles });
  const disabled = field.disabled;
  const [targetKeys, setTarget] = useControlled(targetProp, defaultTargetKeys);
  const [selected, setSelected] = useControlled(selectedProp, defaultSelectedKeys);
  const [queries, setQueries] = useState(['', '']);
  const [pages, setPages] = useState([0, 0]);
  const [notice, setNotice] = useState<(TransferMove & { text: string }) | null>(null);
  const baseId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const stacked = useNarrow(rootRef, STACK_BELOW);
  const bodyRefs = useRef<(HTMLUListElement | null)[]>([null, null]);
  const searchRefs = useRef<(HTMLInputElement | null)[]>([null, null]);
  // where focus goes after the next render: a row index in a list (-1: its search box or the list itself)
  const pendingFocus = useRef<{ side: 0 | 1; index: number } | null>(null);
  const { left, right } = splitLists(dataSource, targetKeys ?? []);
  const sel = selected ?? [];

  // names of the lists for screen reader texts: the title's text, else "Available" / "Selected"
  const listName = (side: 0 | 1) => textOf(titles[side]).trim() || (side === 0 ? locale.source : locale.target);
  const labelOf = (it: T) => (itemLabel ? itemLabel(it) : textOf(it.title).trim() || String(it.key));

  useEffect(() => {
    const p = pendingFocus.current;
    if (!p) return;
    pendingFocus.current = null;
    const body = bodyRefs.current[p.side];
    if (!body) return;
    const controls = Array.from(body.querySelectorAll<HTMLElement>(ROW_CONTROL));
    const target = p.index >= 0 ? controls[Math.min(p.index, controls.length - 1)] : undefined;
    (target ?? searchRefs.current[p.side] ?? body).focus();
  });

  const updateSelected = (next: TransferKey[]) => {
    setSelected(next);
    const target = new Set(targetKeys ?? []);
    onSelectChange?.(
      next.filter((k) => !target.has(k)),
      next.filter((k) => target.has(k))
    );
  };

  // rows of a list that can take focus, in screen order (the rows on its current page)
  const focusableRows = (side: 0 | 1) => {
    const body = bodyRefs.current[side];
    if (!body) return [] as TransferKey[];
    return Array.from(body.querySelectorAll<HTMLElement>(ROW_CONTROL)).map((el) => el.closest('li')?.dataset.key ?? '');
  };

  /** Moves `keys`; `from` is the list they leave, whose neighbour row then takes focus (null: focus stays). */
  const move = (direction: TransferDirection, keys: TransferKey[], from: 0 | 1 | null, nextKeys?: TransferKey[]) => {
    if (!keys.length) return;
    const before = targetKeys ?? [];
    const next = nextKeys ?? moveKeys(before, keys, direction, dataSource);
    if (from !== null) {
      // row keys are compared as text: data-key holds String(key)
      const index = focusIndexAfterMove(focusableRows(from), keys.map(String));
      pendingFocus.current = { side: from, index };
    }
    setTarget(next);
    onChange?.(next, direction, keys);
    updateSelected(sel.filter((k) => !keys.includes(k)));
    const text = locale.moved(keys.length, listName(direction === 'right' ? 1 : 0));
    setNotice({ before, after: next, keys, direction, text });
    announce(text, rootRef.current);
  };

  const undoLast = () => {
    if (!notice || disabled) return;
    const back: TransferDirection = notice.direction === 'right' ? 'left' : 'right';
    move(back, notice.keys, null, undoMove(targetKeys ?? [], notice, dataSource));
  };

  const closeNotice = () => {
    setNotice(null);
    // the note held focus (its buttons): hand it to the first list
    if (rootRef.current?.contains(document.activeElement) || document.activeElement === document.body) pendingFocus.current = { side: 0, index: 0 };
  };

  const sideKeys = (items: T[]) => items.filter((i) => sel.includes(i.key) && !i.disabled).map((i) => i.key);
  const leftChosen = sideKeys(left);
  const rightChosen = sideKeys(right);

  const setQuery = (side: 0 | 1, value: string) => {
    setQueries((q) => (side === 0 ? [value, q[1]] : [q[0], value]));
    setPages((p) => (side === 0 ? [0, p[1]] : [p[0], 0]));
  };

  // arrow keys move between the rows of a list; Home / End jump to the first / last row
  const onBodyKeyDown = (e: ReactKeyboardEvent<HTMLUListElement>) => {
    const el = e.target as HTMLElement;
    if (!el.matches?.('[data-transfer-control]')) return;
    const controls = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(ROW_CONTROL));
    const next = rowKeyStep(e.key, controls.indexOf(el), controls.length);
    if (next === null) return;
    e.preventDefault();
    controls[next]?.focus();
  };

  function renderList(side: 0 | 1) {
    const items = side === 0 ? left : right;
    const query = queries[side];
    const filtered = filterItems(items, query, filterOption);
    const paged = pageOf(filtered, pages[side], pageSize);
    const shown = paged.items;
    const state = selectionState(filtered, sel);
    const chosen = side === 0 ? leftChosen : rightChosen;
    const hidden = query.trim() ? hiddenTicked(items, filtered, sel) : 0;
    const removable = oneWay && side === 1;
    const name = listName(side);
    const searching = !!query.trim();
    const toggleAll = () => {
      const keys = filtered.filter((i) => !i.disabled).map((i) => i.key);
      updateSelected(state === 'all' ? sel.filter((k) => !keys.includes(k)) : [...new Set([...sel, ...keys])]);
    };
    const headId = `${baseId}-${side}`;
    const foot = footer?.({ direction: side === 0 ? 'left' : 'right' });
    const count = chosen.length ? locale.selected(chosen.length, items.length) : locale.items(items.length);
    const selectAllLabel = localeProp?.selectAll ?? (searching ? locale.selectAllResults(filtered.filter((i) => !i.disabled).length, name) : locale.selectAllIn(name));
    const setPage = (p: number) => setPages((ps) => (side === 0 ? [p, ps[1]] : [ps[0], p]));
    return (
      <div key={side} {...slot('list', cx('flex min-w-0 flex-col overflow-hidden rounded-lg border bg-surface dark:bg-surface-dark', field.status === 'error' ? 'border-danger' : 'border-line dark:border-line-dark'))}>
        <div {...slot('list-header', 'flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-line px-3 py-2 dark:border-line-dark')}>
          {!removable && (
            <ChoiceBox
              aria-label={selectAllLabel}
              checked={state === 'all'}
              ref={(el) => {
                if (el) el.indeterminate = state === 'some';
              }}
              disabled={disabled || !filtered.some((i) => !i.disabled)}
              onChange={toggleAll}
            />
          )}
          <span className="text-sm text-ink/70 tabular-nums dark:text-ink-dark/70">
            {count}
            {hidden > 0 && `, ${locale.hidden(hidden)}`}
          </span>
          <span id={headId} {...slot('list-title', 'ml-auto min-w-0 text-right text-sm font-medium [overflow-wrap:anywhere]')}>
            {titles[side]}
          </span>
        </div>
        {showSearch && (
          <div {...slot('search', 'border-b border-line p-2 dark:border-line-dark')}>
            {/* the search field is not the form field: keep Form.Item's id and status off it */}
            <FormItemContext.Provider value={{}}>
              <Input
                ref={(el: HTMLInputElement | null) => {
                  searchRefs.current[side] = el;
                }}
                size="small"
                allowClear
                disabled={disabled}
                prefix={<Search className="size-3.5 text-ink/65 dark:text-ink-dark/65" />}
                placeholder={locale.searchPlaceholder}
                value={query}
                onChange={(e) => setQuery(side, e.target.value)}
                aria-label={`${locale.searchPlaceholder} ${name}`}
              />
            </FormItemContext.Provider>
          </div>
        )}
        <ul
          ref={(el) => {
            bodyRefs.current[side] = el;
          }}
          tabIndex={-1}
          aria-labelledby={textOf(titles[side]).trim() ? headId : undefined}
          aria-label={textOf(titles[side]).trim() ? undefined : name}
          onKeyDown={onBodyKeyDown}
          {...slot('list-body', 'overflow-auto p-1 [scrollbar-width:thin] focus-visible:outline-none', { height: listHeight })}
        >
          {shown.length === 0 && (
            <li className="flex h-full flex-col items-center justify-center gap-1 px-3 text-center text-sm text-ink/65 dark:text-ink-dark/65">
              {items.length === 0 || !searching ? (
                locale.notFound
              ) : (
                <>
                  <span className="[overflow-wrap:anywhere]">{locale.noMatch(query.trim())}</span>
                  <Button
                    size="small"
                    type="link"
                    disabled={disabled}
                    onClick={() => {
                      setQuery(side, '');
                      pendingFocus.current = { side, index: -1 };
                    }}
                  >
                    {locale.clearSearch}
                  </Button>
                </>
              )}
            </li>
          )}
          {shown.map((it, i) => {
            const off = disabled || it.disabled;
            const ticked = sel.includes(it.key);
            const reasonId = it.disabled && !disabled && it.disabledReason != null && it.disabledReason !== false ? `${headId}-r${i}` : undefined;
            const content = render ? (
              render(it)
            ) : (
              <span className="flex min-w-0 flex-col">
                <span className="[overflow-wrap:anywhere]">{it.title}</span>
                {it.description && <span className="text-xs text-ink/65 [overflow-wrap:anywhere] dark:text-ink-dark/65">{it.description}</span>}
              </span>
            );
            const body = (
              <span className="min-w-0 flex-1">
                {content}
                {reasonId && (
                  <span id={reasonId} className="block text-xs text-ink/65 dark:text-ink-dark/65">
                    {it.disabledReason}
                  </span>
                )}
              </span>
            );
            return (
              <li key={it.key} data-key={String(it.key)}>
                {removable ? (
                  <div {...slot('item', cx('flex min-h-11 items-center gap-2 rounded-md px-2 py-1 text-sm', off ? 'text-ink/65 dark:text-ink-dark/65' : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'))}>
                    {body}
                    {!off && (
                      <button
                        type="button"
                        data-transfer-control=""
                        aria-label={locale.remove(labelOf(it))}
                        title={locale.remove(labelOf(it))}
                        onClick={() => move('left', [it.key], 1)}
                        className="-my-1 -mr-2 flex w-11 shrink-0 cursor-pointer items-center justify-center self-stretch rounded-md text-ink/65 hover:bg-danger/10 hover:text-danger focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none dark:text-ink-dark/65"
                      >
                        <X className="size-4" />
                      </button>
                    )}
                  </div>
                ) : (
                  // the whole row is the label, so clicking anywhere on it ticks the box; a double click
                  // moves the row at once (a shortcut: the move buttons are the main way)
                  <label
                    onDoubleClick={() => !off && move(side === 0 ? 'right' : 'left', [it.key], side)}
                    {...slot(
                      'item',
                      cx(
                        'flex min-h-11 items-center gap-2 rounded-md px-2 py-1 text-sm select-none',
                        off ? 'cursor-not-allowed text-ink/65 dark:text-ink-dark/65' : 'cursor-pointer hover:bg-black/[0.04] dark:hover:bg-white/[0.06]',
                        ticked && !off && 'bg-primary/[0.07] dark:bg-primary/15'
                      )
                    )}
                  >
                    <ChoiceBox
                      data-transfer-control=""
                      checked={ticked}
                      disabled={off}
                      aria-describedby={reasonId}
                      onChange={() => updateSelected(ticked ? sel.filter((k) => k !== it.key) : [...sel, it.key])}
                    />
                    {body}
                  </label>
                )}
              </li>
            );
          })}
        </ul>
        {paged.pages > 1 && (
          <div {...slot('pagination', 'flex items-center gap-1 border-t border-line px-2 py-1 text-xs text-ink/70 tabular-nums dark:border-line-dark dark:text-ink-dark/70')}>
            <span className="mr-auto pl-1">{locale.range(paged.from, paged.to, filtered.length)}</span>
            <Button size="small" type="text" icon={<ChevronLeft />} aria-label={locale.prevPage} title={locale.prevPage} disabled={paged.page === 0} onClick={() => setPage(paged.page - 1)} />
            <Button size="small" type="text" icon={<ChevronRight />} aria-label={locale.nextPage} title={locale.nextPage} disabled={paged.page >= paged.pages - 1} onClick={() => setPage(paged.page + 1)} />
          </div>
        )}
        {foot != null && foot !== false && <div {...slot('list-footer', 'border-t border-line px-3 py-2 text-sm dark:border-line-dark')}>{foot}</div>}
      </div>
    );
  }

  // the move buttons say how many items go where; an own moveRight / moveLeft text on the locale prop still wins
  const moveName = (side: 0 | 1, n: number) => {
    const own = side === 1 ? localeProp?.moveRight : localeProp?.moveLeft;
    return typeof own === 'string' && own ? own : locale.moveTo(n, listName(side));
  };
  const moveButton = (to: 0 | 1, chosen: TransferKey[]) => {
    const Icon = to === 1 ? ChevronRight : ChevronLeft;
    const label = moveName(to, chosen.length);
    const blocked = !chosen.length;
    return (
      <Button
        type="primary"
        icon={<Icon className={stacked ? 'rotate-90' : undefined} />}
        aria-label={label}
        title={blocked ? undefined : label}
        disabled={disabled || blocked}
        disabledReason={disabled ? undefined : locale.moveHint}
        onClick={() => move(to === 1 ? 'right' : 'left', chosen, to === 1 ? 0 : 1)}
      />
    );
  };

  return (
    <div
      {...rest}
      ref={rootRef}
      id={field.id}
      role="group"
      {...nameProps(ariaLabel, ariaLabelledby, field.labelId)}
      aria-describedby={[ariaDescribedby, item.describedBy].filter(Boolean).join(' ') || undefined}
      {...slot('root', cx('grid w-full items-center gap-3', stacked ? 'grid-cols-1' : 'grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]'))}
    >
      {renderList(0)}
      <div {...slot('operation', cx('flex gap-2', stacked ? 'justify-center' : 'flex-col'))}>
        {moveButton(1, leftChosen)}
        {!oneWay && moveButton(0, rightChosen)}
      </div>
      {renderList(1)}
      {undo && notice && (
        <div {...slot('notice', 'col-span-full flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-black/[0.04] px-3 py-1.5 text-sm dark:bg-white/[0.06]')}>
          <span className="mr-auto min-w-0 [overflow-wrap:anywhere]">{notice.text}</span>
          <Button size="small" type="link" disabled={disabled} onClick={undoLast}>
            {locale.undo}
          </Button>
          <Button size="small" type="text" icon={<X />} aria-label={locale.dismiss} title={locale.dismiss} onClick={closeNotice} />
        </div>
      )}
    </div>
  );
}
