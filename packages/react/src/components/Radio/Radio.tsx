import { createContext, useContext, useId } from 'react';
import ChoiceBox from '../../lib/choiceBox.tsx';
import { tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { choiceRootClass, radioButtonClass, radioGroupClass } from '@klaveriuzent/essential-ui-core/recipes/choice.js';
import { fakeEvent, nameProps, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentSize, FieldChangeEvent } from '../Form/context.ts';
import type { CSSProperties, ChangeEvent, HTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';

/** Value of a radio (what reaches the native input's value). */
export type RadioValueType = string | number;

/** One option of a Radio.Group. */
export interface RadioOptionType {
  /** Text shown next to the radio */
  label: ReactNode;
  /** Value chosen with this option */
  value: RadioValueType;
  /** Disables this option */
  disabled?: boolean;
}

/** Parts of a Radio (classNames / styles keys; data-slot="radio-<part>"). */
export type RadioPart = 'root' | 'control' | 'indicator' | 'label';

/** Parts of a Radio.Group (data-slot="radio-group"; item = every radio root inside). */
export type RadioGroupPart = 'root' | 'item';

/** What a Radio's onChange receives: the native event, or { target: { value, name } } inside a group. */
export type RadioChangeEvent = ChangeEvent<HTMLInputElement>;

/** What Radio.Group's onChange receives: e.target.value is the chosen value. */
export type RadioGroupChangeEvent = FieldChangeEvent<RadioValueType | undefined>;

export interface RadioProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'checked' | 'defaultChecked' | 'onChange' | 'disabled' | 'className' | 'style' | 'children' | 'slot'>,
    PartProps<RadioPart> {
  /** Option value */
  value?: RadioValueType;
  /** Checked (controlled), only for a Radio outside a Group */
  checked?: boolean;
  /** Initially checked, only for a Radio outside a Group. @default false */
  defaultChecked?: boolean;
  /** Called when this radio is chosen (native event) */
  onChange?: (e: RadioChangeEvent) => void;
  /** Disabled. @default false */
  disabled?: boolean;
  /** Label */
  children?: ReactNode;
}

/** Radio.Button: same props as Radio. */
export type RadioButtonProps = RadioProps;

export interface RadioGroupProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'className' | 'style' | 'children'>,
    PartProps<RadioGroupPart> {
  /** Options */
  options?: (RadioValueType | RadioOptionType)[];
  /** Selected value (controlled) */
  value?: RadioValueType;
  /** Selected value at the start (uncontrolled) */
  defaultValue?: RadioValueType;
  /** e.target.value holds the selected value */
  onChange?: (e: RadioGroupChangeEvent) => void;
  /** 'button' = segments of one grey track. @default 'default' */
  optionType?: 'default' | 'button';
  /** Chosen segment: raised white (outline) or primary (solid). @default 'outline' */
  buttonStyle?: 'outline' | 'solid';
  /** Size (button style). @default 'middle' */
  size?: ComponentSize;
  /** Disable all. @default false */
  disabled?: boolean;
  /** Name of the native radios (generated when not set) */
  name?: string;
  /** Extra radios after the options */
  children?: ReactNode;
}

interface RadioGroupContextValue {
  value: RadioValueType | undefined;
  select: (v: RadioValueType | undefined) => void;
  disabled: boolean;
  optionType: 'default' | 'button';
  buttonStyle: 'outline' | 'solid';
  size: ComponentSize;
  name: string;
  itemClass: string | undefined;
  itemStyle: CSSProperties | undefined;
}

const GroupContext = createContext<RadioGroupContextValue | null>(null);

const normalize = (o: RadioValueType | RadioOptionType): RadioOptionType => (typeof o === 'object' ? o : { label: String(o), value: o });

/**
 * Single radio. Normally used inside Radio.Group; on its own it is controlled with `checked` or
 * starts from `defaultChecked` (like a native radio, clicking it again does not uncheck it).
 *
 * @param {object} classNames / styles   class / style per part: root (the <label>), control (the circle, a
 *                                       native input), indicator (the dot), label (the text). As a button
 *                                       (optionType 'button') the text sits in the root and the input is hidden.
 * Other props (aria-*, data-*, ...) reach the native <input>; className / style go to the root.
 * Defaults for every Radio can come from <ConfigProvider components={{ Radio: {...} }}>.
 */
export default function Radio(props: RadioProps) {
  const { value, checked: checkedProp, defaultChecked = false, disabled: _disabled, onChange, className, style, classNames, styles, children, ...rest } = useComponentProps('Radio', props);
  const group = useContext(GroupContext);
  const preset = useFieldPreset('Radio');
  const { disabled } = useFieldProps({ disabled: props.disabled ?? group?.disabled, preset });
  const [innerChecked, setChecked] = useControlled(group ? undefined : checkedProp, defaultChecked);
  const checked = group ? group.value === value : !!innerChecked;
  // the group's classNames.item / styles.item sit under this radio's own className / style
  const slot = slots('radio', {
    className: group?.itemClass ? tw(group.itemClass, className) : className,
    style: group?.itemStyle ? { ...group.itemStyle, ...style } : style,
    classNames,
    styles,
  });
  const select = (e: ChangeEvent<HTMLInputElement>) => {
    if (group) group.select(value);
    else setChecked(true);
    onChange?.(e);
  };

  if (group?.optionType === 'button') {
    // segmented: options share one grey track; the chosen one is a raised white (or primary) segment
    return (
      <label {...slot('root', radioButtonClass({ size: group.size, checked, solid: group.buttonStyle === 'solid', disabled }))}>
        <input type="radio" name={group.name} value={value} checked={checked} disabled={disabled} onChange={select} {...slot('control', 'sr-only')} {...rest} />
        {children}
      </label>
    );
  }

  return (
    <label {...slot('root', choiceRootClass(disabled))}>
      <ChoiceBox type="radio" slot={slot} name={group?.name} value={value} checked={checked} disabled={disabled} onChange={select} {...rest} />
      {children !== undefined && <span {...slot('label', '')}>{children}</span>}
    </label>
  );
}

/**
 * Group of radios. onChange receives an event: e.target.value is the chosen value.
 *
 * @param {(string|{label, value, disabled?})[]} options
 * @param {any} value
 * @param {any} defaultValue
 * @param {(e) => void} onChange
 * @param {'default'|'button'} optionType     'button' shows the options as segments of one grey track
 * @param {'outline'|'solid'} buttonStyle      chosen segment: raised white (outline) or primary (solid)
 * @param {object} classNames / styles        root (data-slot="radio-group") and item: every radio in the
 *                                            group (their root, data-slot="radio")
 * Other props (aria-*, data-*, ...) reach the root. Preset key: 'Radio.Group'.
 */
function Group(props: RadioGroupProps) {
  const {
    options,
    value: valueProp,
    defaultValue,
    onChange,
    optionType = 'default',
    buttonStyle = 'outline',
    size: _size,
    disabled: _disabled,
    name,
    id: idProp,
    className,
    style,
    classNames,
    styles,
    children,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    ...rest
  } = useComponentProps('Radio.Group', props);
  const preset = useFieldPreset('Radio.Group');
  const { size, disabled, id, labelId } = useFieldProps({ size: props.size, disabled: props.disabled, id: idProp, preset });
  const [value, setValue] = useControlled(valueProp, defaultValue);
  const autoName = useId();
  const slot = slots('radio-group', { className, style, classNames, styles });

  const select = (v: RadioValueType | undefined) => {
    setValue(v);
    onChange?.(fakeEvent(v, name));
  };

  return (
    <GroupContext.Provider value={{ value, select, disabled, optionType, buttonStyle, size, name: name ?? autoName, itemClass: classNames?.item, itemStyle: styles?.item }}>
      <div
        id={id}
        role="radiogroup"
        {...nameProps(ariaLabel, ariaLabelledby, labelId)}
        {...slot('root', radioGroupClass(optionType))}
        {...rest}
      >
        {options?.map((o) => {
          const opt = normalize(o);
          return (
            <Radio key={String(opt.value)} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </Radio>
          );
        })}
        {children}
      </div>
    </GroupContext.Provider>
  );
}

/** Radio.Button: a radio shown as a segmented button. Preset key: 'Radio.Button' (on top of 'Radio'). */
function RadioButton(props: RadioButtonProps) {
  return <Radio {...useComponentProps('Radio.Button', props)} />;
}

Radio.Group = Group;
Radio.Button = RadioButton;
