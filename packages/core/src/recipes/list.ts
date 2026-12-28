/*
 * List: the look shared by every framework layer, plus the paging math. A simple list of items (avatar,
 * title, description, actions), lighter than a Table, optionally as a grid of cards.
 */
import { cx } from '../cx.ts';

export type ListSize = 'small' | 'default' | 'large';
export type ListItemLayout = 'horizontal' | 'vertical';
/** Parts of the List (classNames / styles keys; data-slot="list-<part>"). */
export type ListPart = 'root' | 'header' | 'items' | 'footer' | 'loadMore' | 'pagination' | 'empty' | 'error' | 'skeleton';
/** Parts of List.Item (data-slot="list-item-<part>"). */
export type ListItemPart = 'root' | 'main' | 'actions' | 'action' | 'extra';
/** Parts of List.Item.Meta (data-slot="list-item-meta-<part>"). */
export type ListItemMetaPart = 'root' | 'avatar' | 'content' | 'title' | 'description';

/** The rows of one page: [start, end) indexes of the data for that page. */
export function listPageRange(total: number, current: number, pageSize: number): [number, number] {
  const size = Math.max(1, Math.trunc(pageSize) || 10);
  const pages = Math.max(1, Math.ceil(Math.max(0, total) / size));
  const page = Math.min(Math.max(1, Math.trunc(current) || 1), pages);
  const start = (page - 1) * size;
  return [start, Math.min(total, start + size)];
}

/** What the List shows in place of the items. */
export type ListBodyState = 'skeleton' | 'error' | 'items' | 'noResults' | 'empty';

/**
 * skeleton: loading with nothing to show yet (never "No data" behind the spinner); error: the load failed
 * (a retry that is loading shows the old state); noResults: empty because a search or filter is active.
 */
export function listBodyState({ loading = false, error = false, count, filtered = false }: { loading?: boolean; error?: boolean; count: number; filtered?: boolean }): ListBodyState {
  if (loading && count === 0) return 'skeleton';
  if (error && !loading) return 'error';
  if (count > 0) return 'items';
  return filtered ? 'noResults' : 'empty';
}

/** A locale text: plain text, or a function of some values (a text given as JSON can only be plain). */
export const listText = <A extends unknown[]>(text: string | ((...args: A) => string) | null | undefined, ...args: A): string =>
  typeof text === 'function' ? text(...args) : String(text ?? '');

/** Placeholder items while the first data loads: as many as a page holds, at most 3. */
export const listSkeletonCount = (pageSize?: number): number => Math.max(1, Math.min(3, Math.trunc(pageSize ?? 3) || 3));

/**
 * Columns of a grid per screen. When `column` is set and xs / sm are not, a phone gets one column
 * (cards narrower than a phone screen are unreadable) and sm and up get `column`.
 */
