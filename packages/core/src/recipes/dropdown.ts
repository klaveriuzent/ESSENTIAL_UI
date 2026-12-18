/*
 * Dropdown look, shared by every framework layer: the menu, its items, dividers, group titles,
 * submenus, the popup and its arrow, and the split button of Dropdown.Button. The React and Web
 * Components dropdowns draw from this, so they look the same.
 */
import { cx } from '../cx.ts';

/** Stacking order of a dropdown popup (above modals and drawers, below tooltips). */
export const DROPDOWN_Z_INDEX = 1050;

/** Fixed classes per part. */
export const DROPDOWN_PARTS = {
  /** the box around the trigger */
  root: 'inline-flex',
  /** the popup in <body> (fades in; z-index DROPDOWN_Z_INDEX as a class, so classNames.popup can change it) */
  popup: 'z-[1050] transition-opacity duration-100 starting:opacity-0',
  /** the small pointer to the trigger */
  arrow: 'border border-line bg-surface dark:border-line-dark dark:bg-surface-dark',
  /** a menu list (the top one and each submenu) */
  menu: 'min-w-40 rounded-md border border-line bg-surface p-1 text-sm text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
  label: 'flex-1',
  extra: 'ml-4 text-xs text-ink/65 dark:text-ink-dark/65',
  divider: 'my-1 border-t border-line dark:border-line-dark',
  groupTitle: 'px-3 pt-2 pb-1 text-xs text-ink/65 dark:text-ink-dark/65',
  /** the item that holds a submenu */
  entry: 'relative',
  /** the arrow of an item with a submenu */
  submenuIcon: '!size-3.5 text-ink/65 dark:text-ink-dark/65',
  /** the main button and the arrow button of Dropdown.Button, joined */
  buttonGroup: 'inline-flex [&>*:first-child]:rounded-r-none [&>*:last-child_button]:-ml-px [&>*:last-child_button]:rounded-l-none',
};

/** A menu item: red when danger, highlighted when selected, faded when disabled. */
export function dropdownItemClass(danger?: boolean, active?: boolean, disabled?: boolean): string {
  return cx(
    'flex w-full items-center gap-2 rounded px-3 py-1.5 text-left whitespace-nowrap transition-colors outline-none [&_svg]:size-4 [&_svg]:shrink-0',
    disabled
      ? 'cursor-not-allowed opacity-40'
      : danger
        ? 'cursor-pointer text-danger dark:text-danger-light hover:bg-danger/10 focus-visible:bg-danger/10'
        : cx('cursor-pointer hover:bg-black/5 focus-visible:bg-black/5 dark:hover:bg-white/10 dark:focus-visible:bg-white/10', active && 'bg-primary/10 font-medium text-primary-strong dark:text-primary-light')
  );
}

/** A submenu list next to its item: on the right, or on the left when it would leave the screen. */
export function dropdownSubmenuClass(left: boolean): string {
  return cx(DROPDOWN_PARTS.menu, 'absolute top-0', left ? 'right-full mr-1' : 'left-full ml-1');
}
