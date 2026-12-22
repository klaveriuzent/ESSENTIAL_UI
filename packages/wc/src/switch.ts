/*
 * <eui-switch>: the Switch component as a custom element.
 *   <eui-switch checked aria-label="Email notifications"></eui-switch>
 *   <eui-switch checked-children="On" un-checked-children="Off" size="small"></eui-switch>
 *   <eui-switch variant="segmented" checked-children="EN" un-checked-children="ID"></eui-switch>
 *   <eui-switch name="notify" default-checked></eui-switch>
 *
 * The root is a native <button role="switch" aria-checked>, so Space and Enter toggle it and screen
 * readers announce the state. `id` moves to the button, so <label for="..."> names it.
 * Form: with `name`, a hidden input sends `value` (default "true") while the switch is on, like a
 * checkbox; a form reset goes back to the starting state.
 * Props: checked, default-checked, size ('default' | 'small'), loading (spinner, not clickable),
 * disabled, checked-children / un-checked-children (text inside; segmented: the right / left label,
 * default the locale's On / Off), variant ('pill' | 'segmented'), name, value, form, locale (JSON,
 * { on, off }), aria-label / aria-labelledby / aria-describedby.
 * Slots: slot="checked" / slot="unchecked": any content (an icon, markup) shown instead of
 * checked-children / un-checked-children, e.g. <svg slot="checked" ...>.
 * Parts: root (the button, also the track), label, thumb; segmented: option, and thumb is the primary fill
 * that slides to the current side (data-slot="switch", ...).
 * Events: `change` (detail { checked }: the new state), cancelable. When no listener cancels it the
 * element takes the new state itself; frameworks that bind `checked` keep it controlled as in React.
 * The `checked` property reads the current state. Methods: focus(), blur().
 */
import { SWITCH_PARTS, SWITCH_SEGMENTED_ROOT, SWITCH_SEGMENTED_THUMB, switchLabelClass, switchOptionClass, switchRootClass, switchSpinnerClass, switchThumbClass } from '@klaveriuzent/essential-ui-core/recipes/switch.js';
import { Check, Loader2 } from '@klaveriuzent/essential-ui-core/icons.js';
import switchTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Switch.js';
import { EuiElement } from './base.ts';
import type { ElementProps, EventDefs, PropDefs } from './base.ts';
import { h, setAttrs, svgIcon } from './dom.ts';
import { place } from './portal.ts';

/** detail of the change event: the state it asks for (cancelable) */
export interface SwitchChangeDetail {
  checked: boolean;
}

export class EuiSwitch extends EuiElement {
  static override part = 'switch';
  static override preset = 'Switch';
  static override defaultTexts = { Switch: switchTexts };
  static override events = {
    change: "import('./switch.js').SwitchChangeDetail",
  } satisfies EventDefs;
  static override props = {
    checked: { type: 'boolean' },
    defaultChecked: { type: 'boolean', attribute: 'default-checked' },
    size: { type: 'string', default: 'default', tsType: "'default' | 'small'" },
    loading: { type: 'boolean', default: false },
    disabled: { type: 'boolean' },
    checkedChildren: { type: 'string', attribute: 'checked-children' },
    unCheckedChildren: { type: 'string', attribute: 'un-checked-children' },
    variant: { type: 'string', default: 'pill', tsType: "'pill' | 'segmented'" },
    name: { type: 'string' },
    value: { type: 'string' },
    form: { type: 'string' },
    locale: { type: 'json', tsType: '{ on?: string; off?: string }' },
    id: { type: 'string', consume: true },
    label: { type: 'string', attribute: 'aria-label' },
    labelledby: { type: 'string', attribute: 'aria-labelledby' },
    describedby: { type: 'string', attribute: 'aria-describedby' },
  } satisfies PropDefs;

  // Props (accessors made by define(); `checked` gets its own accessor below)
  declare checked: boolean | undefined;
  declare defaultChecked: boolean | undefined;
  declare size: 'default' | 'small';
  declare loading: boolean;
  declare disabled: boolean | undefined;
  declare checkedChildren: string | undefined;
  declare unCheckedChildren: string | undefined;
  declare variant: 'pill' | 'segmented';
  declare name: string | undefined;
  declare value: string | undefined;
  declare form: string | undefined;
  declare locale: { on?: string; off?: string } | undefined;
  declare label: string | undefined;
  declare labelledby: string | undefined;
  declare describedby: string | undefined;

