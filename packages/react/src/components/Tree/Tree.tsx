import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronRight, Loader2, Minus } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { CHOICE_PARTS } from '@klaveriuzent/essential-ui-core/recipes/choice.js';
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
  /** Cannot be selected or checked by the user; checkedKeys may still check it. A parent follows its children */
  disabled?: boolean;
  /** Its checkbox cannot be pressed; checkedKeys may still check it. A parent follows its children */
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
  /** Shown when a search matches nothing. @default (search) => `Nothing matches "${search}"` */
  noMatch?: (search: string) => ReactNode;
  /** Told to screen readers after a search. @default (n) => `${n} results` */
  results?: (n: number) => string;
  /** Row under a branch whose children are loading. @default 'Loading…' */
  loading?: ReactNode;
  /** Row under a branch whose children failed to load. @default 'Could not load.' */
  loadError?: ReactNode;
  /** Retry action on the failed row. @default 'Retry' */
  retry?: ReactNode;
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
  /** Loads the children of a node with isLeaf: false and no children yet, when it opens. Resolve after
   * treeData holds the children; a rejection shows a row with a retry */
  loadData?: { bivarianceHack(node: N): Promise<unknown> | void }['bivarianceHack'];
  /** Tell screen readers the number of search results (polite live region). @default true */
  announceResults?: boolean;
  /** Texts: empty, noMatch(search), results(n), loading, loadError, retry */
  locale?: TreeLocale;
  /** Tree name for screen readers */
  'aria-label'?: string;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, ChevronRight, Loader2, Minus };

// a ReactNode, so TreeSelect can pass its notFoundContent
const DEFAULT_LOCALE: Required<TreeLocale> = {
  empty: 'No data',
  noMatch: (search) => `Nothing matches "${search}"`,
  results: (n) => (n === 0 ? 'No results' : n === 1 ? '1 result' : `${n} results`),
  loading: 'Loading…',
  loadError: 'Could not load.',
  retry: 'Retry',
};
const INDENT = 'w-6'; // the open / close arrow column
const LEVEL = 'w-4 sm:w-6'; // one level of indentation, smaller on narrow screens; guide lines sit in its middle

/** A row on screen: a node, or the loading / failed row under a branch that loads its children. */
type Row<N extends TreeDataNode> = TreeRow<N> & { status?: 'loading' | 'error' };
const withKey = (s: ReadonlySet<TreeKey>, k: TreeKey) => (s.has(k) ? s : new Set(s).add(k));
const withoutKey = (s: ReadonlySet<TreeKey>, k: TreeKey) => {
  if (!s.has(k)) return s;
  const n = new Set(s);
  n.delete(k);
  return n;
};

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

/** The check of a ticked row; `draw` (read when it appears) draws it in a short stroke, as in a Checkbox. */
function DrawnCheck({ draw }: { draw: boolean }) {
  const { Check } = useIcons(ICONS);
  const [drawing, setDrawing] = useState(draw);
  return <Check strokeWidth={3.5} className={cx('size-3', drawing && CHOICE_PARTS.draw)} onAnimationEnd={() => setDrawing(false)} />;
}

