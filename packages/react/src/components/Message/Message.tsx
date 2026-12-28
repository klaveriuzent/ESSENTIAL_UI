import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { CircleAlert, CircleCheck, CircleX, Info, Loader2, X } from '../../lib/icons.tsx';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import {
  MESSAGE_DEFAULTS,
  MESSAGE_FOCUS_KEY,
  MESSAGE_PARTS,
  MESSAGE_TYPES,
  messageDuration,
  messageLive,
  messageLook,
} from '@klaveriuzent/essential-ui-core/recipes/message.js';
import { createToastStore, useToastLifecycle } from '../../lib/toast.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import { getDetachedIcons, pickIcons } from '../ConfigProvider/icons.ts';
import { mergeProps, slots } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { IconSet } from '../ConfigProvider/icons.ts';
import type { ToastConfig, ToastHandle, ToastItem, ToastKey, ToastProps, ToastStore } from '../../lib/toast.ts';
import type { FocusEvent, KeyboardEvent, MouseEvent, ReactNode } from 'react';

/** Kind of a message; sets its icon and stripe color. */
export type MessageType = 'success' | 'info' | 'warning' | 'error' | 'loading';

/** Parts of a message (classNames / styles keys; data-slot="message-<part>"). */
export type MessagePart = 'root' | 'icon' | 'content' | 'action' | 'close';

/** A button in the message (e.g. Undo). The message stays until it is used or closed. */
export interface MessageAction {
  /** Button text */
  label: ReactNode;
  /** Called on click (mouse or keyboard); the message closes afterwards */
  onClick?: () => void;
}

/** message.open(config), or the object form of message.success(...) and the others. */
export interface MessageConfig extends ToastProps, PartProps<MessagePart> {
  /** Message type */
  type?: MessageType;
  /** Message text */
  content?: ReactNode;
  /**
   * Seconds before it closes; 0 = stays open. Default: long enough to read the text (at least 10 s);
   * an error stays until closed.
   */
  duration?: number;
  /** A message with the same key is updated in place */
  key?: ToastKey;
  /** Custom icon */
  icon?: ReactNode;
  /** A button such as Undo; the message then stays until closed and F8 reaches the button */
  action?: MessageAction;
  /** Shows the close button. @default true */
  closable?: boolean;
  /**
   * Called when the message is clicked.
   * @deprecated A click on the message cannot be reached by keyboard; use `action`.
   */
  onClick?: (e: MouseEvent<HTMLDivElement>) => void;
  /** Called after it closes */
  onClose?: () => void;
}

/** message.config(options): global settings; the look keys go under each message's own. */
export interface MessageGlobalConfig extends PartProps<MessagePart> {
  /** Distance from the top of the window (px). Default: below a top bar on narrow screens, 8 px from sm up */
  top?: number;
  /** Default seconds before a message closes (errors and messages with an action still stay). Default: by text length, at least 10 */
  duration?: number;
  /** Most messages shown at once; 0 = no limit. @default 3 */
  maxCount?: number;
  /** Texts (close button, type names read by screen readers); over the ConfigProvider locale */
  locale?: ComponentLocaleProp<'Message'>;
}

/** The store-wide settings with their defaults filled in. */
interface MessageStoreConfig extends ToastConfig, Omit<MessageGlobalConfig, 'duration' | 'maxCount'> {}

type MessageStore = ToastStore<MessageConfig, MessageStoreConfig>;

/** message.success / info / warning / error / loading: (content, duration?, onClose?) or (config). */
export type MessageMethod = (content: ReactNode | MessageConfig, duration?: number | (() => void), onClose?: () => void) => ToastHandle;

/** The static message API. */
export interface MessageApi {
  /** Shows a message from a config object */
  open: (config: MessageConfig) => ToastHandle;
  /** Green check message */
  success: MessageMethod;
  /** Blue info message */
  info: MessageMethod;
  /** Yellow warning message */
  warning: MessageMethod;
  /** Red error message; stays until closed unless a duration is given */
  error: MessageMethod;
  /** Spinner message; pass duration 0 and call the returned function to close it */
  loading: MessageMethod;
  /** Closes one message by key, or all of them. */
  destroy: (key?: ToastKey) => void;
  /** Global settings: { top, duration, maxCount, locale, className, style, classNames, styles }. */
  config: (options: MessageGlobalConfig) => void;
}

