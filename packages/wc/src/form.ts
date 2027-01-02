/*
 * <eui-form> and <eui-form-item>: the Form component (and Form.Item) as custom elements.
 *   <eui-form layout="vertical" initial-values='{"vendor":"PT Alfa Jaya"}'>
 *     <eui-form-item name="vendor" label="Vendor" rules='[{"required":true}]'>
 *       <eui-input></eui-input>
 *     </eui-form-item>
 *     <eui-form-item name="email" label="Email" rules='[{"type":"email"}]' extra="We send the PO here">
 *       <eui-input></eui-input>
 *     </eui-form-item>
 *     <eui-button type="primary" html-type="submit">Save</eui-button>
 *   </eui-form>
 *
 * <eui-form>
 *   Renders a <form novalidate> around its content (a <div> when it sits inside another form, e.g.
 *   a Blazor EditForm). A submit validates every named item, then fires `finish` (detail { values,
 *   waitUntil(promise) }) or `finish-failed` (detail { values, errorFields }); a reset puts the starting
 *   values back. A finish listener that calls detail.waitUntil(saveRequest) keeps the form busy until the
 *   promise settles: another submit is ignored, the submit <eui-button> shows its loading and the form
 *   has aria-busy. A failed submit shows an error summary above the fields (links to each field) and
 *   moves focus to it (error-summary="false": focus goes to the first field with an error).
 *   Props: layout ('horizontal' (default) | 'vertical' | 'inline'), label-col / wrapper-col (JSON
 *   { "span": 6 } out of 24, horizontal), label-width (number = px, or a CSS length; replaces
 *   label-col), label-align ('left' | 'right'), colon, required-mark (true | false | 'optional', or a
 *   function (label, { required }) => Node | string as a property), size / disabled / variant (handed
 *   to every field inside, under the field's own props), initial-values (JSON), values (JSON or
 *   property: replaces the values it names), name (field ids become "<name>_<field>"),
 *   validate-trigger (default for the items), scroll-to-first-error, error-summary (default true),
 *   required-hint (the line "Fields marked * are required"; default true except inline), dirty-guard
 *   (warn before leaving the page with unsaved changes), item-class-names / item-styles (for every
 *   item inside), locale (validation texts). Native fields inside (input, select, textarea) follow
 *   `disabled` too, in a form item or not; buttons do not, like <eui-button>.
 *   Events: finish, finish-failed, values-change (detail { changedValues, allValues }).
 *   Methods: validate(names?) (resolves with the values, rejects with { values, errorFields }; also
 *   validateFields), validateField(name), getFieldsValue(), getFieldValue(name), getFieldError(name),
 *   setFieldsValue(values), setFieldValue(name, value), resetFields(names?), submit(),
 *   isFieldTouched(name), isFieldsTouched(names?, allTouched?), scrollToField(name?) (default: the
 *   first field with errors). Property `submitting` (read only). Part: root (data-slot="form").
 *   Preset key: 'Form'.
 *
 * <eui-form-item>
 *   The field is the first <eui-*> field (eui-input, eui-select, eui-date-picker, eui-checkbox,
 *   eui-switch, eui-input-number, eui-radio-group, ...) or native input / select / textarea inside.
 *   With `name` the item reads its value from the field's change events, writes values from the form
 *   back into it, and validates it: by default when the user leaves a field they changed, and while
 *   they type only an error already shown is checked again (see validate-trigger). The help text and
 *   errors show under the field; the field gets status="error" (aria-invalid), aria-required and
 *   aria-describedby pointing at them, and the label is tied to it (for / aria-labelledby).
 *   Props: name, label (or slot="label"), rules (JSON or property: [{ required, type: 'email' | 'url' |
 *   'number', min, max, len, pattern, whitespace, message, validator }]; `pattern` may be a string,
 *   `validator` and rule functions only as a property), dependencies (JSON list of the field names the
 *   rules read: when the user changes one of them, this item is checked again), required (shows the * without a rule), help,
 *   extra (or slot="extra"), validate-status ('success' | 'warning' | 'error' | 'validating'),
 *   has-feedback (a status icon after the field), tooltip (a ? after the label with this hint),
 *   validate-trigger ('change' | 'blur' | JSON list | 'submit' (only on submit)), message-label (the
 *   field's name in messages when the label is not plain text), errors (JSON list:
 *   messages from elsewhere, e.g. server validation), label-col / wrapper-col / label-width /
 *   required-mark (over the form's), no-style (only the field, no label or spacing),
 *   get-value-from-event (property: (event) => value).
 *   Parts: root, label-col, label, required, optional, tooltip, wrapper, control, feedback, help, extra
 *   (data-slot="form-item", "form-item-label", ...). Preset key: 'Form.Item'.
 */
import { formFeedbackClass, formHelpClass, formItemLook, formRootClass, FORM_PARTS } from '@klaveriuzent/essential-ui-core/recipes/form.js';
import type { FormItemStatus, FormLayout } from '@klaveriuzent/essential-ui-core/recipes/form.js';
import { formShouldRecheck, formShouldValidate, runRules } from '@klaveriuzent/essential-ui-core/Form/rules.js';
import type { FormRule, FormTriggerName, RuleMessages } from '@klaveriuzent/essential-ui-core/Form/rules.js';
import { mergeProps } from '@klaveriuzent/essential-ui-core/slots.js';
import { alertBoxLook, alertIconLook, alertSetup } from '@klaveriuzent/essential-ui-core/recipes/alert.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { CircleAlert, CircleCheck, CircleHelp, CircleX, Loader2 } from '@klaveriuzent/essential-ui-core/icons.js';
import formTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Form.js';
import { EuiElement } from './base.ts';
import type { ElementProps, EventDefs, PartClassNames, PartStyles, PropDefs } from './base.ts';
import { live } from './config.ts';
import type { EuiConfig } from './config.ts';
import { h, setAttrs, setStyle, svgIcon } from './dom.ts';
import { place } from './portal.ts';
import './tooltip.ts';

export type { FormItemStatus, FormLayout };

/** Form values: field name -> value. */
export type FormValues = Record<string, unknown>;

/** One validation rule of <eui-form-item>: `pattern` may also be a string (from a JSON attribute). */
export type FormItemRule = Omit<FormRule, 'pattern'> & { pattern?: RegExp | string };

/** A rule, or a function of the form that returns one ({ getFieldValue }) => rule (property only). */
export type FormItemRuleItem = FormItemRule | ((form: { getFieldValue: (name: string) => unknown }) => FormItemRule);

/** A field that failed validation. */
export interface FormErrorField {
  name: string;
  errors: string[];
}

/** detail of the finish event */
export interface FormFinishDetail {
  values: FormValues;
  /**
   * Call it during the event with the save request: the form stays busy (submit ignored, submit button
   * loading, aria-busy) until the promise settles.
   */
  waitUntil(promise: PromiseLike<unknown>): void;
}

/** detail of the finish-failed event (also what validate() rejects with) */
export interface FormFinishFailedDetail {
  values: FormValues;
  errorFields: FormErrorField[];
}

/** detail of the values-change event */
export interface FormValuesChangeDetail {
  changedValues: FormValues;
  allValues: FormValues;
}

