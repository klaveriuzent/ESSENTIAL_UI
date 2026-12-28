import { isValidElement, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { Paperclip } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import Form, { useFormStore } from '../Form/Form.tsx';
import { useFieldProps } from '../Form/context.ts';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import AutoComplete from '../AutoComplete/AutoComplete.tsx';
import Button from '../Button/Button.tsx';
import Cascader from '../Cascader/Cascader.tsx';
import Checkbox from '../Checkbox/Checkbox.tsx';
import CurrencyInput from '../CurrencyInput/CurrencyInput.tsx';
import DatePicker from '../DatePicker/DatePicker.tsx';
import Input from '../Input/Input.tsx';
import InputNumber from '../InputNumber/InputNumber.tsx';
import LineItems from '../LineItems/LineItems.tsx';
import Radio from '../Radio/Radio.tsx';
import Rate from '../Rate/Rate.tsx';
import Select from '../Select/Select.tsx';
import Signature from '../Signature/Signature.tsx';
import Slider from '../Slider/Slider.tsx';
import Switch from '../Switch/Switch.tsx';
import TagInput from '../TagInput/TagInput.tsx';
import TreeSelect from '../TreeSelect/TreeSelect.tsx';
import Upload from '../Upload/Upload.tsx';
import {
  GRID_CLASS,
  displayText,
  evalCondition,
  fieldRules,
  isDisabled,
  isVisible,
  normalizeSchema,
  optionsOf,
  safeFieldProps,
  schemaDefaults,
  spanClass,
  validateSchema,
  visibleValues,
} from '@klaveriuzent/essential-ui-core/SchemaForm/schemaForm.js';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { FormColumn, FormFinishFailedInfo, FormInstance, FormLayout, FormProps, FormRequiredMark, FormValidateTrigger, FormValues } from '../Form/Form.tsx';
import type { ComponentSize, FieldStatus, FieldVariant } from '../Form/context.ts';
import type {
  FormSchema,
  SchemaCondition,
  SchemaField,
  SchemaOption,
  SchemaProblem,
  SchemaRule,
  SchemaSection,
} from '@klaveriuzent/essential-ui-core/SchemaForm/schemaForm.js';
import type { HTMLAttributes, KeyboardEvent, MouseEvent, ReactNode } from 'react';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Paperclip };

const DEFAULT_LOCALE = {
  submit: 'Submit',
  reset: 'Reset',
  yes: 'Yes',
  no: 'No',
  empty: '-',
  emptyLabel: 'Empty',
  upload: 'Attach file',
  signature: 'Signature',
  mustCheck: (label) => `${label} must be checked`,
  unknownType: (type) => `Unknown field type "${type}"`,
  submitFailed: 'Could not submit. Your entries are kept: try again.',
  retry: 'Try again',
  fieldsShown: (labels) => `New fields: ${labels}`,
  step: (current, total) => `Step ${current} of ${total}`,
  next: 'Next',
  back: 'Back',
  review: 'Check your entries',
  reviewHint: 'Check the entries below, then submit.',
  edit: 'Edit',
} satisfies ComponentLocale<'SchemaForm'>;

/** Parts of a SchemaForm (classNames / styles keys; data-slot="schema-form-<part>"). */
export type SchemaFormPart = 'root' | 'section' | 'title' | 'description' | 'grid' | 'field' | 'label' | 'value' | 'actions' | 'step' | 'failure';

/** A condition (JSON): { field, eq | ne | in | notIn | includes | gt | gte | lt | lte | empty | filled | truthy }, { all }, { any }, { not }, or an array (all). */
export type SchemaFormCondition = SchemaCondition;

/** A Form rule as JSON; a `pattern` string ("^PR-\\d+$" or "/.../i") becomes a RegExp. */
export type SchemaFormRule = SchemaRule;

/** A choice: text, or { label, value } (option groups hold `options`, tree nodes `children`). */
export type SchemaFormOption = string | number | SchemaOption;

/**
 * A component that draws a field type of `widgets`. Method syntax, so a component typed with its own
 * value / onChange types still fits.
 */
export type SchemaFormWidgetComponent = { render(props: SchemaFormWidgetProps): ReactNode }['render'];

/** What a widget component receives (plus value / onChange from the Form.Item, and the field's props). */
export interface SchemaFormWidgetProps {
  /** Value from the form */
  value?: unknown;
  /** Reports a new value (or a change event) to the form */
  onChange?: (valueOrEvent: unknown) => void;
  /** Id linked to the Form.Item label */
  id?: string;
  /** Id of the Form.Item label */
  'aria-labelledby'?: string;
  /** true while the field is required (required, or requiredWhen holds) */
  'aria-required'?: boolean;
  /** Validation status of the Form.Item */
  status?: FieldStatus;
  /** Disabled by the form or the field */
  disabled?: boolean;
  /** The field's option list (options or optionsKey) */
  options?: SchemaOption[];
  /** The field as written in the schema */
  field: SchemaFormField;
  /** The field's props, placeholder, ... */
  [prop: string]: unknown;
}

