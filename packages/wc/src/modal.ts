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
 * per part, dirty (unsaved changes: a mask click does nothing, Cancel / close button / Esc ask
 * "Discard changes?" before the cancel event), dialog-role ('dialog' default, 'alertdialog'),
 * described-by (id of the element that describes the dialog), labelled-by (id of the element that
 * names it when it has no title), initial-focus ('auto': the first field,
 * 'panel'), full-screen-on-mobile (default true: fills the screen below the sm breakpoint).
 *
 * Parts: root (the dialog panel, role="dialog"), mask, wrapper, header, title, close, body, footer
 * (data-slot="modal", "modal-mask", ...). The host's class / style go to the panel.
 *
 * Events (unlike React, where the app closes the modal itself, the element closes on its own unless
 * a listener calls preventDefault()):
 *   ok          the OK button. Cancelable. detail: { originalEvent, waitUntil(promise) }: waitUntil
 *               shows the spinner on OK and closes when the promise resolves (stays open on reject).
 *   cancel      the Cancel button, the close button, a click on the mask, Esc. Cancelable.
 *               detail: { trigger: 'cancel' | 'close' | 'mask' | 'escape', originalEvent }. While a
 *               waitUntil() promise is pending it does not fire: a "still working" hint shows instead.
 *   open-change the element opened or closed itself (show(), close(), ok, cancel). detail: { open }
 *   after-close the close animation has finished.
 * Methods: show(), close().
 *
 * Dialogs without markup, like React's Modal.confirm / info / success / warning / error:
 *   import { confirm } from '@klaveriuzent/essential-ui-wc/modal.js';   // or modal.confirm, EuiModal.confirm
 *   const dialog = confirm({ title: 'Delete draft?', content: 'PR-0012 will be removed.', onOk: () => api.delete() });
 *   dialog.update({ content: '...' }); dialog.destroy();
 * Each one adds an <eui-modal> to <body> and removes it after closing. It is an alertdialog named by
 * its title and described by its content; focus starts on Cancel (OK when there is none). onOk may
 * return a promise: the OK button spins until it settles; a rejected promise keeps the dialog open
 * and shows the error's message (or the locale's "try again" text) inside it (role="alert").
 * destroy-on-hidden: after closing, the overlay is removed and the content waits outside the page;
 * otherwise it stays in <body>, hidden, between openings (as in React).
 */
import { CONFIRM_ICONS, CONFIRM_WIDTH, MODAL_CLOSE_ICON, MODAL_DURATION, MODAL_NOTICE, MODAL_Z_INDEX, confirmLook, modalLook } from '@klaveriuzent/essential-ui-core/recipes/modal.js';
import { openOverlay } from '@klaveriuzent/essential-ui-core/overlay.js';
import { dirtyCloseAction, failureText, focusElement, focusFirstField } from '@klaveriuzent/essential-ui-core/Modal/dialog.js';
import type { ModalCancelTrigger } from '@klaveriuzent/essential-ui-core/Modal/dialog.js';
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
  trigger: ModalCancelTrigger;
  originalEvent: Event;
}
/** detail of the ok event: waitUntil(promise) keeps the dialog open, OK loading, until the promise settles */
export interface ModalOkDetail {
  originalEvent: Event;
  waitUntil(promise: unknown): void;
}

