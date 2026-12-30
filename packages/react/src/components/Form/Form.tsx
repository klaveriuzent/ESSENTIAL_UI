import { Children, cloneElement, createContext, isValidElement, useContext, useEffect, useId, useReducer, useRef, useState } from 'react';
import { FormConfigContext, FormItemContext, FormStatusContext } from './context.ts';
import { RULE_MESSAGES, formShouldRecheck, formShouldValidate, runRules } from '@klaveriuzent/essential-ui-core/Form/rules.js';
import { FORM_PARTS, formHelpClass, formItemLook, formRootClass } from '@klaveriuzent/essential-ui-core/recipes/form.js';
import { alertBoxLook, alertIconLook, alertSetup } from '@klaveriuzent/essential-ui-core/recipes/alert.js';
import { buttonLook } from '@klaveriuzent/essential-ui-core/recipes/button.js';
import { sameDraftValues } from '@klaveriuzent/essential-ui-core/Form/draft.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { CircleX } from '../../lib/icons.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { mergeProps, slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { FormDraftStatus, useFormDraft } from './FormDraft.tsx';
import type { DraftStorage, FormDraftConfig, FormDraftStatusProps } from './FormDraft.tsx';
import type { CSSVarStyle, PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ComponentSize, FieldStatus, FieldVariant } from './context.ts';
import type { FormRule, FormRuleItem, FormTriggerName, RuleMessages } from '@klaveriuzent/essential-ui-core/Form/rules.js';
import type { FocusEvent, FormHTMLAttributes, ReactElement, ReactNode } from 'react';

export type { FormRule, FormRuleItem };
export type { DraftStorage, FormDraftConfig, FormDraftStatusProps };

/*
 * Form:
 *   const [form] = Form.useForm();
 *   <Form form={form} initialValues={...} onFinish={(values) => ...}>
 *     <Form.Item name="email" label="Email" rules={[{ required: true }, { type: 'email' }]}>
 *       <Input />
 *     </Form.Item>
 *   </Form>
 * Form.Item injects `value` + `onChange` into its child (valuePropName / trigger change that).
 */

/** Form values: field name -> value. */
export type FormValues = Record<string, unknown>;

/** A field that failed validation. */
export interface FormErrorField {
  name: string;
  errors: string[];
}

/** What onFinishFailed receives (and what validateFields() rejects with). */
export interface FormFinishFailedInfo<V extends object = FormValues> {
  values: V;
  errorFields: FormErrorField[];
}

/** The form "instance" returned by Form.useForm(). */
export interface FormInstance<V extends object = FormValues> {
  /** Value of one field */
  getFieldValue(name: string): unknown;
  /** All values */
  getFieldsValue(): V;
  /** Error messages of one field ([] when it is valid) */
  getFieldError(name: string): string[];
  setFieldValue(name: string, value: unknown): void;
  setFieldsValue(values: Partial<V>): void;
  /** Back to initialValues (all fields, or only the given names), clearing their errors */
  resetFields(names?: string[]): void;
  /** Validates one field; resolves with its error messages */
  validateField(name: string): Promise<string[]>;
  /** Resolves with the values, or rejects with { values, errorFields } */
  validateFields(names?: string[]): Promise<V>;
  /**
   * Validates, then calls onFinish or onFinishFailed. A second call while onFinish's Promise runs is ignored;
   * a rejected onFinish Promise is not thrown again (the values and the draft stay for another try).
   */
  submit(): Promise<void>;
  /** Whether the user changed this field */
  isFieldTouched(name: string): boolean;
  /** Whether the user changed any of the fields (all, or `names`); allTouched: every one of them */
  isFieldsTouched(names?: string[], allTouched?: boolean): boolean;
}

/** Form callbacks the store calls (method syntax: a Form typed with its own values still fits). */
interface FormCallbacks {
  onFinish?(values: FormValues): unknown;
  onFinishFailed?(info: FormFinishFailedInfo): void;
  onValuesChange?(changedValues: FormValues, allValues: FormValues): void;
}

/** A registered field: its rules and label (for the messages). */
interface FieldEntry {
  rules: FormRuleItem[] | undefined;
  label: ReactNode;
  required?: boolean;
  /** fields its rules read: it is checked again when the user changes one of them */
  dependencies?: string[];
  trigger?: FormValidateTrigger;
}

/** The instance with the internals Form and Form.Item use. */
interface FormStore extends FormInstance {
  values: FormValues;
  errors: Record<string, string[]>;
  fields: Map<string, FieldEntry>;
  runs: Record<string, number>;
  initialValues: FormValues;
  initialized: boolean;
  callbacks: FormCallbacks;
  messages?: Partial<RuleMessages>;
  /** fields the user changed */
  touched: Set<string>;
  /** changed since the start, the last reset or the last successful submit */
  dirty: boolean;
  /** a submit is running (validation or onFinish): another one is ignored */
  busy: boolean;
  /** onFinish returned a Promise that has not settled yet */
  submitting: boolean;
  /** show the error summary (after a failed submit, until the errors are fixed or the form resets) */
  summary: boolean;
  /** counts failed submits: the Form moves focus once per failed submit */
  failedSubmits: number;
  /** name -> id of the field's control */
  ids: Map<string, string>;
  /** name -> the Form.Item's root element */
  roots: Map<string, HTMLElement>;
  /** fields that hold a password: never saved in a draft */
  secret: Set<string>;
  notify(): void;
  subscribe(fn: () => void): () => void;
}

// every store createFormStore made, so an instance from useForm() leads back to its store
const stores = new WeakMap<object, FormStore>();

function createFormStore(): FormStore {
  const listeners = new Set<() => void>();
  const store: FormStore = {
    values: {},
    errors: {},
    fields: new Map(), // name -> { rules, label }
    runs: {}, // name -> number of the latest validation, so an older async result cannot overwrite it
    initialValues: {},
    initialized: false,
    callbacks: {},
    touched: new Set(),
    dirty: false,
    busy: false,
    submitting: false,
    summary: false,
    failedSubmits: 0,
    ids: new Map(),
    roots: new Map(),
    secret: new Set(),
    notify: () => listeners.forEach((l) => l()),
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },

    getFieldValue: (name) => store.values[name],
    getFieldsValue: () => ({ ...store.values }),
    getFieldError: (name) => store.errors[name] ?? [],
    setFieldValue: (name, value) => {
      store.values = { ...store.values, [name]: value };
      store.notify();
    },
    setFieldsValue: (values) => {
      store.values = { ...store.values, ...values };
      store.notify();
    },
    resetFields: (names) => {
      const list = names ?? Object.keys({ ...store.values, ...store.initialValues });
      const values = { ...store.values };
      const errors = { ...store.errors };
      for (const n of list) {
        values[n] = store.initialValues[n];
        delete errors[n];
        store.touched.delete(n);
        store.runs[n] = (store.runs[n] ?? 0) + 1; // a validation still running must not bring errors back
      }
      store.values = values;
      store.errors = errors;
      if (!names) {
        store.dirty = false;
        store.summary = false;
      }
      store.notify();
    },
    validateField: async (name) => {
      const run = (store.runs[name] = (store.runs[name] ?? 0) + 1);
      const field = store.fields.get(name);
      const errors = await runRules(field?.rules, store.values[name], field?.label, store.values, store.messages);
      // a newer validation (the user kept typing) or a reset happened meanwhile: its result counts
      if (store.runs[name] === run) {
        store.errors = { ...store.errors, [name]: errors };
        // every error fixed: the summary has done its job
        if (store.summary && !Object.values(store.errors).some((e) => e.length)) store.summary = false;
        store.notify();
      }
      return errors;
    },
    /** Resolves with the values, or rejects with { values, errorFields: [{ name, errors }] }. */
    validateFields: async (names) => {
      const list = names ?? [...store.fields.keys()];
      const results = await Promise.all(list.map(async (n) => ({ name: n, errors: await store.validateField(n) })));
      const errorFields = results.filter((r) => r.errors.length);
      if (errorFields.length) throw { values: store.getFieldsValue(), errorFields };
      return store.getFieldsValue();
    },
    submit: async () => {
      // a second submit (double click, Enter pressed twice) while the first is still running does nothing
      if (store.busy) return;
      store.busy = true;
      try {
        let values: FormValues;
        try {
          values = await store.validateFields();
        } catch (err) {
          if (!isFinishFailed(err)) throw err;
          store.summary = true;
          store.failedSubmits += 1;
          store.notify();
          store.callbacks.onFinishFailed?.(err);
          return;
        }
        store.summary = false;
        const result = store.callbacks.onFinish?.(values);
        if (isThenable(result)) {
          store.submitting = true;
          store.notify();
          try {
            await result;
          } catch {
            // the save failed: the app shows why (its own Promise); the values, the draft and the unsaved state stay
            return;
          } finally {
            store.submitting = false;
            store.notify();
          }
        }
        store.dirty = false;
      } finally {
        store.busy = false;
      }
    },
    isFieldTouched: (name) => store.touched.has(name),
    isFieldsTouched: (names, allTouched = false) => {
      if (!names && !allTouched) return store.touched.size > 0;
      const list = names ?? [...store.fields.keys()];
      return allTouched ? list.length > 0 && list.every((n) => store.touched.has(n)) : list.some((n) => store.touched.has(n));
    },
  };
  stores.set(store, store);
  return store;
}

