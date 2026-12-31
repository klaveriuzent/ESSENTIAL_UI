import { useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CircleX } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { computePosition } from '@klaveriuzent/essential-ui-core/floating.js';
import { describedBy } from '@klaveriuzent/essential-ui-core/Input/count.js';
import { useEscapeLayer } from '../../lib/overlay.ts';
import { FormItemContext, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { RANGE_PICKER_PARTS, pickerNav as navButtonClass, pickerRoot, pickerSuffix, popupPlacement, rangeBand, rangeCell, rangePanel, rangePreset } from '@klaveriuzent/essential-ui-core/recipes/date-picker.js';
import {
  DEFAULT_PRESETS,
  addDays,
  addMonths,
  dateBlocked,
  dayLabel,
  formatDate,
  isPreset,
  monthGrid,
  orderRange,
  parseDate,
  parseISO,
  presetRange,
  readTypedDate,
  startOfToday,
  startOfWeek,
  toISO,
  weekOrder,
} from '@klaveriuzent/essential-ui-core/DatePicker/dates.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { CSSProperties, ChangeEvent, InputHTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { FieldBaseProps } from '../Input/Input.tsx';
import type { IconComponent } from '../../lib/icons.tsx';
import type { PresetName } from '@klaveriuzent/essential-ui-core/DatePicker/dates.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CircleX };

const DEFAULT_LOCALE = {
  startPlaceholder: 'Start date',
  clear: 'Clear',
  endPlaceholder: 'End date',
  prevYear: 'Previous year',
  prevMonth: 'Previous month',
  nextMonth: 'Next month',
  nextYear: 'Next year',
  pickEnd: 'Now pick the end date',
  days: (n: number) => (n === 1 ? '1 day' : `${n} days`),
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
  endBeforeStart: 'The end date is before the start date.',
  chooseView: 'Choose month and year',
  prevYears: 'Previous 12 years',
  nextYears: 'Next 12 years',
  rangeLabel: 'Date range',
  presets: {
    today: 'Today',
    yesterday: 'Yesterday',
    last7Days: 'Last 7 days',
    last30Days: 'Last 30 days',
    thisWeek: 'This week',
    lastWeek: 'Last week',
    thisMonth: 'This month',
    lastMonth: 'Last month',
    thisQuarter: 'This quarter',
    lastQuarter: 'Last quarter',
    thisYear: 'This year',
    lastYear: 'Last year',
  },
};

const firstOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
const daysBetween = (a: string, b: string) => Math.round((Number(parseISO(b)) - Number(parseISO(a))) / 864e5) + 1;

/** A date range: [start, end] as 'YYYY-MM-DD' strings. */
export type DateRangeValue = [string, string];

/**
 * A quick range: a built-in name, or an own { label, value } where value is [start, end] or a function
 * of today returning them.
 */
export type RangePickerPreset = PresetName | { label: string; value: DateRangeValue | ((today: Date) => [string | Date, string | Date]) };

/** What cellRender receives about a day of the range calendar. */
export interface RangePickerCellInfo {
  date: Date;
  type: 'date';
  today: boolean;
  /** The day is the start or the end */
  selected: boolean;
  disabled: boolean;
  /** Inside the range (between start and end) */
  inRange: boolean;
  start: boolean;
  end: boolean;
}

/** Parts of a RangePicker (data-slot="range-picker-<part>"); panel is one month. */
export type RangePickerPart =
  | 'root'
  | 'input'
  | 'separator'
  | 'suffix'
  | 'clear'
  | 'popup'
  | 'presets'
  | 'preset'
  | 'panel'
  | 'header'
  | 'body'
  | 'weekday'
  | 'cell'
  | 'extra'
  | 'footer'
  | 'message';

export interface DatePickerRangePickerProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'size' | 'disabled' | 'min' | 'max' | 'placeholder' | 'className' | 'style'>,
    FieldBaseProps,
    PartProps<RangePickerPart> {
  /** Start and end date */
  value?: DateRangeValue | null;
  /** Start and end date. @default null */
  defaultValue?: DateRangeValue | null;
  /** Receives the ordered range, or null when cleared */
  onChange?: (value: DateRangeValue | null, dateStrings: [string, string]) => void;
  /**
   * Quick ranges on the panel's left. true = Today, Last 7 & 30 days, This month, Last month, This quarter, This year.
   * Or a list of built-in names and { label, value }; weeks start on the locale's weekStart, like the calendar
   */
  presets?: boolean | RangePickerPreset[];
  /** Empty texts of both inputs. @default ['Start date', 'End date'] */
  placeholder?: [string, string];
  /** Earliest selectable date */
  min?: string;
  /** Latest selectable date */
  max?: string;
  /** Days that may not be picked: return true, or a text that says why (shown when that day is chosen or typed) */
  disabledDate?: (date: string) => boolean | string | null | undefined;
  /** Clear button. @default true */
  allowClear?: boolean;
  /** Texts: placeholders, months, weekdays, presets (label per name), days(n), pickEnd, format ('DD/MM/YYYY'), weekStart, messages */
  locale?: ComponentLocaleProp<'RangePicker'>;
  /** Like DatePicker; info also holds inRange (inside the range), start, and end */
  cellRender?: (date: string, info: RangePickerCellInfo) => ReactNode;
  /** Extra content under the months */
  renderExtraFooter?: () => ReactNode;
  /** Same as classNames.popup / styles.popup */
  popupClassName?: string;
  /** Same as classNames.popup / styles.popup */
  popupStyle?: CSSProperties;
}

/**
 * Date range picker (DatePicker.RangePicker): two typed inputs and a two-month panel with quick ranges.
 * The value is [start, end] as 'YYYY-MM-DD' strings, or null.
 *
 * @param {[string, string]|null} value / defaultValue
 * @param {(value: [string, string]|null, dateStrings: [string, string]) => void} onChange
 * @param {true|(string|{label, value})[]} presets  quick ranges on the left: true = the common ones, or a list of
 *   built-in names ('today', 'yesterday', 'last7Days', 'last30Days', 'thisWeek', 'lastWeek', 'thisMonth', 'lastMonth',
 *   'thisQuarter', 'lastQuarter', 'thisYear', 'lastYear') and own { label, value: [start, end] | (today: Date) => [start, end] }
 * @param {string} min / max            selectable range
 * @param {[string, string]} placeholder
 * @param {boolean} allowClear
 * @param {object} locale               texts (placeholders, months, weekdays, presets labels, days(n))
 * @param {(date: string, info: { date: Date, type: 'date', today, selected, disabled, inRange, start, end }) => ReactNode} cellRender
 *                                      content of a day cell (date is 'YYYY-MM-DD'), e.g. to mark holidays
 * @param {() => ReactNode} renderExtraFooter   extra content at the bottom of the panel
 * @param {string} popupClassName / {object} popupStyle   same as classNames.popup / styles.popup
 * @param {object} classNames / styles  class / style per part: root, input, separator, suffix, clear, popup, presets,
 *                                      preset, panel (one month), header, body, weekday, cell, extra, footer
 *                                      (parts carry data-slot="range-picker-<part>")
 * Other props (aria-*, data-*, ...) reach the start input.
 * Defaults for every RangePicker can come from <ConfigProvider components={{ 'DatePicker.RangePicker': {...} }}>.
 */
export default function RangePicker(props: DatePickerRangePickerProps) {
  const {
  value: valueProp,
  defaultValue = null,
  onChange,
  presets,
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
  locale: localeProp,
  ...rest
  } = useComponentProps('DatePicker.RangePicker', props);
  const slot = slots('range-picker', {
    className,
    style,
    classNames: popupClassName ? { ...classNames, popup: cx(popupClassName, classNames?.popup) } : classNames,
    styles: popupStyle ? { ...styles, popup: { ...popupStyle, ...styles?.popup } } : styles,
  });
  const { Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CircleX } = useIcons(ICONS);
  const { 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, 'aria-describedby': ownDescribedBy, ...inputRest } = rest;
  const locale = useComponentLocale('RangePicker', DEFAULT_LOCALE, localeProp);
  const item = useContext(FormItemContext);
  // size / disabled / variant: own prop > Form > ConfigProvider preset (not the merged props, so a preset stays under the Form)
  const preset = useFieldPreset('DatePicker.RangePicker');
  const field = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
  const { size, status, disabled, variant, id, labelId } = field;
  const format = locale.format || 'YYYY-MM-DD';
  const weekStart = Number(locale.weekStart) || 0;
  const show = useCallback((v: string | null | undefined) => formatDate(v ?? '', format), [format]);
  const [value, setValue] = useControlled<DateRangeValue | null>(valueProp, defaultValue);
  const [open, setOpen] = useState(false);
  useEscapeLayer(open);
  const [active, setActive] = useState<0 | 1>(0); // the input being filled: 0 start, 1 end
  const [texts, setTexts] = useState<[string, string]>(() => [show(value?.[0]), show(value?.[1])]);
  const [error, setError] = useState<string | null>(null); // a typed date that cannot be used (shown under the field)
  const [notice, setNotice] = useState(''); // why the chosen day cannot be picked (read out in the footer)
  const [draft, setDraft] = useState<string | null>(null); // the first picked day, while waiting for the second
  const [hover, setHover] = useState<string | DateRangeValue | null>(null); // day (or preset range) under the pointer
  const [cursor, setCursor] = useState(() => parseISO(value?.[0]) ?? startOfToday()); // keyboard day
  const [view, setView] = useState(() => firstOfMonth(cursor)); // first month shown
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  // the second month shows from the sm breakpoint (640px) on
  const [wide, setWide] = useState(true);
  const boxRef = useRef<HTMLSpanElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)];
  const baseId = useId();
  const cellId = (iso: string) => `${baseId}-${iso}`;
  const hintId = `${baseId}-hint`;
  const errorId = `${baseId}-error`;
  const nameIds = [`${baseId}-start`, `${baseId}-end`];

  useEffect(() => {
    setTexts([show(value?.[0]), show(value?.[1])]);
    setError(null);
  }, [value?.[0], value?.[1], show]); // eslint-disable-line react-hooks/exhaustive-deps

  const rules = { min, max, disabledDate };
  const blocked = (iso: string) => dateBlocked(iso, rules, locale, format);
  const allowed = (iso: string) => !blocked(iso);
  const presetList: RangePickerPreset[] = presets === true ? DEFAULT_PRESETS : Array.isArray(presets) ? presets : [];
  // labels by name; an app locale may leave some out
  const presetNames: Partial<Record<PresetName, string>> = locale.presets;
  const presetLabel = (p: RangePickerPreset) => (typeof p === 'string' ? (presetNames[p] ?? p) : p.label);

  const change = (range: DateRangeValue | null) => {
    const next = range && range[0] && range[1] ? range : null;
    setValue(next);
    onChange?.(next, next ? [next[0], next[1]] : ['', '']);
  };

  const place = useCallback(() => {
    if (!boxRef.current || !panelRef.current) return;
    const p = computePosition(boxRef.current.getBoundingClientRect(), panelRef.current.offsetWidth, panelRef.current.offsetHeight, 'bottomLeft', 4);
    setPos({ top: p.top, left: p.left });
  }, []);

  const showMonthOf = (d: Date) =>
    setView((v) => {
      if (d < v) return firstOfMonth(d);
      if (d >= addMonths(v, wide ? 2 : 1)) return firstOfMonth(addMonths(d, wide ? -1 : 0));
      return v;
    });

  const openPanel = (which: 0 | 1) => {
    setActive(which);
    if (disabled || open) return;
    const isWide = typeof window === 'undefined' || typeof window.matchMedia !== 'function' || window.matchMedia('(min-width: 640px)').matches;
    setWide(isWide);
    const start = parseISO(value?.[which]) ?? parseISO(value?.[0]) ?? startOfToday();
    setCursor(start);
    setView(firstOfMonth(which === 1 && value && isWide ? addMonths(start, -1) : start));
    setDraft(null);
    setHover(null);
    setNotice('');
    setPos(null);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    setDraft(null);
    setHover(null);
  };

  /** Keep typed dates when both are valid and allowed; a wrong one stays with a message; one side alone goes back. */
  const applyTexts = () => {
    const [a, b] = texts;
    if (a.trim() === '' && b.trim() === '') {
      if (value) change(null);
      setError(null);
      return;
    }
    if (a === show(value?.[0]) && b === show(value?.[1])) {
      setError(null);
      return;
    }
    if (a.trim() === '' || b.trim() === '') {
      // only one end: go back to the value
      setTexts([show(value?.[0]), show(value?.[1])]);
      setError(null);
      return;
    }
    const ra = readTypedDate(a, format, rules, locale);
    const rb = readTypedDate(b, format, rules, locale);
    // one end moved past the other one, which was not touched: say so instead of swapping them behind the user's back
    const oneEnd = !!value && (a === show(value[0]) || b === show(value[1]));
    if (ra.iso && rb.iso && ra.iso > rb.iso && oneEnd) {
      setError(locale.endBeforeStart);
    } else if (ra.iso && rb.iso) {
      const next = orderRange(ra.iso, rb.iso);
      if (next[0] !== value?.[0] || next[1] !== value?.[1]) change(next);
      setTexts([show(next[0]), show(next[1])]);
      setError(null);
    } else setError(ra.error ?? rb.error);
  };
  const applyRef = useRef(applyTexts);
  applyRef.current = applyTexts;

  const finish = useCallback(() => {
    setOpen(false);
    setDraft(null);
    setHover(null);
    applyRef.current();
  }, []);

  const commit = (range: DateRangeValue) => {
    change(range);
    setTexts([show(range[0]), show(range[1])]);
    setError(null);
    close();
  };

  const pick = (d: Date) => {
    const iso = toISO(d);
    const why = blocked(iso);
    if (why) {
      setNotice(why);
      return false;
    }
    setNotice('');
    setCursor(d);
    if (draft) commit(orderRange(draft, iso));
    else if (active === 1 && value) commit(orderRange(value[0], iso)); // changing only the end
    else {
      setDraft(iso);
      setTexts([show(iso), '']);
      setActive(1);
    }
    return true;
  };

  useLayoutEffect(() => {
    if (open) place();
  }, [open, view, place]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node | null;
      if (!boxRef.current?.contains(t) && !panelRef.current?.contains(t)) finish();
    };
    const onMove = (e: Event) => {
      if (!panelRef.current?.contains(e.target as Node | null)) place();
    };
    const onResize = () => {
      if (typeof window.matchMedia === 'function') setWide(window.matchMedia('(min-width: 640px)').matches);
      place();
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onMove, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [open, finish, place]);

  const onText = (which: 0 | 1) => (e: ChangeEvent<HTMLInputElement>) => {
    const t = e.target.value;
    setTexts((old) => (which === 0 ? [t, old[1]] : [old[0], t]));
    setError(null);
    const iso = parseDate(t, format).iso;
    const d = iso ? parseISO(iso) : null;
    if (d) {
      setCursor(d);
      showMonthOf(d);
    }
    if (!open) openPanel(which);
  };

  const moveCursor = (e: KeyboardEvent<HTMLInputElement>, d: Date) => {
    e.preventDefault();
    setCursor(d);
    setHover(toISO(d));
    setNotice('');
    showMonthOf(d);
  };

  const onKeyDown = (which: 0 | 1) => (e: KeyboardEvent<HTMLInputElement>) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault();
        openPanel(which);
      }
      return;
    }
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (moves[e.key]) moveCursor(e, addDays(cursor, moves[e.key]));
    else if (e.key === 'Home') moveCursor(e, startOfWeek(cursor, weekStart));
    else if (e.key === 'End') moveCursor(e, addDays(startOfWeek(cursor, weekStart), 6));
    else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      const d = addMonths(cursor, (e.key === 'PageUp' ? -1 : 1) * (e.shiftKey ? 12 : 1));
      setCursor(d);
      showMonthOf(d);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const [a, b] = texts;
      // both inputs typed (and changed): check them
      if (a.trim() && b.trim() && (a !== show(value?.[0]) || b !== show(value?.[1])) && !draft) finish();
      else {
        const startOnly = !draft && !(active === 1 && value);
        if (pick(cursor) && startOnly) inputs[1].current?.focus();
      }
    } else if (e.key === 'Escape') {
      close();
      setTexts([show(value?.[0]), show(value?.[1])]);
      setError(null);
    } else if (e.key === 'Tab' && (which === 1 || e.shiftKey)) {
      finish();
    }
  };

  // what the calendar highlights: the draft + hovered day, a hovered preset, or the value
  const preview = Array.isArray(hover) ? hover : draft ? orderRange(draft, hover ?? draft) : value;
  const todayISO = toISO(startOfToday());
  const cursorISO = toISO(cursor);
  // the keyboard day has a cell only while its month is one of those shown (one on a narrow screen)
  const cursorShown = cursor >= view && cursor < addMonths(view, wide ? 2 : 1);
  const clearable = allowClear && (value || texts[0] || texts[1]) && !disabled;
  const invalid = status === 'error' || !!error;
  const hint = locale.formatHint(format);
  const weekdays = weekOrder(locale.weekdays, weekStart);
  const weekdaysLong = weekOrder(locale.weekdaysLong, weekStart);

  const navButton = (label: string, Icon: IconComponent, delta: number, extra?: string | false) => (
    <button
      type="button"
      aria-label={label}
      onClick={() => setView((v) => addMonths(v, delta))}
      className={navButtonClass(extra)}
    >
      <Icon className={RANGE_PICKER_PARTS.navIcon} />
    </button>
  );

  const month = (first: Date, second: boolean) => {
    const days = monthGrid(first, weekStart);
    const [a, b] = preview ?? [];
    return (
      <div {...slot('panel', rangePanel(second))}>
        <div {...slot('header', RANGE_PICKER_PARTS.header)}>
          {!second && navButton(locale.prevYear, ChevronsLeft, -12)}
          {!second && navButton(locale.prevMonth, ChevronLeft, -1)}
          <span className={RANGE_PICKER_PARTS.title} aria-live="polite">
            {locale.months[first.getMonth()]} {first.getFullYear()}
          </span>
          {/* on a narrow screen only one month shows, so it carries the forward buttons too */}
          {navButton(locale.nextMonth, ChevronRight, 1, !second && 'sm:hidden')}
          {navButton(locale.nextYear, ChevronsRight, 12, !second && 'sm:hidden')}
        </div>
        <div role="grid" aria-label={`${locale.monthsLong[first.getMonth()] ?? locale.months[first.getMonth()]} ${first.getFullYear()}`} {...slot('body', RANGE_PICKER_PARTS.body)}>
          <div role="row" className={RANGE_PICKER_PARTS.row}>
            {weekdays.map((w, i) => (
              <span key={i} role="columnheader" aria-label={weekdaysLong[i]} {...slot('weekday', RANGE_PICKER_PARTS.weekday)}>
                {w}
              </span>
            ))}
          </div>
          {[0, 1, 2, 3, 4, 5].map((week) => (
            <div key={week} role="row" className={RANGE_PICKER_PARTS.row}>
              {days.slice(week * 7, week * 7 + 7).map((d) => {
                const iso = toISO(d);
                const outside = d.getMonth() !== first.getMonth();
                if (outside) return <span key={iso} role="gridcell" aria-hidden="true" />;
                const why = blocked(iso);
                const ok = !why;
                const isStart = iso === a;
                const isEnd = iso === b;
                const within = a && b && iso > a && iso < b;
                const today = iso === todayISO;
                return (
                  <div key={iso} className={RANGE_PICKER_PARTS.day}>
                    {/* the band between the two ends; half a cell at each end so the band meets the circles */}
                    {a && b && a !== b && (within || isStart || isEnd) && <span aria-hidden="true" className={rangeBand(isStart, isEnd)} />}
                    <button
                      type="button"
                      id={cellId(iso)}
                      tabIndex={-1}
                      role="gridcell"
                      aria-label={dayLabel(d, locale, { today, selected: isStart || isEnd || !!within, note: why })}
                      aria-selected={isStart || isEnd || within || undefined}
                      aria-disabled={!ok || undefined}
                      aria-current={today ? 'date' : undefined}
                      onClick={() => pick(d)}
                      onMouseEnter={() => ok && (draft || !Array.isArray(hover)) && setHover(iso)}
                      {...slot('cell', rangeCell({ allowed: ok, end: isStart || isEnd, today, cursor: iso === cursorISO }))}
                    >
                      {cellRender
                        ? cellRender(iso, { date: d, type: 'date', today, selected: isStart || isEnd, disabled: !ok, inRange: Boolean(within), start: isStart, end: isEnd })
                        : d.getDate()}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    );
  };

  // each input is named: the Form.Item label (when there is one) + "Start date" / "End date"
  const inputName = (which: 0 | 1) => {
    if (which === 0 && (ariaLabel || ariaLabelledby)) return { 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby };
    return labelId ? { 'aria-labelledby': `${labelId} ${nameIds[which]}` } : { 'aria-label': which === 0 ? locale.startPlaceholder : locale.endPlaceholder };
  };

  const input = (which: 0 | 1) => (
    <span className={RANGE_PICKER_PARTS.inputBox}>
      <input
        ref={inputs[which]}
        id={which === 0 ? id : undefined}
        value={texts[which]}
        placeholder={placeholder?.[which] ?? (which === 0 ? locale.startPlaceholder : locale.endPlaceholder)}
        disabled={disabled}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? `${baseId}-panel` : undefined}
        // focus stays in the input: name the day the arrow keys moved to
        aria-activedescendant={open && active === which && cursorShown ? cellId(cursorISO) : undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy(which === 0 && ownDescribedBy, item.describedBy, hintId, error && errorId)}
        {...inputName(which)}
        onFocus={() => setActive(which)}
        onChange={onText(which)}
        onKeyDown={onKeyDown(which)}
        onBlur={() => !open && applyTexts()}
        {...slot('input', RANGE_PICKER_PARTS.input)}
        {...(which === 0 ? inputRest : {})}
      />
      {/* a bar under the input being filled */}
      {open && active === which && <span aria-hidden="true" className={RANGE_PICKER_PARTS.activeBar} />}
    </span>
  );

  return (
    <>
      <span
        ref={boxRef}
        role="group"
        aria-label={labelId ? undefined : (ariaLabel ?? locale.rangeLabel)}
        aria-labelledby={labelId}
        onMouseDown={(e) => {
          // a press on the box (not on an input) opens the panel on the start input
          const target = e.target as Element;
          if (target.tagName !== 'INPUT' && !target.closest('button')) {
            e.preventDefault();
            inputs[active].current?.focus();
            openPanel(active);
          }
        }}
        onClick={(e) => (e.target as Element).tagName === 'INPUT' && openPanel(e.target === inputs[1].current ? 1 : 0)}
        {...slot('root', pickerRoot({ size, status: invalid ? 'error' : status, disabled, variant, active: open }))}
      >
        {input(0)}
        <span aria-hidden="true" {...slot('separator', RANGE_PICKER_PARTS.separator)}>
          →
        </span>
        {input(1)}
        <span id={hintId} className={RANGE_PICKER_PARTS.hint}>
          {hint}
        </span>
        <span id={nameIds[0]} hidden>
          {locale.startPlaceholder}
        </span>
        <span id={nameIds[1]} hidden>
          {locale.endPlaceholder}
        </span>
        <Calendar {...slot('suffix', pickerSuffix(Boolean(clearable)))} />
        {clearable && (
          <button
            type="button"
            aria-label={locale.clear}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              change(null);
              setTexts(['', '']);
              setError(null);
              close();
            }}
            {...slot('clear', RANGE_PICKER_PARTS.clear)}
          >
            <CircleX />
          </button>
        )}
      </span>
      {error && (
        <span id={errorId} role="alert" {...slot('message', RANGE_PICKER_PARTS.message)}>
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
            aria-label={locale.rangeLabel}
            onMouseDown={(e) => e.preventDefault()} // keep focus in the input
            {...slot('popup', RANGE_PICKER_PARTS.popup, popupPlacement(pos))}
          >
            {presetList.length > 0 && (
              <ul {...slot('presets', RANGE_PICKER_PARTS.presets)}>
                {presetList.map((p) => {
                  const range = presetRange(p, undefined, weekStart);
                  const on = isPreset(value, p, undefined, weekStart);
                  return (
                    <li key={presetLabel(p)}>
                      <button
                        type="button"
                        disabled={!range || !allowed(range[0]) || !allowed(range[1])}
                        onMouseEnter={() => !draft && range && setHover(range)}
                        onMouseLeave={() => !draft && setHover(null)}
                        onClick={() => range && commit(range)}
                        {...slot('preset', rangePreset(on))}
                      >
                        {presetLabel(p)}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className={RANGE_PICKER_PARTS.main}>
              <div className={RANGE_PICKER_PARTS.months} onMouseLeave={() => !Array.isArray(hover) && setHover(null)}>
                {month(view, false)}
                {month(addMonths(view, 1), true)}
              </div>
              {renderExtraFooter && <div {...slot('extra', RANGE_PICKER_PARTS.extra)}>{renderExtraFooter()}</div>}
              <div {...slot('footer', RANGE_PICKER_PARTS.footer)} aria-live="polite">
                {notice ? (
                  <span>{notice}</span>
                ) : draft ? (
                  <span>{locale.pickEnd}</span>
                ) : preview ? (
                  <>
                    <span className={RANGE_PICKER_PARTS.footerRange}>
                      {show(preview[0])} → {show(preview[1])}
                    </span>
                    <span className={RANGE_PICKER_PARTS.footerDays}>{locale.days(daysBetween(preview[0], preview[1]))}</span>
                  </>
                ) : (
                  <span>{hint}</span>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
