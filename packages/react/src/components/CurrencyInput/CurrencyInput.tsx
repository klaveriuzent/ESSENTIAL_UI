import { useContext, useEffect, useId, useRef, useState } from 'react';
import Input from '../Input/Input.tsx';
import {
  MAX_DIGITS,
  deleteAcrossGroup,
  digitCount,
  formatAmount,
  formatTyping,
  positionAfter,
  rangeIssue,
  readPasted,
  significantBefore,
  typedDecimal,
} from '@klaveriuzent/essential-ui-core/CurrencyInput/currency.js';
import { describedBy } from '@klaveriuzent/essential-ui-core/Input/count.js';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { FormItemContext, useFieldPreset, useFieldProps } from '../Form/context.ts';
import type { InputChangeEvent, InputPart, InputProps } from '../Input/Input.tsx';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ClipboardEvent, FocusEvent, KeyboardEvent, ReactNode, Ref } from 'react';

/** Parts of a CurrencyInput: the Input parts (data-slot="input-<part>"). */
export type CurrencyInputPart = InputPart;

export interface CurrencyInputProps extends Omit<InputProps, 'value' | 'defaultValue' | 'onChange' | 'prefix' | 'min' | 'max' | 'locale'> {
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
  /** Lowest value: below it the field shows a message (checked when the field loses focus or on Enter) */
  min?: number;
  /** Highest value: above it the field shows a message (checked when the field loses focus or on Enter) */
  max?: number;
  /** Allow negative values. @default false */
  allowNegative?: boolean;
  /** Texts of the field (its messages, and the Input texts such as the clear button) */
  locale?: ComponentLocaleProp<'CurrencyInput'> & ComponentLocaleProp<'Input'>;
}

const DEFAULT_LOCALE = {
  min: (amount: string) => `At least ${amount}`,
  max: (amount: string) => `At most ${amount}`,
  unclear: (sample: string) => `Number format not recognized. Example: ${sample}`,
  negative: 'Negative amounts are not allowed',
  tooLong: (n: number) => `At most ${n} digits`,
};

// a pasted or typed text the field refused, and why (a new object each time, so the caret is put back)
type Notice = { kind: 'unclear' | 'negative' | 'tooLong' };

