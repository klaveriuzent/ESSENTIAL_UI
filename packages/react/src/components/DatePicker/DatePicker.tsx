import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CircleX } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { computePosition } from '@klaveriuzent/essential-ui-core/floating.js';
import { useEscapeLayer } from '../../lib/overlay.ts';
import { useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { DATE_PICKER_PARTS, dayCell, nativeInput, pickerNav as navButtonClass, pickerClear, pickerRoot, pickerSuffix, popupPlacement } from '@klaveriuzent/essential-ui-core/recipes/date-picker.js';
import { addDays, addMonths, monthGrid, parseISO, startOfToday, toISO } from '@klaveriuzent/essential-ui-core/DatePicker/dates.js';
import RangePicker from './RangePicker.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { CSSProperties, ChangeEvent, InputHTMLAttributes, KeyboardEvent, MouseEvent as ReactMouseEvent, ReactNode } from 'react';
import type { PartClassNames, PartProps, PartStyles, Slot } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { FieldProps } from '../Form/context.ts';
import type { FieldBaseProps } from '../Input/Input.tsx';
import type { IconComponent } from '../../lib/icons.tsx';
export type { DatePickerRangePickerProps, RangePickerCellInfo, RangePickerPart, RangePickerPreset, DateRangeValue } from './RangePicker.tsx';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CircleX };

const INPUT_TYPES: Record<DatePickerType, string> = { date: 'date', week: 'week', month: 'month', time: 'time' };

const DEFAULT_LOCALE = {
  placeholder: 'Select date',
  today: 'Today',
  clear: 'Clear',
  prevYear: 'Previous year',
  prevMonth: 'Previous month',
  nextMonth: 'Next month',
  nextYear: 'Next year',
  months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  weekdays: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
};

/** classNames / styles with the popupClassName / popupStyle aliases folded into the popup part. */
const withPopupAlias = (
  classNames: PartClassNames<DatePickerPart> | undefined,
  styles: PartStyles<DatePickerPart> | undefined,
  popupClassName: string | undefined,
  popupStyle: CSSProperties | undefined,
): { classNames: PartClassNames<DatePickerPart> | undefined; styles: PartStyles<DatePickerPart> | undefined } => ({
  classNames: popupClassName ? { ...classNames, popup: cx(popupClassName, classNames?.popup) } : classNames,
  styles: popupStyle ? { ...styles, popup: { ...popupStyle, ...styles?.popup } } : styles,
});

/** Picker type of a DatePicker. */
export type DatePickerType = 'date' | 'week' | 'month' | 'time';

/** Parts of a DatePicker (data-slot="date-picker-<part>"); week / month / time / showTime use only root, input and clear. */
export type DatePickerPart = 'root' | 'input' | 'suffix' | 'clear' | 'popup' | 'header' | 'body' | 'weekday' | 'cell' | 'extra' | 'footer';

/** What cellRender receives about a day of the calendar. */
export interface DatePickerCellInfo {
  date: Date;
  type: 'date';
  today: boolean;
  selected: boolean;
  disabled: boolean;
  /** The day belongs to the previous / next month */
  outside: boolean;
}

export interface DatePickerProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'size' | 'disabled' | 'min' | 'max' | 'placeholder' | 'className' | 'style'>,
    FieldBaseProps,
    PartProps<DatePickerPart> {
  /** String value matching the picker: 'YYYY-MM-DD', 'YYYY-MM', 'YYYY-Www', 'HH:mm' or 'YYYY-MM-DDTHH:mm' */
  value?: string | null;
  /** String value matching the picker. @default null */
  defaultValue?: string | null;
  /** Receives the string, or null when cleared; dateString = the same as text ('' when cleared) */
  onChange?: (value: string | null, dateString: string) => void;
  /** Picker type. @default 'date' */
  picker?: DatePickerType;
  /** Date + time (YYYY-MM-DDTHH:mm). @default false */
  showTime?: boolean;
  /** Earliest selectable value */
  min?: string;
  /** Latest selectable value */
  max?: string;
  /** Clear button. @default true */
  allowClear?: boolean;
  /** Text when empty. @default 'Select date' */
  placeholder?: string;
  /** Calendar panel texts: placeholder, today, months (12 names), weekdays (Sunday first), prevMonth/nextMonth/prevYear/nextYear */
  locale?: ComponentLocaleProp<'DatePicker'>;
  /** Content of each day in the calendar, e.g. a mark for holidays or deadlines. date is a 'YYYY-MM-DD' string */
  cellRender?: (date: string, info: DatePickerCellInfo) => ReactNode;
  /** Extra content under the calendar, e.g. a legend for the marks */
  renderExtraFooter?: () => ReactNode;
  /** Same as classNames.popup / styles.popup */
  popupClassName?: string;
  /** Same as classNames.popup / styles.popup */
  popupStyle?: CSSProperties;
}