/** The user changed or left `source`: the fields that depend on it are checked again (each with its own timing). */
function recheckDependents(store: FormStore, source: string, event: FormTriggerName): void {
  for (const [name, field] of [...store.fields]) {
    if (name === source || !field.rules?.length || !field.dependencies?.includes(source)) continue;
    const state = { sourceTouched: store.touched.has(source), touched: store.touched.has(name), hasErrors: store.getFieldError(name).length > 0, value: store.values[name] };
    if (formShouldRecheck(field.trigger, event, state)) void store.validateField(name);
  }
}

const isThenable = (v: unknown): v is PromiseLike<unknown> => typeof v === 'object' && v !== null && typeof (v as { then?: unknown }).then === 'function';

const FOCUSABLE = 'input:not([type=hidden]):not([disabled]),select:not([disabled]),textarea:not([disabled]),button:not([disabled]),[tabindex]:not([tabindex="-1"]),[contenteditable="true"]';
// roles (and native fields) that aria-required is allowed on
const REQUIRABLE = 'input,select,textarea,[role=combobox],[role=textbox],[role=listbox],[role=radiogroup],[role=spinbutton],[role=checkbox],[role=switch],[role=tree],[role=gridcell]';

/** The element to focus for a field: its control (by id), or the first focusable element in it / in its item. */
function fieldTarget(store: FormStore, name: string): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  const id = store.ids.get(name);
  const el = id ? document.getElementById(id) : null;
  if (el?.matches(FOCUSABLE)) return el;
  return el?.querySelector<HTMLElement>(FOCUSABLE) ?? store.roots.get(name)?.querySelector<HTMLElement>(FOCUSABLE) ?? null;
}

