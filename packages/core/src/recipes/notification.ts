/*
 * Notification look (the cards of notification.success() and friends), shared by every framework
 * layer: NOTIFICATION_TYPES gives each type's icon name and tones, NOTIFICATION_SPOTS where each
 * screen corner sits and which way its cards slide, notificationLook() the classes of a card and
 * NOTIFICATION_PARTS the fixed classes. The React and Web Components notification functions draw
 * from this, so they look the same.
 */
import { cx } from '../cx.ts';

/** Kind of a notification; sets its icon and top strip color. */
export type NotificationType = 'success' | 'info' | 'warning' | 'error';

/** Screen corner (or edge) of a notification. */
export type NotificationPlacement = 'topLeft' | 'top' | 'topRight' | 'bottomLeft' | 'bottom' | 'bottomRight';

/** icon: built-in icon name; strip: the line along the top edge; tile: the tinted square behind the icon */
export const NOTIFICATION_TYPES: Record<NotificationType, { icon: string; strip: string | null; tile: string }> = {
  success: { icon: 'CircleCheck', strip: 'bg-success', tile: 'bg-success/10 text-success-strong dark:text-success-light' },
  info: { icon: 'Info', strip: 'bg-primary', tile: 'bg-primary/10 text-primary-strong dark:text-primary-light' },
  // the icon uses the darker warning text color: plain yellow on the pale tile is too faint
  warning: { icon: 'CircleAlert', strip: 'bg-warning', tile: 'bg-warning/15 text-[var(--fg-warning)]' },
  error: { icon: 'CircleX', strip: 'bg-danger', tile: 'bg-danger/10 text-danger-strong dark:text-danger-light' },
};

/** The tones of a notification without a type (or with a custom icon only). */
export const NOTIFICATION_NEUTRAL: { strip: string | null; tile: string } = { strip: null, tile: 'bg-black/5 text-ink/70 dark:bg-white/10 dark:text-ink-dark/70' };

/** Every placement, in the order the stacks are drawn. */
export const NOTIFICATION_PLACEMENTS: NotificationPlacement[] = ['topLeft', 'top', 'topRight', 'bottomLeft', 'bottom', 'bottomRight'];

/** Where each corner sits (box), which way its cards slide out (move) and in (enter). Static strings: Tailwind only generates classes it can read in full. */
export const NOTIFICATION_SPOTS: Record<NotificationPlacement, { box: string; move: string; enter: string }> = {
  topLeft: { box: 'left-0 items-start', move: '-translate-x-8', enter: 'starting:-translate-x-8' },
  top: { box: 'inset-x-0 items-center', move: '-translate-y-4', enter: 'starting:-translate-y-4' },
  topRight: { box: 'right-0 items-end', move: 'translate-x-8', enter: 'starting:translate-x-8' },
  bottomLeft: { box: 'left-0 items-start', move: '-translate-x-8', enter: 'starting:-translate-x-8' },
  bottom: { box: 'inset-x-0 items-center', move: 'translate-y-4', enter: 'starting:translate-y-4' },
  bottomRight: { box: 'right-0 items-end', move: 'translate-x-8', enter: 'starting:translate-x-8' },
};

/**
 * Defaults of the notification functions: corner, distance from the top / bottom (px), seconds before an info or
 * success card closes (errors, warnings and cards with buttons stay, see notificationDuration), most shown at once
 * (0 = no limit).
 */
export const NOTIFICATION_DEFAULTS = { placement: 'topRight' as NotificationPlacement, top: 24, bottom: 24, duration: 10, maxCount: 5 };

/** Key that moves focus to the newest card (and back again from inside a card). */
export const NOTIFICATION_FOCUS_KEY = 'F8';

/** A corner shows a "Close all" button when it holds more cards than this. */
export const NOTIFICATION_CLOSE_ALL_FROM = 2;

/**
 * Seconds a card stays: its own `duration` when given; otherwise errors, warnings and cards with buttons stay
 * until closed (0), so there is time to read them and use the buttons; the rest use `fallback` (the default).
 */
export function notificationDuration({ type, duration, actions = false, fallback }: { type?: string; duration?: number | null; actions?: boolean; fallback: number }): number {
  if (typeof duration === 'number' && !Number.isNaN(duration)) return duration;
  if (type === 'error' || type === 'warning' || actions) return 0;
  return fallback;
}

/** How long the closing animation runs (ms). */
export const NOTIFICATION_EXIT_MS = 200;

/** Fixed classes of the parts. */
export const NOTIFICATION_PARTS = {
  content: 'min-w-0 flex-1 self-center break-words',
  actions: 'mt-3 flex gap-2',
  closeAll:
    'pointer-events-auto cursor-pointer rounded-md bg-surface px-3 py-1.5 text-xs font-medium text-ink/80 shadow ring-1 ring-black/5 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-primary dark:bg-surface-dark dark:text-ink-dark/80 dark:ring-white/10 dark:hover:text-ink-dark',
  close:
    // 24 px; on touch screens the area that takes the tap is 44 px
    'absolute top-2.5 right-2.5 flex cursor-pointer rounded p-1 text-ink/65 transition-colors after:absolute after:-inset-2.5 after:hidden hover:bg-black/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:after:block dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-4',
};

