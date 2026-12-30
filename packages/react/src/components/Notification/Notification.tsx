import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { CircleAlert, CircleCheck, CircleX, Info, X } from '../../lib/icons.tsx';
import {
  NOTIFICATION_CLOSE_ALL_FROM,
  NOTIFICATION_DEFAULTS,
  NOTIFICATION_FOCUS_KEY,
  NOTIFICATION_PARTS,
  NOTIFICATION_PLACEMENTS,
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
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { createToastStore, useToastLifecycle } from '../../lib/toast.ts';
import { getDetachedIcons, pickIcons } from '../ConfigProvider/icons.ts';
import { mergeProps, slots } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ToastConfig, ToastHandle, ToastItem, ToastKey, ToastProps, ToastStore } from '../../lib/toast.ts';
import type { FocusEvent, KeyboardEvent, MouseEvent, ReactNode } from 'react';

export type { NotificationPlacement, NotificationType };

/** Parts of a notification (classNames / styles keys; data-slot="notification-<part>"). */
export type NotificationPart = 'root' | 'strip' | 'icon' | 'content' | 'title' | 'description' | 'actions' | 'close' | 'progress';

/** notification.open / success / info / warning / error (config). */
export interface NotificationConfig extends ToastProps, PartProps<NotificationPart> {
  /** Title (title also works) */
  message?: ReactNode;
  /** Title; other name for message */
  title?: ReactNode;
  /** Explanation below the title */
  description?: ReactNode;
  /** Buttons below the content (actions also works) */
  btn?: ReactNode;
  /** Buttons below the content; other name for btn */
  actions?: ReactNode;
  /** Kind; set by notification.success / info / warning / error */
  type?: NotificationType;
  /** Screen corner. @default 'topRight' */
  placement?: NotificationPlacement;
  /** Seconds before it closes; 0 = stays open. @default 10 (info / success); errors, warnings and cards with btn / actions stay open */
  duration?: number;
  /** Pause the timer while the pointer is over it or focus is inside it. @default true */
  pauseOnHover?: boolean;
  /** A bar along the bottom edge that shrinks until the card closes (not on cards that stay open). @default false */
  showProgress?: boolean;
  /** To update or close a specific notification */
  key?: ToastKey;
  /** Custom icon */
  icon?: ReactNode;
  /** Show the close button. @default true */
  closable?: boolean;
  /** Close button icon; closeIcon={null} hides the button */
  closeIcon?: ReactNode;
  /** Called when the card is clicked */
  onClick?: (e: MouseEvent<HTMLDivElement>) => void;
  /** Called after it closes */
  onClose?: () => void;
}

/** notification.config(options): global settings; the look keys go under each card's own. */
export interface NotificationGlobalConfig extends PartProps<NotificationPart> {
  /** Default screen corner. @default 'topRight' */
  placement?: NotificationPlacement;
  /** Distance from the top for top placements (px). @default 24 */
  top?: number;
  /** Distance from the bottom for bottom placements (px). @default 24 */
  bottom?: number;
  /** Default seconds before an info / success card closes (errors, warnings and cards with buttons stay). @default 10 */
  duration?: number;
  /** Most cards shown at once (those that close by themselves go first); 0 = no limit. @default 5 */
  maxCount?: number;
  /** Default close button icon; null hides it */
  closeIcon?: ReactNode;
  /** Default of each card's showProgress. @default false */
  showProgress?: boolean;
  /** Key that moves focus to the newest card and back; false turns it off. @default 'F8' */
  hotkey?: string | false;
  /** Texts (close button, "Close all", the region name, the word for each type that screen readers read); ConfigProvider sets them from its locale */
  locale?: ComponentLocaleProp<'Notification'>;
}

/** The store-wide settings with their defaults filled in. */
interface NotificationStoreConfig extends ToastConfig, Omit<NotificationGlobalConfig, 'duration' | 'maxCount' | 'placement' | 'top' | 'bottom'> {
  placement: NotificationPlacement;
  top: number;
  bottom: number;
}

type NotificationStore = ToastStore<NotificationConfig, NotificationStoreConfig>;

/** notification.success / info / warning / error. */
export type NotificationMethod = (config: NotificationConfig) => ToastHandle;

/** The static notification API. */
export interface NotificationApi {
  /** Shows a notification from a config object */
  open: NotificationMethod;
  /** Green check notification */
  success: NotificationMethod;
  /** Blue info notification */
  info: NotificationMethod;
  /** Yellow warning notification */
  warning: NotificationMethod;
  /** Red error notification */
  error: NotificationMethod;
  /** Closes one notification by key, or all of them. */
  destroy: (key?: ToastKey) => void;
  /** Global settings: { placement, top, bottom, duration, maxCount, showProgress, hotkey, locale, className, style, classNames, styles, closeIcon }. */
  config: (options: NotificationGlobalConfig) => void;
}

// English defaults; ConfigProvider's locale.Notification or notification.config({ locale }) replace them
const DEFAULT_LOCALE = {
  close: 'Close',
  closeAll: 'Close all',
  region: 'Notifications',
  // read before the title by screen readers (the icon says it to everyone else)
  success: 'Success',
  info: 'Info',
  warning: 'Warning',
  error: 'Error',
};