/** The * on required fields, "(optional)" on the others, none, or a function drawing the label. */
export type FormRequiredMark = boolean | 'optional' | ((label: string, info: { required: boolean }) => Node | string);

/** A column of the 24-column grid ({ span: 6 } = a quarter), or the span alone. */
export type FormColumn = { span?: number } | number;

/**
 * When an item validates: on change, on blur, both, or only on submit ('submit', false or []). Unset:
 * on leaving a changed field; while typing only an error already shown is checked again.
 */
export type FormValidateTrigger = 'change' | 'blur' | 'submit' | false | ('change' | 'blur')[];

const FORM = 'eui-form';
const ITEM = 'eui-form-item';
const NATIVE = 'input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]):not([type=image]),select,textarea';
type NativeField = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
const EUI_FIELDS = 'eui-input,eui-input-password,eui-input-search,eui-textarea,eui-input-number,eui-select,eui-date-picker,eui-range-picker,eui-checkbox-group,eui-radio-group,eui-checkbox,eui-radio,eui-radio-button,eui-switch';
const FIELD = `${EUI_FIELDS},${NATIVE}`;
/** fields whose value is their checked state */
const CHECKED = new Set(['eui-checkbox', 'eui-radio', 'eui-radio-button', 'eui-switch']);
/** fields whose control is not labelled by <label for>: they get aria-labelledby */
const LABELLED_BY = new Set(['eui-select', 'eui-radio-group', 'eui-checkbox-group']);
// the presets a form hands to the fields inside (size / variant / disabled, like React's FormConfigContext)
const SIZED = ['Input', 'Input.Password', 'Input.Search', 'Input.TextArea', 'InputNumber', 'Select', 'DatePicker', 'DatePicker.RangePicker', 'Radio.Group'];
const VARIANT = ['Input', 'Input.Password', 'Input.Search', 'Input.TextArea', 'InputNumber', 'Select', 'DatePicker', 'DatePicker.RangePicker'];
const DISABLED = [...VARIANT, 'Checkbox', 'Checkbox.Group', 'Radio', 'Radio.Button', 'Radio.Group', 'Switch'];

let formSeq = 0;
let itemSeq = 0;

/** An <eui-*> element (upgraded or not yet). */
const isEui = (el: Element): boolean => el.localName.startsWith('eui-');
/** An <eui-*> element whose class has run (its props and methods exist). */
const upgraded = (el: Element): el is EuiElement => typeof (el as Partial<EuiElement>).requestUpdate === 'function';
const propsOf = (el: Element): PropDefs => (upgraded(el) ? ((el.constructor as Partial<typeof EuiElement>).props ?? {}) : {});
const span = (col: FormColumn | undefined): number | undefined => (typeof col === 'number' ? col : col?.span);
/** label-width from an attribute: plain digits are pixels */
const width = (v: string | number | undefined | null): string | number | undefined => (v === undefined || v === null || v === '' ? undefined : typeof v === 'string' && /^\d+(\.\d+)?$/.test(v) ? Number(v) : v);
const ERROR_SETUP = alertSetup({ type: 'error', showIcon: true });
// roles (and native fields) aria-required is allowed on
const REQUIRABLE = 'input:not([type=radio]),select,textarea,[role=combobox],[role=textbox],[role=listbox],[role=radiogroup],[role=spinbutton],[role=checkbox],[role=switch]';
const toRule = (r: FormItemRuleItem): FormRule | ((form: { getFieldValue: (name: string) => unknown }) => FormRule) => {
  const fix = (x: FormItemRule): FormRule => (typeof x.pattern === 'string' ? { ...x, pattern: new RegExp(x.pattern) } : (x as FormRule));
  return typeof r === 'function' ? (form) => fix(r(form)) : fix(r);
};
const same = (a: unknown, b: unknown): boolean => a === b || (typeof a === 'object' && a !== null && typeof b === 'object' && b !== null && JSON.stringify(a) === JSON.stringify(b));

/** The value a native field holds (checkbox: checked; radio: the checked one's value; multiple select: the chosen values). */
function nativeValue(el: Element, scope: Element): unknown {
  if (el instanceof HTMLInputElement) {
    if (el.type === 'checkbox') return el.checked;
    if (el.type === 'radio') {
      const all = [...scope.querySelectorAll<HTMLInputElement>('input[type=radio]')].filter((r) => r.name === el.name);
      return all.find((r) => r.checked)?.value;
    }
    return el.value;
  }
  if (el instanceof HTMLSelectElement && el.multiple) return [...el.selectedOptions].map((o) => o.value);
  return (el as HTMLSelectElement | HTMLTextAreaElement).value;
}

export class EuiForm extends EuiElement {
  static override part = 'form';
  static override preset = 'Form';
  static override defaultTexts = { Form: formTexts };
  static override events = {
    finish: "import('./form.js').FormFinishDetail",
    'finish-failed': "import('./form.js').FormFinishFailedDetail",
    'values-change': "import('./form.js').FormValuesChangeDetail",
  } satisfies EventDefs;
  static override props = {
    layout: { type: 'string', default: 'horizontal', tsType: "'horizontal' | 'vertical' | 'inline'" },
    labelCol: { type: 'json', attribute: 'label-col', tsType: "import('./form.js').FormColumn" },
    wrapperCol: { type: 'json', attribute: 'wrapper-col', tsType: "import('./form.js').FormColumn" },
    labelWidth: { type: 'string', attribute: 'label-width', tsType: 'string | number' },
    labelAlign: { type: 'string', attribute: 'label-align', default: 'left', tsType: "'left' | 'right'" },
    colon: { type: 'boolean', default: false },
    requiredMark: { type: 'json', attribute: 'required-mark', default: true, tsType: "import('./form.js').FormRequiredMark" },
    size: { type: 'string', tsType: "'large' | 'middle' | 'small'" },
    disabled: { type: 'boolean' },
    variant: { type: 'string', tsType: "'outlined' | 'filled' | 'borderless' | 'underlined'" },
    initialValues: { type: 'json', attribute: 'initial-values', tsType: 'Record<string, unknown>' },
    values: { type: 'json', tsType: 'Record<string, unknown>' },
    name: { type: 'string' },
    validateTrigger: { type: 'json', attribute: 'validate-trigger', tsType: "import('./form.js').FormValidateTrigger" },
    scrollToFirstError: { type: 'boolean', attribute: 'scroll-to-first-error', default: false },
    errorSummary: { type: 'boolean', attribute: 'error-summary', default: true },
    requiredHint: { type: 'boolean', attribute: 'required-hint' },
    dirtyGuard: { type: 'boolean', attribute: 'dirty-guard', default: false },
    itemClassNames: { type: 'json', attribute: 'item-class-names', tsType: 'Record<string, string>' },
    itemStyles: { type: 'json', attribute: 'item-styles', tsType: 'Record<string, Record<string, string | number>>' },
    locale: { type: 'json', tsType: "Partial<import('./form.js').FormTexts>" },
  } satisfies PropDefs;

