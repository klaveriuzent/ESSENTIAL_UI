import { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { createRoot } from 'react-dom/client';
import { CircleAlert, CircleCheck, CircleX, Info, X } from '../../lib/icons.tsx';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { CONFIRM_ICONS, CONFIRM_WIDTH, MODAL_CLOSE_ICON, MODAL_DURATION, MODAL_Z_INDEX, confirmLook, modalLook } from '@klaveriuzent/essential-ui-core/recipes/modal.js';
import { useEntered, useOverlay, usePresence } from '../../lib/overlay.ts';
import { dirtyCloseAction, failureText, focusElement, focusFirstField } from '@klaveriuzent/essential-ui-core/Modal/dialog.js';
import type { ModalCancelTrigger } from '@klaveriuzent/essential-ui-core/Modal/dialog.js';
import { getDetachedModalLocale } from './detached.ts';
import Button from '../Button/Button.tsx';
import { ConfigContext, useComponentLocale } from '../ConfigProvider/context.ts';
import { getDetachedIcons, useIcons } from '../ConfigProvider/icons.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp, ConfigValue } from '../ConfigProvider/context.ts';
import type { ButtonProps, ButtonType } from '../Button/Button.tsx';
import type { ConfirmType } from '@klaveriuzent/essential-ui-core/recipes/modal.js';
import type { ComponentType, CSSProperties, HTMLAttributes, MouseEvent, ReactElement, ReactNode } from 'react';

export type { ConfirmType, ModalCancelTrigger };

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
  /** Cancel, ×, outside click, or Esc; `trigger` says which one ('cancel' | 'close' | 'mask' | 'escape') */
  onCancel?: (e: ModalCancelEvent, trigger: ModalCancelTrigger) => void;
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
  /**
   * The content holds unsaved changes (e.g. an edited form): a click outside does not close it, and
   * Cancel, × and Esc first ask "Discard changes?"; onCancel runs only when the person discards. @default false
   */
  dirty?: boolean;
  /**
   * Where focus goes when it opens: 'auto' the first field of the content (an autofocus field keeps it;
   * a select or date picker as the first field leaves focus on the dialog), 'panel' the dialog itself,
   * or a function that returns the element. @default 'auto'
   */
  initialFocus?: 'auto' | 'panel' | (() => HTMLElement | null | undefined);
  /** Below the sm breakpoint (phones, 200% zoom) the panel fills the screen, with the header and footer kept in view. @default true */
  fullScreenOnMobile?: boolean;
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
  onCancel: (e: MouseEvent<HTMLElement>) => void;
  okText: ReactNode;
  cancelText: ReactNode;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert, CircleCheck, CircleX, Info, X };

