/*
 * Pure logic of SchemaForm: schema normalization, JSON conditions (visibleWhen / disabledWhen /
 * requiredWhen), defaults, rules from JSON, and the text shown in read-only mode.
 * No React, so node tests can run it.
 *
 * Trust: a schema is code, not data. Its `rules[].pattern` strings become regular expressions that run on
 * every keystroke (a badly written one can freeze the page), and `props` reach the input components
 * (for an upload field that includes where files are sent). Only load schemas written by a trusted
 * author (your own app or an admin screen), never from end users or other outside input; when a
 * schema could come from elsewhere, set SchemaForm's allowFieldProps to false (see safeFieldProps).
 */

import type { FormRule } from '../Form/rules.ts';

export type FormValues = Record<string, unknown>;

/**
 * A condition on one field; several ops must all pass, no op means "filled and not false".
 */
export interface FieldCondition {
  /** Field name ("a.b" reads a nested value). */
  field: string;
  eq?: unknown;
  ne?: unknown;
  in?: unknown[];
  notIn?: unknown[];
  includes?: unknown;
  gt?: number | string;
  gte?: number | string;
  lt?: number | string;
  lte?: number | string;
  empty?: boolean;
  filled?: boolean;
  truthy?: boolean;
}

/**
 * A JSON condition: true / false, a field condition, { all }, { any }, { not }, or an array (= all).
 */
export type SchemaCondition = boolean | FieldCondition | { all: SchemaCondition[] } | { any: SchemaCondition[] } | { not: SchemaCondition } | SchemaCondition[];

/** Any condition object, read loosely while evaluating. */
type ConditionObject = {
  all?: SchemaCondition[];
  any?: SchemaCondition[];
  not?: SchemaCondition;
  field?: string;
  [op: string]: unknown;
};

/** A Form.Item rule as written in a schema; a `pattern` string becomes a RegExp. */
export interface SchemaRule extends Omit<FormRule, 'pattern'> {
  /** A RegExp, or its JSON form: "^PR-\d+$" or "/^pr-\d+$/i" */
  pattern?: RegExp | string;
  [extra: string]: unknown;
}

/** A rule without a pattern is a Form rule as it is. */
const withoutPattern = (r: SchemaRule): r is SchemaRule & { pattern?: undefined } => r.pattern === undefined;

/** Whether a rule is an object (a schema may hold anything); a boolean, so the rule keeps its type. */
const isRuleObject = (r: FormRule): boolean => isObj(r);

/** An option: { label, value } (option groups hold `options`, tree nodes `children`). */
export interface SchemaOption {
  label?: unknown;
  value?: unknown;
  [extra: string]: unknown;
}

/**
 * One field of a schema. label, title and description are whatever the UI layer renders (text or
 * an element), so they stay unknown here.
 */
export interface SchemaField {
  name?: string;
  /** 'text' (default), 'number', 'currency', 'select', 'date', 'checkbox', ... */
  type?: string;
  label?: unknown;
  /** The label as plain text, for messages and screen readers when `label` is not text (default: the label's text, else name). */
  labelText?: string;
  /** Columns taken (1..columns); 'full' = the whole row. */
  span?: number | 'full';
  defaultValue?: unknown;
  required?: boolean;
  requiredMessage?: string;
  /** Form.Item rules; a `pattern` string becomes a RegExp. */
  rules?: SchemaRule[];
  disabled?: boolean;
  /** Why the field is disabled; shown under it while it is disabled (disabled / disabledWhen). */
  disabledReason?: string;
  visibleWhen?: SchemaCondition;
  hiddenWhen?: SchemaCondition;
  disabledWhen?: SchemaCondition;
  requiredWhen?: SchemaCondition;
  /** Option list: { label, value } objects or plain values. */
  options?: unknown[];
  /** Name of an option list registered on the form. */
  optionsKey?: string;
  /** Props for the input component. */
  props?: Record<string, unknown>;
  /** Placeholder of the input. */
  placeholder?: string;
  /** A hint below the field (text or an element of the UI layer). */
  help?: unknown;
  /** Text next to a checkbox / on the upload button (text or an element of the UI layer). */
  text?: unknown;
}

