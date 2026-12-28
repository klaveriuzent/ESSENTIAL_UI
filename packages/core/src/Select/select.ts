/*
 * Select logic shared by every framework layer: flattening option groups, filtering while typing,
 * the column grid of a lookup list and where the popup goes.
 */
import { getValue } from '../Table/tableUtils.ts';
import { textOf } from './textOf.ts';

/** An option, or a group of options ({ label, options }). */
export interface SelectOption {
  label?: unknown;
  value?: unknown;
  disabled?: boolean;
  options?: SelectOption[];
  [key: string]: unknown;
}

/** A column of a lookup list. */
export interface SelectColumn {
  title?: unknown;
  dataIndex?: string | string[];
  width?: number;
  align?: 'left' | 'center' | 'right';
  key?: string | number | bigint;
  /** Content of the cell (method syntax: a column typed with the app's own option still fits) */
  render?(value: unknown, option: SelectOption, index: number): unknown;
}

/** A group of options: its title and the options. */
export interface SelectOptionGroupOf<O> {
  label?: unknown;
  options: O[];
}

const isGroup = <O extends SelectOption>(o: O | SelectOptionGroupOf<O>): o is SelectOptionGroupOf<O> => !!o && Array.isArray(o.options);

/**
 * Groups ({ label, options }) flattened; the options keep their own objects, groupOf maps an option
 * to its group's title.
 */
export function flattenOptions<O extends SelectOption>(options: readonly (O | SelectOptionGroupOf<O>)[] | null | undefined): { flat: O[]; groupOf: Map<O, unknown> } {
  const groupOf = new Map<O, unknown>();
  const flat: O[] = [];
  for (const o of options ?? []) {
    if (isGroup(o)) {
      for (const c of o.options) {
        flat.push(c);
        groupOf.set(c, o.label);
      }
    } else flat.push(o);
  }
  return { flat, groupOf };
}

/**
 * Typing matches the label's text.
 */
export const defaultFilter = (input: string, option: SelectOption): boolean => textOf(option.label).toLowerCase().includes(input.toLowerCase());

/**
 * With columns, typing searches the label and every column's value (e.g. code, name, unit).
 */
export const columnFilter = (columns: SelectColumn[]) => (input: string, option: SelectOption): boolean => {
  const q = input.toLowerCase();
  return [option.label, ...columns.map((c) => getValue(option, c.dataIndex))].some((v) => textOf(v ?? '').toLowerCase().includes(q));
};

/**
 * The content of one cell in an option row.
 */
export const cellValue = (option: SelectOption, col: SelectColumn, i: number): unknown => (col.render ? col.render(getValue(option, col.dataIndex), option, i) : getValue(option, col.dataIndex));

/**
 * grid-template-columns of a lookup list: fixed widths stay, the others share the rest; the last
 * track holds the check mark.
 */
export const gridColumns = (columns: SelectColumn[]): string => [...columns.map((c) => (c.width ? `${c.width}px` : 'minmax(6rem, 1fr)')), '1rem'].join(' ');

/**
 * Wanted popup width: popupWidth, else for a lookup list the columns' widths (undefined: the field's).
 */
export const wantedPopupWidth = (columns: SelectColumn[] | undefined, popupWidth: number | undefined): number | undefined =>
  popupWidth ?? (Array.isArray(columns) && columns.length > 0 ? columns.reduce((sum, c) => sum + (c.width ?? 160), 0) + 56 : undefined);

/** Where the Select popup goes (position: fixed). */
export interface SelectPopupPosition {
  left: number;
  width: number;
  /** below the field */
  top?: number;
  /** above the field (distance from the window's bottom) */
  bottom?: number;
  maxHeight: number;
}

/**
 * Where the list goes (position: fixed): below the field, or above it when there is more room there;
 * never taller than the room on that side, so the last option can always be reached. A wider lookup
 * list starts at the field's left edge but stays inside the window.
 * @param rect  the field's bounding rect
 */
export function selectPopupPosition(
  rect: { top: number; bottom: number; left: number; width: number },
  {
    listHeight = 256,
    wantedWidth,
    viewportWidth = window.innerWidth,
    viewportHeight = window.innerHeight,
  }: { listHeight?: number; wantedWidth?: number; viewportWidth?: number; viewportHeight?: number } = {},
): SelectPopupPosition {
  const below = viewportHeight - rect.bottom;
  const up = below < Math.min(listHeight, 200) + 8 && rect.top > below;
  const room = (up ? rect.top : below) - 12;
  const width = Math.min(Math.max(rect.width, wantedWidth ?? 0), viewportWidth - 16);
  return {
    left: Math.max(8, Math.min(rect.left, viewportWidth - width - 8)),
    width,
    top: up ? undefined : rect.bottom + 4,
    bottom: up ? viewportHeight - rect.top + 4 : undefined,
    maxHeight: Math.max(80, Math.min(listHeight, room)),
  };
}

