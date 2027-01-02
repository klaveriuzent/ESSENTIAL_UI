/*
 * Tree math for Tree and TreeSelect, kept free of React so tests/core/tree.test.js can run it.
 * A node: { key, title, children?, disabled?, disableCheckbox?, selectable?, checkable?, isLeaf?, icon? }.
 */

/** Key of a tree node. */
export type TreeKey = string | number;

/** The fields of a tree node read here; other fields pass through untouched. */
export interface TreeNode {
  key: TreeKey;
  title?: unknown;
  children?: this[] | null;
  disabled?: boolean;
  disableCheckbox?: boolean;
  selectable?: boolean;
  checkable?: boolean;
  isLeaf?: boolean;
  icon?: unknown;
}

/** One entry of a tree index. */
export interface TreeEntry<N extends TreeNode = TreeNode> {
  node: N;
  parent: TreeKey | null;
  depth: number;
  /** Ancestor keys, outermost first. */
  path: TreeKey[];
  /** Child keys. */
  children: TreeKey[];
}

/** Lookup tables of a tree (see indexTree). */
export interface TreeIndex<N extends TreeNode = TreeNode> {
  byKey: Map<TreeKey, TreeEntry<N>>;
  order: TreeKey[];
}

/** A check state: fully and half checked keys. */
export interface CheckState {
  checked: Set<TreeKey>;
  half: Set<TreeKey>;
}

/** A row on screen (see visibleRows). */
export interface TreeRow<N extends TreeNode = TreeNode> {
  key: TreeKey;
  node: N;
  depth: number;
  hasChildren: boolean;
  expanded: boolean;
  posinset: number;
  setsize: number;
  lines: boolean[];
  last: boolean;
}

/**
 * Lookup tables for a tree: key -> { node, parent, children (keys), depth, path (ancestor keys) },
 * plus every key in reading order.
 */
export function indexTree<N extends TreeNode>(treeData: N[] | null | undefined = []): TreeIndex<N> {
  const byKey = new Map<TreeKey, TreeEntry<N>>();
  const order: TreeKey[] = [];
  const walk = (nodes: N[] | null | undefined, parent: TreeKey | null, depth: number, path: TreeKey[]) => {
    for (const node of nodes ?? []) {
      const kids = (node.children ?? []) as N[];
      byKey.set(node.key, { node, parent, depth, path, children: kids.map((c) => c.key) });
      order.push(node.key);
      walk(kids, node.key, depth + 1, [...path, node.key]);
    }
  };
  walk(treeData, null, 0, []);
  return { byKey, order };
}

/** Every key that has children (for "expand all"). */
export const parentKeys = (index: TreeIndex): TreeKey[] => index.order.filter((k) => index.byKey.get(k)!.children.length > 0);

/** Its checkbox cannot be pressed (the app may still check it). */
const isLocked = (node: TreeNode): boolean => !!node.disabled || !!node.disableCheckbox;

/**
 * The keys no press can change: a locked node (disabled, disableCheckbox), unless a node below it can be pressed;
 * then it follows its children, like any parent.
 */
export function lockedKeys(index: TreeIndex): Set<TreeKey> {
  const locked = new Set<TreeKey>();
  // children before parents: walk the reading order backwards
  for (let i = index.order.length - 1; i >= 0; i--) {
    const { node, children } = index.byKey.get(index.order[i])!;
    if (node.checkable === false || (isLocked(node) && children.every((c) => locked.has(c)))) locked.add(node.key);
  }
  return locked;
}

/**
 * Full check state from a list of checked keys, with cascading: a checked node checks its
 * descendants, except the locked ones, and a parent is checked when all its children that can change are,
 * half-checked when some are or when only locked ones are. A locked node in the list stays checked; one with
 * children that can change follows them. Returns { checked: Set, half: Set }.
 */
export function conductCheck(index: TreeIndex, keys: Iterable<TreeKey> | null | undefined): CheckState {
  const checked = new Set<TreeKey>();
  const locked = lockedKeys(index);
  const down = (key: TreeKey, given: boolean): void => {
    const e = index.byKey.get(key);
    if (!e) return;
    if (e.node.checkable !== false && (given || !isLocked(e.node))) checked.add(key);
    for (const c of e.children) down(c, false);
  };
  for (const k of keys ?? []) down(k, true);
  const half = new Set<TreeKey>();
  // children before parents, as above
  for (let i = index.order.length - 1; i >= 0; i--) {
    const key = index.order[i];
    const { node, children } = index.byKey.get(key)!;
    if (!children.length || node.checkable === false) continue;
    const free = children.filter((c) => !locked.has(c));
    // without a child that can change, the node is checked on its own
    if (free.length) {
      if (free.every((c) => checked.has(c))) checked.add(key);
      else checked.delete(key);
    }
    if (!checked.has(key) && children.some((c) => checked.has(c) || half.has(c))) half.add(key);
  }
  return { checked, half };
}

