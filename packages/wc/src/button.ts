/*
 * <eui-button>: the Button component as a custom element.
 *   <eui-button type="primary" icon="plus">New request</eui-button>
 *   <eui-button html-type="submit" loading>Save</eui-button>
 *   <eui-button href="/orders" target="_blank">Orders</eui-button>
 * The root part is a native <button> (or <a> with href), so keyboard use, focus, form submit and
 * screen readers work as usual. An icon is a built-in name (icon="plus") or any element with
 * slot="icon". Parts: root, icon, label, spinner, hold (data-slot="button", "button-icon", ...).
 * Press and hold: hold="1000" (ms), a bare hold (1000 ms), or JSON settings such as
 *   hold='{"duration":1500,"direction":"up","color":"#fff6","release":"drain","holdingText":"Hold… {seconds}s","vibrate":false}'.
 * Only a complete hold lets the click through; a fill shows the progress. Works with the pointer and
 * by holding Enter / Space. Events: hold-start, hold-cancel ({ percent }), hold-progress ({ percent }).
 * Screen readers read a hint; a click without a press (a screen reader or voice control) asks for a second
 * one, and the second click within 5 s goes through.
 * disabled-reason: with disabled, the button stays focusable (aria-disabled), screen readers read the
 * reason and it shows on hover. Loading that starts while the button has focus is announced.
 * locale (JSON): { loading, holdHint, holdConfirm, holdCancel, holdDone }.
 */
import { BUTTON_PARTS, buttonLook } from '@klaveriuzent/essential-ui-core/recipes/button.js';
import { createHold, holdFillStyle, holdSettings, holdState, holdText } from '@klaveriuzent/essential-ui-core/Button/hold.js';
import type { Hold, HoldOptions, HoldSettings } from '@klaveriuzent/essential-ui-core/Button/hold.js';
import { Loader2 } from '@klaveriuzent/essential-ui-core/icons.js';
import { HOLD_CONFIRM_MS, POINTER_CLICK_MS, announce, describe, showReason, undescribe } from '@klaveriuzent/essential-ui-core/Button/a11y.js';
import buttonTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Button.js';
import { EuiElement } from './base.ts';
import type { ElementProps, EventDefs, PropDefs } from './base.ts';
import { h, setAttrs, svgIcon } from './dom.ts';
import { icon as builtInIcon } from './icons.ts';

/** detail of the hold-cancel and hold-progress events */
export interface HoldPercentDetail {
  /** 0 to 100 */
  percent: number;
}

/** The hold attribute / property as an object: HoldOptions plus the text while held ({percent}, {seconds}). */
export interface EuiButtonHold extends HoldOptions {
  holdingText?: string;
}

/** Props of an <eui-button> as one object, e.g. the okButtonProps / cancelButtonProps of a modal. */
export type EuiButtonProps = Partial<ElementProps<typeof EuiButton>>;

export class EuiButton extends EuiElement {
  static override part = 'button';
  static override preset = 'Button';
  static override defaultTexts = { Button: buttonTexts };
  static override events = {
    'hold-start': 'null',
    'hold-cancel': "import('./button.js').HoldPercentDetail",
    'hold-progress': "import('./button.js').HoldPercentDetail",
  } satisfies EventDefs;
  static override props = {
    type: { type: 'string', default: 'default', tsType: "'primary' | 'default' | 'dashed' | 'text' | 'link'" },
    danger: { type: 'boolean', default: false },
    variant: { type: 'string', tsType: "'solid' | 'outlined' | 'dashed' | 'filled' | 'text' | 'link'" },
    color: { type: 'string' },
    size: { type: 'string', tsType: "'large' | 'middle' | 'small'" },
    icon: { type: 'string' },
    shape: { type: 'string', default: 'default', tsType: "'default' | 'circle' | 'round'" },
    loading: { type: 'boolean', default: false },
    disabled: { type: 'boolean', default: false },
    disabledReason: { type: 'string', attribute: 'disabled-reason' },
    block: { type: 'boolean', default: false },
    htmlType: { type: 'string', attribute: 'html-type', default: 'button', tsType: "'button' | 'submit' | 'reset'" },
    hold: { type: 'json', tsType: "number | boolean | import('./button.js').EuiButtonHold" },
    href: { type: 'string' },
    target: { type: 'string' },
    rel: { type: 'string' },
    name: { type: 'string' },
    value: { type: 'string' },
    label: { type: 'string', attribute: 'aria-label' },
    title: { type: 'string', consume: true },
    locale: { type: 'json', tsType: '{ loading?: string; holdHint?: string; holdConfirm?: string; holdCancel?: string; holdDone?: string }' },
  } satisfies PropDefs;

