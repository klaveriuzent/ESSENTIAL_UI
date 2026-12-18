/*
 * Empty look, shared by every framework layer: EMPTY_IMAGES are the two built-in pictures (an empty
 * tray in a soft grey tile, 'default' and the small 'simple' one for tight places), emptyLook() the
 * classes of each part. The React and Web Components Empty (also the empty state of the tables) draw
 * from this, so they look the same.
 */
import { cx } from '../cx.ts';

/** A built-in picture: the tile, the icon inside it (the Inbox icon) and its stroke width. */
export interface EmptyImageLook {
  tile: string;
  icon: string;
  strokeWidth: number;
}

/** The built-in pictures by preset name. */
export const EMPTY_IMAGES: Record<'default' | 'simple', EmptyImageLook> = {
  default: {
    tile: 'flex size-14 items-center justify-center rounded-2xl bg-black/5 text-ink/65 dark:bg-white/10 dark:text-ink-dark/65',
    icon: 'size-7',
    strokeWidth: 1.75,
  },
  simple: {
    tile: 'flex size-9 items-center justify-center rounded-xl bg-black/5 text-ink/65 dark:bg-white/10 dark:text-ink-dark/65',
    icon: 'size-[18px]',
    strokeWidth: 2,
  },
};

/**
 * Classes of the parts; `simple` = the small picture (less space around it).
 * root, image (the picture box), img (an <img> from a URL), description, footer
 */
export function emptyLook(simple = false): { root: string; image: string; img: string; description: string; footer: string } {
  return {
    root: cx('flex flex-col items-center px-2 text-center text-sm', simple ? 'my-2' : 'my-8'),
    image: cx('flex justify-center', simple ? 'mb-2' : 'mb-3'),
    img: cx('w-auto', simple ? 'h-10' : 'h-24'),
    description: cx('text-ink/65 dark:text-ink-dark/65', !simple && 'font-medium'),
    footer: 'mt-4',
  };
}
