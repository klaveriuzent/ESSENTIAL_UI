/*
 * <eui-alert>: the Alert component as a custom element.
 *   <eui-alert type="success" message="Purchase order sent to PT Alfa Jaya" show-icon></eui-alert>
 *   <eui-alert type="warning" closable>
 *     <span slot="message">Budget almost used up</span>
 *     <span slot="description">Office chairs: 92% of the yearly budget.</span>
 *     <eui-button slot="action" size="small">Details</eui-button>
 *   </eui-alert>
 * Props: type, message, title (same as message; taken off the host), description, show-icon, icon
 * (built-in icon name), closable, close-icon (built-in icon name; "false" hides the × even when
 * closable), banner, variant, locale (JSON, { close }).
 * Slots: slot="message" (plain children also go to the message), slot="description", slot="action",
 * slot="icon", slot="close-icon".
 * Parts: root, box, icon, content, message, description, action, close (data-slot="alert", "alert-box", ...).
 * Events: `close` (detail { event }), cancelable like e.preventDefault() in React's onClose: the
 * alert stays. Otherwise it shrinks away and `after-close` fires after the animation (afterClose).
 */
import {
  ALERT_PARTS,
  alertBoxLook,
  alertCloseLook,
  alertDescriptionLook,
  alertIconLook,
  alertMessageLook,
  alertRootLook,
  alertSetup,
} from '@klaveriuzent/essential-ui-core/recipes/alert.js';
import { CircleAlert, CircleCheck, CircleX, Info, X } from '@klaveriuzent/essential-ui-core/icons.js';
import { EuiElement } from './base.ts';
import type { CloseDetail, ElementProps, EventDefs, PropDefs } from './base.ts';
import { h, setAttrs, svgIcon } from './dom.ts';
import type { IconShapes } from './dom.ts';
import { icon as builtInIcon } from './icons.ts';
import alertTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Alert.js';

const TYPE_ICONS: Record<string, IconShapes> = { CircleAlert, CircleCheck, CircleX, Info };
const CLOSE_MS = 200;

/**
 * Puts `kids` into `parent` in this order and takes out the parts of `all` that are not in `kids`.
 */
function order(parent: HTMLElement, kids: HTMLElement[], all: HTMLElement[]): void {
  for (const k of all) if (!kids.includes(k) && k.parentNode === parent) parent.removeChild(k);
  kids.forEach((k, i) => {
    if (parent.childNodes[i] !== k) parent.insertBefore(k, parent.childNodes[i] ?? null);
  });
}

export class EuiAlert extends EuiElement {
  static override part = 'alert';
  static override preset = 'Alert';
  static override defaultTexts = { Alert: alertTexts };
  static override events = {
    close: "import('./base.js').CloseDetail<MouseEvent>",
    'after-close': 'null',
  } satisfies EventDefs;
  static override props = {
    type: { type: 'string', tsType: "'success' | 'info' | 'warning' | 'error'" },
    message: { type: 'string' },
    title: { type: 'string', consume: true },
    description: { type: 'string' },
    showIcon: { type: 'boolean', attribute: 'show-icon' },
    icon: { type: 'string' },
    closable: { type: 'boolean', default: false },
    closeIcon: { type: 'string', attribute: 'close-icon', tsType: 'string | false' },
    banner: { type: 'boolean', default: false },
    variant: { type: 'string', tsType: "'accent' | 'soft' | 'solid'" },
    locale: { type: 'json', tsType: '{ close?: string }' },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts). title is an HTMLElement member: not declared.
  declare type: 'success' | 'info' | 'warning' | 'error' | undefined;
  declare message: string | undefined;
  declare description: string | undefined;
  declare showIcon: boolean | undefined;
  declare icon: string | undefined;
  declare closable: boolean;
  declare closeIcon: string | false | undefined;
  declare banner: boolean;
  declare variant: 'accent' | 'soft' | 'solid' | undefined;
  declare locale: { close?: string } | undefined;

  // Internal state
  /** the close animation runs */
  declare _closing: boolean | undefined;
  /** closed: the alert renders nothing from then on */
  declare _closed: boolean | undefined;
  /** ends the close animation */
  declare _timer: ReturnType<typeof setTimeout> | undefined;
  // made on the first render
  declare _root: HTMLDivElement | undefined;
  declare _clip: HTMLDivElement;
  declare _box: HTMLDivElement;
  declare _iconBox: HTMLSpanElement;
  declare _content: HTMLDivElement;
  declare _message: HTMLDivElement;
  declare _description: HTMLDivElement;
  declare _action: HTMLDivElement;
  declare _close: HTMLButtonElement;
  declare _messageText: Text;
  declare _descriptionText: Text;
  /** the icon drawn, and its key */
  declare _builtIn: SVGSVGElement | null | undefined;
  declare _iconKey: string | undefined;
  /** the close icon drawn, and its key */
  declare _closeSvg: SVGSVGElement | null | undefined;
  declare _closeKey: string | undefined;

  override disconnected(): void {
    // removed during the close animation: after-close does not fire later (as in React)
    clearTimeout(this._timer);
    if (this._closing && !this._closed) {
      this._closed = true;
      this.drop(this._root);
    }
  }