  declare layout: 'horizontal' | 'vertical' | 'inline';
  declare labelCol: FormColumn | undefined;
  declare wrapperCol: FormColumn | undefined;
  declare labelWidth: string | number | undefined;
  declare labelAlign: 'left' | 'right';
  declare colon: boolean;
  declare requiredMark: FormRequiredMark;
  declare size: 'large' | 'middle' | 'small' | undefined;
  declare disabled: boolean | undefined;
  declare variant: 'outlined' | 'filled' | 'borderless' | 'underlined' | undefined;
  declare initialValues: Record<string, unknown> | undefined;
  declare values: Record<string, unknown> | undefined;
  declare name: string | undefined;
  declare validateTrigger: FormValidateTrigger | undefined;
  declare scrollToFirstError: boolean;
  declare errorSummary: boolean;
  declare requiredHint: boolean | undefined;
  declare dirtyGuard: boolean;
  declare itemClassNames: Record<string, string> | undefined;
  declare itemStyles: Record<string, Record<string, string | number>> | undefined;
  declare locale: Partial<FormTexts> | undefined;

  // Internal state (made on first use)
  declare _ready: boolean;
  declare _store:
    | {
        values: FormValues;
        initial: FormValues;
        errors: Record<string, string[]>;
        runs: Record<string, number>;
        validating: Set<string>;
        validated: Set<string>;
        /** fields the user changed */
        touched: Set<string>;
        /** changed since the start, the last reset or the last successful submit */
        dirty: boolean;
        /** show the error summary (after a failed submit, until the errors are fixed or a reset) */
        summary: boolean;
      }
    | undefined;
  /** a submit is running (validation or the finish promises): another one is ignored */
  declare _busy: boolean;
  declare _submitting: boolean;
  /** submit buttons the form set to loading */
  declare _loading: Set<HTMLElement & { loading?: boolean }>;
  declare _summaryBox: HTMLDivElement | undefined;
  declare _summaryTitle: HTMLDivElement;
  declare _summaryList: HTMLUListElement;
  declare _hint: HTMLParagraphElement | undefined;
  declare _unload: ((e: BeforeUnloadEvent) => void) | undefined;
  /** native fields outside the items that `disabled` switched off (switched on again when it goes) */
  declare _formDisabled: Set<NativeField> | undefined;
  /** while the form is disabled: fields that come and go, and the app's own changes of their `disabled` */
  declare _watch: MutationObserver | undefined;
  /** name -> the item of that field */
  declare _fields: Map<string, EuiFormItem>;
  declare _seenValues: unknown;
  declare _scopeKey: string | undefined;
  declare _autoPrefix: string | undefined;
  declare _root: HTMLElement | undefined;

  /** The values, errors and starting values (created from initial-values on first use). */
  _s(): NonNullable<EuiForm['_store']> {
    if (!this._store) {
      const initial = this.prop('initialValues');
      const start = initial && typeof initial === 'object' ? { ...initial } : {};
      this._store = { values: { ...start }, initial: start, errors: {}, runs: {}, validating: new Set(), validated: new Set(), touched: new Set(), dirty: false, summary: false };
      this._fields ??= new Map();
    }
    return this._store;
  }

  /** Settings for the fields inside: their size / variant / disabled presets (see EuiScope in config.ts). */
  euiScope(): EuiConfig | undefined {
    const size = this.prop('size');
    const disabled = this.prop('disabled');
    const variant = this.prop('variant');
    if (size === undefined && disabled === undefined && variant === undefined) return undefined;
    const components: Record<string, Record<string, unknown>> = {};
    const add = (keys: string[], key: string, value: unknown) => {
      if (value !== undefined) for (const k of keys) (components[k] ??= {})[key] = value;
    };
    add(SIZED, 'size', size);
    add(VARIANT, 'variant', variant);
    add(DISABLED, 'disabled', disabled);
    return { components };
  }

  /** Field ids are "<prefix>_<name>": the form's name, or a generated one. */
  _idPrefix(): string {
    return this.prop('name') || (this._autoPrefix ??= `eui-form-${++formSeq}`);
  }

  _messages(): Partial<RuleMessages> {
    return this.texts('Form', this.prop('locale')) as Partial<RuleMessages>;
  }

  _items(): EuiFormItem[] {
    return [...this.querySelectorAll<EuiFormItem>(ITEM)].filter((i) => typeof i._form === 'function' && i._form() === this);
  }

  override render(p: ElementProps<typeof EuiForm>): void {
    if (!this._root) {
      // inside another form (a Blazor EditForm) a <div>: forms cannot nest, the outer one submits
      const nested = !!this.parentElement?.closest('form');
      const root = h(nested ? 'div' : 'form');
      if (root instanceof HTMLFormElement) {
        root.noValidate = true;
        root.addEventListener('submit', (e) => {
          e.preventDefault();
          void this.submit();
        });
        root.addEventListener('reset', (e) => {
          e.preventDefault();
          this.resetFields();
        });
      }
      this._root = root;
      this.own(root);
      this.slotTarget('default', root);
    }
    this._s();
    this.applyPart(this._root, this.parts(p)('root', formRootClass(p.layout)));
    if (p.values !== this._seenValues) {
      this._seenValues = p.values;
      if (p.values && typeof p.values === 'object') this.setFieldsValue(p.values);
    }
    // size / disabled / variant changed: the fields inside read them again (as presets, see euiScope)
    const key = JSON.stringify([p.size, p.disabled, p.variant]);
    if (key !== this._scopeKey) {
      this._scopeKey = key;
      for (const el of live) if (el !== this && this.contains(el)) el.requestUpdate?.();
    }
    for (const item of this._items()) item.requestUpdate();
    this._followDisabled(!!p.disabled);
    this._renderTop();
    // leaving the page with unsaved changes asks first
    if (p.dirtyGuard && !this._unload && typeof window !== 'undefined') {
      this._unload = (e) => {
        if (!this._s().dirty || this._submitting) return;
        e.preventDefault();
        e.returnValue = '';
      };
      window.addEventListener('beforeunload', this._unload);
    } else if (!p.dirtyGuard && this._unload) this._dropUnload();
  }

  override disconnected(): void {
    this._dropUnload();
    this._watch?.disconnect();
  }

  /**
   * Native fields of this form outside its items (an item handles its own), also in the content of a card or
   * another element; not the inner fields of <eui-*> elements, nor those of another form.
   */
  _natives(): NativeField[] {
    return [...this.querySelectorAll<NativeField>(NATIVE)].filter((el) => {
      if (el.closest(`${ITEM},${FORM}`) !== this) return false;
      // a <form> of the app inside this one (our own is a child of the host), or a field tied to another form
      const near = el.closest('form');
      if (near && near.parentElement !== this && this.contains(near)) return false;
      if (el.hasAttribute('form') && el.getAttribute('form') !== near?.id) return false;
      for (let host = el.closest('[data-eui-host]'); host && host !== this; host = host.parentElement?.closest('[data-eui-host]') ?? null) {
        const inner = host;
        if (inner instanceof EuiElement && ![...inner._slotMap.keys()].some((name) => inner.slotted(name).some((n) => n.contains(el)))) return false;
      }
      return true;
    });
  }

