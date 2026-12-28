import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, Loader2 } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { SWITCH_PARTS, SWITCH_SEGMENTED_THUMB, switchLabelClass, switchOptionClass, switchRootClass, switchSegmentedRootClass, switchSpinnerClass, switchThumbClass } from '@klaveriuzent/essential-ui-core/recipes/switch.js';
import { announce, describe, undescribe } from '@klaveriuzent/essential-ui-core/Button/a11y.js';
import { FormItemContext, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ButtonHTMLAttributes, FocusEvent, MouseEvent, ReactNode, Ref, RefObject } from 'react';

/** Parts of a Switch (classNames / styles keys; data-slot="switch-<part>"). */
export type SwitchPart = 'root' | 'label' | 'thumb' | 'option';

export interface SwitchProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'className' | 'style' | 'disabled' | 'type' | 'role' | 'children'>,
    PartProps<SwitchPart> {
  /** On state (controlled). @default false */
  checked?: boolean;
  /** On state at the start (uncontrolled). @default false */
  defaultChecked?: boolean;
  /**
   * Called on change. It may return a Promise (e.g. saving to the server): the switch shows loading until it
   * settles, and when it rejects the switch goes back to its previous state (uncontrolled) and screen
   * readers hear that saving failed.
   */
  onChange?: (checked: boolean, e: MouseEvent<HTMLButtonElement>) => void | Promise<unknown>;
  /** Size. @default 'default' */
  size?: 'default' | 'small';
  /** Spinner & not clickable. @default false */
  loading?: boolean;
  /** Disabled. @default false */
  disabled?: boolean;
  /** Why the switch is disabled. With disabled, it stays focusable (aria-disabled) and screen readers read the reason */
  disabledReason?: string;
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

const DEFAULT_LOCALE = { on: 'On', off: 'Off', loading: 'Saving…', failed: 'Could not save, the switch is back to its previous state' };

/** Sets a ref the app passed (a function or an object). */
const setRef = <T,>(ref: Ref<T> | undefined, el: T | null) => {
  if (typeof ref === 'function') ref(el);
  else if (ref && typeof ref === 'object') (ref as { current: T | null }).current = el;
};

const isThenable = (v: unknown): v is PromiseLike<unknown> => !!v && (typeof v === 'object' || typeof v === 'function') && typeof (v as PromiseLike<unknown>).then === 'function';

/**
 * On/off switch. onChange receives (checked, event).
 *
 * @param {boolean} checked
 * @param {boolean} defaultChecked
 * @param {(checked: boolean, e) => void | Promise} onChange   a Promise: loading until it settles, back to the old state when it rejects
 * @param {'default'|'small'} size
 * @param {boolean} loading                    spinner; the switch keeps focus but does not change (aria-disabled)
 * @param {string} disabledReason              with disabled: why; the switch stays focusable and screen readers read it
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
    disabledReason,
    checkedChildren,
    unCheckedChildren,
    variant = 'pill',
    id: idProp,
    className,
    style,
    classNames,
    styles,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedByProp,
    onClick,
    onFocus,
    onBlur,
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
  const item = useContext(FormItemContext);
  // onChange returned a Promise that has not settled yet / the last one rejected
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const busy = loading || pending;
  const disabled = field.disabled;
  // disabled with a reason, and loading: still focusable (aria-disabled), clicks do nothing
  const reason = disabled && typeof disabledReason === 'string' && disabledReason.trim() ? disabledReason : undefined;
  const nativeDisabled = disabled && !reason;
  const softDisabled = !nativeDisabled && (disabled || busy);
  const blocked = disabled || busy;
  const btn = useRef<HTMLButtonElement | null>(null);
  const appRef = (rest as { ref?: Ref<HTMLButtonElement> }).ref;
  const setBtn = (el: HTMLButtonElement | null) => {
    btn.current = el;
    setRef(appRef, el);
  };
  // a <label for> names the switch too (only known in the browser; checked again when the id changes)
  const [hasLabel, setHasLabel] = useState(false);
  useEffect(() => {
    setHasLabel(!!btn.current?.labels?.length);
  }, [field.id]);
  // with a name of its own, the text inside is only a picture of the state: screen readers skip it
  const named = !!(ariaLabel || rest['aria-labelledby'] || field.labelId || hasLabel);
  // loading that starts while the switch has focus is announced
  const focused = useRef(false);
  const wasBusy = useRef(busy);
  useEffect(() => {
    if (busy && !wasBusy.current && focused.current && btn.current?.isConnected) announce(locale.loading, btn.current);
    wasBusy.current = busy;
  }, [busy, locale.loading]);
  // hidden descriptions: the disabled reason, the failed save (made in the browser only)
  const failText = failed ? locale.failed : undefined;
  const [descIds, setDescIds] = useState<string | undefined>(undefined);
  useEffect(() => {
    const ids = [describe(reason), describe(failText)].filter(Boolean).join(' ');
    setDescIds(ids || undefined);
    return () => {
      undescribe(reason);
      undescribe(failText);
    };
  }, [reason, failText]);
  const ariaDescribedBy = [ariaDescribedByProp, item.describedBy, descIds].filter(Boolean).join(' ') || undefined;
  const toggle = (e: MouseEvent<HTMLButtonElement>) => {
    if (blocked) {
      e.preventDefault();
      return;
    }
    onClick?.(e);
    if (e.defaultPrevented) return;
    const prev = on;
    setFailed(false);
    setChecked(!prev);
    const result = onChange?.(!prev, e);
    if (!isThenable(result)) return;
    const el = e.currentTarget;
    setPending(true);
    Promise.resolve(result).then(
      () => {
        if (alive.current) setPending(false);
      },
      () => {
        if (!alive.current) return;
        setPending(false);
        setChecked(prev);
        setFailed(true);
        announce(locale.failed, el);
      }
    );
  };
  const common = {
    ...rest,
    ref: setBtn,
    type: 'button' as const,
    role: 'switch',
    'aria-label': ariaLabel,
    id: field.id,
    'aria-checked': on,
    'aria-busy': busy || undefined,
    'aria-disabled': softDisabled || undefined,
    'aria-describedby': ariaDescribedBy,
    disabled: nativeDisabled,
    onClick: toggle,
    onFocus: (e: FocusEvent<HTMLButtonElement>) => {
      focused.current = true;
      onFocus?.(e);
    },
    onBlur: (e: FocusEvent<HTMLButtonElement>) => {
      focused.current = false;
      onBlur?.(e);
    },
  };

  if (variant === 'segmented') {
    // one switch button showing both states; the current side is filled with the primary color
    const side = (active: boolean, label: ReactNode, ref: RefObject<HTMLSpanElement | null>) => (
      <span ref={ref} aria-hidden={named || undefined} {...slot('option', switchOptionClass({ active, small, thumbReady: !!thumb }))}>
        {active && busy ? (
          <>
            <Loader2 className={SWITCH_PARTS.segmentedSpinner} aria-hidden="true" />
            {/* the side's name stays for screen readers (it may be the switch's only name) */}
            <span className={SWITCH_PARTS.srOnly}>{label}</span>
          </>
        ) : (
          label
        )}
      </span>
    );
    return (
      <button {...common} {...slot('root', switchSegmentedRootClass({ small }))}>
        {thumb && <span aria-hidden="true" {...slot('thumb', SWITCH_SEGMENTED_THUMB, thumb)} />}
        {side(!on, unCheckedChildren ?? locale.off, offRef)}
        {side(on, checkedChildren ?? locale.on, onRef)}
      </button>
    );
  }

  return (
    <button {...common} {...slot('root', switchRootClass({ checked: on, small }))}>
      <span aria-hidden={named || undefined} {...slot('label', switchLabelClass({ checked: on, small }))}>
        {on ? checkedChildren : unCheckedChildren}
      </span>
      <span {...slot('thumb', switchThumbClass({ checked: on, small }))}>
        {/* the knob carries the state too: a check when on (both sizes), so it does not rely on color alone */}
        {busy ? (
          <Loader2 className={switchSpinnerClass(small)} aria-hidden="true" />
        ) : (
          on && <Check strokeWidth={small ? 4 : 3.5} className={small ? SWITCH_PARTS.checkSmall : SWITCH_PARTS.check} aria-hidden="true" />
        )}
      </span>
    </button>
  );
}