/** The texts of a modal (locale prop / locale pack entry Modal). */
export type ModalTexts = Partial<typeof modalTexts>;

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
    locale: { type: 'json', tsType: '{ okText?: string, cancelText?: string, close?: string, discardTitle?: string, discardContent?: string, discardOk?: string, discardCancel?: string, failed?: string, busy?: string }' },
    dirty: { type: 'boolean', default: false },
    dialogRole: { type: 'string', attribute: 'dialog-role', default: 'dialog', tsType: "'dialog' | 'alertdialog'" },
    describedBy: { type: 'string', attribute: 'described-by' },
    labelledBy: { type: 'string', attribute: 'labelled-by' },
    initialFocus: { type: 'string', attribute: 'initial-focus', default: 'auto', tsType: "'auto' | 'panel'" },
    fullScreenOnMobile: { type: 'boolean', attribute: 'full-screen-on-mobile', default: true },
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
  declare locale: ModalTexts | undefined;
  declare dirty: boolean;
  declare dialogRole: 'dialog' | 'alertdialog';
  declare describedBy: string | undefined;
  declare labelledBy: string | undefined;
  declare initialFocus: 'auto' | 'panel';
  declare fullScreenOnMobile: boolean;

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
  /** the "still working" hint (role="status") under the body */
  declare _notice: HTMLDivElement;
  /** the open "Discard changes?" question */
  declare _asking: ModalFuncHandle | null;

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
    this._asking = null;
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
      this._asking?.destroy();
      this._asking = null;
      this._notice.textContent = '';
      cancelAnimationFrame(this._enterFrame);
      this._release?.();
      this._release = null;
      clearTimeout(this._timer);
      this._timer = setTimeout(() => this._afterLeave(), MODAL_DURATION);
    }
    if (this._root && this._root.isConnected) this._draw(p);
    if (opening) {
      this._release = openOverlay(() => this._panel, { onEscape: (e) => this._cancel('escape', e), keyboard: () => !!this.prop('keyboard') });
      // the first field, once the elements inside have drawn (only while focus is still on the panel)
      if (p.initialFocus !== 'panel') {
        void Promise.resolve().then(() => {
          if (this._visible && document.activeElement === this._panel) focusFirstField(this._body);
        });
      }
    }
  }

  override disconnected(): void {
    this._asking?.destroy();
    this._asking = null;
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
    this._notice = h('div', { attrs: { role: 'status', class: MODAL_NOTICE } });
    this._footer = h('div');
    this._titleText = document.createTextNode('');
    this._footerText = document.createTextNode('');
    this._cancelBtn = h('eui-button', { on: { click: (e) => this._cancel('cancel', e) } });
    this._okBtn = h('eui-button', { on: { click: (e) => this._ok(e) } });
    for (const n of [root, this._mask, this._wrapper, this._panel, this._closeBtn, this._header, this._title, this._body, this._notice, this._footer, this._titleText, this._footerText, this._cancelBtn, this._okBtn]) this.mark(n);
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
    const look = modalLook({ visible: this._visible && this._entered, centered: p.centered, variant: p.variant, hasTitle, showClose, noFooter, width: p.width, fullScreenOnMobile: p.fullScreenOnMobile !== false });

    // overlay root: fixed over the page, hidden between openings, with the provider's theme
    // closing or closed: out of the accessibility tree and not focusable, even without CSS
    setAttrs(root, { class: this._mounted ? null : 'hidden', hidden: !this._mounted, inert: !this._visible, 'aria-hidden': this._visible ? null : 'true' });
    setStyle(root, { position: 'fixed', inset: 0, zIndex: p.zIndex, ...themeVars(this.config.theme) });
    place(root, [p.mask !== false && this._mask, this._wrapper], [this._mask]);
    if (p.mask !== false) this.applyPart(this._mask, part('mask', look.mask));
    this.applyPart(this._wrapper, part('wrapper', look.wrapper));

    this.applyPart(panel, part('root', look.root, look.rootStyle));
    setAttrs(panel, {
      role: p.dialogRole === 'alertdialog' ? 'alertdialog' : 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': hasTitle ? this._titleId : p.labelledBy || null,
      'aria-describedby': p.describedBy || null,
      tabindex: '-1',
    });
    place(panel, [showClose && closeBtn, hasTitle && this._header, this._body, this._notice, !noFooter && footer], [closeBtn, this._header, this._notice, footer]);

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

  _cancel(trigger: ModalCancelTrigger, originalEvent: Event): void {
    const texts = this.texts('Modal', this.prop('locale') as ModalTexts | undefined) as Required<ModalTexts>;
    // while an ok waitUntil() promise is pending: say so instead of closing while the action runs
    if (this._busy) {
      this._notice.textContent = texts.busy;
      return;
    }
    const action = dirtyCloseAction(!!this.prop('dirty'), trigger);
    if (action === 'ignore') return;
    if (action === 'ask') {
      if (this._asking) return;
      this._asking = confirm({
        title: texts.discardTitle,
        content: texts.discardContent,
        okText: texts.discardOk,
        cancelText: texts.discardCancel,
        okButtonDanger: true,
        zIndex: (this.prop('zIndex') as number) + 1,
        onOk: () => {
          this._asking = null;
          // after the question has closed and let go of the focus, so focus goes back to the opener
          setTimeout(() => {
            if (this._visible) this._emitCancel(trigger, originalEvent);
          });
        },
        onCancel: () => {
          this._asking = null;
        },
      });
      return;
    }
    this._emitCancel(trigger, originalEvent);
  }

  _emitCancel(trigger: ModalCancelTrigger, originalEvent: Event): void {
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
    if (this._busy) return; // OK pressed again while waiting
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
        this._notice.textContent = '';
        this.requestUpdate();
        if (go) this._setOpen(false);
      },
      () => {
        this._busy = false; // a rejected promise keeps the modal open
        this._notice.textContent = '';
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
  /** stacking order (default 1000) */
  zIndex?: number;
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
  const id = `eui-modal-confirm-${++uid}`;

  const iconBox = h('span');
  const titleEl = h('div', { attrs: { id: `${id}-title` } });
  const contentEl = h('div', { attrs: { id: `${id}-content` } });
  // the failure of the last OK (role="alert") and the "still working" hint (role="status")
  const errorEl = h('div', { attrs: { role: 'alert' } });
  const noticeEl = h('div', { attrs: { role: 'status' } });
  const text = h('div', {}, [titleEl, contentEl, errorEl, noticeEl]);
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
    errorEl.className = look.error;
    noticeEl.className = look.notice;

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
      fullScreenOnMobile: false,
      // its title in the body names it, the content describes it; focus starts on the safe button
      dialogRole: 'alertdialog',
      describedBy: c.content ? `${id}-content` : undefined,
      labelledBy: c.title ? `${id}-title` : undefined,
      initialFocus: 'panel',
      zIndex: c.zIndex ?? MODAL_Z_INDEX,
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
  const texts = () => modal.texts('Modal') as Required<ModalTexts>;
  const showError = (err: unknown) => {
    errorEl.textContent = failureText(err, texts().failed);
    const panel = modal._panel as HTMLElement | undefined;
    if (panel && !panel.contains(document.activeElement)) panel.focus({ preventScroll: true });
  };
  const ok = async () => {
    if (loading) return;
    errorEl.textContent = '';
    let result: unknown;
    try {
      result = current.onOk?.();
    } catch (err) {
      showError(err);
      return;
    }
    if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
      loading = true;
      draw();
      try {
        await result;
        noticeEl.textContent = '';
        close();
      } catch (err) {
        loading = false; // a rejected promise keeps the dialog open and says why, inside it
        noticeEl.textContent = '';
        draw();
        showError(err);
      }
    } else close();
  };
  // Cancel and Esc never run onOk; while onOk is pending they say so instead of closing
  const cancel = () => {
    if (loading) {
      noticeEl.textContent = texts().busy;
      return;
    }
    current.onCancel?.();
    close();
  };

  modal.append(row, okBtn);
  draw();
  // Esc (the only other way the modal cancels here) only closes, as Cancel: it never runs onOk,
  // and waits while onOk is pending
  modal.addEventListener('cancel', (e) => {
    e.preventDefault();
    cancel();
  });
  modal.addEventListener('after-close', () => {
    current.afterClose?.();
    setTimeout(() => modal.remove());
  });
  modal.open = true;
  document.body.append(modal);
  // after the first render: the labels, then focus on the safe choice (Cancel when there is one, else OK)
  void modal.updateComplete.then(async () => {
    const btn = (type === 'confirm' || current.okCancel ? cancelBtn : okBtn) as EuiElement;
    await btn.updateComplete;
    if (!closed) focusElement(btn.querySelector('button') ?? btn);
  });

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
