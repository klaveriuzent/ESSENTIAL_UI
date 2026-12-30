/*
 * Drawer look, shared by every framework layer: drawerLook(options) gives the classes of every part of
 * the drawer (root panel, mask, header, close, title, extra, body, footer) and the panel's inline
 * style. The React and Web Components drawers both draw from this.
 */
import { cx } from '../cx.ts';

/** The side a drawer slides in from. */
export type DrawerPlacement = 'right' | 'left' | 'top' | 'bottom';

/** Open / close animation length in ms. */
export const DRAWER_DURATION = 300;

/** Default stacking order of the overlay root. */
export const DRAWER_Z_INDEX = 1000;

const PLACEMENT: Record<DrawerPlacement, { panel: string; hidden: string; horizontal: boolean }> = {
  right: { panel: 'inset-y-0 right-0', hidden: 'translate-x-full', horizontal: true },
  left: { panel: 'inset-y-0 left-0', hidden: '-translate-x-full', horizontal: true },
  top: { panel: 'inset-x-0 top-0', hidden: '-translate-y-full', horizontal: false },
  bottom: { panel: 'inset-x-0 bottom-0', hidden: 'translate-y-full', horizontal: false },
};

export interface DrawerLookOptions {
  /** shown classes, or hidden ones (closing, and the first frame of opening so the slide-in plays) */
  visible?: boolean;
  placement?: DrawerPlacement;
  /** default 378px, large 736px */
  size?: 'default' | 'large';
  /** overrides size (left/right) */
  width?: number | string;
  /** overrides size (top/bottom) */
  height?: number | string;
}

/** What drawerLook() returns. */
export interface DrawerLook {
  root: string;
  rootStyle: { width?: number | string; maxWidth?: string; height?: number | string; maxHeight?: string; pointerEvents: 'auto' };
  mask: string;
  header: string;
  close: string;
  title: string;
  extra: string;
  body: string;
  footer: string;
}

/**
 * Classes per part and the panel's inline style.
 */
export function drawerLook({ visible = true, placement = 'right', size = 'default', width, height }: DrawerLookOptions = {}): DrawerLook {
  const p = PLACEMENT[placement] ?? PLACEMENT.right;
  const defaultSize = size === 'large' ? 736 : 378;
  // the preset height leaves a strip of the page in view on a short screen (a phone on its side); an own height may fill it
  const maxHeight = height == null ? 'calc(100dvh - 3rem)' : '100dvh';
  const sizeStyle = p.horizontal ? { width: width ?? defaultSize, maxWidth: '100vw' } : { height: height ?? defaultSize, maxHeight };
  return {
    root: cx(
      'absolute flex flex-col bg-surface text-ink shadow-2xl outline-none transition-transform duration-300 ease-out dark:bg-surface-dark dark:text-ink-dark',
      p.panel,
      visible ? 'translate-x-0 translate-y-0' : p.hidden
    ),
    rootStyle: { ...sizeStyle, pointerEvents: 'auto' },
    mask: cx('absolute inset-0 bg-black/45 transition-opacity duration-300', visible ? 'opacity-100' : 'opacity-0'),
    header: 'flex shrink-0 items-center gap-3 border-b border-line px-6 py-4 dark:border-line-dark',
    close:
      // 32 px, 44 px on touch screens (the header keeps its height)
      '-ms-2 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded text-ink/65 transition-colors hover:bg-black/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:-my-2 pointer-coarse:-ms-3.5 pointer-coarse:size-11 dark:hover:text-ink-dark dark:text-ink-dark/65 dark:hover:bg-white/10',
    title: 'min-w-0 flex-1 text-base break-words font-semibold',
    extra: 'flex shrink-0 items-center gap-2',
    body: 'min-h-0 flex-1 overflow-auto p-6 text-sm',
    // clear of a phone's home bar, except for a drawer at the top
    footer: cx('shrink-0 border-t border-line px-6 pt-3 dark:border-line-dark', placement === 'top' ? 'pb-3' : 'pb-[max(0.75rem,env(safe-area-inset-bottom))]'),
  };
}
