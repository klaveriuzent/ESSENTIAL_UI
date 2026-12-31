import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import Button from '../Button/Button.tsx';
import { useControlled } from '../Form/context.ts';
import { FloatingTrigger } from '../Popover/Popover.tsx';
import Radio from '../Radio/Radio.tsx';
import { addMonths, clampDate, inRange, monthKey, monthMatrix, moveDate, moveMonth, parseISO, readableTextOn, splitItems, toISO, weekdayOrder } from '@klaveriuzent/essential-ui-core/Calendar/calendarUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { HTMLAttributes, Key, KeyboardEvent, ReactNode } from 'react';
import type { PartProps, Slot } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronLeft, ChevronRight };

const DEFAULT_LOCALE = {
  today: 'Today',
  month: 'Month',
  year: 'Year',
  view: 'View',
  prevMonth: 'Previous month',
  nextMonth: 'Next month',
  prevYear: 'Previous year',
  nextYear: 'Next year',
  months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  weekdaysNarrow: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
  weekdaysLong: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  weekStart: 0,
  more: (n: number) => `+${n} more`,
  events: (n: number) => `${n} ${n === 1 ? 'event' : 'events'}`,
  dayEvents: (date: string) => `Events on ${date}`,
  loading: 'Loading events…',
  noEvents: 'No events this month.',
};

/** Width below which a fullscreen month turns into a list of days with their events. */
const NARROW_WIDTH = 640;

// Full class strings so Tailwind finds them.
const EVENT_COLORS: Partial<Record<string, { chip: string; dot: string }>> & Record<'primary', { chip: string; dot: string }> = {
  primary: { chip: 'bg-primary/10 text-primary-strong dark:bg-primary/20 dark:text-primary-light', dot: 'bg-primary' },
  success: { chip: 'bg-success/10 text-success-strong dark:bg-success/20 dark:text-success-light', dot: 'bg-success' },
  warning: { chip: 'bg-warning/15 text-amber-700 dark:bg-warning/20 dark:text-warning', dot: 'bg-warning' },
  danger: { chip: 'bg-danger/10 text-danger-strong dark:bg-danger/20 dark:text-danger-light', dot: 'bg-danger' },
  info: { chip: 'bg-info/15 text-cyan-700 dark:bg-info/20 dark:text-info', dot: 'bg-info' },
  default: { chip: 'bg-black/[0.05] text-ink/80 dark:bg-white/10 dark:text-ink-dark/80', dot: 'bg-ink/40 dark:bg-ink-dark/40' },
};

const todayISO = () => toISO(new Date());

/** The built-in look of an event color name (undefined for a CSS color or no color). */
const colorOf = (color: string | undefined) => (color === undefined ? undefined : EVENT_COLORS[color]);

/** Display mode of a Calendar: days of a month, or the 12 months of a year. */
export type CalendarMode = 'month' | 'year';

/** An event shown in its day's cell; other fields pass through to onEventClick. */
export interface CalendarEvent {
  /** Day of the event, 'YYYY-MM-DD' (a longer ISO string is cut to the date) */
  date: string;
  /** Text of the event line */
  title: string;
  /** primary, success, warning, danger, info, default, or a CSS color. @default 'primary' */
  color?: string;
  /** React key of the line; the index without it */
  key?: Key;
}

/** What cellRender / fullCellRender receive about a cell. */
export interface CalendarCellInfo {
  /** 'date' in the month view, 'month' in the year view */
  type: 'date' | 'month';
  date: Date;
  /** The cell is today (or the current month) */
  today: boolean;
  /** The day belongs to the shown month (always true for months) */
  inView: boolean;
  selected: boolean;
}

/** What headerRender receives: the shown date and mode, and functions that run the navigation. */
export interface CalendarHeaderInfo {
  date: string;
  mode: CalendarMode;
  title: string;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onModeChange: (mode: CalendarMode) => void;
}

/** Parts of a Calendar (data-slot="calendar-<part>"). */
export type CalendarPart = 'root' | 'header' | 'title' | 'grid' | 'weekday' | 'cell' | 'cell-date' | 'cell-content' | 'event';

