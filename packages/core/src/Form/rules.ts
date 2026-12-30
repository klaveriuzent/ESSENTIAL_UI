/*
 * Validation rules of Form.Item: required, type (email / url / number), len, min,
 * max, pattern, whitespace, validator, and rule functions ({ getFieldValue }) => rule.
 */

export const isEmpty = (v: unknown): boolean => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_RE = /^https?:\/\/\S+$/i;

/** A number, or text that holds one ("12", " 3.5 "); NaN otherwise. */
const toNumber = (v: unknown): number => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v.trim()) : NaN);

/** Validation message texts (see RULE_MESSAGES). `text` is true for a text length, false for a number. */
export interface RuleMessages {
  field: string;
  required: (name: string) => string;
  email: (name: string) => string;
  url: (name: string) => string;
  number: (name: string) => string;
  len: (name: string, n: number, text: boolean) => string;
  min: (name: string, n: number, text: boolean) => string;
  max: (name: string, n: number, text: boolean) => string;
  pattern: (name: string) => string;
  optional: string;
  /** Title of the error summary a failed submit shows above the form */
  summary: (count: number) => string;
  /** The line that explains the * on required labels */
  requiredHint: string;
  /** Shown after the reset button put the starting values back */
  resetDone: string;
  /** Button that takes the reset back */
  undo: string;
  /** "Unsaved changes" (Form dirtyGuard, Form.DraftStatus) */
  unsaved: string;
}

/** One validation rule of Form.Item. */
export interface FormRule {
  required?: boolean;
  type?: 'email' | 'url' | 'number' | (string & {});
  len?: number;
  min?: number;
  max?: number;
  pattern?: RegExp;
  whitespace?: boolean;
  message?: string;
  /** Rejects (throws) to fail; the error message is shown unless the rule has a message. */
  validator?: (rule: FormRule, value: unknown) => unknown;
}

/** A rule, or a function of the form that returns one ({ getFieldValue }) => rule. */
export type FormRuleItem = FormRule | ((form: { getFieldValue: (name: string) => unknown }) => FormRule);

/** Default validation messages; Form passes its locale (ConfigProvider or the Form locale prop). */
export const RULE_MESSAGES = {
  field: 'This field',
  required: (name) => `${name} is required`,
  email: (name) => `${name} must be an email address, e.g. name@company.com`,
  url: (name) => `${name} must be a web address starting with https://, e.g. https://example.com`,
  number: (name) => `${name} must be a number, e.g. 1500`,
  len: (name, n, text) => `${name} must be exactly ${n}${text ? ' characters' : ''}`,
  min: (name, n, text) => `${name} must be at least ${n}${text ? ' characters' : ''}`,
  max: (name, n, text) => (text ? `${name} cannot be longer than ${n} characters` : `${name} cannot be more than ${n}`),
  pattern: (name) => `${name} is not in the expected format; check what you typed`,
  optional: 'optional', // after the label with requiredMark="optional"
  summary: (count) => (count === 1 ? '1 field needs fixing' : `${count} fields need fixing`),
  requiredHint: 'Fields marked * are required',
  resetDone: 'The form is back to its starting values.',
  undo: 'Undo',
  unsaved: 'Unsaved changes',
} satisfies RuleMessages;