const DEFAULT_LOCALE = {
  okText: 'OK',
  cancelText: 'Cancel',
  close: 'Close',
  discardTitle: 'Discard changes?',
  discardContent: 'The changes you made will be lost.',
  discardOk: 'Discard changes',
  discardCancel: 'Keep editing',
  failed: 'Something went wrong. Please try again.',
  busy: 'Still working. Please wait.',
};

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
 * @param {(e, trigger) => void} onCancel  Cancel button, the × button, the mask, and Esc
 *                                         (trigger: 'cancel' | 'close' | 'mask' | 'escape')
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
 * @param {boolean} dirty                  unsaved changes: a click outside does nothing, Cancel / × / Esc
 *                                         ask "Discard changes?" before onCancel runs
 * @param {'auto'|'panel'|Function} initialFocus   focus on open: the first field (auto), the panel,
 *                                         or the element a function returns
 * @param {boolean} fullScreenOnMobile     fills the screen below the sm breakpoint (default true)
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
  dirty = false,
  initialFocus = 'auto',
  fullScreenOnMobile = true,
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
  const bodyRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const discardId = useId();
  const everOpened = useRef(false);
  const prevMounted = useRef(mounted);
  // "Discard changes?" shown, and the close request it waits for
  const [asking, setAsking] = useState(false);
  const pendingCancel = useRef<{ e: ModalCancelEvent; trigger: ModalCancelTrigger } | null>(null);
  const discarded = useRef<{ e: ModalCancelEvent; trigger: ModalCancelTrigger } | null>(null);

  // every close request without OK: with unsaved changes a mask click does nothing and the rest ask first
  const requestCancel = (e: ModalCancelEvent, trigger: ModalCancelTrigger) => {
    const action = dirtyCloseAction(dirty, trigger);
    if (action === 'ignore') return;
    if (action === 'ask') {
      if (asking) return;
      pendingCancel.current = { e, trigger };
      setAsking(true);
      return;
    }
    onCancel?.(e, trigger);
  };
  useOverlay(open, { onEscape: (e) => requestCancel(e, 'escape'), keyboard, panelRef });

  // focus on open, after useOverlay has put it on the panel
  const initialFocusRef = useRef(initialFocus);
  initialFocusRef.current = initialFocus;
  useEffect(() => {
    if (!open) return;
    const target = initialFocusRef.current;
    if (target === 'panel') return;
    if (typeof target === 'function') focusElement(target());
    else focusFirstField(bodyRef.current);
  }, [open]);

  // the question closed with "Discard changes": onCancel runs now, once the question has let go of
  // the focus, so focus goes back to the opener and not into the closing dialog
  useEffect(() => {
    if (asking || !discarded.current) return;
    const { e, trigger } = discarded.current;
    discarded.current = null;
    onCancel?.(e, trigger);
  }, [asking]); // eslint-disable-line react-hooks/exhaustive-deps
  // closed from outside while asking: the question goes too
  useEffect(() => {
    if (!open && asking) setAsking(false);
  }, [open, asking]);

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
  const footerValue: FooterValue = { okType, confirmLoading, okButtonProps, cancelButtonProps, onOk, onCancel: (e) => requestCancel(e, 'cancel'), okText, cancelText };
  const defaultFooter = (
    <>
      <CancelBtn />
      <OkBtn />
    </>
  );
  const footerNode = typeof footer === 'function' ? footer(defaultFooter, { OkBtn, CancelBtn }) : footer === undefined ? defaultFooter : footer;
  const noFooter = footerNode === null || footerNode === false;
  const look = modalLook({ visible: entered, centered, variant, hasTitle: !!title, showClose, noFooter, width, fullScreenOnMobile });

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
          onClick={(e) => requestCancel(e, 'close')}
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
      <div ref={bodyRef} {...slot('body', look.body)}>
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
    // closing (animating out) or closed: out of the accessibility tree and not focusable, even when
    // no CSS is loaded (the hidden attribute, not only the class)
    <div
      className={cx(!mounted && 'hidden')}
      hidden={!mounted || undefined}
      inert={!open || undefined}
      aria-hidden={!open || undefined}
      style={{ position: 'fixed', inset: 0, zIndex }}
    >
      <div
        aria-hidden="true"
        {...slot('mask', look.mask)}
      />
      <div
        {...slot('wrapper', look.wrapper)}
        onMouseDown={(e) => {
          // a press on the wrapper's own scrollbar is not a click on the mask
          const onScrollbar = e.nativeEvent.offsetX >= e.currentTarget.clientWidth;
          if (maskClosable && e.target === e.currentTarget && !onScrollbar) requestCancel(e, 'mask');
        }}
      >
        {modalRender ? modalRender(panel) : panel}
      </div>
      {(dirty || asking) && (
        <Modal
          open={open && asking}
          role="alertdialog"
          title={locale.discardTitle}
          width={CONFIRM_WIDTH}
          closable={false}
          maskClosable={false}
          fullScreenOnMobile={false}
          zIndex={zIndex + 1}
          id={discardId}
          // the safe choice first: "Keep editing" (the first footer button)
          initialFocus={() => document.getElementById(discardId)?.querySelector<HTMLElement>('[data-slot="modal-footer"] button')}
          okText={locale.discardOk}
          cancelText={locale.discardCancel}
          okButtonProps={{ danger: true }}
          onOk={() => {
            discarded.current = pendingCancel.current;
            pendingCancel.current = null;
            setAsking(false);
          }}
          onCancel={() => {
            pendingCancel.current = null;
            setAsking(false);
          }}
          locale={localeProp}
        >
          {locale.discardContent}
        </Modal>
      )}
    </div>,
    document.body
  );
}