  /** `disabled` reaches those native fields; one the app disabled itself stays disabled when the form is enabled. */
  _followDisabled(disabled: boolean, records: MutationRecord[] = this._watch?.takeRecords() ?? []): void {
    if (!disabled && !this._formDisabled) return;
    const off = (this._formDisabled ??= new Set());
    // the app wrote `disabled` on a field meanwhile: what it says now is the field's own state
    for (const r of records) if (r.type === 'attributes') off.delete(r.target as NativeField);
    const now = disabled ? this._natives() : [];
    for (const el of now) {
      if (el.disabled) continue;
      el.disabled = true;
      off.add(el);
    }
    for (const el of off) {
      if (now.includes(el)) continue;
      el.disabled = false;
      off.delete(el);
    }
    this._watch ??= new MutationObserver((list) => this._followDisabled(!!this.prop('disabled'), list));
    this._watch.disconnect(); // also drops the records of the changes above
    if (disabled) this._watch.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });
  }

  _dropUnload(): void {
    if (this._unload) window.removeEventListener('beforeunload', this._unload);
    this._unload = undefined;
  }

  /** Whether the form is waiting for its finish promises. */
  get submitting(): boolean {
    return !!this._submitting;
  }

  /** The error summary and the required hint at the top of the form (before the content). */
  _renderTop(): void {
    const root = this._root;
    if (!root) return;
    const s = this._s();
    const texts = this.texts('Form', this.prop('locale')) as unknown as typeof formTexts;
    const failed = this.prop('errorSummary') && s.summary ? this._errorItems() : [];
    if (failed.length) {
      if (!this._summaryBox) {
        const box = alertBoxLook(ERROR_SETUP);
        this._summaryTitle = h('div', { className: 'font-medium' });
        this._summaryList = h('ul', { className: FORM_PARTS.summaryList });
        const icon = h('span', { className: alertIconLook(ERROR_SETUP) }, [svgIcon(CircleX, { size: 16 })]);
        this._summaryBox = this.mark(
          h('div', { className: cx(box.className, 'mb-5 outline-none focus-visible:ring-2 focus-visible:ring-danger'), style: box.style, attrs: { tabindex: '-1', role: 'group', 'data-slot': 'form-error-summary' } }, [
            icon,
            h('div', { className: 'min-w-0 flex-1' }, [this._summaryTitle, this._summaryList]),
          ])
        );
      }
      const titleId = `${this._idPrefix()}-error-summary-title`;
      this._summaryTitle.id = titleId;
      this._summaryBox.setAttribute('aria-labelledby', titleId);
      this._summaryTitle.textContent = texts.summary(failed.length);
      this._summaryList.replaceChildren(
        ...failed.map(({ name, item }) => {
          const a = h('a', { className: FORM_PARTS.summaryLink, attrs: { href: `#${item._controlId()}` }, text: s.errors[name][0] });
          a.addEventListener('click', (e) => {
            e.preventDefault();
            this.scrollToField(name);
          });
          return h('li', {}, [a]);
        })
      );
    }
    const required = this.prop('requiredMark') === true && (this.prop('requiredHint') ?? this.prop('layout') !== 'inline') && this._items().some((i) => i._isRequired());
    if (required) {
      this._hint ??= this.mark(h('p', { className: FORM_PARTS.requiredHint, attrs: { 'data-slot': 'form-required-hint' } }));
      this._hint.textContent = texts.requiredHint;
    }
    const top = [failed.length ? this._summaryBox : null, required ? this._hint : null];
    for (const n of [this._summaryBox, this._hint]) if (n && !top.includes(n) && n.parentNode === root) n.remove();
    let ref: ChildNode | null = root.firstChild;
    for (const n of top) {
      if (!n) continue;
      if (ref !== n) root.insertBefore(n, ref);
      ref = n.nextSibling;
    }
  }

  /** Items with errors, in page order. */
  _errorItems(): { name: string; item: EuiFormItem }[] {
    const s = this._s();
    const out: { name: string; item: EuiFormItem }[] = [];
    for (const item of this._items()) {
      const n = item.prop('name');
      if (n !== undefined && (s.errors[n]?.length ?? 0) > 0 && !out.some((x) => x.name === n)) out.push({ name: n, item });
    }
    return out;
  }

  /** Busy while the finish promises run: aria-busy on the form, the submit buttons loading. */
  _setSubmitting(on: boolean): void {
    this._submitting = on;
    if (this._root) setAttrs(this._root, { 'aria-busy': on ? 'true' : null });
    this._loading ??= new Set();
    if (on) {
      for (const b of this.querySelectorAll<HTMLElement & { loading?: boolean; htmlType?: string }>('eui-button')) {
        if (b.closest(FORM) !== this || b.htmlType !== 'submit' || b.loading) continue;
        b.loading = true;
        this._loading.add(b);
      }
    } else {
      for (const b of this._loading) b.loading = false;
      this._loading.clear();
    }
  }

  // ---------- fields (called by the items)

  /** An item with this name and field appeared: the field shows the form's value, or gives its own. */
  _attach(name: string, item: EuiFormItem): void {
    const s = this._s();
    this._fields.set(name, item);
    if (Object.prototype.hasOwnProperty.call(s.values, name)) item._apply(s.values[name]);
    else {
      const v = item._read();
      if (v !== undefined) {
        s.values = { ...s.values, [name]: v };
        if (!Object.prototype.hasOwnProperty.call(s.initial, name)) s.initial = { ...s.initial, [name]: v };
      }
    }
  }

  _detach(name: string, item: EuiFormItem): void {
    if (this._fields?.get(name) === item) this._fields.delete(name);
  }

  /** The user changed a field. */
  _changed(name: string, value: unknown, item: EuiFormItem, trigger: string): void {
    const s = this._s();
    if (same(s.values[name], value)) return;
    s.values = { ...s.values, [name]: value };
    s.touched.add(name);
    s.dirty = true;
    this.emit('values-change', { changedValues: { [name]: value }, allValues: this.getFieldsValue() } satisfies FormValuesChangeDetail);
    if (item._hasRules() && formShouldValidate(item._trigger(), trigger === 'blur' ? 'blur' : 'change', { touched: true, hasErrors: (s.errors[name]?.length ?? 0) > 0 })) void this.validateField(name);
    this._recheck(name, 'change');
  }

  /** The user changed or left `source`: the items that depend on it are checked again (each with its own timing). */
  _recheck(source: string, event: FormTriggerName): void {
    const s = this._s();
    for (const [name, item] of [...this._fields]) {
      const deps = item.prop('dependencies');
      if (name === source || !Array.isArray(deps) || !deps.includes(source) || !item._hasRules()) continue;
      const state = { sourceTouched: s.touched.has(source), touched: s.touched.has(name), hasErrors: (s.errors[name]?.length ?? 0) > 0, value: s.values[name] };
      if (formShouldRecheck(item._trigger(), event, state)) void this.validateField(name);
    }
  }

  // ---------- public methods

  /** Value of one field. */
  getFieldValue(name: string): unknown {
    return this._s().values[name];
  }

  /** All values (a copy). */
  getFieldsValue(): FormValues {
    return { ...this._s().values };
  }

  /** Error messages of one field ([] when it is valid). */
  getFieldError(name: string): string[] {
    return this._s().errors[name] ?? [];
  }

  /** Whether the user changed this field. */
  isFieldTouched(name: string): boolean {
    return this._s().touched.has(name);
  }

  /** Whether the user changed any of the fields (all, or `names`); allTouched: every one of them. */
  isFieldsTouched(names?: string[], allTouched = false): boolean {
    const s = this._s();
    if (!names && !allTouched) return s.touched.size > 0;
    const list = names ?? [...this._fields.keys()];
    return allTouched ? list.length > 0 && list.every((n) => s.touched.has(n)) : list.some((n) => s.touched.has(n));
  }

  /** Sets one value; the field shows it (no values-change event, as in React). */
  setFieldValue(name: string, value: unknown): void {
    const s = this._s();
    s.values = { ...s.values, [name]: value };
    this._fields.get(name)?._apply(value);
  }

  /** Sets the values it names; the fields show them. */
  setFieldsValue(values: Partial<FormValues>): void {
    for (const [name, value] of Object.entries(values ?? {})) if (!same(this._s().values[name], value)) this.setFieldValue(name, value);
  }

  /** Back to the starting values (all fields, or only `names`), clearing their errors. */
  resetFields(names?: string[]): void {
    const s = this._s();
    const list = names ?? Object.keys({ ...s.values, ...s.initial });
    const values = { ...s.values };
    const errors = { ...s.errors };
    for (const n of list) {
      values[n] = s.initial[n];
      delete errors[n];
      s.validating.delete(n);
      s.validated.delete(n);
      s.touched.delete(n);
      s.runs[n] = (s.runs[n] ?? 0) + 1; // a validation still running must not bring errors back
    }
    s.values = values;
    s.errors = errors;
    if (!names) {
      s.dirty = false;
      s.summary = false;
    }
    for (const n of list) {
      const item = this._fields.get(n);
      item?._apply(values[n]);
      item?.requestUpdate();
    }
    this._renderTop();
  }

  /** Validates one field; resolves with its error messages. */
  async validateField(name: string): Promise<string[]> {
    const s = this._s();
    const run = (s.runs[name] = (s.runs[name] ?? 0) + 1);
    const item = this._fields.get(name);
    s.validating.add(name);
    item?.requestUpdate();
    const errors = await runRules(item?._rules(), s.values[name], item?._labelText(), s.values, this._messages());
    // a newer validation (the user kept typing) or a reset happened meanwhile: its result counts
    if (s.runs[name] === run) {
      s.errors = { ...s.errors, [name]: errors };
      s.validating.delete(name);
      s.validated.add(name);
      // every error fixed: the summary has done its job
      if (s.summary && !Object.values(s.errors).some((e) => e.length)) s.summary = false;
      this._fields.get(name)?.requestUpdate();
      if (s.summary || this._summaryBox?.isConnected) this._renderTop();
    }
    return errors;
  }

  /** Validates the fields (all, or `names`): resolves with the values, or rejects with { values, errorFields }. */
  async validate(names?: string[]): Promise<FormValues> {
    const list = names ?? [...this._fields.keys()];
    const results = await Promise.all(list.map(async (n) => ({ name: n, errors: await this.validateField(n) })));
    const errorFields = results.filter((r) => r.errors.length);
    if (errorFields.length) throw { values: this.getFieldsValue(), errorFields } satisfies FormFinishFailedDetail;
    return this.getFieldsValue();
  }

  /** Same as validate(). */
  validateFields(names?: string[]): Promise<FormValues> {
    return this.validate(names);
  }

  /** Validates, then fires finish or finish-failed (a second submit while the first runs is ignored). */
  async submit(): Promise<void> {
    if (this._busy) return;
    this._busy = true;
    const s = this._s();
    try {
      let values: FormValues;
      try {
        values = await this.validate();
      } catch (err) {
        if (!err || typeof err !== 'object' || !Array.isArray((err as Partial<FormFinishFailedDetail>).errorFields)) throw err;
        s.summary = true;
        this._renderTop();
        this.emit('finish-failed', err as FormFinishFailedDetail);
        // focus moves once: to the summary, or (without it) to the first field with an error
        if (this.prop('errorSummary') && this._summaryBox?.isConnected) {
          this._summaryBox.focus();
          this._summaryBox.scrollIntoView?.({ block: 'nearest' });
        } else this.scrollToField();
        return;
      }
      s.summary = false;
      this._renderTop();
      const waits: PromiseLike<unknown>[] = [];
      this.emit('finish', { values, waitUntil: (p: PromiseLike<unknown>) => void waits.push(p) } satisfies FormFinishDetail);
      if (waits.length) {
        this._setSubmitting(true);
        try {
          await Promise.all(waits);
        } catch {
          // the save failed: the app shows why (its own promise); the values and the unsaved state stay
          return;
        } finally {
          this._setSubmitting(false);
        }
      }
      s.dirty = false;
    } finally {
      this._busy = false;
    }
  }

  /** Scrolls to the item of `name` (default: the first item with errors) and moves focus to its field. */
  scrollToField(name?: string): void {
    const s = this._s();
    const item = this._items().find((i) => {
      const n = i.prop('name');
      return n !== undefined && (name === undefined ? (s.errors[n]?.length ?? 0) > 0 : n === name);
    });
    if (!item) return;
    item.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
    item._focusField();
  }
}

