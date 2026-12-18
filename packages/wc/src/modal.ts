/*
 * <eui-modal>: the Modal component as a custom element.
 *   <eui-modal open title="Approve request" ok-text="Approve">
 *     Approve purchase request PR-0012 for office chairs?
 *   </eui-modal>
 *   <eui-modal id="edit" variant="classic" width="640">
 *     <span slot="title">Edit vendor</span>
 *     ...form fields...
 *     <div slot="footer"><eui-button>Close</eui-button></div>
 *   </eui-modal>
 *
 * The overlay (mask, scroll wrapper and dialog panel) renders into <body> (data-eui-overlay); the
 * element's children move into it (default slot = body, slot="title", slot="footer",
 * slot="close-icon"), and frameworks can keep rendering into the element as usual. Note that content
 * inside an open modal is no longer inside a surrounding <form>: give fields a `form` attribute or
 * put the <form> inside the modal.
 *
 * Props (attribute / property): open, title (consumed attribute or slot="title"), ok-text,
 * cancel-text, ok-type, confirm-loading, footer (text; "null" or "false" hides it; slot="footer"
 * replaces it), width, centered, closable, close-icon (a built-in icon name, or "false" to hide the
 * button; slot="close-icon" for any content), mask, mask-closable, keyboard (Esc), z-index, variant
 * ('sectioned' default, 'classic'), destroy-on-hidden / destroy-on-close, ok-button-props /
 * cancel-button-props (JSON: props of the default <eui-button>s), locale (JSON), class-names / styles
 * per part.
 *
 * Parts: root (the dialog panel, role="dialog"), mask, wrapper, header, title, close, body, footer
 * (data-slot="modal", "modal-mask", ...). The host's class / style go to the panel.
 *
 * Events (unlike React, where the app closes the modal itself, the element closes on its own unless
 * a listener calls preventDefault()):
 *   ok          the OK button. Cancelable. detail: { originalEvent, waitUntil(promise) }: waitUntil
 *               shows the spinner on OK and closes when the promise resolves (stays open on reject).
 *   cancel      the Cancel button, the close button, a click on the mask, Esc. Cancelable.
 *               detail: { trigger: 'cancel' | 'close' | 'mask' | 'escape', originalEvent }
 *   open-change the element opened or closed itself (show(), close(), ok, cancel). detail: { open }
 *   after-close the close animation has finished.
 * Methods: show(), close().
 *
 * Dialogs without markup, like React's Modal.confirm / info / success / warning / error:
 *   import { confirm } from '@klaveriuzent/essential-ui-wc/modal.js';   // or modal.confirm, EuiModal.confirm
 *   const dialog = confirm({ title: 'Delete draft?', content: 'PR-0012 will be removed.', onOk: () => api.delete() });
 *   dialog.update({ content: '...' }); dialog.destroy();
 * Each one adds an <eui-modal> to <body> and removes it after closing. onOk may return a promise:
 * the OK button spins until it settles, and a rejected promise keeps the dialog open.
 * destroy-on-hidden: after closing, the overlay is removed and the content waits outside the page;
 * otherwise it stays in <body>, hidden, between openings (as in React).
 */
import { CONFIRM_ICONS, CONFIRM_WIDTH, MODAL_CLOSE_ICON, MODAL_DURATION, MODAL_Z_INDEX, confirmLook, modalLook } from '@klaveriuzent/essential-ui-core/recipes/modal.js';
import { openOverlay } from '@klaveriuzent/essential-ui-core/overlay.js';
import { themeVars } from '@klaveriuzent/essential-ui-core/theme.js';
import { CircleAlert, CircleCheck, CircleX, Info, X } from '@klaveriuzent/essential-ui-core/icons.js';
import { EuiElement } from './base.ts';
import type { ElementProps, EventDefs, OpenChangeDetail, PropDefs } from './base.ts';
import type { EuiButtonProps } from './button.ts';
import type { EuiOwned } from './config.ts';
import { h, setAttrs, setStyle, svgIcon } from './dom.ts';
import type { IconShapes } from './dom.ts';
import { icon as builtInIcon } from './icons.ts';
import { place, setProps } from './portal.ts';
import './button.ts';
import modalTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Modal.js';

