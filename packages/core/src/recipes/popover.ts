/*
 * Popover and Popconfirm look, shared by every framework layer: the card-like bubble (POPOVER_PARTS),
 * the title row (popoverTitleClass), the confirm bubble's parts (POPCONFIRM_PARTS) and its icon
 * (popconfirmIconClass). The React and Web Components versions draw from this, so they look the same.
 */
import { cx } from '../cx.ts';

/** Stacking order of a popover (above drawers, under modals' popups and tooltips). */
export const POPOVER_Z_INDEX = 1030;

/** Stacking order of a popconfirm. */
export const POPCONFIRM_Z_INDEX = 1060;

/** Fixed classes of a popover: the bubble, its arrow, the box around the content, the content part. */
export const POPOVER_PARTS = {
  root: 'max-w-80 min-w-44 rounded-lg border border-line bg-surface text-sm text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
  arrow: 'border border-line bg-inherit dark:border-line-dark',
  // the box takes the bubble's background and corners, so it covers the inner half of the arrow;
  // tall content scrolls inside it on a low screen (the arrow sits outside the box, so it is not cut off)
  box: 'relative max-h-[calc(100dvh-24px)] overflow-y-auto rounded-[inherit] bg-inherit',
  content: 'px-4 py-3 text-ink/80 dark:text-ink-dark/80',
};

/** The title row of a popover; a line under it when content follows. */
export function popoverTitleClass(hasContent: boolean): string {
  return cx('px-4 py-2.5 font-semibold', hasContent && 'border-b border-line dark:border-line-dark');
}

/** Fixed classes of a popconfirm: the bubble (wider than a popover), the inner layout and the button row. */
export const POPCONFIRM_PARTS = {
  root: 'max-w-80 min-w-60 rounded-lg border border-line bg-surface text-sm text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
  body: 'p-3',
  row: 'flex gap-3',
  text: 'min-w-0 self-center',
  title: 'font-semibold',
  description: 'mt-0.5 text-ink/70 dark:text-ink-dark/70',
  buttons: 'mt-3 flex justify-end gap-2 border-t border-line pt-3 dark:border-line-dark',
  // the failure of the last OK (role="alert"); takes no room while empty
  error: 'mt-2 text-sm font-medium text-danger-strong empty:mt-0 dark:text-danger-light',
};

/** The icon square of a popconfirm: red when the OK button is danger, otherwise amber. */
export function popconfirmIconClass(danger?: boolean): string {
  return cx(
    'flex size-8 shrink-0 items-center justify-center rounded-md [&_svg]:size-4',
    danger ? 'bg-danger/10 text-danger-strong dark:text-danger-light' : 'bg-warning/15 text-warning'
  );
}