const FOCUSABLE = 'input:not([type=hidden]):not([disabled]),select:not([disabled]),textarea:not([disabled]),button:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** The texts of Form (validation messages, "optional"). */
export type FormTexts = (typeof EuiForm)['defaultTexts']['Form'];

export class EuiFormItem extends EuiElement {
  static override part = 'form-item';
  static override preset = 'Form.Item';
  static override defaultTexts = { Form: formTexts };
  static override props = {
    name: { type: 'string' },
    label: { type: 'string' },
    rules: { type: 'json', tsType: "import('./form.js').FormItemRuleItem[]" },
    dependencies: { type: 'json', tsType: 'string[]' },
    required: { type: 'boolean' },
    help: { type: 'string' },
    extra: { type: 'string' },
    validateStatus: { type: 'string', attribute: 'validate-status', tsType: "'success' | 'warning' | 'error' | 'validating' | ''" },
    hasFeedback: { type: 'boolean', attribute: 'has-feedback', default: false },
    tooltip: { type: 'string' },
    validateTrigger: { type: 'json', attribute: 'validate-trigger', tsType: "import('./form.js').FormValidateTrigger" },
    messageLabel: { type: 'string', attribute: 'message-label' },
    errors: { type: 'json', tsType: 'string[]' },
    labelCol: { type: 'json', attribute: 'label-col', tsType: "import('./form.js').FormColumn" },
    wrapperCol: { type: 'json', attribute: 'wrapper-col', tsType: "import('./form.js').FormColumn" },
    labelWidth: { type: 'string', attribute: 'label-width', tsType: 'string | number' },
    requiredMark: { type: 'json', attribute: 'required-mark', tsType: "import('./form.js').FormRequiredMark" },
    noStyle: { type: 'boolean', attribute: 'no-style', default: false },
    getValueFromEvent: { type: 'json', attribute: false, tsType: '(event: Event) => unknown' },
  } satisfies PropDefs;

  declare name: string | undefined;
  declare label: string | undefined;
  declare rules: FormItemRuleItem[] | undefined;
  declare dependencies: string[] | undefined;
  declare required: boolean | undefined;
  declare help: string | undefined;
  declare extra: string | undefined;
  declare validateStatus: 'success' | 'warning' | 'error' | 'validating' | '' | undefined;
  declare hasFeedback: boolean;
  declare tooltip: string | undefined;
  declare validateTrigger: FormValidateTrigger | undefined;
  declare messageLabel: string | undefined;
  declare errors: string[] | undefined;
  declare labelCol: FormColumn | undefined;
  declare wrapperCol: FormColumn | undefined;
  declare labelWidth: string | number | undefined;
  declare requiredMark: FormRequiredMark | undefined;
  declare noStyle: boolean;
  declare getValueFromEvent: ((event: Event) => unknown) | undefined;

