/*
 * SelectionBar: the look shared by every framework layer. A bar that shows how many rows are selected and
 * what can be done with them all at once (approve, export, delete). Inline above a list ("top"), or
 * floating at the bottom of the screen ("bottom").
 */
import { cx } from '../cx.ts';

export type SelectionBarPlacement = 'top' | 'bottom';
/** Parts (classNames / styles keys; data-slot="selection-bar-<part>"). */
export type SelectionBarPart = 'root' | 'count' | 'actions' | 'clear' | 'selectAll' | 'hidden' | 'status' | 'undo' | 'more' | 'live';

export function selectionBarRootClass(placement: SelectionBarPlacement = 'top', open = true): string {
  if (placement === 'bottom') {
    return cx(
      'fixed bottom-6 left-1/2 z-[1040] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-neutral-900 py-2 ps-4 pe-2 text-sm text-white shadow-xl dark:bg-neutral-700',
      'transition-[opacity,translate] duration-200 motion-reduce:transition-none',
      open ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
    );
  }
  return cx(
    'mb-2 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-primary/25 border-s-4 border-s-primary bg-primary/[.06] py-1.5 ps-3 pe-1.5 text-sm text-ink dark:border-primary-light/30 dark:border-s-primary-light dark:bg-primary/15 dark:text-ink-dark',
    !open && 'hidden'
  );
}

export const SELECTION_BAR_COUNT = 'font-semibold whitespace-nowrap tabular-nums';
export const SELECTION_BAR_ACTIONS = 'ms-auto flex flex-wrap items-center gap-1.5';
/** The screen-reader-only live region next to the bar (it stays in the page while the bar is closed). */
export const SELECTION_BAR_LIVE = 'sr-only';
/** The thin line between the ordinary actions and the destructive ones. */
export const SELECTION_BAR_SEPARATOR = 'mx-0.5 h-5 w-px shrink-0 bg-current opacity-25';

/** "N hidden by filters" next to the count. */
export function selectionBarHiddenClass(placement: SelectionBarPlacement = 'top'): string {
  return cx('whitespace-nowrap', placement === 'bottom' ? 'text-amber-200' : 'text-amber-800 dark:text-amber-300');
}

/** The result of the last action ("8 succeeded, 2 failed"). */
export function selectionBarStatusClass(placement: SelectionBarPlacement = 'top', failed = false): string {
  if (!failed) return 'whitespace-nowrap';
  return cx('whitespace-nowrap font-medium', placement === 'bottom' ? 'text-red-300' : 'text-red-700 dark:text-red-300');
}

/** The "Select all N" / "Clear selection" / "Undo" / "Retry" text buttons: always underlined, at least 24 px high. */
export function selectionBarLinkClass(placement: SelectionBarPlacement = 'top'): string {
  return cx(
    'inline-flex min-h-6 cursor-pointer items-center rounded-sm px-1 whitespace-nowrap underline underline-offset-2 focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-60',
    placement === 'bottom' ? 'text-white/85 hover:text-white focus-visible:outline-white' : 'font-medium text-primary-strong focus-visible:outline-primary dark:text-primary-light'
  );
}

/**
 * The keys that "select all" picks: every row's key that is not disabled, keeping the ones already
 * selected first (so the order of earlier picks stays).
 */
export function selectAllKeys<K>(current: readonly K[], all: readonly K[], disabled: (key: K) => boolean = () => false): K[] {
  const out = [...current];
  const seen = new Set(current);
  for (const k of all) if (!seen.has(k) && !disabled(k)) {
    seen.add(k);
    out.push(k);
  }
  return out;
}

/** How many of the selected keys are not among the shown (filtered) keys: "N hidden by filters". */
export function hiddenSelectedCount<K>(selected: readonly K[], shown: Iterable<K>): number {
  if (!selected.length) return 0;
  const set = shown instanceof Set ? (shown as Set<K>) : new Set(shown);
  let n = 0;
  for (const k of selected) if (!set.has(k)) n++;
  return n;
}

/** What a bulk action reports back: how many items worked and how many failed. */
export interface SelectionBarResult {
  ok?: number;
  failed?: number;
}

/** Reads an action's settled value as a result with failures, or null when it is not one. */
export function selectionBarResult(value: unknown): Required<SelectionBarResult> | null {
  if (!value || typeof value !== 'object') return null;
  const { ok, failed } = value as SelectionBarResult;
  if (typeof failed !== 'number' || !Number.isFinite(failed) || failed <= 0) return null;
  return { ok: typeof ok === 'number' && Number.isFinite(ok) ? Math.max(0, ok) : 0, failed };
}

/** Actions in display order: the ordinary ones first, the destructive (danger) ones last. */
export function orderSelectionActions<A extends { danger?: boolean }>(actions: readonly A[] | undefined): { normal: A[]; danger: A[] } {
  const normal: A[] = [];
  const danger: A[] = [];
  for (const a of actions ?? []) (a.danger ? danger : normal).push(a);
  return { normal, danger };
}