  // Props: define() creates an accessor for each `static props` entry at runtime, so they are only
  // declared here (`declare`: a plain field would hide the accessor). One line per entry, typed as
  // its tsType, else boolean / string / number (json: give a tsType), plus `| undefined` when the
  // entry has no default. Entries that are HTMLElement members (title, lang, dir, id, slot, hidden,
  // translate, accessKey, inputMode, nonce) keep the DOM's declaration and are not listed.
  // classNames / styles come from EuiElement. scripts/element-types.mjs (npm run build:wc) checks this list.
  declare type: 'primary' | 'default' | 'dashed' | 'text' | 'link';
  declare danger: boolean;
  declare variant: 'solid' | 'outlined' | 'dashed' | 'filled' | 'text' | 'link' | undefined;
  declare color: string | undefined;
  declare size: 'large' | 'middle' | 'small' | undefined;
  declare icon: string | undefined;
  declare shape: 'default' | 'circle' | 'round';
  declare loading: boolean;
  declare disabled: boolean;
  declare disabledReason: string | undefined;
  declare block: boolean;
  declare htmlType: 'button' | 'submit' | 'reset';
  declare hold: number | boolean | EuiButtonHold | undefined;
  declare href: string | undefined;
  declare target: string | undefined;
  declare rel: string | undefined;
  declare name: string | undefined;
  declare value: string | undefined;
  declare label: string | undefined;
  declare locale: { loading?: string; holdHint?: string; holdConfirm?: string; holdCancel?: string; holdDone?: string } | undefined;

  // Internal state: also `declare` (no initializer), so nothing is written on the instance.
  /** stops clicks while loading */
  declare _guard: ((e: Event) => void) | undefined;
  /** the root part: <button>, or <a> with href */
  declare _el: HTMLButtonElement | HTMLAnchorElement | undefined;
  // made on the first render, with _el
  declare _label: HTMLSpanElement;
  declare _iconBox: HTMLSpanElement;
  declare _spinner: HTMLSpanElement;
  /** the built-in icon drawn for `icon`, and its name */
  declare _builtIn: SVGSVGElement | null | undefined;
  declare _iconName: string | undefined;
  /** press-and-hold: the fill, the text shown while held, the hold, and the click let through once it is complete */
  declare _fill: HTMLSpanElement;
  declare _holdLabel: HTMLSpanElement;
  declare _hold: Hold | undefined;
  declare _holdDone: boolean;
  /** time of the last pointer press / release, and of a first click without a press (waits for a second one) */
  declare _pointerAt: number | undefined;
  declare _armedAt: number | undefined;
  /** loading in the previous render (a start while focused is announced) */
  declare _wasLoading: boolean | undefined;
  /** takes the bubble with the reason away */
  declare _shownFor: string | undefined;
  declare _hideReason: (() => void) | undefined;
  /** the texts of the hidden descriptions in use (reason, hold hint), with their ids */
  declare _described: { texts: string[]; ids: string } | undefined;

  override connected(): void {
    // While loading, a click does nothing: it stops here, before the inner button and the app's
    // listeners, and a submit button does not submit its form. With hold only the click of a
    // completed hold gets through.
    if (!this._guard) {
      this._guard = (e) => {
        if (e.target === this) return;
        const block = () => {
          e.preventDefault();
          e.stopPropagation();
        };
        if (this.prop('loading') || this._softDisabled()) return block();
        if (!this._settings() || this._holdDone) return;
        // a click without a pointer press (a screen reader or voice control cannot hold): the first one
        // asks to confirm, a second one within a few seconds goes through
        const now = Date.now();
        if (now - (this._pointerAt ?? 0) >= POINTER_CLICK_MS) {
          const t = this._t();
          if (this._armedAt && now - this._armedAt < HOLD_CONFIRM_MS) {
            this._armedAt = 0;
            announce(t.holdDone, this._el);
            return;
          }
          this._armedAt = now;
          announce(t.holdConfirm, this._el);
        }
        block();
      };
      this.addEventListener('click', this._guard, true);
    }
  }

  override disconnected(): void {
    this._hold?.reset();
    this._hideReason?.();
    this._describe([]);
  }

