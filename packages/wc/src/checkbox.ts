/*
 * <eui-checkbox> and <eui-checkbox-group>: the Checkbox component (and Checkbox.Group) as custom elements.
 *   <eui-checkbox name="agree" required>I agree to the terms</eui-checkbox>
 *   <eui-checkbox indeterminate>Select all</eui-checkbox>
 *   <eui-checkbox-group name="items" options='["Office chairs","Printer toner"]' value='["Printer toner"]'></eui-checkbox-group>
 *
 * <eui-checkbox>
 *   A native <input type="checkbox"> inside, so Space toggles it, a form post sends `value` (default
 *   "on") under `name` while it is checked, required works and a form reset goes back to the start.
 *   `id` moves to the inner input, so <label for="..."> points at it.
 *   Props: checked, default-checked, indeterminate, disabled, value, name, required, form, status
 *   ('error' marks the input aria-invalid), description (text under the label), disabled-reason (why it
 *   is disabled: shown under the label while disabled; both linked with aria-describedby),
 *   aria-label / aria-labelledby / aria-describedby.
 *   Slot: default (the label). Parts: root (the <label>), control (the input), indicator (the check /
 *   dash), label (data-slot="checkbox", "checkbox-control", ...).
 *   Events: `change` (detail { checked, value }), cancelable. When no listener cancels it the element
 *   takes the new state itself; frameworks that bind `checked` keep it controlled as in React.
 *   The `checked` property reads the current state. Methods: focus(), blur().
 *
 * <eui-checkbox-group>
 *   Props: options (JSON: plain values or { label, value, disabled, description, disabledReason }),
 *   value / default-value (JSON array), disabled, name (given to every checkbox, so a form post sends
 *   each checked value), status ('error' marks the group and every checkbox aria-invalid, like a
 *   checkbox inside an invalid form field), aria-label / aria-labelledby / aria-describedby (an
 *   <eui-form-item> links its help / error text there). Extra <eui-checkbox value="..."> children come after the options.
 *   Parts: root (data-slot="checkbox-group", role="group") and item (every checkbox's root).
 *   Events: `change` (detail { value }: the checked values in the options' order), cancelable. The
 *   checkboxes inside fire no change of their own. Preset key: 'Checkbox.Group'.
 */
import { CHOICE_GROUP_CLASS, CHOICE_PARTS, checkDrawn, choiceInputClass, choiceRootClass, drawCheck } from '@klaveriuzent/essential-ui-core/recipes/choice.js';
import { Check, Minus } from '@klaveriuzent/essential-ui-core/icons.js';
import { EuiElement } from './base.ts';
import type { ElementProps, EventDefs, PartClassNames, PartStyles, PropDefs } from './base.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { h, setAttrs, svgIcon } from './dom.ts';
import { place } from './portal.ts';
import { choiceDescription, groupOf, optionList, refreshMembers, sameValue, withItemLook } from './choice.ts';
import type { ChoiceGroupHost, ChoiceOption, ChoiceValue } from './choice.ts';

/** detail of a checkbox's change event: the state it asks for (cancelable) */
export interface CheckboxChangeDetail {
  checked: boolean;
  /** the checkbox's value attribute, when it has one */
  value: string | undefined;
}

/** detail of a checkbox group's change event: the checked values (cancelable) */
export interface CheckboxGroupChangeDetail {
  value: ChoiceValue[];
}

const GROUP = 'eui-checkbox-group';
const MEMBER = 'eui-checkbox';

export class EuiCheckbox extends EuiElement {
  static override part = 'checkbox';
  static override preset = 'Checkbox';
  static override events = {
    change: "import('./checkbox.js').CheckboxChangeDetail",
  } satisfies EventDefs;
  static override props = {
    checked: { type: 'boolean' },
    defaultChecked: { type: 'boolean', attribute: 'default-checked' },
    indeterminate: { type: 'boolean', default: false },
    disabled: { type: 'boolean' },
    value: { type: 'string' },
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
  declare checked: boolean | undefined;
  declare defaultChecked: boolean | undefined;
  declare indeterminate: boolean;
  declare disabled: boolean | undefined;
  declare value: string | undefined;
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
  /** the current state (undefined before the first render) */
  declare _checked: boolean | undefined;
  /** the `checked` prop last taken over */
  declare _seen: unknown;
  declare _onReset: ((e: Event) => void) | undefined;
  // made on the first render
  declare _root: HTMLLabelElement | undefined;
  declare _box: HTMLSpanElement;
  declare _input: HTMLInputElement;
  declare _check: SVGSVGElement;
  declare _dash: SVGSVGElement;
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
    this._input = h('input', { attrs: { type: 'checkbox' } });
    this._input.addEventListener('change', (e) => {
      e.stopPropagation();
      drawCheck(this._input);
      this._onToggle();
    });
    this._input.addEventListener('input', (e) => e.stopPropagation());
    this._check = svgIcon(Check, { strokeWidth: 3.5 });
    this._dash = svgIcon(Minus, { strokeWidth: 3.5 });
    this._box = h('span', { className: CHOICE_PARTS.wrapper }, [this._input, this._check, this._dash]);
    this._box.addEventListener('animationend', () => checkDrawn(this._input));
    this._label = h('span');
    this._text = h('span');
    this._desc = choiceDescription.make();
    this._root = h('label', {}, [this._box]);
    this.own(this._root);
    this.slotTarget('default', this._label);
    // a form reset puts the native input back to its default; follow it
    this._onReset = (e: Event) => {
      if (!this._input.form || e.target !== this._input.form) return;
      setTimeout(() => {
        this._checked = this._input.checked;
        this.requestUpdate();
      }, 0);
    };
    document.addEventListener('reset', this._onReset, true);
  }

