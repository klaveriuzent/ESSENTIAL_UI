/*
 * Alert look, shared by every framework layer: alertSetup() resolves the defaults (type, variant,
 * showIcon), alertRole() the ARIA role, the alert*Look() functions give each part's classes (and the
 * accent stripe as inline style), ALERT_PARTS the fixed classes, alertFocusAfterClose() keeps the
 * keyboard focus on the page when the alert closes. The React and Web Components alerts both draw
 * from this, so they look and behave the same.
 */
import { cx } from '../cx.ts';
import { getFocusable } from '../focus.ts';

// icon: built-in icon name; box: default look; solid: full-color look (text color included); strip: accent stripe color
export const ALERT_TYPES = {
  success: { box: 'border-success/30 bg-success/10', solid: 'bg-success text-white', strip: 'var(--color-success)', icon: 'CircleCheck', color: 'text-success dark:text-success-light' },
  info: { box: 'border-primary/30 bg-primary/10', solid: 'bg-primary text-white', strip: 'var(--color-primary)', icon: 'Info', color: 'text-primary dark:text-primary-light' },
  // the warning yellow is too light for an icon or a stripe on white: a darker amber keeps them at 3:1 or more
  warning: { box: 'border-warning/50 bg-warning/15', solid: 'bg-warning text-ink', strip: 'var(--color-amber-600, #d97706)', icon: 'CircleAlert', color: 'text-amber-700 dark:text-warning' },
  error: { box: 'border-danger/30 bg-danger/10', solid: 'bg-danger text-white', strip: 'var(--color-danger)', icon: 'CircleX', color: 'text-danger dark:text-danger-light' },
} as const;

/** The look of one alert type (an entry of ALERT_TYPES). */
export type AlertTypeLook = (typeof ALERT_TYPES)[keyof typeof ALERT_TYPES];

/** Options of alertSetup(). */
export interface AlertSetupOptions {
  type?: string;
  variant?: string;
  banner?: boolean;
  showIcon?: boolean;
  description?: boolean;
}

// ALERT_TYPES looked up by any type name (an unknown one gives undefined)
const TYPE_BY_NAME: Partial<Record<string, AlertTypeLook>> = ALERT_TYPES;

/**
 * Fixed classes: the wrapper inside the root (it clips only while closing, see alertClipLook), content and action.
 * On narrow screens (below 640 px) the action moves to its own row under the text.
 */
export const ALERT_PARTS = {
  clip: 'min-h-0',
  content: 'min-w-0 flex-1 break-words',
  action: 'shrink-0 max-sm:order-last max-sm:basis-full',
};

/**
 * Resolved settings: type defaults to 'info' ('warning' when banner), variant to 'accent' ('soft'
 * when banner), showIcon to true (the type is never told by color alone); big = there is a description.
 */
export function alertSetup({ type: typeProp, variant: variantProp, banner = false, showIcon, description = false }: AlertSetupOptions) {
  const type = typeProp ?? (banner ? 'warning' : 'info');
  const variant = variantProp ?? (banner ? 'soft' : 'accent');
  const t = TYPE_BY_NAME[type] ?? ALERT_TYPES.info;
  return { type, variant, t, banner, big: !!description, showIcon: showIcon ?? true, solid: variant === 'solid', accent: variant === 'accent' };
}

export type AlertSetup = ReturnType<typeof alertSetup>;

/**
 * ARIA role of the root. Not set: 'alert' for an error (read out at once), 'status' for the other types
 * (read out politely when it appears). '' or null: no role, e.g. for a note that is part of the page from the start.
 */
export function alertRole(type: string, role?: string | null): string | undefined {
  if (role === undefined) return type === 'error' ? 'alert' : 'status';
  return role || undefined;
}

/** Locale key of the hidden type prefix ("Warning:") read before the message. */
export function alertTypeKey(type: string): 'success' | 'info' | 'warning' | 'error' {
  return type === 'success' || type === 'warning' || type === 'error' ? type : 'info';
}