/** A custom field type with settings. */
export interface SchemaFormWidget {
  /** The component */
  component: SchemaFormWidgetComponent;
  /** Value prop of the component, e.g. 'checked'. @default 'value' */
  valuePropName?: string;
  /** Change prop of the component. @default 'onChange' */
  trigger?: string;
  /** true passes the field's options as `options`; a string passes them as that prop */
  options?: boolean | string;
  /** Default props of the component */
  props?: Record<string, unknown>;
  /** How the value shows in readOnly mode */
  renderReadOnly?(value: unknown, field: SchemaFormField): ReactNode;
}

/** One field of a schema. */
export interface SchemaFormField extends Omit<SchemaField, 'type' | 'label' | 'options'> {
  /** Built-in field type, or a key of widgets. @default 'text' */
  type?: SchemaFormFieldType | (string & {});
  /** Label (default: name) */
  label?: ReactNode;
  /** The label as plain text, for messages and screen readers when label is an element (default: the label's text, else name) */
  labelText?: string;
  /** Why the field is disabled; shown under it while it is disabled */
  disabledReason?: string;
  /** Placeholder */
  placeholder?: string;
  /** A hint below the field */
  help?: ReactNode;
  /** Text next to a checkbox / on the upload button */
  text?: ReactNode;
  /** Choices inline (text or { label, value }; a tree for treeselect / cascader) */
  options?: SchemaFormOption[];
}

/** A titled section of a schema. */
export interface SchemaFormSection extends Omit<SchemaSection, 'title' | 'description' | 'fields'> {
  /** Section title */
  title?: ReactNode;
  /** Text under the title */
  description?: ReactNode;
  /** Fields of the section */
  fields?: SchemaFormField[];
}

/** A form schema (plain JSON). */
export interface SchemaFormSchema extends Omit<FormSchema, 'layout' | 'fields' | 'sections'> {
  /** Label position. @default 'vertical' */
  layout?: FormLayout;
  /** Grid columns from small screens up (always 1 on phones), 1-4. @default 1 */
  columns?: number;
  /** Fields outside a section, shown first */
  fields?: SchemaFormField[];
  /** Titled sections; columns and visibleWhen per section */
  sections?: SchemaFormSection[];
}

/** Schema of a SchemaForm (the name the docs use). */
export type Schema = SchemaFormSchema;
/** Field of a SchemaForm schema (the name the docs use). */
export type Field = SchemaFormField;
/** Condition of a SchemaForm schema (the name the docs use). */
export type Condition = SchemaFormCondition;

export interface SchemaFormProps<V extends object = FormValues> extends Omit<HTMLAttributes<HTMLElement>, 'className' | 'style' | 'children'>, PartProps<SchemaFormPart> {
  /** The form schema (see Schema and Field) */
  schema?: SchemaFormSchema;
  /** Instance from Form.useForm() / SchemaForm.useForm(), to control the form from code */
  form?: FormInstance<V>;
  /** Initial values; win over the schema defaultValue */
  initialValues?: Partial<V>;
  /** Called with the values when validation passes; hidden fields are left out. A returned Promise is waited for: the submit button shows progress, another submit is ignored, and a rejection shows a message with "Try again" */
  onFinish?(values: V): unknown;
  /** Same as on Form */
  onFinishFailed?(info: FormFinishFailedInfo<V>): void;
  /** Same as on Form */
  onValuesChange?(changedValues: Partial<V>, allValues: V): void;
  /** Show the values as text (choice labels, formatted money and dates, Yes / No), without inputs or buttons. @default false */
  readOnly?: boolean;
  /** Option lists by key for fields with optionsKey (master data from a server) */
  options?: Record<string, SchemaFormOption[]>;
  /** Your own field types. The component gets value, onChange, id, aria-labelledby, status, disabled, options, field, and the field props */
  widgets?: Record<string, SchemaFormWidgetComponent | SchemaFormWidget>;
  /** Keep the values of hidden fields in onFinish. @default false */
  preserveHidden?: boolean;
  /** Pass every key of the field props to the component; false drops action, headers, withCredentials, customRequest, data and on... handlers. Use true only for schemas written in your own code. @default false */
  allowFieldProps?: boolean;
  /** Submit + reset buttons (true), none (false), or your own content. @default true */
  actions?: boolean | ReactNode;
  /** Passed to Form: after a failed submit (or Next), a list of the fields to fix at the top, with links, and focus on it; false: focus moves to the first wrong field. @default true */
  errorSummary?: boolean;
  /** Passed to Form: when fields validate. Default: on leaving a changed field and on submit */
  validateTrigger?: FormValidateTrigger;
  /** Passed to Form: warn before leaving the page with unsaved changes. @default false */
  dirtyGuard?: boolean;
  /** Passed to Form: the line that explains the * mark. @default true */
  requiredHint?: boolean;
  /** Each visible section is a step (Step 2 of 4, Back / Next; Next checks the step's fields), then a step to check all entries before submit. @default false */
  steps?: boolean;
  /** Passed to Form: keep unsent values in the browser (a draft name, or settings). With actions, the draft status shows next to the buttons */
  draft?: FormProps['draft'];
  /** Override the schema's layout */
  layout?: FormLayout;
  /** Override the schema's column count (1-4) */
  columns?: number;
  /** Passed to Form */
  labelCol?: FormColumn;
  /** Passed to Form */
  wrapperCol?: FormColumn;
  /** Passed to Form */
  size?: ComponentSize;
  /** Passed to Form */
  disabled?: boolean;
  /** Passed to Form */
  variant?: FieldVariant;
  /** Passed to Form */
  requiredMark?: FormRequiredMark;
  /** Passed to Form */
  colon?: boolean;
  /** Passed to Form */
  name?: string;
  /** Texts: submit, reset, yes, no, empty, emptyLabel, upload, signature, mustCheck(label), unknownType(type), submitFailed, retry, fieldsShown(labels), step(current, total), next, back, review, reviewHint, edit */
  locale?: ComponentLocaleProp<'SchemaForm'>;
  /** Passed to Form: class per part for every Form.Item (label, control, help, ...) */
  itemClassNames?: FormProps['itemClassNames'];
  /** Passed to Form: style per part for every Form.Item (label, control, help, ...) */
  itemStyles?: FormProps['itemStyles'];
}