export interface SchemaSection {
  key?: string;
  title?: unknown;
  description?: unknown;
  columns?: number;
  visibleWhen?: SchemaCondition;
  hiddenWhen?: SchemaCondition;
  fields?: SchemaField[];
}

/**
 * A form schema (JSON).
 */
export interface FormSchema {
  /** 'vertical' (default), 'horizontal', ... */
  layout?: string;
  /** 1..4. */
  columns?: number;
  /** Top-level fields: a first section without a title. */
  fields?: SchemaField[];
  sections?: SchemaSection[];
}

export type NormalizedSchemaField = SchemaField & { type: string; key: string; label: unknown; span: number };
export type NormalizedSchemaSection = SchemaSection & { key: string; columns: number; fields: NormalizedSchemaField[] };
export interface NormalizedSchema {
  layout: string;
  columns: number;
  sections: NormalizedSchemaSection[];
}

/**
 * A problem found by validateSchema.
 */
export interface SchemaProblem {
  code: 'notObject' | 'missingName' | 'duplicateName' | 'unknownType' | 'unknownField' | 'missingOptions';
  /** e.g. "sections[0].fields[2]". */
  path: string;
  /** The field concerned. */
  name?: string;
  /** For 'unknownType'. */
  type?: string;
  /** For 'missingOptions': the optionsKey. */
  key?: string;
}

/** Read-only display context of displayText. */
export interface DisplayContext {
  options?: SchemaOption[];
  numberLocale?: string;
  lang?: string;
  yes?: string;
  no?: string;
  separator?: string;
}

export const MAX_COLUMNS = 4;

const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
export const isEmptyValue = (v: unknown): boolean => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);

/** Path parts that would reach an object's prototype instead of its own data. */
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const ownKey = (obj: unknown, key: string): obj is Record<string, unknown> => obj !== null && typeof obj === 'object' && !UNSAFE_KEYS.has(key) && Object.hasOwn(obj, key);

/**
 * A field's value; "a.b" reads a nested value when there is no flat "a.b" key.
 * Only own keys are read: '__proto__', 'constructor' and 'prototype' never are.
 */
export function valueAt(values: FormValues | null | undefined, name: string | null | undefined): unknown {
  if (!values || name === undefined || name === null) return undefined;
  const key = String(name);
  if (ownKey(values, key)) return values[key];
  if (typeof name !== 'string' || !name.includes('.')) return undefined;
  let v: unknown = values;
  for (const k of name.split('.')) {
    if (!ownKey(v, k)) return undefined;
    v = v[k];
  }
  return v;
}

/** Numbers and numeric strings compare as numbers; two strings (e.g. ISO dates) compare as text. */
function comparable(a: unknown, b: unknown): [number, number] | [string, string] | null {
  const num = (v: unknown): number | null => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v)) ? Number(v) : null);
  const na = num(a);
  const nb = num(b);
  if (na !== null && nb !== null) return [na, nb];
  if (typeof a === 'string' && typeof b === 'string') return [a, b];
  return null;
}