/**
 * Checks or unchecks `key` (with its subtree when cascading; locked nodes keep their state). Returns the new
 * { checked, half }. strict: no cascading, the key alone toggles.
 */
export function toggleCheck(index: TreeIndex, checkedKeys: Iterable<TreeKey> | null | undefined, key: TreeKey, on: boolean, strict = false): CheckState {
  if (strict) {
    const next = new Set<TreeKey>(checkedKeys);
    if (on) next.add(key);
    else next.delete(key);
    return { checked: next, half: new Set<TreeKey>() };
  }
  const { checked } = conductCheck(index, checkedKeys);
  if (on) return conductCheck(index, [...checked, key]);
  const locked = lockedKeys(index);
  const clear = (k: TreeKey): void => {
    if (!locked.has(k)) checked.delete(k);
    index.byKey.get(k)?.children.forEach(clear);
  };
  clear(key);
  // an unchecked node also unchecks its ancestors before they are recomputed
  for (const p of index.byKey.get(key)?.path ?? []) checked.delete(p);
  return conductCheck(index, checked);
}

/**
 * The fewest keys that describe a check state: a fully checked parent stands for its subtree
 * ('parent'), or only the checked leaves ('child'), or every checked key ('all'). What the short form would lose
 * stays in it: a locked node under a checked parent, and a parent that is checked on its own ('child').
 */
export function summarizeChecked(index: TreeIndex, checked: ReadonlySet<TreeKey>, strategy: 'all' | 'parent' | 'child' = 'all'): TreeKey[] {
  const list = index.order.filter((k) => checked.has(k));
  if (strategy === 'all') return list;
  const locked = lockedKeys(index);
  if (strategy === 'child') return list.filter((k) => index.byKey.get(k)!.children.every((c) => locked.has(c)));
  return list.filter((k) => locked.has(k) || !index.byKey.get(k)!.path.some((p) => checked.has(p)));
}

/**
 * Keys of the nodes a search matches, the ancestors that lead to them (to expand), and every key
 * to keep on screen (matches, their ancestors and their descendants).
 */
export function searchTree<N extends TreeNode>(
  index: TreeIndex<N>,
  test: (node: N) => unknown,
): { matched: Set<TreeKey>; ancestors: Set<TreeKey>; visible: Set<TreeKey> } {
  const matched = new Set<TreeKey>();
  const ancestors = new Set<TreeKey>();
  for (const key of index.order) {
    const e = index.byKey.get(key)!;
    if (test(e.node)) {
      matched.add(key);
      e.path.forEach((p) => ancestors.add(p));
    }
  }
  const visible = new Set(ancestors);
  for (const key of index.order) {
    const e = index.byKey.get(key)!;
    if (matched.has(key) || e.path.some((p) => matched.has(p))) visible.add(key);
  }
  return { matched, ancestors, visible };
}

/** Plain text of a title (string, number, or nested elements), for searching. */
export function textOfTitle(t: unknown): string {
  if (t == null || typeof t === 'boolean') return '';
  if (typeof t === 'string' || typeof t === 'number') return String(t);
  if (Array.isArray(t)) return t.map(textOfTitle).join('');
  if (typeof t === 'object' && 'props' in t && t.props) return textOfTitle((t.props as { children?: unknown }).children);
  return '';
}

/**
 * The rows on screen, in order: nodes whose ancestors are all expanded (and that pass `visible`).
 * Each row: { key, node, depth, hasChildren, expanded, posinset, setsize, lines } where lines[d]
 * tells whether the ancestor at depth d still has siblings below it (to draw guide lines).
 */
export function visibleRows<N extends TreeNode>(
  treeData: N[] | null | undefined,
  expanded: ReadonlySet<TreeKey>,
  visible?: ReadonlySet<TreeKey> | null,
): TreeRow<N>[] {
  const rows: TreeRow<N>[] = [];
  const walk = (nodes: N[] | null | undefined, depth: number, lines: boolean[]) => {
    const shown = (nodes ?? []).filter((n) => !visible || visible.has(n.key));
    shown.forEach((node, i) => {
      const kids = (node.children ?? []) as N[];
      const hasChildren = kids.length > 0 || node.isLeaf === false;
      const open = hasChildren && expanded.has(node.key);
      const last = i === shown.length - 1;
      rows.push({ key: node.key, node, depth, hasChildren, expanded: open, posinset: i + 1, setsize: shown.length, lines, last });
      if (open) walk(kids, depth + 1, [...lines, !last]);
    });
  };
  walk(treeData, 0, []);
  return rows;
}