  override render(p: ElementProps<typeof EuiAlert>): void {
    if (this._closed) return;
    if (!this._root) {
      this._root = h('div');
      this._clip = h('div');
      this._box = h('div');
      this._iconBox = h('span');
      this._content = h('div');
      this._message = h('div');
      this._description = h('div');
      this._action = h('div');
      this._close = h('button', { attrs: { type: 'button' }, on: { click: (e) => this._onClose(e) } });
      this._messageText = this.mark(document.createTextNode(''));
      this._descriptionText = this.mark(document.createTextNode(''));
      this._clip.append(this._box);
      this._root.append(this._clip);
      this.own(this._root);
      this.slotTarget('default', this._message);
      this.slotTarget('message', this._message);
      this.slotTarget('description', this._description);
      this.slotTarget('action', this._action);
      this.slotTarget('icon', this._iconBox);
      this.slotTarget('close-icon', this._close);
    }
    const part = this.parts(p);
    const text = p.message ?? p.title;
    const slottedMessage = this.hasSlotted('message') || this.hasSlotted('default');
    const slottedDescription = this.hasSlotted('description');
    const hasMessage = slottedMessage || !!text;
    const hasDescription = slottedDescription || !!p.description;
    const s = alertSetup({ type: p.type, variant: p.variant, banner: p.banner, showIcon: p.showIcon, description: hasDescription });

    this.applyPart(this._root, part('root', alertRootLook(!!this._closing)));
    setAttrs(this._root, { role: 'alert' });
    this._clip.className = ALERT_PARTS.clip;
    const box = alertBoxLook(s);
    this.applyPart(this._box, part('box', box.className, box.style));

    // icon: slotted content, else a built-in name, else the type's icon
    const slottedIcon = this.hasSlotted('icon');
    const iconKey = !s.showIcon || slottedIcon ? '' : p.icon ? `name:${p.icon}` : `type:${s.t.icon}`;
    if (this._iconKey !== iconKey) {
      this._builtIn?.remove();
      this._builtIn = !iconKey ? null : p.icon ? (builtInIcon(p.icon) ?? svgIcon(TYPE_ICONS[s.t.icon])) : svgIcon(TYPE_ICONS[s.t.icon]);
      if (this._builtIn) this._iconBox.prepend(this.mark(this._builtIn));
      this._iconKey = iconKey;
    }

    // texts from attributes, unless content was slotted
    this._place(this._messageText, this._message, slottedMessage ? null : text);
    this._place(this._descriptionText, this._description, slottedDescription ? null : p.description);

    // close button: hidden by close-icon="false"
    const slottedClose = this.hasSlotted('close-icon');
    const noClose = p.closeIcon === false || p.closeIcon === 'false';
    const hasClose = !noClose && !!(p.closable || p.closeIcon || slottedClose);
    const closeKey = slottedClose || !hasClose ? '' : p.closeIcon || 'X';
    if (this._closeKey !== closeKey) {
      this._closeSvg?.remove();
      this._closeSvg = closeKey ? (closeKey === 'X' ? svgIcon(X) : (builtInIcon(closeKey) ?? svgIcon(X))) : null;
      if (this._closeSvg) this._close.prepend(this.mark(this._closeSvg));
      this._closeKey = closeKey;
    }

    const hasAction = this.hasSlotted('action');
    const kids = [s.showIcon && this._iconBox, this._content, hasAction && this._action, hasClose && this._close].filter(Boolean) as HTMLElement[];
    order(this._box, kids, [this._iconBox, this._content, this._action, this._close]);
    const inner = [hasMessage && this._message, hasDescription && this._description].filter(Boolean) as HTMLElement[];
    order(this._content, inner, [this._message, this._description]);

    if (s.showIcon) this.applyPart(this._iconBox, part('icon', alertIconLook(s)));
    this.applyPart(this._content, part('content', ALERT_PARTS.content));
    if (hasMessage) this.applyPart(this._message, part('message', alertMessageLook(s)));
    if (hasDescription) this.applyPart(this._description, part('description', alertDescriptionLook(s)));
    if (hasAction) this.applyPart(this._action, part('action', ALERT_PARTS.action));
    if (hasClose) {
      this.applyPart(this._close, part('close', alertCloseLook(s)));
      setAttrs(this._close, { type: 'button', 'aria-label': this.texts('Alert', p.locale).close });
    }
  }

  /**
   * Shows `value` as the text node `node` at the start of `parent`, or takes it out.
   */
  _place(node: Text, parent: HTMLElement, value: string | null | undefined): void {
    if (!value) {
      node.remove();
      return;
    }
    node.data = value;
    if (parent.firstChild !== node) parent.prepend(node);
  }

  _onClose(e: MouseEvent): void {
    if (this._closing) return;
    if (!this.emit('close', { event: e } satisfies CloseDetail<MouseEvent>, { cancelable: true })) return;
    this._closing = true;
    this.requestUpdate();
    this._timer = setTimeout(() => {
      this._closed = true;
      this.drop(this._root);
      this.emit('after-close');
    }, CLOSE_MS);
  }
}

EuiAlert.define('eui-alert');
