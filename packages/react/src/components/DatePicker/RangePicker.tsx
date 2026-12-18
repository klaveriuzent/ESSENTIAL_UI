import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CircleX } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { computePosition } from '@klaveriuzent/essential-ui-core/floating.js';
import { useEscapeLayer } from '../../lib/overlay.ts';
import { useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { RANGE_PICKER_PARTS, pickerNav as navButtonClass, pickerRoot, pickerSuffix, popupPlacement, rangeBand, rangeCell, rangePanel, rangePreset } from '@klaveriuzent/essential-ui-core/recipes/date-picker.js';
import { DEFAULT_PRESETS, addDays, addMonths, isPreset, monthGrid, orderRange, parseISO, presetRange, startOfToday, toISO } from '@klaveriuzent/essential-ui-core/DatePicker/dates.js';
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
  | 'footer';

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
   * Or a list of built-in names and { label, value }; weeks run Monday to Sunday
   */
  presets?: boolean | RangePickerPreset[];
  /** Empty texts of both inputs. @default ['Start date', 'End date'] */
  placeholder?: [string, string];
  /** Earliest selectable date */
  min?: string;
  /** Latest selectable date */
  max?: string;
  /** Clear button. @default true */
  allowClear?: boolean;
  /** Texts: placeholders, months, weekdays, presets (label per name), days(n), pickEnd */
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
  const locale = useComponentLocale('RangePicker', DEFAULT_LOCALE, localeProp);
  // size / disabled / variant: own prop > Form > ConfigProvider preset (not the merged props, so a preset stays under the Form)
  const preset = useFieldPreset('DatePicker.RangePicker');
  const field = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
  const { size, status, disabled, variant, id } = field;
  const [value, setValue] = useControlled<DateRangeValue | null>(valueProp, defaultValue);
  const [open, setOpen] = useState(false);
  useEscapeLayer(open);
  const [active, setActive] = useState<0 | 1>(0); // the input being filled: 0 start, 1 end
  const [texts, setTexts] = useState<[string, string]>(() => [value?.[0] ?? '', value?.[1] ?? '']);
  const [draft, setDraft] = useState<string | null>(null); // the first picked day, while waiting for the second
  const [hover, setHover] = useState<string | DateRangeValue | null>(null); // day (or preset range) under the pointer
  const [cursor, setCursor] = useState(() => parseISO(value?.[0]) ?? startOfToday()); // keyboard day
  const [view, setView] = useState(() => firstOfMonth(cursor)); // first month shown
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const boxRef = useRef<HTMLSpanElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)];
  const baseId = useId();
  const cellId = (iso: string) => `${baseId}-${iso}`;

  useEffect(() => setTexts([value?.[0] ?? '', value?.[1] ?? '']), [value?.[0], value?.[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  const allowed = (iso: string) => (!min || iso >= min) && (!max || iso <= max);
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
      if (d >= addMonths(v, 2)) return firstOfMonth(addMonths(d, -1));
      return v;
    });

  const openPanel = (which: 0 | 1) => {
    setActive(which);
    if (disabled || open) return;
    const start = parseISO(value?.[which]) ?? parseISO(value?.[0]) ?? startOfToday();
    setCursor(start);
    setView(firstOfMonth(which === 1 && value ? addMonths(start, -1) : start));
    setDraft(null);
    setHover(null);
    setPos(null);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    setDraft(null);
    setHover(null);
  };

  /** Keep typed dates when both are valid and allowed; otherwise go back to the value. */
  const applyTexts = () => {
    const [a, b] = texts;
    if (a === '' && b === '') {
      if (value) change(null);
    } else if (parseISO(a) && parseISO(b) && allowed(a) && allowed(b)) {
      const next = orderRange(a, b);
      if (next[0] !== value?.[0] || next[1] !== value?.[1]) change(next);
      else setTexts(next);
    } else setTexts([value?.[0] ?? '', value?.[1] ?? '']);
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
    setTexts(range);
    close();
  };

  const pick = (d: Date) => {
    const iso = toISO(d);
    if (!allowed(iso)) return;
    setCursor(d);
    if (draft) commit(orderRange(draft, iso));
    else if (active === 1 && value) commit(orderRange(value[0], iso)); // changing only the end
    else {
      setDraft(iso);
      setTexts([iso, '']);
      setActive(1);
    }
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
    document.addEventListener('mousedown', onDown);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', onMove, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [open, finish, place]);

  const onText = (which: 0 | 1) => (e: ChangeEvent<HTMLInputElement>) => {
    const t = e.target.value;
    setTexts((old) => (which === 0 ? [t, old[1]] : [old[0], t]));
    const d = parseISO(t);
    if (d) {
      setCursor(d);
      showMonthOf(d);
    }
    if (!open) openPanel(which);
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
    if (moves[e.key]) {
      e.preventDefault();
      const d = addDays(cursor, moves[e.key]);
      setCursor(d);
      setHover(toISO(d));
      showMonthOf(d);
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      const d = addMonths(cursor, (e.key === 'PageUp' ? -1 : 1) * (e.shiftKey ? 12 : 1));
      setCursor(d);
      showMonthOf(d);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const [a, b] = texts;
      if (parseISO(a) && parseISO(b) && (a !== value?.[0] || b !== value?.[1])) finish();
      else {
        pick(cursor);
        if (!draft && !(active === 1 && value)) inputs[1].current?.focus();
      }
    } else if (e.key === 'Escape') {
      close();
      setTexts([value?.[0] ?? '', value?.[1] ?? '']);
    } else if (e.key === 'Tab' && (which === 1 || e.shiftKey)) {
      finish();
    }
  };

  // what the calendar highlights: the draft + hovered day, a hovered preset, or the value
  const preview = Array.isArray(hover) ? hover : draft ? orderRange(draft, hover ?? draft) : value;
  const todayISO = toISO(startOfToday());
  const cursorISO = toISO(cursor);
  // the keyboard day has a cell only while its month is one of the two shown
  const cursorShown = cursor >= view && cursor < addMonths(view, 2);
  const clearable = allowClear && (value || texts[0] || texts[1]) && !disabled;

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

  const month = (first: Date, second: boolean) => (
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
      <div role="grid" aria-label={`${locale.months[first.getMonth()]} ${first.getFullYear()}`} {...slot('body', RANGE_PICKER_PARTS.body)}>
        {locale.weekdays.map((w, i) => (
          <span key={i} role="columnheader" {...slot('weekday', RANGE_PICKER_PARTS.weekday)}>
            {w}
          </span>
        ))}
        {monthGrid(first).map((d) => {
          const iso = toISO(d);
          const outside = d.getMonth() !== first.getMonth();
          if (outside) return <span key={iso} aria-hidden="true" />;
          const ok = allowed(iso);
          const [a, b] = preview ?? [];
          const isStart = iso === a;
          const isEnd = iso === b;
          const within = a && b && iso > a && iso < b;
          return (
            <div key={iso} className={RANGE_PICKER_PARTS.day}>
              {/* the band between the two ends; half a cell at each end so the band meets the circles */}
              {a && b && a !== b && (within || isStart || isEnd) && (
                <span aria-hidden="true" className={rangeBand(isStart, isEnd)} />
              )}
              <button
                type="button"
                id={cellId(iso)}
                tabIndex={-1}
                role="gridcell"
                aria-selected={isStart || isEnd || within || undefined}
                aria-disabled={!ok || undefined}
                aria-current={iso === todayISO ? 'date' : undefined}
                onClick={() => pick(d)}
                onMouseEnter={() => ok && (draft || !Array.isArray(hover)) && setHover(iso)}
                {...slot('cell', rangeCell({ allowed: ok, end: isStart || isEnd, today: iso === todayISO, cursor: iso === cursorISO }))}
              >
                {cellRender
                  ? cellRender(iso, { date: d, type: 'date', today: iso === todayISO, selected: isStart || isEnd, disabled: !ok, inRange: Boolean(within), start: isStart, end: isEnd })
                  : d.getDate()}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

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
        aria-invalid={status === 'error' || undefined}
        onFocus={() => setActive(which)}
        onChange={onText(which)}
        onKeyDown={onKeyDown(which)}
        onBlur={() => !open && applyTexts()}
        {...slot('input', RANGE_PICKER_PARTS.input)}
        {...(which === 0 ? rest : {})}
      />
      {/* a bar under the input being filled */}
      {open && active === which && <span aria-hidden="true" className={RANGE_PICKER_PARTS.activeBar} />}
    </span>
  );

  return (
    <>
      <span
        ref={boxRef}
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
        {...slot('root', pickerRoot({ size, status, disabled, variant, active: open }))}
      >
        {input(0)}
        <span aria-hidden="true" {...slot('separator', RANGE_PICKER_PARTS.separator)}>
          →
        </span>
        {input(1)}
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
              close();
            }}
            {...slot('clear', RANGE_PICKER_PARTS.clear)}
          >
            <CircleX />
          </button>
        )}
      </span>

      {open &&
        createPortal(
          <div
            data-popup
            ref={panelRef}
            id={`${baseId}-panel`}
            role="dialog"
            onMouseDown={(e) => e.preventDefault()} // keep focus in the input
            {...slot('popup', RANGE_PICKER_PARTS.popup, popupPlacement(pos))}
          >
            {presetList.length > 0 && (
              <ul {...slot('presets', RANGE_PICKER_PARTS.presets)}>
                {presetList.map((p) => {
                  const range = presetRange(p);
                  const on = isPreset(value, p);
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
              <div
                {...slot('footer', RANGE_PICKER_PARTS.footer)}
                aria-live="polite"
              >
                {draft ? (
                  <span>{locale.pickEnd}</span>
                ) : preview ? (
                  <>
                    <span className={RANGE_PICKER_PARTS.footerRange}>
                      {preview[0]} → {preview[1]}
                    </span>
                    <span className={RANGE_PICKER_PARTS.footerDays}>{locale.days(daysBetween(preview[0], preview[1]))}</span>
                  </>
                ) : (
                  <span>&nbsp;</span>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
