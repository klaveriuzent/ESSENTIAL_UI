/*
 * <eui-radio>, <eui-radio-button> and <eui-radio-group>: the Radio component (and Radio.Button,
 * Radio.Group) as custom elements.
 *   <eui-radio-group name="delivery" options='[{"label":"Pickup","value":"pickup"},{"label":"Courier","value":"courier"}]' value="pickup"></eui-radio-group>
 *   <eui-radio-group option-type="button" button-style="solid" size="small" options='["Daily","Weekly","Monthly"]'></eui-radio-group>
 *   <eui-radio-group name="priority"><eui-radio value="low">Low</eui-radio><eui-radio value="high">High</eui-radio></eui-radio-group>
 *
 * <eui-radio>
 *   A native <input type="radio"> inside: the radios of a group share one name, so the arrow keys move
 *   the choice and a form post sends the chosen value. On its own a radio is controlled with `checked`
 *   or starts from `default-checked`; like a native radio, clicking it again does not uncheck it (and
 *   checking it unchecks the other lone radios of the same name). `id` moves to the inner input.
 *   Props: value, checked, default-checked, disabled, name, required, form, status ('error' marks the
 *   input aria-invalid; inside a group it follows the group), description (text under the label),
 *   disabled-reason (why it is disabled: shown under the label while disabled; both linked with
 *   aria-describedby, a tooltip in the button look), aria-label / aria-labelledby / aria-describedby.
 *   Slot: default (the label).
 *   Parts: root (the <label>), control (the input), indicator (the dot), label (data-slot="radio", ...).
 *   As a button (a group with option-type="button") the input is visually hidden and the root is the segment.
 *   Events: `change` (detail { checked: true, value }) on a lone radio, cancelable; the radios inside a
 *   group fire no change of their own. The `checked` property reads the current state.
 * <eui-radio-button>: the same, with preset key 'Radio.Button' on top of 'Radio'.
 *
 * <eui-radio-group>
 *   Props: options (JSON: plain values or { label, value, disabled, description, disabledReason }),
 *   value, default-value, option-type ('default' | 'button'), button-style ('outline' | 'solid'), size
 *   (button look), disabled, name (generated when not set), status ('error' marks the group and every
 *   radio aria-invalid), aria-label / aria-labelledby / aria-describedby (an <eui-form-item> links its
 *   help / error text there and sets aria-required on a required group).
 *   Extra <eui-radio> children come after the options. Parts: root (data-slot="radio-group",
 *   role="radiogroup"), item (every radio's root) and thumb (button look: the background that slides to
 *   the chosen segment).
 *   Events: `change` (detail { value }: the chosen value; a number option gives a number), cancelable.
 *   Preset key: 'Radio.Group'.
 */
import { CHOICE_PARTS, choiceInputClass, choiceRootClass, radioButtonClass, radioGroupClass, radioThumbClass } from '@klaveriuzent/essential-ui-core/recipes/choice.js';
import { EuiElement } from './base.ts';
import type { ElementProps, EventDefs, PartClassNames, PartStyles, PropDefs } from './base.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { h, setAttrs } from './dom.ts';
import { place } from './portal.ts';
import { choiceDescription, groupOf, optionList, refreshMembers, sameValue, withItemLook } from './choice.ts';
import type { ChoiceGroupHost, ChoiceOption, ChoiceValue } from './choice.ts';

/** detail of a lone radio's change event (cancelable) */
export interface RadioChangeDetail {
  checked: true;
  /** the radio's value attribute, when it has one */
  value: string | undefined;
}

/** detail of a radio group's change event: the chosen value (cancelable) */
export interface RadioGroupChangeDetail {
  value: ChoiceValue;
}

const GROUP = 'eui-radio-group';
const MEMBERS = 'eui-radio, eui-radio-button';

let groups = 0;

