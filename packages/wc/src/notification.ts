/*
 * notification: a card in a corner of the screen, like React's `notification`. No element to write:
 * call the functions.
 *   import { notification } from '@klaveriuzent/essential-ui-wc';   // or '@klaveriuzent/essential-ui-wc/notification.js'
 *   notification.success({ message: 'PO approved', description: 'PO-2026-0012 was approved by Budi.' });
 *   notification.open({ message: 'New purchase request', duration: 0, key: 'pr',
 *     actions: [{ label: 'View', type: 'primary', onClick: () => go('/pr/0012') }] });
 *   notification.info({ key: 'pr', message: 'Updated' });        // same key: updated in place
 *   await notification.warning({ message: 'Budget at 92%' });     // resolves (true) after it closed
 *   notification.config({ placement: 'bottomRight', duration: 6, maxCount: 3 });
 *   notification.destroy();                                       // closes every card (or one, by key)
 *
 * open / success / info / warning / error take { message (or title), description, type, placement
 * ('topLeft' | 'top' | 'topRight' (default) | 'bottomLeft' | 'bottom' | 'bottomRight'), duration
 * (seconds; 0 = stays open; default 10 for info / success, while errors, warnings and cards with buttons stay
 * until closed), key, icon (a DOM node or a built-in icon name), closable
 * (default true), closeIcon (node or icon name; null hides the close button), btn / actions (a DOM node,
 * or a list of { label, type, danger, closeOnClick (default true), onClick } drawn as small buttons),
 * pauseOnHover (default true: the pointer over the card or focus inside it holds the timer),
 * showProgress (a bar that shrinks until it closes), onClick, onClose, className, style, classNames,
 * styles } and return a close function that is also awaitable. Texts are text (never HTML) or DOM nodes.
 *
 * The cards stack per corner inside one live region (aria-live="polite") in <body>; each corner is a region
 * named "Notifications", with a "Close all" button once it holds more than two cards. Each card is a group named
 * by its type and title ("Error: Sync failed"); errors interrupt (aria-live="assertive"), the others wait. F8 moves focus to the newest card (and back), Escape closes
 * the focused card, and when a focused card closes focus moves to the next card or back to where it was. The close
 * button is named after its card ("Close PO approved"); its word and the type words come from the Notification
 * texts (configure({ locale }) or notification.config({ locale: { close, error } })). Cards slide in and out
 * (not with reduced motion). Parts: root, strip, icon, content, title, description, actions, close,
 * progress (data-slot="notification", "notification-strip", ...); notification.config({ classNames,
 * styles }) sets defaults under each card's own.
 */
import {
  NOTIFICATION_CLOSE_ALL_FROM,
  NOTIFICATION_DEFAULTS,
  NOTIFICATION_EXIT_MS,
  NOTIFICATION_FOCUS_KEY,
  NOTIFICATION_PARTS,
  NOTIFICATION_TYPES,
  focusFirst,
  notificationDescriptionClass,
  notificationDuration,
  notificationFocusAfterClose,
  notificationIconClass,
  notificationLive,
  notificationLook,
  notificationProgressClass,
  notificationStackClass,
  notificationStripClass,
  notificationTitleClass,
  notificationTone,
} from '@klaveriuzent/essential-ui-core/recipes/notification.js';
import type { NotificationPlacement, NotificationType } from '@klaveriuzent/essential-ui-core/recipes/notification.js';
import { buttonLook } from '@klaveriuzent/essential-ui-core/recipes/button.js';
import type { ButtonType } from '@klaveriuzent/essential-ui-core/recipes/button.js';
import { mergeProps, slots } from '@klaveriuzent/essential-ui-core/slots.js';
import { CircleAlert, CircleCheck, CircleX, Info, X } from '@klaveriuzent/essential-ui-core/icons.js';
import notificationTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Notification.js';
import { getConfig } from './config.ts';
import { applyPart, h, setAttrs, setStyle, svgIcon } from './dom.ts';
import type { IconShapes } from './dom.ts';
import { icon as builtInIcon } from './icons.ts';
import { createToasts } from './toast.ts';
import type { ToastHandle, ToastItem, ToastKey } from './toast.ts';

export type { NotificationPlacement, NotificationType };