// ---- Modal.confirm / info / success / warning / error -----------------------------------------

function ConfirmDialog({ config, open, close }: { config: ModalFuncConfig & { type: ModalFuncType }; open: boolean; close: () => void }) {
  const [loading, setLoading] = useState(false);
  // the failure of the last OK (role="alert") and the "still working" hint (role="status")
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const icons = useIcons(ICONS);
  const locale = useComponentLocale('Modal', DEFAULT_LOCALE);
  const { type, title, content, icon, okText = locale.okText, cancelText = locale.cancelText, okType, okButtonProps, onOk, onCancel, width = CONFIRM_WIDTH, variant } = config;
  const look = confirmLook({ type, variant, hasContent: !!content });
  const withCancel = type === 'confirm' || config.okCancel;
  const TypeIcon = icons[CONFIRM_ICONS[type]];
  const typeIcon = icon ?? (TypeIcon && <TypeIcon />);
  const titleId = useId();
  const contentId = useId();
  const rowRef = useRef<HTMLDivElement>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const dialogEl = () => rowRef.current?.closest<HTMLElement>('[role="alertdialog"]');

  // set at once (state lags a render), so OK pressed again while onOk is pending runs nothing
  const busy = useRef(false);
  const ok = async () => {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    let result: PromiseLike<unknown> | undefined;
    try {
      result = onOk?.() as PromiseLike<unknown> | undefined;
    } catch (err) {
      busy.current = false;
      setError(failureText(err, locale.failed));
      return;
    }
    if (result && typeof result.then === 'function') {
      setLoading(true);
      try {
        await result;
        if (alive.current) setNotice(null);
        close();
      } catch (err) {
        busy.current = false;
        if (!alive.current) return;
        // a rejected promise keeps the dialog open and says why, inside the dialog
        setLoading(false);
        setNotice(null);
        setError(failureText(err, locale.failed));
        const dialog = dialogEl();
        if (dialog && !dialog.contains(document.activeElement)) dialog.focus({ preventScroll: true });
      }
    } else {
      close();
    }
  };
  // Cancel and Esc never run onOk; while onOk is pending they say so instead of closing
  const cancel = () => {
    if (busy.current) {
      setNotice(locale.busy);
      return;
    }
    onCancel?.();
    close();
  };

  return (
    <Modal
      open={open}
      role="alertdialog"
      aria-labelledby={title ? titleId : undefined}
      aria-describedby={content ? contentId : undefined}
      width={width}
      closable={false}
      maskClosable={false}
      fullScreenOnMobile={false}
      // the safe choice first: Cancel when there is one, else OK
      initialFocus={() => dialogEl()?.querySelector<HTMLElement>('[data-slot="modal-footer"] button')}
      footer={
        <>
          {withCancel && <Button onClick={cancel}>{cancelText}</Button>}
          <Button type={okType ?? 'primary'} danger={config.okButtonDanger} loading={loading} {...okButtonProps} onClick={ok}>
            {okText}
          </Button>
        </>
      }
      onCancel={cancel}
      afterClose={config.afterClose}
      variant={variant}
      className={config.className}
      style={config.style}
      classNames={config.classNames}
      styles={config.styles}
      destroyOnHidden
    >
      <div ref={rowRef} className={look.row}>
        <span aria-hidden={look.iconHidden ? 'true' : undefined} className={look.icon}>
          {typeIcon}
        </span>
        <div className={look.text}>
          {title && (
            <div id={titleId} className={look.title}>
              {title}
            </div>
          )}
          <div id={contentId} className={look.content}>
            {content}
          </div>
          <div role="alert" className={look.error}>
            {error}
          </div>
          <div role="status" className={look.notice}>
            {notice}
          </div>
        </div>
      </div>
    </Modal>
  );
}

// the Modal texts a ConfigProvider handed over, as a locale the detached root reads
const detachedLocale = (): ConfigValue['locale'] => {
  const texts = getDetachedModalLocale();
  return texts ? ({ Modal: texts } as ConfigValue['locale']) : undefined;
};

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
      <ConfigContext.Provider value={{ icons: getDetachedIcons() ?? undefined, locale: detachedLocale() }}>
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
