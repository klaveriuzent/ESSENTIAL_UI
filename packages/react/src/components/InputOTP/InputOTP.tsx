import { Fragment, useContext, useEffect, useId, useImperativeHandle, useRef } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { FormItemContext, fieldBox, nameProps, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { cleanChars, codeFromText, fillFrom, toCells, toValue } from '@klaveriuzent/essential-ui-core/InputOTP/otpUtils.js';
import { describedBy, showStatusIcon } from '@klaveriuzent/essential-ui-core/Input/count.js';
import { CircleAlert, TriangleAlert } from '../../lib/icons.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ComponentSize } from '../Form/context.ts';
import type { FieldBaseProps } from '../Input/Input.tsx';
import type { OtpType } from '@klaveriuzent/essential-ui-core/InputOTP/otpUtils.js';
import type { HTMLAttributes, KeyboardEvent, ReactNode, Ref } from 'react';

/** Parts of an InputOTP (classNames / styles keys; data-slot="input-otp-<part>"). */
export type InputOTPPart = 'root' | 'cell' | 'separator' | 'status';

/** What an InputOTP ref gives: control from outside, e.g. focus after a wrong code. */
export interface InputOTPRef {
  /** Focus the first empty box, or box 1 when every box is filled */
  focus: () => void;
  /** Take the focus away from the boxes */
  blur: () => void;
  /** The outer element (role="group") */
  nativeElement: HTMLDivElement | null;
}

export interface InputOTPProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'className' | 'style' | 'children'>,
    FieldBaseProps,
    PartProps<InputOTPPart> {
  /** Number of boxes. @default 6 */
  length?: number;
  /** Code (controlled); null counts as empty */
  value?: string | null;
  /** Code at the start (uncontrolled). @default '' */
  defaultValue?: string;
  /** Receives the code as a string */
  onChange?: (value: string) => void;
  /** Called once every box is filled. Use it to check the code; do not leave the page or approve without the user seeing it */
  onComplete?: (value: string) => void;
  /** Accepted characters; numeric brings up the number keyboard on phones. @default 'numeric' */
  type?: OtpType;
  /** Changes each character, e.g. to upper case */
  formatter?: (char: string) => string;
  /** Hide the characters (true = password boxes with the browser's dot, or your own character in text boxes). @default false */
  mask?: boolean | string;
  /** Divider between the boxes: one node for every gap, or a function for the gap after box `index` (0-based); null = none */
  separator?: ReactNode | ((index: number) => ReactNode);
  /** Focus the first box on mount. @default false */
  autoFocus?: boolean;
  /** Id of the first box (Form.Item gives one, linked to its label) */
  id?: string;
  /** Texts: digit(i, n), the name of each box */
  locale?: ComponentLocaleProp<'InputOTP'>;
  /** Name of the group of boxes */
  'aria-label'?: string;
  /** Ids of the message(s) about the code (error, validity), set on every box; Form.Item adds its own */
  'aria-describedby'?: string;
  /** { focus(), blur(), nativeElement } */
  ref?: Ref<InputOTPRef>;
}

const DEFAULT_LOCALE = {
  digit: (i, n) => `Character ${i} of ${n}`,
  numericDigit: (i, n) => `Digit ${i} of ${n}`,
  error: 'Error',
  warning: 'Warning',
} satisfies ComponentLocale<'InputOTP'>;

// box size per field size (square boxes, larger text than a normal field)
const BOX: Record<ComponentSize, string> = {
  small: 'size-8 text-base',
  middle: 'size-10 text-lg',
  large: 'size-12 text-xl',
};

/**
 * One-time code field: one box per character, e.g. a 6-digit verification code before approving a
 * large amount. Typing moves to the next box, Backspace goes back. Pasting or autofilling a whole code
 * (exactly `length` characters, also found inside a longer text) replaces every box from box 1; a shorter
 * paste fills from the first empty box.
 * onChange receives the code as a string.
 *
 * @param {number} length          number of boxes (default 6)
 * @param {string} value / defaultValue
 * @param {(value: string) => void} onChange
 * @param {(value: string) => void} onComplete   once every box is filled
 * @param {'numeric'|'alphanumeric'|'alphabetic'} type   which characters are accepted (default numeric)
 * @param {(char: string) => string} formatter     e.g. (c) => c.toUpperCase()
 * @param {boolean|string} mask    hide the characters (true = password boxes, the browser draws its dot; a
 *                                 string = text boxes showing that character; the real one is never in the page)
 * @param {ReactNode|(index: number) => ReactNode} separator   between the boxes: one node for every gap, or a
 *                                 function for the gap after box `index` (0-based), e.g. a dash in the middle only
 * @param {boolean} autoFocus
 * @param {string} aria-describedby  ids of messages about the code, set on every box (Form.Item adds its own)
 * @param {Ref} ref                { focus(), blur(), nativeElement }: focus() goes to the first empty box
 * @param {'small'|'middle'|'large'} size
 * @param {'error'|'warning'} status
 * @param {'outlined'|'filled'|'underlined'|'borderless'} variant
 * @param {object} classNames / styles   class / style per part: root, cell (each box), separator
 *                                       (parts carry data-slot="input-otp-<part>")
 * Other props (data-*, ...) reach the outer element. Defaults for every InputOTP can come from
 * <ConfigProvider components={{ InputOTP: {...} }}>.
 */
export default function InputOTP(props: InputOTPProps) {
  const {
    length = 6,
    value: valueProp,
    defaultValue = '',
    onChange,
    onComplete,
    type = 'numeric',
    formatter,
    mask = false,
    separator,
    autoFocus = false,
    size: _size, // resolved below, so a preset size sits under the Form size
    status: statusProp,
    disabled: _disabled,
    variant: _variant,
    id: idProp,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedBy,
    'aria-required': ariaRequired,
    ref,
    ...rest // data-* and other attributes reach the outer element
  } = useComponentProps('InputOTP', props);
  const locale = useComponentLocale('InputOTP', DEFAULT_LOCALE, localeProp);
  const preset = useFieldPreset('InputOTP');
  const { size, disabled, status, id, variant, labelId } = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
  const item = useContext(FormItemContext);
  const statusId = `${useId()}-status`;
  // a status set on the field itself with no linked message: an icon and a word, so it is not told by color alone
  const statusIcon = showStatusIcon(status, statusProp == null || !!ariaDescribedBy);
  const boxDescribedBy = describedBy(ariaDescribedBy, item.describedBy, statusIcon && statusId);
  const boxRequired = ariaRequired ?? (item.required || undefined);
  // numeric boxes are named "Digit i of n", unless only `digit` was given through the locale prop
  const boxName = type === 'numeric' && !(localeProp?.digit && !localeProp?.numericDigit) ? locale.numericDigit : locale.digit;
  const rootRef = useRef<HTMLDivElement>(null);
  const slot = slots('input-otp', { className, style, classNames, styles });
  const sepAt = (i: number): ReactNode => (typeof separator === 'function' ? separator(i) : separator);
  const [raw, setRaw] = useControlled(valueProp, defaultValue);
  const rendered = toCells(raw ?? '', length);
  // the boxes as last written: focus moves before React re-renders, so handlers read this, not `rendered`
  const cellsRef = useRef(rendered);
  cellsRef.current = rendered;
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const lastComplete = useRef<string | null>(null);

  useImperativeHandle(ref, () => ({
    focus: () => {
      const firstEmpty = toValue(cellsRef.current).length;
      focusBox(firstEmpty < length ? firstEmpty : 0);
    },
    blur: () => {
      const el = typeof document === 'undefined' ? null : document.activeElement;
      if (el instanceof HTMLElement && rootRef.current?.contains(el)) el.blur();
    },
    get nativeElement() {
      return rootRef.current;
    },
  }));

  useEffect(() => {
    if (autoFocus) refs.current[0]?.focus();
  }, [autoFocus]);

  const focusBox = (i: number) => {
    const el = refs.current[Math.max(0, Math.min(length - 1, i))];
    el?.focus();
    el?.select();
  };

  const commit = (next: string[]) => {
    cellsRef.current = next;
    const v = toValue(next);
    if (v !== (raw ?? '')) {
      setRaw(v);
      onChange?.(v);
    }
    if (v.length === length && lastComplete.current !== v) {
      lastComplete.current = v;
      onComplete?.(v);
    } else if (v.length < length) lastComplete.current = null;
  };

  /**
   * Typing or pasting into box i: the boxes before the first empty one fill up in order. A whole code
   * (`whole`: a paste or an autofill) replaces every box from box 1, wherever it lands.
   */
  const write = (i: number, text: string, whole = false) => {
    const code = whole ? codeFromText(text, type, length, formatter) : null;
    if (code) {
      commit(code);
      focusBox(length - 1);
      return;
    }
    const chars = cleanChars(text, type, formatter);
    if (!chars.length) return;
    // never leave a gap: start at the first empty box when typing past it
    const start = Math.min(i, toValue(cellsRef.current).length);
    const { cells: next, focus } = fillFrom(cellsRef.current, start, chars);
    commit(next);
    focusBox(chars.length > 1 && start + chars.length >= length ? length - 1 : focus);
  };

  const onKeyDown = (i: number) => (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const next = [...cellsRef.current];
      // clear this box, or the previous one when this one is already empty; later boxes shift left
      const at = cellsRef.current[i] ? i : Math.max(0, i - 1);
      next.splice(at, 1);
      next.push('');
      commit(next);
      focusBox(at);
    } else if (e.key === 'Delete') {
      e.preventDefault();
      const next = [...cellsRef.current];
      next.splice(i, 1);
      next.push('');
      commit(next);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      focusBox(i - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      focusBox(Math.min(i + 1, toValue(cellsRef.current).length));
    } else if (e.key === 'Home') {
      e.preventDefault();
      focusBox(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      focusBox(Math.min(length - 1, toValue(cellsRef.current).length));
    }
  };

  const shownChar = (c: string) => (c && mask ? (mask === true ? '•' : mask) : c);

  return (
    <div ref={rootRef} role="group" {...rest} {...nameProps(ariaLabel, ariaLabelledby, labelId)} {...slot('root', 'inline-flex max-w-full items-center gap-2')}>
      {rendered.map((c, i) => (
        <Fragment key={i}>
          <input
            ref={(el) => {
              refs.current[i] = el;
            }}
            id={i === 0 ? id : undefined}
            value={shownChar(c)}
            // the first box offers the code from an SMS / mail to the browser's autofill
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            inputMode={type === 'numeric' ? 'numeric' : 'text'}
            // a password box draws the browser's own dot, so a mask character of your own needs a text box
            type={mask === true ? 'password' : 'text'}
            aria-label={boxName(i + 1, length)}
            aria-invalid={status === 'error' || undefined}
            aria-describedby={boxDescribedBy}
            aria-required={boxRequired}
            disabled={disabled}
            onFocus={(e) => {
              // focus the first empty box instead of skipping ahead
              const firstEmpty = toValue(cellsRef.current).length;
              if (i > firstEmpty) focusBox(firstEmpty);
              else e.target.select();
            }}
            onChange={(e) => {
              const v = e.target.value;
              // more than old + new character: an autofill (or a dropped text) brought the whole code
              if ([...v].length > 2 && codeFromText(v, type, length, formatter)) {
                write(i, v, true);
                return;
              }
              // a box shows one character; typing over it replaces it with the new one
              const typed = v.replace(shownChar(c), '') || v;
              write(i, typed);
            }}
            onPaste={(e) => {
              e.preventDefault();
              write(i, e.clipboardData.getData('text'), true);
            }}
            onKeyDown={onKeyDown(i)}
            {...slot(
              'cell',
              cx(
                fieldBox({ status, disabled, variant, rounded: 'rounded-md' }),
                BOX[size] ?? BOX.middle,
                // boxes narrow (keeping their height) when the row is wider than the space, e.g. 8 boxes on a phone
                'min-w-0',
                'text-center font-semibold tabular-nums outline-none',
                // with a status the box keeps its status line and ring on focus (from fieldBox)
                status ? 'caret-current' : 'caret-primary focus:border-primary focus:ring-2 focus:ring-primary/20',
                c && variant === 'outlined' && !status && 'border-ink/25 dark:border-ink-dark/30'
              )
            )}
          />
          {i < length - 1 && sepAt(i) != null && sepAt(i) !== false && (
            <span aria-hidden="true" {...slot('separator', 'text-ink/65 select-none dark:text-ink-dark/65')}>
              {sepAt(i)}
            </span>
          )}
        </Fragment>
      ))}
      {statusIcon && (
        <span
          {...slot(
            'status',
            cx('inline-flex shrink-0 items-center [&>svg]:size-4', status === 'warning' ? 'text-amber-700 dark:text-warning' : 'text-danger')
          )}
        >
          {status === 'warning' ? <TriangleAlert aria-hidden="true" /> : <CircleAlert aria-hidden="true" />}
          <span id={statusId} className="sr-only">
            {status === 'warning' ? locale.warning : locale.error}
          </span>
        </span>
      )}
    </div>
  );
}