// English defaults; ConfigProvider's locale.Message or message.config({ locale }) replace them
const DEFAULT_LOCALE = {
  close: 'Close message',
  success: 'Success',
  info: 'Info',
  warning: 'Warning',
  error: 'Error',
  loading: 'Loading',
  actionHint: 'Press F8 to go to the action.',
};

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert, CircleCheck, CircleX, Info, Loader2, X };

/** The icon of each message type, drawn with the given icon set. */
function typeIcon(type: MessageType | undefined, I: IconSet<typeof ICONS>): ReactNode {
  const t = type ? MESSAGE_TYPES[type] : undefined;
  if (!t) return undefined;
  const Icon = I[t.icon as keyof typeof ICONS];
  return <Icon className={t.color} />;
}

/** The look keys of message.config() (className, style, classNames, styles) under the item's own. */
function itemLook(config: MessageStoreConfig, item: ToastItem<MessageConfig>): ToastItem<MessageConfig> {
  const { className, style, classNames, styles } = config;
  if (!className && !style && !classNames && !styles) return item;
  return mergeProps({ className, style, classNames, styles }, item);
}

// the shown messages' elements and where focus was before it moved into each (F8, Escape)
const elements = new Map<ToastKey, HTMLDivElement>();
const returnTo = new Map<ToastKey, HTMLElement | null>();

/** Moves focus back to where it was before it went into the message (if that is still on the page). */
function restoreFocus(key: ToastKey): void {
  const target = returnTo.get(key);
  returnTo.delete(key);
  if (target?.isConnected) target.focus();
  else (document.activeElement as HTMLElement | null)?.blur?.();
}

function MessageItem({ store, item: own, config }: { store: MessageStore; item: ToastItem<MessageConfig>; config: MessageStoreConfig }) {
  const [hover, setHover] = useState(false);
  const [focused, setFocused] = useState(false);
  useToastLifecycle(store, own, hover || focused);
  const texts = useComponentLocale('Message', DEFAULT_LOCALE, config.locale);
  const ref = useRef<HTMLDivElement | null>(null);
  const item = itemLook(config, own);
  const slot = slots('message', item);
  const I = pickIcons(ICONS, getDetachedIcons());
  const icon = item.icon ?? typeIcon(item.type, I);
  const { key, closing, action } = item;

  // closing while focus is inside (close button, Escape, destroy, maxCount): focus goes back first
  useEffect(() => {
    if (closing && ref.current?.contains(document.activeElement)) restoreFocus(key);
  }, [closing, key]);
  useEffect(() => () => void returnTo.delete(key), [key]);

  const close = () => {
    if (!closing) store.close(key);
  };
  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    const from = e.relatedTarget as HTMLElement | null;
    if (!e.currentTarget.contains(from)) {
      if (!returnTo.has(key) && !from?.closest?.('[data-eui-message]')) returnTo.set(key, from);
      setFocused(true);
    }
  };
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Escape' || e.nativeEvent.isComposing) return;
    e.preventDefault();
    e.stopPropagation();
    close();
  };

  return (
    <div
      ref={(el) => {
        const prev = ref.current;
        ref.current = el;
        if (el) elements.set(key, el);
        else if (elements.get(key) === prev) elements.delete(key);
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={onFocus}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
      onClick={item.onClick}
      {...slot('root', messageLook({ type: item.type, closing }))}
    >
      {icon && <span {...slot('icon', MESSAGE_PARTS.icon)}>{icon}</span>}
      {item.type && <span className="sr-only">{`${texts[item.type]}: `}</span>}
      <span {...slot('content', MESSAGE_PARTS.content)}>{item.content}</span>
      {action && <span className="sr-only">{` ${texts.actionHint}`}</span>}
      {action && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (closing) return;
            action.onClick?.();
            close();
          }}
          {...slot('action', MESSAGE_PARTS.action)}
        >
          {action.label}
        </button>
      )}
      {item.closable !== false && (
        <button
          type="button"
          aria-label={texts.close}
          onClick={(e) => {
            e.stopPropagation();
            close();
          }}
          {...slot('close', MESSAGE_PARTS.close)}
        >
          <I.X />
        </button>
      )}
    </div>
  );
}

