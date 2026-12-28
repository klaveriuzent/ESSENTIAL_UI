/*
 * message: short feedback at the top of the page, like React's `message`. No element to write: call
 * the functions.
 *   import { message } from '@klaveriuzent/essential-ui-wc';   // or '@klaveriuzent/essential-ui-wc/message.js'
 *   message.success('Purchase order sent');
 *   const hide = message.loading('Sending...', 0);  hide();
 *   message.open({ type: 'error', content: 'Could not save', key: 'save' });
 *   message.info({ content: 'Row deleted', action: { label: 'Undo', onClick: restore } });
 *   await message.success('Done');   // resolves (true) after it closed
 *   message.config({ top: 64, duration: 12, maxCount: 3, locale: { close: 'Tutup pesan' } });
 *   message.destroy();               // closes every message (or one, by key)
 *
 * success / info / warning / error / loading take (content, duration?, onClose?) or a config object
 * ({ content, duration, key, icon, action, closable, onClose, className, style, classNames, styles })
 * and return a close function that is also awaitable. duration is in seconds; without it a message
 * stays long enough to read (at least 10 s, longer for long texts), an error or a message with an
 * action stays until closed; 0 = stays open. The timer holds while the pointer is over the message or
 * focus is inside it. A message with the same key is updated in place. Content is text (never HTML)
 * or a DOM node.
 *
 * Every message has a close button ("Close message"); Escape inside a message closes it and focus goes
 * back to where it was; F8 moves focus to the newest message (its action, else its close button).
 * The stack holds two live regions: errors go to the assertive one, the rest to the polite one; the
 * type is read out first ("Error: ..."). Parts: root, icon, content, action, close (data-slot="message",
 * "message-<part>"); message.config({ classNames, styles }) sets defaults under each message's own.
 * Texts: configure({ locale: { Message } }) or message.config({ locale }).
 */
import {
  MESSAGE_DEFAULTS,
  MESSAGE_EXIT_MS,
  MESSAGE_FOCUS_KEY,
  MESSAGE_PARTS,
  MESSAGE_TYPES,
  messageDuration,
  messageLive,
  messageLook,
} from '@klaveriuzent/essential-ui-core/recipes/message.js';
import type { MessageType } from '@klaveriuzent/essential-ui-core/recipes/message.js';
import messageTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Message.js';
import { mergeProps, slots } from '@klaveriuzent/essential-ui-core/slots.js';
import { CircleAlert, CircleCheck, CircleX, Info, Loader2, X } from '@klaveriuzent/essential-ui-core/icons.js';
import { getConfig } from './config.ts';
import { applyPart, h, setStyle, svgIcon } from './dom.ts';
import type { IconShapes } from './dom.ts';
import { createToasts } from './toast.ts';
import type { ToastHandle, ToastItem, ToastKey } from './toast.ts';

export type { MessageType };

/** Key of a message: given by the caller (to update or close it later) or made up. */
export type MessageKey = ToastKey;

/** A button in the message (e.g. Undo); the message closes after it is used. */
export interface MessageAction {
  label: string;
  onClick?: () => void;
}

/** Texts of the messages (see the en_US Message pack). */
export type MessageTexts = Partial<typeof messageTexts>;

/** message.open(config), or the object form of message.success(...) and the others. */
export interface MessageConfig {
  type?: MessageType;
  /** the text (never HTML) or a DOM node */
  content?: string | Node;
  /** seconds before it closes; 0 = stays open. Default: by text length (at least 10); errors stay */
  duration?: number;
  /** a message with the same key is updated in place */
  key?: MessageKey;
  /** a DOM node replacing the type's icon */
  icon?: Node;
  /** a button such as Undo; the message then stays until closed and F8 reaches the button */
  action?: MessageAction;
  /** shows the close button; default true */
  closable?: boolean;
  /** @deprecated a click on the message cannot be reached by keyboard; use `action` */
  onClick?: (e: MouseEvent) => void;
  /** called after it closed */
  onClose?: () => void;
  className?: string;
  style?: Record<string, string | number>;
  classNames?: Record<string, string>;
  styles?: Record<string, Record<string, string | number>>;
}

/** message.config(options): global settings; the look keys go under each message's own. */
export interface MessageGlobalConfig {
  /** distance from the top of the window (px). Default: below a top bar on narrow screens, 8 px from sm up */
  top?: number;
  /** default seconds before a message closes (errors and messages with an action still stay). Default: by text length */
  duration?: number;
  /** most messages shown at once (the oldest close); 0 = no limit. Default 3 */
  maxCount?: number;
  /** texts; over configure({ locale: { Message } }) */
  locale?: MessageTexts;
  className?: string;
  style?: Record<string, string | number>;
  classNames?: Record<string, string>;
  styles?: Record<string, Record<string, string | number>>;
}