/** detail of the cancel event: what asked to close (Cancel, the close button, the mask, Esc) and the DOM event */
export interface ModalCancelDetail {
  trigger: 'cancel' | 'close' | 'mask' | 'escape';
  originalEvent: Event;
}
/** detail of the ok event: waitUntil(promise) keeps the dialog open, OK loading, until the promise settles */
export interface ModalOkDetail {
  originalEvent: Event;
  waitUntil(promise: unknown): void;
}

let uid = 0;

export class EuiModal extends EuiElement {
  static override part = 'modal';
  static override preset = 'Modal';
  static override defaultTexts = { Modal: modalTexts };
  static confirm = confirm;
  static info = info;
  static success = success;
  static warning = warning;
  static error = error;
  static override events = {
    ok: "import('./modal.js').ModalOkDetail",
    cancel: "import('./modal.js').ModalCancelDetail",
    'open-change': "import('./base.js').OpenChangeDetail",
    'after-close': 'null',
  } satisfies EventDefs;
  static override props = {
    open: { type: 'boolean', default: false },
    title: { type: 'string', consume: true },
    okText: { type: 'string', attribute: 'ok-text' },
    cancelText: { type: 'string', attribute: 'cancel-text' },
    okType: { type: 'string', attribute: 'ok-type', default: 'primary', tsType: "'primary' | 'default' | 'dashed' | 'text' | 'link'" },
    confirmLoading: { type: 'boolean', attribute: 'confirm-loading', default: false },
    footer: { type: 'json', tsType: 'string | null | false' },
    width: { type: 'json', default: 520, tsType: 'number | string' },
    centered: { type: 'boolean', default: false },
    closable: { type: 'boolean', default: true },
    closeIcon: { type: 'json', attribute: 'close-icon', tsType: 'string | boolean | null' },
    mask: { type: 'boolean', default: true },
    maskClosable: { type: 'boolean', attribute: 'mask-closable', default: true },
    keyboard: { type: 'boolean', default: true },
    destroyOnHidden: { type: 'boolean', attribute: 'destroy-on-hidden' },
    destroyOnClose: { type: 'boolean', attribute: 'destroy-on-close' },
    okButtonProps: { type: 'json', attribute: 'ok-button-props', tsType: "import('./button.js').EuiButtonProps" },
    cancelButtonProps: { type: 'json', attribute: 'cancel-button-props', tsType: "import('./button.js').EuiButtonProps" },
    zIndex: { type: 'number', attribute: 'z-index', default: MODAL_Z_INDEX },
    variant: { type: 'string', default: 'sectioned', tsType: "'sectioned' | 'classic'" },
    locale: { type: 'json', tsType: '{ okText?: string, cancelText?: string, close?: string }' },
  } satisfies PropDefs;

  // Props (see button.ts): declared only, define() makes the accessors. title is an HTMLElement member.
  declare open: boolean;
  declare okText: string | undefined;
  declare cancelText: string | undefined;
  declare okType: 'primary' | 'default' | 'dashed' | 'text' | 'link';
  declare confirmLoading: boolean;
  declare footer: string | null | false | undefined;
  declare width: number | string;
  declare centered: boolean;
  declare closable: boolean;
  declare closeIcon: string | boolean | null | undefined;
  declare mask: boolean;
  declare maskClosable: boolean;
  declare keyboard: boolean;
  declare destroyOnHidden: boolean | undefined;
  declare destroyOnClose: boolean | undefined;
  declare okButtonProps: EuiButtonProps | undefined;
  declare cancelButtonProps: EuiButtonProps | undefined;
  declare zIndex: number;
  declare variant: 'sectioned' | 'classic';
  declare locale: { okText?: string; cancelText?: string; close?: string } | undefined;

