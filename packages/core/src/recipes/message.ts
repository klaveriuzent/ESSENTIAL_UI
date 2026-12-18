/*
 * Message look (the toasts of message.success() and friends), shared by every framework layer:
 * MESSAGE_TYPES gives each type's icon name and colors, messageLook() the classes of a message,
 * MESSAGE_PARTS the fixed classes. The React and Web Components message functions draw from this, so
 * they look the same.
 */
import { cx } from '../cx.ts';

/** Kind of a message; sets its icon and stripe color. */
export type MessageType = 'success' | 'info' | 'warning' | 'error' | 'loading';

/** icon: built-in icon name; color: the icon's classes; stripe: the left border color */
export const MESSAGE_TYPES: Record<MessageType, { icon: string; color: string; stripe: string }> = {
  success: { icon: 'CircleCheck', color: 'text-success dark:text-success-light', stripe: 'border-l-success' },
  info: { icon: 'Info', color: 'text-primary dark:text-primary-light', stripe: 'border-l-primary' },
  warning: { icon: 'CircleAlert', color: 'text-warning', stripe: 'border-l-warning' },
  error: { icon: 'CircleX', color: 'text-danger dark:text-danger-light', stripe: 'border-l-danger' },
  loading: { icon: 'Loader2', color: 'animate-spin text-primary dark:text-primary-light', stripe: 'border-l-primary' },
};

/** Defaults of the message functions: distance from the top (px), seconds before closing, most shown at once (0 = no limit). */
export const MESSAGE_DEFAULTS = { top: 8, duration: 3, maxCount: 0 };

/** How long the closing animation runs (ms). */
export const MESSAGE_EXIT_MS = 200;

/** Fixed classes: the stack (fixed at the top of the page), the icon box and the content. */
export const MESSAGE_PARTS = {
  host: 'pointer-events-none fixed inset-x-0 z-[2010] flex flex-col items-center gap-2 px-4',
  icon: 'flex shrink-0',
  content: 'min-w-0 break-words',
};

/** The role of a message: errors and warnings interrupt screen readers, the others wait. */
export const messageRole = (type?: string): 'alert' | 'status' => (type === 'error' || type === 'warning' ? 'alert' : 'status');

/**
 * Classes of a message's root: the card, the type's stripe color, and the enter / leave animation
 * (`closing` while it fades out).
 */
export function messageLook({ type, closing = false }: { type?: string; closing?: boolean } = {}): string {
  return cx(
    'pointer-events-auto flex max-w-[calc(100vw-32px)] min-w-56 items-center gap-2.5 rounded-md border-l-4 bg-surface py-2.5 pr-4 pl-3 text-sm text-ink shadow-lg shadow-black/10 ring-1 ring-black/5',
    'dark:bg-surface-dark dark:text-ink-dark dark:ring-white/10 [&_svg]:size-4 [&_svg]:shrink-0',
    (type ? MESSAGE_TYPES[type as MessageType]?.stripe : undefined) ?? 'border-l-primary',
    'transition-[opacity,translate] duration-200 starting:-translate-y-2 starting:opacity-0',
    closing && '-translate-y-2 opacity-0'
  );
}
