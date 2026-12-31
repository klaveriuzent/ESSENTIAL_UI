/*
 * <eui-popconfirm>: the Popconfirm component as a custom element: a small confirmation bubble next to
 * the element it wraps, opened by a click.
 *   <eui-popconfirm title="Delete this draft?" description="PR-0012 will be removed." ok-text="Delete"
 *                   ok-button-props='{"danger":true}'>
 *     <eui-button danger>Delete</eui-button>
 *   </eui-popconfirm>
 *   popconfirm.onConfirm = () => api.deleteDraft('PR-0012');  // a promise: OK spins until it settles
 *
 * Props: title (consumed attribute; or slot="title"), description (or slot="description"), ok-text /
 * cancel-text (default from the locale: OK / Cancel), ok-type ('primary' default), ok-button-props /
 * cancel-button-props (JSON: props of the <eui-button>s, e.g. {"danger":true}), icon (a built-in icon
 * name; "false" or "null" hides it; slot="icon" for any content; default the alert circle, or a red triangle when
 * OK is danger), show-cancel (default true), placement (default top; flips when it does not fit),
 * arrow (default true), open (controlled), disabled (a click does not open it; a disabled wrapped
 * element does not either), locale (JSON { okText, cancelText, failed }), error (a message shown in the
 * bubble with role="alert"; true shows the locale's "try again" text).
 * onConfirm (property only): called on OK with the click event; a returned promise keeps the bubble
 * open with OK loading until it settles; a rejection keeps it open and shows the error's message
 * (role="alert"), ready to retry, as in React. Name the action in ok-text ("Delete PO-0001"): a danger
 * OK with the default text warns in development.
 * Slots: default (the element that opens it), slot="title", slot="description", slot="icon".
 * Parts: root (the bubble; popup is the same part), arrow, body, icon, title, description, buttons
 * (data-slot="popconfirm", "popconfirm-body", ...).
 *
 * The bubble renders into <body> (data-popup, role="alertdialog", labelled by the title and described
 * by the description). Opening moves focus to the Cancel button (to OK when Cancel is hidden), so Enter
 * never runs the action by accident; closing gives it back to the wrapped element, or, when that element
 * is gone (OK deleted its table row), to the nearest element after (or before) it.
 * Esc, a press outside and Cancel all cancel (only this bubble, also inside a modal); while OK is
 * waiting they are ignored.
 * Events:
 *   confirm      OK. Cancelable (preventDefault(): stays open). detail: { originalEvent, waitUntil(promise) }:
 *                waitUntil keeps it open with OK loading until the promise settles (closes on resolve).
 *   cancel       Cancel, Esc, a press outside or on the wrapped element; it closes. detail: { originalEvent }
 *   open-change  it asks to open or close (detail { open }); without `open` the element follows itself.
 */
import { POPCONFIRM_PARTS, POPCONFIRM_Z_INDEX, POPOVER_PARTS, popconfirmIconClass } from '@klaveriuzent/essential-ui-core/recipes/popover.js';
import { CircleAlert, TriangleAlert } from '@klaveriuzent/essential-ui-core/icons.js';
import { failureText } from '@klaveriuzent/essential-ui-core/Modal/dialog.js';
import { focusFallbacks, restoreFocus, warnOkText } from '@klaveriuzent/essential-ui-core/Popconfirm/focus.js';
import popconfirmTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Popconfirm.js';
import type { ElementProps, EventDefs, PropDefs } from './base.ts';
import { EuiBubble, PLACEMENT_TYPE } from './bubble.ts';
import type { BubblePlacement } from './bubble.ts';
import type { EuiButton, EuiButtonProps } from './button.ts';
import { h, setAttrs, svgIcon } from './dom.ts';
import { icon as builtInIcon } from './icons.ts';
import { place, setProps } from './portal.ts';
import type { PopupTrigger } from './popup.ts';
import './button.ts';

/** detail of the confirm event: waitUntil(promise) keeps the bubble open, OK loading, until the promise settles */
export interface PopconfirmConfirmDetail {
  originalEvent: Event;
  waitUntil(promise: unknown): void;
}
/** detail of the cancel event: the click (Cancel, the wrapped element), the key (Esc), or a plain 'cancel' event (a press outside) */
export interface PopconfirmCancelDetail {
  originalEvent: Event;
}

const isThenable = (v: unknown): v is PromiseLike<unknown> => !!v && typeof (v as PromiseLike<unknown>).then === 'function';

