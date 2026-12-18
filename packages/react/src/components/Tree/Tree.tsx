import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronRight, Minus } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { useControlled } from '../Form/context.ts';
import { conductCheck, indexTree, parentKeys, searchTree, textOfTitle, toggleCheck, visibleRows } from '@klaveriuzent/essential-ui-core/Tree/treeUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import type { PartProps, Slot } from '../ConfigProvider/componentProps.ts';
import type { HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import type { CheckState, TreeKey, TreeNode as CoreTreeNode, TreeRow } from '@klaveriuzent/essential-ui-core/Tree/treeUtils.js';

export type { TreeKey };

/** Parts of a Tree (classNames / styles keys; data-slot="tree-<part>"). */
export type TreePart = 'root' | 'node' | 'switcher' | 'checkbox' | 'icon' | 'title' | 'empty';

/** One node of a Tree; other fields pass through to titleRender, filterTreeNode and the callbacks. */
export interface TreeDataNode extends CoreTreeNode {
  /** Unique key */
  key: TreeKey;
  /** Node text */
  title?: ReactNode;
  /** Child nodes */
  children?: this[] | null;
  /** Icon before the title (wins over the Tree's icon) */
  icon?: ReactNode | ((node: TreeDataNode) => ReactNode);
  /** Cannot be selected or checked */
  disabled?: boolean;
  /** Its checkbox cannot be changed */
  disableCheckbox?: boolean;
  /** false: clicking the row does not select it */
  selectable?: boolean;
  /** false: no checkbox for this node */
  checkable?: boolean;
  /** Has no children */
  isLeaf?: boolean;
}

/** Texts of a Tree. */
export interface TreeLocale {
  /** Shown when there are no nodes. @default 'No data' */
  empty?: ReactNode;
}

export interface TreeProps<N extends TreeDataNode = TreeDataNode>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect' | 'className' | 'style'>,
    PartProps<TreePart> {
  /** Nested nodes. @default [] */
  treeData?: N[];
  /** Click a row to select it. @default true */
  selectable?: boolean;
  /** Select several rows. @default false */
  multiple?: boolean;
  /** Selected keys (controlled) */
  selectedKeys?: TreeKey[];
  /** Selected keys at the start. @default [] */
  defaultSelectedKeys?: TreeKey[];
  /** When the selection changes */
  onSelect?: { bivarianceHack(selectedKeys: TreeKey[], info: { selected: boolean; node: N }): void }['bivarianceHack'];
  /** A checkbox per node; checking a parent checks its children, a parent is partly checked when some children are. @default false */
  checkable?: boolean;
  /** Parents and children are checked independently. @default false */
  checkStrictly?: boolean;
  /** Checked keys (controlled) */
  checkedKeys?: TreeKey[];
  /** Checked keys at the start. @default [] */
  defaultCheckedKeys?: TreeKey[];
  /** Receives every checked key */
  onCheck?: { bivarianceHack(checkedKeys: TreeKey[], info: { checked: boolean; node: N; halfCheckedKeys: TreeKey[] }): void }['bivarianceHack'];
  /** Open nodes (controlled) */
  expandedKeys?: TreeKey[];
  /** Open nodes at the start. @default [] */
  defaultExpandedKeys?: TreeKey[];
  /** Open every branch at the start. @default false */
  defaultExpandAll?: boolean;
  /** When a node opens / closes */
  onExpand?: { bivarianceHack(expandedKeys: TreeKey[], info: { expanded: boolean; node: N }): void }['bivarianceHack'];
  /** Guide lines between levels. @default false */
  showLine?: boolean;
  /** Icon before every title; a node's own icon wins */
  icon?: ReactNode | { bivarianceHack(node: N): ReactNode }['bivarianceHack'];
  /** Show only matching branches, open the path to them, and mark the text. @default '' */
  searchValue?: string;
  /** Custom match for searchValue */
  filterTreeNode?: { bivarianceHack(node: N): boolean }['bivarianceHack'];
  /** Custom title content */
  titleRender?: { bivarianceHack(node: N): ReactNode }['bivarianceHack'];
  /** Own open / close arrow. A node turns 90° when open; a function draws both states itself */
  switcherIcon?: ReactNode | { bivarianceHack(info: { expanded: boolean; node: N }): ReactNode }['bivarianceHack'];
  /** Max height (px); the rest scrolls */
  height?: number;
  /** Disable every node. @default false */
  disabled?: boolean;
  /** Texts: empty */
  locale?: TreeLocale;
  /** Tree name for screen readers */
  'aria-label'?: string;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, ChevronRight, Minus };

// a ReactNode, so TreeSelect can pass its notFoundContent
const DEFAULT_LOCALE: Required<TreeLocale> = { empty: 'No data' };
const INDENT = 'w-6'; // one level of indentation; guide lines sit in its middle

const defaultMatch = (search: string) => (node: TreeDataNode) => textOfTitle(node.title).toLowerCase().includes(search.toLowerCase());

/** The title with the searched text marked. */
function Highlight({ title, search }: { title: ReactNode; search: string }) {
  if (!search || typeof title !== 'string') return title;
  const i = title.toLowerCase().indexOf(search.toLowerCase());
  if (i < 0) return title;
  return (
    <>
      {title.slice(0, i)}
      <mark className="rounded-sm bg-warning/35 text-inherit dark:bg-warning/30">{title.slice(i, i + search.length)}</mark>
      {title.slice(i + search.length)}
    </>
  );
}

/** Checkbox look drawn without an input: the whole row is the control for screen readers. */
function CheckMark({ state, disabled, slot }: { state: boolean | 'mixed' | undefined; disabled: boolean | undefined; slot: Slot<TreePart> }) {
  const { Check, Minus } = useIcons(ICONS);
  const on = state === true;
  const mixed = state === 'mixed';
  return (
    <span
      aria-hidden="true"
      {...slot(
        'checkbox',
        cx(
          'flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border-[1.5px] text-white transition-colors',
          on || mixed ? 'border-primary bg-primary' : 'border-ink/30 bg-surface dark:border-ink-dark/30 dark:bg-surface-dark',
          disabled && 'opacity-50',
          !disabled && !on && !mixed && 'group-hover/row:border-primary'
        )
      )}
    >
      {on && <Check strokeWidth={3.5} className="size-3" />}
      {mixed && <Minus strokeWidth={3.5} className="size-3" />}
    </span>
  );
}

/**
 * Nested data shown as an expandable tree: organization units, cost centers, material categories.
 *
 * @param {{ key, title, children?, disabled?, disableCheckbox?, selectable?, checkable?, isLeaf?, icon? }[]} treeData
 * @param {boolean} checkable          a checkbox per node; checking a parent checks its subtree
 * @param {boolean} checkStrictly      parent and children checked independently
 * @param {string[]} checkedKeys / defaultCheckedKeys
 * @param {(checkedKeys, { checked, node, halfCheckedKeys }) => void} onCheck
 * @param {boolean} selectable         click a row to select it (default true)
 * @param {boolean} multiple           select several rows
 * @param {string[]} selectedKeys / defaultSelectedKeys
 * @param {(selectedKeys, { selected, node }) => void} onSelect
 * @param {string[]} expandedKeys / defaultExpandedKeys
 * @param {boolean} defaultExpandAll
 * @param {(expandedKeys, { expanded, node }) => void} onExpand
 * @param {boolean} showLine           guide lines between parents and children
 * @param {ReactNode|(node) => ReactNode} icon   icon before every title (a node's own icon wins)
 * @param {string} searchValue         show only matching branches, expand them and mark the text
 * @param {(node) => boolean} filterTreeNode    custom match for searchValue
 * @param {(node) => ReactNode} titleRender
 * @param {ReactNode|({ expanded, node }) => ReactNode} switcherIcon   own expand arrow; a node turns 90 degrees
 *                                     when open, a function draws both states itself
 * @param {number} height              max height in px; scrolls beyond it
 * @param {object} classNames / styles class / style per part: root, node (a row), switcher, checkbox, icon, title,
 *                                     empty (data-slot="tree-<part>")
 * Defaults for every Tree can come from <ConfigProvider components={{ Tree: {...} }}>.
 */
export default function Tree<N extends TreeDataNode = TreeDataNode>(props: TreeProps<N>) {
  const {
  treeData = [],
  checkable = false,
  checkStrictly = false,
  checkedKeys: checkedProp,
  defaultCheckedKeys = [],
  onCheck,
  selectable = true,
  multiple = false,
  selectedKeys: selectedProp,
  defaultSelectedKeys = [],
  onSelect,
  expandedKeys: expandedProp,
  defaultExpandedKeys,
  defaultExpandAll = false,
  onExpand,
  showLine = false,
  icon,
  searchValue = '',
  filterTreeNode,
  titleRender,
  switcherIcon,
  height,
  disabled = false,
  locale: localeProp,
  onKeyDown: onKeyDownProp,
  id: idProp,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  ...rest // data-*, aria-describedby reach the root element (id names the rows, as before)
  } = useComponentProps('Tree', props);
  const slot = slots('tree', { className, style, classNames, styles });
  const { ChevronRight } = useIcons(ICONS);
  const locale = useComponentLocale('Tree', DEFAULT_LOCALE, localeProp);
  const index = useMemo(() => indexTree(treeData), [treeData]);
  const autoId = useId();
  const baseId = idProp ?? autoId;

  const [expandedList, setExpanded] = useControlled(expandedProp, defaultExpandedKeys ?? (defaultExpandAll ? parentKeys(index) : []));
  const [selectedList, setSelected] = useControlled(selectedProp, defaultSelectedKeys);
  const [checkedList, setChecked] = useControlled(checkedProp, defaultCheckedKeys);

  const search = searchValue.trim();
  const found = useMemo(() => (search ? searchTree(index, filterTreeNode ?? defaultMatch(search)) : null), [index, search, filterTreeNode]);
  // while searching, the branches leading to a match open by themselves, unless the user closed one during this search
  const [closed, setClosed] = useState<{ search: string; keys: TreeKey[] }>({ search: '', keys: [] });
  const closedKeys = useMemo(() => (closed.search === search ? new Set(closed.keys) : null), [closed, search]);
  const expanded = useMemo(
    () => new Set([...(expandedList ?? []), ...[...(found?.ancestors ?? [])].filter((k) => !closedKeys?.has(k))]),
    [expandedList, found, closedKeys]
  );
  const rows = useMemo(() => visibleRows(treeData, expanded, found?.visible), [treeData, expanded, found]);

  const checkState = useMemo((): CheckState | null => {
    if (!checkable) return null;
    if (checkStrictly) return { checked: new Set(checkedList ?? []), half: new Set<TreeKey>() };
    return conductCheck(index, checkedList ?? []);
  }, [checkable, checkStrictly, index, checkedList]);

  const selected = new Set(selectedList ?? []);
  const [active, setActive] = useState<TreeKey | null>(null);
  const [ringOn, setRingOn] = useState(false); // keyboard focus: show the active row outline
  const listRef = useRef<HTMLDivElement>(null);
  const activeKey = rows.some((r) => r.key === active) ? active : (rows.find((r) => selected.has(r.key)) ?? rows[0])?.key;
  const rowId = (key: TreeKey) => `${baseId}-${String(key).replace(/\s+/g, '_')}`;

  // keep the keyboard row in view (only while using the keyboard, so loading a page never scrolls)
  useLayoutEffect(() => {
    if (activeKey == null || !ringOn) return;
    listRef.current?.querySelector(`[data-key="${CSS.escape(String(activeKey))}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }, [activeKey, ringOn]);

  // forget a remembered row once it leaves the tree
  useEffect(() => {
    if (active != null && !index.byKey.has(active)) setActive(null);
  }, [active, index]);

  const nodeDisabled = (node: N) => disabled || !!node.disabled;

  const toggleExpand = (row: TreeRow<N>) => {
    if (!row.hasChildren) return;
    const on = !expanded.has(row.key);
    // a branch the search opened: remember that the user closed (or reopened) it for this search
    if (found?.ancestors.has(row.key)) {
      const keys = closedKeys ? [...closedKeys].filter((k) => k !== row.key) : [];
      setClosed({ search, keys: on ? keys : [...keys, row.key] });
    }
    const list = expandedList ?? [];
    const next = on ? (list.includes(row.key) ? list : [...list, row.key]) : list.filter((k) => k !== row.key);
    setExpanded(next);
    onExpand?.(next, { expanded: on, node: row.node });
  };

  const select = (row: TreeRow<N>) => {
    const { node } = row;
    if (!selectable || nodeDisabled(node) || node.selectable === false) return;
    const was = selected.has(row.key);
    const next = multiple ? (was ? [...selected].filter((k) => k !== row.key) : [...selected, row.key]) : was ? [] : [row.key];
    setSelected(next);
    onSelect?.(next, { selected: !was, node });
  };

  const check = (row: TreeRow<N>) => {
    const { node } = row;
    if (!checkable || !checkState || nodeDisabled(node) || node.disableCheckbox || node.checkable === false) return;
    const on = !checkState.checked.has(row.key);
    const next = toggleCheck(index, checkedList ?? [], row.key, on, checkStrictly);
    const keys = index.order.filter((k) => next.checked.has(k));
    setChecked(keys);
    onCheck?.(keys, { checked: on, node, halfCheckedKeys: index.order.filter((k) => next.half.has(k)) });
  };

  const onRowClick = (row: TreeRow<N>) => {
    setActive(row.key);
    if (selectable && row.node.selectable !== false) select(row);
    else if (checkable) check(row);
    else toggleExpand(row);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDownProp?.(e);
    if (e.defaultPrevented || !rows.length) return;
    const i = Math.max(0, rows.findIndex((r) => r.key === activeKey));
    const row = rows[i];
    const go = (j: number) => {
      setRingOn(true);
      setActive(rows[Math.max(0, Math.min(rows.length - 1, j))].key);
    };
    const handled = ({
      ArrowDown: () => go(i + 1),
      ArrowUp: () => go(i - 1),
      Home: () => go(0),
      End: () => go(rows.length - 1),
      ArrowRight: () => {
        if (row.hasChildren && !row.expanded) toggleExpand(row);
        else if (row.expanded) go(i + 1);
      },
      ArrowLeft: () => {
        if (row.expanded) toggleExpand(row);
        else {
          const parent = index.byKey.get(row.key)?.parent;
          const j = rows.findIndex((r) => r.key === parent);
          if (j >= 0) go(j);
        }
      },
      Enter: () => (selectable && row.node.selectable !== false ? select(row) : checkable ? check(row) : toggleExpand(row)),
      ' ': () => (checkable ? check(row) : selectable ? select(row) : toggleExpand(row)),
    } as Partial<Record<string, () => void>>)[e.key];
    if (!handled) return;
    e.preventDefault();
    handled();
  };

  const iconOf = (node: N): ReactNode => {
    const own = node.icon ?? icon;
    return typeof own === 'function' ? own(node) : own;
  };

  // part classes computed once per render, not per row (the row class only varies with a few states)
  const nodeCache = new Map<string, string>();
  const nodeClass = (off: boolean, isSelected: boolean, ringed: boolean) => {
    const k = `${off}${isSelected}${ringed}`;
    if (!nodeCache.has(k))
      nodeCache.set(
        k,
        slot.cls(
          'node',
          cx(
            'group/row relative flex min-h-8 items-stretch rounded-md pr-2 select-none',
            off ? 'cursor-not-allowed text-ink/65 dark:text-ink-dark/65' : 'cursor-pointer hover:bg-black/[0.04] dark:hover:bg-white/[0.06]',
            isSelected && !off && 'bg-primary/10 text-primary-strong hover:bg-primary/15 dark:bg-primary/20 dark:text-primary-light',
            ringed && 'ring-2 ring-primary/40 ring-inset'
          )
        )
      );
    return nodeCache.get(k);
  };
  const nodeSty = slot.sty('node');
  const switcherLeaf = slot.cls('switcher', cx('relative flex shrink-0 items-center justify-center', INDENT));
  const switcherParent = slot.cls('switcher', cx('relative flex shrink-0 items-center justify-center', INDENT, 'rounded hover:bg-black/5 dark:hover:bg-white/10'));
  const switcherSty = slot.sty('switcher');
  const iconPart = slot('icon', 'flex shrink-0 text-ink/65 dark:text-ink-dark/65 [&_svg]:size-4');
  const titleCls = slot.cls('title', 'min-w-0 truncate');
  const titleFound = slot.cls('title', 'min-w-0 truncate font-medium');
  const titleSty = slot.sty('title');
  const arrow = (row: TreeRow<N>) => {
    if (typeof switcherIcon === 'function') return switcherIcon({ expanded: row.expanded, node: row.node });
    if (switcherIcon != null) return <span className={cx('relative flex transition-transform [&_svg]:size-4', row.expanded && 'rotate-90')}>{switcherIcon}</span>;
    return <ChevronRight className={cx('relative size-4 text-ink/65 transition-transform dark:text-ink-dark/65', row.expanded && 'rotate-90')} />;
  };

  return (
    <div
      {...rest}
      ref={listRef}
      role="tree"
      tabIndex={rows.length ? 0 : -1}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-multiselectable={(selectable && multiple) || checkable || undefined}
      aria-activedescendant={activeKey != null ? rowId(activeKey) : undefined}
      aria-disabled={disabled || undefined}
      onKeyDown={onKeyDown}
      onFocus={(e) => e.target === e.currentTarget && setRingOn(e.currentTarget.matches(':focus-visible'))}
      onBlur={() => setRingOn(false)}
      {...slot('root', 'group/tree overflow-auto rounded-md text-sm text-ink outline-none [scrollbar-width:thin] dark:text-ink-dark', height !== undefined ? { maxHeight: height } : undefined)}
    >
      {rows.length === 0 && <div {...slot('empty', 'px-3 py-4 text-center text-ink/65 dark:text-ink-dark/65')}>{locale.empty}</div>}
      {rows.map((row) => {
        const { node, key } = row;
        const off = nodeDisabled(node);
        const isSelected = selected.has(key);
        const state = checkState ? (checkState.checked.has(key) ? true : checkState.half.has(key) ? 'mixed' : false) : undefined;
        const isActive = key === activeKey;
        const ic = iconOf(node);
        return (
          <div
            key={key}
            id={rowId(key)}
            data-key={key}
            role="treeitem"
            aria-level={row.depth + 1}
            aria-setsize={row.setsize}
            aria-posinset={row.posinset}
            aria-expanded={row.hasChildren ? row.expanded : undefined}
            aria-selected={selectable && node.selectable !== false ? isSelected : undefined}
            aria-checked={checkState ? state : undefined}
            aria-disabled={off || undefined}
            onClick={() => !off && onRowClick(row)}
            data-slot="tree-node"
            className={nodeClass(off, isSelected, isActive && ringOn)}
            style={nodeSty}
          >
            {/* indentation, with a guide line for each ancestor that still has siblings below */}
            {row.lines.map((more, d) => (
              <span key={d} aria-hidden="true" className={cx('relative shrink-0', INDENT)}>
                {showLine && more && <span className="absolute inset-y-0 left-1/2 border-l border-line dark:border-line-dark" />}
              </span>
            ))}
            <span
              aria-hidden="true"
              onClick={(e) => {
                if (!row.hasChildren) return;
                e.stopPropagation();
                setActive(key);
                toggleExpand(row);
              }}
              data-slot="tree-switcher"
              className={row.hasChildren ? switcherParent : switcherLeaf}
              style={switcherSty}
            >
              {showLine && row.depth > 0 && (
                <>
                  <span className={cx('absolute top-0 left-0 border-l border-line dark:border-line-dark', row.last ? 'h-1/2' : 'h-full')} />
                  <span className="absolute top-1/2 left-0 w-1/2 border-t border-line dark:border-line-dark" />
                </>
              )}
              {row.hasChildren ? (
                arrow(row)
              ) : (
                showLine && row.depth === 0 && <span className="size-1 rounded-full bg-ink/25 dark:bg-ink-dark/25" />
              )}
            </span>
            {checkState && (
              <span
                className="flex shrink-0 items-center pr-2"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!off) {
                    setActive(key);
                    check(row);
                  }
                }}
              >
                <CheckMark state={state} disabled={off || node.disableCheckbox} slot={slot} />
              </span>
            )}
            <span className="flex min-w-0 flex-1 items-center gap-2 py-1">
              {ic && <span {...iconPart}>{ic}</span>}
              <span data-slot="tree-title" className={found?.matched.has(key) ? titleFound : titleCls} style={titleSty}>
                {titleRender ? titleRender(node) : <Highlight title={node.title} search={search} />}
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
}
