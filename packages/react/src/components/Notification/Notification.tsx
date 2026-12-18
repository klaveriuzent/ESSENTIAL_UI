import { useState, useSyncExternalStore } from 'react';
import { CircleAlert, CircleCheck, CircleX, Info, X } from '../../lib/icons.tsx';
import {
  NOTIFICATION_DEFAULTS,
  NOTIFICATION_PARTS,
  NOTIFICATION_PLACEMENTS,
  NOTIFICATION_TYPES,
  notificationDescriptionClass,
  notificationIconClass,
  notificationLook,
  notificationRole,
  notificationStackClass,
  notificationStripClass,
  notificationTitleClass,
  notificationTone,
} from '@klaveriuzent/essential-ui-core/recipes/notification.js';
import type { NotificationPlacement, NotificationType } from '@klaveriuzent/essential-ui-core/recipes/notification.js';
import { createToastStore, useToastLifecycle } from '../../lib/toast.ts';
import { getDetachedIcons, pickIcons } from '../ConfigProvider/icons.ts';
import { mergeProps, slots } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ToastConfig, ToastHandle, ToastItem, ToastKey, ToastProps, ToastStore } from '../../lib/toast.ts';
import type { MouseEvent, ReactNode } from 'react';

export type { NotificationPlacement, NotificationType };

/** Parts of a notification (classNames / styles keys; data-slot="notification-<part>"). */
export type NotificationPart = 'root' | 'strip' | 'icon' | 'content' | 'title' | 'description' | 'actions' | 'close';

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
  /** Seconds before it closes; 0 = stays open. @default 4.5 */
  duration?: number;
  /** Pause the timer while the pointer is over it. @default true */
  pauseOnHover?: boolean;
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
  /** Default seconds before a card closes. @default 4.5 */
  duration?: number;
  /** Most cards shown at once; 0 = no limit. @default 0 */
  maxCount?: number;
  /** Default close button icon; null hides it */
  closeIcon?: ReactNode;
  /** Texts (the close button label); ConfigProvider sets it from its locale */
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
  /** Global settings: { placement, top, bottom, duration, maxCount, className, style, classNames, styles, closeIcon }. */
  config: (options: NotificationGlobalConfig) => void;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert, CircleCheck, CircleX, Info, X };

/** The look keys of notification.config() (className, style, classNames, styles, closeIcon) under the item's own. */
function itemLook(config: NotificationStoreConfig, item: ToastItem<NotificationConfig>): ToastItem<NotificationConfig> {
  const { className, style, classNames, styles, closeIcon } = config;
  if (!className && !style && !classNames && !styles && closeIcon === undefined) return item;
  return mergeProps({ className, style, classNames, styles, closeIcon }, item);
}

function NotificationItem({
  store,
  item: own,
  placement,
  config,
}: {
  store: NotificationStore;
  item: ToastItem<NotificationConfig>;
  placement: NotificationPlacement;
  config: NotificationStoreConfig;
}) {
  const [hover, setHover] = useState(false);
  useToastLifecycle(store, own, own.pauseOnHover !== false && hover);
  const item = itemLook(config, own);
  const slot = slots('notification', item);
  const title = item.message ?? item.title;
  const actions = item.btn ?? item.actions;
  const I = pickIcons(ICONS, getDetachedIcons());
  const TypeIcon = item.type ? I[NOTIFICATION_TYPES[item.type]?.icon as keyof typeof ICONS] : undefined;
  const icon = item.icon ?? (TypeIcon && <TypeIcon />);
  const tone = notificationTone(item.type);
  const closable = item.closable !== false && item.closeIcon !== null && item.closeIcon !== false;

  return (
    <div
      role={notificationRole(item.type)}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={item.onClick}
      {...slot('root', notificationLook({ placement, closing: item.closing, clickable: !!item.onClick }))}
    >
      {tone.strip && <span aria-hidden="true" {...slot('strip', notificationStripClass(tone.strip))} />}
      {icon && <span {...slot('icon', notificationIconClass(tone.tile))}>{icon}</span>}
      <div {...slot('content', NOTIFICATION_PARTS.content)}>
        {title && <div {...slot('title', notificationTitleClass({ description: !!item.description, closable }))}>{title}</div>}
        {item.description && <div {...slot('description', notificationDescriptionClass({ title: !!title, closable }))}>{item.description}</div>}
        {actions && <div {...slot('actions', NOTIFICATION_PARTS.actions)}>{actions}</div>}
      </div>
      {closable && (
        <button
          type="button"
          aria-label={store.getConfig().locale?.close ?? 'Close'}
          onClick={(e) => {
            e.stopPropagation();
            store.close(item.key);
          }}
          {...slot('close', NOTIFICATION_PARTS.close)}
        >
          {item.closeIcon ?? <I.X />}
        </button>
      )}
    </div>
  );
}

function NotificationHost({ store }: { store: NotificationStore }) {
  const items = useSyncExternalStore(store.subscribe, store.getItems);
  const config = useSyncExternalStore(store.subscribe, store.getConfig);
  // One live region that always exists, so screen readers announce new cards.
  return (
    <div aria-live="polite">
      {NOTIFICATION_PLACEMENTS.map((placement) => {
        const list = items.filter((i) => (i.placement ?? config.placement) === placement);
        if (!list.length) return null;
        const isTop = placement.startsWith('top');
        return (
          <div
            key={placement}
            className={notificationStackClass(placement)}
            style={isTop ? { top: config.top } : { bottom: config.bottom }}
          >
            {/* newest first; with flex-col-reverse that puts it nearest the bottom edge */}
            {[...list].reverse().map((item) => (
              <NotificationItem key={item.key} store={store} item={item} placement={placement} config={config} />
            ))}
          </div>
        );
      })}
    </div>
  );
}

const store = createToastStore<NotificationConfig, NotificationStoreConfig>(NotificationHost, { ...NOTIFICATION_DEFAULTS });

const typed =
  (type: NotificationType): NotificationMethod =>
  (config) => store.open({ ...config, type });

/**
 * Notification card in a corner of the screen.
 *
 *   notification.success({ message: 'PO approved', description: 'PO-2026-0012 was approved by Budi.' });
 *   notification.open({ message: 'New PR', btn: <Button size="small">View</Button>, duration: 0, key: 'pr' });
 *   classNames / styles per part: root, strip, icon, content, title, description, actions, close
 *   (parts carry data-slot="notification" / "notification-<part>"); notification.config({ classNames }) sets defaults
 */
export const notification: NotificationApi = {
  open: (config) => store.open({ ...config }),
  success: typed('success'),
  info: typed('info'),
  warning: typed('warning'),
  error: typed('error'),
  /** Closes one notification by key, or all of them. */
  destroy: (key) => store.destroy(key),
  /** Global settings: { placement, top, bottom, duration, maxCount, className, style, classNames, styles, closeIcon }. */
  config: (options) => store.config(options),
};

export default notification;