export function listGridColumns(grid: Partial<Record<'column' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl', number>>): Partial<Record<'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl', number>> {
  const out: Partial<Record<'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl', number>> = {};
  for (const s of ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'] as const) if (grid[s] !== undefined) out[s] = grid[s];
  if (grid.column !== undefined) {
    if (out.xs === undefined) out.xs = Math.min(1, grid.column);
    if (out.sm === undefined) out.sm = grid.column;
  }
  return out;
}

const PAD: Record<ListSize, string> = { small: 'px-4 py-2', default: 'px-5 py-3', large: 'px-6 py-4' };
const PAD_UNBORDERED: Record<ListSize, string> = { small: 'py-2', default: 'py-3', large: 'py-4' };

export function listRootClass({ bordered = false }: { bordered?: boolean } = {}): string {
  return cx('relative text-sm text-ink dark:text-ink-dark', bordered && 'rounded-lg border border-line bg-surface dark:border-line-dark dark:bg-surface-dark');
}

/** Header / footer band. */
export function listBandClass({ bordered = false, size = 'default', footer = false }: { bordered?: boolean; size?: ListSize; footer?: boolean } = {}): string {
  return cx(
    bordered ? PAD[size] : PAD_UNBORDERED[size],
    'font-medium',
    footer ? 'border-t border-line text-ink/65 dark:border-line-dark dark:text-ink-dark/65' : 'border-b border-line dark:border-line-dark'
  );
}

export function listItemsClass({ grid = false }: { grid?: boolean } = {}): string {
  return grid ? 'm-0 grid list-none p-0' : 'm-0 list-none p-0';
}

export function listItemClass({
  size = 'default',
  bordered = false,
  split = true,
  layout = 'horizontal',
  grid = false,
}: { size?: ListSize; bordered?: boolean; split?: boolean; layout?: ListItemLayout; grid?: boolean } = {}): string {
  if (grid) return 'min-w-0';
  return cx(
    bordered ? PAD[size] : PAD_UNBORDERED[size],
    split && 'border-b border-line last:border-b-0 dark:border-line-dark',
    // horizontal: on a phone the extra and the actions wrap under the content instead of squeezing it
    layout === 'vertical' ? 'flex flex-col gap-3 sm:flex-row sm:items-start' : 'flex flex-wrap items-center gap-x-4 gap-y-2 sm:flex-nowrap'
  );
}

export const LIST_ITEM_MAIN = 'min-w-0 flex-1';
/** The content of a horizontal item: the whole row on a phone, the room left beside the extra and actions from sm up. */
export const LIST_ITEM_MAIN_HORIZONTAL = 'flex min-w-0 grow basis-full items-center gap-4 sm:basis-0';
export function listItemActionsClass(layout: ListItemLayout = 'horizontal'): string {
  return cx('m-0 flex list-none items-center p-0 text-ink/65 dark:text-ink-dark/65', layout === 'vertical' ? 'mt-3' : 'ms-auto shrink-0');
}
/** One action; a line between actions. */
export const LIST_ITEM_ACTION = 'px-2 first:ps-0 last:pe-0 [&+&]:border-s [&+&]:border-line dark:[&+&]:border-line-dark';
export function listItemExtraClass(layout: ListItemLayout = 'horizontal'): string {
  return layout === 'vertical' ? 'shrink-0 sm:ms-6' : 'shrink-0';
}

export const LIST_META_ROOT = 'flex min-w-0 flex-1 items-start gap-3';
export const LIST_META_AVATAR = 'shrink-0';
export const LIST_META_CONTENT = 'min-w-0 flex-1';
export const LIST_META_TITLE = 'mb-0.5 font-medium text-ink dark:text-ink-dark [&_a]:hover:text-primary dark:[&_a]:hover:text-primary-light';
export const LIST_META_DESCRIPTION = 'text-ink/65 dark:text-ink-dark/65';

/** The loadMore band; inside a border it keeps the same room below as above. */
export const listLoadMoreClass = (bordered = false): string => cx('mt-3 flex justify-center', bordered && 'pb-3');
export function listPaginationClass(align: 'start' | 'center' | 'end' = 'end', top = false): string {
  return cx('flex', top ? 'mb-3' : 'mt-4', align === 'start' ? 'justify-start' : align === 'center' ? 'justify-center' : 'justify-end');
}
export const LIST_EMPTY = 'py-6';
/** The "could not load" and "no results" states: icon tile, title, reason, button. */
export const LIST_STATE = 'flex flex-col items-center gap-2 py-6 text-center';
export const LIST_STATE_ERROR_IMAGE =
  'flex size-9 items-center justify-center rounded-xl bg-danger/10 text-danger dark:bg-danger/15 dark:text-danger-light [:where(&)_svg]:size-[18px]';
export const LIST_STATE_IMAGE = 'flex size-9 items-center justify-center rounded-xl bg-black/5 text-ink/65 dark:bg-white/10 dark:text-ink-dark/65 [:where(&)_svg]:size-[18px]';
export const LIST_STATE_TITLE = 'font-medium text-ink dark:text-ink-dark';
export const LIST_STATE_TEXT = 'max-w-md text-ink/65 dark:text-ink-dark/65';
/** One placeholder item while the first data loads: a round avatar and two grey bars. */
export const LIST_SKELETON_ITEM = 'flex items-center gap-3';
export const LIST_SKELETON_AVATAR = 'size-8 shrink-0 rounded-full bg-black/[0.07] motion-safe:animate-pulse dark:bg-white/10';
export const LIST_SKELETON_BAR = 'block h-3 rounded bg-black/[0.07] motion-safe:animate-pulse dark:bg-white/10';
/** "All items are shown" after the last load-more: plain text that can take focus. */
export const LIST_ALL_LOADED = 'text-ink/65 outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded dark:text-ink-dark/65';
export const LIST_SR_ONLY = 'sr-only';