  /** Uses hidden descriptions for these texts (and lets go of the old ones); their ids, space separated. */
  _describe(texts: string[]): string {
    const old = this._described;
    // the same texts, and their elements still there: nothing to do
    if (old && old.texts.length === texts.length && old.texts.every((t, i) => t === texts[i]) && old.ids.split(' ').every((id) => !id || this.ownerDocument.getElementById(id))) {
      return old.ids;
    }
    const ids = texts.map((t) => describe(t)).filter(Boolean).join(' ');
    old?.texts.forEach((t) => undescribe(t));
    this._described = texts.length ? { texts, ids } : undefined;
    return ids;
  }

  /** The screen reader texts. */
  _t(): typeof buttonTexts {
    return this.texts('Button', this.prop('locale') as Record<string, unknown> | undefined);
  }

  /** Disabled with a reason: focusable, aria-disabled. */
  _softDisabled(): boolean {
    const reason = this.prop('disabledReason');
    return !!this.prop('disabled') && typeof reason === 'string' && !!reason.trim();
  }

  /** The reason in a bubble, on hover and on keyboard focus (a title of the app's own stays the hint). */
  _reasonListeners(el: HTMLElement): void {
    const show = () => {
      if (this._softDisabled() && !this.prop('title')) this._hideReason = showReason(el, this.prop('disabledReason') as string);
    };
    el.addEventListener('pointerenter', show);
    el.addEventListener('focus', () => el.matches(':focus-visible') && show());
  }

  /** The hold settings of the current props, or null without hold. */
  _settings(): HoldSettings | null {
    return holdSettings(this.prop('hold'));
  }

  _engine(): Hold {
    if (!this._hold) {
      this._hold = createHold(() => this._settings() ?? holdSettings(true)!, {
        onChange: () => this.requestUpdate(),
        onStart: () => this.emit('hold-start'),
        onCancel: (percent) => {
          announce(this._t().holdCancel, this._el);
          this.emit('hold-cancel', { percent } satisfies HoldPercentDetail);
        },
        onProgress: (percent) => this.emit('hold-progress', { percent } satisfies HoldPercentDetail),
        onComplete: () => {
          this._armedAt = 0;
          announce(this._t().holdDone, this._el);
          this._holdDone = true;
          this._el?.click();
          this._holdDone = false;
        },
      });
    }
    return this._hold;
  }

  /** Listeners of the hold on the root part (they do nothing without hold). */
  _holdListeners(el: HTMLElement): void {
    const holdable = () => !!this._settings();
    const press = () => {
      if (holdable() && !this.prop('disabled') && !this.prop('loading')) this._engine().press();
    };
    const letGo = () => this._hold?.release();
    el.addEventListener('pointerdown', (e) => {
      this._pointerAt = Date.now();
      if ((e as PointerEvent).button === 0) press();
    });
    el.addEventListener('pointerup', () => {
      this._pointerAt = Date.now();
    });
    for (const type of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) el.addEventListener(type, letGo);
    el.addEventListener('keydown', (e) => {
      const k = e as KeyboardEvent;
      if (!holdable() || (k.key !== 'Enter' && k.key !== ' ')) return;
      k.preventDefault(); // no click from the key itself
      if (!k.repeat) press();
    });
    el.addEventListener('keyup', (e) => {
      const k = e as KeyboardEvent;
      if (!holdable() || (k.key !== 'Enter' && k.key !== ' ')) return;
      k.preventDefault();
      letGo();
    });
    // a long press on touch opens no menu
    el.addEventListener('contextmenu', (e) => holdable() && e.preventDefault());
  }