/** Fields with errors, in the order they appear on the page. */
function errorNames(store: FormStore): string[] {
  const names = [...store.fields.keys()].filter((n) => (store.errors[n]?.length ?? 0) > 0);
  const node = (n: string): Node | null => {
    const id = store.ids.get(n);
    return store.roots.get(n) ?? (id && typeof document !== 'undefined' ? document.getElementById(id) : null);
  };
  return names
    .map((n, i) => ({ n, i, el: node(n) }))
    .sort((a, b) => (a.el && b.el && a.el !== b.el ? (a.el.compareDocumentPosition(b.el) & 4 ? -1 : 1) : a.i - b.i))
    .map((x) => x.n);
}

/**
 * Moves focus to a field (and scrolls it into view). First it sends the bubbling 'eui:reveal' event
 * (Collapse's COLLAPSE_REVEAL_EVENT, a plain string here so Form does not pull Collapse in), so a closed
 * panel around the field opens before the focus moves.
 */
function focusField(store: FormStore, name: string): void {
  const el = fieldTarget(store, name);
  if (!el) return;
  el.dispatchEvent(new Event('eui:reveal', { bubbles: true }));
  el.focus();
  el.scrollIntoView?.({ block: 'center' });
}

const ERROR_SETUP = alertSetup({ type: 'error', showIcon: true });
const ERROR_BOX = alertBoxLook(ERROR_SETUP);
const UNDO_BUTTON = buttonLook({ size: 'small' });

const isFinishFailed = (err: unknown): err is FormFinishFailedInfo =>
  typeof err === 'object' && err !== null && Array.isArray((err as Partial<FormFinishFailedInfo>).errorFields);

/**
 * The store behind a form instance (a new one without an instance): values, initial values and
 * change subscription, for the components built on Form (SchemaForm). Internal: not exported from
 * the package index.
 */
export function useFormStore(form?: FormInstance<object>): FormStore {
  const ref = useRef<FormStore | undefined>(form && stores.get(form));
  if (!ref.current) ref.current = createFormStore();
  return ref.current;
}

/** const [form] = Form.useForm(); */
function useForm<V extends object = FormValues>(form?: FormInstance<V>): [FormInstance<V>] {
  const instance: FormInstance = useFormStore(form);
  // the store keeps values by name; V only types what the app reads back
  return [instance as FormInstance<V>];
}

/** Column of the 24-column grid: { span: 6 } = a quarter. */
export interface FormColumn {
  span?: number;
}

/** requiredMark: the * on required fields, "(optional)" on the others, none, or a function drawing the label. */
export type FormRequiredMark = boolean | 'optional' | ((label: ReactNode, info: { required: boolean }) => ReactNode);

export type FormLayout = 'horizontal' | 'vertical' | 'inline';

/**
 * When fields validate. Default (unset): when the user leaves a field they changed, and on submit; while
 * the user types, only an error already shown is checked again (so it goes away once the value is right).
 * 'onChange': on every change. 'onBlur': on every blur. A list: those. false or 'submit': only on submit.
 */
export type FormValidateTrigger = 'onChange' | 'onBlur' | 'submit' | false | ('onChange' | 'onBlur')[];

/** Parts of a Form.Item. */
export type FormItemPart = 'root' | 'label-col' | 'label' | 'required' | 'optional' | 'wrapper' | 'control' | 'help' | 'extra';

interface FormContextValue {
  store: FormStore;
  idPrefix: string;
  layout: FormLayout;
  labelCol: FormColumn | undefined;
  wrapperCol: FormColumn | undefined;
  labelAlign: 'left' | 'right';
  requiredMark: FormRequiredMark;
  colon: boolean;
  labelWidth: number | string | undefined;
  itemClassNames: PartProps<FormItemPart>['classNames'];
  itemStyles: PartProps<FormItemPart>['styles'];
  optionalText: string;
  validateTrigger: FormValidateTrigger | undefined;
}

const FormContext = createContext<FormContextValue | null>(null);

