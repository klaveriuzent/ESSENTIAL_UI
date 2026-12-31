/*
 * Card look, shared by every framework layer: cardVariant() resolves the look from variant / bordered,
 * cardRootLook() gives the root classes and inline style, the other functions the classes of the
 * header, body and action bar, CARD_PARTS the classes of the fixed inner parts. The React and Web
 * Components cards both draw from this, so they look the same.
 */
import { SHADOW, cx, unless } from '../cx.ts';

const THEME = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];

/** The look of a card. */
export type CardVariant = 'elevated' | 'outlined' | 'borderless' | 'filled' | 'accent';

/** Options of cardRootLook(). */
export interface CardRootLookOptions {
  /** resolved with cardVariant() */
  variant: CardVariant;
  /** accent strip color */
  color?: string;
  hoverable?: boolean;
  /** the card is a link (href): it gets the hover shadow and holds the stretched title link */
  clickable?: boolean;
  maximized?: boolean;
  /** the user's classes on the root (a shadow there replaces the default one) */
  rootUser?: string | null;
}

/**
 * A theme color name as its CSS variable, any other CSS color as is.
 */
export const cardColorVar = (c: string): string => (THEME.includes(c) ? `var(--color-${c})` : c);

/** Classes of the fixed inner parts. */
export const CARD_PARTS = {
  extra: 'ml-auto flex shrink-0 flex-wrap items-center gap-1',
  /** a tool button in the header (collapse, maximize, reload, close) */
  toolButton:
    'flex size-7 cursor-pointer items-center justify-center rounded-md text-ink/65 transition-colors hover:bg-black/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary pointer-coarse:size-11 dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-4',
  /** extra space before the close tool when other tools come first, so it is hard to hit by mistake */
  closeGap: 'ml-4',
  /** the message and retry button shown when a reload fails */
  error: 'flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-danger',
  /** the retry button inside the error message */
  retry:
    'cursor-pointer rounded-md font-medium underline underline-offset-2 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary pointer-coarse:min-h-11',
  /** the title as a link that stretches over the whole card (href) */
  titleLink:
    "text-inherit no-underline after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:outline-none focus-visible:after:rounded-md focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-primary",
  /** extra, tools and actions sit above the stretched title link, so they stay clickable */
  aboveLink: 'relative z-[1]',
  /** visually hidden text for screen readers (the loading note) */
  srOnly: 'sr-only',
  /** the reload icon while reloading */
  reloading: 'animate-spin [animation-direction:reverse]',
  /** the backdrop behind a maximized card */
  backdrop: 'fixed inset-0 z-[999] bg-black/45',
  /** the loading placeholder and its three lines */
  skeleton: 'animate-pulse space-y-3',
  skeletonLines: ['h-3 w-3/4 rounded bg-skeleton dark:bg-skeleton-dark', 'h-3 rounded bg-skeleton dark:bg-skeleton-dark', 'h-3 w-5/6 rounded bg-skeleton dark:bg-skeleton-dark'],
  /** one action cell: the action inside fills the whole cell, so the hover tint covers it */
  action: 'flex min-h-11 flex-1 items-stretch text-ink/65 dark:text-ink-dark/65 [&>*]:flex [&>*]:h-auto [&>*]:w-full [&>*]:items-center [&>*]:justify-center [&>*]:rounded-none',
};

/**
 * The look of a card: `variant` wins, else the older `bordered` prop, else elevated.
 */
export function cardVariant(variant?: CardVariant, bordered?: boolean): CardVariant {
  return variant ?? (bordered === undefined ? 'elevated' : bordered ? 'outlined' : 'borderless');
}

/**
 * Root classes and inline style of a card.
 */
export function cardRootLook({ variant, color = 'primary', hoverable = false, clickable = false, maximized = false, rootUser }: CardRootLookOptions): {
  className: string;
  style: Record<string, string> | undefined;
} {
  const filled = variant === 'filled';
  const className = cx(
    maximized ? 'fixed inset-4 z-[1000] flex flex-col overflow-auto sm:inset-8' : 'overflow-hidden',
    clickable && !maximized && 'relative',
    filled ? 'bg-page dark:bg-white/5' : 'bg-surface dark:bg-surface-dark',
    'rounded-md',
    (variant === 'outlined' || variant === 'accent') && 'border border-line dark:border-line-dark',
    variant === 'accent' && 'border-l-4',
    variant === 'borderless' && unless(rootUser, 'shadow-sm', SHADOW),
    variant === 'elevated' && unless(rootUser, 'shadow-md shadow-black/5 ring-1 ring-black/5 dark:ring-white/10', SHADOW),
    (hoverable || clickable) && (variant === 'elevated' ? 'transition-shadow hover:shadow-lg' : 'transition-shadow hover:shadow-md')
  );
  return { className, style: variant === 'accent' ? { borderLeftColor: cardColorVar(color) } : undefined };
}

/** Header / action bar dividers: a hairline that suits the card's background. */
const divider = (filled: boolean) => (filled ? 'border-black/5 dark:border-white/10' : 'border-line dark:border-line-dark');

/**
 * Header classes.
 */
export function cardHeaderClass({ open, filled, small }: { open: boolean; filled: boolean; small: boolean }): string {
  return cx('flex flex-wrap items-center justify-between gap-x-2 gap-y-1', open && cx('border-b', divider(filled)), small ? 'min-h-10 px-3 py-1.5' : 'min-h-14 px-4 py-2');
}

/**
 * Title classes.
 */
export const cardTitleClass = (small: boolean): string => cx('m-0 min-w-0 font-semibold break-words', small ? 'text-sm' : 'text-base');

/**
 * Heading level of the title: 1-6 (default 3), or null when the title should not be a heading (false / 0).
 */
export function cardHeadingLevel(level: number | false | null | undefined): number | null {
  if (level === false || level === 0) return null;
  const n = Math.round(Number(level ?? 3));
  return Number.isFinite(n) ? Math.min(6, Math.max(1, n)) : 3;
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex],[contenteditable="true"]';

/**
 * Moves the focus to the nearest focusable element after `root` (else before it) when the card is
 * about to be removed, so keyboard users do not lose their place. Returns the element that got focus.
 */
export function cardFocusAway(root: Element | null | undefined): HTMLElement | null {
  if (!root || typeof document === 'undefined') return null;
  const all = [...document.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => el.tabIndex >= 0 && !root.contains(el) && !el.closest('[inert],[hidden],[aria-hidden="true"]')
  );
  const after = all.filter((el) => root.compareDocumentPosition(el) & 4);
  const before = all.filter((el) => root.compareDocumentPosition(el) & 2).reverse();
  for (const el of [...after, ...before]) {
    el.focus({ preventScroll: true });
    if (document.activeElement === el) return el;
  }
  return null;
}

/**
 * Classes of the box around the tool buttons.
 * @param hasExtra  extra content sits before the tools
 */
export const cardToolsClass = (hasExtra: boolean): string => cx('flex items-center gap-1', hasExtra && 'ml-1');

/**
 * Body classes.
 */
export const cardBodyClass = ({ small, maximized }: { small: boolean; maximized: boolean }): string => cx(small ? 'p-3' : 'p-4', maximized && 'flex-1');

/**
 * Action bar classes.
 */
export function cardActionsClass(filled: boolean): string {
  return cx(
    'flex flex-wrap divide-x border-t',
    filled ? 'divide-black/5 border-black/5 dark:divide-white/10 dark:border-white/10' : 'divide-line border-line bg-page/60 dark:divide-line-dark dark:border-line-dark dark:bg-page-dark/60'
  );
}