/** The props SchemaForm sets itself on a field component; the rest come from the schema (plain JSON). */
interface LooseFieldProps {
  id?: unknown;
  status?: unknown;
  disabled?: unknown;
  value?: unknown;
  readOnly?: unknown;
  beforeUpload?: unknown;
  'aria-required'?: unknown;
  'aria-label'?: unknown;
  'aria-labelledby'?: unknown;
  children?: ReactNode;
}

/** Any component a field type draws; schema props are plain JSON, so they are not checked per prop. */
type AnyComponent = { render(props: LooseFieldProps): ReactNode }['render'];

/** A field type as SchemaForm uses it (built-in or from widgets). */
interface ResolvedWidget {
  component: AnyComponent;
  custom?: boolean;
  valuePropName?: string;
  trigger?: string;
  options?: boolean | string;
  props?: Record<string, unknown>;
  renderReadOnly?(value: unknown, field: SchemaFormField): ReactNode;
}

// normalizeSchema keeps every key of the fields and sections; these are its result with the field and
// section types of this component (labels, help and text as React nodes, options, widgets' keys)
interface NormField extends Omit<SchemaFormField, 'type' | 'label' | 'span'> {
  type: string;
  key: string;
  label: ReactNode;
  span: number;
}
interface NormSection extends Omit<SchemaFormSection, 'key' | 'columns' | 'fields'> {
  key: string;
  columns: number;
  fields: NormField[];
}
interface NormSchema {
  layout: FormLayout;
  columns: number;
  sections: NormSection[];
}

// schema props are plain JSON (Record<string, unknown>): these take them without per-prop checks
const AnyCheckbox: AnyComponent = Checkbox;
const AnyUpload: AnyComponent = Upload;
const AnyLineItems: AnyComponent = LineItems;
const AnyRate: AnyComponent = Rate;

/*
 * Built-in field types. options: true passes the option list as `options`, a string as that prop.
 * valuePropName / trigger work as on Form.Item.
 */
const BUILTIN = {
  text: { component: Input },
  email: { component: Input, props: { type: 'email' } },
  password: { component: Input.Password },
  textarea: { component: Input.TextArea, props: { rows: 3 } },
  number: { component: InputNumber },
  currency: { component: CurrencyInput },
  select: { component: Select, options: true },
  multiselect: { component: Select, options: true, props: { mode: 'multiple' } },
  treeselect: { component: TreeSelect, options: 'treeData' },
  cascader: { component: Cascader, options: true },
  autocomplete: { component: AutoComplete, options: true },
  date: { component: DatePicker },
  daterange: { component: DatePicker.RangePicker },
  checkbox: { component: Checkbox, valuePropName: 'checked' },
  checkboxgroup: { component: Checkbox.Group, options: true },
  radio: { component: Radio.Group, options: true },
  switch: { component: Switch, valuePropName: 'checked' },
  tags: { component: TagInput },
  upload: { component: Upload, valuePropName: 'fileList' },
  lineitems: { component: LineItems },
  rate: { component: Rate },
  slider: { component: Slider },
  signature: { component: Signature },
} satisfies Record<string, ResolvedWidget>;

/** Built-in field types. */
export type SchemaFormFieldType = keyof typeof BUILTIN;

const BUILTIN_MAP: Partial<Record<string, ResolvedWidget>> = BUILTIN;

/** Field types SchemaForm knows without `widgets`. */
export const FIELD_TYPES = Object.keys(BUILTIN);