  // Internal state
  declare _autoId: string | undefined;
  /** the field and form the item is tied to, and under which name */
  declare _bound: { field: Element | null; form: EuiForm | null; name: string | undefined } | undefined;
  /** what the item set on its field, so it can take it back: status, describedby, id, labelledby */
  declare _given: Record<string, unknown>;
  /** native fields / inner controls: the aria attributes they had before */
  declare _nativeAria: WeakMap<Element, { invalid: string | null; describedby: string | null; required: string | null }>;
  /** native fields the form's `disabled` switched off (switched on again when it goes) */
  declare _formDisabled: Set<NativeField>;
  declare _listening: boolean;
  /** required at the last render (the form shows its "* required" line while some item is) */
  declare _wasRequired: boolean;
  // made on the first render
  declare _root: HTMLDivElement | undefined;
  declare _labelCol: HTMLDivElement;
  declare _label: HTMLLabelElement;
  declare _labelBox: HTMLSpanElement;
  declare _labelNode: Text;
  declare _colon: Text;
  declare _req: HTMLSpanElement;
  declare _opt: HTMLSpanElement;
  declare _custom: Node | null;
  declare _tip: HTMLElement;
  declare _tipIcon: HTMLSpanElement;
  declare _spacer: HTMLDivElement;
  declare _wrapper: HTMLDivElement;
  declare _control: HTMLDivElement;
  declare _content: HTMLDivElement;
  declare _feedback: HTMLSpanElement;
  declare _icons: Partial<Record<FormItemStatus, SVGSVGElement>>;
  declare _help: HTMLDivElement;
  declare _extra: HTMLDivElement;
  declare _extraNode: Text;

  override connected(): void {
    if (this._listening) return;
    this._listening = true;
    this._given ??= {};
    this._nativeAria ??= new WeakMap();
    for (const type of ['change', 'input']) this.addEventListener(type, (e) => this._onFieldEvent(e));
    this.addEventListener('focusout', (e) => this._onBlur(e));
  }

  override disconnected(): void {
    const b = this._bound;
    if (b?.form && b.name !== undefined) b.form._detach(b.name, this);
    // a required item went: the form's "* required" line may go too
    if (b?.form && this._wasRequired) b.form._renderTop();
    this._bound = undefined;
    this._wasRequired = false;
  }

  /** The form around the item (once it is upgraded). */
  _form(): EuiForm | null {
    const f = this.parentElement?.closest(FORM) as EuiForm | null | undefined;
    return f && typeof f._attach === 'function' ? f : null;
  }

  /** The item's field: the first <eui-*> field or native field in its content. */
  _field(): Element | null {
    for (const n of this.slotted('default')) {
      if (!(n instanceof Element)) continue;
      if (n.matches(FIELD)) return n;
      const inner = n.querySelector(FIELD);
      if (inner) return inner;
    }
    return null;
  }

  _rules(): (FormRule | ((form: { getFieldValue: (name: string) => unknown }) => FormRule))[] {
    const r = this.prop('rules');
    const list = Array.isArray(r) ? r : r && typeof r === 'object' ? [r as FormItemRule] : [];
    return list.map(toRule);
  }

  _hasRules(): boolean {
    return this._rules().length > 0;
  }

  /** The item's validate-trigger, else the form's (undefined: the default timing). */
  _trigger(): unknown {
    return this.prop('validateTrigger') ?? this._form()?.prop('validateTrigger');
  }

  _isRequired(): boolean {
    return !!(this.prop('required') ?? this._rules().some((r) => typeof r === 'object' && r.required));
  }

  /** The id of the item's field (the label's for), for the summary links. */
  _controlId(): string {
    return this._label?.getAttribute('for') ?? '';
  }

  /** The label as text, for the validation messages. */
  _labelText(): string | undefined {
    const own = this.prop('messageLabel');
    if (own) return own;
    const label = this.prop('label');
    if (label !== undefined) return label;
    return this.hasSlotted('label') ? (this._labelBox?.textContent ?? undefined) : undefined;
  }

  /** Shows `value` in the field. */
  _apply(value: unknown): void {
    const field = this._field();
    if (!field) return;
    const target = field as unknown as Record<string, unknown>;
    if (isEui(field)) {
      if (CHECKED.has(field.localName)) target.checked = !!value;
      else target.value = value ?? null;
      return;
    }
    if (field instanceof HTMLInputElement && field.type === 'checkbox') field.checked = !!value;
    else if (field instanceof HTMLInputElement && field.type === 'radio') {
      for (const r of this.querySelectorAll<HTMLInputElement>('input[type=radio]')) if (r.name === field.name) r.checked = value !== undefined && value !== null && r.value === String(value);
    } else if (field instanceof HTMLSelectElement && field.multiple) {
      const chosen = Array.isArray(value) ? value.map(String) : [];
      for (const o of field.options) o.selected = chosen.includes(o.value);
    } else (field as HTMLInputElement).value = value === undefined || value === null ? '' : String(value);
  }

  /** The field's own value (when the form has none for it yet). */
  _read(): unknown {
    const field = this._field();
    if (!field) return undefined;
    if (isEui(field)) return (field as unknown as Record<string, unknown>)[CHECKED.has(field.localName) ? 'checked' : 'value'];
    return nativeValue(field, this);
  }

  _onFieldEvent(e: Event): void {
    const name = this.prop('name');
    const form = this._form();
    const field = this._field();
    if (name === undefined || !form || !field) return;
    const t = e.target as Element | null;
    if (!t) return;
    let value: unknown;
    const custom = this.prop('getValueFromEvent');
    if (isEui(field)) {
      // the field's own CustomEvent only (not the native events of its inner input)
      if (!(e instanceof CustomEvent) || t !== field) return;
      const d = (e.detail ?? {}) as { value?: unknown; checked?: unknown };
      value = custom ? custom(e) : CHECKED.has(field.localName) ? !!d.checked : d.value;
    } else {
      // a native field of this item (not one inside a nested element)
      if (!t.matches(NATIVE) || t.parentElement?.closest('[data-eui-host]') !== this) return;
      value = custom ? custom(e) : nativeValue(t, this);
    }
    form._changed(name, value, this, 'change');
  }

  _onBlur(e: Event): void {
    const name = this.prop('name');
    const form = this._form();
    if (name === undefined || !form) return;
    // focus moving inside the field (a picker's popup, an inner button) is no blur yet
    const next = (e as FocusEvent).relatedTarget as Node | null;
    if (next && this.contains(next)) return;
    form._recheck(name, 'blur');
    const s = form._s();
    if (this._hasRules() && formShouldValidate(this._trigger(), 'blur', { touched: s.touched.has(name), hasErrors: (s.errors[name]?.length ?? 0) > 0 })) void form.validateField(name);
  }

