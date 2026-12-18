/*
 * message: short feedback at the top of the page that closes by itself, like React's `message`.
 * No element to write: call the functions.
 *   import { message } from '@klaveriuzent/essential-ui-wc';   // or '@klaveriuzent/essential-ui-wc/message.js'
 *   message.success('Purchase order sent');
 *   const hide = message.loading('Sending...', 0);  hide();
 *   message.open({ type: 'error', content: 'Could not save', duration: 5, key: 'save' });
 *   await message.success('Done');   // resolves (true) after it closed
 *   message.config({ top: 64, duration: 2, maxCount: 3 });
 *   message.destroy();               // closes every message (or one, by key)
 *
 * success / info / warning / error / loading take (content, duration?, onClose?) or a config object
 * ({ content, duration, key, icon, onClick, onClose, className, style, classNames, styles }) and return
 * a close function that is also awaitable. duration is in seconds (default 3; 0 = stays open). A
 * message with the same key is updated in place. Content is text (never HTML) or a DOM node.
 *
 * The messages stack in one live region (aria-live="polite") fixed at the top of <body>; errors and
 * warnings have role="alert", the others role="status". Parts: root, icon, content
 * (data-slot="message", "message-icon", "message-content"); message.config({ classNames, styles })
 * sets defaults under each message's own.
 */
import { MESSAGE_DEFAULTS, MESSAGE_EXIT_MS, MESSAGE_PARTS, MESSAGE_TYPES, messageLook, messageRole } from '@klaveriuzent/essential-ui-core/recipes/message.js';
import type { MessageType } from '@klaveriuzent/essential-ui-core/recipes/message.js';
import { mergeProps, slots } from '@klaveriuzent/essential-ui-core/slots.js';
import { CircleAlert, CircleCheck, CircleX, Info, Loader2 } from '@klaveriuzent/essential-ui-core/icons.js';
import { applyPart, h, setAttrs, setStyle, svgIcon } from './dom.ts';
import type { IconShapes } from './dom.ts';
import { createToasts } from './toast.ts';
import type { ToastHandle, ToastItem, ToastKey } from './toast.ts';

export type { MessageType };

/** Key of a message: given by the caller (to update or close it later) or made up. */
export type MessageKey = ToastKey;

/** message.open(config), or the object form of message.success(...) and the others. */
export interface MessageConfig {
  type?: MessageType;
  /** the text (never HTML) or a DOM node */
  content?: string | Node;
  /** seconds before it closes; 0 = stays open. Default 3 (or message.config's) */
  duration?: number;
  /** a message with the same key is updated in place */
  key?: MessageKey;
  /** a DOM node replacing the type's icon */
  icon?: Node;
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
  /** distance from the top of the window (px). Default 8 */
  top?: number;
  /** default seconds before a message closes. Default 3 */
  duration?: number;
  /** most messages shown at once (the oldest close); 0 = no limit */
  maxCount?: number;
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
  /** global settings: { top, duration, maxCount, className, style, classNames, styles } */
  config: (options: MessageGlobalConfig) => void;
}

const ICONS: Record<string, IconShapes> = { CircleAlert, CircleCheck, CircleX, Info, Loader2 };

let settings: Required<Pick<MessageGlobalConfig, 'top' | 'duration' | 'maxCount'>> & MessageGlobalConfig = { ...MESSAGE_DEFAULTS };

function draw(item: ToastItem<MessageConfig>): void {
  const { className, style, classNames, styles } = settings;
  const own = item.config;
  const look = className || style || classNames || styles ? mergeProps({ className, style, classNames, styles }, own) : own;
  const part = slots('message', look);
  const el = item.el;
  const type = own.type;
  applyPart(el, part('root', messageLook({ type, closing: item.closing })));
  setAttrs(el, { role: messageRole(type) });
  const t = type ? MESSAGE_TYPES[type] : undefined;
  const icon = own.icon ?? (t ? svgIcon(ICONS[t.icon], { className: t.color }) : null);
  const kids: Node[] = [];
  if (icon) {
    const box = h('span', {}, [icon]);
    applyPart(box, part('icon', MESSAGE_PARTS.icon));
    kids.push(box);
  }
  const content = h('span', {}, [own.content ?? '']);
  applyPart(content, part('content', MESSAGE_PARTS.content));
  kids.push(content);
  el.replaceChildren(...kids);
}

// one live region fixed at the top of <body>
const toasts = createToasts<MessageConfig>({
  prefix: 'message',
  exitMs: MESSAGE_EXIT_MS,
  makeHost: () => h('div', { className: MESSAGE_PARTS.host, attrs: { 'aria-live': 'polite', 'data-eui-message': '' } }),
  refresh: (host) => setStyle(host, { top: settings.top }),
  place: (item, host) => host.append(item.el),
  draw,
  duration: (config) => config.duration ?? settings.duration,
  maxCount: () => settings.maxCount,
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