  // Internal state
  declare _checked: boolean | undefined;
  declare _seen: unknown;
  declare _onReset: ((e: Event) => void) | undefined;
  // made on the first render
  declare _root: HTMLButtonElement | undefined;
  declare _label: HTMLSpanElement;
  declare _thumb: HTMLSpanElement;
  declare _off: HTMLSpanElement;
  declare _on: HTMLSpanElement;
  declare _hidden: HTMLInputElement;
  /** hold the content of slot="checked" / slot="unchecked" */
  declare _onSlot: HTMLSpanElement;
  declare _offSlot: HTMLSpanElement;
  /** the text shown in a part while its slot is empty */
  declare _texts: Map<Element, Text>;
  /** the icon drawn in the knob / the current side ('check', 'loading' or ''), and its node */
  declare _iconKey: string | undefined;
  declare _icon: SVGSVGElement | null | undefined;
  /** segmented: where the sliding fill sits (the current side's box), null before it can be measured */
  declare _box: { left: number; width: number } | null | undefined;
  /** segmented: measures again when a side changes size (web font loaded, a hidden parent shown) */
  declare _resize: ResizeObserver | undefined;

  override connected(): void {
    if (this._onReset) document.addEventListener('reset', this._onReset, true);
  }

  override disconnected(): void {
    if (this._onReset) document.removeEventListener('reset', this._onReset, true);
  }

  /** segmented: the current side's box, or null while it is not laid out. */
  _measure(side: HTMLElement): { left: number; width: number } | null {
    return side.isConnected && side.offsetWidth ? { left: side.offsetLeft, width: side.offsetWidth } : null;
  }

  _build(): void {
    this._root = h('button', { attrs: { type: 'button', role: 'switch' }, on: { click: () => this._toggle() } });
    this._label = h('span');
    this._thumb = h('span');
    this._off = h('span');
    this._on = h('span');
    this._hidden = h('input', { attrs: { type: 'hidden' } });
    this._onSlot = h('span', { className: 'inline-flex items-center' });
    this._offSlot = h('span', { className: 'inline-flex items-center' });
    this._texts = new Map();
    this.slotTarget('checked', this._onSlot);
    this.slotTarget('unchecked', this._offSlot);
    this.own(this._root);
    if (typeof ResizeObserver !== 'undefined') {
      this._resize = new ResizeObserver(() => {
        if (this.prop('variant') !== 'segmented') return;
        const box = this._measure(this._checked ? this._on : this._off);
        if (box?.left !== this._box?.left || box?.width !== this._box?.width) this.requestUpdate();
      });
      this._resize.observe(this._off);
      this._resize.observe(this._on);
    }
    // a form reset: back to the starting state
    this._onReset = (e: Event) => {
      if (!this._hidden.form || e.target !== this._hidden.form) return;
      setTimeout(() => {
        this._checked = !!(this.prop('defaultChecked') ?? this.prop('checked'));
        this.requestUpdate();
      }, 0);
    };
    document.addEventListener('reset', this._onReset, true);
  }

  /** Shows in `target` the icon, else the slot's content, else `text`. */
  _content(target: Element, on: boolean, text: string, icon: Node | null): void {
    const holder = on ? this._onSlot : this._offSlot;
    let node = this._texts.get(target);
    if (!node) this._texts.set(target, (node = document.createTextNode('')));
    if (node.data !== text) node.data = text;
    const want = icon ?? (this.hasSlotted(on ? 'checked' : 'unchecked') ? holder : node);
    place(target, [want], [icon, this._onSlot, this._offSlot, node]);
  }

  _toggle(): void {
    if (this.prop('loading') || this.prop('disabled')) return;
    const checked = !this._checked;
    if (this.emit('change', { checked } satisfies SwitchChangeDetail, { cancelable: true })) this._checked = checked;
    this.requestUpdate();
  }

