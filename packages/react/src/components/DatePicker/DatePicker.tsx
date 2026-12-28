import { useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CircleX } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { computePosition } from '@klaveriuzent/essential-ui-core/floating.js';
import { describedBy } from '@klaveriuzent/essential-ui-core/Input/count.js';
import { useEscapeLayer } from '../../lib/overlay.ts';
import { FormItemContext, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { DATE_PICKER_PARTS, dayCell, nativeInput, pickerNav as navButtonClass, pickerClear, pickerRoot, pickerSuffix, popupPlacement, viewCell } from '@klaveriuzent/essential-ui-core/recipes/date-picker.js';
import {
  addDays,
  addMonths,
  dateBlocked,
  dayLabel,
  formatDate,
  formatMonth,
  monthFormat,
  monthGrid,
  parseDate,
  parseISO,
  parseMonth,
  readTypedDate,
  startOfToday,
  startOfWeek,
  toISO,
  weekOrder,
} from '@klaveriuzent/essential-ui-core/DatePicker/dates.js';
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
  format: 'YYYY-MM-DD',
  formatHint: (format: string) => `Format: ${String(format).toLowerCase()}`,
  weekStart: 0,
  weekdaysLong: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  monthsLong: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  todayMark: 'today',
  selectedMark: 'selected',
  invalid: (text: string, suggestion?: string) => (suggestion ? `${text} does not exist. Did you mean ${suggestion}?` : `${text} is not a valid date.`),
  minDate: (date: string) => `Earliest date: ${date}.`,
  maxDate: (date: string) => `Latest date: ${date}.`,
  unavailable: (date: string) => `${date} cannot be picked.`,
  chooseView: 'Choose month and year',
  prevYears: 'Previous 12 years',
  nextYears: 'Next 12 years',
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

/**
 * Parts of a DatePicker (data-slot="date-picker-<part>"); week / time / showTime use only root, input and clear.
 * message: the error under the field (a typed date that does not exist or may not be picked).
 */
export type DatePickerPart = 'root' | 'input' | 'suffix' | 'clear' | 'popup' | 'header' | 'body' | 'weekday' | 'cell' | 'extra' | 'footer' | 'message';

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
  /**
   * Days that may not be picked (calendar picker): return true, or a text that says why (it is shown and read
   * out when that day is chosen or typed). date is 'YYYY-MM-DD'
   */
  disabledDate?: (date: string) => boolean | string | null | undefined;
  /** Clear button. @default true */
  allowClear?: boolean;
  /** Text when empty. @default 'Select date' */
  placeholder?: string;
  /**
   * Calendar texts: placeholder, today, months, weekdays (Sunday first), format (display format, e.g. 'DD/MM/YYYY';
   * the value stays 'YYYY-MM-DD'), weekStart (0 Sunday, 1 Monday), messages, ...
   */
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
 * picker="date" (the default) and picker="month" have their own calendar panel; week, time and showTime use the
 * browser's input.
 * The field shows the date in the locale's format (locale.format, e.g. 'DD/MM/YYYY') and reads loose typing
 * (25/12/2026, 25-12-26, 25.12.2026, 2026-12-25); onChange still gets 'YYYY-MM-DD'. A typed date that does not
 * exist or may not be picked stays in the field with a message under it (aria-invalid, aria-describedby).
 * Calendar keys (focus stays in the input): ArrowDown / Enter open; arrows move the day; Home / End go to the start /
 * end of the week; PageUp / PageDown change the month (with Shift: the year); Enter picks; Esc closes and undoes the
 * typing; Tab keeps a valid typed date. The title opens a month view, and its title a year view (for birth dates).
 *
 * @param {string|null} value
 * @param {string} defaultValue
 * @param {(value: string|null, dateString: string) => void} onChange
 * @param {'date'|'week'|'month'|'time'} picker
 * @param {boolean} showTime     date + time
 * @param {string} min           earliest selectable value
 * @param {string} max           latest selectable value
 * @param {(date: string) => boolean|string} disabledDate   blocked days; a text return is the reason shown
 * @param {boolean} allowClear
 * @param {object} locale        texts of the calendar panel (placeholder, today, months, weekdays, format, ...)
 * @param {(date: string, info: { date: Date, type: 'date', today, selected, disabled, outside }) => ReactNode} cellRender
 *                               content of a day cell (date is 'YYYY-MM-DD'), e.g. to mark holidays or deadlines
 * @param {() => ReactNode} renderExtraFooter   extra content at the bottom of the calendar panel
 * @param {string} popupClassName / {object} popupStyle   same as classNames.popup / styles.popup
 * @param {object} classNames / styles   class / style per part: root, input, suffix, clear, popup, header, body,
 *                               weekday, cell, extra, footer, message (parts carry data-slot="date-picker-<part>");
 *                               week / time / showTime use only root, input and clear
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
    disabledDate,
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
  return (picker === 'date' || picker === 'month') && !showTime ? (
    <CalendarPicker {...shared} kind={picker} locale={texts} disabledDate={disabledDate} cellRender={cellRender} renderExtraFooter={renderExtraFooter} />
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

/** week / time / showTime: the browser's own input. */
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

/** What the calendar shows: the days of a month, the months of a year, or 12 years. */
type ViewMode = 'days' | 'months' | 'years';

const monthKey = (d: Date) => toISO(d).slice(0, 7);
/** first year of the 12-year page that holds `year` */
const yearPage = (year: number) => Math.floor(year / 12) * 12;

/** picker="date" / "month": text input (loose typing in the locale format) + calendar panel. */
function CalendarPicker({
  kind,
  value,
  change,
  min,
  max,
  disabledDate,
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
}: InnerPickerProps & {
  kind: 'date' | 'month';
  disabledDate?: DatePickerProps['disabledDate'];
  locale: ComponentLocale<'DatePicker'>;
  cellRender?: DatePickerProps['cellRender'];
  renderExtraFooter?: () => ReactNode;
}) {
  const { Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } = useIcons(ICONS);
  const { onKeyDown: onKeyDownProp, onBlur: onBlurProp, 'aria-describedby': ownDescribedBy, ...rest } = allRest;
  const item = useContext(FormItemContext);
  const isMonth = kind === 'month';
  const format = locale.format || 'YYYY-MM-DD';
  const shownFormat = isMonth ? monthFormat(format) : format;
  const weekStart = Number(locale.weekStart) || 0;
  /** a value as the field shows it */
  const show = useCallback((v: string | null | undefined) => (isMonth ? formatMonth(v, shownFormat) : formatDate(v, shownFormat)), [isMonth, shownFormat]);
  /** the day a value stands for (a month value: its 1st) */
  const dayOf = (v: string | null | undefined) => (isMonth ? parseISO(v ? `${v}-01` : null) : parseISO(v));

  const [open, setOpen] = useState(false);
  // Esc is handled in onKeyDown; registering keeps a Modal around the picker from closing too.
  useEscapeLayer(open);
  const [mode, setMode] = useState<ViewMode>(isMonth ? 'months' : 'days');
  const [text, setText] = useState(() => show(value));
  const [error, setError] = useState<string | null>(null); // a typed date that cannot be used (shown under the field)
  const [notice, setNotice] = useState(''); // why the chosen day cannot be picked (read out in the popup)
  const [view, setView] = useState(() => dayOf(value) ?? startOfToday()); // highlighted day; its month is shown
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const boxRef = useRef<HTMLSpanElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const baseId = useId();
  const cellId = (iso: string) => `${baseId}-${iso}`;
  const hintId = `${baseId}-hint`;
  const errorId = `${baseId}-error`;

  useEffect(() => {
    setText(show(value));
    setError(null);
  }, [value, show]);

  const rules = { min, max, disabledDate: isMonth ? undefined : disabledDate };
  /** why a day (or month, for the month picker) cannot be picked, or null */
  const blocked = (iso: string): string | null => {
    if (!isMonth) return dateBlocked(iso, rules, locale, format);
    if (min && iso < min.slice(0, 7)) return locale.minDate(show(min.slice(0, 7)));
    if (max && iso > max.slice(0, 7)) return locale.maxDate(show(max.slice(0, 7)));
    return null;
  };
  const monthAllowed = (key: string) => (!min || key >= min.slice(0, 7)) && (!max || key <= max.slice(0, 7));
  const yearAllowed = (y: number) => (!min || y >= Number(min.slice(0, 4))) && (!max || y <= Number(max.slice(0, 4)));

  /** typed text -> the value, or an error message */
  const read = (t: string): { iso: string | null; error: string | null } => {
    if (!isMonth) return readTypedDate(t, format, rules, locale);
    const { iso } = parseMonth(t);
    if (!iso) return { iso: null, error: locale.invalid(t.trim()) };
    const why = blocked(iso);
    return why ? { iso: null, error: why } : { iso, error: null };
  };

  const place = useCallback(() => {
    if (!boxRef.current || !panelRef.current) return;
    const p = computePosition(boxRef.current.getBoundingClientRect(), panelRef.current.offsetWidth, panelRef.current.offsetHeight, 'bottomLeft', 4);
    setPos({ top: p.top, left: p.left });
  }, []);

  const openPanel = () => {
    if (disabled || open) return;
    setView(dayOf(value) ?? startOfToday());
    setMode(isMonth ? 'months' : 'days');
    setNotice('');
    setPos(null);
    setOpen(true);
  };

  /** Keep what was typed when it is a valid, allowed date; otherwise keep the text and say what is wrong. */
  const applyText = () => {
    if (text.trim() === '') {
      if (value) change('');
      setText('');
      setError(null);
    } else if (text !== show(value)) {
      const r = read(text);
      if (r.iso) {
        if (r.iso !== value) change(r.iso);
        setText(show(r.iso));
        setError(null);
      } else setError(r.error);
    } else setError(null);
  };
  const applyRef = useRef(applyText);
  applyRef.current = applyText;

  const finish = useCallback(() => {
    setOpen(false);
    applyRef.current();
  }, []);

  /** Picks a value ('YYYY-MM-DD', or 'YYYY-MM' for the month picker); a blocked one only says why. */
  const commitValue = (iso: string) => {
    const why = blocked(iso);
    if (why) {
      setNotice(why);
      return;
    }
    if (iso !== value) change(iso);
    setText(show(iso));
    setError(null);
    setOpen(false);
  };
  const commit = (date: Date) => commitValue(isMonth ? monthKey(date) : toISO(date));

  const clear = () => {
    change('');
    setText('');
    setError(null);
    inputRef.current?.focus();
  };

  useLayoutEffect(() => {
    if (open) place();
  }, [open, view, mode, place]);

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
    setError(null);
    if (t === '') return;
    const iso = isMonth ? parseMonth(t).iso : parseDate(t, format).iso;
    const d = iso ? dayOf(iso) : null;
    if (d) {
      setView(d);
      if (!isMonth) setMode('days');
    }
    if (!open) openPanel();
  };

  /** Enter on the days: a changed text is checked; else the highlighted day is picked. */
  const enter = () => {
    if (text.trim() === '') {
      if (value) change('');
      setError(null);
      setOpen(false);
    } else if (text !== show(value)) {
      const r = read(text);
      if (r.iso) commitValue(r.iso);
      else setError(r.error);
    } else commit(view);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault();
        openPanel();
      }
      return;
    }
    const step = (fn: (v: Date) => Date) => {
      e.preventDefault();
      setNotice('');
      setView(fn);
    };
    if (e.key === 'Tab') {
      finish();
      return;
    }
    if (mode === 'days') {
      const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
      if (moves[e.key]) step((v) => addDays(v, moves[e.key]));
      else if (e.key === 'Home') step((v) => startOfWeek(v, weekStart));
      else if (e.key === 'End') step((v) => addDays(startOfWeek(v, weekStart), 6));
      else if (e.key === 'PageUp' || e.key === 'PageDown') step((v) => addMonths(v, (e.key === 'PageUp' ? -1 : 1) * (e.shiftKey ? 12 : 1)));
      else if (e.key === 'Enter') {
        e.preventDefault();
        enter();
      } else if (e.key === 'Escape') {
        setOpen(false);
        setText(show(value));
        setError(null);
      }
      return;
    }
    // the month view moves by months (3 per row), the year view by years
    const unit = mode === 'months' ? 1 : 12;
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 };
    if (moves[e.key]) step((v) => addMonths(v, moves[e.key] * unit));
    else if (e.key === 'Home') step((v) => (mode === 'months' ? new Date(v.getFullYear(), 0, 1) : addMonths(v, (yearPage(v.getFullYear()) - v.getFullYear()) * 12)));
    else if (e.key === 'End') step((v) => (mode === 'months' ? new Date(v.getFullYear(), 11, 1) : addMonths(v, (yearPage(v.getFullYear()) + 11 - v.getFullYear()) * 12)));
    else if (e.key === 'PageUp' || e.key === 'PageDown') step((v) => addMonths(v, (e.key === 'PageUp' ? -12 : 12) * (mode === 'months' ? 1 : 12)));
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (isMonth && text.trim() !== '' && text !== show(value)) enter();
      else if (mode === 'years') setMode('months');
      else if (isMonth) commit(view);
      else setMode('days');
    } else if (e.key === 'Escape') {
      // back one level; the last level closes
      if (mode === 'years') setMode('months');
      else if (!isMonth) setMode('days');
      else {
        setOpen(false);
        setText(show(value));
        setError(null);
      }
    }
  };

  // While open, the panel keeps focus in the input and outside clicks call finish(); this covers a closed panel.
  const onBlur = () => !open && applyText();

  const todayDate = startOfToday();
  const todayISO = toISO(todayDate);
  const viewISO = toISO(view);
  const year = view.getFullYear();
  const page = yearPage(year);
  const months = locale.months;
  const title = mode === 'days' ? `${months[view.getMonth()]} ${year}` : mode === 'months' ? String(year) : `${page} – ${page + 11}`;
  const activeId = !open ? undefined : mode === 'days' ? cellId(viewISO) : mode === 'months' ? `${baseId}-m-${monthKey(view)}` : `${baseId}-y-${year}`;
  const hint = locale.formatHint(shownFormat);

  const navButton = (label: string, Icon: IconComponent, delta: number) => (
    <button type="button" aria-label={label} onClick={() => setView((v) => addMonths(v, delta))} className={navButtonClass()}>
      <Icon className={DATE_PICKER_PARTS.navIcon} />
    </button>
  );

  const clearable = allowClear && value && !disabled;
  const invalid = status === 'error' || !!error;

  const dayCells = () => {
    const days = monthGrid(view, weekStart);
    const weekdays = weekOrder(locale.weekdays, weekStart);
    const weekdaysLong = weekOrder(locale.weekdaysLong, weekStart);
    return (
      <div role="grid" aria-label={title} {...slot('body', DATE_PICKER_PARTS.body)}>
        <div role="row" className={DATE_PICKER_PARTS.row}>
          {weekdays.map((w, i) => (
            <span key={i} role="columnheader" aria-label={weekdaysLong[i]} {...slot('weekday', DATE_PICKER_PARTS.weekday)}>
              {w}
            </span>
          ))}
        </div>
        {[0, 1, 2, 3, 4, 5].map((week) => (
          <div key={week} role="row" className={DATE_PICKER_PARTS.row}>
            {days.slice(week * 7, week * 7 + 7).map((d) => {
              const iso = toISO(d);
              const outside = d.getMonth() !== view.getMonth();
              const selected = iso === value;
              const why = blocked(iso);
              const allowed = !why;
              const today = iso === todayISO;
              return (
                <button
                  key={iso}
                  id={cellId(iso)}
                  type="button"
                  role="gridcell"
                  tabIndex={-1}
                  aria-label={dayLabel(d, locale, { today, selected, note: why })}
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
        ))}
      </div>
    );
  };

  /** the month view (12 months of the year) or the year view (12 years) */
  const pickCells = () => {
    const items =
      mode === 'months'
        ? Array.from({ length: 12 }, (_, m) => {
            const key = `${String(year).padStart(4, '0')}-${String(m + 1).padStart(2, '0')}`;
            return {
              id: `${baseId}-m-${key}`,
              text: months[m],
              label: `${locale.monthsLong[m] ?? months[m]} ${year}`,
              allowed: monthAllowed(key),
              selected: !!value && value.slice(0, 7) === key,
              focused: m === view.getMonth(),
              go: () => {
                const d = new Date(year, m, Math.min(view.getDate(), new Date(year, m + 1, 0).getDate()));
                d.setFullYear(year);
                setView(d);
                if (isMonth) commit(d);
                else setMode('days');
              },
            };
          })
        : Array.from({ length: 12 }, (_, i) => {
            const y = page + i;
            return {
              id: `${baseId}-y-${y}`,
              text: String(y),
              label: String(y),
              allowed: yearAllowed(y),
              selected: !!value && Number(value.slice(0, 4)) === y,
              focused: y === year,
              go: () => {
                setView((v) => addMonths(v, (y - v.getFullYear()) * 12));
                setMode('months');
              },
            };
          });
    return (
      <div role="grid" aria-label={title} {...slot('body', DATE_PICKER_PARTS.viewBody)}>
        {[0, 1, 2, 3].map((r) => (
          <div key={r} role="row" className="contents">
            {items.slice(r * 3, r * 3 + 3).map((it) => (
              <button
                key={it.id}
                id={it.id}
                type="button"
                role="gridcell"
                tabIndex={-1}
                aria-label={it.selected ? `${it.label}, ${locale.selectedMark}` : it.label}
                aria-selected={it.selected}
                aria-disabled={!it.allowed || undefined}
                onClick={() => it.allowed && it.go()}
                className={viewCell({ allowed: it.allowed, selected: it.selected, focused: it.focused })}
              >
                {it.text}
              </button>
            ))}
          </div>
        ))}
      </div>
    );
  };

  return (
    <>
      <span
        ref={boxRef}
        onClick={() => {
          inputRef.current?.focus();
          openPanel();
        }}
        {...slot('root', pickerRoot({ size, status: invalid ? 'error' : status, disabled, variant, active: open }))}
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
          aria-activedescendant={activeId}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy(ownDescribedBy, item.describedBy, hintId, error && errorId)}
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
        <span id={hintId} className={DATE_PICKER_PARTS.hint}>
          {hint}
        </span>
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
      {error && (
        <span id={errorId} role="alert" {...slot('message', DATE_PICKER_PARTS.message)}>
          {error}
        </span>
      )}

      {open &&
        createPortal(
          <div
            data-popup
            ref={panelRef}
            id={`${baseId}-panel`}
            role="dialog"
            aria-label={title}
            onMouseDown={(e) => e.preventDefault()} // keep focus in the input
            {...slot('popup', DATE_PICKER_PARTS.popup, popupPlacement(pos))}
          >
            <div {...slot('header', DATE_PICKER_PARTS.header)}>
              {mode === 'days' && navButton(locale.prevYear, ChevronsLeft, -12)}
              {mode === 'days' && navButton(locale.prevMonth, ChevronLeft, -1)}
              {mode === 'months' && navButton(locale.prevYear, ChevronLeft, -12)}
              {mode === 'years' && navButton(locale.prevYears, ChevronLeft, -144)}
              <span className="flex flex-1" aria-live="polite">
                {mode === 'years' ? (
                  <span className={DATE_PICKER_PARTS.title}>{title}</span>
                ) : (
                  // the title opens the month view, and there the year view (a quick way to far years)
                  <button type="button" aria-label={`${title}, ${locale.chooseView}`} onClick={() => setMode(mode === 'days' ? 'months' : 'years')} className={DATE_PICKER_PARTS.titleButton}>
                    {title}
                  </button>
                )}
              </span>
              {mode === 'days' && navButton(locale.nextMonth, ChevronRight, 1)}
              {mode === 'days' && navButton(locale.nextYear, ChevronsRight, 12)}
              {mode === 'months' && navButton(locale.nextYear, ChevronRight, 12)}
              {mode === 'years' && navButton(locale.nextYears, ChevronRight, 144)}
            </div>

            {mode === 'days' ? dayCells() : pickCells()}

            {renderExtraFooter && <div {...slot('extra', DATE_PICKER_PARTS.extra)}>{renderExtraFooter()}</div>}
            <div {...slot('footer', DATE_PICKER_PARTS.footer)}>
              {/* the format, and why a chosen day cannot be picked (read out) */}
              <span className={DATE_PICKER_PARTS.footerHint} aria-live="polite">
                {notice || hint}
              </span>
              <button
                type="button"
                disabled={!!blocked(isMonth ? monthKey(todayDate) : todayISO)}
                onClick={() => commit(todayDate)}
                className={DATE_PICKER_PARTS.today}
              >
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