export interface CalendarProps<E extends CalendarEvent = CalendarEvent>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'onSelect' | 'className' | 'style'>,
    PartProps<CalendarPart> {
  /** Selected date, 'YYYY-MM-DD' */
  value?: string | null;
  /** Selected date, 'YYYY-MM-DD' */
  defaultValue?: string | null;
  /** Selected date changed */
  onChange?: (date: string) => void;
  /** Every pick of a date / month, also the same date */
  onSelect?: (date: string, info: { source: 'date' | 'month' }) => void;
  /** Shown month or mode changed */
  onPanelChange?: (date: string, mode: CalendarMode) => void;
  /** Days of a month, or the 12 months of a year (controlled) */
  mode?: CalendarMode;
  /** Starting mode. @default 'month' */
  defaultMode?: CalendarMode;
  /** Big cells with room for events; false = a small calendar (events become dots). @default true */
  fullscreen?: boolean;
  /** Events per date. color: primary, success, warning, danger, info, default, or a CSS color */
  events?: E[];
  /** Event lines per cell before "+n more" (opens the full list). @default 3 */
  maxEvents?: number;
  /** An event was clicked */
  onEventClick?: { bivarianceHack(event: E): void }['bivarianceHack'];
  /** Extra content in a cell; info.type 'date' or 'month' */
  cellRender?: (date: string, info: CalendarCellInfo) => ReactNode;
  /** Your own content for the whole cell, replacing the built-in day number and events. The cell can still be clicked and picked with the keyboard */
  fullCellRender?: (date: string, info: CalendarCellInfo) => ReactNode;
  /** Your own header, replacing the title, arrows and Month / Year switch. onPrev / onNext / onToday / onModeChange run the navigation */
  headerRender?: (info: CalendarHeaderInfo) => ReactNode;
  /** Dates that cannot be picked; return a text (e.g. 'Public holiday') to show and read out the reason */
  disabledDate?: (date: string, d: Date) => boolean | string;
  /** Earliest and latest selectable date; navigation is limited too */
  validRange?: [string, string];
  /** First day of the week: 0 = Sunday, 1 = Monday. @default locale.weekStart (0 in English, 1 in Indonesian) */
  firstDayOfWeek?: number;
  /** Events are still loading (e.g. per shown month): the grid is busy and a loading text shows */
  loading?: boolean;
  /** A fullscreen month narrower than 640 px shows a list of days with their events instead of the grid. @default true */
  responsive?: boolean;
  /** Texts: today, month, year, view, months, monthsShort, weekdays, weekdaysNarrow, weekdaysLong, weekStart, more(n), events(n), dayEvents(date), loading, noEvents, prev/next */
  locale?: ComponentLocaleProp<'Calendar'>;
  /** Grid name for screen readers */
  'aria-label'?: string;
}

/** One event line: a colored chip with the title (or a dot in the small calendar). */
function EventChip<E extends CalendarEvent>({
  event,
  onClick,
  slot,
  tabIndex,
  wrap = false,
}: {
  event: E;
  onClick?: (event: E) => void;
  slot: Slot<'event'>;
  tabIndex?: number;
  wrap?: boolean;
}) {
  const color = colorOf(event.color) ?? EVENT_COLORS.primary;
  // a CSS color: black or white text, whichever reads better on it
  const custom = event.color && !colorOf(event.color) ? { background: event.color, color: readableTextOn(event.color) } : undefined;
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      tabIndex={onClick ? tabIndex : undefined}
      onClick={
        onClick &&
        ((e) => {
          e.stopPropagation();
          onClick(event);
        })
      }
      title={wrap ? undefined : event.title}
      {...slot('event', cx('flex min-h-6 w-full min-w-0 items-center gap-1.5 rounded px-1.5 py-0.5 text-left text-xs leading-4', !custom && color.chip, onClick && 'cursor-pointer hover:brightness-95 dark:hover:brightness-125'), custom)}
    >
      <span className={wrap ? 'break-words' : 'truncate'}>{event.title}</span>
    </Tag>
  );
}

