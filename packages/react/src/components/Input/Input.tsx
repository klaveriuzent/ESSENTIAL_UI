import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { CircleAlert, CircleX, Eye, EyeOff, Loader2, Search as SearchIcon, TriangleAlert } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { fakeEvent, innerInput, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { INPUT_PARTS, autoSizeHeight, inputAddon, inputBox, inputGroup, inputStatusIcon, searchButton, textareaLook } from '@klaveriuzent/essential-ui-core/recipes/input.js';
import { COUNT_ANNOUNCE_DELAY, charCount, countNearLimit, describedBy, showStatusIcon } from '@klaveriuzent/essential-ui-core/Input/count.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import InputOTP from '../InputOTP/InputOTP.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ComponentSize, FieldChangeEvent, FieldStatus, FieldVariant } from '../Form/context.ts';
export type { FieldChangeEvent };
import type { ChangeEvent, InputHTMLAttributes, KeyboardEvent, MouseEvent, ReactNode, Ref, SyntheticEvent, TextareaHTMLAttributes } from 'react';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert, CircleX, Eye, EyeOff, Loader2, Search: SearchIcon, TriangleAlert };

/** Parts of an Input (classNames / styles keys; data-slot="input-<part>"). */
export type InputPart = 'root' | 'box' | 'input' | 'prefix' | 'suffix' | 'clear' | 'count' | 'status' | 'addon-before' | 'addon-after';

/** What Input's onChange receives: the native event, or { target: { value, name } } from the clear button. */
export type InputChangeEvent = ChangeEvent<HTMLInputElement> | FieldChangeEvent<string>;

/** The settings every field shares (Form / ConfigProvider fill in what is not set). */
export interface FieldBaseProps {
  /** Field size. Default from Form, ConfigProvider, else 'middle' */
  size?: ComponentSize;
  /** Validation status */
  status?: FieldStatus;
  /** Disables the field */
  disabled?: boolean;
  /** Field look. Default from Form, ConfigProvider, else 'outlined' */
  variant?: FieldVariant;
}

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'prefix' | 'value' | 'defaultValue' | 'onChange' | 'className' | 'style' | 'disabled'>,
    FieldBaseProps,
    PartProps<InputPart> {
  /** Value (controlled); null counts as empty */
  value?: string | null;
  /** Starting value (uncontrolled). @default '' */
  defaultValue?: string;
  /** On change: e.target.value */
  onChange?: (e: InputChangeEvent) => void;
  /** Enter pressed */
  onPressEnter?: (e: KeyboardEvent<HTMLInputElement>) => void;
  /** Content inside the box, before the text */
  prefix?: ReactNode;
  /** Content inside the box, after the text */
  suffix?: ReactNode;
  /** Content outside the box, on the left */
  addonBefore?: ReactNode;
  /** Content outside the box, on the right */
  addonAfter?: ReactNode;
  /** A clear button while there is text; clearIcon replaces its icon. @default false */
  allowClear?: boolean | { clearIcon?: ReactNode };
  /** Show the character count. @default false */
  showCount?: boolean;
  /** Button texts */
  locale?: ComponentLocaleProp<'Input'>;
  /** The native <input> (React 19 passes ref as a prop; it reaches the input with the other attributes) */
  ref?: Ref<HTMLInputElement>;
}

const DEFAULT_LOCALE = {
  clear: 'Clear',
  search: 'Search',
  searching: 'Searching…',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  error: 'Error',
  warning: 'Warning',
  count: (n: number, max?: number) => (max ? `${n} of ${max} characters` : `${n} ${n === 1 ? 'character' : 'characters'}`),
  remaining: (n: number) => (n <= 0 ? 'Character limit reached' : `${n} ${n === 1 ? 'character' : 'characters'} left`),
};
type InputTexts = ComponentLocale<'Input'>;

/**
 * Screen reader text for a character count: the characters left, announced (politely) once typing
 * pauses near maxLength. Only changes after the first render count, so a prefilled field stays quiet.
 * With showCount the count is near the limit; without it, only reaching the limit (maxLength cuts
 * the typing off without a word otherwise).
 */