/**
 * How a card is announced. The cards sit in one polite live region, so most need nothing (undefined); an error
 * interrupts through its own aria-live. No role alert / status: inside a live region those are read twice.
 */
export const notificationLive = (type?: string): 'assertive' | undefined => (type === 'error' ? 'assertive' : undefined);

/** @deprecated The cards are named groups now, see notificationLive. Kept for code that draws its own cards. */
export const notificationRole = (type?: string): 'alert' | 'status' => (type === 'error' || type === 'warning' ? 'alert' : 'status');

/** The tones of a type (neutral for none). */
export const notificationTone = (type?: string): { strip: string | null; tile: string } => (type ? NOTIFICATION_TYPES[type as NotificationType] : undefined) ?? NOTIFICATION_NEUTRAL;

/** Classes of one corner's stack (fixed to the window; newest card nearest the edge). */
export function notificationStackClass(placement: NotificationPlacement): string {
  const spot = NOTIFICATION_SPOTS[placement] ?? NOTIFICATION_SPOTS.topRight;
  // the safe-area padding keeps cards clear of a phone's notch and home bar
  return cx(
    'pointer-events-none fixed z-[2010] flex gap-3 px-4',
    placement.startsWith('top') ? 'flex-col pt-[env(safe-area-inset-top)]' : 'flex-col-reverse pb-[env(safe-area-inset-bottom)]',
    spot.box
  );
}

/**
 * Classes of a card's root: the card, the enter / leave slide of its corner (`closing` while it
 * fades out; no movement with reduced motion) and a pointer cursor when it is clickable.
 */
export function notificationLook({ placement = 'topRight', closing = false, clickable = false }: { placement?: NotificationPlacement; closing?: boolean; clickable?: boolean } = {}): string {
  const spot = NOTIFICATION_SPOTS[placement] ?? NOTIFICATION_SPOTS.topRight;
  return cx(
    'pointer-events-auto relative flex w-96 max-w-[calc(100vw-32px)] gap-3 overflow-hidden rounded-md bg-surface p-4 text-sm text-ink shadow-lg shadow-black/10 ring-1 ring-black/5',
    'dark:bg-surface-dark dark:text-ink-dark dark:ring-white/10',
    'transition-[opacity,translate] duration-200 starting:opacity-0 motion-reduce:transition-none',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
    spot.enter,
    closing && cx(spot.move, 'opacity-0'),
    clickable && 'cursor-pointer'
  );
}

/** The strip along the top edge (null when the type has none). */
export const notificationStripClass = (strip: string): string => cx('absolute inset-x-0 top-0 h-1', strip);

/** The square behind the icon. */
export const notificationIconClass = (tile: string): string => cx('flex size-9 shrink-0 items-center justify-center rounded-md [&_svg]:size-5', tile);

/** The title; room on the right for the close button. */
export const notificationTitleClass = ({ description = false, closable = false }: { description?: boolean; closable?: boolean } = {}): string =>
  cx('font-semibold', description && 'mb-0.5', closable && 'pr-6');

/** The description; room for the close button when there is no title. */
export const notificationDescriptionClass = ({ title = false, closable = false }: { title?: boolean; closable?: boolean } = {}): string =>
  cx('text-ink/70 dark:text-ink-dark/70', closable && !title && 'pr-6');

/** The bar along the bottom edge that shrinks while the card waits to close (showProgress). Plain yellow is too faint on white. */
export const notificationProgressClass = (strip: string | null): string =>
  cx('absolute bottom-0 left-0 h-1 w-full origin-left', strip === 'bg-warning' ? 'bg-[var(--fg-warning)]' : (strip ?? 'bg-primary'));

const isLiveCard = (el: Element | null): el is HTMLElement => !!el && el.matches('[data-slot="notification"]:not([data-closing])');

/** Focuses the first of `targets` that can take focus now (on the page, not in a closing card); true when one did. */
export function focusFirst(targets: (Element | null | undefined)[]): boolean {
  for (const el of targets) {
    if (!el || !el.isConnected || typeof (el as HTMLElement).focus !== 'function' || el.closest('[data-closing]')) continue;
    (el as HTMLElement).focus();
    if (el.ownerDocument.activeElement === el) return true;
  }
  return false;
}

/**
 * A card is closing while focus is inside it (close button, action button, Escape): move focus to the next card
 * in its corner (the one after it, else the one before), else back to where focus was before it went into the
 * cards (`returnTo`), else to the element that had focus when the card opened (`opener`), so it never drops to
 * the page. Cards that are closing carry `data-closing`.
 */
export function notificationFocusAfterClose(card: HTMLElement, returnTo: Element | null | undefined, opener?: Element | null): void {
  if (!card.contains(card.ownerDocument.activeElement)) return;
  let next: Element | null = card.nextElementSibling;
  while (next && !isLiveCard(next)) next = next.nextElementSibling;
  if (!next) {
    next = card.previousElementSibling;
    while (next && !isLiveCard(next)) next = next.previousElementSibling;
  }
  focusFirst([next, returnTo, opener]);
}