/**
 * Root classes: grid rows 1fr -> 0fr lets the box shrink smoothly when closed.
 */
export function alertRootLook(closing: boolean): string {
  return cx('grid transition-[grid-template-rows,opacity] duration-200', closing ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100');
}

/** The wrapper inside the root: clips the box only while it shrinks away, so long text and the focus ring are never cut. */
export function alertClipLook(closing: boolean): string {
  return cx(ALERT_PARTS.clip, closing && 'overflow-hidden');
}

/**
 * The box: classes and the accent stripe color.
 */
export function alertBoxLook({ t, solid, accent, banner, big }: AlertSetup): { className: string; style: Record<string, string> | undefined } {
  const className = cx(
    'flex gap-3 text-sm max-sm:flex-wrap',
    solid ? t.solid : 'text-ink dark:text-ink-dark',
    solid ? 'border-transparent' : accent ? 'border-line bg-surface shadow-sm dark:border-line-dark dark:bg-surface-dark' : t.box,
    banner ? 'border-0 px-4 py-2' : cx('rounded-lg border', big ? 'px-5 py-4' : 'px-4 py-2'),
    accent && 'border-l-4',
    big ? 'items-start' : 'items-center'
  );
  return { className, style: accent ? { borderLeftColor: t.strip } : undefined };
}

export function alertIconLook({ t, solid, big }: AlertSetup): string {
  return cx('flex shrink-0', !solid && t.color, big ? 'mt-0.5 [&_svg]:size-6' : '[&_svg]:size-4');
}

export function alertMessageLook({ big }: AlertSetup): string {
  return cx(big && 'mb-1 text-base font-medium');
}

// solid: the description keeps the full text color (a lighter one falls below 4.5:1 on the colored box)
export function alertDescriptionLook({ solid }: AlertSetup): string {
  return solid ? '' : 'text-ink/75 dark:text-ink-dark/75';
}

// 24 px button; the ::before layer widens the area that takes a click or tap to 44 px
export function alertCloseLook({ solid }: AlertSetup): string {
  return cx(
    'relative flex size-6 shrink-0 cursor-pointer items-center justify-center rounded transition-colors [&_svg]:size-4 before:absolute before:-inset-2.5 focus-visible:outline-2 focus-visible:outline-current',
    solid ? 'hover:bg-black/10' : 'text-ink/65 hover:text-ink dark:text-ink-dark/65 dark:hover:text-ink-dark'
  );
}

/**
 * Where the focus goes after the alert at `root` closes: `target` when given, else the next element Tab
 * reaches after the alert, else the one before it. Null when there is none.
 */
export function alertFocusTarget(root: HTMLElement, target?: HTMLElement | null): HTMLElement | null {
  if (target?.isConnected) return target;
  const all = getFocusable(root.ownerDocument.body).filter((el) => !root.contains(el));
  const after = all.find((el) => root.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
  if (after) return after;
  return all.filter((el) => root.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING).pop() ?? null;
}

/**
 * Call when the alert at `root` starts to close: if the focus is inside it (the × was pressed), moves it to
 * alertFocusTarget(), or to the alert's parent when the page has nothing else to focus, so it never falls back to the page body.
 */
export function alertFocusAfterClose(root: HTMLElement | null | undefined, target?: HTMLElement | null): void {
  if (!root) return;
  const active = root.ownerDocument.activeElement;
  if (!active || !root.contains(active)) return;
  const next = alertFocusTarget(root, target);
  if (next) {
    next.focus();
    return;
  }
  const parent = root.parentElement;
  if (!parent) return;
  if (!parent.hasAttribute('tabindex')) {
    parent.setAttribute('tabindex', '-1');
    parent.addEventListener('blur', () => parent.removeAttribute('tabindex'), { once: true });
  }
  parent.focus({ preventScroll: true });
}
