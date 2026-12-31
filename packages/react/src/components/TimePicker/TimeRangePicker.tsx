import { useId, useRef, useState } from 'react';
import { Clock } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { FIELD_SIZES, fieldBox, nameProps, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { formatTime, parseValue } from '@klaveriuzent/essential-ui-core/TimePicker/time.js';
import TimeInput from './TimeInput.tsx';
import { ClearButton, TIME_MESSAGE, clockClass, withPopup } from './shared.tsx';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import type { FieldBaseProps } from '../Input/Input.tsx';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { DisabledTimeRules } from '@klaveriuzent/essential-ui-core/TimePicker/time.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Clock };

/**
 * English texts of TimePicker and TimeRangePicker (both read locale.TimePicker of ConfigProvider, then
 * their locale prop). Kept here, next to a useComponentLocale call, so the locale tooling finds it.
 */
export const DEFAULT_LOCALE = {
  placeholder: 'Select time',
  startPlaceholder: 'Start time',
  endPlaceholder: 'End time',
  selectTime: 'Select time',
  hour: 'Hour',
  minute: 'Min',
  second: 'Sec',
  period: 'AM/PM',
  am: 'AM',
  pm: 'PM',
  now: 'Now',
  ok: 'OK',
  clear: 'Clear',
  /** Between hours and minutes in the field: ':' or '.' (both can be typed; values keep ':') */
  separator: ':',
  invalid: (text: string) => `${text} is not a valid time. Example: 08:30.`,
  minTime: (time: string) => `Earliest time: ${time}.`,
  maxTime: (time: string) => `Latest time: ${time}.`,
  unavailable: (time: string) => `${time} cannot be picked.`,
};

/** The time options TimePicker and TimeRangePicker share. */
export interface TimePickerBaseProps extends FieldBaseProps {
  /** Adds a seconds column. @default false */
  showSeconds?: boolean;
  /** 12-hour text with an AM/PM column; the value stays 24-hour. @default false */
  use12Hours?: boolean;
  /** Spacing of the hour options; typed times round to the nearest step. @default 1 */
  hourStep?: number;
  /** Spacing of the minute options, e.g. minuteStep={15}; typed times round to the nearest step. @default 1 */
  minuteStep?: number;
  /** Spacing of the second options; typed times round to the nearest step. @default 1 */
  secondStep?: number;
  /** Earliest selectable time (inclusive), 'HH:mm' */
  min?: string;
  /** Latest selectable time (inclusive), 'HH:mm' */
  max?: string;
  /** Hours, minutes, or seconds that cannot be picked, e.g. a break */
  disabledTime?: () => DisabledTimeRules | null | undefined;
  /** Clear button. @default true */
  allowClear?: boolean;
  /** Shows the value; no panel, no clearing. @default false */
  readOnly?: boolean;
  /** Texts: placeholder, startPlaceholder, endPlaceholder, selectTime (panel name), hour, minute, second, period, am, pm, now, ok, clear */
  locale?: ComponentLocaleProp<'TimePicker'>;
  /** Extra content in the panel above the Now / OK buttons, e.g. working hours */
  renderExtraFooter?: () => ReactNode;
  /** Same as classNames.popup / styles.popup */
  popupClassName?: string;
  /** Same as classNames.popup / styles.popup */
  popupStyle?: CSSProperties;
  /** Id of the (start) input; Form.Item gives one */
  id?: string;
}

/** A time range: [start, end] as 'HH:mm' strings (either may be null). */
export type TimeRangeValue = [string | null, string | null];

/** Parts of a TimeRangePicker (data-slot="time-range-picker-<part>"). */
export type TimeRangePickerPart =
  | 'root'
  | 'input'
  | 'separator'
  | 'suffix'
  | 'clear'
  | 'popup'
  | 'columns'
  | 'column'
  | 'column-title'
  | 'cell'
  | 'extra'
  | 'footer'
  | 'now'
  | 'ok'
  | 'message';

export interface TimePickerRangePickerProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, 'defaultValue' | 'onChange' | 'placeholder' | 'className' | 'style' | 'id'>,
    TimePickerBaseProps,
    PartProps<TimeRangePickerPart> {
  /** Start and end time; a part not filled in is null, both empty = null */
  value?: TimeRangeValue | null;
  /** Start and end time; a part not filled in is null, both empty = null. @default null */
  defaultValue?: TimeRangeValue | null;
  /** Receives the range, or null when cleared; timeStrings = the texts shown in the inputs */
  onChange?: (value: TimeRangeValue | null, timeStrings: [string, string]) => void;
  /** End must be after start: the end column only offers later times, and a start past the end clears the end. @default true */
  order?: boolean;
  /** Empty texts of both inputs. @default ['Start time', 'End time'] */
  placeholder?: [string, string];
  /** Name of the group; inside Form.Item the label names it */
  'aria-label'?: string;
  /** Name of the group; inside Form.Item the label names it */
  'aria-labelledby'?: string;
}

/** [start, end] with nulls -> the value: null when both are empty. */

const pack = (start: string | null | undefined, end: string | null | undefined): TimeRangeValue | null => (start || end ? [start ?? null, end ?? null] : null);

/**
 * Start and end time in one field (TimePicker.RangePicker), e.g. a meeting or a shift.
 * The value is [start, end] as 'HH:mm' strings (either may be null), or null when both are empty.
 * With `order` (the default) the end column only offers times after the start, and picking a start at
 * or after the end clears the end.
 *
 * Takes the TimePicker props (showSeconds, use12Hours, steps, min / max, disabledTime, size, status,
 * variant, disabled, readOnly, allowClear, locale) plus:
 * @param {[string|null, string|null]|null} value / defaultValue
 * @param {(value: [string|null, string|null]|null, timeStrings: [string, string]) => void} onChange
 * @param {boolean} order              end must be after start (default true)
 * @param {[string, string]} placeholder
 * @param {object} classNames / styles   class / style per part: root, input (both), separator, suffix, clear, and the
 *                                       popup parts of TimePicker (data-slot="time-range-picker-<part>")
 * Other props (data-*, ...) reach the outer element. Preset key:
 * <ConfigProvider components={{ 'TimePicker.RangePicker': {...} }}>; size / disabled / variant of the
 * TimePicker preset apply too.
 */
export default function TimeRangePicker(props: TimePickerRangePickerProps) {
  const {
    value: valueProp,
    defaultValue = null,
    onChange,
    order = true,
    showSeconds = false,
    use12Hours = false,
    hourStep = 1,
    minuteStep = 1,
    secondStep = 1,
    min,
    max,
    disabledTime,
    allowClear = true,
    readOnly = false,
    placeholder,
    renderExtraFooter,
    popupClassName,
    popupStyle,
    size: _size, // resolved below, so a preset size sits under the Form size
    status: statusProp,
    disabled: _disabled,
    id: idProp,
    variant: _variant,
    className,
    style,
    classNames,
    styles,
    locale,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    ...rest
  } = useComponentProps('TimePicker.RangePicker', props);
  const slot = slots('time-range-picker', { className, style, ...withPopup(classNames, styles, popupClassName, popupStyle) });
  const { Clock } = useIcons(ICONS);
  const preset = useFieldPreset('TimePicker', 'TimePicker.RangePicker');
  const { size, status, disabled, variant, id, labelId } = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
  const [value, setValue] = useControlled<TimeRangeValue | null>(valueProp, defaultValue);
  const texts = useComponentLocale('TimePicker', DEFAULT_LOCALE, locale);
  const s = FIELD_SIZES[size];
  const boxRef = useRef<HTMLSpanElement>(null);
  const startRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<[string | null, string | null]>([null, null]);
  const errorId = `${useId()}-error`;
  const error = errors[0] ?? errors[1];
  const [start, end] = value ?? [null, null];
  const startSec = parseValue(start ?? '');

  const fmt = { showSeconds, use12Hours, am: texts.am, pm: texts.pm };
  const text = (v: string | null) => (v ? formatTime(parseValue(v), fmt) : '');
  const emit = (next: TimeRangeValue | null) => {
    setValue(next);
    onChange?.(next, next ? [text(next[0]), text(next[1])] : ['', '']);
  };

  const changeStart = (v: string | null) => {
    const sec = parseValue(v ?? '');
    const endSec = parseValue(end ?? '');
    const keepEnd = !order || sec === null || endSec === null || endSec > sec;
    emit(pack(v, keepEnd ? end : null));
    // a start was picked and the end is empty: continue there
    if (v && (!keepEnd || !end)) setTimeout(() => endRef.current?.focus(), 0);
  };
  const changeEnd = (v: string | null) => emit(pack(start, v));

  const shared = { showSeconds, use12Hours, hourStep, minuteStep, secondStep, min, max, disabledTime, texts, disabled, readOnly, slot, renderExtraFooter };
  const invalid = status === 'error' || undefined;
  const setError = (which: 0 | 1) => (message: string | null) => setErrors((old) => (old[which] === message ? old : which === 0 ? [message, old[1]] : [old[0], message]));
  const clearable = allowClear && (start || end) && !disabled && !readOnly;

  return (
    <>
    <span
      ref={boxRef}
      role="group"
      {...nameProps(ariaLabel, ariaLabelledby, labelId)}
      {...rest}
      {...slot('root', cx('group/field flex w-full cursor-text items-center gap-2', s.h, s.px, s.text, fieldBox({ status: error ? 'error' : status, disabled, variant, rounded: 'rounded-md' })))}
    >
      <TimeInput
        {...shared}
        value={start}
        onCommit={changeStart}
        id={id}
        inputRef={startRef}
        className="w-0"
        placeholder={placeholder?.[0] ?? texts.startPlaceholder}
        inputProps={{ 'aria-label': texts.startPlaceholder, 'aria-invalid': invalid }}
        onError={setError(0)}
        errorId={errorId}
      />
      <span aria-hidden="true" {...slot('separator', 'shrink-0 text-ink/65 dark:text-ink-dark/65')}>
        &ndash;
      </span>
      <TimeInput
        {...shared}
        value={end}
        onCommit={changeEnd}
        id={id ? `${id}-end` : undefined}
        inputRef={endRef}
        className="w-0"
        filter={order && startSec !== null ? (sec) => sec > startSec : undefined}
        placeholder={placeholder?.[1] ?? texts.endPlaceholder}
        inputProps={{ 'aria-label': texts.endPlaceholder, 'aria-invalid': invalid }}
        onError={setError(1)}
        errorId={errorId}
      />
      <Clock aria-hidden="true" {...slot('suffix', clockClass(clearable))} />
      {clearable && (
        <ClearButton
          slot={slot}
          label={texts.clear}
          onClick={(e) => {
            e.stopPropagation();
            emit(null);
            startRef.current?.focus();
          }}
        />
      )}
    </span>
    {error && (
      <span id={errorId} role="alert" {...slot('message', TIME_MESSAGE)}>
        {error}
      </span>
    )}
    </>
  );
}