/**
 * A month (or year) calendar for schedules: delivery dates, invoice due dates, approver leave.
 * Values are 'YYYY-MM-DD' strings, like DatePicker's.
 *
 * @param {string} value / defaultValue      selected date
 * @param {(date: string) => void} onChange   selected date changed
 * @param {(date: string, info: { source: 'date'|'month' }) => void} onSelect   any pick, also the same date
 * @param {(date: string, mode) => void} onPanelChange   shown month / mode changed
 * @param {'month'|'year'} mode / defaultMode   days of a month, or the 12 months of a year
 * @param {boolean} fullscreen     big cells with room for events (default) or a small card
 * @param {{ date, title, color?, key? }[]} events   shown in their day's cell; color: theme name or CSS color
 * @param {number} maxEvents       lines per cell before "+n more" (default 3)
 * @param {(event) => void} onEventClick
 * @param {(date: string, info) => ReactNode} cellRender   extra content in a cell; info.type 'date' | 'month'
 * @param {(date: string, info) => ReactNode} fullCellRender   the whole content of a cell instead of the
 *                                 built-in number and events (the cell itself still selects and takes focus)
 * @param {(info: { date, mode, title, onPrev, onNext, onToday, onModeChange }) => ReactNode} headerRender
 *                                 your own header instead of the built-in title, arrows and Month / Year switch
 * @param {(date: string) => boolean | string} disabledDate   a string is the reason, shown and read out
 * @param {[string, string]} validRange   earliest and latest selectable date
 * @param {number} firstDayOfWeek   0 = Sunday, 1 = Monday (default: locale.weekStart)
 * @param {boolean} loading        events are loading: busy grid and a loading text
 * @param {boolean} responsive     a fullscreen month under 640 px wide becomes a list of days (default true)
 * @param {object} locale
 * @param {object} classNames / styles   class / style per part: root, header, title, grid, weekday, cell,
 *                                 cell-date (the day number or month name), cell-content (events and
 *                                 cellRender), event
 * Other props (data-*, id, ...) reach the root. Defaults for every Calendar can come from
 * <ConfigProvider components={{ Calendar: {...} }}>.
 */