export class EuiRadio extends EuiElement {
  static override part = 'radio';
  static override preset = 'Radio';
  static override events = {
    change: "import('./radio.js').RadioChangeDetail",
  } satisfies EventDefs;
  static override props = {
    value: { type: 'string' },
    checked: { type: 'boolean' },
    defaultChecked: { type: 'boolean', attribute: 'default-checked' },
    disabled: { type: 'boolean' },
    name: { type: 'string' },
    required: { type: 'boolean' },
    form: { type: 'string' },
    status: { type: 'string', tsType: "'error' | 'warning' | ''" },
    description: { type: 'string' },
    disabledReason: { type: 'string', attribute: 'disabled-reason' },
    id: { type: 'string', consume: true },
    label: { type: 'string', attribute: 'aria-label' },
    labelledby: { type: 'string', attribute: 'aria-labelledby' },
    describedby: { type: 'string', attribute: 'aria-describedby' },
  } satisfies PropDefs;

  // Props (accessors made by define(); `checked` gets its own accessor below)
  declare value: string | undefined;
  declare checked: boolean | undefined;
  declare defaultChecked: boolean | undefined;
  declare disabled: boolean | undefined;
  declare name: string | undefined;
  declare required: boolean | undefined;
  declare form: string | undefined;
  declare status: 'error' | 'warning' | '' | undefined;
  declare description: string | undefined;
  declare disabledReason: string | undefined;
  declare label: string | undefined;
  declare labelledby: string | undefined;
  declare describedby: string | undefined;

  // Internal state
  declare _checked: boolean | undefined;
  declare _seen: unknown;
  declare _onReset: ((e: Event) => void) | undefined;
  declare _root: HTMLLabelElement | undefined;
  declare _box: HTMLSpanElement;
  declare _input: HTMLInputElement;
  declare _dot: HTMLSpanElement;
  declare _label: HTMLSpanElement;
  /** label + description column, and the description (only while there is one) */
  declare _text: HTMLSpanElement;
  declare _desc: HTMLSpanElement;

  override connected(): void {
    if (this._onReset) document.addEventListener('reset', this._onReset, true);
  }

  override disconnected(): void {
    if (this._onReset) document.removeEventListener('reset', this._onReset, true);
  }

  _build(): void {
    this._input = h('input', { attrs: { type: 'radio' } });
    this._input.addEventListener('change', (e) => {
      e.stopPropagation();
      this._onSelect();
    });
    this._input.addEventListener('input', (e) => e.stopPropagation());
    this._dot = h('span', { attrs: { 'aria-hidden': 'true' } });
    this._box = h('span', { className: CHOICE_PARTS.wrapper }, [this._input, this._dot]);
    this._label = h('span');
    this._text = h('span');
    this._desc = choiceDescription.make();
    this._root = h('label');
    this.own(this._root);
    this.slotTarget('default', this._label);
    this._onReset = (e: Event) => {
      if (!this._input.form || e.target !== this._input.form) return;
      setTimeout(() => {
        this._checked = this._input.checked;
        this.requestUpdate();
      }, 0);
    };
    document.addEventListener('reset', this._onReset, true);
  }

  _group(): EuiRadioGroup | null {
    return groupOf<EuiRadioGroup>(this, GROUP);
  }

  _onSelect(): void {
    const group = this._group();
    const value = this.prop('value');
    if (group) {
      group._select(value);
    } else if (this.emit('change', { checked: true, value } satisfies RadioChangeDetail, { cancelable: true })) {
      this._checked = true;
      // the browser unchecked the other radios of this name: so do the lone elements
      const name = this.prop('name');
      if (name) {
        for (const other of document.querySelectorAll<EuiRadio>(MEMBERS)) {
          if (other === this || other._group() || other.prop('name') !== name || other._checked !== true) continue;
          other._checked = false;
          other.requestUpdate();
        }
      }
    }
    this.requestUpdate();
  }

