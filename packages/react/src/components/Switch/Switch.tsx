import { useLayoutEffect, useRef, useState } from 'react';
import { Check, Loader2 } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { SWITCH_PARTS, SWITCH_SEGMENTED_ROOT, SWITCH_SEGMENTED_THUMB, switchLabelClass, switchOptionClass, switchRootClass, switchSpinnerClass, switchThumbClass } from '@klaveriuzent/essential-ui-core/recipes/switch.js';
import { useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ButtonHTMLAttributes, MouseEvent, ReactNode, RefObject } from 'react';

/** Parts of a Switch (classNames / styles keys; data-slot="switch-<part>"). */
export type SwitchPart = 'root' | 'label' | 'thumb' | 'option';

export interface SwitchProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'className' | 'style' | 'disabled' | 'type' | 'role' | 'children'>,
    PartProps<SwitchPart> {
  /** On state (controlled). @default false */
  checked?: boolean;
  /** On state at the start (uncontrolled). @default false */
  defaultChecked?: boolean;
  /** Called on change */
  onChange?: (checked: boolean, e: MouseEvent<HTMLButtonElement>) => void;
  /** Size. @default 'default' */
  size?: 'default' | 'small';
  /** Spinner & not clickable. @default false */
  loading?: boolean;
  /** Disabled. @default false */
  disabled?: boolean;
  /** Text inside the switch when on (segmented: right label, default 'On') */
  checkedChildren?: ReactNode;
  /** Text inside the switch when off (segmented: left label, default 'Off') */
  unCheckedChildren?: ReactNode;
  /** pill: a sliding knob; segmented: both labels side by side, the active side filled in the primary color (e.g. ID / EN). @default 'pill' */
  variant?: 'pill' | 'segmented';
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'Switch'>;
  /** Name for screen readers when there is no label (inside a Form.Item its label is used) */
  'aria-label'?: string;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, Loader2 };

const DEFAULT_LOCALE = { on: 'On', off: 'Off' };

/**
 * On/off switch. onChange receives (checked, event).
 *
 * @param {boolean} checked
 * @param {boolean} defaultChecked
 * @param {(checked: boolean, e) => void} onChange
 * @param {'default'|'small'} size
 * @param {boolean} loading
 * @param {React.ReactNode} checkedChildren    text inside when on (segmented: the right label, default 'On')
 * @param {React.ReactNode} unCheckedChildren  text inside when off (segmented: the left label, default 'Off')
 * @param {'pill'|'segmented'} variant          pill (default): sliding knob; segmented: both labels side by
 *                                             side in a small box, the current one filled (e.g. ID / EN, Off / On)
 * @param {object} classNames / styles          class / style per part: root (the button, which is also the
 *                                             track), label (checkedChildren / unCheckedChildren), thumb (the
 *                                             knob); segmented: option (each side), thumb (the primary fill
 *                                             that slides to the current side)
 * Other props (aria-*, data-*, title, ...) reach the root button. Defaults for every Switch can come from
 * <ConfigProvider components={{ Switch: {...} }}>.
 */
export default function Switch(props: SwitchProps) {
  const {
    locale: localeProp,
    checked: checkedProp,
    defaultChecked = false,
    onChange,
    size = 'default',
    loading = false,
    disabled: _disabled,
    checkedChildren,
    unCheckedChildren,
    variant = 'pill',
    id: idProp,
    className,
    style,
    classNames,
    styles,
    'aria-label': ariaLabel,
    ...rest
  } = useComponentProps('Switch', props);
  const { Check, Loader2 } = useIcons(ICONS);
  const locale = useComponentLocale('Switch', DEFAULT_LOCALE, localeProp);
  const preset = useFieldPreset('Switch');
  const field = useFieldProps({ disabled: props.disabled, id: idProp, preset });
  const slot = slots('switch', { className, style, classNames, styles });
  const [checked, setChecked] = useControlled(checkedProp, defaultChecked);
  const on = !!checked;
  const small = size === 'small';
  // segmented: the primary fill slides between the measured sides
  const offRef = useRef<HTMLSpanElement>(null);
  const onRef = useRef<HTMLSpanElement>(null);
  const [thumb, setThumb] = useState<{ left: number; width: number } | null>(null);
  const measure = () => {
    const el = (on ? onRef : offRef).current;
    const box = variant === 'segmented' && el && el.offsetWidth ? { left: el.offsetLeft, width: el.offsetWidth } : null;
    setThumb((prev) => (prev?.left === box?.left && prev?.width === box?.width ? prev : box));
  };
  useLayoutEffect(measure);
  // the sides change size without a render too (web font loaded, a hidden parent shown)
  useLayoutEffect(() => {
    if (variant !== 'segmented' || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measure());
    for (const el of [offRef.current, onRef.current]) if (el) ro.observe(el);
    return () => ro.disconnect();
  }, [variant, on]); // eslint-disable-line react-hooks/exhaustive-deps -- measure reads the same values
  const blocked = field.disabled || loading;
  const toggle = (e: MouseEvent<HTMLButtonElement>) => {
    setChecked(!on);
    onChange?.(!on, e);
  };

  if (variant === 'segmented') {
    // one switch button showing both states; the current side is filled with the primary color
    const side = (active: boolean, label: ReactNode, ref: RefObject<HTMLSpanElement | null>) => (
      <span ref={ref} {...slot('option', switchOptionClass({ active, small, thumbReady: !!thumb }))}>
        {active && loading ? <Loader2 className={SWITCH_PARTS.segmentedSpinner} /> : label}
      </span>
    );
    return (
      <button
        {...rest}
        type="button"
        role="switch"
        aria-label={ariaLabel}
        id={field.id}
        aria-checked={on}
        aria-busy={loading || undefined}
        disabled={blocked}
        onClick={toggle}
        {...slot('root', SWITCH_SEGMENTED_ROOT)}
      >
        {thumb && <span aria-hidden="true" {...slot('thumb', SWITCH_SEGMENTED_THUMB, thumb)} />}
        {side(!on, unCheckedChildren ?? locale.off, offRef)}
        {side(on, checkedChildren ?? locale.on, onRef)}
      </button>
    );
  }

  return (
    <button
      {...rest}
      type="button"
      role="switch"
      aria-label={ariaLabel}
      id={field.id}
      aria-checked={on}
      aria-busy={loading || undefined}
      disabled={blocked}
      onClick={toggle}
      {...slot('root', switchRootClass({ checked: on, small }))}
    >
      <span {...slot('label', switchLabelClass({ checked: on, small }))}>
        {on ? checkedChildren : unCheckedChildren}
      </span>
      <span {...slot('thumb', switchThumbClass({ checked: on, small }))}>
        {/* the knob carries the state too: a check when on, so it does not rely on color alone */}
        {loading ? (
          <Loader2 className={switchSpinnerClass(small)} />
        ) : (
          on && !small && <Check strokeWidth={3.5} className={SWITCH_PARTS.check} />
        )}
      </span>
    </button>
  );
}