/** A custom widget as a plain component, or { component, valuePropName?, trigger?, options?, props?, renderReadOnly? }. */
const isWidgetComponent = (w: SchemaFormWidgetComponent | SchemaFormWidget): w is SchemaFormWidgetComponent => typeof w === 'function' || !!(w as { $$typeof?: unknown }).$$typeof;
const asWidget = (w: SchemaFormWidgetComponent | SchemaFormWidget | undefined): ResolvedWidget | null =>
  w && isWidgetComponent(w) ? { component: w, custom: true } : w ? { custom: true, ...w } : null;

/** Passes the Form.Item's id / label id and status to a custom widget, so it can name itself. */
interface WidgetHostProps {
  component: AnyComponent;
  disabled?: boolean;
  [prop: string]: unknown;
}

function WidgetHost({ component: Component, ...props }: WidgetHostProps) {
  const field = useFieldProps({ disabled: props.disabled });
  return <Component id={field.id} aria-labelledby={field.labelId} status={field.status} {...props} disabled={field.disabled} />;
}

/** Text of a React node (a label written as an element), without markup. */
function nodeText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) return nodeText(node.props.children);
  return '';
}

/** A field's label as text, for messages and screen readers: labelText, the label's text, else the name. */
const textOf = (field: { labelText?: string; label?: ReactNode; name?: string }): string =>
  (typeof field.labelText === 'string' && field.labelText) || nodeText(field.label).trim() || (field.name ?? '');

const isThenable = (v: unknown): v is PromiseLike<unknown> => !!v && (typeof v === 'object' || typeof v === 'function') && typeof (v as { then?: unknown }).then === 'function';

/** The message of a rejected submit, when it has one the app wrote (an Error message or a text). */
const failureText = (err: unknown): string => (err instanceof Error ? err.message : typeof err === 'string' ? err : '');

/** Whether validateFields() rejected because fields are wrong (not another error). */
const isFinishFailed = (err: unknown): err is FormFinishFailedInfo => !!err && typeof err === 'object' && Array.isArray((err as { errorFields?: unknown }).errorFields);

/** The submit button: shows progress (and aria-busy) while the Form waits for onFinish's Promise. */
function SubmitButton({ disabled, children }: { disabled?: boolean; children: ReactNode }) {
  const { submitting } = Form.useStatus();
  return (
    <Button type="primary" htmlType="submit" disabled={disabled} loading={submitting} aria-busy={submitting || undefined}>
      {children}
    </Button>
  );
}

/**
 * A form built from a schema written as plain JSON, so a new approval form (PR, PO, reimbursement, vendor
 * registration) is configured instead of coded. Runs on Form: same form instance, rules and callbacks.
 *
 * @param {object} schema        { layout?, columns?, fields?, sections?: [{ title, description, columns?, visibleWhen?, fields }] }
 *        field: { name, label, type, required, requiredWhen, rules, placeholder, options | optionsKey,
 *        props, help, span, visibleWhen, hiddenWhen, disabledWhen, defaultValue, text, labelText, disabledReason }
 *        conditions are JSON: { field, eq | ne | in | notIn | includes | gt | gte | lt | lte | empty | filled | truthy },
 *        { all: [...] }, { any: [...] }, { not: cond }
 * @param form            instance from Form.useForm() (optional)
 * @param initialValues   win over the schema's defaultValue
 * @param onFinish        (values) => void | Promise after validation; hidden fields are left out unless preserveHidden.
 *        A Promise is waited for (progress on submit, no second submit); a rejection keeps the values and shows
 *        its message (an Error's message) with 'Try again'
 * @param onFinishFailed / onValuesChange   as on Form
 * @param {boolean} readOnly   show the values as text (approval detail pages); no inputs, no buttons
 * @param {object} widgets     custom field types: { type: Component | { component, valuePropName?, trigger?, options?, props?, renderReadOnly?(value, field) } }
 * @param {object} options     option lists by key, for fields with optionsKey (master data from a server)
 * @param {boolean} allowFieldProps   pass every key of field.props to the inputs (default false: action, headers,
 *        withCredentials, customRequest, data and on... handlers are dropped, so a schema cannot choose where an
 *        upload sends files). A schema is code: its regex rules run as written, so load schemas only from a trusted
 *        author, and set this to true only for schemas written in your own code.
 * @param {boolean} preserveHidden   keep the values of hidden fields in onFinish
 * @param {boolean|ReactNode} actions   submit + reset buttons (true), none (false), or your own content
 * @param {boolean} steps      each visible section is a step (Step 2 of 4, Back / Next; Next checks the step), then a
 *        step to check all entries before submit
 * @param draft / errorSummary / validateTrigger / dirtyGuard / requiredHint   passed to Form (with actions and draft,
 *        Form.DraftStatus shows next to the buttons)
 * @param layout / columns     override the schema's
 * @param labelCol / wrapperCol / size / disabled / variant / requiredMark / colon / name   passed to Form
 * @param {object} locale      { submit, reset, yes, no, empty, emptyLabel, upload, signature, mustCheck(label), unknownType(type),
 *        submitFailed, retry, fieldsShown(labels), step(current, total), next, back, review, reviewHint, edit }
 * @param itemClassNames / itemStyles   passed to Form: classNames / styles for every Form.Item (label, control, ...)
 * @param {object} classNames / styles   class / style per part: root, section, title, description, grid, field,
 *        label, value, actions, step, failure (data-slot="schema-form-<part>"; while editing the root is the Form element,
 *        data-slot="form", and each field is a Form.Item, data-slot="form-item"; label / value are read-only only)
 * Defaults for every SchemaForm can come from <ConfigProvider components={{ SchemaForm: {...} }}>.
 */
