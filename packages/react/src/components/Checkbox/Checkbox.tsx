import { createContext, useContext, useEffect, useId, useRef } from 'react';
import ChoiceBox from '../../lib/choiceBox.tsx';
import { tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { CHOICE_GROUP_CLASS, CHOICE_PARTS, choiceRootClass } from '@klaveriuzent/essential-ui-core/recipes/choice.js';
import { FormItemContext, nameProps, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import type { FieldStatus } from '../Form/context.ts';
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
  /** Short text under the label (read with the checkbox) */
  description?: ReactNode;
  /** Why the option is disabled: shown under the label while it is disabled (read with the checkbox) */
  disabledReason?: ReactNode;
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
  /** Validation status; 'error' marks the input aria-invalid (inside a Form.Item it follows the item) */
  status?: FieldStatus;
  /** Short text under the label, linked with aria-describedby */
  description?: ReactNode;
  /** Why the checkbox is disabled: shown under the label while it is disabled, linked with aria-describedby */
  disabledReason?: ReactNode;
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
  /** Validation status; 'error' marks the group and every checkbox aria-invalid (inside a Form.Item it follows the item) */
  status?: FieldStatus;
  /** Extra checkboxes after the options */
  children?: ReactNode;
}

interface CheckboxGroupContextValue {
  value: CheckboxValueType[];
  toggle: (v: CheckboxValueType) => void;
  disabled: boolean;
  status: FieldStatus | undefined;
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
    status,
    description,
    disabledReason,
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
  const field = useFieldProps({ disabled: props.disabled ?? group?.disabled, status: status ?? group?.status, id: idProp, preset });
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

  // a click on an indeterminate box clears the DOM flag, so set it again when `checked` changes too
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate, checked]);

  const descId = useId();
  const has = (n: ReactNode) => n !== undefined && n !== null && n !== false && n !== '';
  const reason = field.disabled && has(disabledReason) ? disabledReason : undefined;
  const described = has(description) || reason !== undefined;
  // a lone checkbox is the Form.Item's field: its help / error ids are rendered here too, so a re-render keeps them
  const item = useContext(FormItemContext);
  const ariaDescribedby = [rest['aria-describedby'], !group && item.describedBy, described && descId].filter(Boolean).join(' ') || undefined;
  const dim = described && field.disabled ? CHOICE_PARTS.dimmed : undefined;
  const label = children !== undefined && <span {...slot('label', dim ?? '')}>{children}</span>;

  return (
    <label {...slot('root', choiceRootClass(field.disabled, described))}>
      <ChoiceBox
        className={dim}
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
        aria-describedby={ariaDescribedby}
      />
      {described ? (
        <span className={CHOICE_PARTS.text}>
          {label}
          {/* hidden from the label's name (it is read once, as the description) */}
          <span id={descId} aria-hidden="true" className={CHOICE_PARTS.description}>
            {has(description) && <span className="block">{description}</span>}
            {reason !== undefined && <span className="block">{reason}</span>}
          </span>
        </span>
      ) : (
        label
      )}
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
    status: _status,
    id: idProp,
    className,
    style,
    classNames,
    styles,
    children,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  } = useComponentProps('Checkbox.Group', props);
  const preset = useFieldPreset('Checkbox.Group');
  const { disabled, status, id, labelId } = useFieldProps({ disabled: props.disabled, status: props.status, id: idProp, preset });
  // the Form.Item's help / error text names what is wrong with the group (role group takes no aria-required)
  const item = useContext(FormItemContext);
  const describedBy = [ariaDescribedby, item.describedBy].filter(Boolean).join(' ') || undefined;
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
    <GroupContext.Provider value={{ value: list, toggle, disabled, status, itemClass: classNames?.item, itemStyle: styles?.item }}>
      <div
        id={id}
        role="group"
        {...nameProps(ariaLabel, ariaLabelledby, labelId)}
        aria-describedby={describedBy}
        aria-invalid={status === 'error' || undefined}
        {...slot('root', CHOICE_GROUP_CLASS)}
        {...rest}
      >
        {options.map((o) => {
          const opt = normalize(o);
          return (
            <Checkbox key={String(opt.value)} value={opt.value} disabled={opt.disabled} description={opt.description} disabledReason={opt.disabledReason}>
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
