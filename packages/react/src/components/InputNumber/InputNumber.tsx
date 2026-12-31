import { useContext, useEffect, useId, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { ChevronDown, ChevronUp, Minus, Plus } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { INPUT_PARTS, inputAddon, inputGroup } from '@klaveriuzent/essential-ui-core/recipes/input.js';
import { INPUT_NUMBER_PARTS, inputNumberBox, inputNumberInput, inputNumberMessage, inputNumberSideButton, inputNumberSideIcon } from '@klaveriuzent/essential-ui-core/recipes/input-number.js';
import { toNumber } from '@klaveriuzent/essential-ui-core/InputNumber/toNumber.js';
import {
  cleanNumberText,
  formatNumberText,
  groupNumberText,
  isNumberTyping,
  numberSeparators,
  parseNumberText,
  rangeIssue,
} from '@klaveriuzent/essential-ui-core/InputNumber/numberText.js';
import { describedBy } from '@klaveriuzent/essential-ui-core/Input/count.js';
import { FormItemContext, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { FieldBaseProps } from '../Input/Input.tsx';
import type { ChangeEvent, ClipboardEvent, InputHTMLAttributes, ReactNode } from 'react';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, ChevronUp, Minus, Plus };

/** Parts of an InputNumber (classNames / styles keys; data-slot="input-number-<part>"). */
export type InputNumberPart = 'root' | 'box' | 'input' | 'prefix' | 'decrease' | 'increase' | 'controls' | 'addon-before' | 'addon-after' | 'message';

export interface InputNumberProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'prefix' | 'value' | 'defaultValue' | 'onChange' | 'min' | 'max' | 'step' | 'className' | 'style' | 'disabled'>,
    FieldBaseProps,
    PartProps<InputNumberPart> {
  /** Value (controlled); null = empty. Numeric strings ("5", "2,5") from an API are read as numbers */
  value?: number | string | null;
  /** Starting value (uncontrolled). @default null */
  defaultValue?: number | string | null;
  /** Receives a number, or null when empty */
  onChange?: (value: number | null) => void;
  /** Lowest value. @default -Infinity */
  min?: number;
  /** Highest value. @default Infinity */
  max?: number;
  /** Increment of buttons & arrow keys. @default 1 */
  step?: number | string;
  /** Decimal places */
  precision?: number;
  /** Show the step buttons. @default true */
  controls?: boolean;
  /** sides: − / + buttons at both ends, the number centered; stacked: a ▲ / ▼ pair at the right. @default 'sides' */
  controlsLayout?: 'sides' | 'stacked';
  /** Text/icon inside the box */
  prefix?: ReactNode;
  /** Grey box outside, on the left */
  addonBefore?: ReactNode;
  /** Grey box outside, on the right */
  addonAfter?: ReactNode;
  /** Text shown while the field is not being typed in, e.g. thousands dots or a unit; while typing the plain number shows */
  formatter?: (text: string) => string;
  /** Reads typed text back into a number; pair it with formatter when the text holds more than digits */
  parser?: (text: string) => string | number;
  /** 'thousands': digits grouped while the field is not focused ("1.250.000,5"), with groupSeparator / decimalSeparator */
  format?: 'thousands';
  /** Thousands separator of `format` and of typed or pasted text. @default the locale's global groupSeparator, else "." with format */
  groupSeparator?: string;
  /** Decimal separator shown and typed. @default the locale's global decimalSeparator, else "." ("," with format) */
  decimalSeparator?: string;
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'InputNumber'>;
}

/**
 * Number input. onChange receives the number (or null when empty).
 *
 * @param {number|null} value
 * @param {number} defaultValue
 * @param {(value: number|null) => void} onChange
 * @param {number} min
 * @param {number} max
 * @param {number} step
 * @param {number} precision   decimal places
 * @param {boolean} controls   show the step buttons
 * @param {'sides'|'stacked'} controlsLayout   sides (default): − and + buttons at both ends, the number
 *                             centered; stacked: a ▲ / ▼ pair at the right
 * @param {(text: string) => string} formatter   text shown while the field is not focused, e.g. thousands
 *                             separators or a unit; while typing the plain number shows
 * @param {(text: string) => string|number} parser   reads typed text back into a number (pair it with formatter
 *                             when the typed text may hold more than digits)
 * @param {'thousands'} format   digits grouped while not focused; groupSeparator / decimalSeparator (default:
 *                             the locale's global format) also read typed and pasted text ("1.000" is 1000 in id_ID)
 * @param {object} classNames / styles   class / style per part: root, box, input, prefix, decrease, increase,
 *                             controls (the stacked buttons), addon-before, addon-after, message
 *                             (data-slot="input-number-<part>")
 * Typing: a number out of min / max is not taken; the field is marked invalid with a message ("Maximum
 * 100"). On blur and Enter it is changed to the bound, with a notice; unreadable text keeps the last
 * value. Pasted text is cleaned ("Rp 1.250.000" -> 1250000). Keyboard: ArrowUp / ArrowDown step, PageUp /
 * PageDown step ×10, Home / End go to min / max (when set), Escape undoes the typing.
 * Other props (name, aria-*, ...) reach the native <input>. Defaults for every InputNumber can come from
 * <ConfigProvider components={{ InputNumber: {...} }}>.
 */
const DEFAULT_LOCALE = {
  increase: 'Increase',
  decrease: 'Decrease',
  max: (n: string) => `Maximum ${n}`,
  min: (n: string) => `Minimum ${n}`,
  clampedMax: (n: string) => `Changed to ${n} (the maximum)`,
  clampedMin: (n: string) => `Changed to ${n} (the minimum)`,
  invalid: 'Not a valid number; the last value is kept',
  pasteInvalid: 'The pasted text has no number',
};

/** A message under the field: error (red) or notice (grey). */
interface Notice {
  tone: 'error' | 'notice';
  text: string;
}

export default function InputNumber(props: InputNumberProps) {
  const {
    locale: localeProp,
    value: valueProp,
    defaultValue = null,
    onChange,
    min = -Infinity,
    max = Infinity,
    step = 1,
    precision,
    controls = true,
    controlsLayout = 'sides',
    formatter,
    parser,
    format,
    groupSeparator,
    decimalSeparator,
    prefix,
    addonBefore,
    addonAfter,
    placeholder,
    size: _size, // resolved below, so a preset size sits under the Form size
    status: statusProp,
    disabled: _disabled,
    readOnly,
    id: idProp,
    variant: _variant,
    className,
    style,
    classNames,
    styles,
    onFocus,
    onBlur,
    onKeyDown,
    onPaste,
    'aria-describedby': ariaDescribedBy,
    ...rest // reaches the native <input>
  } = useComponentProps('InputNumber', props);
  const { ChevronDown, ChevronUp, Minus, Plus } = useIcons(ICONS);
  const locale = useComponentLocale('InputNumber', DEFAULT_LOCALE, localeProp);
  const fmt = useFormatLocale();
  const preset = useFieldPreset('InputNumber');
  const item = useContext(FormItemContext);
  const { size, disabled, status, id, variant } = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
  // an app's own formatter / parser keeps reading the plain "2.5" text unless a separator is set here
  const custom = !!(formatter || parser);
  const seps = numberSeparators({ format, groupSeparator, decimalSeparator, global: custom ? null : fmt });
  const toText = (n: number | null) => formatNumberText(n, precision, seps.decimal);
  const [rawValue, setValue] = useControlled<number | string | null>(valueProp, defaultValue);
  const value = toNumber(rawValue);
  const [text, setText] = useState(() => toText(value));
  const [focused, setFocused] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);
  const messageId = `${useId()}-message`;
  const slot = slots('input-number', { className, style, classNames, styles });

  // Show the formatted value whenever it changes from outside (and we are not typing).
  useEffect(() => {
    if (!focused) setText(formatNumberText(value, precision, seps.decimal));
  }, [value, precision, focused, seps.decimal]);

  // after a paste into the middle of the text, the caret goes after the pasted part
  useEffect(() => {
    if (caret.current === null) return;
    inputRef.current?.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  }, [text]);

  const round = (n: number) => (precision !== undefined ? Number(n.toFixed(precision)) : Number(n.toFixed(10)));
  const parse = (t: string): number | null => {
    if (t === '' || t === '-') return null;
    return parser ? Number(parser(t)) : parseNumberText(t, seps);
  };
  // the text shown while not typing: the formatter's, grouped digits, or the plain number
  const shown = (t: string) => (formatter ? formatter(t) : format === 'thousands' && seps.group ? groupNumberText(t, seps.group, seps.decimal) : t);
  const bound = (n: number) => shown(toText(n));

  const commit = (n: number | null) => {
    const next = n === null ? null : round(Math.min(max, Math.max(min, n)));
    if (next !== value) {
      setValue(next);
      onChange?.(next);
    }
    return next;
  };

  // Typed text: kept while it can become a number; a number in range is taken at once.
  const takeText = (t: string) => {
    setText(t);
    setNotice(null);
    const n = parse(t);
    if (n === null) commit(null);
    else if (!Number.isNaN(n) && !rangeIssue(n, min, max)) commit(n);
  };

  const onText = (e: ChangeEvent<HTMLInputElement>) => {
    const t = e.target.value;
    if (parser || isNumberTyping(t, seps)) return takeText(t);
    // dropped or auto-filled text with other characters ("Rp 1.000"): the number in it, if any
    const clean = cleanNumberText(t);
    if (clean && clean !== text && !Number.isNaN(parse(clean))) takeText(clean);
  };

  const onPasteText = (e: ClipboardEvent<HTMLInputElement>) => {
    onPaste?.(e);
    if (e.defaultPrevented || parser || readOnly || disabled) return;
    const pasted = e.clipboardData?.getData('text') ?? '';
    if (isNumberTyping(pasted, seps)) return; // plain digits: the browser inserts them
    e.preventDefault();
    const clean = cleanNumberText(pasted);
    const el = e.currentTarget;
    const from = el.selectionStart ?? text.length;
    const to = el.selectionEnd ?? text.length;
    const next = text.slice(0, from) + clean + text.slice(to);
    if (!clean || Number.isNaN(parse(next))) {
      setNotice({ tone: 'error', text: locale.pasteInvalid });
      return;
    }
    if (to < text.length && next !== text) caret.current = from + clean.length;
    takeText(next);
  };

  // Typed text -> clamped, rounded value (on blur and Enter), with a notice when it was changed to a bound.
  const commitText = () => {
    const n = parse(text);
    if (n !== null && Number.isNaN(n)) {
      setText(toText(value));
      setNotice({ tone: 'error', text: locale.invalid });
      return;
    }
    const next = commit(n);
    const issue = rangeIssue(n, min, max);
    if (issue && next !== null) setNotice({ tone: 'notice', text: issue === 'max' ? locale.clampedMax(bound(next)) : locale.clampedMin(bound(next)) });
    setText(toText(next));
  };

  const stepTo = (n: number) => {
    if (disabled || readOnly) return;
    setNotice(null);
    setText(toText(commit(n)));
  };
  const stepBy = (dir: number) => stepTo((value ?? 0) + dir * Number(step));

  // a typed number out of range: marked invalid and told at once (it is not taken)
  const typed = focused ? parse(text) : null;
  const typedIssue = typed !== null && !Number.isNaN(typed) ? rangeIssue(typed, min, max) : null;
  const message: Notice | null = typedIssue ? { tone: 'error', text: typedIssue === 'max' ? locale.max(bound(max)) : locale.min(bound(min)) } : notice;
  const valueText = value === null ? '' : shown(toText(value));

  const hasAddon = !!(addonBefore || addonAfter);
  const showControls = controls && !disabled;
  const sides = showControls && controlsLayout !== 'stacked';
  const stacked = showControls && controlsLayout === 'stacked';
  const atLimit = (dir: 1 | -1) => !!readOnly || (value !== null && (dir > 0 ? value >= max : value <= min));
  const sideButton = (dir: 1 | -1) => {
    const Icon = dir > 0 ? Plus : Minus;
    return (
      <button
        type="button"
        tabIndex={-1}
        aria-label={dir > 0 ? locale.increase : locale.decrease}
        disabled={atLimit(dir)}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => stepBy(dir)}
        {...slot(dir > 0 ? 'increase' : 'decrease', inputNumberSideButton(dir, size))}
      >
        <Icon className={inputNumberSideIcon(size)} strokeWidth={2.5} />
      </button>
    );
  };
  const box = (
    <span
      {...slot(
        'box',
        inputNumberBox({ size, status, disabled, variant, controls: sides ? 'sides' : stacked ? 'stacked' : null, addonBefore: !!addonBefore, addonAfter: !!addonAfter })
      )}
    >
      {sides && sideButton(-1)}
      {prefix && <span {...slot('prefix', INPUT_PARTS.icon)}>{prefix}</span>}
      <input
        ref={inputRef}
        id={id}
        inputMode="decimal"
        role="spinbutton"
        aria-valuemin={Number.isFinite(min) ? min : undefined}
        aria-valuemax={Number.isFinite(max) ? max : undefined}
        aria-valuenow={value ?? undefined}
        aria-valuetext={valueText && valueText !== String(value) ? valueText : undefined}
        aria-invalid={status === 'error' || !!typedIssue || undefined}
        aria-describedby={describedBy(ariaDescribedBy, item.describedBy, message && messageId)}
        // the formatted text while not typing; the plain number while focused
        value={focused ? text : shown(text)}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        onChange={onText}
        {...slot('input', inputNumberInput(sides))}
        {...rest}
        // the app's own handlers run too, instead of replacing these
        onPaste={onPasteText}
        onFocus={(e) => {
          setFocused(true);
          setNotice(null);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          commitText();
          onBlur?.(e);
        }}
        onKeyDown={(e) => {
          const stepKeys: Record<string, () => void> = {
            ArrowUp: () => stepBy(1),
            ArrowDown: () => stepBy(-1),
            PageUp: () => stepBy(10),
            PageDown: () => stepBy(-10),
          };
          // Home / End go to a bound only when there is one; otherwise they move the caret
          if (Number.isFinite(min)) stepKeys.Home = () => stepTo(min);
          if (Number.isFinite(max)) stepKeys.End = () => stepTo(max);
          const move = stepKeys[e.key];
          if (move && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
            e.preventDefault();
            move();
          } else if (e.key === 'Escape' && text !== toText(value)) {
            // undo the typing; a dialog around stays open
            e.preventDefault();
            e.stopPropagation();
            setText(toText(value));
            setNotice(null);
          } else if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
            commitText(); // an out-of-range number is changed to the bound before a form submits
          }
          onKeyDown?.(e);
        }}
      />
      {sides && sideButton(1)}
      {stacked && (
        <span {...slot('controls', INPUT_NUMBER_PARTS.controls)}>
          {(
            [
              [1, ChevronUp, locale.increase, 'increase'],
              [-1, ChevronDown, locale.decrease, 'decrease'],
            ] as const
          ).map(([dir, Icon, label, part]) => (
            <button
              key={part}
              type="button"
              tabIndex={-1}
              aria-label={label}
              disabled={atLimit(dir)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => stepBy(dir)}
              {...slot(part, INPUT_NUMBER_PARTS.stackedButton)}
            >
              <Icon className={INPUT_NUMBER_PARTS.stackedIcon} />
            </button>
          ))}
        </span>
      )}
    </span>
  );
  // always there, so screen readers announce a message as it appears
  const messageEl = (
    <span id={messageId} role="status" {...slot('message', inputNumberMessage(message ? message.tone : null))}>
      {message?.text}
    </span>
  );

  if (!hasAddon)
    return (
      <span {...slot('root', INPUT_NUMBER_PARTS.root)}>
        {box}
        {messageEl}
      </span>
    );
  return (
    <div {...slot('root', cx(inputGroup(size), 'flex-wrap'))}>
      {addonBefore && <span {...slot('addon-before', inputAddon('before', size))}>{addonBefore}</span>}
      {box}
      {addonAfter && <span {...slot('addon-after', inputAddon('after', size))}>{addonAfter}</span>}
      {messageEl}
    </div>
  );
}