  // Internal state
  /** shown (the open look) */
  declare _visible: boolean;
  /** shown look applied: one frame after opening, so the enter animation plays */
  declare _entered: boolean;
  declare _enterFrame: number;
  /** in the page: open, or closing */
  declare _mounted: boolean;
  /** waiting for an ok waitUntil() promise */
  declare _busy: boolean;
  declare _release: (() => void) | null;
  declare _timer: ReturnType<typeof setTimeout> | undefined;
  declare _titleId: string;
  /** the overlay root in <body> */
  declare _root: HTMLDivElement | undefined;
  // made by _build(), with _root
  declare _mask: HTMLDivElement;
  declare _wrapper: HTMLDivElement;
  declare _panel: HTMLDivElement;
  declare _closeBtn: HTMLButtonElement;
  declare _header: HTMLDivElement;
  declare _title: HTMLDivElement;
  declare _body: HTMLDivElement;
  declare _footer: HTMLDivElement;
  declare _titleText: Text;
  declare _footerText: Text;
  declare _cancelBtn: HTMLElement;
  declare _okBtn: HTMLElement;
  /** the close icon drawn, and what it was drawn for */
  declare _closeIcon: SVGSVGElement | null | undefined;
  declare _closeKey: string | undefined;

  constructor() {
    super();
    /** shown (the open look) */
    this._visible = false;
    this._entered = false;
    this._enterFrame = 0;
    /** in the page: open, or closing */
    this._mounted = false;
    /** waiting for an ok waitUntil() promise */
    this._busy = false;
    this._release = null;
    this._timer = undefined;
    this._titleId = `eui-modal-title-${++uid}`;
  }

  override render(p: ElementProps<typeof EuiModal>): void {
    const open = !!p.open;
    const opening = open && !this._visible;
    if (opening) {
      clearTimeout(this._timer);
      this._build();
      this._visible = true;
      this._mounted = true;
      if (this._root && this._root.parentNode !== document.body) document.body.append(this._root);
      this._attachSlots();
      // first frame with the hidden look, then the shown one
      this._entered = false;
      cancelAnimationFrame(this._enterFrame);
      this._enterFrame = requestAnimationFrame(() => {
        this._enterFrame = requestAnimationFrame(() => {
          this._entered = true;
          if (this._visible && this._root?.isConnected) this._draw(this.props as ElementProps<typeof EuiModal>);
        });
      });
    } else if (!open && this._visible) {
      this._visible = false;
      this._entered = false;
      cancelAnimationFrame(this._enterFrame);
      this._release?.();
      this._release = null;
      clearTimeout(this._timer);
      this._timer = setTimeout(() => this._afterLeave(), MODAL_DURATION);
    }
    if (this._root && this._root.isConnected) this._draw(p);
    if (opening) this._release = openOverlay(() => this._panel, { onEscape: (e) => this._cancel('escape', e), keyboard: () => !!this.prop('keyboard') });
  }

  override disconnected(): void {
    clearTimeout(this._timer);
    cancelAnimationFrame(this._enterFrame);
    this._release?.();
    this._release = null;
    this._visible = false;
    this._entered = false;
    this._mounted = false;
    this._root?.remove();
    this._detachSlots();
  }

  /** Opens the modal (fires open-change). */
  show(): void {
    this._setOpen(true);
  }

  /** Closes the modal without an ok / cancel event (fires open-change). */
  close(): void {
    this._setOpen(false);
  }

  _setOpen(value: boolean): void {
    if (!!this.prop('open') === value) return;
    if (Object.prototype.hasOwnProperty.call(this._own, 'open')) this._own.open = value;
    // not toggleAttribute: it would keep an open="false" attribute when opening
    if (value) this.setAttribute('open', '');
    else this.removeAttribute('open');
    this.requestUpdate();
    this.emit('open-change', { open: value } satisfies OpenChangeDetail);
  }

  _afterLeave(): void {
    this._mounted = false;
    const p = this.props as ElementProps<typeof EuiModal>;
    if (p.destroyOnHidden ?? p.destroyOnClose) {
      this._root?.remove();
      this._detachSlots();
    } else if (this._root) {
      this._draw(p);
    }
    this.emit('after-close');
  }

