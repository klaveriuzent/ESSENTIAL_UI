import { useEffect, useId, useRef, useState } from 'react';
import { CircleAlert, TriangleAlert } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { failureText } from '@klaveriuzent/essential-ui-core/Modal/dialog.js';
import { warnOkText } from '@klaveriuzent/essential-ui-core/Popconfirm/focus.js';
import { POPCONFIRM_PARTS, POPCONFIRM_Z_INDEX, POPOVER_PARTS, popconfirmIconClass } from '@klaveriuzent/essential-ui-core/recipes/popover.js';
import Button from '../Button/Button.tsx';
import { FloatingTrigger, bubbleProps, bubbleSlots } from '../Popover/Popover.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import type { ButtonProps, ButtonType } from '../Button/Button.tsx';
import type { BubbleAliasProps, Placement } from '../Popover/Popover.tsx';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, MouseEvent, ReactNode } from 'react';

/** Parts of a Popconfirm (classNames / styles keys; data-slot="popconfirm-<part>"); popup = root. */
export type PopconfirmPart = 'root' | 'arrow' | 'body' | 'icon' | 'title' | 'description' | 'buttons' | 'popup';

/** Click event of the OK / Cancel button. */
export type PopconfirmClickEvent = MouseEvent<HTMLButtonElement | HTMLAnchorElement>;

export interface PopconfirmProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'className' | 'style' | 'children'>,
    PartProps<PopconfirmPart>,
    BubbleAliasProps {
  /** Question */
  title?: ReactNode;
  /** Explanation under the question */
  description?: ReactNode;
  /** OK clicked; a Promise spins the button until it settles */
  onConfirm?: (e: PopconfirmClickEvent) => void | PromiseLike<unknown>;
  /** Cancel clicked, Esc pressed or a click outside closed it (then there is no click event) */
  onCancel?: (e?: PopconfirmClickEvent) => void;
  /** OK button text; name the action, e.g. 'Delete PO-0001' (a danger OK with the default text warns in development). @default 'OK' */
  okText?: ReactNode;
  /** Cancel button text. @default 'Cancel' */
  cancelText?: ReactNode;
  /** OK button type. @default 'primary' */
  okType?: ButtonType;
  /** Extra OK button props, e.g. { danger: true } */
  okButtonProps?: ButtonProps;
  /** Extra Cancel button props */
  cancelButtonProps?: ButtonProps;
  /** Icon before the title; null hides it. @default <CircleAlert /> */
  icon?: ReactNode;
  /** Show the Cancel button. @default true */
  showCancel?: boolean;
  /** Placement. @default 'top' */
  placement?: Placement;
  /** Show the arrow. @default true */
  arrow?: boolean;
  /** Open state (controlled) */
  open?: boolean;
  /** Called when the bubble opens or closes */
  onOpenChange?: (open: boolean) => void;
  /** Clicking does not open it. @default false */
  disabled?: boolean;
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'Popconfirm'>;
  /**
   * Where focus goes when the trigger disappears after closing (e.g. OK deleted its table row).
   * Default: the nearest element after the trigger, else the one before it.
   */
  returnFocus?: () => HTMLElement | null | undefined;
  /** The element that opens the bubble */
  children?: ReactNode;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert, TriangleAlert };

const DEFAULT_LOCALE = { okText: 'OK', cancelText: 'Cancel', failed: 'Something went wrong. Please try again.' };

/**
 * Small confirmation bubble next to a button. Opens on click.
 *
 * @param {React.ReactNode} title
 * @param {React.ReactNode} description
 * @param {(e) => void | Promise} onConfirm   a returned Promise shows a spinner on OK until it settles; a rejection
 *                                         keeps the bubble open with the error's message (role="alert"), ready to retry
 * @param {(e?) => void} onCancel          Cancel, Esc or a click outside (ignored while onConfirm is pending)
 * @param {React.ReactNode} okText / cancelText
 * @param {'primary'|'default'|'dashed'|'text'|'link'} okType
 * @param {object} okButtonProps / cancelButtonProps
 * @param {React.ReactNode} icon       shown in a tinted square (red when the OK button is danger)
 * @param {boolean} showCancel
 * @param {string} placement              default 'top'
 * @param {boolean} open / onOpenChange   controlled
 * @param {boolean} disabled              clicking the child does nothing
 * @param {boolean} arrow                 default true
 * @param {() => HTMLElement} returnFocus where focus goes when the trigger is gone after closing
 * @param {object} classNames / styles    class / style per part: root (the bubble), arrow, body, icon,
 *                                        title, description, buttons (parts carry data-slot="popconfirm-<part>"); popup = root
 * Defaults for every Popconfirm can come from <ConfigProvider components={{ Popconfirm: {...} }}>.
 */