export interface FormProps<V extends object = FormValues>
  extends Omit<FormHTMLAttributes<HTMLFormElement>, 'name' | 'onSubmit' | 'onReset' | 'className' | 'style' | 'children'>,
    PartProps<'root'> {
  /** Instance from Form.useForm() */
  form?: FormInstance<V>;
  /** Form name; field ids become "<name>_<field>" */
  name?: string;
  /** Starting values (also what resetFields() goes back to) */
  initialValues?: Partial<V>;
  /**
   * After validation passes, with all values. Return a Promise (e.g. the save request) and the form waits:
   * another submit is ignored meanwhile, Form.useStatus() reports `submitting`, and a draft is only
   * cleared once it resolves (a rejected Promise keeps the values and the draft).
   */
  /** Return a Promise to keep the form busy until it settles; any other return value is ignored. */
  onFinish?: (values: V) => unknown;
  /** When validation fails */
  onFinishFailed?: (info: FormFinishFailedInfo<V>) => void;
  /** After a field changes: the changed value and all values */
  onValuesChange?: (changedValues: Partial<V>, allValues: V) => void;
  /** Label placement. @default 'horizontal' */
  layout?: FormLayout;
  /** Label column, { span } out of 24 (horizontal layout) */
  labelCol?: FormColumn;
  /** Field column, { span } out of 24 (horizontal layout) */
  wrapperCol?: FormColumn;
  /** Label alignment in the horizontal layout. @default 'left' */
  labelAlign?: 'left' | 'right';
  /** Size of every field inside */
  size?: ComponentSize;
  /** Disables every field inside */
  disabled?: boolean;
  /** Look of every field inside */
  variant?: FieldVariant;
  /** The * on required fields, "(optional)" on the others, none, or a function drawing the label. @default true */
  requiredMark?: FormRequiredMark;
  /** ":" after labels (horizontal layout). @default false */
  colon?: boolean;
  /** Label width in the horizontal layout (number = px, or a CSS length); replaces labelCol */
  labelWidth?: number | string;
  /** classNames for every Form.Item inside (an item's own classNames win per part) */
  itemClassNames?: PartProps<FormItemPart>['classNames'];
  /** styles for every Form.Item inside */
  itemStyles?: PartProps<FormItemPart>['styles'];
  /** Validation message texts */
  locale?: ComponentLocaleProp<'Form'>;
  /**
   * Keep unsent values in the browser: the name of the draft, or settings. Saved a short while after each
   * change, offered back when the form opens again, cleared after a successful submit or a reset.
   */
  draft?: string | FormDraftConfig;
  /** When fields validate (each Form.Item may set its own). Default: on leaving a changed field and on submit. */
  validateTrigger?: FormValidateTrigger;
  /** After a failed submit, a box above the form lists the errors as links, and focus moves to it. @default true */
  errorSummary?: boolean;
  /** The line "Fields marked * are required" above the fields (with the default requiredMark). @default true, except in the inline layout */
  requiredHint?: boolean;
  /** Warn before leaving the page with unsaved changes; Form.DraftStatus then shows "Unsaved changes". @default false */
  dirtyGuard?: boolean;
  children?: ReactNode;
}

/**
 * @param form            instance from Form.useForm() (optional)
 * @param name            form name; field ids become "<name>_<field>"
 * @param initialValues
 * @param onFinish        (values) => void, after validation passes
 * @param onFinishFailed  ({ values, errorFields }) => void
 * @param onValuesChange  (changedValues, allValues) => void
 * @param layout          'horizontal' | 'vertical' | 'inline'
 * @param labelCol        { span } out of 24, horizontal layout
 * @param wrapperCol      { span } out of 24, horizontal layout
 * @param size            default size for every field
 * @param disabled        disables every field
 * @param variant         field look for every field: 'outlined' | 'filled' | 'borderless' | 'underlined'
 * @param labelAlign      'left' (default) | 'right', horizontal layout
 * @param requiredMark    true: a red * after the label of required fields; false: no mark; 'optional': no *,
 *                        "(optional)" after the label of fields that are not required;
 *                        (label, { required }) => ReactNode: draws the whole label content
 * @param colon           show ":" after labels (horizontal); off by default
 * @param labelWidth      label width in the horizontal layout (number = px, or a CSS length); replaces labelCol
 * @param itemClassNames  classNames for every Form.Item inside (an item's own classNames win per part)
 * @param itemStyles      styles for every Form.Item inside
 * @param classNames / styles  class / style per part: root (data-slot="form")
 * Defaults for every Form can come from <ConfigProvider components={{ Form: {...} }}>.
 * Other props (id, aria-*, autoComplete, ...) reach the <form> element.
 */