function useCountAnnouncement(text: string, count: number, maxLength: number | undefined, showCount: boolean, locale: InputTexts): string {
  const [message, setMessage] = useState('');
  const seen = useRef(text);
  const remaining = useRef(locale.remaining);
  remaining.current = locale.remaining;
  useEffect(() => {
    if (seen.current === text) return undefined;
    seen.current = text;
    const max = maxLength && maxLength > 0 ? maxLength : 0;
    const due = max > 0 && (showCount ? countNearLimit(count, max) : count >= max);
    if (!due) {
      setMessage('');
      return undefined;
    }
    const timer = setTimeout(() => setMessage(remaining.current(max - count)), COUNT_ANNOUNCE_DELAY);
    return () => clearTimeout(timer);
  }, [text, count, maxLength, showCount]);
  return message;
}

/**
 * Text input.
 * onChange receives the native event: e.target.value.
 * Other props (name, placeholder, autoComplete, aria-*, onBlur, ...) reach the native <input>.
 * @param {boolean|{ clearIcon }} allowClear  a clear button while there is text; clearIcon replaces its icon
 * @param {object} classNames / styles   class / style per part: root, box, input, prefix, suffix, clear, count,
 *                                       addon-before, addon-after (parts carry data-slot="input-<part>").
 *                                       Without addons the bordered box is the root itself, so `box` and
 *                                       `root` land on the same element.
 * Defaults for every Input can come from <ConfigProvider components={{ Input: {...} }}>; size / disabled /
 * variant: the field's own prop > Form > that preset > ConfigProvider componentSize / componentDisabled / variant.
 */
export default function Input(props: InputProps) {
  const {
    locale: localeProp,
    value: valueProp,
    defaultValue = '',
    onChange,
    onPressEnter,
    onKeyDown,
    size: _size, // resolved below, so a preset size sits under the Form size
    status: statusProp,
    disabled: _disabled,
    id: idProp,
    prefix,
    suffix,
    addonBefore,
    addonAfter,
    allowClear = false,
    maxLength,
    showCount = false,
    type = 'text',
    variant: _variant,
    className,
    style,
    classNames,
    styles,
    'aria-describedby': ariaDescribedBy,
    ...rest // reaches the native <input>
  } = useComponentProps('Input', props);
  const { CircleAlert, CircleX, TriangleAlert } = useIcons(ICONS);
  const locale = useComponentLocale('Input', DEFAULT_LOCALE, localeProp);
  const preset = useFieldPreset('Input');
  const { size, disabled, status, id, variant } = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
  const [value, setValue] = useControlled(valueProp, defaultValue);
  const text = value ?? '';
  const slot = slots('input', { className, style, classNames, styles });
  const hasAddon = !!(addonBefore || addonAfter);
  const baseId = useId();
  const countId = `${baseId}-count`;
  const statusId = `${baseId}-status`;
  const count = charCount(text, maxLength);
  const announcement = useCountAnnouncement(text, count, maxLength, showCount, locale);
  // a status set on the field itself (not a Form.Item's) with no linked message: an icon and a word
  // for screen readers, so the status is not told by color alone
  const statusIcon = showStatusIcon(status, statusProp == null || !!ariaDescribedBy);

  const change = (e: ChangeEvent<HTMLInputElement>) => {
    setValue(e.target.value);
    onChange?.(e);
  };
  const clear = (e: MouseEvent<HTMLButtonElement>) => {
    // the button disappears with the text: keep the keyboard in the field
    e.currentTarget.parentElement?.querySelector('input')?.focus();
    setValue('');
    onChange?.(fakeEvent('', rest.name));
  };

  const boxBase = inputBox({ size, status, disabled, variant, addonBefore: !!addonBefore, addonAfter: !!addonAfter });
  // without addons the box is the outer element, so it takes className / style and classNames.root too
  // between addons the box may narrow below its input's own width, so a narrow screen keeps the addons in view
  const boxProps = hasAddon ? slot('box', `${boxBase} min-w-0`) : slot('root', slot.cls('box', boxBase), slot.sty('box'));

  const box = (
    <span {...boxProps}>
      {prefix && <span {...slot('prefix', INPUT_PARTS.icon)}>{prefix}</span>}
      <input
        id={id}
        type={type}
        value={text}
        disabled={disabled}
        maxLength={maxLength}
        aria-invalid={status === 'error' || undefined}
        aria-describedby={describedBy(ariaDescribedBy, showCount && countId, statusIcon && statusId)}
        onChange={change}
        onKeyDown={(e) => {
          // not the Enter that confirms a word of an input method (Japanese, Chinese, ...)
          if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) onPressEnter?.(e);
          onKeyDown?.(e);
        }}
        {...slot('input', cx(innerInput, type === 'search' && INPUT_PARTS.searchInput))}
        {...rest}
      />
      {/* no clear button on a read-only field: it would change what cannot be edited */}
      {allowClear && text !== '' && !disabled && !rest.readOnly && (
        <button type="button" aria-label={locale.clear} onClick={clear} {...slot('clear', INPUT_PARTS.clear)}>
          {(typeof allowClear === 'object' && allowClear.clearIcon) || <CircleX />}
        </button>
      )}
      {showCount && (
        <span {...slot('count', INPUT_PARTS.count)} aria-hidden="true">
          {count}
          {maxLength ? ` / ${maxLength}` : ''}
        </span>
      )}
      {showCount && (
        <span id={countId} className={INPUT_PARTS.srOnly}>
          {locale.count(count, maxLength)}
        </span>
      )}
      {maxLength ? (
        <span role="status" className={INPUT_PARTS.srOnly}>
          {announcement}
        </span>
      ) : null}
      {statusIcon && (
        <span {...slot('status', inputStatusIcon(status))}>
          {status === 'warning' ? <TriangleAlert aria-hidden="true" /> : <CircleAlert aria-hidden="true" />}
          <span id={statusId} className={INPUT_PARTS.srOnly}>
            {status === 'warning' ? locale.warning : locale.error}
          </span>
        </span>
      )}
      {suffix && <span {...slot('suffix', INPUT_PARTS.icon)}>{suffix}</span>}
    </span>
  );

  if (!hasAddon) return box;
  return (
    <div {...slot('root', inputGroup(size))}>
      {addonBefore && <span {...slot('addon-before', inputAddon('before', size))}>{addonBefore}</span>}
      {box}
      {addonAfter && <span {...slot('addon-after', inputAddon('after', size))}>{addonAfter}</span>}
    </div>
  );
}