  override render(p: ElementProps<typeof EuiRadio>): void {
    if (!this._root) this._build();
    const group = this._group();
    const state = group?._memberState();
    if (this._checked === undefined) {
      this._checked = !!(p.checked ?? p.defaultChecked);
      this._seen = p.checked;
    } else if (p.checked !== this._seen) {
      this._checked = !!p.checked;
      this._seen = p.checked;
    }
    const checked = group ? sameValue(group._current(), p.value) : this._checked;
    const disabled = !!(p.disabled ?? state?.disabled);
    const part = this.parts(withItemLook(p, group));
    const root = this._root as HTMLLabelElement;
    const input = this._input;
    const button = state?.optionType === 'button';
    const reason = disabled ? p.disabledReason : undefined;
    const described = choiceDescription.fill(this._desc, p.description, reason);
    const dim = described && disabled && !button ? CHOICE_PARTS.dimmed : undefined;
    const status = p.status || state?.status;

    if (button) {
      this.applyPart(root, part('root', radioButtonClass({ size: state.size, checked, solid: state.buttonStyle === 'solid', disabled, thumbReady: state.thumbReady })));
      this.applyPart(input, part('control', 'sr-only'));
      // the text sits in the root next to the hidden input; a description is a tooltip (and read with the radio)
      this._desc.className = 'sr-only';
      place(root, [input, this._label, described && this._desc], [this._box, input, this._label, this._dot, this._text, this._desc]);
      setAttrs(root, { title: [p.description, reason].filter(Boolean).join(' \u2013 ') || null });
    } else {
      this.applyPart(root, part('root', choiceRootClass(disabled, described)));
      this._box.className = cx(CHOICE_PARTS.wrapper, dim);
      this._desc.className = CHOICE_PARTS.description;
      this.applyPart(input, part('control', choiceInputClass('radio')));
      this.applyPart(this._dot, part('indicator', CHOICE_PARTS.dot));
      place(this._box, [input, this._dot], [input, this._dot]);
      const hasLabel = this.hasSlotted('default');
      if (described) {
        this._text.className = CHOICE_PARTS.text;
        place(this._text, [hasLabel && this._label, this._desc], [this._label, this._desc]);
        place(root, [this._box, this._text], [this._box, input, this._label, this._desc, this._text]);
      } else place(root, [this._box, hasLabel && this._label], [this._box, input, this._label, this._desc, this._text]);
      setAttrs(root, { title: null });
    }
    this.applyPart(this._label, part('label', dim ?? ''));

    setAttrs(input, {
      type: 'radio',
      id: p.id ?? null,
      name: (group ? state?.name : p.name) ?? null,
      value: p.value ?? null,
      required: !!p.required,
      form: p.form ?? null,
      disabled,
      'aria-invalid': status === 'error' ? 'true' : null,
      'aria-label': p.label ?? null,
      'aria-labelledby': p.labelledby ?? null,
      'aria-describedby': [p.describedby, described && this._desc.id].filter(Boolean).join(' ') || null,
    });
    const initial = group ? checked : !!(p.defaultChecked ?? p.checked);
    if (input.defaultChecked !== initial) input.defaultChecked = initial;
    if (input.checked !== checked) input.checked = checked;
    // button look: the group's background slides to the chosen segment
    if (button && checked) group?._placeThumb(root);
  }

  /** Moves focus to the inner input. */
  override focus(options?: FocusOptions): void {
    this._input?.focus(options);
  }

  override blur(): void {
    this._input?.blur();
  }
}

export class EuiRadioButton extends EuiRadio {
  static override preset = 'Radio.Button';
  static override basePresets = ['Radio'];
}

/** What a radio group gives its members. */
interface RadioMemberState {
  disabled: boolean;
  name: string | undefined;
  classNames: PartClassNames | undefined;
  styles: PartStyles | undefined;
  optionType: 'default' | 'button';
  buttonStyle: 'outline' | 'solid';
  size: 'large' | 'middle' | 'small';
  /** button look: the group's sliding thumb draws the chosen segment's background */
  thumbReady: boolean;
  status: string | undefined;
}

