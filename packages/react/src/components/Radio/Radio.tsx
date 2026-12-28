import { createContext, useContext, useId, useLayoutEffect, useRef, useState } from 'react';
import ChoiceBox from '../../lib/choiceBox.tsx';
import { tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { CHOICE_PARTS, choiceRootClass, radioButtonClass, radioGroupClass, radioThumbClass } from '@klaveriuzent/essential-ui-core/recipes/choice.js';
import { FormItemContext, fakeEvent, nameProps, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentSize, FieldChangeEvent, FieldStatus } from '../Form/context.ts';
import type { CSSProperties, ChangeEvent, HTMLAttributes, InputHTMLAttributes, ReactNode, Ref } from 'react';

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
  /** Short text under the label (read with the radio; button look: a tooltip) */
  description?: ReactNode;
  /** Why the option is disabled: shown under the label while it is disabled (read with the radio; button look: a tooltip) */
  disabledReason?: ReactNode;
}

/** Parts of a Radio (classNames / styles keys; data-slot="radio-<part>"). */
export type RadioPart = 'root' | 'control' | 'indicator' | 'label';

/** Parts of a Radio.Group (data-slot="radio-group"; item = every radio root inside; thumb = the sliding background of the button look). */
export type RadioGroupPart = 'root' | 'item' | 'thumb';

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
  /** Validation status; 'error' marks the input aria-invalid (inside a group it follows the group, inside a Form.Item the item) */
  status?: FieldStatus;
  /** Short text under the label, linked with aria-describedby (button look: a tooltip) */
  description?: ReactNode;
  /** Why the radio is disabled: shown under the label while it is disabled, linked with aria-describedby (button look: a tooltip) */
  disabledReason?: ReactNode;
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
  /** Validation status; 'error' marks the group and every radio aria-invalid (inside a Form.Item it follows the item) */
  status?: FieldStatus;
  /** Name of the native radios (generated when not set) */
  name?: string;
  /** Extra radios after the options */
  children?: ReactNode;
}

interface RadioGroupContextValue {
  value: RadioValueType | undefined;
  select: (v: RadioValueType | undefined) => void;
  disabled: boolean;
  status: FieldStatus | undefined;
  optionType: 'default' | 'button';
  buttonStyle: 'outline' | 'solid';
  size: ComponentSize;
  name: string;
  itemClass: string | undefined;
  itemStyle: CSSProperties | undefined;
  /** button look: the group's sliding thumb draws the chosen segment's background */
  thumbReady: boolean;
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
  const {
    value,
    checked: checkedProp,
    defaultChecked = false,
    disabled: _disabled,
    status: statusProp,
    description,
    disabledReason,
    onChange,
    className,
    style,
    classNames,
    styles,
    children,
    ...rest
  } = useComponentProps('Radio', props);
  const group = useContext(GroupContext);
  const preset = useFieldPreset('Radio');
  const { disabled, status } = useFieldProps({ disabled: props.disabled ?? group?.disabled, status: statusProp ?? group?.status, preset });
  const item = useContext(FormItemContext);
  const descId = useId();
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
  const has = (n: ReactNode) => n !== undefined && n !== null && n !== false && n !== '';
  const reason = disabled && has(disabledReason) ? disabledReason : undefined;
  const described = has(description) || reason !== undefined;
  // a lone radio inside a Form.Item also gets the item's help / error ids (a group carries them itself)
  const ariaDescribedby = [rest['aria-describedby'], !group && item.describedBy, described && descId].filter(Boolean).join(' ') || undefined;
  const invalid = status === 'error' || undefined;
  // hidden from the label's name: it is read once, as the description
  const descText = described && (
    <>
      {has(description) && <span className="block">{description}</span>}
      {reason !== undefined && <span className="block">{reason}</span>}
    </>
  );
  const tip = described ? [description, reason].filter((n): n is string | number => typeof n === 'string' || typeof n === 'number').join(' – ') || undefined : undefined;

  if (group?.optionType === 'button') {
    // segmented: options share one grey track; the chosen one is a raised white (or primary) segment
    return (
      <label title={tip} {...slot('root', radioButtonClass({ size: group.size, checked, solid: group.buttonStyle === 'solid', disabled, thumbReady: group.thumbReady }))}>
        <input
          type="radio"
          name={group.name}
          value={value}
          checked={checked}
          disabled={disabled}
          onChange={select}
          aria-invalid={invalid}
          {...slot('control', 'sr-only')}
          {...rest}
          aria-describedby={ariaDescribedby}
        />
        {children}
        {described && (
          <span id={descId} aria-hidden="true" className="sr-only">
            {descText}
          </span>
        )}
      </label>
    );
  }