  _focusField(): void {
    const field = this._field() as HTMLElement | null;
    if (!field) return;
    // an <eui-*> field: its inner control when the host itself takes no focus
    const target = field.matches(FOCUSABLE) || field.tabIndex >= 0 || !isEui(field) ? field : (field.querySelector<HTMLElement>(FOCUSABLE) ?? field);
    target.focus?.();
  }

  _build(): void {
    this._icons = {};
    this._labelNode = this.mark(document.createTextNode(''));
    this._labelBox = h('span');
    this._colon = document.createTextNode('');
    this._req = h('span', { attrs: { 'aria-hidden': 'true' }, text: '*' });
    this._opt = h('span');
    this._label = h('label', {}, [this._labelBox]);
    this._tipIcon = h('span', { attrs: { tabindex: '0', role: 'img' } }, [svgIcon(CircleHelp, { size: 16 })]);
    this._tip = document.createElement('eui-tooltip');
    this._tip.append(this._tipIcon);
    this._labelCol = h('div', {}, [this._label]);
    this._spacer = h('div');
    this._content = h('div', { className: 'contents' });
    this._feedback = h('span', { className: 'contents' });
    this._control = h('div', {}, [this._content]);
    this._help = h('div');
    this._extraNode = this.mark(document.createTextNode(''));
    this._extra = h('div');
    this._wrapper = h('div', {}, [this._control]);
    this._root = h('div');
    this.own(this._root);
    this.slotTarget('default', this._content);
    this.slotTarget('label', this._labelBox);
    this.slotTarget('extra', this._extra);
  }

  /** Ties the item to its field and form: registers the name, gives the field the form's value. */
  _bind(field: Element | null, form: EuiForm | null, name: string | undefined): void {
    const b = this._bound;
    if (b && b.field === field && b.form === form && b.name === name) return;
    if (b?.form && b.name !== undefined) b.form._detach(b.name, this);
    if (b?.field && b.field !== field) this._release(b.field);
    this._bound = { field, form, name };
    if (form && name !== undefined) form._attach(name, this);
  }

  /** Takes back what the item set on a field it no longer holds. */
  _release(field: Element): void {
    const target = field as unknown as Record<string, unknown>;
    for (const key of ['status', 'describedby', 'labelledby', 'id']) {
      if (key in this._given && target[key] === this._given[key]) target[key] = undefined;
      delete this._given[key];
    }
    this._aria(field, null, null, false);
  }

  /** Sets one prop of an <eui-*> field, or takes it back (undefined) when the item set it. */
  _give(field: Element, key: string, value: unknown): void {
    const target = field as unknown as Record<string, unknown>;
    if (value === undefined) {
      if (key in this._given) {
        if (target[key] === this._given[key]) target[key] = undefined;
        delete this._given[key];
      }
      return;
    }
    if (this._given[key] === value && target[key] === value) return;
    this._given[key] = value;
    target[key] = value;
  }

  /** aria-invalid / aria-describedby on an element the item cannot reach through props (native, inner control). */
  // invalid null / describedby undefined: the field sets that attribute itself (its status / describedby prop), so it is left alone
  _aria(el: Element, invalid: boolean | null, describedby: string | null | undefined, required = false): void {
    let before = this._nativeAria.get(el);
    const req = required && el.matches(REQUIRABLE);
    if (!before) {
      if (!invalid && !describedby && !req) return;
      before = { invalid: el.getAttribute('aria-invalid'), describedby: el.getAttribute('aria-describedby'), required: el.getAttribute('aria-required') };
      this._nativeAria.set(el, before);
    }
    if (describedby !== undefined) setAttrs(el, { 'aria-describedby': [before.describedby, describedby].filter(Boolean).join(' ') || null });
    setAttrs(el, { 'aria-required': req ? 'true' : before.required });
    if (invalid !== null) setAttrs(el, { 'aria-invalid': invalid ? 'true' : before.invalid });
    if (!invalid && !describedby && !req) this._nativeAria.delete(el);
  }

  /** Native fields of this item (not those inside a nested element). */
  _natives(): NativeField[] {
    // the content box may not be in the item yet (first render): a field with no host above it is ours too
    const box = this._content ?? this;
    return [...box.querySelectorAll<NativeField>(NATIVE)].filter((el) => {
      const host = el.parentElement?.closest('[data-eui-host]');
      return !host || host === this;
    });
  }

  /** The form's `disabled` reaches native fields too (eui fields read it as a preset). */
  _followDisabled(disabled: boolean): void {
    this._formDisabled ??= new Set();
    const now = disabled ? this._natives() : [];
    for (const el of now) {
      if (el.disabled) continue;
      el.disabled = true;
      this._formDisabled.add(el);
    }
    for (const el of [...this._formDisabled]) {
      if (now.includes(el)) continue;
      el.disabled = false;
      this._formDisabled.delete(el);
    }
  }

  /** The control inside an <eui-*> field that takes aria attributes the field has no prop for. */
  _innerControl(field: Element): Element | null {
    for (const sel of ['[role=combobox]', '[role=radiogroup]', '[role=group]', '[role=switch]', 'input:not([type=hidden])', 'textarea', 'button']) {
      const el = field.querySelector(sel);
      if (el) return el;
    }
    return null;
  }

