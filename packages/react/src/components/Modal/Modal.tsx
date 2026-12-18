import { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { createRoot } from 'react-dom/client';
import { CircleAlert, CircleCheck, CircleX, Info, X } from '../../lib/icons.tsx';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { CONFIRM_ICONS, CONFIRM_WIDTH, MODAL_CLOSE_ICON, MODAL_DURATION, MODAL_Z_INDEX, confirmLook, modalLook } from '@klaveriuzent/essential-ui-core/recipes/modal.js';
import { useEntered, useOverlay, usePresence } from '../../lib/overlay.ts';
import Button from '../Button/Button.tsx';
import { ConfigContext, useComponentLocale } from '../ConfigProvider/context.ts';
import { getDetachedIcons, useIcons } from '../ConfigProvider/icons.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ButtonProps, ButtonType } from '../Button/Button.tsx';
import type { ConfirmType } from '@klaveriuzent/essential-ui-core/recipes/modal.js';
import type { ComponentType, CSSProperties, HTMLAttributes, MouseEvent, ReactElement, ReactNode } from 'react';

export type { ConfirmType };

/** Look of a Modal: sectioned (title row with a line under it, buttons in a grey footer band) or classic (one plain panel). */
export type ModalVariant = 'sectioned' | 'classic';

/** Parts of a Modal (classNames / styles keys; data-slot="modal-<part>", the panel "modal"). */
export type ModalPart = 'root' | 'mask' | 'wrapper' | 'header' | 'title' | 'close' | 'body' | 'footer';

/** What closed the modal: a click (Cancel, ×, the mask) or the Esc key. */
export type ModalCancelEvent = MouseEvent<HTMLElement> | KeyboardEvent;

/** The default buttons handed to a footer render function. */
export interface ModalFooterExtra {
  /** The OK button, with the modal's okText / okType / okButtonProps / onOk */
  OkBtn: ComponentType;
  /** The Cancel button, with the modal's cancelText / cancelButtonProps / onCancel */
  CancelBtn: ComponentType;
}

/** A footer render function: gets the default buttons as one node and as components. */
export type ModalFooterRender = (originNode: ReactNode, extra: ModalFooterExtra) => ReactNode;

export interface ModalProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'className' | 'style' | 'children'>, PartProps<ModalPart> {
  /** Show the modal. @default false */
  open?: boolean;
  /** Title */
  title?: ReactNode;
  /** OK button clicked */
  onOk?: (e: MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => void;
  /** Cancel, ×, outside click, or Esc */
  onCancel?: (e: ModalCancelEvent) => void;
  /** OK button text. @default 'OK' */
  okText?: ReactNode;
  /** Cancel button text. @default 'Cancel' */
  cancelText?: ReactNode;
  /** OK button type. @default 'primary' */
  okType?: ButtonType;
  /** Spinner on the OK button. @default false */
  confirmLoading?: boolean;
  /** Custom footer; null hides it. Can also be a function that gets the built-in buttons, as one node (originNode) and as components (OkBtn, CancelBtn), to rearrange or extend them */
  footer?: ReactNode | ModalFooterRender;
  /** Width. @default 520 */
  width?: number | string;
  /** Vertically centered. @default false */
  centered?: boolean;
  /** Show the × button. @default true */
  closable?: boolean;
  /** Replaces the × icon; false or null hides the button */
  closeIcon?: ReactNode;
  /** Clicking outside closes it. @default true */
  maskClosable?: boolean;
  /** Esc closes it. @default true */
  keyboard?: boolean;
  /** Unmount content when closed (destroyOnClose works too). @default false */
  destroyOnHidden?: boolean;
  /** Old name of destroyOnHidden */
  destroyOnClose?: boolean;
  /** Extra props of the OK button */
  okButtonProps?: ButtonProps;
  /** Extra props of the Cancel button */
  cancelButtonProps?: ButtonProps;
  /** After the close animation */
  afterClose?: () => void;
  /** Wraps the dialog panel, e.g. to make it draggable */
  modalRender?: (node: ReactElement) => ReactNode;
  /** Stacking order. @default 1000 */
  zIndex?: number;
  /** sectioned: a title row with a line under it and the buttons in a grey footer band; classic: one plain white panel. @default 'sectioned' */
  variant?: ModalVariant;
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'Modal'>;
  /** Dialog content */
  children?: ReactNode;
}

/** Type of a Modal.confirm / info / success / warning / error dialog. */
export type ModalFuncType = ConfirmType;

/** Modal.confirm / info / success / warning / error (config). */
export interface ModalFuncConfig extends PartProps<ModalPart> {
  /** Title */
  title?: ReactNode;
  /** Content */
  content?: ReactNode;
  /** If it returns a Promise, OK spins until it settles */
  onOk?: () => void | PromiseLike<unknown>;
  /** Cancel button (confirm only) */
  onCancel?: () => void;
  /** OK button text. @default 'OK' */
  okText?: ReactNode;
  /** Cancel button text. @default 'Cancel' */
  cancelText?: ReactNode;
  /** OK button type. @default 'primary' */
  okType?: ButtonType;
  /** Extra props of the OK button */
  okButtonProps?: ButtonProps;
  /** Red OK button. @default false */
  okButtonDanger?: boolean;
  /** Show a Cancel button also on info / success / warning / error. @default false */
  okCancel?: boolean;
  /** Replace the icon (shown in a tinted square) */
  icon?: ReactNode;
  /** Width. @default 416 */
  width?: number | string;
  /** Same as Modal. @default 'sectioned' */
  variant?: ModalVariant;
  /** After the close animation */
  afterClose?: () => void;
  /** Same as Modal (ConfigProvider presets do not apply here, since the dialog is created outside the app) */
  className?: string;
  /** Same as Modal (ConfigProvider presets do not apply here, since the dialog is created outside the app) */
  style?: CSSProperties;
}

/** Other name of ModalFuncConfig. */
export type ModalFuncProps = ModalFuncConfig;

/** What Modal.confirm() and the others return. */
export interface ModalRef {
  /** Closes the dialog */
  destroy: () => void;
  /** Changes its config; a function gets the current config */
  update: (next: ModalFuncConfig | ((current: ModalFuncConfig) => ModalFuncConfig)) => void;
}

/** The value of the footer context read by OkBtn / CancelBtn. */
interface FooterValue {
  okType: ButtonType;
  confirmLoading: boolean;
  okButtonProps: ButtonProps | undefined;
  cancelButtonProps: ButtonProps | undefined;
  onOk: ModalProps['onOk'];
  onCancel: ModalProps['onCancel'];
  okText: ReactNode;
  cancelText: ReactNode;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert, CircleCheck, CircleX, Info, X };

const DEFAULT_LOCALE = { okText: 'OK', cancelText: 'Cancel', close: 'Close' };

// The default OK / Cancel buttons, handed to a footer render function as components. They read the
// modal's current button props from this context, so they keep the same identity between renders.
const FooterContext = createContext<FooterValue | null>(null);
function OkBtn() {
  const f = useContext(FooterContext) as FooterValue; // always rendered inside the footer's provider
  return (
    <Button type={f.okType} loading={f.confirmLoading} {...f.okButtonProps} onClick={f.onOk}>
      {f.okText}
    </Button>
  );
}
function CancelBtn() {
  const f = useContext(FooterContext) as FooterValue; // always rendered inside the footer's provider
  return (
    <Button {...f.cancelButtonProps} onClick={f.onCancel}>
      {f.cancelText}
    </Button>
  );
}

/**
 * Dialog window.
 *
 * @param {boolean} open
 * @param {React.ReactNode} title
 * @param {(e) => void} onOk               OK button
 * @param {(e) => void} onCancel           Cancel button, the × button, the mask, and Esc
 * @param {React.ReactNode} okText
 * @param {React.ReactNode} cancelText
 * @param {'primary'|'default'|'dashed'|'text'|'link'} okType
 * @param {boolean} confirmLoading         spinner on the OK button
 * @param {React.ReactNode|null|Function} footer   custom footer; null hides it; a function
 *                                         (originNode, { OkBtn, CancelBtn }) => node gets the default
 *                                         buttons, as one node and as components, to rearrange or extend
 * @param {number|string} width
 * @param {boolean} centered               vertically centered
 * @param {boolean} closable               show the × button
 * @param {React.ReactNode|false} closeIcon   replaces the × icon; false / null hides the button
 * @param {boolean} maskClosable           clicking outside closes
 * @param {boolean} keyboard               Esc closes
 * @param {boolean} destroyOnHidden        unmount the content when closed (destroyOnClose also works)
 * @param {object} okButtonProps / cancelButtonProps   extra Button props
 * @param {() => void} afterClose          after the close animation
 * @param {(node) => React.ReactNode} modalRender   wraps the dialog panel (e.g. to make it draggable)
 * @param {'sectioned'|'classic'} variant  sectioned (default): title row with a line under it and the
 *                                         buttons in a grey footer band; classic: one plain white panel
 * @param {string} className / style       on the dialog panel (role="dialog"); id, aria-*, data-* too
 * @param {object} classNames / styles     class / style per part: root (the dialog panel), mask, wrapper
 *                                         (the scroll box around the panel), header, title, close, body,
 *                                         footer (parts carry data-slot="modal-<part>", the panel "modal")
 * Defaults for every Modal can come from <ConfigProvider components={{ Modal: {...} }}>.
 */
function Modal(props: ModalProps) {
  const {
  locale: localeProp,
  open = false,
  title,
  onOk,
  onCancel,
  okText: okTextProp,
  cancelText: cancelTextProp,
  okType = 'primary',
  confirmLoading = false,
  footer,
  width = 520,
  centered = false,
  closable = true,
  closeIcon,
  maskClosable = true,
  keyboard = true,
  destroyOnHidden,
  destroyOnClose,
  okButtonProps,
  cancelButtonProps,
  afterClose,
  modalRender,
  zIndex = MODAL_Z_INDEX,
  variant = 'sectioned',
  className,
  style,
  classNames,
  styles,
  children,
  ...rest // id, aria-*, data-* reach the dialog panel
  } = useComponentProps('Modal', props);
  const slot = slots('modal', { className, style, classNames, styles });
  const locale = useComponentLocale('Modal', DEFAULT_LOCALE, localeProp);
  const { X } = useIcons(ICONS);
  const okText = okTextProp ?? locale.okText;
  const cancelText = cancelTextProp ?? locale.cancelText;
  const { mounted } = usePresence(open, MODAL_DURATION);
  // opening: hidden look on the first frame, then rise in, so the animation plays
  const entered = useEntered(open);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const everOpened = useRef(false);
  const prevMounted = useRef(mounted);
  useOverlay(open, { onEscape: onCancel, keyboard, panelRef });

  // afterClose fires once the close animation has finished.
  useEffect(() => {
    if (prevMounted.current && !mounted) afterClose?.();
    prevMounted.current = mounted;
  }, [mounted]); // eslint-disable-line react-hooks/exhaustive-deps

  if (mounted) everOpened.current = true;
  // Keep the content between openings unless asked to destroy it .
  const keepAlive = !(destroyOnHidden ?? destroyOnClose) && everOpened.current;
  if ((!mounted && !keepAlive) || typeof document === 'undefined') return null; // server render: portal needs document.body

  const showClose = closable && closeIcon !== false && closeIcon !== null;
  const footerValue: FooterValue = { okType, confirmLoading, okButtonProps, cancelButtonProps, onOk, onCancel, okText, cancelText };
  const defaultFooter = (
    <>
      <CancelBtn />
      <OkBtn />
    </>
  );
  const footerNode = typeof footer === 'function' ? footer(defaultFooter, { OkBtn, CancelBtn }) : footer === undefined ? defaultFooter : footer;
  const noFooter = footerNode === null || footerNode === false;
  const look = modalLook({ visible: entered, centered, variant, hasTitle: !!title, showClose, noFooter, width });

  const panel = (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      tabIndex={-1}
      {...rest}
      {...slot('root', look.root, look.rootStyle)}
    >
      {showClose && (
        <button
          type="button"
          aria-label={locale.close}
          onClick={onCancel}
          {...slot('close', look.close)}
        >
          {closeIcon === undefined || closeIcon === true ? <X className={MODAL_CLOSE_ICON} /> : closeIcon}
        </button>
      )}
      {title && (
        <div {...slot('header', look.header)}>
          <div id={titleId} {...slot('title', look.title)}>
            {title}
          </div>
        </div>
      )}
      <div {...slot('body', look.body)}>
        {children}
      </div>
      {!noFooter && (
        <div {...slot('footer', look.footer)}>
          <FooterContext.Provider value={footerValue}>{footerNode}</FooterContext.Provider>
        </div>
      )}
    </div>
  );

  return createPortal(
    <div className={cx(!mounted && 'hidden')} style={{ position: 'fixed', inset: 0, zIndex }}>
      <div
        aria-hidden="true"
        {...slot('mask', look.mask)}
      />
      <div
        {...slot('wrapper', look.wrapper)}
        onMouseDown={(e) => {
          // a press on the wrapper's own scrollbar is not a click on the mask
          const onScrollbar = e.nativeEvent.offsetX >= e.currentTarget.clientWidth;
          if (maskClosable && e.target === e.currentTarget && !onScrollbar) onCancel?.(e);
        }}
      >
        {modalRender ? modalRender(panel) : panel}
      </div>
    </div>,
    document.body
  );
}

// ---- Modal.confirm / info / success / warning / error -----------------------------------------

function ConfirmDialog({ config, open, close }: { config: ModalFuncConfig & { type: ModalFuncType }; open: boolean; close: () => void }) {
  const [loading, setLoading] = useState(false);
  const icons = useIcons(ICONS);
  const { type, title, content, icon, okText = 'OK', cancelText = 'Cancel', okType, okButtonProps, onOk, onCancel, width = CONFIRM_WIDTH, variant } = config;
  const look = confirmLook({ type, variant, hasContent: !!content });
  const withCancel = type === 'confirm' || config.okCancel;
  const TypeIcon = icons[CONFIRM_ICONS[type]];
  const typeIcon = icon ?? (TypeIcon && <TypeIcon />);

  // set at once (state lags a render), so OK pressed again while onOk is pending runs nothing (and Esc waits)
  const busy = useRef(false);
  const ok = async () => {
    if (busy.current) return;
    busy.current = true;
    const result = onOk?.() as PromiseLike<unknown> | undefined;
    if (result && typeof result.then === 'function') {
      setLoading(true);
      try {
        await result;
        close();
      } catch {
        busy.current = false;
        setLoading(false); // a rejected promise keeps the dialog open
      }
    } else {
      close();
    }
  };
  const cancel = () => {
    onCancel?.();
    close();
  };

  return (
    <Modal
      open={open}
      width={width}
      closable={false}
      maskClosable={false}
      footer={
        <>
          {withCancel && <Button onClick={cancel}>{cancelText}</Button>}
          <Button type={okType ?? 'primary'} danger={config.okButtonDanger} loading={loading} {...okButtonProps} onClick={ok}>
            {okText}
          </Button>
        </>
      }
      // Esc only closes (as Cancel; never runs onOk), and waits while onOk is pending
      onCancel={() => {
        if (!busy.current) cancel();
      }}
      afterClose={config.afterClose}
      variant={variant}
      className={config.className}
      style={config.style}
      classNames={config.classNames}
      styles={config.styles}
      destroyOnHidden
    >
      <div className={look.row}>
        <span aria-hidden={look.iconHidden ? 'true' : undefined} className={look.icon}>
          {typeIcon}
        </span>
        <div className={look.text}>
          {title && <div className={look.title}>{title}</div>}
          <div className={look.content}>{content}</div>
        </div>
      </div>
    </Modal>
  );
}

/** Opens a dialog without JSX. Returns { destroy, update }. */
function openStatic(type: ModalFuncType, config: ModalFuncConfig): ModalRef {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  let current: ModalFuncConfig & { type: ModalFuncType } = { ...config, type };
  let open = true;

  const render = () =>
    root.render(
      // its own root, outside any ConfigProvider: carry the app's icon replacements over
      <ConfigContext.Provider value={{ icons: getDetachedIcons() ?? undefined }}>
        <ConfirmDialog config={{ ...current, afterClose: cleanup }} open={open} close={close} />
      </ConfigContext.Provider>
    );
  function close() {
    open = false;
    render();
  }
  function cleanup() {
    current.afterClose?.();
    setTimeout(() => {
      root.unmount();
      host.remove();
    });
  }
  render();

  return {
    destroy: close,
    update: (next: ModalFuncConfig | ((current: ModalFuncConfig) => ModalFuncConfig)) => {
      current = { ...current, ...(typeof next === 'function' ? next(current) : next) };
      render();
    },
  };
}

Modal.confirm = (config: ModalFuncConfig): ModalRef => openStatic('confirm', config);
Modal.info = (config: ModalFuncConfig): ModalRef => openStatic('info', config);
Modal.success = (config: ModalFuncConfig): ModalRef => openStatic('success', config);
Modal.warning = (config: ModalFuncConfig): ModalRef => openStatic('warning', config);
Modal.error = (config: ModalFuncConfig): ModalRef => openStatic('error', config);

export default Modal;