type NotificationTexts = ComponentLocale<'Notification'>;

// the shown cards' elements, and where focus was before it went into the cards (to go back to it)
const elements = new Map<ToastKey, HTMLDivElement>();
let returnTo: Element | null = null;

/** The element that has focus now, unless it is the page itself or inside the cards. */
function outsideFocus(): Element | null {
  if (typeof document === 'undefined') return null;
  const el = document.activeElement;
  return el && el !== document.body && !el.closest('[data-eui-notification]') ? el : null;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert, CircleCheck, CircleX, Info, X };

/** The look keys of notification.config() (className, style, classNames, styles, closeIcon) under the item's own. */
function itemLook(config: NotificationStoreConfig, item: ToastItem<NotificationConfig>): ToastItem<NotificationConfig> {
  const { className, style, classNames, styles, closeIcon } = config;
  if (!className && !style && !classNames && !styles && closeIcon === undefined) return item;
  return mergeProps({ className, style, classNames, styles, closeIcon }, item);
}

/** The bar that shrinks until the card closes; it holds with the timer and starts again after an update. */
function ProgressBar({ item, held, ...rest }: { item: ToastItem<NotificationConfig>; held: boolean; className?: string }) {
  const { duration, version } = item;
  const ref = useRef<HTMLSpanElement>(null);
  const run = useRef<Animation | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (typeof el?.animate !== 'function') return undefined;
    const animation = el.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: duration * 1000, easing: 'linear', fill: 'forwards' });
    run.current = animation;
    return () => animation.cancel();
  }, [duration, version]);
  useEffect(() => {
    if (held) run.current?.pause();
    else run.current?.play();
  }, [held, duration, version]);
  return <span ref={ref} aria-hidden="true" {...rest} />;
}

function NotificationItem({
  store,
  item: own,
  placement,
  config,
  texts,
}: {
  store: NotificationStore;
  item: ToastItem<NotificationConfig>;
  placement: NotificationPlacement;
  config: NotificationStoreConfig;
  texts: NotificationTexts;
}) {
  const [hover, setHover] = useState(false);
  const [focused, setFocused] = useState(false);
  // what had focus when the card appeared: the last place to send focus back to
  const [opener] = useState(outsideFocus);
  const ref = useRef<HTMLDivElement | null>(null);
  const held = own.pauseOnHover !== false && (hover || focused);
  useToastLifecycle(store, own, held);
  const id = useId();
  const { key, closing } = own;

  // closing while focus is inside (close button, an action, Escape, destroy): move focus on before it goes
  useEffect(() => {
    if (closing && ref.current) notificationFocusAfterClose(ref.current, returnTo, opener);
  }, [closing, opener]);

  const item = itemLook(config, own);
  const slot = slots('notification', item);
  const title = item.message ?? item.title;
  const actions = item.btn ?? item.actions;
  const I = pickIcons(ICONS, getDetachedIcons());
  const TypeIcon = item.type ? I[NOTIFICATION_TYPES[item.type]?.icon as keyof typeof ICONS] : undefined;
  const icon = item.icon ?? (TypeIcon && <TypeIcon />);
  const tone = notificationTone(item.type);
  const closable = item.closable !== false && item.closeIcon !== null && item.closeIcon !== false;

  // the card's name: its type and title (without a title, the description); the close button says which card it closes
  const typeWord = item.type && texts[item.type];
  const nameId = title ? `${id}title` : item.description ? `${id}description` : undefined;

  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(true);
  };
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Escape' && closable) {
      e.preventDefault();
      e.stopPropagation();
      store.close(key);
    } else if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget && item.onClick) {
      // a clickable card works from the keyboard too
      e.preventDefault();
      e.currentTarget.click();
    }
  };

  return (
    <div
      ref={(el) => {
        const prev = ref.current;
        ref.current = el;
        if (el) elements.set(key, el);
        else if (elements.get(key) === prev) elements.delete(key);
      }}
      role="group"
      aria-labelledby={cx(typeWord && `${id}type`, nameId) || undefined}
      aria-describedby={title && item.description ? `${id}description` : undefined}
      aria-live={notificationLive(item.type)}
      aria-atomic="true"
      tabIndex={item.onClick ? 0 : -1}
      data-closing={closing ? '' : undefined}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={onFocus}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
      onClick={item.onClick}
      {...slot('root', notificationLook({ placement, closing, clickable: !!item.onClick }))}
    >
      {tone.strip && <span aria-hidden="true" {...slot('strip', notificationStripClass(tone.strip))} />}
      {icon && <span {...slot('icon', notificationIconClass(tone.tile))}>{icon}</span>}
      <div {...slot('content', NOTIFICATION_PARTS.content)}>
        {typeWord && <span id={`${id}type`} className="sr-only">{`${typeWord}: `}</span>}
        {title && <div id={`${id}title`} {...slot('title', notificationTitleClass({ description: !!item.description, closable }))}>{title}</div>}
        {item.description && <div id={`${id}description`} {...slot('description', notificationDescriptionClass({ title: !!title, closable }))}>{item.description}</div>}
        {actions && <div {...slot('actions', NOTIFICATION_PARTS.actions)}>{actions}</div>}
      </div>
      {closable && (
        <button
          type="button"
          id={`${id}close`}
          aria-label={texts.close}
          aria-labelledby={nameId && `${id}close ${nameId}`}
          onClick={(e) => {
            e.stopPropagation();
            store.close(item.key);
          }}
          {...slot('close', NOTIFICATION_PARTS.close)}
        >
          {item.closeIcon ?? <I.X />}
        </button>
      )}
      {(own.showProgress ?? config.showProgress) && own.duration > 0 && <ProgressBar item={own} held={held || closing} {...slot('progress', notificationProgressClass(tone.strip))} />}
    </div>
  );
}