/**
 * Password input with a show/hide toggle.
 * @param {boolean} visibilityToggle      show the toggle button (default true)
 * @param {(visible) => ReactNode} iconRender  icon of the toggle; default: eye-off while shown, eye while hidden
 * @param {object} classNames / styles    the Input parts plus toggle (data-slot="input-toggle")
 * Preset key: <ConfigProvider components={{ 'Input.Password': {...} }}> (on top of the Input preset).
 */
export interface InputPasswordProps extends Omit<InputProps, 'type' | 'classNames' | 'styles'>, Pick<PartProps<InputPart | 'toggle'>, 'classNames' | 'styles'> {
  /** Show the toggle button. @default true */
  visibilityToggle?: boolean;
  /** Icon of the toggle; default: eye-off while shown, eye while hidden */
  iconRender?: (visible: boolean) => ReactNode;
}

function Password(props: InputPasswordProps) {
  const { visibilityToggle = true, iconRender, locale: localeProp, classNames, styles, ...inputProps } = useComponentProps('Input.Password', props);
  const { Eye, EyeOff } = useIcons(ICONS);
  const locale = useComponentLocale('Input', DEFAULT_LOCALE, localeProp);
  const preset = useFieldPreset('Input', 'Input.Password');
  const { size, disabled, variant } = useFieldProps({ size: props.size, disabled: props.disabled, variant: props.variant, preset });
  const [visible, setVisible] = useState(false);
  const slot = slots('input', { classNames, styles });
  return (
    <Input
      {...inputProps}
      locale={localeProp}
      classNames={classNames}
      styles={styles}
      size={size}
      disabled={disabled}
      variant={variant}
      type={visible ? 'text' : 'password'}
      suffix={
        visibilityToggle ? (
          // the toggle comes after the app's own suffix instead of replacing it
          <span className={INPUT_PARTS.toggleGroup}>
            {inputProps.suffix}
            <button
              type="button"
              aria-label={visible ? locale.hidePassword : locale.showPassword}
              onClick={() => setVisible((v) => !v)}
              {...slot('toggle', INPUT_PARTS.toggle)}
            >
              {iconRender ? iconRender(visible) : visible ? <EyeOff /> : <Eye />}
            </button>
          </span>
        ) : (
          inputProps.suffix
        )
      }
    />
  );
}