  _group(): EuiCheckboxGroup | null {
    return groupOf<EuiCheckboxGroup>(this, GROUP);
  }

  _onToggle(): void {
    const next = this._input.checked;
    const group = this._group();
    const value = this.prop('value');
    if (group) {
      if (value !== undefined) group._toggle(value);
    } else if (this.emit('change', { checked: next, value } satisfies CheckboxChangeDetail, { cancelable: true })) {
      this._checked = next;
    }
    // the input shows the state again (unchanged when the change was cancelled)
    this.requestUpdate();
  }

  override render(p: ElementProps<typeof EuiCheckbox>): void {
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
    const checked = group ? group._has(p.value) : this._checked;
    const disabled = !!(p.disabled ?? state?.disabled);
    const part = this.parts(withItemLook(p, group));
    const root = this._root as HTMLLabelElement;
    const input = this._input;
    const described = choiceDescription.fill(this._desc, p.description, disabled ? p.disabledReason : undefined);
    const dim = described && disabled ? CHOICE_PARTS.dimmed : undefined;

    this.applyPart(root, part('root', choiceRootClass(disabled, described)));
    this._box.className = cx(CHOICE_PARTS.wrapper, dim);
    this.applyPart(input, part('control', choiceInputClass('checkbox')));
    this.applyPart(this._check, part('indicator', CHOICE_PARTS.check));
    this.applyPart(this._dash, part('indicator', CHOICE_PARTS.dash));
    const hasLabel = this.hasSlotted('default');
    if (described) {
      this._text.className = CHOICE_PARTS.text;
      place(this._text, [hasLabel && this._label, this._desc], [this._label, this._desc]);
      place(root, [this._box, this._text], [this._box, this._label, this._text]);
    } else place(root, [this._box, hasLabel && this._label], [this._box, this._label, this._text]);
    if (hasLabel) this.applyPart(this._label, part('label', dim ?? ''));

    setAttrs(input, {
      type: 'checkbox',
      // inside a group the group's id names the group, not each checkbox
      id: p.id ?? null,
      name: (group ? state?.name : p.name) ?? null,
      value: p.value ?? null,
      required: !group && !!p.required,
      form: p.form ?? null,
      disabled,
      'aria-invalid': (p.status || state?.status) === 'error' ? 'true' : null,
      'aria-label': p.label ?? null,
      'aria-labelledby': p.labelledby ?? null,
      'aria-describedby': [p.describedby, described && this._desc.id].filter(Boolean).join(' ') || null,
    });
    // the starting state is the native default, so a form reset goes back to it
    const initial = !!(p.defaultChecked ?? p.checked);
    if (!group && input.defaultChecked !== initial) input.defaultChecked = initial;
    if (input.checked !== checked) input.checked = checked;
    if (input.indeterminate !== !!p.indeterminate) input.indeterminate = !!p.indeterminate;
  }

  /** Moves focus to the inner input. */
  override focus(options?: FocusOptions): void {
    this._input?.focus(options);
  }

  override blur(): void {
    this._input?.blur();
  }
}

export class EuiCheckboxGroup extends EuiElement implements ChoiceGroupHost {
  static override part = 'checkbox-group';
  static override preset = 'Checkbox.Group';
  static override events = {
    change: "import('./checkbox.js').CheckboxGroupChangeDetail",
  } satisfies EventDefs;
  static override props = {
    options: { type: 'json', tsType: "(string | number | import('./choice.js').ChoiceOption)[]" },
    value: { type: 'json', tsType: '(string | number)[] | null' },
    defaultValue: { type: 'json', attribute: 'default-value', tsType: '(string | number)[]' },
    disabled: { type: 'boolean' },
    name: { type: 'string' },
    status: { type: 'string', tsType: "'error' | 'warning' | ''" },
    label: { type: 'string', attribute: 'aria-label' },
    labelledby: { type: 'string', attribute: 'aria-labelledby' },
    describedby: { type: 'string', attribute: 'aria-describedby' },
  } satisfies PropDefs;

  declare options: (string | number | ChoiceOption)[] | undefined;
  declare value: (string | number)[] | null | undefined;
  declare defaultValue: (string | number)[] | undefined;
  declare disabled: boolean | undefined;
  declare name: string | undefined;
  declare status: 'error' | 'warning' | '' | undefined;
  declare label: string | undefined;
  declare labelledby: string | undefined;
  declare describedby: string | undefined;

