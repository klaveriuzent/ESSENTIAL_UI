import { useId, useState } from 'react';
import ChoiceBox from '../../lib/choiceBox.tsx';
import { ChevronLeft, ChevronRight, Search, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import Button from '../Button/Button.tsx';
import { FormItemContext, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import Input from '../Input/Input.tsx';
import { filterItems, moveKeys, selectionState, splitLists } from '@klaveriuzent/essential-ui-core/Transfer/transferUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { FieldStatus } from '../Form/context.ts';
import type { HTMLAttributes, ReactNode } from 'react';
import type { TransferItem as CoreTransferItem, TransferKey } from '@klaveriuzent/essential-ui-core/Transfer/transferUtils.js';

export type { TransferKey };

/** Parts of a Transfer (classNames / styles keys; data-slot="transfer-<part>"). */
export type TransferPart = 'root' | 'list' | 'list-header' | 'list-title' | 'search' | 'list-body' | 'item' | 'list-footer' | 'operation';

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
  /** Titles of both lists */
  titles?: ReactNode[];
  /** Custom row content (default: title + description) */
  render?: { bivarianceHack(item: T): ReactNode }['bivarianceHack'];
  /** Search box above each list. Ticks stay when the search changes; the move button moves every ticked item, also ones the search hides. @default false */
  showSearch?: boolean;
  /** Custom match */
  filterOption?: { bivarianceHack(query: string, item: T): boolean }['bivarianceHack'];
  /** Only move right; right rows get a remove button. @default false */
  oneWay?: boolean;
  /** Height of each list body in px. @default 240 */
  listHeight?: number;
  /** Content under each list, e.g. a button or a note; direction 'left' / 'right' tells which list. Return null for no footer */
  footer?: (info: { direction: TransferDirection }) => ReactNode;
  /** Disabled; can come from Form */
  disabled?: boolean;
  /** Validation status; can come from Form */
  status?: FieldStatus;
  /** Texts: items(n), selected(n, total), searchPlaceholder, notFound, selectAll, moveRight, moveLeft, remove(title) */
  locale?: ComponentLocaleProp<'Transfer'>;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronLeft, ChevronRight, Search, X };

const DEFAULT_LOCALE: ComponentLocale<'Transfer'> = {
  items: (n) => `${n} ${n === 1 ? 'item' : 'items'}`,
  selected: (n, total) => `${n}/${total} ${total === 1 ? 'item' : 'items'}`,
  searchPlaceholder: 'Search',
  notFound: 'No data',
  selectAll: 'Select all',
  moveRight: 'Move to the right',
  moveLeft: 'Move to the left',
  remove: (title) => `Remove ${title}`,
};

/**
 * Two lists side by side: tick items on one side and move them to the other, e.g. which users join
 * an approver group or which materials a contract covers. The value is the keys on the right.
 *
 * @param {{ key, title, description?, disabled? }[]} dataSource
 * @param {string[]} targetKeys / defaultTargetKeys    keys in the right list
 * @param {(targetKeys, direction: 'left'|'right', moveKeys) => void} onChange
 * @param {string[]} selectedKeys / defaultSelectedKeys  ticked keys on both sides
 * @param {(sourceSelectedKeys, targetSelectedKeys) => void} onSelectChange
 * @param {[ReactNode, ReactNode]} titles
 * @param {(item) => ReactNode} render   row content (default: title + description)
 * @param {boolean} showSearch  ticks survive a search; moving moves every ticked item, hidden or not
 * @param {(query, item) => boolean} filterOption
 * @param {boolean} oneWay       only move right; right rows get a remove button
 * @param {number} listHeight    height of each list body in px (default 240)
 * @param {(info: { direction: 'left'|'right' }) => ReactNode} footer   content under each list
 * @param {object} classNames / styles   class / style per part: root, list (each side), list-header,
 *                               list-title, search, list-body, item (one row), list-footer, operation
 *                               (the move buttons)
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
    showSearch = false,
    filterOption,
    oneWay = false,
    listHeight = 240,
    footer,
    disabled: _disabled,
    status: statusProp,
    locale: localeProp,
    id: idProp,
    className,
    style,
    classNames,
    styles,
    ...rest
  } = useComponentProps('Transfer', props);
  const { ChevronLeft, ChevronRight, Search, X } = useIcons(ICONS);
  const locale = useComponentLocale('Transfer', DEFAULT_LOCALE, localeProp);
  const preset = useFieldPreset('Transfer');
  const field = useFieldProps({ disabled: props.disabled, status: statusProp, id: idProp, preset });
  const slot = slots('transfer', { className, style, classNames, styles });
  const disabled = field.disabled;
  const [targetKeys, setTarget] = useControlled(targetProp, defaultTargetKeys);
  const [selected, setSelected] = useControlled(selectedProp, defaultSelectedKeys);
  const [queries, setQueries] = useState(['', '']);
  const baseId = useId();
  const { left, right } = splitLists(dataSource, targetKeys ?? []);
  const sel = selected ?? [];

  const updateSelected = (next: TransferKey[]) => {
    setSelected(next);
    const target = new Set(targetKeys ?? []);
    onSelectChange?.(
      next.filter((k) => !target.has(k)),
      next.filter((k) => target.has(k))
    );
  };

  const move = (direction: TransferDirection, keys: TransferKey[]) => {
    if (!keys.length) return;
    const next = moveKeys(targetKeys ?? [], keys, direction, dataSource);
    setTarget(next);
    onChange?.(next, direction, keys);
    updateSelected(sel.filter((k) => !keys.includes(k)));
  };

  const sideKeys = (items: T[]) => items.filter((i) => sel.includes(i.key) && !i.disabled).map((i) => i.key);
  const leftChosen = sideKeys(left);
  const rightChosen = sideKeys(right);

  const list = (side: 0 | 1) => {
    const items = side === 0 ? left : right;
    const shown = filterItems(items, queries[side], filterOption);
    const state = selectionState(shown, sel);
    const chosen = side === 0 ? leftChosen : rightChosen;
    const removable = oneWay && side === 1;
    const toggleAll = () => {
      const keys = shown.filter((i) => !i.disabled).map((i) => i.key);
      updateSelected(state === 'all' ? sel.filter((k) => !keys.includes(k)) : [...new Set([...sel, ...keys])]);
    };
    return renderList({ side, items, shown, state, chosen, removable, toggleAll });
  };

  // a render function, not a component, so the search fields keep focus while typing
  function renderList({ side, items, shown, state, chosen, removable, toggleAll }: {
    side: 0 | 1;
    items: T[];
    shown: T[];
    state: 'all' | 'some' | 'none';
    chosen: TransferKey[];
    removable: boolean;
    toggleAll: () => void;
  }) {
    const headId = `${baseId}-${side}`;
    const foot = footer?.({ direction: side === 0 ? 'left' : 'right' });
    return (
      <div key={side} {...slot('list', cx('flex min-w-0 flex-col overflow-hidden rounded-lg border bg-surface dark:bg-surface-dark', field.status === 'error' ? 'border-danger' : 'border-line dark:border-line-dark'))}>
        <div {...slot('list-header', 'flex items-center gap-2 border-b border-line px-3 py-2 dark:border-line-dark')}>
          {!removable && (
            <ChoiceBox
              aria-label={locale.selectAll}
              checked={state === 'all'}
              ref={(el) => {
                if (el) el.indeterminate = state === 'some';
              }}
              disabled={disabled || !shown.some((i) => !i.disabled)}
              onChange={toggleAll}
            />
          )}
          <span className="text-sm text-ink/70 tabular-nums dark:text-ink-dark/70">{chosen.length ? locale.selected(chosen.length, items.length) : locale.items(items.length)}</span>
          <span id={headId} {...slot('list-title', 'ml-auto truncate text-sm font-medium')}>
            {titles[side]}
          </span>
        </div>
        {showSearch && (
          <div {...slot('search', 'border-b border-line p-2 dark:border-line-dark')}>
            {/* the search field is not the form field: keep Form.Item's id and status off it */}
            <FormItemContext.Provider value={{}}>
            <Input
              size="small"
              allowClear
              disabled={disabled}
              prefix={<Search className="size-3.5 text-ink/65 dark:text-ink-dark/65" />}
              placeholder={locale.searchPlaceholder}
              value={queries[side]}
              onChange={(e) => setQueries((q) => (side === 0 ? [e.target.value, q[1]] : [q[0], e.target.value]))}
              aria-label={`${locale.searchPlaceholder} ${typeof titles[side] === 'string' ? titles[side] : ''}`.trim()}
            />
            </FormItemContext.Provider>
          </div>
        )}
        <ul aria-labelledby={titles[side] ? headId : undefined} {...slot('list-body', 'overflow-auto p-1 [scrollbar-width:thin]', { height: listHeight })}>
          {shown.length === 0 && <li className="flex h-full items-center justify-center text-sm text-ink/65 dark:text-ink-dark/65">{locale.notFound}</li>}
          {shown.map((item) => {
            const off = disabled || item.disabled;
            const ticked = sel.includes(item.key);
            const content = render ? (
              render(item)
            ) : (
              <span className="flex min-w-0 flex-col">
                <span className="truncate">{item.title}</span>
                {item.description && <span className="truncate text-xs text-ink/65 dark:text-ink-dark/65">{item.description}</span>}
              </span>
            );
            return (
              <li key={item.key}>
                {removable ? (
                  <div {...slot('item', cx('flex min-h-9 items-center gap-2 rounded-md px-2 py-1 text-sm', off ? 'text-ink/65 dark:text-ink-dark/65' : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'))}>
                    <span className="min-w-0 flex-1">{content}</span>
                    {!off && (
                      <button
                        type="button"
                        aria-label={locale.remove(String(item.title))}
                        onClick={() => move('left', [item.key])}
                        className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-ink/65 hover:bg-danger/10 hover:text-danger focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none dark:text-ink-dark/65"
                      >
                        <X className="size-3.5" />
                      </button>
                    )}
                  </div>
                ) : (
                  // the whole row is the label, so clicking anywhere on it ticks the box
                  <label
                    onDoubleClick={() => !off && move(side === 0 ? 'right' : 'left', [item.key])}
                    {...slot(
                      'item',
                      cx(
                        'flex min-h-9 items-center gap-2 rounded-md px-2 py-1 text-sm select-none',
                        off ? 'cursor-not-allowed text-ink/65 dark:text-ink-dark/65' : 'cursor-pointer hover:bg-black/[0.04] dark:hover:bg-white/[0.06]',
                        ticked && !off && 'bg-primary/[0.07] dark:bg-primary/15'
                      )
                    )}
                  >
                    <ChoiceBox
                      checked={ticked}
                      disabled={off}
                      onChange={() => updateSelected(ticked ? sel.filter((k) => k !== item.key) : [...sel, item.key])}
                    />
                    <span className="min-w-0 flex-1">{content}</span>
                  </label>
                )}
              </li>
            );
          })}
        </ul>
        {foot != null && foot !== false && <div {...slot('list-footer', 'border-t border-line px-3 py-2 text-sm dark:border-line-dark')}>{foot}</div>}
      </div>
    );
  }

  return (
    <div {...rest} id={field.id} role="group" {...slot('root', 'grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3')}>
      {list(0)}
      <div {...slot('operation', 'flex flex-col gap-2')}>
        <Button size="small" type="primary" icon={<ChevronRight />} aria-label={locale.moveRight} disabled={disabled || !leftChosen.length} onClick={() => move('right', leftChosen)} />
        {!oneWay && <Button size="small" type="primary" icon={<ChevronLeft />} aria-label={locale.moveLeft} disabled={disabled || !rightChosen.length} onClick={() => move('left', rightChosen)} />}
      </div>
      {list(1)}
    </div>
  );
}