export class EuiPopconfirm extends EuiBubble {
  static override part = 'popconfirm';
  static override preset = 'Popconfirm';
  static override defaultTexts = { Popconfirm: popconfirmTexts };
  static override events = {
    confirm: "import('./popconfirm.js').PopconfirmConfirmDetail",
    cancel: "import('./popconfirm.js').PopconfirmCancelDetail",
    'open-change': "import('./base.js').OpenChangeDetail",
  } satisfies EventDefs;
  static override props = {
    title: { type: 'string', consume: true },
    description: { type: 'string' },
    okText: { type: 'string', attribute: 'ok-text' },
    cancelText: { type: 'string', attribute: 'cancel-text' },
    okType: { type: 'string', attribute: 'ok-type', default: 'primary', tsType: "'primary' | 'default' | 'dashed' | 'text' | 'link'" },
    okButtonProps: { type: 'json', attribute: 'ok-button-props', tsType: "import('./button.js').EuiButtonProps" },
    cancelButtonProps: { type: 'json', attribute: 'cancel-button-props', tsType: "import('./button.js').EuiButtonProps" },
    icon: { type: 'json', tsType: 'string | false | null' },
    showCancel: { type: 'boolean', attribute: 'show-cancel', default: true },
    placement: { type: 'string', default: 'top', tsType: PLACEMENT_TYPE },
    arrow: { type: 'boolean', default: true },
    open: { type: 'boolean' },
    disabled: { type: 'boolean', default: false },
    locale: { type: 'json', tsType: '{ okText?: string, cancelText?: string, failed?: string }' },
    error: { type: 'json', tsType: 'string | boolean' },
    onConfirm: { type: 'json', attribute: false, tsType: '(event: Event) => unknown' },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts). title is an HTMLElement member.
  declare description: string | undefined;
  declare okText: string | undefined;
  declare cancelText: string | undefined;
  declare okType: 'primary' | 'default' | 'dashed' | 'text' | 'link';
  declare okButtonProps: EuiButtonProps | undefined;
  declare cancelButtonProps: EuiButtonProps | undefined;
  declare icon: string | false | null | undefined;
  declare showCancel: boolean;
  declare placement: BubblePlacement;
  declare arrow: boolean;
  declare open: boolean | undefined;
  declare disabled: boolean;
  declare locale: { okText?: string; cancelText?: string; failed?: string } | undefined;
  declare error: string | boolean | undefined;
  declare onConfirm: ((event: Event) => unknown) | undefined;

  // Internal state
  /** waiting for the confirm promise(s) */
  declare _busy: boolean;
  /** the failure of the last OK */
  declare _failure: string;
  /** closing after OK (no cancel event) */
  declare _closing: boolean;
  /** focus is in the wrapped element or the bubble, and where it can go when the element is removed */
  declare _focusHere: boolean;
  declare _fallbacks: HTMLElement[];
  declare _errorEl: HTMLDivElement;
  // made by _built()
  declare _body: HTMLDivElement;
  declare _row: HTMLDivElement;
  declare _iconBox: HTMLSpanElement;
  declare _text: HTMLDivElement;
  declare _titleEl: HTMLDivElement;
  declare _descEl: HTMLDivElement;
  declare _buttons: HTMLDivElement;
  declare _cancelBtn: EuiButton;
  declare _okBtn: EuiButton;
  declare _titleText: Text;
  declare _descText: Text;
  /** the icon drawn, and what it was drawn for */
  declare _icon: SVGSVGElement | null | undefined;
  declare _iconKey: string | undefined;

  constructor() {
    super();
    this._busy = false;
    this._failure = '';
    this._closing = false;
    this._focusHere = false;
    this._fallbacks = [];
  }

  override _triggers(): PopupTrigger[] {
    return ['click'];
  }

  override _blocked(): boolean {
    return !!this.prop('disabled') || super._blocked();
  }

  override _role(): string {
    return 'alertdialog';
  }

  override _hasContent(p: ElementProps<typeof EuiPopconfirm>): boolean {
    return !p.disabled;
  }

