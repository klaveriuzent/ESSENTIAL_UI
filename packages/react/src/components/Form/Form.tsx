import { Children, cloneElement, createContext, isValidElement, useContext, useEffect, useId, useReducer, useRef } from 'react';
import { FormConfigContext, FormItemContext } from './context.ts';
import { RULE_MESSAGES, runRules } from '@klaveriuzent/essential-ui-core/Form/rules.js';
import { FORM_PARTS, formHelpClass, formItemLook, formRootClass } from '@klaveriuzent/essential-ui-core/recipes/form.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { mergeProps, slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { FormDraftStatus, useFormDraft } from './FormDraft.tsx';
import type { DraftStorage, FormDraftConfig, FormDraftStatusProps } from './FormDraft.tsx';
import type { CSSVarStyle, PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ComponentSize, FieldStatus, FieldVariant } from './context.ts';
import type { FormRule, FormRuleItem, RuleMessages } from '@klaveriuzent/essential-ui-core/Form/rules.js';
import type { FormHTMLAttributes, ReactElement, ReactNode } from 'react';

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
  /** Validates, then calls onFinish or onFinishFailed */
  submit(): Promise<void>;
}

/** Form callbacks the store calls (method syntax: a Form typed with its own values still fits). */
interface FormCallbacks {
  onFinish?(values: FormValues): void;
  onFinishFailed?(info: FormFinishFailedInfo): void;
  onValuesChange?(changedValues: FormValues, allValues: FormValues): void;
}

/** A registered field: its rules and label (for the messages). */
interface FieldEntry {
  rules: FormRuleItem[] | undefined;
  label: ReactNode;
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
        store.runs[n] = (store.runs[n] ?? 0) + 1; // a validation still running must not bring errors back
      }
      store.values = values;
      store.errors = errors;
      store.notify();
    },
    validateField: async (name) => {
      const run = (store.runs[name] = (store.runs[name] ?? 0) + 1);
      const field = store.fields.get(name);
      const errors = await runRules(field?.rules, store.values[name], field?.label, store.values, store.messages);
      // a newer validation (the user kept typing) or a reset happened meanwhile: its result counts
      if (store.runs[name] === run) {
        store.errors = { ...store.errors, [name]: errors };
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
      try {
        const values = await store.validateFields();
        store.callbacks.onFinish?.(values);
      } catch (err) {
        if (isFinishFailed(err)) store.callbacks.onFinishFailed?.(err);
        else throw err;
      }
    },
  };
  stores.set(store, store);
  return store;
}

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
  /** After validation passes, with all values */
  onFinish?: (values: V) => void;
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
  const drafts = useFormDraft(draft, {
    getValues: () => store.getFieldsValue(),
    setValues: (v) => store.setFieldsValue(v),
    initialValues: store.initialValues,
  });
  // the store works on plain name -> value records; the app's callbacks are typed with V
  store.callbacks = {
    onFinish: (values: FormValues) => {
      drafts.clear();
      (onFinish as FormCallbacks['onFinish'])?.(values);
    },
    onFinishFailed,
    onValuesChange: (changed: FormValues, all: FormValues) => {
      (onValuesChange as FormCallbacks['onValuesChange'])?.(changed, all);
      drafts.changed(all);
    },
  } as FormCallbacks;

  useEffect(() => store.subscribe(rerender), [store]);

  return (
    <FormConfigContext.Provider value={{ size, disabled, variant }}>
      <FormContext.Provider
        value={{ store, idPrefix, layout, labelCol, wrapperCol, labelAlign, requiredMark, colon, labelWidth, itemClassNames, itemStyles, optionalText: store.messages.optional ?? RULE_MESSAGES.optional }}
      >
        <form
          {...rest}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            store.submit();
          }}
          onReset={(e) => {
            e.preventDefault();
            store.resetFields();
            drafts.clear();
          }}
          {...slot('root', formRootClass(layout))}
        >
          {drafts.notice}
          {drafts.provide(children)}
        </form>
      </FormContext.Provider>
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
  /** Show the * without a required rule */
  required?: boolean;
  /** The control's value prop: 'checked' for Checkbox / Switch, 'fileList' for Upload. @default 'value' */
  valuePropName?: string;
  /** Event prop that reports changes. @default 'onChange' */
  trigger?: string;
  /** Custom way to read the value from the change event's arguments */
  getValueFromEvent?: { read(...args: unknown[]): unknown }['read'];
  /** Text below the field (replaces error messages) */
  help?: ReactNode;
  /** Extra hint below the field */
  extra?: ReactNode;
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
  required,
  valuePropName = 'value',
  trigger = 'onChange',
  getValueFromEvent,
  help,
  extra,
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
  const field: FieldEntry = { rules, label };
  const fieldRef = useRef(field);
  fieldRef.current = field;
  if (store && name !== undefined) store.fields.set(name, field);
  useEffect(() => {
    if (!store || name === undefined) return;
    store.fields.set(name, fieldRef.current);
    return () => {
      store.fields.delete(name);
    };
  }, [store, name]);

  const errors: string[] = store && name !== undefined ? store.getFieldError(name) : [];
  const status = validateStatus ?? (errors.length ? 'error' : undefined);
  const isRequired = required ?? rules?.some((r) => typeof r === 'object' && r.required);

  let control = children;
  if (store && name !== undefined && isValidElement<Record<string, unknown>>(children)) {
    const value = store.getFieldValue(name);
    const own = children.props[trigger];
    control = cloneElement(Children.only(children) as ReactElement<Record<string, unknown>>, {
      [valuePropName]: valuePropName === 'checked' ? !!value : valuePropName === 'fileList' ? (value ?? []) : (value ?? null),
      [trigger]: (...args: unknown[]) => {
        if (typeof own === 'function') own(...args);
        const next = getValueFromEvent ? getValueFromEvent(...args) : valueFromEvent(args[0], valuePropName);
        store.setFieldValue(name, next);
        store.callbacks.onValuesChange?.({ [name]: next }, store.getFieldsValue());
        if (rules?.length) store.validateField(name);
      },
    });
  }

  const labelId = label !== undefined && !noStyle ? `${id}-label` : undefined;
  const content = <FormItemContext.Provider value={{ status, id, labelId }}>{control}</FormItemContext.Provider>;
  if (noStyle) return content;

  const layout = ctx?.layout ?? 'vertical';
  const horizontal = layout === 'horizontal';
  const labelCol = itemLabelCol ?? ctx?.labelCol;
  const wrapperCol = itemWrapperCol ?? ctx?.wrapperCol;
  const messages: ReactNode[] = help !== undefined ? [help] : errors;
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
    <div {...slot('root', look.root)}>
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
        <div {...slot('control', FORM_PARTS.control)}>{content}</div>
        {messages.length > 0 && (
          <div
            role="alert"
            {...slot('help', formHelpClass(status))}
          >
            {messages.map((m, i) => (
              <div key={i}>{m}</div>
            ))}
          </div>
        )}
        {extra && <div {...slot('extra', FORM_PARTS.extra)}>{extra}</div>}
      </div>
    </div>
  );
}

Form.Item = Item;
Form.DraftStatus = FormDraftStatus;
Form.useForm = useForm;

export default Form;