  _build(): void {
    if (this._root) return;
    // no data-popup: focus inside a dialog must stay trapped (data-popup marks popups the trap lets go)
    const root = h('div', { attrs: { 'data-eui-overlay': '' } });
    (root as EuiOwned).euiOwner = this;
    this._root = root;
    this._mask = h('div', { attrs: { 'aria-hidden': 'true' } });
    this._wrapper = h('div', {
      on: {
        mousedown: (e) => {
          const me = e;
          const wrapper = this._wrapper;
          // a press on the wrapper's own scrollbar is not a click on the mask
          const onScrollbar = me.offsetX >= wrapper.clientWidth && wrapper.clientWidth > 0;
          if (this.prop('maskClosable') && me.target === wrapper && !onScrollbar) this._cancel('mask', me);
        },
      },
    });
    this._panel = h('div');
    this._closeBtn = h('button', { attrs: { type: 'button' }, on: { click: (e) => this._cancel('close', e) } });
    this._header = h('div');
    this._title = h('div', { attrs: { id: this._titleId } });
    this._header.append(this._title);
    this._body = h('div');
    this._footer = h('div');
    this._titleText = document.createTextNode('');
    this._footerText = document.createTextNode('');
    this._cancelBtn = h('eui-button', { on: { click: (e) => this._cancel('cancel', e) } });
    this._okBtn = h('eui-button', { on: { click: (e) => this._ok(e) } });
    for (const n of [root, this._mask, this._wrapper, this._panel, this._closeBtn, this._header, this._title, this._body, this._footer, this._titleText, this._footerText, this._cancelBtn, this._okBtn]) this.mark(n);
    root.append(this._mask, this._wrapper);
    this._wrapper.append(this._panel);
  }

  _attachSlots(): void {
    this.slotTarget('default', this._body);
    this.slotTarget('title', this._title);
    this.slotTarget('footer', this._footer);
    this.slotTarget('close-icon', this._closeBtn);
  }

  _detachSlots(): void {
    for (const name of ['default', 'title', 'footer', 'close-icon']) this.slotTarget(name, null);
  }

