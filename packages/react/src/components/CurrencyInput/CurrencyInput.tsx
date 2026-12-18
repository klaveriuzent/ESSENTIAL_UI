import { useEffect, useRef, useState } from 'react';
import Input from '../Input/Input.tsx';
import { formatAmount, formatTyping, positionAfter, significantBefore } from '@klaveriuzent/essential-ui-core/CurrencyInput/currency.js';
import { useFormatLocale } from '../ConfigProvider/context.ts';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { useFieldPreset, useFieldProps } from '../Form/context.ts';
import type { InputChangeEvent, InputPart, InputProps } from '../Input/Input.tsx';
import type { ClipboardEvent, FocusEvent, ReactNode } from 'react';

/** Parts of a CurrencyInput: the Input parts (data-slot="input-<part>"). */
export type CurrencyInputPart = InputPart;

export interface CurrencyInputProps extends Omit<InputProps, 'value' | 'defaultValue' | 'onChange' | 'prefix' | 'min' | 'max'> {
  /** Number value (controlled); null = empty */
  value?: number | null;
  /** Number value at the start (uncontrolled). @default null */
  defaultValue?: number | null;
  /** Receives the number, or null when empty */
  onChange?: (value: number | null) => void;
  /** Text before the number; null hides it. @default 'Rp' */
  prefix?: ReactNode;
  /** Decimal places. @default 0 */
  precision?: number;
  /** Thousands separator. @default '.' */
  groupSeparator?: string;
  /** Decimal separator. @default ',' */
  decimalSeparator?: string;
  /** Lowest value, applied when the field loses focus */
  min?: number;
  /** Highest value, applied when the field loses focus */
  max?: number;
  /** Allow negative values. @default false */
  allowNegative?: boolean;
}

/**
 * Money input that formats while you type ("1.250.000") and hands back the plain number. Defaults
 * follow rupiah: prefix "Rp", dot for thousands, no decimals.
 *
 * @param {number|null} value / defaultValue
 * @param {(value: number|null) => void} onChange   the number, or null when empty
 * @param {React.ReactNode} prefix     default "Rp"; null hides it
 * @param {number} precision           decimal places, default 0
 * @param {string} groupSeparator      default "."
 * @param {string} decimalSeparator    default ","
 * @param {number} min / max           applied when the field loses focus
 * @param {boolean} allowNegative
 * Other Input props (size, status, variant, disabled, placeholder, addonAfter, allowClear, ...) work too.
 * @param {object} classNames / styles   the Input parts: root, box, input, prefix, suffix, clear, addon-before,
 *                                       addon-after (they carry data-slot="input-<part>", as in Input)
 * Defaults for every CurrencyInput can come from <ConfigProvider components={{ CurrencyInput: {...} }}>
 * (an Input preset applies too, underneath).
 */
export default function CurrencyInput(props: CurrencyInputProps) {
  const {
    value: valueProp,
    defaultValue = null,
    onChange,
    prefix: prefixProp,
    precision = 0,
    groupSeparator: groupProp,
    decimalSeparator: decimalProp,
    min,
    max,
    allowNegative = false,
    onBlur,
    onPaste,
    size: _size, // resolved below, so a preset size sits under the Form size
    disabled: _disabled,
    variant: _variant,
    ...rest
  } = useComponentProps('CurrencyInput', props);
  const preset = useFieldPreset('CurrencyInput');
  const { size, disabled, variant } = useFieldProps({ size: props.size, disabled: props.disabled, variant: props.variant, preset });
  // defaults: the ConfigProvider locale's money format, else rupiah (Rp, 1.250.000,50)
  const fmt = useFormatLocale();
  const prefix = prefixProp === undefined ? (fmt.currencySymbol ?? 'Rp') : prefixProp;
  const groupSeparator = groupProp ?? fmt.groupSeparator ?? '.';
  const decimalSeparator = decimalProp ?? fmt.decimalSeparator ?? ',';
  const opts = { group: groupSeparator, decimal: decimalSeparator, precision, allowNegative };
  const controlled = valueProp !== undefined;
  const [inner, setInner] = useState<number | null>(defaultValue);
  const value = controlled ? valueProp : inner;
  const [text, setText] = useState(() => formatAmount(value, opts));
  const ref = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);

  // a new value from outside (not the one being typed) replaces the text
  useEffect(() => {
    if (formatTyping(text, opts).value !== (value ?? null)) setText(formatAmount(value, opts));
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps -- only outside value changes matter

  // put the caret back after the same digit once separators were added / removed
  useEffect(() => {
    if (caret.current === null || !ref.current) return;
    ref.current.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  });

  const emit = (next: number | null) => {
    if (!controlled) setInner(next);
    if (next !== (value ?? null)) onChange?.(next);
  };

  const change = (e: InputChangeEvent) => {
    const el = e.target;
    // the clear button's change event has no caret position
    const at = 'selectionStart' in el ? el.selectionStart : null;
    const digitsBefore = significantBefore(el.value, at ?? el.value.length, decimalSeparator);
    const { text: next, value: n } = formatTyping(el.value, opts);
    setText(next);
    caret.current = positionAfter(next, digitsBefore, decimalSeparator);
    emit(n);
  };

  // Without decimals a pasted "Rp 1.250.000,50" would read as 125000050: drop the cents (1-2 digits after
  // the last decimal separator) before formatting. Typing is unchanged.
  const paste = (e: ClipboardEvent<HTMLInputElement>) => {
    onPaste?.(e);
    if (e.defaultPrevented || precision > 0) return;
    const pasted = e.clipboardData.getData('text');
    const cut = pasted.lastIndexOf(decimalSeparator);
    if (cut < 0 || !/^\d{1,2}\s*$/.test(pasted.slice(cut + 1))) return;
    e.preventDefault();
    const el = e.currentTarget;
    const start = el.selectionStart ?? el.value.length;
    const raw = el.value.slice(0, start) + pasted.slice(0, cut) + el.value.slice(el.selectionEnd ?? start);
    const { text: next, value: n } = formatTyping(raw, opts);
    setText(next);
    caret.current = positionAfter(next, significantBefore(raw, start + cut, decimalSeparator), decimalSeparator);
    emit(n);
  };

  const blur = (e: FocusEvent<HTMLInputElement>) => {
    let n = formatTyping(text, opts).value;
    if (n !== null) {
      if (min !== undefined) n = Math.max(min, n);
      if (max !== undefined) n = Math.min(max, n);
    }
    setText(formatAmount(n, opts));
    emit(n);
    onBlur?.(e);
  };

  return (
    <Input
      {...rest}
      size={size}
      disabled={disabled}
      variant={variant}
      ref={ref}
      inputMode={precision > 0 ? 'decimal' : 'numeric'}
      prefix={prefix === null ? undefined : <span className="text-sm text-ink/65 dark:text-ink-dark/65">{prefix}</span>}
      value={text}
      onChange={change}
      onBlur={blur}
      onPaste={paste}
    />
  );
}