const OPS: Record<string, (v: unknown, x: unknown) => boolean> = {
  eq: (v, x) => v === x,
  ne: (v, x) => v !== x,
  in: (v, x) => Array.isArray(x) && (Array.isArray(v) ? v.some((i) => x.includes(i)) : x.includes(v)),
  notIn: (v, x) => Array.isArray(x) && !(Array.isArray(v) ? v.some((i) => x.includes(i)) : x.includes(v)),
  includes: (v, x) => (Array.isArray(v) ? v.includes(x) : typeof v === 'string' && v.includes(x as string)),
  gt: (v, x) => { const c = comparable(v, x) as [number, number] | null; return !!c && c[0] > c[1]; },
  gte: (v, x) => { const c = comparable(v, x) as [number, number] | null; return !!c && c[0] >= c[1]; },
  lt: (v, x) => { const c = comparable(v, x) as [number, number] | null; return !!c && c[0] < c[1]; },
  lte: (v, x) => { const c = comparable(v, x) as [number, number] | null; return !!c && c[0] <= c[1]; },
  empty: (v, x) => isEmptyValue(v) === !!x,
  filled: (v, x) => !isEmptyValue(v) === !!x,
  truthy: (v, x) => !!v === !!x,
};
export const CONDITION_OPS: string[] = Object.keys(OPS);

/**
 * Evaluates a JSON condition against the form values.
 *   true / false
 *   { field: 'type', eq: 'capex' }            ops: eq ne in notIn includes gt gte lt lte empty filled truthy
 *   { field: 'amount', gt: 1000, lte: 5000 }  several ops on one field must all pass
 *   { field: 'urgent' }                       no op: the value is filled and not false
 *   { all: [...] } / { any: [...] } / { not: cond }, and an array = all
 * `fallback` is returned for an empty (undefined / null) condition.
 */
export function evalCondition(cond: SchemaCondition | null | undefined, values: FormValues | null | undefined, fallback = true): boolean {
  if (cond === undefined || cond === null) return fallback;
  if (typeof cond === 'boolean') return cond;
  if (Array.isArray(cond)) return cond.every((c) => evalCondition(c, values, true));
  if (!isObj(cond)) return fallback;
  const c0 = cond as ConditionObject;
  if (c0.all) return c0.all.every((c) => evalCondition(c, values, true));
  if (c0.any) return c0.any.some((c) => evalCondition(c, values, false));
  if ('not' in c0) return !evalCondition(c0.not, values, false);
  if (c0.field === undefined) return fallback;
  const value = valueAt(values, c0.field);
  const ops = Object.keys(c0).filter((k) => k in OPS);
  if (!ops.length) return !isEmptyValue(value) && value !== false;
  return ops.every((op) => OPS[op](value, c0[op]));
}

/** Field names a condition reads (to check a schema for references to fields that do not exist).
 */
export function conditionFields(cond: SchemaCondition | null | undefined, out: string[] = []): string[] {
  if (Array.isArray(cond)) cond.forEach((c) => conditionFields(c, out));
  else if (isObj(cond)) {
    const c = cond as ConditionObject;
    if (c.all) conditionFields(c.all, out);
    if (c.any) conditionFields(c.any, out);
    if ('not' in c) conditionFields(c.not, out);
    if (c.field !== undefined) out.push(c.field);
  }
  return out;
}

const clampColumns = (n: unknown, fallback = 1): number => {
  const v = Math.round(Number(n));
  return Number.isFinite(v) && v >= 1 ? Math.min(v, MAX_COLUMNS) : fallback;
};

function normalizeField(field: unknown, i: number, columns: number): NormalizedSchemaField {
  const f: SchemaField = isObj(field) ? field : {};
  const span = f.span === 'full' ? columns : clampColumns(f.span ?? 1);
  return { ...f, type: f.type ?? 'text', key: f.name ?? `field-${i}`, label: f.label ?? f.name, span: Math.min(span, columns) };
}

/**
 * { layout, columns, sections: [{ key, title?, description?, columns, visibleWhen?, fields }] }.
 * Top-level `fields` become a first section without a title. Every field gets a type ('text'),
 * a key, a label (the name) and a span (1..columns; 'full' = the whole row).
 */