export default function Popconfirm(props: PopconfirmProps) {
  const {
  locale: localeProp,
  title,
  description,
  onConfirm,
  onCancel,
  okText: okTextProp,
  cancelText: cancelTextProp,
  okType = 'primary',
  okButtonProps,
  cancelButtonProps,
  icon: iconProp,
  showCancel = true,
  placement = 'top',
  open: openProp,
  onOpenChange,
  disabled = false,
  arrow = true,
  returnFocus,
  className,
  style,
  classNames,
  styles,
  popupClassName,
  popupStyle,
  children,
  ...rest // id, aria-*, data-* reach the bubble
  } = useComponentProps('Popconfirm', props);
  const slot = bubbleSlots('popconfirm', { className, style, classNames, styles, popupClassName, popupStyle });
  const { CircleAlert, TriangleAlert } = useIcons(ICONS);
  // a danger question differs by shape too, not only by its red color
  const icon = iconProp === undefined ? okButtonProps?.danger ? <TriangleAlert /> : <CircleAlert /> : iconProp;
  const locale = useComponentLocale('Popconfirm', DEFAULT_LOCALE, localeProp);
  const okText = okTextProp ?? locale.okText;
  const cancelText = cancelTextProp ?? locale.cancelText;
  const [innerOpen, setInnerOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  // the failure of the last OK, shown in the bubble (role="alert")
  const [error, setError] = useState<string | null>(null);
  const open = openProp ?? innerOpen;
  const id = useId();
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;
  const bodyRef = useRef<HTMLDivElement>(null);
  // set at once (state lags a render): OK pressed again while onConfirm is pending runs nothing
  const busy = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const danger = !!okButtonProps?.danger;
  useEffect(() => {
    if (danger && okTextProp === undefined) warnOkText();
  }, [danger, okTextProp]);

  // a closed bubble forgets the last failure
  useEffect(() => {
    if (!open) setError(null);
  }, [open]);

  const setOpen = (next: boolean) => {
    if (openProp === undefined) setInnerOpen(next);
    onOpenChange?.(next);
  };

  const fail = (err: unknown) => {
    busy.current = false;
    if (!alive.current) return;
    setLoading(false);
    setError(failureText(err, locale.failed));
  };
  // after a failure the OK button is enabled again (it was disabled while loading, so focus may have left the
  // bubble): keep focus in the bubble, on OK, ready to retry
  useEffect(() => {
    const body = bodyRef.current;
    if (error && body && !body.contains(document.activeElement)) body.querySelector<HTMLButtonElement>('[data-popconfirm-ok]')?.focus({ preventScroll: true });
  }, [error]);
  const confirm = async (e: PopconfirmClickEvent) => {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    let result: PromiseLike<unknown> | undefined;
    try {
      result = onConfirm?.(e) as PromiseLike<unknown> | undefined;
    } catch (err) {
      fail(err);
      return;
    }
    if (result && typeof result.then === 'function') {
      setLoading(true);
      try {
        await result;
      } catch (err) {
        // a rejected promise keeps the bubble open and says why
        fail(err);
        return;
      }
      busy.current = false;
      if (!alive.current) return;
      setLoading(false);
      setOpen(false);
    } else {
      busy.current = false;
      setOpen(false);
    }
  };
  // Cancel, Esc, a click outside or on the trigger; while onConfirm is pending the bubble stays open
  const cancel = (e?: PopconfirmClickEvent) => {
    if (busy.current) return;
    onCancel?.(e);
    setOpen(false);
  };
  const onTriggerOpenChange = (next: boolean) => (next ? setOpen(true) : cancel());

  return (
    <FloatingTrigger
      trigger="click"
      placement={placement}
      open={open}
      onOpenChange={onTriggerOpenChange}
      disabled={disabled}
      role="alertdialog"
      zIndex={POPCONFIRM_Z_INDEX}
      autoFocusPanel
      focusFallback={returnFocus ?? true}
      arrow={arrow}
      contentClassName={POPOVER_PARTS.box}
      popup={
        <div ref={bodyRef} {...slot('body', POPCONFIRM_PARTS.body)}>
          <div className={POPCONFIRM_PARTS.row}>
            {icon && (
              <span
                aria-hidden="true"
                {...slot('icon', popconfirmIconClass(danger))}
              >
                {icon}
              </span>
            )}
            <div className={POPCONFIRM_PARTS.text}>
              {title && (
                <div id={titleId} {...slot('title', POPCONFIRM_PARTS.title)}>
                  {title}
                </div>
              )}
              {description && (
                <div id={descriptionId} {...slot('description', POPCONFIRM_PARTS.description)}>
                  {description}
                </div>
              )}
            </div>
          </div>
          <div role="alert" className={POPCONFIRM_PARTS.error}>
            {error}
          </div>
          <div {...slot('buttons', POPCONFIRM_PARTS.buttons)}>
            {showCancel && (
              <Button size="small" {...cancelButtonProps} onClick={(e) => cancel(e)}>
                {cancelText}
              </Button>
            )}
            <Button size="small" type={okType} data-popconfirm-ok="" {...okButtonProps} loading={loading || okButtonProps?.loading} onClick={confirm}>
              {okText}
            </Button>
          </div>
        </div>
      }
      {...bubbleProps(slot, POPCONFIRM_PARTS.root, POPOVER_PARTS.arrow, {
        // named by the title, described by the description (an own aria-label / aria-describedby wins)
        ...(title && !rest['aria-label'] ? { 'aria-labelledby': titleId } : {}),
        ...(description ? { 'aria-describedby': descriptionId } : {}),
        ...rest,
      })}
    >
      {children}
    </FloatingTrigger>
  );
}
