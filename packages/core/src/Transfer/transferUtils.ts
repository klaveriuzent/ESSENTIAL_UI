/*
 * List math for Transfer, kept free of React so tests/core/transfer.test.js can run it.
 */

/** Key of a Transfer item. */
export type TransferKey = string | number;

/** The fields of a Transfer item read here; other fields pass through untouched. */
export interface TransferItem {
  key: TransferKey;
  title?: unknown;
  description?: unknown;
  disabled?: boolean;
}

/** Items split into the source list (in data order) and the target list (in targetKeys order). */
export function splitLists<T extends TransferItem>(dataSource: T[] = [], targetKeys: TransferKey[] = []): { left: T[]; right: T[] } {
  const byKey = new Map(dataSource.map((d) => [d.key, d]));
  const target = new Set(targetKeys);
  return {
    left: dataSource.filter((d) => !target.has(d.key)),
    right: targetKeys.map((k) => byKey.get(k)).filter((d): d is T => Boolean(d)),
  };
}

/** New target keys after moving `keys` right (appended, in data order) or left (removed). */
export function moveKeys(
  targetKeys: TransferKey[] = [],
  keys: TransferKey[] = [],
  direction?: 'left' | 'right',
  dataSource: TransferItem[] = [],
): TransferKey[] {
  if (direction === 'left') {
    const out = new Set(keys);
    return targetKeys.filter((k) => !out.has(k));
  }
  const have = new Set(targetKeys);
  const wanted = new Set(keys);
  const added = dataSource.filter((d) => wanted.has(d.key) && !have.has(d.key)).map((d) => d.key);
  // keys not in dataSource are still moved, after the known ones
  const extra = keys.filter((k) => !have.has(k) && !added.includes(k));
  return [...targetKeys, ...added, ...extra];
}

/** Items a search query matches: title or description, ignoring case, or a custom test. */
export function filterItems<T extends TransferItem>(items: T[], query: unknown, test?: ((query: string, item: T) => boolean) | null): T[] {
  const q = String(query ?? '').trim().toLowerCase();
  if (!q) return items;
  return items.filter((item) => (test ? test(q, item) : [item.title, item.description].some((v) => String(v ?? '').toLowerCase().includes(q))));
}

/** 'all' | 'some' | 'none': how many of the selectable items in a list are selected. */
export function selectionState(items: TransferItem[], selected: TransferKey[]): 'all' | 'some' | 'none' {
  const usable = items.filter((i) => !i.disabled);
  const n = usable.filter((i) => selected.includes(i.key)).length;
  if (!usable.length || n === 0) return 'none';
  return n === usable.length ? 'all' : 'some';
}

/** One page of `items`: page 0-based, clamped to the last page; pageSize <= 0 or missing shows every item. */
export function pageOf<T>(items: T[], page: number, pageSize?: number | null): { items: T[]; page: number; pages: number; from: number; to: number } {
  const total = items.length;
  if (!pageSize || pageSize <= 0 || !Number.isFinite(pageSize)) return { items, page: 0, pages: 1, from: total ? 1 : 0, to: total };
  const size = Math.floor(pageSize);
  const pages = Math.max(1, Math.ceil(total / size));
  const p = Math.min(Math.max(0, Math.floor(page) || 0), pages - 1);
  const start = p * size;
  const slice = items.slice(start, start + size);
  return { items: slice, page: p, pages, from: slice.length ? start + 1 : 0, to: start + slice.length };
}

/** How many ticked, movable items of `items` the search hides (not in `shown`). */
export function hiddenTicked(items: TransferItem[], shown: TransferItem[], selected: TransferKey[]): number {
  const visible = new Set(shown.map((i) => i.key));
  const ticked = new Set(selected);
  return items.filter((i) => !i.disabled && ticked.has(i.key) && !visible.has(i.key)).length;
}

/**
 * Where focus goes in a list after some of its rows left: `rows` are the keys of the focusable rows before
 * the move. Returns the index, among the rows that stay, of the row that took the place of the first one
 * that left (the last row when the moved ones were at the end), or -1 when no row stays.
 */
export function focusIndexAfterMove(rows: TransferKey[], moved: TransferKey[]): number {
  const gone = new Set(moved);
  const left = rows.filter((k) => !gone.has(k)).length;
  if (!left) return -1;
  const first = rows.findIndex((k) => gone.has(k));
  return Math.min(first < 0 ? 0 : first, left - 1);
}

/** Next index for arrow-key moves in a list of `count` rows: ArrowDown / ArrowUp step, Home / End jump; null for other keys. */
export function rowKeyStep(key: string, index: number, count: number): number | null {
  if (count <= 0) return null;
  if (key === 'ArrowDown') return Math.min(index + 1, count - 1);
  if (key === 'ArrowUp') return Math.max(index - 1, 0);
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return null;
}

/** A move that can be undone: target keys before and after it, the keys it moved, and where they went. */
export interface TransferMove {
  before: TransferKey[];
  after: TransferKey[];
  keys: TransferKey[];
  direction: 'left' | 'right';
}

/**
 * Target keys after undoing `last`: the keys from before the move (their old order too) when nothing changed
 * since, else `current` with the moved keys sent back.
 */
export function undoMove(current: TransferKey[] = [], last: TransferMove, dataSource: TransferItem[] = []): TransferKey[] {
  const same = current.length === last.after.length && current.every((k, i) => k === last.after[i]);
  if (same) return [...last.before];
  return moveKeys(current, last.keys, last.direction === 'right' ? 'left' : 'right', dataSource);
}