export function normalizeSchema(schema: FormSchema | null | undefined): NormalizedSchema {
  const s: FormSchema = isObj(schema) ? schema : {};
  const columns = clampColumns(s.columns ?? 1);
  const sections: NormalizedSchemaSection[] = [];
  let n = 0;
  if (Array.isArray(s.fields) && s.fields.length) {
    sections.push({ key: 'section-root', columns, fields: s.fields.map((f) => normalizeField(f, n++, columns)) });
  }
  (Array.isArray(s.sections) ? s.sections : []).forEach((sec, i) => {
    const sc: SchemaSection = isObj(sec) ? sec : {};
    const cols = clampColumns(sc.columns ?? columns);
    sections.push({ ...sc, key: sc.key ?? `section-${i}`, columns: cols, fields: (Array.isArray(sc.fields) ? sc.fields : []).map((f) => normalizeField(f, n++, cols)) });
  });
  return { layout: s.layout ?? 'vertical', columns, sections };
}

/**
 * Every field of a (normalized or raw) schema, in order.
 */
export function schemaFields(schema: FormSchema | null | undefined): NormalizedSchemaField[] {
  return normalizeSchema(schema).sections.flatMap((s) => s.fields);
}

/**
 * { name: defaultValue } of the fields that have one.
 */
export function schemaDefaults(schema: FormSchema | null | undefined): FormValues {
  const out: FormValues = {};
  for (const f of schemaFields(schema)) if (f.name !== undefined && f.defaultValue !== undefined && !UNSAFE_KEYS.has(String(f.name))) out[f.name] = f.defaultValue;
  return out;
}

/** A JSON regex: "^PR-\\d+$" or "/^pr-\\d+$/i". Invalid patterns are dropped (never throw while typing a schema).
 * The pattern runs as written, so it must come from a trusted schema author (see the note at the top).
 */
export function toRegExp(pattern: unknown): RegExp | undefined {
  if (pattern instanceof RegExp) return pattern;
  if (typeof pattern !== 'string') return undefined;
  try {
    const m = pattern.match(/^\/(.+)\/([a-z]*)$/);
    return m ? new RegExp(m[1], m[2]) : new RegExp(pattern);
  } catch {
    return undefined;
  }
}

/** field.props keys dropped by safeFieldProps: where an upload sends files, and with what credentials. */
export const RISKY_FIELD_PROPS = ['action', 'headers', 'withCredentials', 'customRequest', 'data', 'dangerouslySetInnerHTML'];

/**
 * A field's `props` without the keys that could send data elsewhere or run code: action, headers,
 * withCredentials, customRequest, data, dangerouslySetInnerHTML and every event handler (on...).
 * Used by SchemaForm when allowFieldProps is false.
 */
export function safeFieldProps(props: Record<string, unknown> | null | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!isObj(props)) return out;
  for (const [k, v] of Object.entries(props)) {
    if (RISKY_FIELD_PROPS.includes(k) || /^on[A-Z]/.test(k) || UNSAFE_KEYS.has(k)) continue;
    out[k] = v;
  }
  return out;
}

/**
 * A field's label as plain text: `labelText`, else a text / number label, else the name ('' without one).
 * A label that is an element (UI layer) never becomes "[object Object]".
 */
export function labelText(field: SchemaField | null | undefined): string {
  if (!field) return '';
  if (typeof field.labelText === 'string' && field.labelText) return field.labelText;
  if (typeof field.label === 'string' || typeof field.label === 'number') return String(field.label);
  return field.name === undefined || field.name === null ? '' : String(field.name);
}

/**
 * Form.Item rules of a field: its JSON rules (pattern strings become RegExp), a required rule from
 * `required` / `requiredWhen`, an email rule for type 'email', and for a single checkbox a required
 * rule that wants it checked (checkedMessage: text or (label) => text; label is the field's text, see labelText).
 */