/** Key of a notification: given by the caller (to update or close it later) or made up. */
export type NotificationKey = ToastKey;

/** A button below the content, from data. */
export interface NotificationAction {
  label: string;
  /** button look. Default 'default' */
  type?: ButtonType;
  danger?: boolean;
  /** closes the card after the click. Default true */
  closeOnClick?: boolean;
  onClick?: (e: MouseEvent) => void;
}

/** notification.open(config), and success / info / warning / error. */
export interface NotificationConfig {
  type?: NotificationType;
  /** the title (text or a DOM node); title also works */
  message?: string | Node;
  /** the title; other name for message */
  title?: string | Node;
  /** explanation below the title */
  description?: string | Node;
  /** buttons below the content: a DOM node (actions also works) */
  btn?: Node;
  /** buttons below the content: a DOM node or a list of buttons */
  actions?: Node | NotificationAction[];
  /** screen corner. Default 'topRight' (or notification.config's) */
  placement?: NotificationPlacement;
  /** seconds before it closes; 0 = stays open. Default 10 (or notification.config's) for info / success; errors, warnings and cards with buttons stay open */
  duration?: number;
  /** a notification with the same key is updated in place */
  key?: NotificationKey;
  /** a DOM node or a built-in icon name replacing the type's icon */
  icon?: Node | string;
  /** shows the close button. Default true */
  closable?: boolean;
  /** close button icon (DOM node or icon name); null or false hides the button */
  closeIcon?: Node | string | null | false;
  /** the pointer over the card or focus inside it holds the timer. Default true */
  pauseOnHover?: boolean;
  /** a bar along the bottom edge that shrinks until the card closes (not on cards that stay open) */
  showProgress?: boolean;
  onClick?: (e: MouseEvent) => void;
  /** called after it closed */
  onClose?: () => void;
  className?: string;
  style?: Record<string, string | number>;
  classNames?: Record<string, string>;
  styles?: Record<string, Record<string, string | number>>;
}

type TextName = 'close' | 'closeAll' | 'region' | NotificationType;

/** notification.config(options): global settings; the look keys go under each card's own. */
export interface NotificationGlobalConfig {
  /** default screen corner. Default 'topRight' */
  placement?: NotificationPlacement;
  /** distance from the top for top placements (px). Default 24 */
  top?: number;
  /** distance from the bottom for bottom placements (px). Default 24 */
  bottom?: number;
  /** default seconds before an info / success card closes (errors, warnings and cards with buttons stay). Default 10 */
  duration?: number;
  /** most cards shown at once (the oldest that close by themselves go first); 0 = no limit. Default 5 */
  maxCount?: number;
  /** key that moves focus to the newest card and back; false turns it off. Default 'F8' */
  hotkey?: string | false;
  /** default close button icon; null hides it */
  closeIcon?: Node | string | null | false;
  /** default of each card's pauseOnHover. Default true */
  pauseOnHover?: boolean;
  /** default of each card's showProgress */
  showProgress?: boolean;
  /** texts (close button, "Close all", the corner's region name, the word read for each type); over configure({ locale: { Notification } }) */
  locale?: Partial<Record<TextName, string>>;
  className?: string;
  style?: Record<string, string | number>;
  classNames?: Record<string, string>;
  styles?: Record<string, Record<string, string | number>>;
}

/** What the functions return: call it to close the card; await it to know when it closed (true). */
export type NotificationHandle = ToastHandle;

/** notification.open / success / info / warning / error. */
export type NotificationMethod = (config: NotificationConfig) => NotificationHandle;

/** The notification functions. */
export interface NotificationApi {
  open: NotificationMethod;
  success: NotificationMethod;
  info: NotificationMethod;
  warning: NotificationMethod;
  error: NotificationMethod;
  /** closes one notification by key, or all of them */
  destroy: (key?: NotificationKey) => void;
  /** global settings: { placement, top, bottom, duration, maxCount, hotkey, closeIcon, pauseOnHover, showProgress, locale, className, style, classNames, styles } */
  config: (options: NotificationGlobalConfig) => void;
}

const ICONS: Record<string, IconShapes> = { CircleAlert, CircleCheck, CircleX, Info };

type Settings = typeof NOTIFICATION_DEFAULTS & NotificationGlobalConfig;
let settings: Settings = { ...NOTIFICATION_DEFAULTS };