export class EuiRadioGroup extends EuiElement implements ChoiceGroupHost {
  static override part = 'radio-group';
  static override preset = 'Radio.Group';
  static override events = {
    change: "import('./radio.js').RadioGroupChangeDetail",
  } satisfies EventDefs;
  static override props = {
    options: { type: 'json', tsType: "(string | number | import('./choice.js').ChoiceOption)[]" },
    value: { type: 'string', tsType: 'string | number' },
    defaultValue: { type: 'string', attribute: 'default-value', tsType: 'string | number' },
    optionType: { type: 'string', attribute: 'option-type', default: 'default', tsType: "'default' | 'button'" },
    buttonStyle: { type: 'string', attribute: 'button-style', default: 'outline', tsType: "'outline' | 'solid'" },
    size: { type: 'string', tsType: "'large' | 'middle' | 'small'" },
    disabled: { type: 'boolean' },
    name: { type: 'string' },
    status: { type: 'string', tsType: "'error' | 'warning' | ''" },
    label: { type: 'string', attribute: 'aria-label' },
    labelledby: { type: 'string', attribute: 'aria-labelledby' },
    describedby: { type: 'string', attribute: 'aria-describedby' },
  } satisfies PropDefs;

  declare options: (string | number | ChoiceOption)[] | undefined;
  declare value: string | number | undefined;
  declare defaultValue: string | number | undefined;
  declare optionType: 'default' | 'button';
  declare buttonStyle: 'outline' | 'solid';
  declare size: 'large' | 'middle' | 'small' | undefined;
  declare disabled: boolean | undefined;
  declare name: string | undefined;
  declare status: 'error' | 'warning' | '' | undefined;
  declare label: string | undefined;
  declare labelledby: string | undefined;
  declare describedby: string | undefined;

  declare _value: ChoiceValue | undefined;
  declare _started: boolean | undefined;
  declare _seen: unknown;
  declare _autoName: string;
  declare _root: HTMLDivElement | undefined;
  declare _made: Map<string, EuiRadio> | undefined;
  /** button look: the background that slides to the chosen segment, and where it sits (null: not measured) */
  declare _thumb: HTMLSpanElement | undefined;
  declare _box: { left: number; top: number; width: number; height: number } | null | undefined;
  declare _resize: ResizeObserver | undefined;

  constructor() {
    super();
    this._autoName = `eui-radio-${++groups}`;
  }

  /** The chosen value, taking over a new `value` prop. */
  _current(): ChoiceValue | undefined {
    const v = this.prop('value');
    if (!this._started) {
      this._started = true;
      this._value = v ?? this.prop('defaultValue');
      this._seen = v;
    } else if (v !== this._seen) {
      this._value = v;
      this._seen = v;
    }
    return this._value;
  }

  _memberState(): RadioMemberState {
    return {
      disabled: !!this.prop('disabled'),
      name: this.prop('name') ?? this._autoName,
      classNames: this.prop('classNames'),
      styles: this.prop('styles'),
      optionType: this.prop('optionType') === 'button' ? 'button' : 'default',
      buttonStyle: this.prop('buttonStyle') === 'solid' ? 'solid' : 'outline',
      size: this.prop('size') ?? this.config.componentSize ?? 'middle',
      thumbReady: this.prop('optionType') === 'button' && !!this._box,
      status: this.prop('status'),
    };
  }

  /** Button look: moves the sliding background to the chosen segment (its root, a <label>). */
  _placeThumb(segment: HTMLElement): void {
    const root = this._root;
    const thumb = this._thumb;
    if (!root || !thumb || this.prop('optionType') !== 'button' || !root.contains(segment)) return;
    const box = segment.offsetWidth ? { left: segment.offsetLeft, top: segment.offsetTop, width: segment.offsetWidth, height: segment.offsetHeight } : null;
    const was = this._box;
    this._box = box;
    if (box) {
      this.applyPart(thumb, this.parts(this.props)('thumb', radioThumbClass(this.prop('buttonStyle') === 'solid'), box));
      thumb.setAttribute('aria-hidden', 'true');
      if (thumb.parentNode !== root) root.prepend(thumb);
    } else thumb.remove();
    // the segments draw their own background while there is no thumb, and leave it out once there is
    if (!!box !== !!was) refreshMembers(this, GROUP, MEMBERS);
  }