export function fieldRules(
  field: SchemaField,
  values: FormValues = {},
  checkedMessage: string | ((label: string) => string) = (label) => `${label} must be checked`,
): FormRule[] {
  const rules = (Array.isArray(field.rules) ? field.rules : []).map((r): FormRule => {
    if (!isObj(r) || withoutPattern(r)) return r;
    const pattern = toRegExp(r.pattern);
    const { pattern: _p, ...rest } = r;
    return pattern ? { ...rest, pattern } : rest;
  });
  const required = field.required === true || (field.requiredWhen !== undefined && evalCondition(field.requiredWhen, values, false));
  const hasRequired = rules.some((r) => isObj(r) && r.required);
  if (required && !hasRequired) rules.unshift(field.requiredMessage ? { required: true, message: field.requiredMessage } : { required: true });
  if (!required && hasRequired && field.requiredWhen !== undefined) return rules.filter((r) => !(isObj(r) && r.required));
  if (field.type === 'email' && !rules.some((r) => isObj(r) && r.type === 'email')) rules.push({ type: 'email' });
  // a single checkbox is "filled" when unchecked too (false): required means it must be checked
  if (field.type === 'checkbox') {
    return rules.map((r): FormRule => {
      if (!isRuleObject(r) || !r.required || r.validator) return r;
      const text = r.message ?? (typeof checkedMessage === 'function' ? checkedMessage(labelText(field)) : checkedMessage);
      // the same text when the box was never touched (undefined), so it never reads "... is required"
      return { ...r, message: text, validator: (_: unknown, v: unknown) => (v ? Promise.resolve() : Promise.reject(new Error(text))) };
    });
  }
  return rules;
}

/**
 * Whether a field is required for these values: `required`, an active `requiredWhen`, or a required rule
 * (a required rule only counts while `requiredWhen`, when set, holds). Same answer as fieldRules.
 */
export function isRequired(field: SchemaField, values: FormValues | null | undefined = {}): boolean {
  if (!isObj(field)) return false;
  return fieldRules(field, values ?? {}).some((r) => isObj(r) && !!(r as { required?: unknown }).required);
}

/**
 * Whether a field / section shows, and whether a field is disabled, for these values.
 */
export const isVisible = (item: { visibleWhen?: SchemaCondition; hiddenWhen?: SchemaCondition }, values: FormValues | null | undefined): boolean => evalCondition(item.visibleWhen, values, true) && !(item.hiddenWhen !== undefined && evalCondition(item.hiddenWhen, values, false));
export const isDisabled = (item: { disabled?: boolean; disabledWhen?: SchemaCondition }, values: FormValues | null | undefined): boolean => item.disabled === true || evalCondition(item.disabledWhen, values, false);

/**
 * Names of the fields currently shown (field and its section visible).
 */
export function visibleFieldNames(schema: FormSchema | null | undefined, values: FormValues | null | undefined): string[] {
  const norm = normalizeSchema(schema);
  const names: string[] = [];
  for (const sec of norm.sections) {
    if (!isVisible(sec, values)) continue;
    for (const f of sec.fields) if (f.name !== undefined && isVisible(f, values)) names.push(f.name);
  }
  return names;
}

/**
 * The values without the schema fields that are hidden now; keys the schema does not know stay.
 */
export function visibleValues(schema: FormSchema | null | undefined, values: FormValues | null | undefined): FormValues {
  const all = schemaFields(schema).map((f) => f.name).filter((n): n is string => n !== undefined);
  const shown = new Set(visibleFieldNames(schema, values));
  const out: FormValues = {};
  for (const [k, v] of Object.entries(values ?? {})) if (!all.includes(k) || shown.has(k)) out[k] = v;
  return out;
}

/** Option list of a field: its own `options`, or the list registered under `optionsKey`. Strings become { label, value }.
 */
export function optionsOf(field: SchemaField, optionsMap?: Record<string, unknown[]> | null): SchemaOption[] | undefined {
  const raw = field.options ?? (field.optionsKey !== undefined && optionsMap && ownKey(optionsMap, String(field.optionsKey)) ? optionsMap[field.optionsKey!] : undefined);
  if (!Array.isArray(raw)) return undefined;
  return raw.map((o): SchemaOption => (isObj(o) ? o : { label: String(o), value: o }));
}

