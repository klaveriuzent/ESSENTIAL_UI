import { createElement, useEffect, useId, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, CircleX, Info, X } from '../../lib/icons.tsx';
import {
  ALERT_PARTS,
  alertBoxLook,
  alertClipLook,
  alertCloseLook,
  alertDescriptionLook,
  alertFocusAfterClose,
  alertIconLook,
  alertMessageLook,
  alertRole,
  alertRootLook,
  alertSetup,
  alertTypeKey,
} from '@klaveriuzent/essential-ui-core/recipes/alert.js';
import alertTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Alert.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { useIcons } from '../ConfigProvider/icons.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, MouseEvent, ReactNode } from 'react';

/** Parts of an Alert (classNames / styles keys; data-slot="alert-<part>"). */
export type AlertPart = 'root' | 'box' | 'icon' | 'content' | 'message' | 'description' | 'action' | 'close';

/** Message type of an Alert. */
export type AlertType = 'success' | 'info' | 'warning' | 'error';

/** Look of an Alert. */
export type AlertVariant = 'accent' | 'soft' | 'solid';

export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children' | 'title' | 'role'>, PartProps<AlertPart> {
  /** Message type. @default 'info' ('warning' when banner) */
  type?: AlertType;
  /** Main text (title also works) */
  message?: ReactNode;
  /** Same as message */
  title?: ReactNode;
  /** Explanation below the message */
  description?: ReactNode;
  /** Show the type's icon. @default true */
  showIcon?: boolean;
  /** Custom icon */
  icon?: ReactNode;
  /** Show a close button. @default false */
  closable?: boolean;
  /** Close button icon (setting it also shows the button); false hides the button even when closable */
  closeIcon?: ReactNode | false;
  /** On close; e.preventDefault() keeps it open. To keep it closed after a reload, store that in the app and stop rendering the alert. */
  onClose?: (e: MouseEvent<HTMLButtonElement>) => void;
  /**
   * ARIA role of the root. @default 'alert' for type error, 'status' for the others.
   * '' or null: no role, for a note that is part of the page from the start.
   */
  role?: string | null;
  /**
   * Where the keyboard focus goes when the × closes the alert: an element (or a function giving one), e.g. the button that
   * showed it. true: the next focusable element after the alert (else the one before it). false: leave the focus alone. @default true
   */
  returnFocus?: boolean | HTMLElement | null | (() => HTMLElement | null | undefined);
  /** After the close animation */
  afterClose?: () => void;
  /** Content on the right, e.g. a button */
  action?: ReactNode;
  /** Full-width bar without rounded corners. @default false */
  banner?: boolean;
  /** Look: accent = white box with a thick colored stripe on the left, soft = tinted box with a thin border, solid = full-color box. @default 'accent' ('soft' for banner) */
  variant?: AlertVariant;
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'Alert'>;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert, CircleCheck, CircleX, Info, X };

/**
 * Message box for important information.
 *
 * @param {'success'|'info'|'warning'|'error'} type   default 'info' ('warning' when banner)
 * @param {React.ReactNode} message      main text (`title` also works)
 * @param {React.ReactNode} description  extra text below the message
 * @param {boolean} showIcon             default true; a hidden prefix ("Warning:") is read before the message either way
 * @param {string|null} role             default 'alert' for errors, 'status' otherwise; '' or null for none
 * @param {boolean|HTMLElement|Function} returnFocus   focus target after the × closes it (default: next focusable element)
 * @param {React.ReactNode} icon         custom icon
 * @param {boolean} closable             show a × button
 * @param {React.ReactNode|false} closeIcon   false hides the × button even when closable
 * @param {(e) => void} onClose
 * @param {() => void} afterClose        after the hide animation
 * @param {React.ReactNode} action       content on the right, e.g. a button
 * @param {boolean} banner               full width bar without border radius, e.g. at the top of a page
 * @param {'accent'|'soft'|'solid'} variant   look: accent (default) = white box with a thick colored
 *                                       stripe on the left; soft = tinted box with a thin border (default for
 *                                       banner); solid = full-color box with light text
 * @param {object} classNames / styles   class / style per part: root, box, icon, content, message, description,
 *                                       action, close (parts carry data-slot="alert-<part>")
 * Defaults for every Alert can come from <ConfigProvider components={{ Alert: {...} }}>.
 */
const DEFAULT_LOCALE = alertTexts;

export default function Alert(props: AlertProps) {
  const {
  locale: localeProp,
  type,
  message,
  title,
  description,
  showIcon,
  icon,
  closable = false,
  closeIcon,
  onClose,
  afterClose,
  role,
  returnFocus = true,
  action,
  banner = false,
  variant,
  className,
  style,
  classNames,
  styles,
  ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Alert', props);
  const slot = slots('alert', { className, style, classNames, styles });
  const locale = useComponentLocale('Alert', DEFAULT_LOCALE, localeProp);
  const icons = useIcons(ICONS);
  const [closing, setClosing] = useState(false);
  const [closed, setClosed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const rootRef = useRef<HTMLDivElement>(null);
  const messageId = useId();
  // unmounted during the close animation: afterClose must not fire later
  useEffect(() => () => clearTimeout(timer.current), []);
  // s.t.icon is one of the ICONS names (the core table types it as a plain string)
  const s = alertSetup({ type, variant, banner, showIcon, description: !!description });
  const text = message ?? title;

  if (closed) return null;

  const close = (e: MouseEvent<HTMLButtonElement>) => {
    onClose?.(e);
    if (e?.defaultPrevented) return;
    // move the focus now: the app may also unmount the alert from onClose
    if (returnFocus !== false) {
      const target = typeof returnFocus === 'function' ? returnFocus() : returnFocus === true ? null : returnFocus;
      alertFocusAfterClose(rootRef.current, target);
    }
    setClosing(true);
    timer.current = setTimeout(() => {
      setClosed(true);
      afterClose?.();
    }, 200);
  };
  const box = alertBoxLook(s);

  return (
    <div role={alertRole(s.type, role)} {...rest} ref={rootRef} {...slot('root', alertRootLook(closing))}>
      <div className={alertClipLook(closing)}>
        <div {...slot('box', box.className, box.style)}>
          {s.showIcon && <span {...slot('icon', alertIconLook(s))}>{icon ?? createElement(icons[s.t.icon])}</span>}
          <div {...slot('content', ALERT_PARTS.content)}>
            {locale[alertTypeKey(s.type)] && <span className="sr-only">{locale[alertTypeKey(s.type)]} </span>}
            {text && (
              <div id={messageId} {...slot('message', alertMessageLook(s))}>
                {text}
              </div>
            )}
            {description && <div {...slot('description', alertDescriptionLook(s))}>{description}</div>}
          </div>
          {action && <div {...slot('action', ALERT_PARTS.action)}>{action}</div>}
          {closeIcon !== false && (closable || closeIcon) && (
            <button type="button" aria-label={locale.close} aria-describedby={text ? messageId : undefined} onClick={close} {...slot('close', alertCloseLook(s))}>
              {closeIcon ?? <icons.X />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