/** The hotkey (F8): focus the newest card; pressed inside a card, focus goes back to where it was. */
function onFocusKey(store: NotificationStore, e: globalThis.KeyboardEvent): void {
  const hotkey = store.getConfig().hotkey ?? NOTIFICATION_FOCUS_KEY;
  if (!hotkey || e.key !== hotkey || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
  const live = store.getItems().filter((i) => !i.closing && elements.get(i.key)?.isConnected);
  if (!live.length) return;
  e.preventDefault();
  const inside = live.some((i) => elements.get(i.key)!.contains(document.activeElement));
  if (inside) focusFirst([returnTo]);
  else elements.get(live[live.length - 1].key)!.focus();
}

function NotificationHost({ store }: { store: NotificationStore }) {
  const items = useSyncExternalStore(store.subscribe, store.getItems);
  const config = useSyncExternalStore(store.subscribe, store.getConfig);
  const texts = useComponentLocale('Notification', DEFAULT_LOCALE, config.locale);
  const shown = items.some((i) => !i.closing);
  useEffect(() => {
    if (!shown) return undefined;
    const onKey = (e: globalThis.KeyboardEvent) => onFocusKey(store, e);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [store, shown]);
  // remember where focus came from when it enters the cards, to send it back there later
  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    const from = e.relatedTarget as Element | null;
    if (!e.currentTarget.contains(from)) returnTo = from;
  };
  // One live region that always exists, so screen readers announce new cards.
  return (
    <div aria-live="polite" data-eui-notification="" onFocus={onFocus}>
      {NOTIFICATION_PLACEMENTS.map((placement) => {
        const list = items.filter((i) => (i.placement ?? config.placement) === placement);
        if (!list.length) return null;
        const isTop = placement.startsWith('top');
        const open = list.filter((i) => !i.closing);
        return (
          <div
            key={placement}
            role="region"
            aria-label={texts.region}
            className={notificationStackClass(placement)}
            style={isTop ? { top: config.top } : { bottom: config.bottom }}
          >
            {/* newest first; with flex-col-reverse that puts it nearest the bottom edge */}
            {[...list].reverse().map((item) => (
              <NotificationItem key={item.key} store={store} item={item} placement={placement} config={config} texts={texts} />
            ))}
            {open.length > NOTIFICATION_CLOSE_ALL_FROM && (
              <button
                type="button"
                data-slot="notification-close-all"
                className={NOTIFICATION_PARTS.closeAll}
                onClick={() => {
                  // the button goes away with the cards: send focus back first
                  focusFirst([returnTo]);
                  open.forEach((i) => store.close(i.key));
                }}
              >
                {texts.closeAll}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

const store = createToastStore<NotificationConfig, NotificationStoreConfig>(NotificationHost, { ...NOTIFICATION_DEFAULTS });

/** Fills in the seconds the card stays (see notificationDuration). */
function open(config: NotificationConfig): ToastHandle {
  const duration = notificationDuration({ type: config.type, duration: config.duration, actions: !!(config.btn ?? config.actions), fallback: store.getConfig().duration });
  return store.open({ ...config, duration });
}

const typed =
  (type: NotificationType): NotificationMethod =>
  (config) => open({ ...config, type });

/**
 * Notification card in a corner of the screen.
 *
 *   notification.success({ message: 'PO approved', description: 'PO-2026-0012 was approved by Budi.' });
 *   notification.open({ message: 'New PR', btn: <Button size="small">View</Button>, key: 'pr' });  // with buttons: stays until closed
 *   F8 moves focus to the newest card (and back); Escape closes the focused card; focus never drops to the page
 *   classNames / styles per part: root, strip, icon, content, title, description, actions, close, progress
 *   (parts carry data-slot="notification" / "notification-<part>"); notification.config({ classNames }) sets defaults
 */
export const notification: NotificationApi = {
  open: (config) => open({ ...config }),
  success: typed('success'),
  info: typed('info'),
  warning: typed('warning'),
  error: typed('error'),
  /** Closes one notification by key, or all of them. */
  destroy: (key) => store.destroy(key),
  /** Global settings: { placement, top, bottom, duration, maxCount, showProgress, className, style, classNames, styles, closeIcon }. */
  config: (options) => store.config(options),
};

export default notification;