/** F8: focus the newest message with an action (else the newest), on its button; F8 inside a message goes back. */
function onFocusKey(store: MessageStore, e: globalThis.KeyboardEvent): void {
  if (e.defaultPrevented || e.key !== MESSAGE_FOCUS_KEY || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
  const active = store.getItems().filter((i) => !i.closing && elements.get(i.key)?.isConnected);
  if (!active.length) return;
  const inside = active.find((i) => elements.get(i.key)!.contains(document.activeElement));
  e.preventDefault();
  if (inside) return restoreFocus(inside.key);
  const target = [...active].reverse().find((i) => i.action) ?? active[active.length - 1];
  const el = elements.get(target.key)!;
  const button = el.querySelector<HTMLElement>('[data-slot="message-action"]') ?? el.querySelector<HTMLElement>('[data-slot="message-close"]');
  button?.focus();
}

function MessageHost({ store }: { store: MessageStore }) {
  const items = useSyncExternalStore(store.subscribe, store.getItems);
  const config = useSyncExternalStore(store.subscribe, store.getConfig);
  const shown = items.some((i) => !i.closing);
  useEffect(() => {
    if (!shown) return undefined;
    const onKey = (e: globalThis.KeyboardEvent) => onFocusKey(store, e);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [store, shown]);
  const render = (live: 'assertive' | 'polite') =>
    items
      .filter((i) => messageLive(i.type, !!i.action) === live)
      .map((item) => <MessageItem key={item.key} store={store} item={item} config={config} />);
  // two live regions that exist before the first message: errors interrupt, the rest wait their turn
  return (
    <div data-eui-message="" className={cx(MESSAGE_PARTS.host, config.top === undefined && MESSAGE_PARTS.topAuto)} style={config.top === undefined ? undefined : { top: config.top }}>
      <div aria-live="assertive" className={MESSAGE_PARTS.region}>
        {render('assertive')}
      </div>
      <div aria-live="polite" className={MESSAGE_PARTS.region}>
        {render('polite')}
      </div>
    </div>
  );
}

const store = createToastStore<MessageConfig, MessageStoreConfig>(MessageHost, { ...MESSAGE_DEFAULTS });

// message.config({ duration }): the default for messages that close by themselves; unset = by text length
let defaultDuration: number | undefined;

/** Fills in the seconds the message stays (see messageDuration). */
function open(config: MessageConfig): ToastHandle {
  const duration = messageDuration({ type: config.type, duration: config.duration, action: !!config.action, content: config.content, fallback: defaultDuration });
  return store.open({ ...config, duration });
}

/** Accepts two call styles: (content, duration?, onClose?) or ({ content, duration, ... }). */
const isMessageConfig = (value: unknown): value is MessageConfig => !!value && typeof value === 'object' && !Array.isArray(value) && 'content' in value;

function call(type: MessageType, content: ReactNode | MessageConfig, duration?: number | (() => void), onClose?: () => void): ToastHandle {
  const isConfig = isMessageConfig(content);
  const props: MessageConfig = isConfig ? { ...content } : { content };
  if (!isConfig && typeof duration === 'function') {
    onClose = duration;
    duration = undefined;
  }
  // a function is left here only next to a config object (an untyped call); passed on as before
  if (duration !== undefined) props.duration = duration as number;
  if (onClose) props.onClose = onClose;
  return open({ ...props, type: props.type ?? type });
}

/**
 * Global feedback at the top of the page. Short confirmations close by themselves (at least 10 s,
 * longer for long texts, held while pointed at or focused); errors and messages with an action stay
 * until closed. Every message has a close button; Escape inside it closes it, F8 jumps to it.
 *
 *   message.success('Saved');
 *   const hide = message.loading('Sending...', 0);  hide();
 *   message.open({ type: 'error', content: 'Failed', key: 'save' });
 *   message.info({ content: 'Row deleted', action: { label: 'Undo', onClick: restore } });
 *   await message.success('Done');  // resolves after it closes
 *   message.info({ content: 'Note', classNames: { root, icon, content, action, close }, styles: { ... } });
 *     parts carry data-slot="message" / "message-<part>"; message.config({ classNames }) sets defaults
 */
export const message: MessageApi = {
  open: (config) => open({ ...config }),
  success: (content, duration, onClose) => call('success', content, duration, onClose),
  info: (content, duration, onClose) => call('info', content, duration, onClose),
  warning: (content, duration, onClose) => call('warning', content, duration, onClose),
  error: (content, duration, onClose) => call('error', content, duration, onClose),
  loading: (content, duration, onClose) => call('loading', content, duration, onClose),
  /** Closes one message by key, or all of them. */
  destroy: (key) => store.destroy(key),
  /** Global settings: { top, duration, maxCount, locale, className, style, classNames, styles }. */
  config: (options) => {
    const { duration, ...rest } = options;
    if ('duration' in options) defaultDuration = duration;
    store.config(rest);
  },
};

export default message;