// stays in the page while empty (no height), so a screen reader hears the message when it appears
const MESSAGE_CLASS = 'mt-1 text-sm text-danger empty:mt-0 dark:text-danger-light';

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
 * @param {number} min / max           checked when the field loses focus or on Enter: the value is kept and a
 *                                     message ("At most Rp 50.000.000") shows; Enter does not submit the form
 * @param {boolean} allowNegative
 * A paste is read in any common format ("Rp 1.250.000", "1,250,000.50", "(1.000)"); an unclear one, a minus
 * that is not allowed or more than 15 digits leave the text as it was and show a message.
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
    locale: localeProp,
    onBlur,
    onPaste,
    onKeyDown,
    onPressEnter,
    ref: refProp,
    'aria-describedby': ariaDescribedBy,
    size: _size, // resolved below, so a preset size sits under the Form size
    disabled: _disabled,
    variant: _variant,
    ...rest
  } = useComponentProps('CurrencyInput', props);
  const preset = useFieldPreset('CurrencyInput');
  const { size, disabled, variant } = useFieldProps({ size: props.size, disabled: props.disabled, variant: props.variant, preset });
  const locale = useComponentLocale('CurrencyInput', DEFAULT_LOCALE, localeProp);
  const item = useContext(FormItemContext);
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
  // min / max are checked once the field was left (or Enter pressed); then they follow every change
  const [checked, setChecked] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const ref = useRef<HTMLInputElement | null>(null);
  const caret = useRef<number | null>(null);
  // the decimal separator came from a "." / "," key (typedDecimal): a third digit after it shows it was a thousands dot
  const softDecimal = useRef(false);
  const baseId = useId();
  const symbolId = `${baseId}-symbol`;
  const messageId = `${baseId}-message`;

  // a new value from outside (not the one being typed) replaces the text
  useEffect(() => {
    if (formatTyping(text, opts).value !== (value ?? null)) setText(formatAmount(value, opts));
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps -- only outside value changes matter

  // put the caret back after the same digit once separators were added / removed
  useEffect(() => {
    if (caret.current === null || !ref.current) return;
    if (ref.current === ref.current.ownerDocument.activeElement) ref.current.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  });

  const emit = (next: number | null) => {
    if (!controlled) setInner(next);
    if (next !== (value ?? null)) onChange?.(next);
  };

  // the amount as the messages show it: "Rp 50.000.000"
  const amount = (n: number) => (typeof prefix === 'string' && prefix ? `${prefix} ` : '') + formatAmount(n, opts);

  const refuse = (kind: Notice['kind'], at: number | null) => {
    setNotice({ kind });
    caret.current = at;
  };

  /** Shows `raw` formatted, with the caret after its first `digitsBefore` digits, and sends the number. */
  const apply = (raw: string, digitsBefore: number, refusedAt: number | null) => {
    const { text: next, value: n } = formatTyping(raw, opts);
    // more digits than a number holds would be rounded: keep what was there
    if (digitCount(next) > MAX_DIGITS) return refuse('tooLong', refusedAt);
    setNotice(null);
    setText(next);
    caret.current = positionAfter(next, digitsBefore, decimalSeparator);
    emit(n);
  };

  const change = (e: InputChangeEvent) => {
    const el = e.target;
    // the clear button's change event has no caret position
    const at = 'selectionStart' in el ? el.selectionStart : null;
    // where the caret was before this edit, for a refused one
    const before = at === null ? null : Math.max(0, at - (el.value.length - text.length));
    // a minus is not taken silently when negatives are not allowed
    if (!allowNegative && /[-\u2212]/.test(el.value)) return refuse('negative', before);
    // a "." from a keypad that has no "," becomes the decimal separator where decimals fit
    const soft = typedDecimal(text, el.value, at, opts);
    let raw = soft ?? el.value;
    let pos = at ?? raw.length;
    const cut = raw.indexOf(decimalSeparator);
    if (soft !== null) softDecimal.current = true;
    else if (cut < 0) softDecimal.current = false;
    else if (softDecimal.current && digitCount(raw.slice(cut + 1)) > precision) {
      // "1.250" typed by hand: the dot grouped thousands after all
      softDecimal.current = false;
      raw = raw.slice(0, cut) + raw.slice(cut + 1);
      if (pos > cut) pos -= 1;
    }
    apply(raw, significantBefore(raw, pos, decimalSeparator), before);
  };

  // a pasted amount is read in any common format ("1,250,000.50", "Rp 1.250.000", "(1.000)")
  const paste = (e: ClipboardEvent<HTMLInputElement>) => {
    onPaste?.(e);
    const el = e.currentTarget;
    // nothing to paste into a read-only or disabled field
    if (e.defaultPrevented || el.readOnly || el.disabled) return;
    e.preventDefault();
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? start;
    const read = readPasted(e.clipboardData.getData('text'), opts);
    if (!read.ok) return refuse(read.reason, start);
    const head = el.value.slice(0, start) + read.raw;
    apply(head + el.value.slice(end), significantBefore(head, head.length, decimalSeparator), start);
  };

  const issue = rangeIssue(value, min, max);
  const keyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    if ((e.key === 'Delete' || e.key === 'Backspace') && !el.readOnly && !disabled) {
      // Delete before / Backspace after a thousands dot removes the digit beyond it, not just the dot
      const across = deleteAcrossGroup(el.value, el.selectionStart, el.selectionEnd, e.key, groupSeparator);
      if (across) {
        e.preventDefault();
        apply(across.raw, significantBefore(across.raw, across.pos, decimalSeparator), across.pos);
      }
    }
    // not the Enter that confirms a word of an input method (Japanese, Chinese, ...)
    if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) {
      const n = formatTyping(text, opts).value;
      if (rangeIssue(n, min, max)) {
        // out of range: say so, and do not submit the form
        e.preventDefault();
        setChecked(true);
        setText(formatAmount(n, opts));
      } else onPressEnter?.(e);
    }
    onKeyDown?.(e);
  };

  const blur = (e: FocusEvent<HTMLInputElement>) => {
    softDecimal.current = false;
    const n = formatTyping(text, opts).value;
    // the value is kept as typed (not cut to min / max): a message says what is allowed
    setText(formatAmount(n, opts));
    setChecked(true);
    emit(n);
    onBlur?.(e);
  };

  // a Form.Item that already shows an error tells it there: no second message about the range
  const rangeText = checked && issue && item.status !== 'error' ? (issue === 'min' ? locale.min(amount(min as number)) : locale.max(amount(max as number))) : null;
  const noticeText = notice
    ? notice.kind === 'unclear'
      ? locale.unclear(formatAmount(1250000.5, opts))
      : notice.kind === 'negative'
        ? locale.negative
        : locale.tooLong(MAX_DIGITS)
    : null;
  const message = noticeText ?? rangeText;
  const hasSymbol = prefix !== null && prefix !== undefined && prefix !== '' && prefix !== false;
  // Input shows an icon and a word for a status set on the field with nothing else describing it:
  // the currency symbol alone does not take that away
  const ownStatus = rest.status === 'error' || rest.status === 'warning';
  const describe = describedBy(ariaDescribedBy, item.describedBy, hasSymbol && (!ownStatus || !!ariaDescribedBy || !!message) && symbolId, message && messageId);

  const setRef = (el: HTMLInputElement | null) => {
    ref.current = el;
    if (typeof refProp === 'function') refProp(el);
    else if (refProp) (refProp as { current: HTMLInputElement | null }).current = el;
  };

  return (
    <>
      <Input
        {...rest}
        locale={localeProp}
        size={size}
        disabled={disabled}
        variant={variant}
        status={rest.status ?? (rangeText ? 'error' : undefined)}
        ref={setRef as Ref<HTMLInputElement>}
        // a phone's number pad has no minus key: the full keyboard when negatives are allowed
        inputMode={allowNegative ? 'text' : precision > 0 ? 'decimal' : 'numeric'}
        // the currency symbol is read with the number ("1.250.000, Rp")
        aria-describedby={describe}
        prefix={
          !hasSymbol ? undefined : (
            <span id={symbolId} className="text-sm text-ink/65 dark:text-ink-dark/65">
              {prefix}
            </span>
          )
        }
        value={text}
        onChange={change}
        onBlur={blur}
        onPaste={paste}
        onKeyDown={keyDown}
      />
      <div id={messageId} data-slot="currency-input-message" aria-live="polite" className={MESSAGE_CLASS}>
        {message}
      </div>
    </>
  );
}