/** What the functions return: call it to close the message; await it to know when it closed (true). */
export type MessageHandle = ToastHandle;

/** message.success / info / warning / error / loading: (content, duration?, onClose?) or (config). */
export type MessageMethod = (content: string | Node | MessageConfig, duration?: number | (() => void), onClose?: () => void) => MessageHandle;

/** The message functions. */
export interface MessageApi {
  open: (config: MessageConfig) => MessageHandle;
  success: MessageMethod;
  info: MessageMethod;
  warning: MessageMethod;
  error: MessageMethod;
  /** a spinner; pass duration 0 and call the returned function to close it */
  loading: MessageMethod;
  /** closes one message by key, or all of them */
  destroy: (key?: MessageKey) => void;
  /** global settings: { top, duration, maxCount, locale, className, style, classNames, styles } */
  config: (options: MessageGlobalConfig) => void;
}

const ICONS: Record<string, IconShapes> = { CircleAlert, CircleCheck, CircleX, Info, Loader2 };

let settings: Pick<MessageGlobalConfig, 'top' | 'duration'> & Required<Pick<MessageGlobalConfig, 'maxCount'>> & MessageGlobalConfig = {
  top: MESSAGE_DEFAULTS.top,
  maxCount: MESSAGE_DEFAULTS.maxCount,
};

/** The texts: built-in English, then configure({ locale }), then message.config({ locale }). */
const texts = (): typeof messageTexts => ({ ...messageTexts, ...(getConfig().locale.Message as MessageTexts | undefined), ...settings.locale });

// where focus was before it moved into each message (Escape, F8 and closing bring it back)
const returnTo = new WeakMap<HTMLElement, HTMLElement | null>();

function restoreFocus(el: HTMLElement): void {
  const target = returnTo.get(el);
  returnTo.delete(el);
  if (target?.isConnected) target.focus();
  else (document.activeElement as HTMLElement | null)?.blur?.();
}

/** The live region a message belongs in. */
const regionOf = (host: Element, config: MessageConfig): HTMLElement | null =>
  host.querySelector<HTMLElement>(`[aria-live="${messageLive(config.type, !!config.action)}"]`);

function draw(item: ToastItem<MessageConfig>): void {
  const { className, style, classNames, styles } = settings;
  const own = item.config;
  const look = className || style || classNames || styles ? mergeProps({ className, style, classNames, styles }, own) : own;
  const part = slots('message', look);
  const el = item.el;
  const type = own.type;
  const t = texts();
  if (item.closing && el.contains(document.activeElement)) restoreFocus(el);
  applyPart(el, part('root', messageLook({ type, closing: item.closing })));
  el.removeAttribute('role');
  const kind = type ? MESSAGE_TYPES[type] : undefined;
  const icon = own.icon ?? (kind ? svgIcon(ICONS[kind.icon], { className: kind.color }) : null);
  const kids: Node[] = [];
  if (icon) {
    const box = h('span', {}, [icon]);
    applyPart(box, part('icon', MESSAGE_PARTS.icon));
    kids.push(box);
  }
  if (type && t[type]) kids.push(h('span', { className: 'sr-only', text: `${t[type]}: ` }));
  const content = h('span', {}, [own.content ?? '']);
  applyPart(content, part('content', MESSAGE_PARTS.content));
  kids.push(content);
  const action = own.action;
  if (action) {
    kids.push(h('span', { className: 'sr-only', text: ` ${t.actionHint}` }));
    const button = h('button', {
      attrs: { type: 'button' },
      text: action.label,
      on: {
        click: (e) => {
          e.stopPropagation();
          if (item.closing) return;
          action.onClick?.();
          toasts.close(item.key);
        },
      },
    });
    applyPart(button, part('action', MESSAGE_PARTS.action));
    kids.push(button);
  }
  if (own.closable !== false) {
    const button = h('button', {
      attrs: { type: 'button', 'aria-label': t.close },
      on: {
        click: (e) => {
          e.stopPropagation();
          toasts.close(item.key);
        },
      },
    }, [svgIcon(X)]);
    applyPart(button, part('close', MESSAGE_PARTS.close));
    kids.push(button);
  }
  // keep focus on a button that is drawn again (an update by key while it is focused)
  const focusedSlot = el.contains(document.activeElement) ? document.activeElement?.getAttribute('data-slot') : null;
  el.replaceChildren(...kids);
  if (focusedSlot && !item.closing) el.querySelector<HTMLElement>(`[data-slot="${focusedSlot}"]`)?.focus();
  // a type change (loading -> error) moves it to the other live region
  const host = toasts?.host();
  const region = host && el.parentElement ? regionOf(host, own) : null;
  if (region && el.parentElement !== region) region.append(el);
}