type Item = ToastItem<NotificationConfig>;
/** the progress bar of a card and its running animation */
const bars = new WeakMap<Item, { el: HTMLSpanElement; run?: Animation }>();

/** "<prefix>-title", ... : the ids that name a card and its close button */
const ids = new WeakMap<Item, string>();
let seq = 0;

/** what had focus when each card appeared: the last place to send focus back to */
const openers = new WeakMap<Item, Element | null>();
/** where focus was before it went into the cards (to send it back there) */
let returnTo: Element | null = null;

const placementOf = (item: Item): NotificationPlacement => item.config.placement ?? settings.placement;

/** A text of the Notification locale: notification.config's, then configure()'s, then English. */
function text(name: TextName): string {
  return settings.locale?.[name] ?? (getConfig().locale.Notification?.[name] as string | undefined) ?? notificationTexts[name];
}

const hasActions = (config: NotificationConfig): boolean => {
  const actions = config.btn ?? config.actions;
  return !!actions && (!Array.isArray(actions) || actions.length > 0);
};

/** Seconds before a card closes by itself (0: it stays). */
const secondsOf = (config: NotificationConfig): number =>
  notificationDuration({ type: config.type, duration: config.duration, actions: hasActions(config), fallback: settings.duration });

const isClosable = (config: NotificationConfig): boolean => {
  const closeIcon = config.closeIcon !== undefined ? config.closeIcon : settings.closeIcon;
  return config.closable !== false && closeIcon !== null && closeIcon !== false;
};

/** The element that has focus now, unless it is the page itself or inside the cards. */
function outsideFocus(): Element | null {
  const el = document.activeElement;
  return el && el !== document.body && !el.closest('[data-eui-notification]') ? el : null;
}

/** A DOM node, or a built-in icon by name. Settings-level nodes are shared, so they are copied. */
const iconNode = (value: Node | string, shared = false): Node | null => (typeof value === 'string' ? builtInIcon(value) : shared ? value.cloneNode(true) : value);

/** The stack of one corner inside the live region (made when first needed). */
function stackOf(host: HTMLDivElement, placement: NotificationPlacement): HTMLDivElement {
  let stack = [...host.children].find((c) => c.getAttribute('data-placement') === placement) as HTMLDivElement | undefined;
  if (!stack) {
    stack = h('div', { className: notificationStackClass(placement), attrs: { 'data-placement': placement, role: 'region', 'aria-label': text('region') } });
    host.append(stack);
    placeStack(stack, placement);
  }
  return stack;
}

function placeStack(stack: HTMLDivElement, placement: NotificationPlacement): void {
  setStyle(stack, placement.startsWith('top') ? { top: settings.top } : { bottom: settings.bottom });
  stack.setAttribute('aria-label', text('region'));
}

/** Each corner with more than two open cards gets a "Close all" button after them (others lose it). */
function syncCloseAll(): void {
  const host = toasts.host();
  if (!host) return;
  for (const stack of host.children) {
    const open = [...stack.children].filter((c) => c.matches('[data-slot="notification"]:not([data-closing])'));
    let button = stack.querySelector<HTMLButtonElement>(':scope > [data-slot="notification-close-all"]');
    if (open.length <= NOTIFICATION_CLOSE_ALL_FROM) {
      button?.remove();
      continue;
    }
    if (!button) {
      button = h('button', {
        className: NOTIFICATION_PARTS.closeAll,
        attrs: { type: 'button', 'data-slot': 'notification-close-all' },
        on: {
          click: (e) => {
            const own = (e.currentTarget as HTMLElement).parentElement;
            // the button goes away with the cards: send focus back first
            focusFirst([returnTo]);
            for (const item of [...toasts.items.values()]) if (!item.closing && item.el.parentElement === own) toasts.close(item.key);
          },
        },
      });
    }
    button.textContent = text('closeAll');
    if (stack.lastElementChild !== button) stack.append(button);
  }
}

