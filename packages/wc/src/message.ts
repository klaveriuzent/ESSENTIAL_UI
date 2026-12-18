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

export type { MessageType };

/** Key of a message: given by the caller (to update or close it later) or made up. */
export type MessageKey = string | number;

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
export type MessageHandle = (() => void) & PromiseLike<boolean>;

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

interface Item {
  key: MessageKey;
  config: MessageConfig;
  el: HTMLDivElement;
  closing: boolean;
  timer: ReturnType<typeof setTimeout> | undefined;
  resolve: ((closed: boolean) => void)[];
}

let seq = 0;
let settings: Required<Pick<MessageGlobalConfig, 'top' | 'duration' | 'maxCount'>> & MessageGlobalConfig = { ...MESSAGE_DEFAULTS };
let host: HTMLDivElement | null = null;
const items = new Map<MessageKey, Item>();
// messages opened before the live region was in the page wait a moment (in order), so screen readers
// already know the (empty) region when the text arrives and announce it; null once it is there
let queue: [MessageConfig, MessageKey, ((closed: boolean) => void)][] | null = null;

/** The live region in <body> (made again when the page removed it). */
function stack(): HTMLDivElement {
  if (!host || !host.isConnected) {
    host = h('div', { className: MESSAGE_PARTS.host, attrs: { 'aria-live': 'polite', 'data-eui-message': '' } });
    document.body.append(host);
    items.clear();
    queue = [];
    setTimeout(() => {
      const pending = queue ?? [];
      queue = null;
      for (const [config, key, resolve] of pending) add(config, key, resolve);
    }, 100);
  }
  setStyle(host, { top: settings.top });
  return host;
}

function draw(item: Item): void {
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

function startTimer(item: Item): void {
  clearTimeout(item.timer);
  const duration = item.config.duration ?? settings.duration;
  if (!item.closing && duration > 0) item.timer = setTimeout(() => close(item.key), duration * 1000);
}

function add(config: MessageConfig, key: MessageKey, resolve: (closed: boolean) => void): void {
  const box = stack();
  const existing = items.get(key);
  if (existing && !existing.closing) {
    existing.config = config;
    existing.resolve.push(resolve);
    draw(existing);
    startTimer(existing);
    return;
  }
  const el = h('div', { on: { click: (e) => items.get(key)?.config.onClick?.(e) } });
  const item: Item = { key, config, el, closing: false, timer: undefined, resolve: [resolve] };
  if (existing) remove(existing.key);
  items.set(key, item);
  draw(item);
  box.append(el);
  startTimer(item);
  if (settings.maxCount > 0) {
    // too many on screen: close the oldest ones
    const active = [...items.values()].filter((i) => !i.closing);
    for (const old of active.slice(0, Math.max(0, active.length - settings.maxCount))) close(old.key);
  }
}

/** Starts the leave animation; the message is removed when it ends. */
function close(key: MessageKey): void {
  if (queue) {
    const waiting = queue.filter(([, k]) => k === key);
    if (waiting.length) {
      queue = queue.filter(([, k]) => k !== key);
      waiting.at(-1)?.[0].onClose?.();
      for (const [, , resolve] of waiting) resolve(true);
      return;
    }
  }
  const item = items.get(key);
  if (!item || item.closing) return;
  item.closing = true;
  clearTimeout(item.timer);
  draw(item);
  setTimeout(() => remove(key, item), MESSAGE_EXIT_MS);
}

function remove(key: MessageKey, only?: Item): void {
  const item = items.get(key);
  if (!item || (only && item !== only)) return;
  items.delete(key);
  clearTimeout(item.timer);
  item.el.remove();
  item.config.onClose?.();
  for (const r of item.resolve) r(true);
}

/** Shows a message (or updates the one with the same key). */
function open(config: MessageConfig): MessageHandle {
  const key = config.key ?? `message-${++seq}`;
  let resolve: (closed: boolean) => void = () => {};
  const promise = new Promise<boolean>((r) => {
    resolve = r;
  });
  if (typeof document !== 'undefined') {
    stack();
    if (queue) queue.push([{ ...config }, key, resolve]);
    else add({ ...config }, key, resolve);
  }
  const handle = (() => close(key)) as MessageHandle;
  handle.then = (onFulfilled, onRejected) => promise.then(onFulfilled, onRejected);
  return handle;
}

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
  destroy: (key) => {
    if (key !== undefined) return close(key);
    for (const [, k] of [...(queue ?? [])]) close(k);
    for (const k of [...items.keys()]) close(k);
  },
  config: (options) => {
    settings = { ...settings, ...options };
    if (host?.isConnected) {
      setStyle(host, { top: settings.top });
      for (const item of items.values()) draw(item);
    }
  },
};
