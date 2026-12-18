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
 *   Props: value, checked, default-checked, disabled, name, required, form, aria-label /
 *   aria-labelledby / aria-describedby. Slot: default (the label).
 *   Parts: root (the <label>), control (the input), indicator (the dot), label (data-slot="radio", ...).
 *   As a button (a group with option-type="button") the input is visually hidden and the root is the segment.
 *   Events: `change` (detail { checked: true, value }) on a lone radio, cancelable; the radios inside a
 *   group fire no change of their own. The `checked` property reads the current state.
 * <eui-radio-button>: the same, with preset key 'Radio.Button' on top of 'Radio'.
 *
 * <eui-radio-group>
 *   Props: options (JSON: plain values or { label, value, disabled }), value, default-value,
 *   option-type ('default' | 'button'), button-style ('outline' | 'solid'), size (button look),
 *   disabled, name (generated when not set), aria-label / aria-labelledby.
 *   Extra <eui-radio> children come after the options. Parts: root (data-slot="radio-group",
 *   role="radiogroup") and item (every radio's root).
 *   Events: `change` (detail { value }: the chosen value; a number option gives a number), cancelable.
 *   Preset key: 'Radio.Group'.
 */
import { CHOICE_PARTS, choiceInputClass, choiceRootClass, radioButtonClass, radioGroupClass } from '@klaveriuzent/essential-ui-core/recipes/choice.js';
import { EuiElement } from './base.ts';
import type { ElementProps, EventDefs, PartClassNames, PartStyles, PropDefs } from './base.ts';
import { h, setAttrs } from './dom.ts';
import { place } from './portal.ts';
import { groupOf, optionList, refreshMembers, sameValue, withItemLook } from './choice.ts';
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

    if (button) {
      this.applyPart(root, part('root', radioButtonClass({ size: state.size, checked, solid: state.buttonStyle === 'solid', disabled })));
      this.applyPart(input, part('control', 'sr-only'));
      // the text sits in the root next to the hidden input
      place(root, [input, this._label], [this._box, input, this._label, this._dot]);
    } else {
      this.applyPart(root, part('root', choiceRootClass(disabled)));
      this.applyPart(input, part('control', choiceInputClass('radio')));
      this.applyPart(this._dot, part('indicator', CHOICE_PARTS.dot));
      place(this._box, [input, this._dot], [input, this._dot]);
      const hasLabel = this.hasSlotted('default');
      place(root, [this._box, hasLabel && this._label], [this._box, this._label]);
    }
    this.applyPart(this._label, part('label', ''));

    setAttrs(input, {
      type: 'radio',
      id: p.id ?? null,
      name: (group ? state?.name : p.name) ?? null,
      value: p.value ?? null,
      required: !!p.required,
      form: p.form ?? null,
      disabled,
      'aria-label': p.label ?? null,
      'aria-labelledby': p.labelledby ?? null,
      'aria-describedby': p.describedby ?? null,
    });
    const initial = group ? checked : !!(p.defaultChecked ?? p.checked);
    if (input.defaultChecked !== initial) input.defaultChecked = initial;
    if (input.checked !== checked) input.checked = checked;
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
    label: { type: 'string', attribute: 'aria-label' },
    labelledby: { type: 'string', attribute: 'aria-labelledby' },
  } satisfies PropDefs;

  declare options: (string | number | ChoiceOption)[] | undefined;
  declare value: string | number | undefined;
  declare defaultValue: string | number | undefined;
  declare optionType: 'default' | 'button';
  declare buttonStyle: 'outline' | 'solid';
  declare size: 'large' | 'middle' | 'small' | undefined;
  declare disabled: boolean | undefined;
  declare name: string | undefined;
  declare label: string | undefined;
  declare labelledby: string | undefined;

  declare _value: ChoiceValue | undefined;
  declare _started: boolean | undefined;
  declare _seen: unknown;
  declare _autoName: string;
  declare _root: HTMLDivElement | undefined;
  declare _made: Map<string, EuiRadio> | undefined;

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
    };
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
      this._made = new Map();
      this.own(this._root);
      this.slotTarget('default', this._root);
    }
    this._current();
    const root = this._root;
    const made = this._made as Map<string, EuiRadio>;
    const part = this.parts(p);
    this.applyPart(root, part('root', radioGroupClass(p.optionType === 'button' ? 'button' : 'default')));
    setAttrs(root, { role: 'radiogroup', 'aria-label': p.label ?? null, 'aria-labelledby': p.labelledby ?? null });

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
      if (radio.textContent !== o.label) radio.textContent = o.label;
      kids.push(radio);
    }
    for (const [key, radio] of made) {
      if (keep.has(key)) continue;
      radio.remove();
      made.delete(key);
    }
    place(root, kids, [...made.values()]);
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