/**
 * Problems in a schema, for editors that let people type one: [{ code, path, name?, type? }].
 * codes: 'missingName', 'duplicateName', 'unknownType', 'unknownField' (a condition reads a field
 * the schema does not have), 'missingOptions' (optionsKey without a list).
 * options.types: field types the form knows; others give 'unknownType'.
 * options.options: registered option lists, for 'missingOptions'.
 */
export function validateSchema(
  schema: FormSchema | null | undefined,
  { types, options }: { types?: string[]; options?: Record<string, unknown[]> } = {},
): SchemaProblem[] {
  const problems: SchemaProblem[] = [];
  if (!isObj(schema)) return [{ code: 'notObject', path: '' }];
  const seen = new Set<string>();
  const names = new Set(schemaFields(schema).map((f) => f.name).filter((n) => n !== undefined));
  const checkConditions = (item: SchemaField & SchemaSection, path: string) => {
    for (const c of [item.visibleWhen, item.hiddenWhen, item.disabledWhen, item.requiredWhen]) {
      for (const n of conditionFields(c)) if (!names.has(n)) problems.push({ code: 'unknownField', path, name: n });
    }
  };
  const checkFields = (fields: unknown, base: string) =>
    (Array.isArray(fields) ? fields : []).forEach((f: unknown, fi: number) => {
      const path = `${base}[${fi}]`;
      if (!isObj(f) || f.name === undefined || f.name === '') {
        problems.push({ code: 'missingName', path });
        return;
      }
      const fld = f as unknown as SchemaField & { name: string };
      if (seen.has(fld.name)) problems.push({ code: 'duplicateName', path, name: fld.name });
      seen.add(fld.name);
      const type = fld.type ?? 'text';
      if (types && !types.includes(type)) problems.push({ code: 'unknownType', path, name: fld.name, type });
      if (fld.optionsKey !== undefined && fld.options === undefined && options && !options[fld.optionsKey]) problems.push({ code: 'missingOptions', path, name: fld.name, key: fld.optionsKey });
      checkConditions(fld, path);
    });
  checkFields(schema.fields, 'fields');
  (Array.isArray(schema.sections) ? schema.sections : []).forEach((sec, si) => {
    if (!isObj(sec)) return;
    checkConditions(sec as SchemaSection, `sections[${si}]`);
    checkFields(sec.fields, `sections[${si}].fields`);
  });
  return problems;
}

// ---- read-only text ----

/** Label of a value in a flat option list (also searches option groups' `options`). */
function labelIn(options: readonly SchemaOption[] | null | undefined, value: unknown): unknown {
  for (const o of options ?? []) {
    if (Array.isArray(o.options)) {
      const hit = labelIn(o.options as SchemaOption[], value);
      if (hit !== undefined) return hit;
    } else if (o.value === value) return o.label ?? String(value);
  }
  return undefined;
}

/** Label of a node (by value or key) in a tree (children). */
function labelInTree(nodes: readonly SchemaOption[] | null | undefined, value: unknown): unknown {
  for (const n of nodes ?? []) {
    if (n.value === value || n.key === value) return n.label ?? n.title ?? String(value);
    const hit = labelInTree(n.children as SchemaOption[] | undefined, value);
    if (hit !== undefined) return hit;
  }
  return undefined;
}

/**
 * "Rp 12.500.000" / "12.500" with the given number locale (default id-ID).
 * options.digits: fixed decimals (default 0 to 2); options.prefix: e.g. 'Rp'.
 */
export function formatNumber(
  value: unknown,
  { numberLocale = 'id-ID', digits, prefix }: { numberLocale?: string; digits?: number; prefix?: string } = {},
): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return String(value);
  let text: string;
  try {
    text = new Intl.NumberFormat(numberLocale, { minimumFractionDigits: digits ?? 0, maximumFractionDigits: digits ?? 2 }).format(value);
  } catch {
    text = String(value);
  }
  return prefix ? `${prefix} ${text}` : text;
}