function Form<V extends object = FormValues>(props: FormProps<V>) {
  const {
  form: formProp,
  name: formName,
  initialValues,
  onFinish,
  onFinishFailed,
  onValuesChange,
  layout = 'horizontal',
  labelCol,
  wrapperCol,
  labelAlign = 'left',
  size,
  disabled,
  variant,
  requiredMark = true,
  colon = false,
  labelWidth,
  itemClassNames,
  itemStyles,
  locale: localeProp,
  draft,
  validateTrigger,
  errorSummary = true,
  requiredHint,
  dirtyGuard = false,
  className,
  style,
  classNames,
  styles,
  children,
  ...rest
  } = useComponentProps('Form', props);
  const slot = slots('form', { className, style, classNames, styles });
  const store = useFormStore(formProp);
  // validation messages; the store reads them whenever it validates
  store.messages = useComponentLocale('Form', RULE_MESSAGES, localeProp);
  const [, rerender] = useReducer((x: number) => x + 1, 0);
  // field ids are "<form name>_<field>"; unnamed forms get a unique prefix, so two forms with
  // an "email" field on one page do not share an id
  const autoPrefix = useId();
  const idPrefix = formName ?? `form${autoPrefix.replace(/[^\w-]/g, '')}`;

  if (!store.initialized) {
    store.initialValues = { ...initialValues };
    store.values = { ...initialValues };
    store.initialized = true;
  }
  const texts = { ...RULE_MESSAGES, ...store.messages };
  const drafts = useFormDraft(draft, {
    getValues: () => store.getFieldsValue(),
    setValues: (v) => store.setFieldsValue(v),
    initialValues: store.initialValues,
    getExclude: () => [...store.secret],
  });
  // the values before the reset button, while "Undo" is offered (and the element focused then)
  const [undo, setUndo] = useState<{ values: FormValues; focus: HTMLElement | null } | null>(null);
  const undoRef = useRef(undo);
  undoRef.current = undo;
  // the store works on plain name -> value records; the app's callbacks are typed with V
  store.callbacks = {
    onFinish: (values: FormValues) => {
      if (undoRef.current) setUndo(null);
      const result = (onFinish as FormCallbacks['onFinish'])?.(values);
      // the draft goes only once the save worked: a failed request keeps it
      if (isThenable(result)) return Promise.resolve(result).then(() => drafts.clear());
      drafts.clear();
      return result;
    },
    onFinishFailed,
    onValuesChange: (changed: FormValues, all: FormValues) => {
      if (undoRef.current) setUndo(null);
      (onValuesChange as FormCallbacks['onValuesChange'])?.(changed, all);
      drafts.changed(all);
    },
  } as FormCallbacks;

  useEffect(() => {
    const unsubscribe = store.subscribe(rerender);
    // the fields registered (and maybe asked for a render) before this effect: render once with them
    rerender();
    return unsubscribe;
  }, [store]);

  // after a failed submit focus moves once: to the summary, or (without it) to the first field with an error
  const summaryRef = useRef<HTMLDivElement>(null);
  const focusedFor = useRef(store.failedSubmits);
  useEffect(() => {
    if (store.failedSubmits === focusedFor.current) return;
    focusedFor.current = store.failedSubmits;
    if (errorSummary && summaryRef.current) {
      summaryRef.current.focus();
      summaryRef.current.scrollIntoView?.({ block: 'nearest' });
    } else {
      const first = errorNames(store)[0];
      if (first !== undefined) focusField(store, first);
    }
  });

  // whether any field is required (a required Form.Item asks the form to render again when it comes or goes)
  const hasRequired = [...store.fields.values()].some((f) => f.required);

  // leaving the page with unsaved changes asks first
  useEffect(() => {
    if (!dirtyGuard || typeof window === 'undefined') return undefined;
    const warn = (e: BeforeUnloadEvent) => {
      if (!store.dirty || store.submitting) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirtyGuard, store]);

  const summaryNames = errorSummary && store.summary ? errorNames(store) : [];
  const summaryId = `${idPrefix}-error-summary`;
  const showHint = (requiredHint ?? layout !== 'inline') && requiredMark === true && hasRequired;

  return (
    <FormConfigContext.Provider value={{ size, disabled, variant }}>
      <FormStatusContext.Provider value={{ submitting: store.submitting }}>
        <FormContext.Provider
          value={{ store, idPrefix, layout, labelCol, wrapperCol, labelAlign, requiredMark, colon, labelWidth, itemClassNames, itemStyles, optionalText: texts.optional, validateTrigger }}
        >
          <form
            aria-busy={store.submitting || undefined}
            {...rest}
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (undoRef.current) setUndo(null);
              void store.submit();
            }}
            onReset={(e) => {
              e.preventDefault();
              const before = store.getFieldsValue();
              const changed = !sameDraftValues(before, store.initialValues);
              const focus = typeof document !== 'undefined' && document.activeElement instanceof HTMLElement ? document.activeElement : null;
              store.resetFields();
              drafts.clear();
              // a reset is easy to hit by mistake: offer to take it back while nothing else changed
              setUndo(changed ? { values: before, focus } : null);
            }}
            {...slot('root', formRootClass(layout))}
          >
            {drafts.notice}
            {undo && (
              <div role="status" data-slot="form-reset-notice" className={FORM_PARTS.notice}>
                <span>{texts.resetDone}</span>
                <button
                  type="button"
                  {...UNDO_BUTTON}
                  onClick={() => {
                    const { values, focus } = undo;
                    setUndo(null);
                    store.setFieldsValue(values);
                    store.dirty = true;
                    drafts.changed(store.getFieldsValue());
                    // the button goes away: focus goes back to where it was (the reset button)
                    if (focus?.isConnected) focus.focus();
                  }}
                >
                  {texts.undo}
                </button>
              </div>
            )}
            {summaryNames.length > 0 && (
              <div
                ref={summaryRef}
                tabIndex={-1}
                role="group"
                aria-labelledby={`${summaryId}-title`}
                data-slot="form-error-summary"
                className={cx(ERROR_BOX.className, 'mb-5 outline-none focus-visible:ring-2 focus-visible:ring-danger')}
                style={ERROR_BOX.style}
              >
                <span className={alertIconLook(ERROR_SETUP)}>
                  <CircleX aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div id={`${summaryId}-title`} className="font-medium">
                    {texts.summary(summaryNames.length)}
                  </div>
                  <ul className={FORM_PARTS.summaryList}>
                    {summaryNames.map((n) => (
                      <li key={n}>
                        <a
                          href={`#${store.ids.get(n) ?? ''}`}
                          className={FORM_PARTS.summaryLink}
                          onClick={(e) => {
                            e.preventDefault();
                            focusField(store, n);
                          }}
                        >
                          {store.errors[n][0]}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
            {showHint && (
              <p data-slot="form-required-hint" className={FORM_PARTS.requiredHint}>
                {texts.requiredHint}
              </p>
            )}
            {drafts.provide(children, { unsaved: dirtyGuard && store.dirty })}
          </form>
        </FormContext.Provider>
      </FormStatusContext.Provider>
    </FormConfigContext.Provider>
  );
}

/** Reads the value out of whatever the control's onChange gives us. */
function valueFromEvent(e: unknown, valuePropName: string): unknown {
  if (!e || typeof e !== 'object') return e;
  // Upload reports { file, fileList }; with valuePropName="fileList" the list is the value
  if (valuePropName === 'fileList' && 'fileList' in e && Array.isArray(e.fileList)) return e.fileList;
  if ('target' in e && e.target && typeof e.target === 'object') {
    const target = e.target as { type?: unknown; checked?: unknown; value?: unknown };
    return valuePropName === 'checked' || target.type === 'checkbox' ? target.checked : target.value;
  }
  return e;
}

export interface FormItemProps extends PartProps<FormItemPart> {
  /** Field name in the form values */
  name?: string;
  label?: ReactNode;
  /** Validation rules: [{ required, message, type, min, max, len, pattern, whitespace, validator }] */
  rules?: FormRuleItem[];
  /**
   * Names of the fields this field's rules read (an end time after the start time). When the user changes
   * one of them, this field is checked again, with its own validateTrigger: by default a shown error at
   * once, otherwise on leaving the other field. An empty field the user has not touched is left alone.
   */
  dependencies?: string[];
  /** Show the * without a required rule */
  required?: boolean;
  /** The control's value prop: 'checked' for Checkbox / Switch, 'fileList' for Upload. @default 'value' */
  valuePropName?: string;
  /** Event prop that reports changes. @default 'onChange' */
  trigger?: string;
  /** Custom way to read the value from the change event's arguments */
  getValueFromEvent?: { read(...args: unknown[]): unknown }['read'];
  /** Text below the field (error messages show under it) */
  help?: ReactNode;
  /** Extra hint below the field */
  extra?: ReactNode;
  /** The field's name in validation messages, when the label is not plain text. @default the label, or "This field" */
  messageLabel?: string;
  /** When this field validates, over the Form's validateTrigger */
  validateTrigger?: FormValidateTrigger;
  /** Force a status */
  validateStatus?: FieldStatus;
  /** Only connect the field: no label, no spacing. @default false */
  noStyle?: boolean;
  /** This item's label column, over the Form's */
  labelCol?: FormColumn;
  /** This item's field column, over the Form's */
  wrapperCol?: FormColumn;
  /** This item's label width (horizontal layout), over the Form's labelWidth */
  labelWidth?: number | string;
  /** This item's mark, over the Form's requiredMark */
  requiredMark?: FormRequiredMark;
  children?: ReactNode;
}

/**
 * @param name           field name in the form values
 * @param label
 * @param rules          [{ required, message, type, min, max, len, pattern, whitespace, validator }]
 * @param dependencies   names of the fields the rules read: a change there checks this field again
 * @param required       show the * without a required rule
 * @param valuePropName  'checked' for Checkbox / Switch, 'fileList' for Upload
 * @param getValueFromEvent  (...args) => value, custom way to read the value from the change event
 * @param trigger        event prop that reports changes (default 'onChange')
 * @param help           text below the field (replaces error messages)
 * @param extra          extra hint below the field
 * @param validateStatus force a status: 'error' | 'warning'
 * @param noStyle        only connect the field, no label / spacing
 * @param labelWidth     this item's label width (horizontal layout), over the Form's labelWidth
 * @param requiredMark   this item's mark, over the Form's requiredMark (same values)
 * @param classNames / styles  class / style per part: root, label-col, label, required, optional, wrapper, control,
 *                       help, extra (data-slot="form-item-<part>"); the Form's itemClassNames / itemStyles sit under them
 * Defaults for every Form.Item can come from <ConfigProvider components={{ 'Form.Item': {...} }}>.
 */
function Item(props: FormItemProps) {
  const {
  name,
  label,
  rules,
  dependencies,
  required,
  valuePropName = 'value',
  trigger = 'onChange',
  getValueFromEvent,
  help,
  extra,
  messageLabel,
  validateTrigger: itemTrigger,
  validateStatus,
  noStyle = false,
  labelCol: itemLabelCol,
  wrapperCol: itemWrapperCol,
  labelWidth: itemLabelWidth,
  requiredMark: itemRequiredMark,
  className,
  style,
  classNames: ownClassNames,
  styles: ownStyles,
  children,
  } = useComponentProps('Form.Item', props);
  const ctx = useContext(FormContext);
  // the Form's itemClassNames / itemStyles under the item's own
  const { classNames, styles } = mergeProps({ classNames: ctx?.itemClassNames, styles: ctx?.itemStyles }, { classNames: ownClassNames, styles: ownStyles });
  const slot = slots('form-item', { className, style, classNames, styles });
  const autoId = useId();
  const store = ctx?.store;
  const id = name !== undefined && ctx ? `${ctx.idPrefix}_${name}` : autoId;

  // Register the field so validateFields() knows its rules. Render keeps the rules current; the
  // effect registers again after a cleanup (StrictMode remount, or another Item with the same name
  // unmounting while this one mounts), which would otherwise leave the field unvalidated.
  const isRequired = required ?? rules?.some((r) => typeof r === 'object' && r.required);
  const trig = itemTrigger !== undefined ? itemTrigger : ctx?.validateTrigger;
  const field: FieldEntry = { rules, label: messageLabel ?? label, required: !!isRequired, dependencies, trigger: trig };
  const fieldRef = useRef(field);
  fieldRef.current = field;
  if (store && name !== undefined) {
    store.fields.set(name, field);
    store.ids.set(name, id);
  }
  useEffect(() => {
    if (!store || name === undefined) return;
    store.fields.set(name, fieldRef.current);
    store.ids.set(name, id);
    return () => {
      store.fields.delete(name);
      if (store.ids.get(name) === id) store.ids.delete(name);
    };
  }, [store, name, id]);

  // the form shows "Fields marked * are required" while it has a required field
  useEffect(() => {
    if (!store || name === undefined || !isRequired) return undefined;
    store.notify();
    // after the field's own cleanup has removed it (or it stopped being required): the form looks again
    return () => store.notify();
  }, [store, name, isRequired]);

  const errors: string[] = store && name !== undefined ? store.getFieldError(name) : [];
  const status = validateStatus ?? (errors.length ? 'error' : undefined);

  // messages below the field: the help text first, then the errors (both reach the field through aria-describedby)
  const hasHelp = help !== undefined && help !== null && help !== false;
  const messages: ReactNode[] = hasHelp ? [help, ...errors] : errors;
  const helpId = `${id}_help`;
  const extraId = `${id}_extra`;
  const hasExtra = !noStyle && !!extra;
  const describedBy = [!noStyle && messages.length > 0 && helpId, hasExtra && extraId].filter(Boolean).join(' ') || undefined;

  // leaving the field checks it (by default only once the user changed it)
  const blur = (e?: FocusEvent<HTMLElement>) => {
    if (!store || name === undefined) return;
    const next = e?.relatedTarget as Node | null | undefined;
    if (next && e?.currentTarget.contains(next)) return;
    recheckDependents(store, name, 'blur');
    if (rules?.length && formShouldValidate(trig, 'blur', { touched: store.touched.has(name), hasErrors: store.getFieldError(name).length > 0 })) void store.validateField(name);
  };

  const child = isValidElement<Record<string, unknown>>(children) ? (Children.only(children) as ReactElement<Record<string, unknown>>) : null;
  // a plain <input> / <select> / <textarea> reads nothing from the context: it gets the id and aria attributes as props
  const native = child && typeof child.type === 'string' && ['input', 'select', 'textarea'].includes(child.type) ? child : null;
  const nativeProps: Record<string, unknown> = {};
  if (native) {
    const own = native.props;
    if (own.id === undefined) nativeProps.id = id;
    if (describedBy) nativeProps['aria-describedby'] = [own['aria-describedby'], describedBy].filter(Boolean).join(' ');
    if (isRequired && own['aria-required'] === undefined) nativeProps['aria-required'] = true;
    if (status === 'error' && own['aria-invalid'] === undefined) nativeProps['aria-invalid'] = true;
  }

  let control = children;
  if (store && name !== undefined && child) {
    const value = store.getFieldValue(name);
    const own = child.props[trigger];
    const ownBlur = child.props.onBlur;
    control = cloneElement(child, {
      ...nativeProps,
      [valuePropName]: valuePropName === 'checked' ? !!value : valuePropName === 'fileList' ? (value ?? []) : (value ?? null),
      [trigger]: (...args: unknown[]) => {
        if (typeof own === 'function') own(...args);
        const next = getValueFromEvent ? getValueFromEvent(...args) : valueFromEvent(args[0], valuePropName);
        store.touched.add(name);
        store.dirty = true;
        store.setFieldValue(name, next);
        store.callbacks.onValuesChange?.({ [name]: next }, store.getFieldsValue());
        if (rules?.length && formShouldValidate(trig, 'change', { touched: true, hasErrors: store.getFieldError(name).length > 0 })) void store.validateField(name);
        recheckDependents(store, name, 'change');
      },
      // noStyle has no box to listen on: the field's own onBlur
      ...(noStyle && {
        onBlur: (...args: unknown[]) => {
          if (typeof ownBlur === 'function') ownBlur(...args);
          blur();
        },
      }),
    });
  } else if (native && Object.keys(nativeProps).length) control = cloneElement(native, nativeProps);

  // a library field takes the id from the context; aria-describedby / aria-required go on that element
  useEffect(() => {
    if (native || typeof document === 'undefined') return undefined;
    const el = document.getElementById(id);
    if (!el) return undefined;
    const split = (v: string | null) => (v ?? '').split(/\s+/).filter(Boolean);
    const added = describedBy ? describedBy.split(' ').filter((x) => !split(el.getAttribute('aria-describedby')).includes(x)) : [];
    if (added.length) el.setAttribute('aria-describedby', [...split(el.getAttribute('aria-describedby')), ...added].join(' '));
    const addRequired = !!isRequired && !el.hasAttribute('aria-required') && el.matches(REQUIRABLE);
    if (addRequired) el.setAttribute('aria-required', 'true');
    // a password or one-time code (InputOTP) field is never kept in a draft
    const SECRET = 'input[type=password], input[autocomplete=one-time-code]';
    if (store && name !== undefined && (el.matches(SECRET) || el.querySelector(SECRET))) store.secret.add(name);
    return () => {
      if (added.length) {
        const left = split(el.getAttribute('aria-describedby')).filter((x) => !added.includes(x));
        if (left.length) el.setAttribute('aria-describedby', left.join(' '));
        else el.removeAttribute('aria-describedby');
      }
      if (addRequired) el.removeAttribute('aria-required');
    };
  });
  if (store && name !== undefined && native?.props.type === 'password') store.secret.add(name);

  const labelId = label !== undefined && !noStyle ? `${id}-label` : undefined;
  const content = <FormItemContext.Provider value={{ status, id, labelId, describedBy, required: !!isRequired }}>{control}</FormItemContext.Provider>;
  if (noStyle) return content;

  const layout = ctx?.layout ?? 'vertical';
  const horizontal = layout === 'horizontal';
  const labelCol = itemLabelCol ?? ctx?.labelCol;
  const wrapperCol = itemWrapperCol ?? ctx?.wrapperCol;
  // a fixed label width (horizontal) replaces the labelCol span
  const look = formItemLook({ layout, labelSpan: labelCol?.span, wrapperSpan: wrapperCol?.span, labelWidth: itemLabelWidth ?? ctx?.labelWidth, labelAlign: ctx?.labelAlign });
  const labelColStyle: CSSVarStyle | undefined = look.labelColStyle;

  const mark = itemRequiredMark ?? ctx?.requiredMark ?? true;
  const colonText = horizontal && ctx?.colon === true && typeof label === 'string' && ':';
  const labelContent =
    typeof mark === 'function' ? (
      mark(
        <>
          {label}
          {colonText}
        </>,
        { required: !!isRequired }
      )
    ) : (
      <>
        {label}
        {colonText}
        {isRequired && mark !== false && mark !== 'optional' && (
          <span aria-hidden="true" {...slot('required', FORM_PARTS.required)}>
            *
          </span>
        )}
        {!isRequired && mark === 'optional' && <span {...slot('optional', FORM_PARTS.optional)}>({ctx?.optionalText ?? RULE_MESSAGES.optional})</span>}
      </>
    );

  return (
    <div
      ref={(el) => {
        if (!store || name === undefined) return;
        if (el) store.roots.set(name, el);
        else store.roots.delete(name);
      }}
      {...slot('root', look.root)}
    >
      {label !== undefined ? (
        <div {...slot('label-col', look.labelCol, labelColStyle)}>
          <label id={labelId} htmlFor={id} {...slot('label', FORM_PARTS.label)}>
            {labelContent}
          </label>
        </div>
      ) : (
        look.spacer && <div className={look.spacer} style={labelColStyle} />
      )}
      <div {...slot('wrapper', look.wrapper, look.wrapperStyle as CSSVarStyle | undefined)}>
        <div onBlur={blur} {...slot('control', FORM_PARTS.control)}>
          {content}
        </div>
        {/* no live region per field: the error is read with the field (aria-describedby), the summary is announced once */}
        {messages.length > 0 && (
          <div id={helpId} {...slot('help', formHelpClass(status))}>
            {messages.map((m, i) => (
              <div key={i} className={hasHelp && i === 0 && errors.length > 0 ? FORM_PARTS.helpLine : undefined}>
                {m}
              </div>
            ))}
          </div>
        )}
        {hasExtra && (
          <div id={extraId} {...slot('extra', FORM_PARTS.extra)}>
            {extra}
          </div>
        )}
      </div>
    </div>
  );
}

/** { submitting }: true while the Form's onFinish Promise runs. Use it inside the Form, e.g. for the submit button's text (its loading shows by itself). */
function useStatus(): { submitting: boolean } {
  return useContext(FormStatusContext);
}

Form.Item = Item;
Form.DraftStatus = FormDraftStatus;
Form.useForm = useForm;
Form.useStatus = useStatus;

export default Form;