function SchemaForm<V extends object = FormValues>(props: SchemaFormProps<V>) {
  const {
  schema,
  form: formProp,
  initialValues,
  onFinish,
  onFinishFailed,
  onValuesChange,
  readOnly = false,
  widgets,
  options: optionsMap,
  preserveHidden = false,
  allowFieldProps = false,
  actions = true,
  errorSummary,
  steps = false,
  draft,
  validateTrigger,
  dirtyGuard,
  requiredHint,
  layout: layoutProp,
  columns: columnsProp,
  labelCol,
  wrapperCol,
  size,
  disabled,
  variant,
  requiredMark,
  colon,
  name,
  locale: localeProp,
  itemClassNames,
  itemStyles,
  className,
  style,
  classNames,
  styles,
  ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('SchemaForm', props);
  const slot = slots('schema-form', { className, style, classNames, styles });
  const { Paperclip } = useIcons(ICONS);
  const locale = useComponentLocale('SchemaForm', DEFAULT_LOCALE, localeProp);
  const fmt = useFormatLocale();
  const store = useFormStore(formProp);
  const [, rerender] = useReducer((x: number) => x + 1, 0);
  useEffect(() => store.subscribe(rerender), [store]);

  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  // the Form waits for onFinish's Promise (progress, no second submit); a rejection shows here with "Try again"
  const [failure, setFailure] = useState<{ message: string } | null>(null);
  // a new step moves focus to its heading
  const [stepFocus, setStepFocus] = useState(0);
  const stepRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [announce, setAnnounce] = useState('');

  const norm = useMemo(() => {
    const n = normalizeSchema(schema) as NormSchema;
    if (columnsProp) n.sections = n.sections.map((s): NormSection => ({ ...s, columns: Math.min(columnsProp, 4), fields: s.fields.map((f): NormField => ({ ...f, span: Math.min(f.span, columnsProp) })) }));
    return n;
  }, [schema, columnsProp]);
  const defaults = useMemo(() => schemaDefaults(schema), [schema]);
  const startValues = useMemo((): FormValues => ({ ...defaults, ...initialValues }), [defaults, initialValues]);

  // the Form fills the store on its first render; read-only mode has no Form, so fill it here
  if (!store.initialized && readOnly) {
    store.initialValues = { ...startValues };
    store.values = { ...startValues };
    store.initialized = true;
  }
  const values = store.initialized ? store.values : startValues;

  // a schema that changes later (an editor) brings new defaults: apply them to fields still empty
  useEffect(() => {
    if (!store.initialized) return;
    const add: FormValues = {};
    for (const [k, v] of Object.entries(defaults)) if (store.values[k] === undefined && !(k in store.initialValues)) add[k] = v;
    if (Object.keys(add).length) {
      store.initialValues = { ...store.initialValues, ...add };
      store.setFieldsValue(add);
    }
  }, [defaults, store]);

  const widgetOf = (type: string) => asWidget(widgets?.[type]) ?? BUILTIN_MAP[type];
  const propsOf = (field: SchemaFormField) => (allowFieldProps ? field.props : safeFieldProps(field.props));
  const listOf = (key: string | undefined) => (key === undefined ? undefined : optionsMap?.[key]);
  const layout = layoutProp ?? norm.layout;

  const sections = norm.sections.filter((s) => isVisible(s, values));
  const shownFields = sections.flatMap((s) => s.fields.filter((f) => isVisible(f, values)));
  const shownSig = shownFields.map((f) => f.key).join('\n');
  const latest = useRef({ shownFields, norm, locale, widgetOf });
  latest.current = { shownFields, norm, locale, widgetOf };

  // a field that is hidden drops its error, so an old error does not come back when it shows again
  useEffect(() => {
    if (readOnly || !store.initialized) return;
    const shown = new Set(latest.current.shownFields.map((f) => f.name));
    let errors: Record<string, string[]> | null = null;
    for (const sec of latest.current.norm.sections) {
      for (const f of sec.fields) {
        if (f.name === undefined || shown.has(f.name) || !store.errors[f.name]?.length) continue;
        errors ??= { ...store.errors };
        delete errors[f.name];
        store.runs[f.name] = (store.runs[f.name] ?? 0) + 1; // a validation still running must not bring it back
      }
    }
    if (errors) {
      store.errors = errors;
      store.notify();
    }
  }, [shownSig, readOnly, store]);

  // fields that appear (a condition came true) are announced once, politely
  const prevShown = useRef<Set<string> | null>(null);
  useEffect(() => {
    const now = latest.current.shownFields;
    const prev = prevShown.current;
    prevShown.current = new Set(now.map((f) => f.key));
    if (!prev || readOnly) return;
    const added = now.filter((f) => !prev.has(f.key));
    if (added.length) setAnnounce(latest.current.locale.fieldsShown(added.map(textOf).join(', ')));
  }, [shownSig, readOnly]);

  // a field type nobody knows is a developer mistake: a console warning, nothing for the people filling the form
  const unknownSig = [...new Set(norm.sections.flatMap((s) => s.fields.map((f) => f.type)).filter((t) => !widgetOf(t)))].join('\n');
  useEffect(() => {
    if (!unknownSig) return;
    for (const t of unknownSig.split('\n')) console.warn(`SchemaForm: ${latest.current.locale.unknownType(t)}`);
  }, [unknownSig]);

  // steps: each visible section, then a step to check the entries
  const stepsOn = !!steps && !readOnly && sections.length > 0;
  const total = sections.length + 1;
  const current = Math.min(step, total - 1);
  const onReview = stepsOn && current === sections.length;
  const stepOf = (fieldName: string) => sections.findIndex((s) => s.fields.some((f) => f.name === fieldName && isVisible(f, values)));
  const goTo = (i: number) => {
    setStep(i);
    setStepFocus((n) => n + 1);
  };
  useEffect(() => {
    if (stepFocus) stepRef.current?.focus();
  }, [stepFocus]);

  const finish = (v: FormValues) => {
    setFailure(null);
    const out = onFinish?.((preserveHidden ? v : visibleValues(schema, v)) as V);
    if (!isThenable(out)) return out;
    const done = Promise.resolve(out).then(undefined, (err: unknown) => {
      if (mounted.current) setFailure({ message: failureText(err) });
      throw err; // the Form still learns that the submit failed (it keeps the draft)
    });
    done.catch(() => {}); // shown above: not an unhandled rejection
    return done;
  };

  // Next checks only this step's fields; wrong ones show in the Form's error summary, like a failed submit
  const next = () => {
    const names = sections[current]?.fields.filter((f) => f.name !== undefined && isVisible(f, values)).map((f) => f.name as string) ?? [];
    store.validateFields(names).then(
      () => {
        if (mounted.current) goTo(current + 1);
      },
      (err: unknown) => {
        if (!mounted.current || !isFinishFailed(err)) return;
        store.summary = true;
        store.failedSubmits += 1;
        store.notify();
      },
    );
  };

  // a summary link to a field of another step opens that step first, so the field can take focus
  const onClickCapture = stepsOn
    ? (e: MouseEvent<HTMLFormElement>) => {
        (rest.onClickCapture as ((ev: MouseEvent<HTMLFormElement>) => void) | undefined)?.(e);
        const link = (e.target as HTMLElement).closest?.('[data-slot="form-error-summary"] a[href^="#"]');
        if (!link) return;
        const id = decodeURIComponent((link.getAttribute('href') ?? '').slice(1));
        const fieldName = [...store.ids.entries()].find(([, v]) => v === id)?.[0];
        const s = fieldName === undefined ? -1 : stepOf(fieldName);
        if (s >= 0 && s !== current) flushSync(() => setStep(s));
      }
    : rest.onClickCapture;

  const beforeReset = () => {
    setFailure(null);
    if (stepsOn) setStep(0);
  };

  const renderControl = (field: NormField, widget: ResolvedWidget, fieldDisabled: boolean) => {
    const opts = widget.options ? (field.type === 'treeselect' || field.type === 'cascader' ? (field.options ?? listOf(field.optionsKey)) : optionsOf(field, optionsMap)) : undefined;
    const props: Record<string, unknown> = { ...widget.props, ...propsOf(field) };
    if (field.placeholder !== undefined) props.placeholder = field.placeholder;
    if (widget.options) props[widget.options === true ? 'options' : widget.options] = opts ?? [];
    if (fieldDisabled) props.disabled = true;
    if (widget.custom) return <WidgetHost component={widget.component} field={field} options={optionsOf(field, optionsMap)} {...props} />;
    const Component = widget.component;
    if (field.type === 'checkbox') return <AnyCheckbox {...props}>{field.text}</AnyCheckbox>;
    if (field.type === 'upload') {
      return (
        <AnyUpload beforeUpload={props.action || props.customRequest ? undefined : () => false} {...props}>
          <Button icon={<Paperclip />} disabled={fieldDisabled || disabled}>
            {field.text ?? locale.upload}
          </Button>
        </AnyUpload>
      );
    }
    return <Component {...props} />;
  };

  const renderReadOnlyValue = (field: NormField, widget: ResolvedWidget | undefined, value: unknown) => {
    if (widget?.renderReadOnly) return widget.renderReadOnly(value, field);
    if (field.type === 'lineitems') return <AnyLineItems {...propsOf(field)} value={value ?? []} readOnly />;
    if (field.type === 'rate' && typeof value === 'number') return <AnyRate {...propsOf(field)} value={value} readOnly aria-label={`${textOf(field)}: ${value}`} />;
    if (field.type === 'signature' && value) return <img src={String(value)} alt={`${locale.signature}: ${textOf(field)}`} className="h-20 max-w-full rounded border border-line bg-white object-contain dark:border-line-dark" />;
    // tree options (treeselect / cascader) are { label, value, children } nodes
    const opts = field.type === 'treeselect' || field.type === 'cascader' ? ((field.options ?? listOf(field.optionsKey)) as SchemaOption[] | undefined) : optionsOf(field, optionsMap);
    const text = displayText(field, value, { options: opts, numberLocale: fmt.numberLocale, lang: fmt.lang === 'en' ? 'en-US' : fmt.numberLocale, yes: locale.yes, no: locale.no });
    // the dash is shown, "Empty" is read: a screen reader would say "dash"
    if (text === '') {
      return (
        <span className="text-ink/65 dark:text-ink-dark/65">
          <span aria-hidden="true">{locale.empty}</span>
          <span className="sr-only">{locale.emptyLabel}</span>
        </span>
      );
    }
    return <span className="whitespace-pre-line">{text}</span>;
  };

  // part props once per render, not per field
  const sectionProps = slot('section', 'm-0 min-w-0 border-0 p-0 [&+fieldset]:mt-2 [&+fieldset]:border-t [&+fieldset]:border-line [&+fieldset]:pt-5 dark:[&+fieldset]:border-line-dark');
  const titleProps = slot('title', 'float-left mb-1 w-full p-0 text-base font-semibold text-ink dark:text-ink-dark');
  const descriptionProps = slot('description', 'clear-both mb-4 text-sm text-ink/65 dark:text-ink-dark/65');
  const labelProps = slot('label', 'text-sm text-ink/65 dark:text-ink-dark/65');
  const valueProps = slot('value', 'mt-0.5 break-words text-sm');
  const fieldStyle = slot.sty('field');
  const renderSection = (section: NormSection, body: ReactNode, Grid: 'div' | 'dl' = 'div', extra?: { hidden?: boolean; after?: ReactNode }) => (
    <fieldset key={section.key} hidden={extra?.hidden || undefined} {...sectionProps}>
      {section.title && <legend {...titleProps}>{section.title}</legend>}
      {section.description && <p {...descriptionProps}>{section.description}</p>}
      <Grid {...slot('grid', cx('clear-both grid gap-x-4', GRID_CLASS[section.columns], !!section.title && !section.description && 'pt-3'))}>{body}</Grid>
      {extra?.after}
    </fieldset>
  );
  const renderReadOnlySections = (edit: boolean) =>
    sections.map((section, i) =>
      renderSection(
        section,
        section.fields
          .filter((f) => isVisible(f, values))
          .map((f) => {
            const widget = widgetOf(f.type);
            return (
              <div key={f.key} {...slot('field', cx('mb-4 min-w-0', spanClass(f.span, section.columns), f.type === 'lineitems' && 'col-span-full'))}>
                <dt {...labelProps}>{f.label}</dt>
                <dd {...valueProps}>{renderReadOnlyValue(f, widget, f.name === undefined ? undefined : values[f.name])}</dd>
              </div>
            );
          }),
        'dl',
        edit
          ? {
              after: (
                <Button type="link" size="small" className="mb-2 px-0" onClick={() => goTo(i)} aria-label={`${locale.edit}: ${textOf({ label: section.title }) || locale.step(i + 1, total)}`}>
                  {locale.edit}
                </Button>
              ),
            }
          : undefined
      )
    );

  if (readOnly) {
    return (
      <div {...rest} {...slot('root', 'text-ink dark:text-ink-dark')}>
        {renderReadOnlySections(false)}
      </div>
    );
  }

  // with steps, Enter in a text field goes to the next step instead of submitting the whole form
  const onKeyDown = stepsOn && !onReview
    ? (e: KeyboardEvent<HTMLFormElement>) => {
        (rest.onKeyDown as ((ev: KeyboardEvent<HTMLFormElement>) => void) | undefined)?.(e);
        const target = e.target as HTMLElement;
        if (e.key !== 'Enter' || e.defaultPrevented || target.tagName !== 'INPUT' || (target as HTMLInputElement).type === 'checkbox' || (target as HTMLInputElement).type === 'radio') return;
        e.preventDefault();
        next();
      }
    : rest.onKeyDown;

  const submitButton = <SubmitButton disabled={disabled}>{failure ? locale.retry : locale.submit}</SubmitButton>;

  return (
    <Form
      form={store}
      name={name}
      initialValues={startValues}
      onFinish={finish}
      onFinishFailed={(info) => {
        onFinishFailed?.(info as FormFinishFailedInfo<V>);
        // with steps, the step of the first wrong field opens
        const s = stepsOn && info.errorFields.length ? stepOf(info.errorFields[0].name) : -1;
        if (s >= 0) setStep(s);
      }}
      onValuesChange={onValuesChange && ((changed, all) => onValuesChange(changed as Partial<V>, all as V))}
      layout={layout}
      labelCol={labelCol}
      wrapperCol={wrapperCol}
      size={size}
      disabled={disabled}
      variant={variant}
      requiredMark={requiredMark}
      colon={colon}
      itemClassNames={itemClassNames}
      itemStyles={itemStyles}
      draft={draft}
      validateTrigger={validateTrigger}
      errorSummary={errorSummary}
      dirtyGuard={dirtyGuard}
      requiredHint={requiredHint}
      {...rest}
      onKeyDown={onKeyDown}
      onClickCapture={onClickCapture}
      className={slot.cls('root')}
      style={slot.sty('root')}
    >
      {stepsOn && (
        <div ref={stepRef} tabIndex={-1} {...slot('step', 'mb-4 outline-none')}>
          <p className="m-0 text-sm text-ink/65 dark:text-ink-dark/65">{locale.step(current + 1, total)}</p>
          {onReview && (
            <>
              <p className="m-0 mt-1 text-base font-semibold">{locale.review}</p>
              <p className="m-0 text-sm text-ink/65 dark:text-ink-dark/65">{locale.reviewHint}</p>
            </>
          )}
        </div>
      )}
      {sections.map((section, i) =>
        renderSection(
          section,
          section.fields
            .filter((f) => isVisible(f, values))
            .map((f) => {
              const widget = widgetOf(f.type);
              if (!widget) return null; // warned in the console
              const span = cx(spanClass(f.span, section.columns), f.type === 'lineitems' && 'col-span-full');
              const fieldDisabled = isDisabled(f, values);
              const reason = fieldDisabled && f.disabledReason ? f.disabledReason : undefined;
              return (
                <Form.Item
                  key={f.key}
                  name={f.name}
                  label={f.label}
                  // a label that is an element: messages use its text, never "[object Object]"
                  messageLabel={typeof f.label === 'string' ? undefined : textOf(f)}
                  rules={fieldRules({ ...f, labelText: textOf(f) }, values, locale.mustCheck)}
                  extra={
                    reason && f.help ? (
                      <>
                        <div>{f.help}</div>
                        <div>{reason}</div>
                      </>
                    ) : (
                      (reason ?? f.help)
                    )
                  }
                  valuePropName={widget.valuePropName ?? 'value'}
                  trigger={widget.trigger ?? 'onChange'}
                  className={slot.cls('field', span) || undefined}
                  style={fieldStyle}
                >
                  {renderControl(f, widget, fieldDisabled)}
                </Form.Item>
              );
            }),
          'div',
          { hidden: stepsOn && i !== current }
        )
      )}
      {onReview && renderReadOnlySections(true)}
      <div role="status" className="sr-only">
        {announce}
      </div>
      {failure && (
        <div role="alert" {...slot('failure', 'mb-3 rounded-md border border-danger/40 bg-danger/5 px-3 py-2 text-sm text-danger dark:text-danger-light')}>
          <div>{locale.submitFailed}</div>
          {failure.message && <div className="mt-0.5 text-ink dark:text-ink-dark">{failure.message}</div>}
        </div>
      )}
      {actions === true ? (
        <div {...slot('actions', 'flex flex-wrap items-center gap-2 pt-1')}>
          {stepsOn && current > 0 && (
            <Button onClick={() => goTo(current - 1)} disabled={disabled}>
              {locale.back}
            </Button>
          )}
          {stepsOn && !onReview ? (
            <Button type="primary" onClick={next} disabled={disabled}>
              {locale.next}
            </Button>
          ) : (
            submitButton
          )}
          {/* the Form offers Undo after a reset */}
          <Button htmlType="reset" disabled={disabled} onClick={beforeReset}>
            {locale.reset}
          </Button>
          {draft ? <Form.DraftStatus /> : null}
        </div>
      ) : (
        actions || null
      )}
    </Form>
  );
}

SchemaForm.useForm = Form.useForm;
SchemaForm.evalCondition = evalCondition;
SchemaForm.validateSchema = (schema: SchemaFormSchema | null | undefined, opts: SchemaFormValidateOptions = {}): SchemaProblem[] => validateSchema(schema, { types: [...FIELD_TYPES, ...Object.keys(opts.widgets ?? {})], ...opts });
SchemaForm.FIELD_TYPES = FIELD_TYPES;

/** Options of SchemaForm.validateSchema. */
export interface SchemaFormValidateOptions {
  /** The form's custom field types (their keys count as known types) */
  widgets?: SchemaFormProps['widgets'];
  /** Registered option lists, for 'missingOptions' */
  options?: Record<string, SchemaFormOption[]>;
  /** Field types the form knows (default: the built-in ones and the widgets) */
  types?: string[];
}

export default SchemaForm;