  override render(p: ElementProps<typeof EuiButton>): void {
    const tag = p.href ? 'a' : 'button';
    if (!this._el || this._el.localName !== tag) {
      const old = this._el;
      this._hideReason?.();
      this._el = h(tag);
      this._label = this._label ?? h('span');
      this._iconBox = this._iconBox ?? h('span');
      this._spinner = this._spinner ?? h('span', {}, [svgIcon(Loader2)]);
      this._fill = this._fill ?? h('span', { attrs: { 'aria-hidden': 'true' } });
      this._holdLabel = this._holdLabel ?? h('span');
      this._holdListeners(this._el);
      this._reasonListeners(this._el);
      this.own(this._el, old ?? null);
      this.drop(old);
      this.slotTarget('default', this._label);
      this.slotTarget('icon', this._iconBox);
    }
    const el = this._el;
    const part = this.parts(p);

    // icon: a built-in name, or slotted content
    if (this._iconName !== p.icon) {
      this._builtIn?.remove();
      this._builtIn = p.icon ? builtInIcon(p.icon) : null;
      if (this._builtIn) this._iconBox.prepend(this.mark(this._builtIn));
      this._iconName = p.icon;
    }
    const hasIcon = !!this._builtIn || this.hasSlotted('icon');
    const hasLabel = this.hasSlotted('default');
    const iconOnly = (hasIcon || p.loading) && !hasLabel;
    const size = p.size ?? this.config.componentSize ?? 'middle';
    const settings = holdSettings(p.hold);
    const hold = !!settings;
    if (!hold || p.disabled || p.loading) {
      this._hold?.reset();
      this._armedAt = 0;
    }
    const t = this.texts('Button', p.locale);
    // loading that starts while the button has focus: say so
    if (p.loading && this._wasLoading === false && el.isConnected && el.ownerDocument.activeElement === el) announce(t.loading, el);
    this._wasLoading = !!p.loading;
    const softDisabled = this._softDisabled();
    // another reason, or none: the open bubble no longer tells the truth
    const reason = softDisabled ? p.disabledReason : undefined;
    if (reason !== this._shownFor) this._hideReason?.();
    this._shownFor = reason;
    const progress = this._hold?.progress ?? 0;
    // the text while held (from the hold object), in place of the label
    const holdingText = p.hold && typeof p.hold === 'object' ? (p.hold as EuiButtonHold).holdingText : undefined;
    const showHoldText = !!settings && !!this._hold?.holding && typeof holdingText === 'string' && hasLabel;
    const look = buttonLook({ type: p.type, danger: p.danger, variant: p.variant, color: p.color, size, shape: p.shape, iconOnly, block: p.block, loading: p.loading, hold, softDisabled });
    this.applyPart(el, part('root', look.className, look.style));

    // children in order: the hold fill, spinner or icon, then the label
    const kids = [hold ? this._fill : null, p.loading ? this._spinner : hasIcon ? this._iconBox : null, showHoldText ? this._holdLabel : hasLabel ? this._label : null].filter(Boolean) as HTMLSpanElement[];
    for (const k of [this._fill, this._spinner, this._iconBox, this._label, this._holdLabel]) if (!kids.includes(k) && k.parentNode === el) el.removeChild(k);
    kids.forEach((k, i) => {
      if (el.childNodes[i] !== k) el.insertBefore(k, el.childNodes[i] ?? null);
    });
    if (settings) this.applyPart(this._fill, part('hold', BUTTON_PARTS.hold, holdFillStyle(progress, settings.direction, settings.color)));
    if (settings && showHoldText) {
      this.applyPart(this._holdLabel, part('label', BUTTON_PARTS.label));
      this._holdLabel.textContent = holdText(holdingText as string, holdState(progress, settings.duration));
    }
    if (p.loading) this.applyPart(this._spinner, part('spinner', BUTTON_PARTS.spinner));
    if (hasIcon) this.applyPart(this._iconBox, part('icon', BUTTON_PARTS.icon));
    if (hasLabel) this.applyPart(this._label, part('label', BUTTON_PARTS.label));

    const describedBy = this._describe([softDisabled ? (p.disabledReason as string) : '', hold && !p.disabled ? t.holdHint : ''].filter(Boolean));
    const common = {
      'aria-busy': p.loading ? 'true' : null,
      'aria-label': p.label ?? null,
      'aria-describedby': describedBy || null,
      title: p.title ?? null,
    };
    if (tag === 'a') {
      // a new tab gets no handle back to this page (rel noopener noreferrer), unless the app sets its own rel
      setAttrs(el, { ...common, href: p.disabled ? null : p.href, target: p.target ?? null, rel: p.rel ?? (p.target === '_blank' ? 'noopener noreferrer' : null), 'aria-disabled': p.disabled ? 'true' : null });
    } else {
      setAttrs(el, { ...common, type: p.htmlType, disabled: p.disabled && !softDisabled, 'aria-disabled': softDisabled ? 'true' : null, name: p.name ?? null, value: p.value ?? null });
    }
  }

  /**
   * Moves focus to the inner button / link.
   */
  override focus(options?: FocusOptions): void {
    this._el?.focus(options);
  }

  override click(): void {
    this._el?.click();
  }
}

EuiButton.define('eui-button');