  // Internal state
  /** the checked values (undefined before they are first read) */
  declare _values: ChoiceValue[] | undefined;
  declare _seen: unknown;
  declare _root: HTMLDivElement | undefined;
  /** the checkboxes made for the options, by value text */
  declare _made: Map<string, EuiCheckbox> | undefined;

  /** The checked values, taking over a new `value` prop. */
  _current(): ChoiceValue[] {
    const v = this.prop('value');
    if (this._values === undefined) {
      this._values = Array.isArray(v) ? [...v] : Array.isArray(this.prop('defaultValue')) ? [...(this.prop('defaultValue') as ChoiceValue[])] : [];
      this._seen = v;
    } else if (v !== this._seen) {
      this._values = Array.isArray(v) ? [...v] : [];
      this._seen = v;
    }
    return this._values;
  }

  _has(value: unknown): boolean {
    return this._current().some((v) => sameValue(v, value));
  }

  _memberState(): { disabled: boolean; name: string | undefined; classNames: PartClassNames | undefined; styles: PartStyles | undefined; status: string | undefined } {
    return { disabled: !!this.prop('disabled'), name: this.prop('name'), classNames: this.prop('classNames'), styles: this.prop('styles'), status: this.prop('status') };
  }

  /** A member was toggled: the values with or without it, in the options' order. */
  _toggle(value: ChoiceValue): void {
    const list = this._current();
    const opts = optionList(this.prop('options'));
    // a value from a checkbox's attribute is text: use the option's own value (a number stays a number)
    const own = opts.find((o) => sameValue(o.value, value))?.value ?? value;
    const next = list.some((v) => sameValue(v, own)) ? list.filter((v) => !sameValue(v, own)) : [...list, own];
    const order = opts.map((o) => String(o.value));
    const rank = (v: ChoiceValue) => {
      const i = order.indexOf(String(v));
      return i < 0 ? order.length : i;
    };
    next.sort((a, b) => rank(a) - rank(b));
    if (this.emit('change', { value: next } satisfies CheckboxGroupChangeDetail, { cancelable: true })) this._values = next;
    this.requestUpdate();
  }

  override render(p: ElementProps<typeof EuiCheckboxGroup>): void {
    if (!this._root) {
      this._root = h('div', { attrs: { role: 'group' } });
      this._made = new Map();
      this.own(this._root);
      this.slotTarget('default', this._root);
    }
    this._current();
    const root = this._root;
    const made = this._made as Map<string, EuiCheckbox>;
    const part = this.parts(p);
    this.applyPart(root, part('root', CHOICE_GROUP_CLASS));
    // role group takes no aria-required; an <eui-form-item> marks the label of a required group
    setAttrs(root, {
      role: 'group',
      'aria-label': p.label ?? null,
      'aria-labelledby': p.labelledby ?? null,
      'aria-describedby': p.describedby ?? null,
      'aria-invalid': p.status === 'error' ? 'true' : null,
    });

    // a checkbox per option, before the slotted children
    const opts = optionList(p.options);
    const kids: EuiCheckbox[] = [];
    const keep = new Set<string>();
    for (const o of opts) {
      const key = String(o.value);
      keep.add(key);
      let cb = made.get(key);
      if (!cb) {
        cb = this.mark(document.createElement(MEMBER) as EuiCheckbox);
        made.set(key, cb);
      }
      cb.value = key;
      cb.disabled = o.disabled || undefined;
      cb.description = o.description || undefined;
      cb.disabledReason = o.disabledReason || undefined;
      if (cb.textContent !== o.label) cb.textContent = o.label;
      kids.push(cb);
    }
    for (const [key, cb] of made) {
      if (keep.has(key)) continue;
      cb.remove();
      made.delete(key);
    }
    place(root, kids, [...made.values()]);
    refreshMembers(this, GROUP, MEMBER);
  }
}

// the `checked` property reads the current state; setting it (or the attribute) replaces it
Object.defineProperty(EuiCheckbox.prototype, 'checked', {
  configurable: true,
  get(this: EuiCheckbox) {
    const group = this._group();
    if (group) return group._has(this.prop('value'));
    return this._checked ?? !!(this.prop('checked') ?? this.prop('defaultChecked'));
  },
  set(this: EuiCheckbox, v: unknown) {
    this._own.checked = v;
    this._checked = !!v;
    this._seen = v;
    this.requestUpdate();
  },
});

EuiCheckbox.define('eui-checkbox');
EuiCheckboxGroup.define('eui-checkbox-group');

// the group's `value` property reads the checked values; setting it (or the attribute) replaces them
Object.defineProperty(EuiCheckboxGroup.prototype, 'value', {
  configurable: true,
  get(this: EuiCheckboxGroup) {
    return this._current();
  },
  set(this: EuiCheckboxGroup, v: unknown) {
    this._own.value = v;
    // taken over even when it equals the last value set (the user changed it since)
    this._seen = {};
    this.requestUpdate();
  },
});