  override _built(): void {
    this._body = h('div');
    this._row = h('div');
    this._iconBox = h('span', { attrs: { 'aria-hidden': 'true' } });
    this._text = h('div');
    this._titleEl = h('div', { attrs: { id: `${this._id}-title` } });
    this._descEl = h('div', { attrs: { id: `${this._id}-description` } });
    this._buttons = h('div');
    this._errorEl = h('div', { attrs: { role: 'alert' } });
    this._cancelBtn = h('eui-button', { on: { click: (e) => this._cancel(e) } }) as EuiButton;
    this._okBtn = h('eui-button', { on: { click: (e) => this._confirm(e) } }) as EuiButton;
    this._titleText = document.createTextNode('');
    this._descText = document.createTextNode('');
    const made = [this._body, this._row, this._iconBox, this._text, this._titleEl, this._descEl, this._buttons, this._errorEl, this._cancelBtn, this._okBtn, this._titleText, this._descText];
    for (const n of made) this.mark(n);
    this._box.append(this._body);
    this._body.append(this._row, this._errorEl, this._buttons);
    // remember where focus can go if this element is removed while it holds focus (see disconnected())
    const track = () => {
      this._focusHere = true;
      this._fallbacks = focusFallbacks(this._trigger, this._panel);
    };
    const untrack = (e: FocusEvent) => {
      const to = e.relatedTarget as Node | null;
      // a removed element loses focus too: keep the note for disconnected()
      if (this.isConnected && !this.contains(to) && !this._panel.contains(to)) this._focusHere = false;
    };
    this.addEventListener('focusin', track);
    this.addEventListener('focusout', untrack);
    this._panel.addEventListener('focusin', track);
    this._panel.addEventListener('focusout', untrack);
    this.slotTarget('title', this._titleEl);
    this.slotTarget('description', this._descEl);
    this.slotTarget('icon', this._iconBox);
  }

  override _opened(): void {
    // Cancel first (Enter must not run a dangerous action by accident); OK when Cancel is hidden.
    // The button draws its inner <button> once it is in the page.
    const first = this.prop('showCancel') ? this._cancelBtn : this._okBtn;
    void first.updateComplete.then(() => {
      if (this._popup.isOpen) first.focus({ preventScroll: true });
    });
  }

  override _escape(e: KeyboardEvent): void {
    this._cancel(e);
  }

  /** Any close but the one after OK is a cancel; while OK is waiting nothing closes it. */
  override _setOpen(next: boolean, e?: Event): void {
    const open = !!((this.prop('open') as boolean | undefined) ?? this._inner);
    if (!next && open && !this._closing) {
      // waiting for OK (also when the app shows OK loading itself)
      if (this._busy || (this.prop('okButtonProps') as EuiButtonProps | undefined)?.loading) return;
      this.emit('cancel', { originalEvent: e ?? new Event('cancel') } satisfies PopconfirmCancelDetail);
    }
    if (next && !open) this._failure = '';
    super._setOpen(next, e);
  }

  override disconnected(): void {
    const lost = this._focusHere;
    const fallbacks = this._fallbacks;
    super.disconnected();
    this._failure = '';
    // removed while it held focus (OK deleted its table row): move focus to a neighbour instead of <body>
    if (lost && fallbacks.length) setTimeout(() => !this.isConnected && restoreFocus(fallbacks));
  }