export default function Calendar<E extends CalendarEvent = CalendarEvent>(props: CalendarProps<E>) {
  const {
    value: valueProp,
    defaultValue,
    onChange,
    onSelect,
    onPanelChange,
    mode: modeProp,
    defaultMode = 'month',
    fullscreen = true,
    events,
    maxEvents = 3,
    onEventClick,
    cellRender,
    disabledDate,
    validRange,
    firstDayOfWeek: firstDayProp,
    loading = false,
    responsive = true,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    fullCellRender,
    headerRender,
    'aria-label': ariaLabel,
    ...rest
  } = useComponentProps('Calendar', props);
  const slot = slots('calendar', { className, style, classNames, styles });
  const { ChevronLeft, ChevronRight } = useIcons(ICONS);
  const locale = useComponentLocale('Calendar', DEFAULT_LOCALE, localeProp);
  const firstDayOfWeek = firstDayProp ?? locale.weekStart ?? 0;
  const weekdayLong = (d: Date) => locale.weekdaysLong?.[d.getDay()] ?? locale.weekdays[d.getDay()];
  const [value, setValue] = useControlled<string | null>(valueProp, defaultValue ?? null);
  const [mode, setMode] = useControlled<CalendarMode>(modeProp, defaultMode);
  // the highlighted (keyboard) date; the panel shows its month / year (today always parses; new Date() only satisfies the type)
  const [focus, setFocus] = useState(() => clampDate(parseISO(value) ?? parseISO(todayISO()) ?? new Date(), validRange));
  const [keyboard, setKeyboard] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  // the day whose "+n more" list is open
  const [moreOpen, setMoreOpen] = useState<string | null>(null);
  const [width, setWidth] = useState(0);

  // the root's width picks the grid or the list (0 = not measured yet: the grid)
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    setWidth(Math.floor(el.getBoundingClientRect().width));
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // "+n more" opened: FloatingTrigger focuses its first button; a list without buttons takes the focus itself
  useEffect(() => {
    if (!moreOpen) return;
    const id = requestAnimationFrame(() => {
      const el = moreRef.current;
      if (el && !el.contains(document.activeElement)) el.focus();
    });
    return () => cancelAnimationFrame(id);
  }, [moreOpen]);

  // a new value from outside shows its month
  useEffect(() => {
    const d = parseISO(value);
    if (d) setFocus(d);
  }, [value]);

  // keyboard moves: focus the new cell once it is rendered
  useEffect(() => {
    if (!keyboard) return;
    const key = mode === 'year' ? monthKey(focus) : toISO(focus);
    gridRef.current?.querySelector<HTMLElement>(`[data-cell="${key}"]`)?.focus({ preventScroll: false });
  }, [focus, mode, keyboard]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, E[]>();
    for (const e of events ?? []) {
      const k = String(e.date).slice(0, 10);
      const list = map.get(k);
      if (list) list.push(e);
      else map.set(k, [e]);
    }
    return map;
  }, [events]);

  const today = todayISO();
  // cells and today always hold a valid date, so parseISO gives a Date here
  // false = can be picked; true = cannot; a string = cannot, with its reason
  const blocked = (iso: string): boolean | string => {
    if (!inRange(iso, validRange)) return true;
    const r = disabledDate?.(iso, parseISO(iso) as Date);
    return typeof r === 'string' ? r || true : !!r;
  };
  const isDisabled = (iso: string) => blocked(iso) !== false;

  const showPanel = (d: Date, nextMode: CalendarMode = mode) => {
    const next = clampDate(d, validRange);
    const changed = monthKey(next) !== monthKey(focus) || nextMode !== mode;
    setFocus(next);
    if (changed) onPanelChange?.(toISO(next), nextMode);
  };

  const pick = (iso: string, source: 'date' | 'month' = 'date') => {
    if (source === 'date' && isDisabled(iso)) return;
    if (source === 'month') {
      // a month in the year view: open that month
      const d = new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, 1);
      setMode('month');
      showPanel(d, 'month');
      onSelect?.(toISO(d), { source });
      return;
    }
    // picked cells always hold a valid date; `focus` only satisfies the type
    const picked = parseISO(iso) ?? focus;
    setFocus(picked);
    if (iso !== value) {
      setValue(iso);
      onChange?.(iso);
    }
    if (monthKey(picked) !== monthKey(focus)) onPanelChange?.(iso, mode);
    onSelect?.(iso, { source });
  };

  const step = (n: number) => showPanel(mode === 'year' ? addMonths(focus, n * 12) : addMonths(focus, n));
  const canStep = (n: number) => {
    if (!validRange) return true;
    const target = mode === 'year' ? String(focus.getFullYear() + n) : monthKey(addMonths(focus, n));
    return inRange(target.length === 4 ? `${target}-${n < 0 ? '12' : '01'}` : target, validRange);
  };

  const onGridKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.getAttribute('role') !== 'gridcell') {
      // keys of a button inside a cell (an event, "+n more") are its own; Escape goes back to the cell
      const cell = target.closest<HTMLElement>('[role="gridcell"]');
      if (e.key === 'Escape' && cell && !moreOpen) {
        e.preventDefault();
        cell.focus();
      }
      return;
    }
    if (e.key === 'F2') {
      // into the cell: its first event or "+n more"
      const inner = target.querySelector<HTMLElement>('button');
      if (inner) {
        e.preventDefault();
        inner.focus();
      }
      return;
    }
    const next = mode === 'year' ? moveMonth(focus, e.key) : moveDate(focus, e.key, { firstDay: firstDayOfWeek, shift: e.shiftKey });
    if (next) {
      e.preventDefault();
      setKeyboard(true);
      showPanel(next);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      pick(mode === 'year' ? monthKey(focus) : toISO(focus), mode === 'year' ? 'month' : 'date');
    }
  };

  const title = mode === 'year' ? String(focus.getFullYear()) : `${locale.months[focus.getMonth()]} ${focus.getFullYear()}`;
  const iconBtn = 'size-8 justify-center p-0';

  const changeMode = (m: CalendarMode) => {
    setMode(m);
    onPanelChange?.(toISO(focus), m);
  };
  const header = headerRender ? (
    <div {...slot('header', fullscreen ? 'mb-3' : 'mb-2 px-1')}>
      {headerRender({ date: toISO(focus), mode, title, onPrev: () => step(-1), onNext: () => step(1), onToday: () => pick(today), onModeChange: changeMode })}
    </div>
  ) : (
    <div {...slot('header', cx('flex flex-wrap items-center gap-2', fullscreen ? 'mb-3' : 'mb-2 px-1'))}>
      <h3 {...slot('title', cx('mr-auto font-semibold', fullscreen ? 'text-lg' : 'text-sm'))} aria-live="polite">
        {title}
      </h3>
      <div className="flex items-center gap-1">
        <Button type="text" size="small" className={iconBtn} icon={<ChevronLeft />} disabled={!canStep(-1)} onClick={() => step(-1)} aria-label={mode === 'year' ? locale.prevYear : locale.prevMonth} />
        {fullscreen && (
          <Button size="small" onClick={() => pick(today)} disabled={isDisabled(today)}>
            {locale.today}
          </Button>
        )}
        <Button type="text" size="small" className={iconBtn} icon={<ChevronRight />} disabled={!canStep(1)} onClick={() => step(1)} aria-label={mode === 'year' ? locale.nextYear : locale.nextMonth} />
      </div>
      <Radio.Group
        aria-label={locale.view}
        optionType="button"
        size="small"
        value={mode}
        onChange={(e) => changeMode(e.target.value as CalendarMode)} // the options are the two modes
        options={[
          { label: locale.month, value: 'month' },
          { label: locale.year, value: 'year' },
        ]}
      />
    </div>
  );

  const days = monthMatrix(focus, firstDayOfWeek);
  const shownMonth = focus.getMonth();
  // drop trailing weeks that hold only next month's days
  const weeks: Date[][] = [];
  for (let w = 0; w < 6; w++) {
    const week = days.slice(w * 7, w * 7 + 7);
    if (w < 4 || week.some((d) => d.getMonth() === shownMonth)) weeks.push(week);
  }

  /** Name of a day for screen readers: weekday, date, number and titles of its events, and why it cannot be picked. */
  const dayLabel = (d: Date, list: E[], reason?: string) => {
    let label = `${weekdayLong(d)}, ${d.getDate()} ${locale.months[d.getMonth()]} ${d.getFullYear()}`;
    if (list.length) label += `, ${locale.events(list.length)}: ${list.map((e) => e.title).join('; ')}`;
    if (reason) label += `. ${reason}`;
    return label;
  };

  const dayCell = (d: Date) => {
    const iso = toISO(d);
    const inMonth = d.getMonth() === shownMonth;
    const selected = iso === value;
    const isToday = iso === today;
    const block = blocked(iso);
    const disabled = block !== false;
    const reason = typeof block === 'string' ? block : undefined;
    const focused = iso === toISO(focus);
    // the focused cell's buttons follow it in the Tab order; other cells' buttons are reached with F2
    const innerTab = focused ? 0 : -1;
    const list = eventsByDay.get(iso) ?? [];
    const { shown, more } = splitItems(list, maxEvents);
    const info: CalendarCellInfo = { type: 'date', date: d, today: isToday, inView: inMonth, selected };
    const extra = fullCellRender ? null : cellRender?.(iso, info);

    const number = (
      <span
        {...slot(
          'cell-date',
          cx(
            'inline-flex items-center justify-center rounded-full tabular-nums',
            fullscreen ? 'size-7 self-end text-sm' : 'size-8 text-sm',
            // days of the neighbouring months: only the number is muted, their events keep full contrast
            !inMonth && !isToday && !selected && 'text-ink/65 dark:text-ink-dark/65',
            disabled && fullscreen && 'opacity-40',
            isToday && !selected && 'font-semibold text-primary ring-1 ring-primary dark:text-primary-light dark:ring-primary-light',
            selected && 'bg-primary font-semibold text-white'
          )
        )}
      >
        {d.getDate()}
      </span>
    );

    return (
      <div
        key={iso}
        role="gridcell"
        data-cell={iso}
        tabIndex={focused ? 0 : -1}
        aria-selected={selected}
        aria-disabled={disabled || undefined}
        aria-current={isToday ? 'date' : undefined}
        aria-label={dayLabel(d, list, reason)}
        title={reason}
        onClick={() => {
          setKeyboard(false);
          pick(iso);
        }}
        {...slot(
          'cell',
          cx(
            'group/cell relative outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-primary dark:focus-visible:ring-primary-light focus-visible:ring-inset',
            disabled ? 'cursor-not-allowed bg-black/[0.03] dark:bg-white/[0.03]' : 'cursor-pointer',
            fullscreen
              ? cx(
                  'flex min-h-28 min-w-0 flex-col gap-1 border-t-2 p-1.5 transition-colors',
                  selected ? 'border-primary bg-primary/[0.06] dark:bg-primary/15' : 'border-line dark:border-line-dark',
                  !disabled && !selected && 'hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                )
              : cx('flex h-10 flex-col items-center justify-center', !disabled && !selected && '[&>span:first-child]:hover:bg-black/[0.06] dark:[&>span:first-child]:hover:bg-white/10'),
            disabled && !fullscreen && 'opacity-40'
          )
        )}
      >
        {fullCellRender ? (
          fullCellRender(iso, info)
        ) : (
          <>
            {number}
            {fullscreen ? (
              <div {...slot('cell-content', 'flex min-w-0 flex-col gap-0.5')}>
                {shown.map((ev, i) => (
                  <EventChip key={ev.key ?? i} event={ev} onClick={onEventClick} slot={slot} tabIndex={innerTab} />
                ))}
                {more > 0 && (
                  // clicks inside the "+n more" popup (rendered in a portal) and on its button must not select the day.
                  // Keys are not stopped here (that would hide Escape from the popup's document listener): the grid
                  // only acts on keys of its cells
                  <div onClick={(e) => e.stopPropagation()}>
                    <FloatingTrigger
                      trigger="click"
                      placement="bottom"
                      role="dialog"
                      zIndex={1030}
                      open={moreOpen === iso}
                      onOpenChange={(o) => setMoreOpen(o ? iso : null)}
                      autoFocusPanel
                      panelAttrs={{ 'aria-label': locale.dayEvents(`${d.getDate()} ${locale.months[d.getMonth()]}`) }}
                      panelClassName="rounded-lg border border-line bg-surface text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark"
                      arrowClassName="border border-line bg-surface dark:border-line-dark dark:bg-surface-dark"
                      popup={
                        <div ref={moreRef} tabIndex={-1} className="flex w-56 flex-col gap-1 p-2 outline-none">
                          <div className="px-1 pb-1 text-xs font-medium text-ink/65 dark:text-ink-dark/65">
                            {weekdayLong(d)}, {d.getDate()} {locale.months[d.getMonth()]}
                          </div>
                          {list.map((ev, i) => (
                            <EventChip key={ev.key ?? i} event={ev} onClick={onEventClick} slot={slot} wrap />
                          ))}
                        </div>
                      }
                    >
                      <button
                        type="button"
                        tabIndex={innerTab}
                        aria-expanded={moreOpen === iso}
                        aria-haspopup="dialog"
                        className="min-h-6 w-full cursor-pointer rounded px-1.5 py-0.5 text-left text-xs text-ink/65 hover:bg-black/[0.05] hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark"
                      >
                        {locale.more(more)}
                      </button>
                    </FloatingTrigger>
                  </div>
                )}
                {reason && <span className="truncate px-1.5 text-xs text-ink/65 dark:text-ink-dark/65">{reason}</span>}
                {extra}
              </div>
            ) : (
              (list.length > 0 || extra) && (
                <span {...slot('cell-content', 'flex h-1.5 items-center gap-0.5')} aria-hidden="true">
                  {list.slice(0, 3).map((ev, i) => (
                    // small calendar: up to three colored dots instead of titles
                    <span key={i} className={cx('size-1 rounded-full', (colorOf(ev.color) ?? EVENT_COLORS.primary).dot)} />
                  ))}
                  {extra}
                </span>
              )
            )}
          </>
        )}
      </div>
    );
  };

  const monthCell = (m: number) => {
    const d = new Date(focus.getFullYear(), m, 1);
    const key = monthKey(d);
    const selected = value?.slice(0, 7) === key;
    const isNow = today.slice(0, 7) === key;
    const disabled = !inRange(key, validRange);
    const count = [...eventsByDay.entries()].reduce((n, [k, l]) => (k.startsWith(key) ? n + l.length : n), 0);
    const info: CalendarCellInfo = { type: 'month', date: d, today: isNow, inView: true, selected };
    const extra = fullCellRender ? null : cellRender?.(key, info);
    return (
      <div
        key={key}
        role="gridcell"
        data-cell={key}
        tabIndex={key === monthKey(focus) ? 0 : -1}
        aria-selected={selected}
        aria-disabled={disabled || undefined}
        aria-current={isNow ? 'date' : undefined}
        aria-label={[`${locale.months[m]} ${d.getFullYear()}`, count > 0 && locale.events(count)].filter(Boolean).join(', ')}
        onClick={() => {
          setKeyboard(false);
          if (!disabled) pick(key, 'month');
        }}
        {...slot(
          'cell',
          cx(
            'relative flex flex-col gap-1 outline-none focus-visible:ring-2 focus-visible:ring-primary dark:focus-visible:ring-primary-light focus-visible:ring-inset',
            fullscreen ? 'min-h-24 border-t-2 p-2 transition-colors' : 'h-14 items-center justify-center rounded-md text-sm',
            fullscreen && (selected ? 'border-primary bg-primary/[0.06] dark:bg-primary/15' : 'border-line dark:border-line-dark'),
            !fullscreen && selected && 'bg-primary text-white',
            disabled ? 'cursor-not-allowed opacity-40' : cx('cursor-pointer', !selected && 'hover:bg-black/[0.03] dark:hover:bg-white/[0.05]')
          )
        )}
      >
        {fullCellRender ? (
          fullCellRender(key, info)
        ) : (
          <>
            <span {...slot('cell-date', cx('font-medium', isNow && !selected && 'text-primary dark:text-primary-light'))}>{fullscreen ? locale.months[m] : locale.monthsShort[m]}</span>
            {fullscreen && count > 0 && <span className="text-xs text-ink/65 dark:text-ink-dark/65">{locale.events(count)}</span>}
            {extra}
          </>
        )}
      </div>
    );
  };

  const order = weekdayOrder(firstDayOfWeek);
  // a narrow fullscreen month: a list of days with events (and today / the selected day) instead of seven thin columns
  const narrow = fullscreen && responsive && mode === 'month' && !fullCellRender && width > 0 && width < NARROW_WIDTH;

  const agendaList = () => {
    const daysInMonth = days.filter((d) => d.getMonth() === shownMonth);
    const rows = daysInMonth.filter((d) => {
      const iso = toISO(d);
      return eventsByDay.has(iso) || iso === value || iso === today;
    });
    const anyEvents = daysInMonth.some((d) => eventsByDay.has(toISO(d)));
    return (
      <div aria-busy={loading || undefined} {...slot('grid', '')}>
        <ul aria-label={ariaLabel ?? title} className="flex flex-col divide-y divide-line dark:divide-line-dark">
          {rows.map((d) => {
            const iso = toISO(d);
            const list = eventsByDay.get(iso) ?? [];
            const block = blocked(iso);
            const reason = typeof block === 'string' ? block : undefined;
            const selected = iso === value;
            const isToday = iso === today;
            return (
              <li key={iso} data-day={iso} className="flex flex-col gap-1 py-2">
                <button
                  type="button"
                  aria-pressed={selected}
                  aria-current={isToday ? 'date' : undefined}
                  aria-disabled={block !== false || undefined}
                  onClick={() => pick(iso)}
                  className={cx(
                    'flex min-h-8 items-center gap-2 rounded px-1.5 text-left text-sm',
                    selected ? 'bg-primary/[0.08] font-semibold text-primary-strong dark:bg-primary/20 dark:text-primary-light' : 'font-medium',
                    block !== false ? 'cursor-not-allowed text-ink/65 dark:text-ink-dark/65' : 'cursor-pointer hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                  )}
                >
                  <span className={cx(isToday && 'text-primary dark:text-primary-light')}>
                    {weekdayLong(d)}, {d.getDate()} {locale.months[d.getMonth()]}
                  </span>
                  {list.length > 0 && <span className="ml-auto text-xs font-normal text-ink/65 dark:text-ink-dark/65">{locale.events(list.length)}</span>}
                </button>
                {reason && <span className="px-1.5 text-xs text-ink/65 dark:text-ink-dark/65">{reason}</span>}
                {list.map((ev, i) => (
                  <EventChip key={ev.key ?? i} event={ev} onClick={onEventClick} slot={slot} wrap />
                ))}
              </li>
            );
          })}
        </ul>
        {!anyEvents && !loading && <p className="py-3 text-sm text-ink/65 dark:text-ink-dark/65">{locale.noEvents}</p>}
      </div>
    );
  };

  return (
    <div ref={rootRef} {...rest} {...slot('root', cx('text-ink dark:text-ink-dark', !fullscreen && 'w-80 rounded-lg border border-line bg-surface p-3 dark:border-line-dark dark:bg-surface-dark'))}>
      {header}
      <div role="status" className={loading ? 'mb-2 flex items-center gap-2 text-xs text-ink/65 dark:text-ink-dark/65' : 'sr-only'}>
        {loading && (
          <>
            <span aria-hidden="true" className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
            {locale.loading}
          </>
        )}
      </div>
      {/* an own header may not say which month is shown: read it out when it changes */}
      {headerRender && (
        <div role="status" className="sr-only">
          {title}
        </div>
      )}
      {narrow ? (
        agendaList()
      ) : (
      <div
        ref={gridRef}
        role="grid"
        aria-label={ariaLabel ?? title}
        aria-busy={loading || undefined}
        onKeyDown={onGridKey}
        onBlur={() => setKeyboard(false)}
        {...slot('grid', cx(loading && 'opacity-60 transition-opacity'))}
      >
        {mode === 'year' ? (
          [0, 3, 6, 9].map((start) => (
            <div key={start} role="row" className={cx('grid grid-cols-3', fullscreen ? 'gap-x-2' : 'gap-1 py-0.5')}>
              {[0, 1, 2].map((i) => monthCell(start + i))}
            </div>
          ))
        ) : (
          <>
            <div role="row" className={cx('grid grid-cols-7', fullscreen ? 'gap-x-1.5 pb-1' : 'pb-1')}>
              {order.map((w) => (
                <div key={w} role="columnheader" aria-label={locale.weekdaysLong?.[w] ?? locale.weekdays[w]} {...slot('weekday', cx('text-xs font-medium text-ink/65 dark:text-ink-dark/65', fullscreen ? 'px-1.5 text-right' : 'text-center'))}>
                  {fullscreen ? locale.weekdays[w] : locale.weekdaysNarrow[w]}
                </div>
              ))}
            </div>
            {weeks.map((week, w) => (
              <div key={w} role="row" className={cx('grid grid-cols-7', fullscreen && 'gap-x-1.5')}>
                {week.map(dayCell)}
              </div>
            ))}
          </>
        )}
      </div>
      )}
    </div>
  );
}
