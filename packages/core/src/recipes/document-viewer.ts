/*
 * DocumentViewer: the look shared by every framework layer. A frame that previews attachments (PDF,
 * pictures, text) next to a form, with a toolbar and, for several files, a strip of file tabs.
 */
import { cx } from '../cx.ts';

/** Parts (classNames / styles keys; data-slot="document-viewer-<part>"). */
export type DocumentViewerPart = 'root' | 'toolbar' | 'title' | 'actions' | 'tabs' | 'tab' | 'body' | 'frame' | 'image' | 'fallback';

export function documentViewerRootClass(bordered = true): string {
  return cx(
    // width from the parent only: a long tab strip or a zoomed picture scrolls instead of widening the page
    'flex min-h-0 min-w-0 flex-col [contain:inline-size] overflow-hidden bg-surface text-sm text-ink dark:bg-surface-dark dark:text-ink-dark',
    bordered && 'rounded-lg border border-line dark:border-line-dark'
  );
}

export const DOCUMENT_VIEWER_TOOLBAR = 'flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-b border-line px-2 py-1.5 dark:border-line-dark';
export const DOCUMENT_VIEWER_TITLE = 'flex min-w-32 flex-1 items-center gap-2 ps-1';
export const DOCUMENT_VIEWER_NAME = 'truncate font-medium';
export const DOCUMENT_VIEWER_META = 'shrink-0 text-xs text-ink/65 tabular-nums dark:text-ink-dark/65';
export const DOCUMENT_VIEWER_ACTIONS = 'ms-auto flex shrink-0 items-center gap-0.5';
export const DOCUMENT_VIEWER_SEP = 'mx-1 h-4 w-px bg-line dark:bg-line-dark';
/** The zoom percent (a button: back to fit); at least 24 px tall, 44 px on touch screens. */
export const DOCUMENT_VIEWER_ZOOM = 'inline-flex min-h-6 w-11 items-center justify-center text-center text-xs text-ink/65 tabular-nums pointer-coarse:min-h-11 dark:text-ink-dark/65';

export const DOCUMENT_VIEWER_TABS = 'flex shrink-0 gap-1 overflow-x-auto border-b border-line px-2 py-1.5 dark:border-line-dark';

export function documentViewerTabClass(active: boolean): string {
  return cx(
    'flex min-h-7 max-w-56 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs whitespace-nowrap pointer-coarse:min-h-11',
    'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary',
    active
      ? 'bg-primary/10 font-medium text-primary-strong dark:bg-primary/20 dark:text-primary-light'
      : 'text-ink/75 hover:bg-black/5 hover:text-ink dark:text-ink-dark/75 dark:hover:bg-white/10 dark:hover:text-ink-dark'
  );
}

export const DOCUMENT_VIEWER_TAB_NAME = 'truncate';

export const DOCUMENT_VIEWER_BODY = 'relative min-h-0 flex-1 overflow-auto bg-neutral-100 dark:bg-neutral-900';
export const DOCUMENT_VIEWER_FRAME = 'block h-full w-full border-0 bg-white';
/** The box around the picture: centers it while it is smaller than the view, scrolls once it is larger. */
export const DOCUMENT_VIEWER_STAGE = 'flex min-h-full min-w-full w-max items-center justify-center p-4';
export const DOCUMENT_VIEWER_IMAGE = 'block max-w-none shadow-md transition-transform duration-150 motion-reduce:transition-none select-none';

export const DOCUMENT_VIEWER_FALLBACK = 'flex h-full min-h-48 flex-col items-center justify-center gap-2 p-6 text-center';
export const DOCUMENT_VIEWER_FALLBACK_ICON = 'mb-1 flex size-14 items-center justify-center rounded-xl bg-surface text-ink/55 shadow-sm dark:bg-surface-dark dark:text-ink-dark/60';
export const DOCUMENT_VIEWER_FALLBACK_NAME = 'max-w-full truncate font-medium';
export const DOCUMENT_VIEWER_FALLBACK_TEXT = 'text-ink/65 dark:text-ink-dark/65';
/** Shown while a file is being read or a picture is loading, over the (hidden) picture. */
export const DOCUMENT_VIEWER_LOADING = 'absolute inset-0 flex items-center justify-center';
export const DOCUMENT_VIEWER_EMPTY = 'flex h-full min-h-48 items-center justify-center p-6 text-ink/65 dark:text-ink-dark/65';