/** What DatePicker hands to its native or calendar picker. */
interface InnerPickerProps extends FieldProps {
  value: string | null;
  change: (v: string) => void;
  min?: string;
  max?: string;
  allowClear: boolean;
  clearLabel: string;
  placeholder?: string;
  slot: Slot<DatePickerPart>;
  /** the props that reach the input */
  rest: InputHTMLAttributes<HTMLInputElement>;
}

/**
 * Date picker.
 * Values are plain strings:
 *   date 'YYYY-MM-DD', month 'YYYY-MM', week 'YYYY-Www', time 'HH:mm', showTime 'YYYY-MM-DDTHH:mm'.
 * picker="date" (the default) has its own calendar panel; the other pickers and showTime use the browser's input.
 *
 * @param {string|null} value
 * @param {string} defaultValue
 * @param {(value: string|null, dateString: string) => void} onChange
 * @param {'date'|'week'|'month'|'time'} picker
 * @param {boolean} showTime     date + time
 * @param {string} min           earliest selectable value
 * @param {string} max           latest selectable value
 * @param {boolean} allowClear
 * @param {object} locale        texts of the calendar panel (placeholder, today, months, weekdays, ...)
 * @param {(date: string, info: { date: Date, type: 'date', today, selected, disabled, outside }) => ReactNode} cellRender
 *                               content of a day cell (date is 'YYYY-MM-DD'), e.g. to mark holidays or deadlines
 * @param {() => ReactNode} renderExtraFooter   extra content at the bottom of the calendar panel
 * @param {string} popupClassName / {object} popupStyle   same as classNames.popup / styles.popup
 * @param {object} classNames / styles   class / style per part: root, input, suffix, clear, popup, header, body,
 *                               weekday, cell, extra, footer (parts carry data-slot="date-picker-<part>"); week / month /
 *                               time / showTime use only root, input and clear
 * Other props (aria-*, data-*, name, onBlur, ...) reach the input.
 * Defaults for every DatePicker can come from <ConfigProvider components={{ DatePicker: {...} }}>.
 */
function DatePicker(props: DatePickerProps) {
  const {
    value: valueProp,
    defaultValue = null,
    onChange,
    picker = 'date',
    showTime = false,
    min,
    max,
    allowClear = true,
    placeholder,
    size: _size, // resolved below, so a preset size sits under the Form size
    status: statusProp,
    disabled: _disabled,
    id: idProp,
    variant: _variant,
    className,
    style,
    classNames,
    styles,
    popupClassName,
    popupStyle,
    cellRender,
    renderExtraFooter,
    locale,
    ...rest
  } = useComponentProps('DatePicker', props);
  const slot = slots('date-picker', { className, style, ...withPopupAlias(classNames, styles, popupClassName, popupStyle) });
  // size / disabled / variant: own prop > Form > ConfigProvider preset (not the merged props, so a preset stays under the Form)
  const preset = useFieldPreset('DatePicker');
  const field = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
  const [value, setValue] = useControlled<string | null>(valueProp, defaultValue);
  const texts = useComponentLocale('DatePicker', DEFAULT_LOCALE, locale);

  const change = (v: string) => {
    const next = v === '' ? null : v;
    setValue(next);
    onChange?.(next, v);
  };

  const shared = { value, change, min, max, allowClear, placeholder, slot, clearLabel: texts.clear, ...field, rest };
  return picker === 'date' && !showTime ? (
    <CalendarPicker {...shared} locale={texts} cellRender={cellRender} renderExtraFooter={renderExtraFooter} />
  ) : (
    <NativePicker {...shared} type={showTime && picker === 'date' ? 'datetime-local' : (INPUT_TYPES[picker] ?? 'date')} />
  );
}

function ClearButton({ onClick, native = false, label = 'Clear', slot }: { onClick: (e: ReactMouseEvent<HTMLButtonElement>) => void; native?: boolean; label?: string; slot: Slot<DatePickerPart> }) {
  const { CircleX } = useIcons(ICONS);
  return (
    <button
      type="button"
      aria-label={label}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      {...slot('clear', pickerClear(native))}
    >
      <CircleX />
    </button>
  );
}