  override render(p: ElementProps<typeof EuiSwitch>): void {
    if (!this._root) this._build();
    if (this._checked === undefined) {
      this._checked = !!(p.checked ?? p.defaultChecked);
      this._seen = p.checked;
    } else if (p.checked !== this._seen) {
      this._checked = !!p.checked;
      this._seen = p.checked;
    }
    const on = this._checked;
    const small = p.size === 'small';
    const loading = !!p.loading;
    const root = this._root as HTMLButtonElement;
    const part = this.parts(p);
    const segmented = p.variant === 'segmented';

    // the icon: a spinner while loading; the pill's knob shows a check when on (default size)
    const key = loading ? 'loading' : on && !small && !segmented ? 'check' : '';
    if (this._iconKey !== key) {
      this._icon?.remove();
      this._icon =
        key === 'loading'
          ? svgIcon(Loader2, { className: segmented ? SWITCH_PARTS.segmentedSpinner : switchSpinnerClass(small) })
          : key === 'check'
            ? svgIcon(Check, { strokeWidth: 3.5, className: SWITCH_PARTS.check })
            : null;
      this._iconKey = key;
    }
    const icon = this._icon ?? null;

    if (segmented) {
      const t = this.texts('Switch', p.locale);
      this.applyPart(root, part('root', SWITCH_SEGMENTED_ROOT));
      const all = [this._label, this._thumb, this._off, this._on];
      const sides = [
        [this._off, !on, p.unCheckedChildren ?? t.off],
        [this._on, on, p.checkedChildren ?? t.on],
      ] as const;
      const paint = (thumbReady: boolean) => {
        for (const [side, active] of sides) this.applyPart(side, part('option', switchOptionClass({ active, small, thumbReady })));
      };
      // the sides first (the thumb stays where it is, so it can slide), then the fill on the current side
      if (this._off.parentNode !== root) place(root, [this._off, this._on], all);
      paint(!!this._box);
      for (const [side, active, text] of sides) this._content(side, side === this._on, text, active ? icon : null);
      const box = this._measure(on ? this._on : this._off);
      if (box) this.applyPart(this._thumb, part('thumb', SWITCH_SEGMENTED_THUMB, box));
      place(root, box ? [this._thumb, this._off, this._on] : [this._off, this._on], all);
      if (!!box !== !!this._box) paint(!!box);
      this._box = box;
    } else {
      this._box = null;
      this.applyPart(root, part('root', switchRootClass({ checked: on, small })));
      place(root, [this._label, this._thumb], [this._label, this._thumb, this._off, this._on]);
      this.applyPart(this._label, part('label', switchLabelClass({ checked: on, small })));
      this.applyPart(this._thumb, part('thumb', switchThumbClass({ checked: on, small })));
      this._content(this._label, on, (on ? p.checkedChildren : p.unCheckedChildren) ?? '', null);
      place(this._thumb, [icon], [icon]);
    }
    setAttrs(root, {
      type: 'button',
      role: 'switch',
      id: p.id ?? null,
      'aria-checked': on ? 'true' : 'false',
      'aria-busy': loading ? 'true' : null,
      disabled: !!p.disabled || loading,
      'aria-label': p.label ?? null,
      'aria-labelledby': p.labelledby ?? null,
      'aria-describedby': p.describedby ?? null,
    });

    // form post: the value while on, nothing while off (like a checkbox)
    if (p.name) {
      this.own(this._hidden);
      setAttrs(this._hidden, { type: 'hidden', name: p.name, value: p.value ?? 'true', form: p.form ?? null, disabled: !on || !!p.disabled });
    } else this.drop(this._hidden);
  }

  /** Moves focus to the switch. */
  override focus(options?: FocusOptions): void {
    this._root?.focus(options);
  }

  override blur(): void {
    this._root?.blur();
  }
}

EuiSwitch.define('eui-switch');

// the `checked` property reads the current state; setting it (or the attribute) replaces it
Object.defineProperty(EuiSwitch.prototype, 'checked', {
  configurable: true,
  get(this: EuiSwitch) {
    return this._checked ?? !!(this.prop('checked') ?? this.prop('defaultChecked'));
  },
  set(this: EuiSwitch, v: unknown) {
    this._own.checked = v;
    this._checked = !!v;
    this._seen = v;
    this.requestUpdate();
  },
});
