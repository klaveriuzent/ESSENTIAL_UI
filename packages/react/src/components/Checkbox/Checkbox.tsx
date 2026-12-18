import { createContext, useContext, useEffect, useRef } from 'react';
import ChoiceBox from '../../lib/choiceBox.tsx';
import { tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { CHOICE_GROUP_CLASS, choiceRootClass } from '@klaveriuzent/essential-ui-core/recipes/choice.js';
import { nameProps, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { CSSProperties, ChangeEvent, HTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';

/** Value of a checkbox in a group (what reaches the native input's value). */
export type CheckboxValueType = string | number;

/** One option of a Checkbox.Group. */
export interface CheckboxOptionType {
  /** Text shown next to the box */
  label: ReactNode;
  /** Value put in the group's array when checked */
  value: CheckboxValueType;
  /** Disables this option */
  disabled?: boolean;
}

/** Parts of a Checkbox (classNames / styles keys; data-slot="checkbox-<part>"). */
export type CheckboxPart = 'root' | 'control' | 'indicator' | 'label';

/** Parts of a Checkbox.Group (data-slot="checkbox-group"; item = every checkbox root inside). */
export type CheckboxGroupPart = 'root' | 'item';

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'checked' | 'defaultChecked' | 'onChange' | 'disabled' | 'className' | 'style' | 'children' | 'slot'>,
    PartProps<CheckboxPart> {
  /** Checked state. @default false */
  checked?: boolean;
  /** Checked state at the start (uncontrolled). @default false */
  defaultChecked?: boolean;
  /** Called on change; e.target.checked */
  onChange?: (e: ChangeEvent<HTMLInputElement>) => void;
  /** "Partly checked" look. @default false */
  indeterminate?: boolean;
  /** Disabled. @default false */
  disabled?: boolean;
  /** Value of this checkbox inside a Checkbox.Group */
  value?: CheckboxValueType;
  /** Label */
  children?: ReactNode;
}

export interface CheckboxGroupProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'className' | 'style' | 'children'>,
    PartProps<CheckboxGroupPart> {
  /** Options. @default [] */
  options?: (CheckboxValueType | CheckboxOptionType)[];
  /** Checked values (controlled); null counts as none */
  value?: CheckboxValueType[] | null;
  /** Checked values at the start (uncontrolled). @default [] */
  defaultValue?: CheckboxValueType[];
  /** Receives the array of values */
  onChange?: (checkedValues: CheckboxValueType[]) => void;
  /** Disable all. @default false */
  disabled?: boolean;
  /** Extra checkboxes after the options */
  children?: ReactNode;
}

interface CheckboxGroupContextValue {
  value: CheckboxValueType[];
  toggle: (v: CheckboxValueType) => void;
  disabled: boolean;
  itemClass: string | undefined;
  itemStyle: CSSProperties | undefined;
}

const GroupContext = createContext<CheckboxGroupContextValue | null>(null);

const normalize = (o: CheckboxValueType | CheckboxOptionType): CheckboxOptionType => (typeof o === 'object' ? o : { label: String(o), value: o });

/**
 * Checkbox. onChange receives the native event: e.target.checked.
 *
 * @param {boolean} checked
 * @param {boolean} defaultChecked
 * @param {boolean} indeterminate  "partly checked" look, e.g. for a select-all box
 * @param {(e) => void} onChange
 * @param {object} classNames / styles   class / style per part: root (the <label>), control (the box, a
 *                                       native input), indicator (the check / dash), label (the text)
 * Other props (name, aria-*, data-*, ...) reach the native <input>; className / style go to the root.
 * Defaults for every Checkbox can come from <ConfigProvider components={{ Checkbox: {...} }}>.
 */
export default function Checkbox(props: CheckboxProps) {
  const {
    checked: checkedProp,
    defaultChecked = false,
    indeterminate = false,
    disabled: _disabled,
    onChange,
    value,
    id: idProp,
    className,
    style,
    classNames,
    styles,
    children,
    ...rest
  } = useComponentProps('Checkbox', props);
  const group = useContext(GroupContext);
  const preset = useFieldPreset('Checkbox');
  const field = useFieldProps({ disabled: props.disabled ?? group?.disabled, id: idProp, preset });
  // Inside a group, Form.Item's id belongs to the group, not to every checkbox in it.
  const id = group ? idProp : field.id;
  const [innerChecked, setChecked] = useControlled(group ? undefined : checkedProp, defaultChecked);
  const checked = group ? value !== undefined && group.value.includes(value) : !!innerChecked;
  const ref = useRef<HTMLInputElement>(null);
  // the group's classNames.item / styles.item sit under this checkbox's own className / style
  const slot = slots('checkbox', {
    className: group?.itemClass ? tw(group.itemClass, className) : className,
    style: group?.itemStyle ? { ...group.itemStyle, ...style } : style,
    classNames,
    styles,
  });

  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);

  return (
    <label {...slot('root', choiceRootClass(field.disabled))}>
      <ChoiceBox
        ref={ref}
        type="checkbox"
        slot={slot}
        id={id}
        value={value}
        checked={checked}
        disabled={field.disabled}
        aria-invalid={field.status === 'error' || undefined}
        onChange={(e) => {
          if (group) {
            if (value !== undefined) group.toggle(value);
          } else setChecked(e.target.checked);
          onChange?.(e);
        }}
        {...rest}
      />
      {children !== undefined && <span {...slot('label', '')}>{children}</span>}
    </label>
  );
}

/**
 * Group of checkboxes. onChange receives the array of checked values.
 *
 * @param {(string|{label, value, disabled?})[]} options
 * @param {any[]} value
 * @param {any[]} defaultValue
 * @param {(checkedValues) => void} onChange
 * @param {object} classNames / styles   root (data-slot="checkbox-group") and item: every checkbox in the
 *                                       group (their root, data-slot="checkbox")
 * Other props (aria-*, data-*, ...) reach the root. Preset key: 'Checkbox.Group'.
 */
function Group(props: CheckboxGroupProps) {
  const {
    options = [],
    value: valueProp,
    defaultValue = [],
    onChange,
    disabled: _disabled,
    id: idProp,
    className,
    style,
    classNames,
    styles,
    children,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    ...rest
  } = useComponentProps('Checkbox.Group', props);
  const preset = useFieldPreset('Checkbox.Group');
  const { disabled, id, labelId } = useFieldProps({ disabled: props.disabled, id: idProp, preset });
  const [value, setValue] = useControlled(valueProp, defaultValue);
  const list = value ?? [];
  const order = options.map((o) => normalize(o).value);
  const slot = slots('checkbox-group', { className, style, classNames, styles });

  const toggle = (v: CheckboxValueType) => {
    const next = list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
    // keep the options' order
    next.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    setValue(next);
    onChange?.(next);
  };

  return (
    <GroupContext.Provider value={{ value: list, toggle, disabled, itemClass: classNames?.item, itemStyle: styles?.item }}>
      <div id={id} role="group" {...nameProps(ariaLabel, ariaLabelledby, labelId)} {...slot('root', CHOICE_GROUP_CLASS)} {...rest}>
        {options.map((o) => {
          const opt = normalize(o);
          return (
            <Checkbox key={String(opt.value)} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </Checkbox>
          );
        })}
        {children}
      </div>
    </GroupContext.Provider>
  );
}

Checkbox.Group = Group;