  const dim = described && disabled ? CHOICE_PARTS.dimmed : undefined;
  const label = children !== undefined && <span {...slot('label', dim ?? '')}>{children}</span>;
  return (
    <label {...slot('root', choiceRootClass(disabled, described))}>
      <ChoiceBox
        type="radio"
        className={dim}
        slot={slot}
        name={group?.name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={select}
        aria-invalid={invalid}
        {...rest}
        aria-describedby={ariaDescribedby}
      />
      {described ? (
        <span className={CHOICE_PARTS.text}>
          {label}
          <span id={descId} aria-hidden="true" className={CHOICE_PARTS.description}>
            {descText}
          </span>
        </span>
      ) : (
        label
      )}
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
 * @param {object} classNames / styles        root (data-slot="radio-group"), item: every radio in the
 *                                            group (their root, data-slot="radio"), and thumb: the
 *                                            background that slides to the chosen segment (button look)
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
    status: _status,
    name,
    id: idProp,
    className,
    style,
    classNames,
    styles,
    children,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    'aria-required': ariaRequired,
    ...rest
  } = useComponentProps('Radio.Group', props);
  const preset = useFieldPreset('Radio.Group');
  const { size, disabled, status, id, labelId } = useFieldProps({ size: props.size, disabled: props.disabled, status: props.status, id: idProp, preset });
  // the Form.Item's help / error text and its required rule, rendered here so they are there from the first paint
  const item = useContext(FormItemContext);
  const describedBy = [ariaDescribedby, item.describedBy].filter(Boolean).join(' ') || undefined;
  const [value, setValue] = useControlled(valueProp, defaultValue);
  const autoName = useId();
  const slot = slots('radio-group', { className, style, classNames, styles });

  const select = (v: RadioValueType | undefined) => {
    setValue(v);
    onChange?.(fakeEvent(v, name));
  };

  // button look: the chosen segment's background slides between the measured segments
  const button = optionType === 'button';
  const rootRef = useRef<HTMLDivElement | null>(null);
  const userRef = (rest as { ref?: Ref<HTMLDivElement> }).ref;
  const setRoot = (el: HTMLDivElement | null) => {
    rootRef.current = el;
    if (typeof userRef === 'function') userRef(el);
    else if (userRef) (userRef as { current: HTMLDivElement | null }).current = el;
  };
  const [thumb, setThumb] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const measure = () => {
    const seg = button ? rootRef.current?.querySelector<HTMLElement>('input[type="radio"]:checked')?.closest<HTMLElement>('[data-slot="radio"]') : null;
    const box = seg && seg.offsetWidth ? { left: seg.offsetLeft, top: seg.offsetTop, width: seg.offsetWidth, height: seg.offsetHeight } : null;
    const same = (a: typeof box, b: typeof box) => a === b || (!!a && !!b && a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height);
    setThumb((prev) => (same(prev, box) ? prev : box));
  };
  useLayoutEffect(measure);
  // segments change size without a render too (web font loaded, a hidden parent shown)
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!button || !root || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(root);
    root.querySelectorAll('[data-slot="radio"]').forEach((el) => ro.observe(el));
    return () => ro.disconnect();
  }, [button, options?.length]); // eslint-disable-line react-hooks/exhaustive-deps -- measure reads the same values

  return (
    <GroupContext.Provider value={{ value, select, disabled, status, optionType, buttonStyle, size, name: name ?? autoName, itemClass: classNames?.item, itemStyle: styles?.item, thumbReady: button && !!thumb }}>
      <div
        id={id}
        role="radiogroup"
        {...nameProps(ariaLabel, ariaLabelledby, labelId)}
        aria-describedby={describedBy}
        aria-invalid={status === 'error' || undefined}
        aria-required={ariaRequired ?? (item.required || undefined)}
        {...slot('root', radioGroupClass(optionType))}
        {...rest}
        ref={setRoot}
      >
        {button && thumb && <span aria-hidden="true" {...slot('thumb', radioThumbClass(buttonStyle === 'solid'), thumb)} />}
        {options?.map((o) => {
          const opt = normalize(o);
          return (
            <Radio key={String(opt.value)} value={opt.value} disabled={opt.disabled} description={opt.description} disabledReason={opt.disabledReason}>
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