/** Checkbox look drawn without an input: the whole row is the control for screen readers. */
function CheckMark({ state, disabled, draw, slot }: { state: boolean | 'mixed' | undefined; disabled: boolean | undefined; draw: boolean; slot: Slot<TreePart> }) {
  const { Minus } = useIcons(ICONS);
  const on = state === true;
  const mixed = state === 'mixed';
  return (
    <span
      aria-hidden="true"
      {...slot(
        'checkbox',
        cx(
          'flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border-[1.5px] text-white transition-colors',
          // an empty box keeps a 3:1 edge
          on || mixed ? 'border-primary bg-primary' : 'border-ink/55 bg-surface dark:border-ink-dark/55 dark:bg-surface-dark',
          disabled && 'opacity-50',
          !disabled && !on && !mixed && 'group-hover/row:border-primary'
        )
      )}
    >
      {on && <DrawnCheck draw={draw} />}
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
 * @param {(node) => Promise} loadData  loads the children of a node with isLeaf: false when it opens
 * @param {boolean} announceResults    tell screen readers the number of search results (default true)
 * @param {string} id                  id of the root; row ids start with it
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
  loadData,
  announceResults = true,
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
  const { ChevronRight, Loader2: Spinner } = useIcons(ICONS);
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
  const nodeRows = useMemo(() => visibleRows(treeData, expanded, found?.visible), [treeData, expanded, found]);

  // children loaded on demand (loadData): keys loading now, keys that failed, keys already loaded
  const [loading, setLoading] = useState<ReadonlySet<TreeKey>>(() => new Set());
  const [failed, setFailed] = useState<ReadonlySet<TreeKey>>(() => new Set());
  const loadedRef = useRef(new Set<TreeKey>());
  const pendingRef = useRef(new Set<TreeKey>());
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  // an open branch without children yet loads them (opened by the user, by default or by a controlled list)
  useEffect(() => {
    if (!loadData) return;
    for (const r of nodeRows) {
      const { key, node } = r;
      const needsLoad = node.isLeaf === false && !node.children?.length && !loadedRef.current.has(key);
      if (!r.expanded || !needsLoad || pendingRef.current.has(key) || failed.has(key)) continue;
      pendingRef.current.add(key);
      setLoading((s) => withKey(s, key));
      Promise.resolve()
        .then(() => loadData(node))
        .then(
          () => {
            loadedRef.current.add(key);
          },
          () => {
            if (mountedRef.current) setFailed((s) => withKey(s, key));
          }
        )
        .finally(() => {
          pendingRef.current.delete(key);
          if (mountedRef.current) setLoading((s) => withoutKey(s, key));
        });
    }
  }, [nodeRows, failed, loadData]);
  const retry = (key: TreeKey) => setFailed((s) => withoutKey(s, key));

  const rows = useMemo(() => {
    if (!loading.size && !failed.size) return nodeRows as Row<N>[];
    const out: Row<N>[] = [];
    for (const r of nodeRows) {
      out.push(r);
      const status = !r.expanded || r.node.children?.length ? null : loading.has(r.key) ? 'loading' : failed.has(r.key) ? 'error' : null;
      if (status)
        out.push({ ...r, key: `${String(r.key)}\u0001status`, depth: r.depth + 1, hasChildren: false, expanded: false, posinset: 1, setsize: 1, lines: [...r.lines, !r.last], last: true, status });
    }
    return out;
  }, [nodeRows, loading, failed]);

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
  const keyId = (key: TreeKey) => `${baseId}-${String(key).replace(/\s+/g, '_')}`;
  const idOf = (row: Row<N>) => (row.status ? `${keyId(row.node.key)}-status` : keyId(row.key));
  const activeRow = activeKey != null ? rows.find((r) => r.key === activeKey) : undefined;

  // the number of search results, told to screen readers a moment after typing stops
  const [announce, setAnnounce] = useState('');
  const resultsText = found && announceResults ? locale.results(found.matched.size) : '';
  useEffect(() => {
    if (!resultsText) {
      setAnnounce('');
      return undefined;
    }
    const t = setTimeout(() => setAnnounce(resultsText), 400);
    return () => clearTimeout(t);
  }, [resultsText]);

  // keep the keyboard row in view (only while using the keyboard, so loading a page never scrolls)
  useLayoutEffect(() => {
    if (activeKey == null || !ringOn) return;
    listRef.current?.querySelector(`[data-key="${CSS.escape(String(activeKey))}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }, [activeKey, ringOn]);

  // forget a remembered row once it leaves the tree
  useEffect(() => {
    if (active != null && !index.byKey.has(active) && !rows.some((r) => r.key === active)) setActive(null);
  }, [active, index, rows]);

  // the row the user just ticked: only its check is drawn, not those of the rows that follow it
  const tickedRef = useRef<TreeKey | null>(null);
  useEffect(() => {
    tickedRef.current = null;
  });

  const nodeDisabled = (node: N) => disabled || !!node.disabled;

  const toggleExpand = (row: TreeRow<N>) => {
    if (!row.hasChildren) return;
    const on = !expanded.has(row.key);
    if (on) retry(row.key); // reopening a branch that failed to load tries again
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
    if (on) tickedRef.current = row.key;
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
    const nav: Partial<Record<string, () => void>> = {
      ArrowDown: () => go(i + 1),
      ArrowUp: () => go(i - 1),
      Home: () => go(0),
      End: () => go(rows.length - 1),
    };
    // the loading / failed row: Left goes back to its branch, Enter / Space retry a failed load
    const statusKeys: Partial<Record<string, () => void>> = {
      ArrowLeft: () => go(rows.findIndex((r) => r.key === row.node.key)),
      Enter: () => row.status === 'error' && retry(row.node.key),
      ' ': () => row.status === 'error' && retry(row.node.key),
    };
    const handled = (nav[e.key] ? nav : row.status ? statusKeys : ({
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
    } as Partial<Record<string, () => void>>))[e.key];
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
            'group/row relative flex min-h-8 items-stretch rounded-md pr-2 select-none pointer-coarse:min-h-11',
            off ? 'cursor-not-allowed text-ink/65 dark:text-ink-dark/65' : 'cursor-pointer hover:bg-black/[0.04] dark:hover:bg-white/[0.06]',
            isSelected && !off && 'bg-primary/10 text-primary-strong hover:bg-primary/15 dark:bg-primary/20 dark:text-primary-light',
            // selected: a bar on the left and bolder text, not only the color
            isSelected &&
              !off &&
              'font-medium before:absolute before:inset-y-1 before:left-0 before:w-[3px] before:rounded-full before:bg-primary dark:before:bg-primary-light',
            // keyboard row: a full-strength ring (3:1 on the row and the page)
            ringed && 'ring-2 ring-primary ring-inset dark:ring-primary-light'
          )
        )
      );
    return nodeCache.get(k);
  };
  const nodeSty = slot.sty('node');
  const switcherLeaf = slot.cls('switcher', cx('relative flex shrink-0 items-center justify-center', INDENT));
  // on touch screens the arrow's hit area grows into the indentation on its left (44 px wide with the 44 px row)
  const switcherParent = slot.cls(
    'switcher',
    cx('relative flex shrink-0 items-center justify-center', INDENT, 'rounded hover:bg-black/5 dark:hover:bg-white/10', "pointer-coarse:after:absolute pointer-coarse:after:inset-y-0 pointer-coarse:after:-left-5 pointer-coarse:after:right-0 pointer-coarse:after:content-['']")
  );
  const switcherSty = slot.sty('switcher');
  const iconPart = slot('icon', 'flex shrink-0 text-ink/65 dark:text-ink-dark/65 [&_svg]:size-4');
  // long titles wrap instead of being cut off (zoom, narrow screens)
  const titleCls = slot.cls('title', 'min-w-0 break-words [overflow-wrap:anywhere]');
  const titleFound = slot.cls('title', 'min-w-0 break-words font-medium [overflow-wrap:anywhere]');
  const titleSty = slot.sty('title');
  // the row under a branch while its children load, or after loading failed (activating it retries)
  const statusRow = (row: Row<N>, isActive: boolean) => {
    const failedRow = row.status === 'error';
    return (
      <div
        key={row.key}
        id={idOf(row)}
        data-key={row.key}
        role="treeitem"
        aria-level={row.depth + 1}
        aria-setsize={1}
        aria-posinset={1}
        aria-disabled={!failedRow || undefined}
        data-status={row.status}
        onClick={() => {
          setActive(row.key);
          if (failedRow) retry(row.node.key);
        }}
        className={cx(
          'relative flex min-h-8 items-center gap-2 rounded-md pr-2 select-none pointer-coarse:min-h-11',
          failedRow ? 'cursor-pointer text-danger hover:bg-black/[0.04] dark:text-danger-light dark:hover:bg-white/[0.06]' : 'text-ink/65 dark:text-ink-dark/65',
          isActive && ringOn && 'ring-2 ring-primary ring-inset dark:ring-primary-light'
        )}
      >
        {row.lines.map((_, d) => (
          <span key={d} aria-hidden="true" className={cx('shrink-0', LEVEL)} />
        ))}
        <span aria-hidden="true" className={cx('flex shrink-0 items-center justify-center', INDENT)}>
          {!failedRow && <Spinner className="size-4 animate-spin" />}
        </span>
        <span className="min-w-0 py-1 break-words">{failedRow ? locale.loadError : locale.loading}</span>
        {failedRow && <span className="shrink-0 rounded-md border border-current px-2 text-xs font-medium">{locale.retry}</span>}
      </div>
    );
  };

  const arrow = (row: TreeRow<N>) => {
    if (typeof switcherIcon === 'function') return switcherIcon({ expanded: row.expanded, node: row.node });
    if (switcherIcon != null) return <span className={cx('relative flex transition-transform [&_svg]:size-4', row.expanded && 'rotate-90')}>{switcherIcon}</span>;
    return <ChevronRight className={cx('relative size-4 text-ink/65 transition-transform dark:text-ink-dark/65', row.expanded && 'rotate-90')} />;
  };

  const empty = rows.length === 0;
  const tree = (
    <div
      {...rest}
      ref={listRef}
      id={idProp}
      // with no rows the root is a named group holding the empty message (a tree needs tree items)
      role={empty ? 'group' : 'tree'}
      tabIndex={empty ? -1 : 0}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-multiselectable={(!empty && ((selectable && multiple) || checkable)) || undefined}
      aria-activedescendant={activeRow ? idOf(activeRow) : undefined}
      aria-disabled={disabled || undefined}
      onKeyDown={onKeyDown}
      onFocus={(e) => e.target === e.currentTarget && setRingOn(e.currentTarget.matches(':focus-visible'))}
      onBlur={() => setRingOn(false)}
      {...slot('root', 'group/tree overflow-auto rounded-md text-sm text-ink outline-none [scrollbar-width:thin] dark:text-ink-dark', height !== undefined ? { maxHeight: height } : undefined)}
    >
      {empty && (
        <div role="status" {...slot('empty', 'px-3 py-4 text-center text-ink/65 dark:text-ink-dark/65')}>
          {search && found ? locale.noMatch(search) : locale.empty}
        </div>
      )}
      {rows.map((row) => {
        const { node, key } = row;
        if (row.status) return statusRow(row, key === activeKey);
        const off = nodeDisabled(node);
        const isSelected = selected.has(key);
        const state = checkState ? (checkState.checked.has(key) ? true : checkState.half.has(key) ? 'mixed' : false) : undefined;
        const isActive = key === activeKey;
        const ic = iconOf(node);
        return (
          <div
            key={key}
            id={idOf(row)}
            data-key={key}
            role="treeitem"
            aria-level={row.depth + 1}
            aria-setsize={row.setsize}
            aria-posinset={row.posinset}
            aria-expanded={row.hasChildren ? row.expanded : undefined}
            // a checkable tree tells the check state only (aria-selected and aria-checked together confuse screen readers)
            aria-selected={!checkState && selectable && node.selectable !== false ? isSelected : undefined}
            aria-busy={loading.has(key) || undefined}
            aria-checked={checkState ? state : undefined}
            aria-disabled={off || undefined}
            onClick={() => !off && onRowClick(row)}
            data-slot="tree-node"
            className={nodeClass(off, isSelected, isActive && ringOn)}
            style={nodeSty}
          >
            {/* indentation, with a guide line for each ancestor that still has siblings below */}
            {row.lines.map((more, d) => (
              <span key={d} aria-hidden="true" className={cx('relative shrink-0', LEVEL)}>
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
                <CheckMark state={state} disabled={off || node.disableCheckbox} draw={tickedRef.current === key} slot={slot} />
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

  // the polite live region sits next to the tree (a tree may only hold tree items)
  return props.searchValue !== undefined && announceResults ? (
    <>
      {tree}
      <span role="status" aria-live="polite" className="sr-only">
        {announce}
      </span>
    </>
  ) : (
    tree
  );
}
