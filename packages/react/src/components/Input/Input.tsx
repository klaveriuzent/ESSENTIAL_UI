import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CircleX, Eye, EyeOff, Loader2, Search as SearchIcon } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { fakeEvent, innerInput, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { INPUT_PARTS, autoSizeHeight, inputAddon, inputBox, inputGroup, searchButton, textareaLook } from '@klaveriuzent/essential-ui-core/recipes/input.js';
import InputOTP from '../InputOTP/InputOTP.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ComponentSize, FieldChangeEvent, FieldStatus, FieldVariant } from '../Form/context.ts';
export type { FieldChangeEvent };
import type { ChangeEvent, InputHTMLAttributes, KeyboardEvent, MouseEvent, ReactNode, Ref, SyntheticEvent, TextareaHTMLAttributes } from 'react';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleX, Eye, EyeOff, Loader2, Search: SearchIcon };

/** Parts of an Input (classNames / styles keys; data-slot="input-<part>"). */
export type InputPart = 'root' | 'box' | 'input' | 'prefix' | 'suffix' | 'clear' | 'count' | 'addon-before' | 'addon-after';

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

const DEFAULT_LOCALE = { clear: 'Clear', search: 'Search', showPassword: 'Show password', hidePassword: 'Hide password' };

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
    ...rest // reaches the native <input>
  } = useComponentProps('Input', props);
  const { CircleX } = useIcons(ICONS);
  const locale = useComponentLocale('Input', DEFAULT_LOCALE, localeProp);
  const preset = useFieldPreset('Input');
  const { size, disabled, status, id, variant } = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
  const [value, setValue] = useControlled(valueProp, defaultValue);
  const text = value ?? '';
  const slot = slots('input', { className, style, classNames, styles });
  const hasAddon = !!(addonBefore || addonAfter);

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
        onChange={change}
        onKeyDown={(e) => {
          // not the Enter that confirms a word of an input method (Japanese, Chinese, ...)
          if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) onPressEnter?.(e);
          onKeyDown?.(e);
        }}
        {...slot('input', innerInput)}
        {...rest}
      />
      {allowClear && text !== '' && !disabled && (
        <button type="button" aria-label={locale.clear} onClick={clear} {...slot('clear', INPUT_PARTS.clear)}>
          {(typeof allowClear === 'object' && allowClear.clearIcon) || <CircleX />}
        </button>
      )}
      {showCount && (
        <span {...slot('count', INPUT_PARTS.count)}>
          {String(text).length}
          {maxLength ? ` / ${maxLength}` : ''}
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
export type TextAreaPart = 'root' | 'textarea' | 'count';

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
    ...rest // reaches the native <textarea>
  } = useComponentProps('Input.TextArea', props);
  const preset = useFieldPreset('Input.TextArea');
  const { size, disabled, status, id, variant } = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
  const [value, setValue] = useControlled(valueProp, defaultValue);
  const ref = useRef<HTMLTextAreaElement>(null);
  const text = value ?? '';
  const rowLimits = typeof autoSize === 'object' ? autoSize : undefined;
  const minRows = rowLimits?.minRows;
  const maxRows = rowLimits?.maxRows;
  const slot = slots('textarea', { className, style, classNames, styles });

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
        onChange={(e) => {
          setValue(e.target.value);
          onChange?.(e);
        }}
        {...slot('textarea', textareaLook({ size, status, disabled, variant, autoSize: !!autoSize }))}
        {...rest}
      />
      {showCount && (
        <div {...slot('count', INPUT_PARTS.textareaCount)}>
          {String(text).length}
          {maxLength ? ` / ${maxLength}` : ''}
        </div>
      )}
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
  /** Spinner on the search button. @default false */
  loading?: boolean;
}

function Search(props: InputSearchProps) {
  const { locale: localeProp, onSearch, enterButton = false, loading = false, classNames, styles, ...inputProps } = useComponentProps('Input.Search', props);
  const { Loader2, Search: SearchIcon } = useIcons(ICONS);
  const locale = useComponentLocale('Input', DEFAULT_LOCALE, localeProp);
  const preset = useFieldPreset('Input', 'Input.Search');
  const { size, disabled, variant } = useFieldProps({ size: props.size, disabled: props.disabled, variant: props.variant, preset });
  const [value, setValue] = useControlled(inputProps.value, inputProps.defaultValue ?? '');
  const search = (e: SyntheticEvent) => onSearch?.(value ?? '', e);
  const icon = loading ? <Loader2 className={INPUT_PARTS.spinner} /> : <SearchIcon />;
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
      value={value ?? ''}
      onChange={(e) => {
        setValue(e.target.value);
        inputProps.onChange?.(e);
      }}
      onPressEnter={search}
      suffix={
        !enterButton && (
          <button type="button" aria-label={locale.search} disabled={disabled} onClick={search} {...slot('search', INPUT_PARTS.searchIcon)}>
            {icon}
          </button>
        )
      }
      addonAfter={
        enterButton && (
          <button
            type="button"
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