  override _draw(p: ElementProps<typeof EuiPopconfirm>): void {
    const part = this.parts(p);
    const texts = this.texts('Popconfirm', p.locale);
    const hasTitle = !!p.title || this.hasSlotted('title');
    const hasDesc = !!p.description || this.hasSlotted('description');

    // icon: slot="icon", a built-in icon name, or the alert circle; false / null hides it
    const slottedIcon = this.hasSlotted('icon');
    const showIcon = slottedIcon || (p.icon !== false && p.icon !== null);
    const key = slottedIcon || !showIcon ? '' : typeof p.icon === 'string' ? `name:${p.icon}` : p.okButtonProps?.danger ? 'danger' : 'alert';
    if (this._iconKey !== key) {
      this._icon?.remove();
      this._icon = key === '' ? null : key === 'alert' ? svgIcon(CircleAlert) : key === 'danger' ? svgIcon(TriangleAlert) : builtInIcon(p.icon as string);
      if (this._icon) this._iconBox.prepend(this.mark(this._icon));
      this._iconKey = key;
    }
    if (showIcon) this.applyPart(this._iconBox, part('icon', popconfirmIconClass(!!p.okButtonProps?.danger)));

    this.applyPart(this._body, part('body', POPCONFIRM_PARTS.body));
    this._row.className = POPCONFIRM_PARTS.row;
    this._text.className = POPCONFIRM_PARTS.text;
    place(this._row, [showIcon && this._iconBox, this._text], [this._iconBox, this._text]);
    place(this._text, [hasTitle && this._titleEl, hasDesc && this._descEl], [this._titleEl, this._descEl]);
    if (hasTitle) {
      this.applyPart(this._titleEl, part('title', POPCONFIRM_PARTS.title));
      setAttrs(this._titleEl, { id: `${this._id}-title` });
      this._fill(this._titleEl, this._titleText, this.hasSlotted('title') ? '' : p.title);
    }
    if (hasDesc) {
      this.applyPart(this._descEl, part('description', POPCONFIRM_PARTS.description));
      setAttrs(this._descEl, { id: `${this._id}-description` });
      this._fill(this._descEl, this._descText, this.hasSlotted('description') ? '' : p.description);
    }

    this.applyPart(this._buttons, part('buttons', POPCONFIRM_PARTS.buttons));
    const cancel = this._cancelBtn;
    const ok = this._okBtn;
    setProps(cancel, { size: 'small', ...p.cancelButtonProps });
    setProps(ok, { size: 'small', type: p.okType, ...p.okButtonProps, loading: this._busy || p.okButtonProps?.loading });
    const cancelText = p.cancelText ?? texts.cancelText;
    const okText = p.okText ?? texts.okText;
    if (cancel.textContent !== cancelText) cancel.textContent = cancelText;
    if (ok.textContent !== okText) ok.textContent = okText;
    if (p.okButtonProps?.danger && p.okText === undefined) warnOkText();
    this._errorEl.className = POPCONFIRM_PARTS.error;
    const error = p.error === true ? texts.failed : typeof p.error === 'string' && p.error ? p.error : this._failure;
    if (this._errorEl.textContent !== error) this._errorEl.textContent = error;
    place(this._buttons, [p.showCancel && cancel, ok], [cancel, ok]);

    this._frame(p, { root: POPCONFIRM_PARTS.root, arrow: POPOVER_PARTS.arrow, box: POPOVER_PARTS.box, zIndex: POPCONFIRM_Z_INDEX });
    setAttrs(this._panel, { 'aria-labelledby': hasTitle ? `${this._id}-title` : null, 'aria-describedby': hasDesc ? `${this._id}-description` : null });
  }

  /** Shows `value` as the first text of `el` (nothing when empty). */
  _fill(el: HTMLElement, node: Text, value: string | undefined): void {
    if (!value) {
      node.remove();
      return;
    }
    if (node.data !== value) node.data = value;
    if (node.parentNode !== el) el.prepend(node);
  }

  _cancel(originalEvent: Event): void {
    this._setOpen(false, originalEvent); // fires cancel
  }

  /** Closes after OK (no cancel event). */
  _close(): void {
    this._closing = true;
    try {
      this._setOpen(false);
    } finally {
      this._closing = false;
    }
  }

  /** OK failed: the bubble stays open, says why, and OK can be pressed again. */
  _fail(err: unknown): void {
    this._busy = false;
    this._failure = failureText(err, this.texts('Popconfirm', this.prop('locale') as { failed?: string } | undefined).failed);
    this.requestUpdate();
    // OK was disabled while loading: keep focus in the bubble, on OK
    void this.updateComplete
      .then(() => this._okBtn.updateComplete)
      .then(() => {
        if (this._popup.isOpen && !this._panel.contains(document.activeElement)) this._okBtn.focus({ preventScroll: true });
      });
  }

  _confirm(originalEvent: Event): void {
    if (this._busy) return;
    this._failure = '';
    const waits: unknown[] = [];
    let result: unknown;
    try {
      result = this.prop('onConfirm')?.(originalEvent);
    } catch (err) {
      this._fail(err);
      return;
    }
    if (isThenable(result)) waits.push(result);
    const detail: PopconfirmConfirmDetail = { originalEvent, waitUntil: (promise) => waits.push(promise) };
    const go = this.emit('confirm', detail, { cancelable: true });
    if (!waits.length) {
      this.requestUpdate();
      if (go) this._close();
      return;
    }
    this._busy = true;
    this.requestUpdate();
    Promise.all(waits).then(
      () => {
        this._busy = false;
        this.requestUpdate();
        if (go) this._close();
      },
      (err) => this._fail(err)
    );
  }
}

EuiPopconfirm.define('eui-popconfirm');
