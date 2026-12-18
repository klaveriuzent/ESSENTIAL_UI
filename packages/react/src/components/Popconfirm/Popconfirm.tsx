import { useState } from 'react';
import { CircleAlert } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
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
  /** Cancel clicked */
  onCancel?: (e: PopconfirmClickEvent) => void;
  /** OK button text. @default 'OK' */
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
  /** The element that opens the bubble */
  children?: ReactNode;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert };

const DEFAULT_LOCALE = { okText: 'OK', cancelText: 'Cancel' };

/**
 * Small confirmation bubble next to a button. Opens on click.
 *
 * @param {React.ReactNode} title
 * @param {React.ReactNode} description
 * @param {(e) => void | Promise} onConfirm   a returned Promise shows a spinner on OK until it settles
 * @param {(e) => void} onCancel
 * @param {React.ReactNode} okText / cancelText
 * @param {'primary'|'default'|'dashed'|'text'|'link'} okType
 * @param {object} okButtonProps / cancelButtonProps
 * @param {React.ReactNode} icon       shown in a tinted square (red when the OK button is danger)
 * @param {boolean} showCancel
 * @param {string} placement              default 'top'
 * @param {boolean} open / onOpenChange   controlled
 * @param {boolean} disabled              clicking the child does nothing
 * @param {boolean} arrow                 default true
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
  const { CircleAlert } = useIcons(ICONS);
  const icon = iconProp === undefined ? <CircleAlert /> : iconProp;
  const locale = useComponentLocale('Popconfirm', DEFAULT_LOCALE, localeProp);
  const okText = okTextProp ?? locale.okText;
  const cancelText = cancelTextProp ?? locale.cancelText;
  const [innerOpen, setInnerOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const open = openProp ?? innerOpen;

  const setOpen = (next: boolean) => {
    if (openProp === undefined) setInnerOpen(next);
    onOpenChange?.(next);
  };

  const confirm = async (e: PopconfirmClickEvent) => {
    const result = onConfirm?.(e) as PromiseLike<unknown> | undefined;
    if (result && typeof result.then === 'function') {
      setLoading(true);
      try {
        await result;
        setOpen(false);
      } catch {
        // a rejected promise keeps the bubble open
      } finally {
        setLoading(false);
      }
    } else {
      setOpen(false);
    }
  };
  const cancel = (e: PopconfirmClickEvent) => {
    onCancel?.(e);
    setOpen(false);
  };

  return (
    <FloatingTrigger
      trigger="click"
      placement={placement}
      open={open}
      onOpenChange={setOpen}
      disabled={disabled}
      role="alertdialog"
      zIndex={POPCONFIRM_Z_INDEX}
      autoFocusPanel
      arrow={arrow}
      contentClassName={POPOVER_PARTS.box}
      popup={
        <div {...slot('body', POPCONFIRM_PARTS.body)}>
          <div className={POPCONFIRM_PARTS.row}>
            {icon && (
              <span
                aria-hidden="true"
                {...slot('icon', popconfirmIconClass(!!okButtonProps?.danger))}
              >
                {icon}
              </span>
            )}
            <div className={POPCONFIRM_PARTS.text}>
              {title && <div {...slot('title', POPCONFIRM_PARTS.title)}>{title}</div>}
              {description && <div {...slot('description', POPCONFIRM_PARTS.description)}>{description}</div>}
            </div>
          </div>
          <div {...slot('buttons', POPCONFIRM_PARTS.buttons)}>
            {showCancel && (
              <Button size="small" {...cancelButtonProps} onClick={cancel}>
                {cancelText}
              </Button>
            )}
            <Button size="small" type={okType} loading={loading} {...okButtonProps} onClick={confirm}>
              {okText}
            </Button>
          </div>
        </div>
      }
      {...bubbleProps(slot, POPCONFIRM_PARTS.root, POPOVER_PARTS.arrow, rest)}
    >
      {children}
    </FloatingTrigger>
  );
}