  override connected(): void {
    if (typeof ResizeObserver === 'undefined' || this._resize) return;
    this._resize = new ResizeObserver(() => {
      const chosen = this._root?.querySelector<HTMLInputElement>('input[type="radio"]:checked')?.closest<HTMLElement>('[data-slot="radio"]');
      if (chosen) this._placeThumb(chosen);
    });
    if (this._root) this._resize.observe(this._root);
  }

  override disconnected(): void {
    this._resize?.disconnect();
    this._resize = undefined;
  }

  /** A member was chosen. */
  _select(value: ChoiceValue | undefined): void {
    if (value === undefined) return;
    // a value from a radio's attribute is text: use the option's own value (a number stays a number)
    const own = optionList(this.prop('options')).find((o) => sameValue(o.value, value))?.value ?? value;
    if (this.emit('change', { value: own } satisfies RadioGroupChangeDetail, { cancelable: true })) this._value = own;
    this.requestUpdate();
  }

  override render(p: ElementProps<typeof EuiRadioGroup>): void {
    if (!this._root) {
      this._root = h('div', { attrs: { role: 'radiogroup' } });
      this._thumb = h('span');
      this._made = new Map();
      this.own(this._root);
      this._resize?.observe(this._root);
      this.slotTarget('default', this._root);
    }
    this._current();
    const root = this._root;
    const made = this._made as Map<string, EuiRadio>;
    const part = this.parts(p);
    this.applyPart(root, part('root', radioGroupClass(p.optionType === 'button' ? 'button' : 'default')));
    setAttrs(root, {
      role: 'radiogroup',
      'aria-label': p.label ?? null,
      'aria-labelledby': p.labelledby ?? null,
      'aria-describedby': p.describedby ?? null,
      'aria-invalid': p.status === 'error' ? 'true' : null,
    });

    const kids: EuiRadio[] = [];
    const keep = new Set<string>();
    for (const o of optionList(p.options)) {
      const key = String(o.value);
      keep.add(key);
      let radio = made.get(key);
      if (!radio) {
        radio = this.mark(document.createElement('eui-radio') as EuiRadio);
        made.set(key, radio);
      }
      radio.value = key;
      radio.disabled = o.disabled || undefined;
      radio.description = o.description || undefined;
      radio.disabledReason = o.disabledReason || undefined;
      if (radio.textContent !== o.label) radio.textContent = o.label;
      kids.push(radio);
    }
    for (const [key, radio] of made) {
      if (keep.has(key)) continue;
      radio.remove();
      made.delete(key);
    }
    place(root, kids, [...made.values()]);
    // no button look, or nothing chosen: no sliding background (a chosen segment places it when it draws)
    if (p.optionType !== 'button' || this._current() === undefined) {
      this._thumb?.remove();
      this._box = null;
    }
    refreshMembers(this, GROUP, MEMBERS);
  }
}

EuiRadio.define('eui-radio');
EuiRadioButton.define('eui-radio-button');
EuiRadioGroup.define('eui-radio-group');

// the `checked` property reads the current state; setting it (or the attribute) replaces it
for (const C of [EuiRadio, EuiRadioButton])
  Object.defineProperty(C.prototype, 'checked', {
    configurable: true,
    get(this: EuiRadio) {
      const group = this._group();
      if (group) return sameValue(group._current(), this.prop('value'));
      return this._checked ?? !!(this.prop('checked') ?? this.prop('defaultChecked'));
    },
    set(this: EuiRadio, v: unknown) {
      this._own.checked = v;
      this._checked = !!v;
      this._seen = v;
      this.requestUpdate();
    },
  });

// the group's `value` property reads the chosen value; setting it (or the attribute) replaces them
Object.defineProperty(EuiRadioGroup.prototype, 'value', {
  configurable: true,
  get(this: EuiRadioGroup) {
    return this._current();
  },
  set(this: EuiRadioGroup, v: unknown) {
    this._own.value = v;
    // taken over even when it equals the last value set (the user changed it since)
    this._seen = {};
    this.requestUpdate();
  },
});