/** "2026-03-14" -> "14 Mar 2026" (local date, no time zone shift); other text stays as it is.
 */
export function formatDate(value: unknown, lang = 'id-ID'): string {
  if (typeof value !== 'string') return String(value);
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
  if (!m) return value;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4] ?? 0), Number(m[5] ?? 0));
  try {
    const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric', ...(m[4] ? { hour: '2-digit', minute: '2-digit' } : {}) };
    return new Intl.DateTimeFormat(lang, opts).format(d);
  } catch {
    return value;
  }
}

/**
 * Text of a value in read-only mode, or '' when empty. ctx: { options, numberLocale, lang, yes, no, separator }.
 */
export function displayText(field: SchemaField, value: unknown, ctx: DisplayContext = {}): string {
  const { options, numberLocale, lang, yes = 'Yes', no = 'No', separator = ', ' } = ctx;
  const type = field.type ?? 'text';
  // props hold input props of any shape; only these display ones are read
  const props = (field.props ?? {}) as { precision?: number; prefix?: string | null; count?: number; separator?: string };
  if (type === 'checkbox' || type === 'switch') return value ? yes : no;
  if (isEmptyValue(value)) return '';
  switch (type) {
    case 'number':
      return formatNumber(value, { numberLocale, digits: props.precision, prefix: props.prefix ?? undefined });
    case 'currency':
      return formatNumber(value, { numberLocale, digits: props.precision ?? 0, prefix: props.prefix === null ? undefined : (props.prefix ?? 'Rp') });
    case 'slider':
      return Array.isArray(value) ? value.map((v) => formatNumber(v, { numberLocale })).join(' – ') : formatNumber(value, { numberLocale });
    case 'rate':
      return `${value} / ${props.count ?? 5}`;
    case 'date':
      return formatDate(value, lang);
    case 'daterange':
      return Array.isArray(value) ? value.map((v) => (v ? formatDate(v, lang) : '…')).join(' – ') : formatDate(value, lang);
    case 'select':
    case 'multiselect':
    case 'radio':
    case 'checkboxgroup':
    case 'autocomplete': {
      const list = Array.isArray(value) ? value : [value];
      return list.map((v) => labelIn(options, v) ?? String(v)).join(separator);
    }
    case 'treeselect': {
      const list = Array.isArray(value) ? value : [value];
      return list.map((v) => labelInTree(options, v) ?? String(v)).join(separator);
    }
    case 'cascader': {
      const path = Array.isArray(value) ? value : [value];
      const labels: unknown[] = [];
      let level: SchemaOption[] | undefined = options;
      for (const v of path) {
        const node = (level ?? []).find((o) => o.value === v);
        labels.push(node?.label ?? String(v));
        level = node?.children as SchemaOption[] | undefined;
      }
      return labels.join(props.separator ?? ' / ');
    }
    case 'tags':
      return Array.isArray(value) ? value.join(separator) : String(value);
    case 'upload':
      return Array.isArray(value) ? value.map((f) => f?.name ?? '').filter(Boolean).join(separator) : '';
    case 'password':
      return '••••••••';
    default:
      if (Array.isArray(value)) return value.map((v) => (isObj(v) ? (v.label ?? v.name ?? JSON.stringify(v)) : String(v))).join(separator);
      if (isObj(value)) return (value.label ?? value.name ?? JSON.stringify(value)) as string;
      return String(value);
  }
}

/** Grid classes per column count: one column on phones, then up to `columns`. Full literal strings for Tailwind. */
export const GRID_CLASS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
};

/** Span classes for a field taking `span` of `columns` (on the 2-column step a span of 2+ fills the row).
 */
export function spanClass(span: number, columns: number): string {
  if (columns <= 1 || span <= 1) return '';
  if (span >= columns) return 'col-span-full';
  if (span === 2) return 'sm:col-span-2';
  return 'sm:col-span-2 lg:col-span-3'; // span 3 of 4
}