/**
 * Multi-line input. autoSize grows with the content; { minRows, maxRows } limits it.
 * Other props (name, placeholder, aria-*, onBlur, ...) reach the native <textarea>.
 * @param {object} classNames / styles   class / style per part: root, textarea, count
 *                                       (parts carry data-slot="textarea-<part>", the root data-slot="textarea")
 * Preset key: <ConfigProvider components={{ 'Input.TextArea': {...} }}>.
 */
/** Parts of a TextArea (data-slot="textarea-<part>"). */
export type TextAreaPart = 'root' | 'textarea' | 'count' | 'status';

export interface TextAreaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'defaultValue' | 'onChange' | 'className' | 'style' | 'disabled'>,
    FieldBaseProps,
    PartProps<TextAreaPart> {
  /** Value (controlled); null counts as empty */
  value?: string | null;
  /** Starting value (uncontrolled). @default '' */
  defaultValue?: string;
  /** On change: e.target.value */
  onChange?: (e: ChangeEvent<HTMLTextAreaElement>) => void;
  /** Visible lines. @default 4 */
  rows?: number;
  /** Grow with the content; { minRows, maxRows } limits it. @default false */
  autoSize?: boolean | { minRows?: number; maxRows?: number };
  /** Show the character count. @default false */
  showCount?: boolean;
  /** Texts read by screen readers (count, status) */
  locale?: ComponentLocaleProp<'Input'>;
}

/** @deprecated The earlier name of TextAreaProps. */
export type InputTextAreaProps = TextAreaProps;