/** F8: focus the newest message with an action (else the newest), on its button; F8 inside a message goes back. */
function onFocusKey(e: KeyboardEvent): void {
  if (e.defaultPrevented || e.key !== MESSAGE_FOCUS_KEY || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
  const active = [...toasts.items.values()].filter((i) => !i.closing && i.el.isConnected);
  if (!active.length) return;
  e.preventDefault();
  const inside = active.find((i) => i.el.contains(document.activeElement));
  if (inside) return restoreFocus(inside.el);
  const target = [...active].reverse().find((i) => i.config.action) ?? active[active.length - 1];
  (target.el.querySelector<HTMLElement>('[data-slot="message-action"]') ?? target.el.querySelector<HTMLElement>('[data-slot="message-close"]'))?.focus();
}
let listening = false;
/** The F8 listener is on the document only while a message is shown. */
function listen(on: boolean): void {
  if (on === listening || typeof document === 'undefined') return;
  listening = on;
  if (on) document.addEventListener('keydown', onFocusKey);
  else document.removeEventListener('keydown', onFocusKey);
}

// one fixed stack at the top of <body> with two live regions: errors interrupt, the rest wait their turn
const toasts = createToasts<MessageConfig>({
  prefix: 'message',
  exitMs: MESSAGE_EXIT_MS,
  makeHost: () =>
    h('div', { className: MESSAGE_PARTS.host, attrs: { 'data-eui-message': '' } }, [
      h('div', { className: MESSAGE_PARTS.region, attrs: { 'aria-live': 'assertive' } }),
      h('div', { className: MESSAGE_PARTS.region, attrs: { 'aria-live': 'polite' } }),
    ]),
  refresh: (host) => {
    const auto = settings.top === undefined;
    host.className = auto ? `${MESSAGE_PARTS.host} ${MESSAGE_PARTS.topAuto}` : MESSAGE_PARTS.host;
    setStyle(host, auto ? null : { top: settings.top });
  },
  place: (item, host) => {
    const el = item.el;
    el.addEventListener('focusin', (e) => {
      const from = e.relatedTarget as HTMLElement | null;
      if (!el.contains(from) && !returnTo.has(el) && !from?.closest?.('[data-eui-message]')) returnTo.set(el, from);
    });
    el.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || e.isComposing) return;
      e.preventDefault();
      e.stopPropagation();
      toasts.close(item.key);
    });
    (regionOf(host, item.config) ?? host).append(el);
    listen(true);
  },
  draw,
  duration: (config) => messageDuration({ type: config.type, duration: config.duration, action: !!config.action, content: config.content, fallback: settings.duration }),
  maxCount: () => settings.maxCount,
  holdable: () => true,
  removed: () => {
    if (![...toasts.items.values()].some((i) => !i.closing)) listen(false);
  },
});

/** Shows a message (or updates the one with the same key). */
const open = (config: MessageConfig): MessageHandle => toasts.open(config);

const isConfig = (value: unknown): value is MessageConfig =>
  !!value && typeof value === 'object' && !(typeof Node !== 'undefined' && value instanceof Node) && !Array.isArray(value) && 'content' in value;

function call(type: MessageType, content: string | Node | MessageConfig, duration?: number | (() => void), onClose?: () => void): MessageHandle {
  const configured = isConfig(content);
  const config: MessageConfig = configured ? { ...content } : { content };
  if (!configured && typeof duration === 'function') {
    onClose = duration;
    duration = undefined;
  }
  if (typeof duration === 'number') config.duration = duration;
  if (onClose) config.onClose = onClose;
  return open({ ...config, type: config.type ?? type });
}

/** The message functions, like React's `message`. */
export const message: MessageApi = {
  open,
  success: (content, duration, onClose) => call('success', content, duration, onClose),
  info: (content, duration, onClose) => call('info', content, duration, onClose),
  warning: (content, duration, onClose) => call('warning', content, duration, onClose),
  error: (content, duration, onClose) => call('error', content, duration, onClose),
  loading: (content, duration, onClose) => call('loading', content, duration, onClose),
  destroy: (key) => toasts.destroy(key),
  config: (options) => {
    settings = { ...settings, ...options };
    toasts.redraw();
  },
};
