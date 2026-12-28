/*
 * Action handling for DocumentHeader, kept free of React so tests/core/purchasing.test.js can run it.
 */

/** The fields of a DocumentHeader action read here; other fields (label, onClick, ...) pass through untouched. */
export interface HeaderAction<S = string> {
  statuses?: S[];
  hidden?: boolean;
  can?: boolean | ((status: S) => boolean);
  overflow?: boolean;
  type?: string;
  danger?: boolean;
}

/**
 * Whether an action applies now.
 * action: { statuses?: string[], hidden?: boolean, can?: boolean | (status) => boolean }
 */
export function isAvailable<S = string>(action: HeaderAction<S> | null | undefined, status: S): boolean {
  if (!action || action.hidden) return false;
  if (Array.isArray(action.statuses) && !action.statuses.includes(status)) return false;
  if (typeof action.can === 'function') return !!action.can(status);
  if (action.can === false) return false;
  return true;
}

/**
 * Which actions show as buttons and which go into the "more" menu.
 * - only available actions count
 * - `max` buttons at most (the rest overflow), primary actions first in line for a button
 * - narrow: one button (the first primary, or the first action), the rest overflow
 * - actions with `overflow: true` always go to the menu
 * Returns { buttons, menu } in the original order, except that primary buttons always come last (the same spot,
 * whatever the array order) and danger items always come last in the menu (so they can sit under a divider).
 */
export function splitActions<S = string, A extends HeaderAction<S> = HeaderAction<S>>(
  actions: A[] = [],
  { status, max = 3, narrow = false }: { status?: S; max?: number; narrow?: boolean } = {},
): { buttons: A[]; menu: A[] } {
  const available = actions.filter((a) => isAvailable(a, status as S));
  const pinned = available.filter((a) => !a.overflow);
  const limit = narrow ? 1 : max;
  const ranked = [...pinned].sort((a, b) => Number(b.type === 'primary') - Number(a.type === 'primary'));
  const chosen = new Set(ranked.slice(0, limit));
  const isPrimary = (a: A) => a.type === 'primary';
  const buttons = available.filter((a) => chosen.has(a));
  const menu = available.filter((a) => !chosen.has(a));
  return {
    buttons: [...buttons.filter((a) => !isPrimary(a)), ...buttons.filter(isPrimary)],
    menu: [...menu.filter((a) => !a.danger), ...menu.filter((a) => !!a.danger)],
  };
}