/** week / month / time / showTime: the browser's own input. */
function NativePicker({ value, change, min, max, allowClear, clearLabel, placeholder, size, status, disabled, variant, id, slot, type, rest }: InnerPickerProps & { type: string }) {
  return (
    <span {...slot('root', pickerRoot({ size, status, disabled, variant, calendar: false }))}>
      <input
        id={id}
        type={type}
        value={value ?? ''}
        min={min}
        max={max}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={status === 'error' || undefined}
        onChange={(e) => change(e.target.value)}
        {...slot('input', nativeInput(!value))}
        {...rest}
      />
      {allowClear && value && !disabled && <ClearButton slot={slot} label={clearLabel} onClick={() => change('')} native />}
    </span>
  );
}

/** picker="date": text input (type YYYY-MM-DD) + calendar panel. */
function CalendarPicker({
  value,
  change,
  min,
  max,
  allowClear,
  clearLabel: _clearLabel,
  placeholder,
  size,
  status,
  disabled,
  variant,
  id,
  slot,
  locale,
  cellRender,
  renderExtraFooter,
  rest: allRest,
}: InnerPickerProps & { locale: ComponentLocale<'DatePicker'>; cellRender?: DatePickerProps['cellRender']; renderExtraFooter?: () => ReactNode }) {
  const { Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } = useIcons(ICONS);
  const { onKeyDown: onKeyDownProp, onBlur: onBlurProp, ...rest } = allRest;
  const [open, setOpen] = useState(false);
  // Esc is handled in onKeyDown; registering keeps a Modal around the picker from closing too.
  useEscapeLayer(open);
  const [text, setText] = useState(value ?? '');
  const [view, setView] = useState(() => parseISO(value) ?? startOfToday()); // highlighted day; its month is shown
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const boxRef = useRef<HTMLSpanElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const baseId = useId();
  const cellId = (iso: string) => `${baseId}-${iso}`;

  useEffect(() => setText(value ?? ''), [value]);

  const inRange = (iso: string) => (!min || iso >= min) && (!max || iso <= max);

  const place = useCallback(() => {
    if (!boxRef.current || !panelRef.current) return;
    const p = computePosition(boxRef.current.getBoundingClientRect(), panelRef.current.offsetWidth, panelRef.current.offsetHeight, 'bottomLeft', 4);
    setPos({ top: p.top, left: p.left });
  }, []);

  const openPanel = () => {
    if (disabled || open) return;
    setView(parseISO(value) ?? startOfToday());
    setPos(null);
    setOpen(true);
  };

  /** Keep what was typed when it is a valid, allowed date; otherwise go back to the current value. */
  const applyText = () => {
    if (text === '') {
      if (value) change('');
    } else if (text !== value) {
      if (parseISO(text) && inRange(text)) change(text);
      else setText(value ?? '');
    }
  };
  const applyRef = useRef(applyText);
  applyRef.current = applyText;

  const finish = useCallback(() => {
    setOpen(false);
    applyRef.current();
  }, []);

  const commit = (date: Date) => {
    const iso = toISO(date);
    if (!inRange(iso)) return;
    if (iso !== value) change(iso);
    setText(iso);
    setOpen(false);
  };

  const clear = () => {
    change('');
    setText('');
    inputRef.current?.focus();
  };

  useLayoutEffect(() => {
    if (open) place();
  }, [open, view, place]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node | null;
      if (!boxRef.current?.contains(t) && !panelRef.current?.contains(t)) finish();
    };
    const onMove = (e: Event) => {
      if (!panelRef.current?.contains(e.target as Node | null)) place();
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', onMove, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [open, finish, place]);

  const onText = (e: ChangeEvent<HTMLInputElement>) => {
    const t = e.target.value;
    setText(t);
    if (t === '') return;
    const d = parseISO(t);
    if (d) setView(d);
    if (!open) openPanel();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault();
        openPanel();
      }
      return;
    }
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (moves[e.key]) {
      e.preventDefault();
      setView((v) => addDays(v, moves[e.key]));
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      setView((v) => addMonths(v, (e.key === 'PageUp' ? -1 : 1) * (e.shiftKey ? 12 : 1)));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const typed = parseISO(text);
      if (text === '') {
        if (value) change('');
        setOpen(false);
      } else commit(typed && text !== value ? typed : view);
    } else if (e.key === 'Escape') {
      setOpen(false);
      setText(value ?? '');
    } else if (e.key === 'Tab') {
      finish();
    }
  };

  // While open, the panel keeps focus in the input and outside clicks call finish(); this covers a closed panel.
  const onBlur = () => !open && applyText();

  // 6 weeks starting on the Sunday on/before the 1st of the shown month.
  const days = monthGrid(view);
  const todayISO = toISO(startOfToday());
  const viewISO = toISO(view);

  const navButton = (label: string, Icon: IconComponent, delta: number) => (
    <button
      type="button"
      aria-label={label}
      onClick={() => setView((v) => addMonths(v, delta))}
      className={navButtonClass()}
    >
      <Icon className={DATE_PICKER_PARTS.navIcon} />
    </button>
  );

  const clearable = allowClear && value && !disabled;

  return (
    <>
      <span
        ref={boxRef}
        onClick={() => {
          inputRef.current?.focus();
          openPanel();
        }}
        {...slot('root', pickerRoot({ size, status, disabled, variant, active: open }))}
      >
        <input
          ref={inputRef}
          id={id}
          value={text}
          placeholder={placeholder ?? locale.placeholder}
          disabled={disabled}
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-controls={open ? `${baseId}-panel` : undefined}
          // focus stays in the input: name the day the arrow keys moved to
          aria-activedescendant={open ? cellId(toISO(view)) : undefined}
          aria-invalid={status === 'error' || undefined}
          {...rest}
          onChange={onText}
          // the app's own handlers run too (form libraries pass onBlur), instead of replacing these
          onKeyDown={(e) => {
            onKeyDown(e);
            onKeyDownProp?.(e);
          }}
          onBlur={(e) => {
            onBlur();
            onBlurProp?.(e);
          }}
          {...slot('input', DATE_PICKER_PARTS.input)}
        />
        <Calendar {...slot('suffix', pickerSuffix(Boolean(clearable)))} />
        {clearable && (
          <ClearButton
            slot={slot}
            label={locale.clear}
            onClick={(e) => {
              e.stopPropagation();
              clear();
            }}
          />
        )}
      </span>

      {open &&
        createPortal(
          <div
            data-popup
            ref={panelRef}
            id={`${baseId}-panel`}
            role="dialog"
            aria-label={`${locale.months[view.getMonth()]} ${view.getFullYear()}`}
            onMouseDown={(e) => e.preventDefault()} // keep focus in the input
            {...slot('popup', DATE_PICKER_PARTS.popup, popupPlacement(pos))}
          >
            <div {...slot('header', DATE_PICKER_PARTS.header)}>
              {navButton(locale.prevYear, ChevronsLeft, -12)}
              {navButton(locale.prevMonth, ChevronLeft, -1)}
              <span className={DATE_PICKER_PARTS.title} aria-live="polite">
                {locale.months[view.getMonth()]} {view.getFullYear()}
              </span>
              {navButton(locale.nextMonth, ChevronRight, 1)}
              {navButton(locale.nextYear, ChevronsRight, 12)}
            </div>

            <div role="grid" {...slot('body', DATE_PICKER_PARTS.body)}>
              {locale.weekdays.map((w, i) => (
                <span key={i} role="columnheader" {...slot('weekday', DATE_PICKER_PARTS.weekday)}>
                  {w}
                </span>
              ))}
              {days.map((d) => {
                const iso = toISO(d);
                const outside = d.getMonth() !== view.getMonth();
                const selected = iso === value;
                const allowed = inRange(iso);
                const today = iso === todayISO;
                return (
                  <button
                    key={iso}
                    id={cellId(iso)}
                    type="button"
                    role="gridcell"
                    tabIndex={-1}
                    aria-selected={selected}
                    aria-disabled={!allowed || undefined}
                    aria-current={today ? 'date' : undefined}
                    onClick={() => commit(d)}
                    onMouseEnter={() => allowed && !outside && setView(d)}
                    {...slot('cell', dayCell({ allowed, selected, outside, today, focused: iso === viewISO }))}
                  >
                    {cellRender ? cellRender(iso, { date: d, type: 'date', today, selected, disabled: !allowed, outside }) : d.getDate()}
                  </button>
                );
              })}
            </div>

            {renderExtraFooter && <div {...slot('extra', DATE_PICKER_PARTS.extra)}>{renderExtraFooter()}</div>}
            <div {...slot('footer', DATE_PICKER_PARTS.footer)}>
              <button type="button" disabled={!inRange(todayISO)} onClick={() => commit(startOfToday())} className={DATE_PICKER_PARTS.today}>
                {locale.today}
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

DatePicker.RangePicker = RangePicker;

export default DatePicker;