function TextArea(props: TextAreaProps) {
  const {
    value: valueProp,
    defaultValue = '',
    onChange,
    rows = 4,
    autoSize = false,
    showCount = false,
    maxLength,
    size: _size,
    status: statusProp,
    disabled: _disabled,
    id: idProp,
    variant: _variant,
    className,
    style,
    classNames,
    styles,
    locale: localeProp,
    'aria-describedby': ariaDescribedBy,
    ...rest // reaches the native <textarea>
  } = useComponentProps('Input.TextArea', props);
  const { CircleAlert, TriangleAlert } = useIcons(ICONS);
  const locale = useComponentLocale('Input', DEFAULT_LOCALE, localeProp);
  const preset = useFieldPreset('Input.TextArea');
  const { size, disabled, status, id, variant } = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
  const [value, setValue] = useControlled(valueProp, defaultValue);
  const ref = useRef<HTMLTextAreaElement>(null);
  const text = value ?? '';
  const rowLimits = typeof autoSize === 'object' ? autoSize : undefined;
  const minRows = rowLimits?.minRows;
  const maxRows = rowLimits?.maxRows;
  const slot = slots('textarea', { className, style, classNames, styles });
  const baseId = useId();
  const countId = `${baseId}-count`;
  const statusId = `${baseId}-status`;
  const count = charCount(text, maxLength);
  const announcement = useCountAnnouncement(text, count, maxLength, showCount, locale);
  const statusIcon = showStatusIcon(status, statusProp == null || !!ariaDescribedBy);

  // Height = content height, capped at maxRows (then it scrolls). minRows works through rows=.
  const resize = useCallback(() => {
    const el = ref.current;
    if (!autoSize || !el) return;
    el.style.height = 'auto';
    const { height, overflowY } = autoSizeHeight(el, maxRows);
    el.style.height = `${height}px`;
    el.style.overflowY = overflowY;
  }, [autoSize, maxRows]);

  useLayoutEffect(resize, [text, resize]);

  // Lines re-wrap when the width changes, and a textarea mounted while hidden (closed tab or panel)
  // measured 0: both show up as a width change.
  useEffect(() => {
    const el = ref.current;
    if (!autoSize || !el) return undefined;
    let width = el.offsetWidth;
    const ro = new ResizeObserver(() => {
      if (el.offsetWidth === width) return;
      width = el.offsetWidth;
      resize();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [autoSize, resize]);

  return (
    <div {...slot('root', INPUT_PARTS.textareaRoot)}>
      <textarea
        ref={ref}
        id={id}
        rows={minRows ?? rows}
        value={text}
        disabled={disabled}
        maxLength={maxLength}
        aria-invalid={status === 'error' || undefined}
        aria-describedby={describedBy(ariaDescribedBy, showCount && countId, statusIcon && statusId)}
        onChange={(e) => {
          setValue(e.target.value);
          onChange?.(e);
        }}
        {...slot('textarea', textareaLook({ size, status, disabled, variant, autoSize: !!autoSize, statusIcon }))}
        {...rest}
      />
      {statusIcon && (
        <span {...slot('status', inputStatusIcon(status, true))}>
          {status === 'warning' ? <TriangleAlert aria-hidden="true" /> : <CircleAlert aria-hidden="true" />}
          <span id={statusId} className={INPUT_PARTS.srOnly}>
            {status === 'warning' ? locale.warning : locale.error}
          </span>
        </span>
      )}
      {showCount && (
        <div {...slot('count', INPUT_PARTS.textareaCount)} aria-hidden="true">
          {count}
          {maxLength ? ` / ${maxLength}` : ''}
        </div>
      )}
      {showCount && (
        <span id={countId} className={INPUT_PARTS.srOnly}>
          {locale.count(count, maxLength)}
        </span>
      )}
      {maxLength ? (
        <span role="status" className={INPUT_PARTS.srOnly}>
          {announcement}
        </span>
      ) : null}
    </div>
  );
}

/**
 * Input with a search button. enterButton = true or custom content shows a primary button.
 * @param {object} classNames / styles   the Input parts plus search (the button, data-slot="input-search")
 * Preset key: <ConfigProvider components={{ 'Input.Search': {...} }}> (on top of the Input preset).
 */
export interface InputSearchProps extends Omit<InputProps, 'classNames' | 'styles' | 'onPressEnter' | 'suffix' | 'addonAfter'>, Pick<PartProps<InputPart | 'search'>, 'classNames' | 'styles'> {
  /** Search clicked or Enter pressed: the text and the event */
  onSearch?: (value: string, event: SyntheticEvent) => void;
  /** true or custom content: a primary button after the box instead of the icon. @default false */
  enterButton?: boolean | ReactNode;
  /** Spinner on the search button; while it shows, Enter and the button do not search again. @default false */
  loading?: boolean;
}

function Search(props: InputSearchProps) {
  const { locale: localeProp, onSearch, enterButton = false, loading = false, classNames, styles, ...inputProps } = useComponentProps('Input.Search', props);
  const { Loader2, Search: SearchIcon } = useIcons(ICONS);
  const locale = useComponentLocale('Input', DEFAULT_LOCALE, localeProp);
  const preset = useFieldPreset('Input', 'Input.Search');
  const { size, disabled, variant } = useFieldProps({ size: props.size, disabled: props.disabled, variant: props.variant, preset });
  const [value, setValue] = useControlled(inputProps.value, inputProps.defaultValue ?? '');
  // a search still running is not started again (Enter held down, a double click)
  const search = (e: SyntheticEvent) => {
    if (!loading) onSearch?.(value ?? '', e);
  };
  const icon = loading ? <Loader2 className={INPUT_PARTS.spinner} /> : <SearchIcon />;
  // an icon-only button is named by the locale; one with its own content is named by that content
  const iconLabel = loading ? locale.searching : locale.search;
  const slot = slots('input', { classNames, styles });

  return (
    <Input
      type="search"
      enterKeyHint="search"
      {...inputProps}
      locale={localeProp}
      classNames={classNames}
      styles={styles}
      size={size}
      disabled={disabled}
      variant={variant}
      value={value ?? ''}
      onChange={(e) => {
        setValue(e.target.value);
        inputProps.onChange?.(e);
      }}
      onPressEnter={search}
      suffix={
        !enterButton && (
          <button type="button" aria-label={iconLabel} aria-busy={loading || undefined} disabled={disabled} onClick={search} {...slot('search', INPUT_PARTS.searchIcon)}>
            {icon}
          </button>
        )
      }
      addonAfter={
        enterButton && (
          <button
            type="button"
            aria-label={enterButton === true ? iconLabel : undefined}
            aria-busy={loading || undefined}
            disabled={disabled}
            onClick={search}
            {...slot('search', searchButton({ disabled, size }))}
          >
            {enterButton === true ? icon : <>{loading && icon}{enterButton}</>}
          </button>
        )
      }
    />
  );
}

Input.Password = Password;
Input.TextArea = TextArea;
Input.Search = Search;
Input.OTP = InputOTP;
