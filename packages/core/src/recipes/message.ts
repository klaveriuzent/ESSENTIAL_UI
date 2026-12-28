/*
 * Message look (the toasts of message.success() and friends), shared by every framework layer:
 * MESSAGE_TYPES gives each type's icon name and colors, messageLook() the classes of a message,
 * MESSAGE_PARTS the fixed classes, messageDuration() / messageLive() the timing and the live region.
 * The React and Web Components message functions draw from this, so they look and behave the same.
 */
import { cx } from '../cx.ts';

/** Kind of a message; sets its icon and stripe color. */
export type MessageType = 'success' | 'info' | 'warning' | 'error' | 'loading';

/** icon: built-in icon name; color: the icon's classes; stripe: the left border color */
export const MESSAGE_TYPES: Record<MessageType, { icon: string; color: string; stripe: string }> = {
  success: { icon: 'CircleCheck', color: 'text-success dark:text-success-light', stripe: 'border-l-success' },
  info: { icon: 'Info', color: 'text-primary dark:text-primary-light', stripe: 'border-l-primary' },
  // the darker yellow of light mode keeps the icon and stripe at 3:1 on white
  warning: { icon: 'CircleAlert', color: 'text-[var(--fg-warning)]', stripe: 'border-l-[var(--fg-warning)]' },
  error: { icon: 'CircleX', color: 'text-danger dark:text-danger-light', stripe: 'border-l-danger' },
  loading: { icon: 'Loader2', color: 'animate-spin text-primary dark:text-primary-light', stripe: 'border-l-primary' },
};

/**
 * Defaults of the message functions: distance from the top (px; undefined = below a top bar on narrow
 * screens, 8 px from sm up), shortest auto-close time (seconds; longer texts stay longer), most shown at once.
 */
export const MESSAGE_DEFAULTS: { top: number | undefined; duration: number; maxCount: number } = { top: undefined, duration: 10, maxCount: 3 };

/** Longest auto-close time a long text gets (seconds). */
export const MESSAGE_MAX_DURATION = 30;

/** How long the closing animation runs (ms). */
export const MESSAGE_EXIT_MS = 200;

/** Key that moves focus to the newest message (its action, else its close button). */
export const MESSAGE_FOCUS_KEY = 'F8';

/**
 * Fixed classes: the stack (fixed at the top of the page; topAuto when no `top` is set), its two live
 * regions (assertive for errors, polite for the rest), the icon box, the content, the action and close buttons.
 */
export const MESSAGE_PARTS = {
  host: 'pointer-events-none fixed inset-x-0 z-[2010] flex flex-col items-center gap-2 px-4',
  topAuto: 'top-16 sm:top-2',
  region: 'flex w-full flex-col items-center gap-2',
  icon: 'flex shrink-0',
  content: 'min-w-0 flex-1 break-words',
  action:
    'shrink-0 rounded px-2 py-1 font-medium text-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary dark:text-primary-light cursor-pointer',
  close:
    '-my-1 -mr-2 ml-auto inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded text-ink/65 transition-colors hover:bg-black/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark',
};

/** The role of a message, kept for callers that read it: only errors interrupt screen readers. */
export const messageRole = (type?: string): 'alert' | 'status' => (type === 'error' ? 'alert' : 'status');

/** Which live region a message goes into: errors interrupt (assertive), unless they carry an action; the rest wait (polite). */
export const messageLive = (type?: string, hasAction = false): 'assertive' | 'polite' => (type === 'error' && !hasAction ? 'assertive' : 'polite');

/**
 * Seconds before a message closes by itself (0 = stays until closed):
 * a message with an action always stays; its own `duration` wins next; an error stays; then the
 * `message.config({ duration })` default when one was set; else long enough to read the text
 * (at least MESSAGE_DEFAULTS.duration, about 12 characters a second, at most MESSAGE_MAX_DURATION).
 */
export function messageDuration({
  type,
  duration,
  action = false,
  content,
  fallback,
}: { type?: string; duration?: number; action?: boolean; content?: unknown; fallback?: number } = {}): number {
  if (action) return 0;
  if (typeof duration === 'number' && Number.isFinite(duration)) return Math.max(0, duration);
  if (type === 'error') return 0;
  if (typeof fallback === 'number' && Number.isFinite(fallback)) return Math.max(0, fallback);
  const chars = typeof content === 'string' || typeof content === 'number' ? String(content).length : 0;
  return Math.min(MESSAGE_MAX_DURATION, Math.max(MESSAGE_DEFAULTS.duration, Math.ceil(chars / 12)));
}

/**
 * Classes of a message's root: the card, the type's stripe color, and the enter / leave animation
 * (`closing` while it fades out). Full width on narrow screens.
 */
export function messageLook({ type, closing = false }: { type?: string; closing?: boolean } = {}): string {
  return cx(
    'pointer-events-auto flex w-full max-w-[calc(100vw-32px)] items-center gap-2.5 rounded-md border-l-4 bg-surface py-2.5 pr-3 pl-3 text-sm text-ink shadow-lg shadow-black/10 ring-1 ring-black/5 sm:w-auto sm:min-w-56',
    'dark:bg-surface-dark dark:text-ink-dark dark:ring-white/10 [&_svg]:size-4 [&_svg]:shrink-0',
    (type ? MESSAGE_TYPES[type as MessageType]?.stripe : undefined) ?? 'border-l-primary',
    'transition-[opacity,translate] duration-200 starting:-translate-y-2 starting:opacity-0',
    closing && '-translate-y-2 opacity-0'
  );
}