  _draw(p: ElementProps<typeof EuiModal>): void {
    const root = this._root as HTMLDivElement;
    const panel = this._panel;
    const closeBtn = this._closeBtn;
    const title = this._title;
    const footer = this._footer;
    const part = this.parts(p);
    const texts = this.texts('Modal', p.locale);

    const slottedTitle = this.hasSlotted('title');
    const hasTitle = !!p.title || slottedTitle;
    const slottedFooter = this.hasSlotted('footer');
    const textFooter = !slottedFooter && typeof p.footer === 'string' ? p.footer : null;
    const noFooter = !slottedFooter && (p.footer === null || p.footer === false);
    const showClose = !!p.closable && p.closeIcon !== false && p.closeIcon !== null;
    const look = modalLook({ visible: this._visible && this._entered, centered: p.centered, variant: p.variant, hasTitle, showClose, noFooter, width: p.width });

    // overlay root: fixed over the page, hidden between openings, with the provider's theme
    setAttrs(root, { class: this._mounted ? null : 'hidden' });
    setStyle(root, { position: 'fixed', inset: 0, zIndex: p.zIndex, ...themeVars(this.config.theme) });
    place(root, [p.mask !== false && this._mask, this._wrapper], [this._mask]);
    if (p.mask !== false) this.applyPart(this._mask, part('mask', look.mask));
    this.applyPart(this._wrapper, part('wrapper', look.wrapper));

    this.applyPart(panel, part('root', look.root, look.rootStyle));
    setAttrs(panel, { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': hasTitle ? this._titleId : null, tabindex: '-1' });
    place(panel, [showClose && closeBtn, hasTitle && this._header, this._body, !noFooter && footer], [closeBtn, this._header, footer]);

    // close button: slot="close-icon", a built-in icon name, or the × icon
    if (showClose) {
      this.applyPart(closeBtn, part('close', look.close));
      setAttrs(closeBtn, { 'aria-label': texts.close });
      const key = this.hasSlotted('close-icon') ? '' : typeof p.closeIcon === 'string' ? `name:${p.closeIcon}` : 'x';
      if (this._closeKey !== key) {
        this._closeIcon?.remove();
        this._closeIcon = key === '' ? null : key === 'x' ? svgIcon(X, { className: MODAL_CLOSE_ICON }) : builtInIcon(p.closeIcon as string, { className: MODAL_CLOSE_ICON });
        if (this._closeIcon) closeBtn.prepend(this.mark(this._closeIcon));
        this._closeKey = key;
      }
    }

    if (hasTitle) {
      this.applyPart(this._header, part('header', look.header));
      this.applyPart(title, part('title', look.title));
      setAttrs(title, { id: this._titleId });
      const text = this._titleText;
      if (!slottedTitle && p.title) {
        if (text.data !== p.title) text.data = p.title;
        if (text.parentNode !== title) title.prepend(text);
      } else text.remove();
    }

    this.applyPart(this._body, part('body', look.body));

    if (!noFooter) {
      this.applyPart(footer, part('footer', look.footer));
      const text = this._footerText;
      const cancel = this._cancelBtn;
      const ok = this._okBtn;
      if (slottedFooter) {
        place(footer, [], [text, cancel, ok]);
      } else if (textFooter !== null) {
        if (text.data !== textFooter) text.data = textFooter;
        place(footer, [text], [text, cancel, ok]);
      } else {
        setProps(cancel, { ...p.cancelButtonProps });
        setProps(ok, { type: p.okType, loading: !!p.confirmLoading || this._busy, ...p.okButtonProps });
        const cancelText = p.cancelText ?? texts.cancelText;
        const okText = p.okText ?? texts.okText;
        if (cancel.textContent !== cancelText) cancel.textContent = cancelText;
        if (ok.textContent !== okText) ok.textContent = okText;
        place(footer, [cancel, ok], [text, cancel, ok]);
      }
    }
  }

  _cancel(trigger: 'cancel' | 'close' | 'mask' | 'escape', originalEvent: Event): void {
    if (this.emit('cancel', { trigger, originalEvent } satisfies ModalCancelDetail, { cancelable: true })) this._setOpen(false);
  }

  _ok(originalEvent: Event): void {
    // (written with `as`: a plain `= null` would narrow it to null, as only waitUntil() sets it)
    let wait = null as Promise<unknown> | null;
    const detail: ModalOkDetail = {
      originalEvent,
      waitUntil: (promise: unknown) => {
        wait = Promise.resolve(promise);
      },
    };
    const go = this.emit('ok', detail, { cancelable: true });
    if (!wait) {
      if (go) this._setOpen(false);
      return;
    }
    this._busy = true;
    this.requestUpdate();
    wait.then(
      () => {
        this._busy = false;
        this.requestUpdate();
        if (go) this._setOpen(false);
      },
      () => {
        this._busy = false; // a rejected promise keeps the modal open
        this.requestUpdate();
      }
    );
  }
}

EuiModal.define('eui-modal');

// ---- confirm / info / success / warning / error --------------------------------------------------

const TYPE_ICONS: Record<string, IconShapes> = { CircleAlert, CircleCheck, CircleX, Info };

export type ModalFuncType = 'confirm' | 'info' | 'success' | 'warning' | 'error';

export interface ModalFuncConfig {
  title?: string | Node;
  content?: string | Node;
  /** a built-in icon name or any node; replaces the type's icon */
  icon?: string | Node;
  okText?: string;
  cancelText?: string;
  okType?: 'primary' | 'default' | 'dashed' | 'text' | 'link';
  okButtonDanger?: boolean;
  /** props of the OK <eui-button> */
  okButtonProps?: EuiButtonProps;
  /** also show Cancel (info / success / warning / error) */
  okCancel?: boolean;
  /** may return a promise (spinner; a rejection keeps it open) */
  onOk?: () => unknown;
  onCancel?: () => void;
  afterClose?: () => void;
  /** default 416 */
  width?: number | string;
  variant?: 'sectioned' | 'classic';
  /** Esc closes (default true) */
  keyboard?: boolean;
  /** on the dialog panel */
  className?: string;
  style?: Record<string, string | number>;
  classNames?: Record<string, string>;
  styles?: Record<string, Record<string, string | number>>;
}

export interface ModalFuncHandle {
  /** closes the dialog */
  destroy: () => void;
  update: (next: Partial<ModalFuncConfig> | ((current: ModalFuncConfig) => Partial<ModalFuncConfig>)) => void;
}

function openStatic(type: ModalFuncType, config: ModalFuncConfig = {}): ModalFuncHandle {
  const modal = document.createElement('eui-modal') as EuiModal;
  let current: ModalFuncConfig = { ...config };
  let loading = false;
  let closed = false;

  const iconBox = h('span');
  const titleEl = h('div');
  const contentEl = h('div');
  const text = h('div', {}, [titleEl, contentEl]);
  const row = h('div', {}, [iconBox, text]);
  const cancelBtn = h('eui-button', { attrs: { slot: 'footer' }, on: { click: () => cancel() } });
  const okBtn = h('eui-button', { attrs: { slot: 'footer' }, on: { click: () => ok() } });
  const nodes = (v: string | Node | null | undefined): (string | Node)[] => (v === undefined || v === null || v === '' ? [] : [v]);

  const draw = () => {
    const c = current;
    const texts = modal.texts('Modal');
    const withCancel = type === 'confirm' || !!c.okCancel;
    const look = confirmLook({ type, variant: c.variant, hasContent: !!c.content });
    row.className = look.row;
    setAttrs(iconBox, { class: look.icon, 'aria-hidden': look.iconHidden ? 'true' : null });
    const typeIcon = typeof c.icon === 'string' ? builtInIcon(c.icon) : (c.icon ?? svgIcon(TYPE_ICONS[CONFIRM_ICONS[type]]));
    iconBox.replaceChildren(...nodes(typeIcon));
    text.className = look.text;
    titleEl.className = look.title;
    titleEl.replaceChildren(...nodes(c.title));
    if (!c.title) titleEl.remove();
    else if (titleEl.parentNode !== text) text.prepend(titleEl);
    contentEl.className = look.content;
    contentEl.replaceChildren(...nodes(c.content));

    setProps(okBtn, { type: c.okType ?? 'primary', danger: !!c.okButtonDanger, loading, ...c.okButtonProps });
    const cancelText = c.cancelText ?? texts.cancelText;
    const okText = c.okText ?? texts.okText;
    if (cancelBtn.textContent !== cancelText) cancelBtn.textContent = cancelText;
    if (okBtn.textContent !== okText) okBtn.textContent = okText;
    if (withCancel && !modal.slotted('footer').includes(cancelBtn)) modal.insertBefore(cancelBtn, okBtn);
    if (!withCancel && modal.slotted('footer').includes(cancelBtn)) modal.removeChild(cancelBtn);

    setProps(modal, {
      closable: false,
      maskClosable: false,
      destroyOnHidden: true,
      width: c.width ?? CONFIRM_WIDTH,
      variant: c.variant,
      keyboard: c.keyboard ?? true,
      classNames: c.classNames,
      styles: c.styles,
    });
    setAttrs(modal, { class: c.className ?? null });
    setStyle(modal, c.style);
  };

  const close = () => {
    if (closed) return;
    closed = true;
    modal.close();
  };
  const ok = async () => {
    if (loading) return;
    const result = current.onOk?.();
    if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
      loading = true;
      draw();
      try {
        await result;
        close();
      } catch {
        loading = false; // a rejected promise keeps the dialog open
        draw();
      }
    } else close();
  };
  const cancel = () => {
    current.onCancel?.();
    close();
  };

  modal.append(row, okBtn);
  draw();
  // Esc (the only other way the modal cancels here) only closes, as Cancel: it never runs onOk,
  // and waits while onOk is pending
  modal.addEventListener('cancel', (e) => {
    e.preventDefault();
    if (!loading) cancel();
  });
  modal.addEventListener('after-close', () => {
    current.afterClose?.();
    setTimeout(() => modal.remove());
  });
  modal.open = true;
  document.body.append(modal);

  return {
    destroy: close,
    update: (next) => {
      current = { ...current, ...(typeof next === 'function' ? next(current) : next) };
      draw();
    },
  };
}

/**
 * A confirm dialog (OK and Cancel). Returns { destroy, update }.
 */
export function confirm(config?: ModalFuncConfig): ModalFuncHandle {
  return openStatic('confirm', config);
}
/**
 * An info dialog (OK only). Returns { destroy, update }.
 */
export function info(config?: ModalFuncConfig): ModalFuncHandle {
  return openStatic('info', config);
}
/**
 * A success dialog (OK only). Returns { destroy, update }.
 */
export function success(config?: ModalFuncConfig): ModalFuncHandle {
  return openStatic('success', config);
}
/**
 * A warning dialog (OK only). Returns { destroy, update }.
 */
export function warning(config?: ModalFuncConfig): ModalFuncHandle {
  return openStatic('warning', config);
}
/**
 * An error dialog (OK only). Returns { destroy, update }.
 */
export function error(config?: ModalFuncConfig): ModalFuncHandle {
  return openStatic('error', config);
}

/** The dialog functions together, like React's Modal.confirm family. */
export const modal = { confirm, info, success, warning, error };