/** Runs the rules of one field; resolves to a list of error messages. */
export async function runRules(
  rules: FormRuleItem[] = [],
  value: unknown,
  label: unknown,
  allValues: Record<string, unknown>,
  messages: Partial<RuleMessages> = RULE_MESSAGES,
): Promise<string[]> {
  const t: RuleMessages = { ...RULE_MESSAGES, ...messages };
  const name = typeof label === 'string' && label.trim() ? label : t.field;
  const errors: string[] = [];
  for (const rule of rules) {
    const r = typeof rule === 'function' ? rule({ getFieldValue: (n) => allValues[n] }) : rule;
    const msg = (fallback: string): string => r.message ?? fallback;
    if (r.required && (isEmpty(value) || (r.whitespace && typeof value === 'string' && !value.trim()))) {
      errors.push(msg(t.required(name)));
      continue;
    }
    // Type / length / pattern checks only apply to filled values; a validator always runs
    if (!isEmpty(value)) {
      // spaces around an email or web address (pasted text) do not make it wrong
      const trimmed = typeof value === 'string' ? value.trim() : value;
      // type 'number' takes a number typed as text ("12"); min / max then compare the number
      const asNumber = r.type === 'number' ? toNumber(value) : NaN;
      const measured = r.type === 'number' && Number.isFinite(asNumber) ? asNumber : value;
      const len = typeof measured === 'number' ? measured : (measured as { length: number }).length;
      const text = typeof measured !== 'number';
      if (r.type === 'email' && !EMAIL.test(String(trimmed))) errors.push(msg(t.email(name)));
      else if (r.type === 'url' && !URL_RE.test(String(trimmed))) errors.push(msg(t.url(name)));
      else if (r.type === 'number' && !Number.isFinite(asNumber)) errors.push(msg(t.number(name)));
      else if (r.len !== undefined && len !== r.len) errors.push(msg(t.len(name, r.len, text)));
      else if (r.min !== undefined && len < r.min) errors.push(msg(t.min(name, r.min, text)));
      else if (r.max !== undefined && len > r.max) errors.push(msg(t.max(name, r.max, text)));
      else if (r.pattern && !((r.pattern.lastIndex = 0), r.pattern.test(String(value)))) errors.push(msg(t.pattern(name)));
    }
    if (r.validator) {
      try {
        await r.validator(r, value);
      } catch (e) {
        errors.push(r.message ?? (e instanceof Error ? e.message : String(e)));
      }
    }
  }
  return errors;
}

/** Validation timing: with no validateTrigger a field checks itself on blur (and on submit), not while typing. */
export type FormTriggerName = 'change' | 'blur';

/**
 * When a field validates. `trigger` is the form or item setting (undefined = the default):
 * - default: on blur once the user changed the field, and on change only while it shows errors
 *   (so an error goes away as soon as the value is right, but none appears while typing);
 * - a list / one name: exactly those events ('change' checks every change, as before);
 * - false / 'submit' / []: only on submit.
 * Names may carry React's "on" prefix ('onChange', 'onBlur').
 */
export function formShouldValidate(trigger: unknown, event: FormTriggerName, { touched, hasErrors }: { touched: boolean; hasErrors: boolean }): boolean {
  if (trigger === undefined || trigger === null) return event === 'blur' ? touched : hasErrors;
  const list = trigger === false || trigger === 'submit' || trigger === '' ? [] : Array.isArray(trigger) ? trigger : [trigger];
  const names = list.map((t) => String(t).replace(/^on/, '').toLowerCase());
  if (names.includes(event)) return true;
  // an explicit blur trigger still clears a shown error while the user corrects it
  return event === 'change' && hasErrors && names.includes('blur');
}

/** What formShouldRecheck() needs to know: the field that changed, and the one that depends on it. */
export interface FormRecheckState {
  /** The user changed the other field */
  sourceTouched: boolean;
  /** The user changed the dependent field */
  touched: boolean;
  hasErrors: boolean;
  /** The dependent field's value */
  value: unknown;
}

/**
 * Whether a field is checked again because of an event on a field it depends on (`dependencies`). The
 * timing is the dependent field's own (see formShouldValidate). A field the user has not reached yet
 * (empty, unchanged, no error) is left alone, so no "is required" appears early.
 */
export function formShouldRecheck(trigger: unknown, event: FormTriggerName, { sourceTouched, touched, hasErrors, value }: FormRecheckState): boolean {
  if (!sourceTouched || !(touched || hasErrors || !isEmpty(value))) return false;
  return formShouldValidate(trigger, event, { touched: true, hasErrors });
}