/** An option that may be disabled (what the keyboard helpers below read). */
type Pickable = { disabled?: boolean; label?: unknown } | null | undefined;

/**
 * Index of the first (dir 1) or last (dir -1) option that can be chosen; -1 when there is none.
 */
export function edgeIndex(list: readonly Pickable[], dir: 1 | -1): number {
  const n = list.length;
  for (let k = 0; k < n; k++) {
    const i = dir === 1 ? k : n - 1 - k;
    if (!list[i]?.disabled) return i;
  }
  return -1;
}

/**
 * The next option that can be chosen from `from` in direction dir (wraps around, skips disabled ones);
 * `from` itself when every other option is disabled.
 */
export function stepIndex(list: readonly Pickable[], from: number, dir: 1 | -1): number {
  const n = list.length;
  if (n === 0) return 0;
  let i = from;
  for (let k = 0; k < n; k++) {
    i = (((i + dir) % n) + n) % n;
    if (!list[i]?.disabled) return i;
  }
  return from;
}

/** What the type-ahead remembers between key presses. */
export interface TypeAheadState {
  text: string;
  at: number;
}

/** Pause (ms) after which type-ahead starts a new word. */
export const TYPE_AHEAD_PAUSE = 700;

/**
 * A key that types a character (no Ctrl / Meta / Alt): what type-ahead reads.
 */
export const isTypeAheadKey = (e: { key: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean }): boolean =>
  e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;

/**
 * Type-ahead in a list that cannot be searched: the typed text (a new word after a pause) and the
 * index of the first option that can be chosen whose label starts with it, looking from the active one
 * onwards; pressing the same letter again moves to the next match. index -1: nothing matches.
 */
export function typeAhead(
  list: readonly Pickable[],
  state: TypeAheadState,
  key: string,
  active: number,
  now: number
): { state: TypeAheadState; index: number } {
  const text = now - state.at > TYPE_AHEAD_PAUSE ? key : state.text + key;
  const q = text.toLowerCase();
  // "aaa" (one letter repeated) cycles through the options starting with "a"
  const cycle = q.length > 1 && [...q].every((c) => c === q[0]);
  const want = cycle ? q[0] : q;
  const n = list.length;
  // a new word or a repeated letter looks after the active option; a longer word may stay on it
  const start = text.length === 1 || cycle ? active + 1 : active;
  for (let k = 0; k < n; k++) {
    const i = (((start + k) % n) + n) % n;
    const o = list[i];
    if (!o?.disabled && textOf(o?.label).trim().toLowerCase().startsWith(want)) return { state: { text, at: now }, index: i };
  }
  return { state: { text, at: now }, index: -1 };
}

/**
 * Chosen values split for maxTagCount: the ones shown as tags and the rest (shown as "+n").
 * Without a count (undefined / null / negative) every value is shown.
 */
export function splitTags<V>(values: readonly V[], maxTagCount: number | null | undefined): { shown: V[]; rest: V[] } {
  if (maxTagCount === null || maxTagCount === undefined || !Number.isFinite(maxTagCount) || maxTagCount < 0) return { shown: [...values], rest: [] };
  const n = Math.floor(maxTagCount);
  return { shown: values.slice(0, n), rest: values.slice(n) };
}

/** A run of options in the list: under one group title, or (group undefined) outside any group. */
export interface OptionRun<O> {
  /** the group's title; undefined for options without a group */
  group: unknown;
  grouped: boolean;
  /** index of the first option of the run in the list */
  start: number;
  options: O[];
}

/**
 * The (filtered) list cut into runs of options that share a group, so each group can be drawn as one
 * element (role="group", named by its title).
 */
export function optionRuns<O>(list: readonly O[], groupOf: Map<O, unknown>): OptionRun<O>[] {
  const runs: OptionRun<O>[] = [];
  list.forEach((o, i) => {
    const grouped = groupOf.has(o);
    const group = groupOf.get(o);
    const last = runs.at(-1);
    if (last && last.grouped === grouped && last.group === group) last.options.push(o);
    else runs.push({ group, grouped, start: i, options: [o] });
  });
  return runs;
}

/** Texts the live region of a Select reads from. */
export interface SelectStatusTexts {
  loading: string;
  results: (n: number) => string;
  noMatch: (search: string) => string;
}

/**
 * What the live region says about the list while it is open: loading, the load error, or (while
 * searching) the number of results; '' when there is nothing to say.
 */
export function selectStatusText(
  { open, loading, error, search, count }: { open: boolean; loading?: boolean; error?: string; search: string; count: number },
  t: SelectStatusTexts
): string {
  if (!open) return '';
  if (loading) return t.loading;
  if (error) return error;
  if (!search) return '';
  return count > 0 ? t.results(count) : t.noMatch(search);
}