  override render(p: ElementProps<typeof EuiFormItem>): void {
    if (!this._root) this._build();
    this._given ??= {};
    this._nativeAria ??= new WeakMap();
    const form = this._form();
    const fp = form ? (form.props as ElementProps<typeof EuiForm>) : undefined;
    const name = p.name;
    let field = this._field();
    if (field && isEui(field) && !upgraded(field)) {
      // its module has not run yet: tie it once it has
      void customElements.whenDefined(field.localName).then(() => this.requestUpdate());
      field = null;
    }
    this._bind(field, form, name);
    const store = form && name !== undefined ? form._s() : undefined;

    // the form's itemClassNames / itemStyles under the item's own
    const merged = mergeProps({ classNames: fp?.itemClassNames, styles: fp?.itemStyles }, { classNames: p.classNames, styles: p.styles }) as { classNames?: PartClassNames; styles?: PartStyles };
    const part = this.parts({ ...p, classNames: merged.classNames, styles: merged.styles });

    // ids: "<form name>_<field>" for a named field
    const id = name !== undefined && form ? `${form._idPrefix()}_${name}` : (this._autoId ??= `eui-form-item-${++itemSeq}`);
    const errors: string[] = Array.isArray(p.errors) ? p.errors.map(String) : name !== undefined ? (store?.errors[name] ?? []) : [];
    const validating = name !== undefined && !!store?.validating.has(name);
    const validated = name !== undefined && !!store?.validated.has(name);
    const status: FormItemStatus | undefined =
      p.validateStatus || (validating ? 'validating' : errors.length ? 'error' : p.hasFeedback && validated ? 'success' : undefined);
    // the help text first, then the errors (all of them describe the field)
    const hasHelp = p.help !== undefined && p.help !== null && p.help !== '';
    const messages = hasHelp ? [p.help as string, ...errors] : errors;
    const helpId = `${id}_help`;
    const extraId = `${id}_extra`;
    const hasExtra = !p.noStyle && (this.hasSlotted('extra') || !!p.extra);
    const required = this._isRequired();
    if (form && !!this._wasRequired !== required) {
      this._wasRequired = required;
      form._renderTop();
    }
    this._followDisabled(!!fp?.disabled);
    const labelText = this._labelBox;
    const hasLabel = !p.noStyle && (p.label !== undefined || this.hasSlotted('label'));
    const labelId = hasLabel ? `${id}-label` : undefined;

    // the field: id (for the label), status, aria-describedby
    let forId: string | null = null;
    if (field) {
      const props = propsOf(field);
      const eui = upgraded(field);
      const target = field as unknown as Record<string, unknown>;
      if (eui ? 'id' in props : true) {
        const own = target.id as string | undefined;
        if (own && own !== this._given.id) forId = own;
        else {
          if (eui) this._give(field, 'id', id);
          else if (!field.id) {
            field.id = id;
            this._given.id = id;
          }
          forId = id;
        }
      }
      const fieldStatus = status === 'error' || status === 'warning' ? status : undefined;
      const describe = [!p.noStyle && messages.length ? helpId : null, hasExtra ? extraId : null].filter(Boolean).join(' ') || null;
      if (eui && 'status' in props) this._give(field, 'status', fieldStatus);
      if (eui && 'describedby' in props) {
        const ownDescribed = field.getAttribute('aria-describedby');
        this._give(field, 'describedby', describe ? [ownDescribed, describe].filter(Boolean).join(' ') : undefined);
      }
      if (eui && LABELLED_BY.has(field.localName) && 'labelledby' in props) {
        const named = field.hasAttribute('aria-labelledby') || field.hasAttribute('aria-label');
        this._give(field, 'labelledby', labelId && !named ? labelId : undefined);
      }
      if (!eui) {
        // a radio list: aria-required has no place on one radio
        this._aria(field, status === 'error', describe, required);
      } else {
        // aria-required (and, for fields without those props, aria-invalid / describedby) on the inner control, after it renders
        const invalid = !('status' in props) ? status === 'error' : null;
        const desc = !('describedby' in props) ? describe : undefined;
        const el = field as EuiElement;
        void el.updateComplete.then(() => {
          const inner = this._innerControl(el);
          if (inner) this._aria(inner, invalid, desc, required);
        });
      }
    }

    // layout
    const layout: FormLayout = (fp?.layout as FormLayout | undefined) ?? 'vertical';
    const horizontal = layout === 'horizontal';
    const look = formItemLook({
      layout,
      labelSpan: span(p.labelCol ?? fp?.labelCol),
      wrapperSpan: span(p.wrapperCol ?? fp?.wrapperCol),
      labelWidth: width(p.labelWidth ?? fp?.labelWidth),
      labelAlign: fp?.labelAlign,
    });
    const root = this._root as HTMLDivElement;
    if (p.noStyle) {
      // only the field: the content box stands in for the whole item
      place(root, [this._content], [this._labelCol, this._spacer, this._wrapper, this._content]);
      this.applyPart(root, { 'data-slot': 'form-item', className: 'contents' });
      return;
    }
    this.applyPart(root, part('root', look.root));

    // label: text (or slot="label"), colon, required mark / optional, tooltip
    const mark = p.requiredMark ?? fp?.requiredMark ?? true;
    if (!this.hasSlotted('label')) {
      this._labelNode.data = p.label ?? '';
      if (this._labelNode.parentNode !== labelText) labelText.append(this._labelNode);
    } else this._labelNode.remove();
    this._colon.data = horizontal && fp?.colon === true && p.label !== undefined && !this.hasSlotted('label') ? ':' : '';
    const texts = form ? form.texts('Form', fp?.locale) : this.texts('Form');
    this._opt.textContent = `(${texts.optional})`;
    let labelKids: Node[];
    const prevCustom = this._custom;
    if (typeof mark === 'function') {
      const drawn = mark(`${this._labelText() ?? ''}${this._colon.data}`, { required: !!required });
      this._custom = typeof drawn === 'string' ? document.createTextNode(drawn) : drawn;
      labelKids = [this._custom];
    } else {
      this._custom = null;
      const kids: (Node | false)[] = [labelText, this._colon, required && mark !== false && mark !== 'optional' && this._req, !required && mark === 'optional' && this._opt];
      labelKids = kids.filter((n): n is Node => !!n);
    }
    place(this._label, labelKids, [labelText, this._colon, this._req, this._opt, prevCustom]);
    this.applyPart(this._label, part('label', FORM_PARTS.label));
    setAttrs(this._label, { id: labelId ?? null, for: forId });
    this.applyPart(this._req, part('required', FORM_PARTS.required));
    this.applyPart(this._opt, part('optional', FORM_PARTS.optional));
    if (p.tooltip) {
      (this._tip as HTMLElement & { title: string }).title = p.tooltip;
      this.applyPart(this._tipIcon, part('tooltip', FORM_PARTS.tooltip));
      setAttrs(this._tipIcon, { tabindex: '0', role: 'img', 'aria-label': p.tooltip });
    }
    place(this._labelCol, [this._label, !!p.tooltip && this._tip], [this._label, this._tip]);
    this.applyPart(this._labelCol, part('label-col', look.labelCol, look.labelColStyle));
    this._spacer.className = look.spacer;
    setStyle(this._spacer, look.labelColStyle);

    // field column: the field and its feedback icon, help / errors, extra
    this.applyPart(this._wrapper, part('wrapper', look.wrapper, look.wrapperStyle));
    this.applyPart(this._control, part('control', FORM_PARTS.control));
    const showFeedback = p.hasFeedback && status !== undefined;
    if (showFeedback) {
      const icon = (this._icons[status] ??= svgIcon(status === 'error' ? CircleX : status === 'warning' ? CircleAlert : status === 'success' ? CircleCheck : Loader2, { size: 16 }));
      this.applyPart(icon, part('feedback', formFeedbackClass(status)));
      place(this._feedback, [icon], Object.values(this._icons));
    }
    place(this._control, [this._content, showFeedback && this._feedback], [this._content, this._feedback]);

    // no live region per field: the error is read with the field (aria-describedby), the summary is announced once
    this.applyPart(this._help, part('help', formHelpClass(status)));
    setAttrs(this._help, { id: messages.length ? helpId : null, role: null });
    const lines = this._help.children;
    while (lines.length > messages.length) lines[lines.length - 1].remove();
    messages.forEach((m, i) => {
      const line = (lines[i] as HTMLElement | undefined) ?? this._help.appendChild(h('div'));
      if (line.textContent !== m) line.textContent = m;
      line.className = hasHelp && i === 0 && errors.length > 0 ? FORM_PARTS.helpLine : '';
    });

    setAttrs(this._extra, { id: hasExtra ? extraId : null });
    if (!this.hasSlotted('extra') && p.extra) {
      this._extraNode.data = p.extra;
      if (this._extraNode.parentNode !== this._extra) this._extra.append(this._extraNode);
    } else this._extraNode.remove();
    this.applyPart(this._extra, part('extra', FORM_PARTS.extra));
    place(this._wrapper, [this._control, messages.length > 0 && this._help, hasExtra && this._extra], [this._control, this._help, this._extra]);

    place(root, [hasLabel ? this._labelCol : look.spacer ? this._spacer : null, this._wrapper], [this._labelCol, this._spacer, this._wrapper, this._content]);
  }
}

EuiForm.define('eui-form');
EuiFormItem.define('eui-form-item');