/** The hotkey (F8): focus the newest card; pressed inside a card, focus goes back to where it was. */
function onFocusKey(e: KeyboardEvent): void {
  const hotkey = settings.hotkey ?? NOTIFICATION_FOCUS_KEY;
  if (!hotkey || e.key !== hotkey || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
  const live = [...toasts.items.values()].filter((i) => !i.closing && i.el.isConnected);
  if (!live.length) return;
  e.preventDefault();
  if (live.some((i) => i.el.contains(document.activeElement))) focusFirst([returnTo]);
  else live[live.length - 1].el.focus();
}

function draw(item: Item): void {
  const { className, style, classNames, styles } = settings;
  const own = item.config;
  const look = className || style || classNames || styles ? mergeProps({ className, style, classNames, styles }, own) : own;
  const part = slots('notification', look);
  const el = item.el;
  const type = own.type;
  const placement = placementOf(item);
  // an update may move the card to another corner
  const host = toasts.host();
  if (host && el.parentElement && el.parentElement.getAttribute('data-placement') !== placement) stackOf(host, placement).prepend(el);

  el.toggleAttribute('data-closing', item.closing);
  // closing while focus is inside (close button, an action, Escape, destroy): move focus on before it goes
  if (item.closing) notificationFocusAfterClose(el, returnTo, openers.get(item));
  applyPart(el, part('root', notificationLook({ placement, closing: item.closing, clickable: !!own.onClick })));
  const tone = notificationTone(type);
  const title = own.message ?? own.title;
  const closeIcon = own.closeIcon !== undefined ? own.closeIcon : settings.closeIcon;
  const closable = isClosable(own);
  const kids: Node[] = [];
  const id = ids.get(item) ?? `eui-notification-${++seq}`;
  ids.set(item, id);
  // the card's name: its type and title (without a title, the description); the close button says which card it closes
  const typeWord = type && NOTIFICATION_TYPES[type] ? text(type) : '';
  const hasTitle = title !== undefined && title !== '';
  const hasDescription = own.description !== undefined && own.description !== '';
  const nameId = hasTitle ? `${id}-title` : hasDescription ? `${id}-description` : null;
  setAttrs(el, {
    role: 'group',
    tabindex: own.onClick ? '0' : '-1',
    'aria-labelledby': [typeWord && `${id}-type`, nameId].filter(Boolean).join(' ') || null,
    'aria-describedby': hasTitle && hasDescription ? `${id}-description` : null,
    // a card on its way out is drawn once more: that is no news
    'aria-live': item.closing ? 'off' : (notificationLive(type) ?? null),
    'aria-atomic': 'true',
  });

  if (tone.strip) {
    const strip = h('span', { attrs: { 'aria-hidden': 'true' } });
    applyPart(strip, part('strip', notificationStripClass(tone.strip)));
    kids.push(strip);
  }
  const t = type ? NOTIFICATION_TYPES[type] : undefined;
  const shownIcon = own.icon !== undefined ? iconNode(own.icon) : t ? svgIcon(ICONS[t.icon]) : null;
  if (shownIcon) {
    const box = h('span', {}, [shownIcon]);
    applyPart(box, part('icon', notificationIconClass(tone.tile)));
    kids.push(box);
  }

  const content = h('div');
  applyPart(content, part('content', NOTIFICATION_PARTS.content));
  if (typeWord) content.append(h('span', { className: 'sr-only', attrs: { id: `${id}-type` }, text: `${typeWord}: ` }));
  if (hasTitle) {
    const box = h('div', { attrs: { id: `${id}-title` } }, [title]);
    applyPart(box, part('title', notificationTitleClass({ description: !!own.description, closable })));
    content.append(box);
  }
  if (hasDescription) {
    const box = h('div', { attrs: { id: `${id}-description` } }, [own.description]);
    applyPart(box, part('description', notificationDescriptionClass({ title: !!title, closable })));
    content.append(box);
  }
  const actions = own.btn ?? own.actions;
  if (actions && (!Array.isArray(actions) || actions.length)) {
    const box = h('div', {}, Array.isArray(actions) ? actions.map((a) => actionButton(item, a)) : [actions]);
    applyPart(box, part('actions', NOTIFICATION_PARTS.actions));
    content.append(box);
  }
  kids.push(content);

  if (closable) {
    const x = closeIcon ? iconNode(closeIcon, closeIcon === settings.closeIcon) : svgIcon(X);
    const button = h('button', {
      attrs: { type: 'button', id: `${id}-close`, 'aria-label': text('close'), 'aria-labelledby': nameId && `${id}-close ${nameId}` },
      on: {
        click: (e) => {
          e.stopPropagation();
          toasts.close(item.key);
        },
      },
    }, [x]);
    applyPart(button, part('close', NOTIFICATION_PARTS.close));
    kids.push(button);
  }

  if ((own.showProgress ?? settings.showProgress) && secondsOf(own) > 0) {
    let bar = bars.get(item);
    if (!bar) bars.set(item, (bar = { el: h('span', { attrs: { 'aria-hidden': 'true' } }) }));
    applyPart(bar.el, part('progress', notificationProgressClass(tone.strip)));
    kids.push(bar.el);
  } else bars.delete(item);
  el.replaceChildren(...kids);
}

function actionButton(item: Item, action: NotificationAction): HTMLButtonElement {
  return h('button', {
    className: buttonLook({ type: action.type ?? 'default', danger: !!action.danger, size: 'small' }).className,
    attrs: { type: 'button' },
    text: String(action.label ?? ''),
    on: {
      click: (e) => {
        e.stopPropagation(); // not a click on the card
        action.onClick?.(e);
        if (action.closeOnClick !== false) toasts.close(item.key);
      },
    },
  });
}

/** Shrinks the progress bar over the time left, or holds it where it is. */
function progress(item: Item, running: boolean): void {
  const bar = bars.get(item);
  if (!bar || !item.total) return;
  bar.run?.cancel();
  bar.run = undefined;
  const from = Math.max(0, Math.min(1, item.remaining / item.total));
  setStyle(bar.el, { transform: `scaleX(${item.closing ? 0 : from})` });
  if (running && typeof bar.el.animate === 'function') {
    bar.run = bar.el.animate([{ transform: `scaleX(${from})` }, { transform: 'scaleX(0)' }], { duration: item.remaining, easing: 'linear', fill: 'forwards' });
  }
}

let listening = false;

const toasts = createToasts<NotificationConfig>({
  prefix: 'notification',
  exitMs: NOTIFICATION_EXIT_MS,
  makeHost: () => {
    if (!listening) {
      listening = true;
      document.addEventListener('keydown', onFocusKey);
    }
    return h('div', {
      attrs: { 'aria-live': 'polite', 'data-eui-notification': '' },
      on: {
        // remember where focus came from when it enters the cards, to send it back there later
        focusin: (e) => {
          const from = e.relatedTarget as Element | null;
          if (!(e.currentTarget as HTMLElement).contains(from)) returnTo = from;
        },
      },
    });
  },
  refresh: (host) => {
    for (const stack of host.children) placeStack(stack as HTMLDivElement, stack.getAttribute('data-placement') as NotificationPlacement);
  },
  // newest first: at the top of a top stack, nearest the bottom edge of a bottom one (flex-col-reverse)
  place: (item, host) => {
    openers.set(item, outsideFocus());
    item.el.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || e.isComposing || item.closing || !isClosable(item.config)) return;
      e.preventDefault();
      e.stopPropagation();
      toasts.close(item.key);
    });
    stackOf(host, placementOf(item)).prepend(item.el);
    syncCloseAll();
  },
  draw: (item) => {
    draw(item);
    syncCloseAll();
  },
  duration: secondsOf,
  maxCount: () => settings.maxCount,
  holdable: (config) => (config.pauseOnHover ?? settings.pauseOnHover) !== false,
  timer: progress,
  removed: (item) => {
    bars.get(item)?.run?.cancel();
    bars.delete(item);
    syncCloseAll();
    // an empty corner leaves the page
    const host = toasts.host();
    if (host) for (const stack of [...host.children]) if (!stack.children.length) stack.remove();
  },
});

const typed =
  (type: NotificationType): NotificationMethod =>
  (config) => toasts.open({ ...config, type });

/** The notification functions, like React's `notification`. */
export const notification: NotificationApi = {
  open: (config) => toasts.open({ ...config }),
  success: typed('success'),
  info: typed('info'),
  warning: typed('warning'),
  error: typed('error'),
  destroy: (key) => toasts.destroy(key),
  config: (options) => {
    settings = { ...settings, ...options };
    toasts.redraw();
    syncCloseAll();
  },
};
