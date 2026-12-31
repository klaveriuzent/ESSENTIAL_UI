import { createContext, useContext, useEffect, useState } from 'react';
import type { RefObject } from 'react';
import { ConfigContext } from '../ConfigProvider/context.ts';
import type { ComponentSize, FieldStatus, FieldVariant } from '../ConfigProvider/context.ts';

export type { ComponentSize, FieldStatus, FieldVariant } from '../ConfigProvider/context.ts';

/** Form-wide field settings (Form size / disabled / variant), inherited by every field inside. */
export interface FormConfig {
  size?: ComponentSize;
  disabled?: boolean;
  variant?: FieldVariant;
}

/** What a Form.Item hands to its field. */
export interface FormItemContextValue {
  /** Validation status of the item ('error' while it has errors, or its validateStatus) */
  status?: FieldStatus;
  /** Id of the control, linked to the label (<label for>) */
  id?: string;
  /** Id of the label element, for controls that are named with aria-labelledby */
  labelId?: string;
  /** Ids of the item's help / error and extra text, for the control's aria-describedby */
  describedBy?: string;
  /** The item is required (its rules or `required`), for the control's aria-required */
  required?: boolean;
}

/** What a Form tells the elements inside about its submit. */
export interface FormStatus {
  /** onFinish returned a Promise that has not settled yet */
  submitting: boolean;
}

/** Form-wide settings (Form size / disabled / variant are inherited by every field). */
export const FormConfigContext = createContext<FormConfig>({});

/** The Form's submit state (Form.useStatus()); a submit Button shows its loading from it. */
export const FormStatusContext = createContext<FormStatus>({ submitting: false });

/** Per Form.Item: validation status, the id that links the label to the control, and the label's own id. */
export const FormItemContext = createContext<FormItemContextValue>({});

/** size / disabled / variant of a field from ConfigProvider `components` presets (see useFieldPreset). */
export interface FieldPreset {
  size?: ComponentSize;
  disabled?: boolean;
  variant?: FieldVariant;
}

/**
 * size / disabled / variant from ConfigProvider `components` presets of a field (later names win),
 * e.g. useFieldPreset('Input', 'Input.Password'). Pass the result as `preset` to useFieldProps so a
 * preset sits under the Form's settings instead of over them.
 */
export function useFieldPreset(...names: string[]): FieldPreset {
  // presets looked up by any name; only their size / disabled / variant are read
  const components: Partial<Record<string, object>> | undefined = useContext(ConfigContext).components;
  const out: FieldPreset = {};
  for (const n of names) {
    const p = components?.[n] as FieldPreset | undefined;
    if (!p) continue;
    if (p.size !== undefined) out.size = p.size;
    if (p.disabled !== undefined) out.disabled = p.disabled;
    if (p.variant !== undefined) out.variant = p.variant;
  }
  return out;
}

/** What a field passes to useFieldProps: its own props (undefined = not set) and its preset. */
export interface FieldPropsInput {
  size?: ComponentSize;
  disabled?: boolean;
  status?: FieldStatus;
  id?: string;
  variant?: FieldVariant;
  preset?: FieldPreset;
}

/** The settings a field uses, after Form / Form.Item / ConfigProvider. */
export interface FieldProps {
  size: ComponentSize;
  disabled: boolean;
  variant: FieldVariant;
  status: FieldStatus | undefined;
  /** The field's id, or the one Form.Item gives it (linked to the label) */
  id: string | undefined;
  /** Id of the Form.Item label */
  labelId: string | undefined;
}

/**
 * Merges a field's own props with what Form / Form.Item and ConfigProvider provide.
 * Order (first set wins): the field's own prop > Form > `preset` (ConfigProvider components, see
 * useFieldPreset) > ConfigProvider componentSize / componentDisabled / variant > built-in default.
 */
export function useFieldProps({ size, disabled, status, id, variant, preset }: FieldPropsInput): FieldProps {
  const form = useContext(FormConfigContext);
  const item = useContext(FormItemContext);
  const config = useContext(ConfigContext);
  return {
    size: size ?? form.size ?? preset?.size ?? config.componentSize ?? 'middle',
    disabled: disabled ?? form.disabled ?? preset?.disabled ?? config.componentDisabled ?? false,
    variant: variant ?? form.variant ?? preset?.variant ?? config.variant ?? 'outlined',
    status: status ?? item.status,
    id: id ?? item.id,
    labelId: item.labelId,
  };
}

/** The accessible name props nameProps() gives. */
export interface NameProps {
  'aria-label': string | undefined;
  'aria-labelledby': string | undefined;
}

/**
 * Accessible name props for a control that is not a native input (a div with role combobox / slider /
 * group), which <label for> cannot name: its own aria-label / aria-labelledby, else the Form.Item label.
 */
export const nameProps = (ariaLabel?: string, ariaLabelledby?: string, labelId?: string): NameProps => ({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby ?? (ariaLabel ? undefined : labelId),
});

/**
 * The text of a plain <label htmlFor={id}> elsewhere on the page, for a control that is not a native input. A click on
 * that label focuses the control, as it does for an input. Without an id nothing is looked up.
 */
export function useLabelFor(id: string | undefined, ref: RefObject<HTMLElement | null>): string | undefined {
  const [text, setText] = useState<string>();
  useEffect(() => {
    const label = id ? [...document.querySelectorAll('label')].find((l) => l.htmlFor === id) : undefined;
    setText(label?.textContent?.trim() || undefined);
    if (!label) return undefined;
    const focus = () => ref.current?.focus();
    label.addEventListener('click', focus);
    return () => label.removeEventListener('click', focus);
  }, [id, ref]);
  return text;
}

/** Controlled when `value` is not undefined (null counts as controlled and empty), otherwise internal state. */
export function useControlled<T>(value: T | undefined, defaultValue: T): [T, (next: T) => void] {
  const [inner, setInner] = useState(defaultValue);
  const controlled = value !== undefined;
  return [controlled ? value : inner, (v) => !controlled && setInner(v)];
}

/**
 * The change "event" a field sends when the value does not come from its native element (clear
 * button, a picked option, ...): only target / currentTarget { value, name } and type.
 */
export interface FieldChangeEvent<V> {
  target: { value: V; name: string | undefined };
  currentTarget: { value: V; name: string | undefined };
  type: 'change';
}

/** Change event for values that don't come from a native input (e.g. allowClear). */
export const fakeEvent = <V>(value: V, name?: string): FieldChangeEvent<V> => ({ target: { value, name }, currentTarget: { value, name }, type: 'change' });

// Field classes (box, sizes, inner input, addon) live in the core package, so every framework layer
// draws the same field.
export { FIELD_SIZES, addonClass, fieldBox, fullWidthUnless, innerInput } from '@klaveriuzent/essential-ui-core/recipes/field.js';
