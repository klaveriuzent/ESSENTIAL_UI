import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { readableTextOn } from '@klaveriuzent/essential-ui-core/Calendar/calendarUtils.js';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import Button from '../Button/Button.tsx';
import { useControlled } from '../Form/context.ts';
import Radio from '../Radio/Radio.tsx';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { slots as partSlots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import {
  addDays,
  buildSlots,
  busySlots,
  clipRange,
  conflictsOf,
  dayKey,
  eventsIn,
  firstFreeSlot,
  formatTime,
  maxColumns,
  mergeBusy,
  moveCell,
  normalizeEvents,
  overlapColumns,
  share,
  slotRange,
  startOfDay,
  stepDate,
  toDate,
  toLocalISO,
  visibleDays,
} from '@klaveriuzent/essential-ui-core/Scheduler/schedulerUtils.js';
import type { CSSProperties, HTMLAttributes, Key, KeyboardEvent, ReactNode } from 'react';
import type { CSSVarStyle, PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ClippedRange, NormalizedEvent } from '@klaveriuzent/essential-ui-core/Scheduler/schedulerUtils.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronLeft, ChevronRight };

const DEFAULT_LOCALE = {
  today: 'Today',
  day: 'Day',
  week: 'Week',
  view: 'View',
  prevDay: 'Previous day',
  nextDay: 'Next day',
  prevWeek: 'Previous week',
  nextWeek: 'Next week',
  resource: 'Resource',
  free: 'free',
  busy: 'booked',
  events: (n: number) => `${n} ${n === 1 ? 'booking' : 'bookings'}`,
  noResources: 'No resources',
  status: {
    tentative: 'Tentative',
    pending: 'Pending',
    confirmed: 'Confirmed',
    cancelled: 'Cancelled',
  },
  loading: 'Loading schedule…',
  loadFailed: 'The schedule could not be loaded.',
  retry: 'Try again',
  conflict: (names: string) => `Conflicts with ${names}`,
  conflictShort: 'Conflict',
  noEvents: 'No bookings in this period.',
  noEventsHint: 'Pick a free slot to make a booking.',
  noBookings: 'No bookings',
  unavailable: 'not available',
  noFreeSlot: 'no free slot',
  firstFree: (time: string) => `first free slot ${time}`,
  book: (time: string) => `Book ${time}`,
};

// Full class strings so Tailwind finds them; the same names as Calendar's event colors.
const COLORS: Partial<Record<string, string>> = {
  primary: 'border-primary bg-primary/10 text-primary-strong dark:bg-primary/20 dark:text-primary-light',
  success: 'border-success bg-success/10 text-success-strong dark:bg-success/20 dark:text-success-light',
  warning: 'border-warning bg-warning/15 text-amber-700 dark:bg-warning/20 dark:text-warning',
  danger: 'border-danger bg-danger/10 text-danger-strong dark:bg-danger/20 dark:text-danger-light',
  info: 'border-info bg-info/15 text-cyan-700 dark:bg-info/20 dark:text-info',
  default: 'border-ink/40 bg-black/[0.05] text-ink dark:border-ink-dark/40 dark:bg-white/10 dark:text-ink-dark',
};
const STRIP = {
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
  default: 'bg-ink/40 dark:bg-ink-dark/40',
};

const HEAD_DAY = 32;
const HEAD_WEEK = 44;
const GROUP_H = 28;
const ROW_MIN = 56;
const COL = 'var(--sch-col)';
/** Narrower than this (px) the schedule shows as a list per resource. */
const AGENDA_WIDTH = 640;
// heights in rem so rows grow with the text size; widths never shrink below their px value
const rem = (px: number) => `${px / 16}rem`;
const grow = (px: number) => `max(${px}px, ${px / 16}rem)`;

/** Colors of an event: theme class, or an inline style for a CSS color. */
function eventLook(color: string | undefined): { className: string | undefined; style?: CSSProperties } {
  if (color && !COLORS[color])
    return {
      className: 'border-black/20',
      style: { background: color, color: readableTextOn(color) },
    };
  return { className: COLORS[color ?? 'primary'] };
}

/** Day view (hours across) or week view (days across). */
export type SchedulerViewName = 'day' | 'week';

/** Booking status: written in the booking; 'tentative' gets a dashed border, 'pending' a dotted one, 'cancelled' is struck through. */
export type SchedulerEventStatus = 'tentative' | 'pending' | 'confirmed' | 'cancelled';

/** A schedule row: a meeting room, vehicle, piece of equipment, person. */
export interface SchedulerResource {
  /** Id; events point at it with `resource` */
  key: string | number;
  /** Name in the row header */
  title: string;
  /** Second line under the name */
  description?: ReactNode;
  /** Rows with the same group sit under one heading */
  group?: string;
}

/** A booking; other fields are passed along to onEventClick / eventRender. */
export interface SchedulerEvent {
  /** React key; resource + start + title without it */
  key?: Key;
  /** Key of the resource it books */
  resource: string | number;
  /** Start: Date or 'YYYY-MM-DDTHH:mm' (local time) */
  start: Date | string;
  /** End: Date or 'YYYY-MM-DDTHH:mm' (local time) */
  end: Date | string;
  title: string;
  /** primary, success, warning, danger, info, default, or a CSS color. @default 'primary' */
  color?: string;
  /** Written in the booking; 'tentative' gets a dashed border, 'pending' a dotted one, 'cancelled' is struck through and never clashes */
  status?: SchedulerEventStatus | (string & {});
}

/** A slot (or range of slots) as onSlotClick / slotDisabled get it: local times that compare as text. */
export interface SchedulerSlotInfo {
  /** Key of the resource */
  resource: string | number;
  /** 'YYYY-MM-DDTHH:mm' */
  start: string;
  /** 'YYYY-MM-DDTHH:mm' */
  end: string;
  /** 'YYYY-MM-DD' */
  date: string;
}

/** What slotClassName receives: the slot (day view) or day cell (week view), the view and whether it is disabled. */
export interface SchedulerSlotClassInfo extends SchedulerSlotInfo {
  view: SchedulerViewName;
  disabled: boolean;
}

/** What eventRender receives besides the event: where the booking is drawn. */
export interface SchedulerEventInfo<R extends SchedulerResource = SchedulerResource> {
  view: SchedulerViewName;
  resource: R;
  /** Start / end clipped to the shown window */
  start: Date;
  end: Date;
}

/** Texts of the Scheduler; lang sets the date format (else locale.global.lang). */
export type SchedulerLocale = ComponentLocaleProp<'Scheduler'>;

/** Parts of a Scheduler (data-slot="scheduler-<part>"). */
export type SchedulerPart =
  | 'root'
  | 'toolbar'
  | 'title'
  | 'body'
  | 'header'
  | 'header-cell'
  | 'group'
  | 'row'
  | 'resource'
  | 'slot'
  | 'event'
  | 'now'
  | 'empty'
  | 'state'
  | 'notice'
  | 'agenda';

export interface SchedulerProps<E extends SchedulerEvent = SchedulerEvent, R extends SchedulerResource = SchedulerResource>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'className' | 'style'>,
    PartProps<SchedulerPart> {
  /** Schedule rows; group groups rows under a heading. @default [] */
  resources?: R[];
  /** Bookings. start / end: Date or 'YYYY-MM-DDTHH:mm' (local time); other fields are passed along. @default [] */
  events?: E[];
  /** Day view (hours across) or week view (days across) (controlled) */
  view?: SchedulerViewName;
  /** Starting view. @default 'day' */
  defaultView?: SchedulerViewName;
  /** The view was switched with the toolbar */
  onViewChange?: (view: SchedulerViewName) => void;
  /** Views on offer; the switch shows when there is more than one. @default ['day', 'week'] */
  views?: SchedulerViewName[];
  /** Day shown (week view: the week holding it). @default today */
  date?: Date | string | number;
  /** Starting day. @default today */
  defaultDate?: Date | string | number;
  /** Previous / Today / next navigation: the new day as 'YYYY-MM-DD' */
  onDateChange?: (date: string) => void;
  /** First working hour shown. @default 8 */
  startHour?: number;
  /** Last working hour shown (24 = midnight). @default 17 */
  endHour?: number;
  /** Slot size in minutes. @default 30 */
  slotMinutes?: number;
  /** First day of the week (1 = Monday). @default 1 */
  weekStartsOn?: number;
  /** Number of days in the week view (5 = Monday-Friday). @default 7 */
  weekDays?: number;
  /** A free slot was clicked, dragged, or entered. Week view: the first free slot of that day (after now on today). Local times that compare as text */
  onSlotClick?: (slot: SchedulerSlotInfo) => void;
  /** A booking was clicked; without it bookings are not buttons */
  onEventClick?: { bivarianceHack(event: NormalizedEvent<E>): void }['bivarianceHack'];
  /** Drag across slots with the mouse, or Shift+arrows, to pick a range. @default true */
  selectable?: boolean;
  /** Slots that cannot be booked, e.g. past ones: ({ end }) => end <= now */
  slotDisabled?: (slot: SchedulerSlotInfo) => boolean;
  /** Why a disabled slot cannot be booked: read out with the slot, shown as its tooltip and when it is clicked. @default locale.unavailable */
  slotDisabledReason?: (slot: SchedulerSlotInfo) => string | undefined;
  /** Bookings are loading: placeholders in the grid, booking is paused, the toolbar still works */
  loading?: boolean;
  /** Loading failed: true (default text) or own text in place of the grid, with "Try again" when onRetry is given */
  error?: boolean | ReactNode;
  /** With error: the "Try again" button calls it */
  onRetry?: () => void;
  /** Narrower than 640 px (phones, 200 % zoom) the schedule shows as a list per resource. @default true */
  responsive?: boolean;
  /** Custom booking content; the full name for screen readers is still built automatically */
  eventRender?: { bivarianceHack(event: NormalizedEvent<E>, info: SchedulerEventInfo<R>): ReactNode }['bivarianceHack'];
  /** Own content of a resource's row header (e.g. a vehicle photo, room capacity) */
  resourceRender?: { bivarianceHack(resource: R): ReactNode }['bivarianceHack'];
  /** Extra classes per slot (day view) or day cell (week view), e.g. to tint lunch breaks */
  slotClassName?: (slot: SchedulerSlotClassInfo) => string | undefined;
  /** Time of the "now" line; false hides it. @default the current time */
  now?: Date | string | false;
  /** Navigation and view switch bar. @default true */
  toolbar?: boolean;
  /** Title in the toolbar. @default the date / week range */
  title?: ReactNode;
  /** Extra content on the right of the toolbar */
  extra?: ReactNode;
  /** Minimum width of a slot in the day view, px; narrower = horizontal scroll. @default 40 */
  slotWidth?: number;
  /** Minimum width of a day column in the week view, px; narrower = horizontal scroll. @default 150 */
  dayWidth?: number;
  /** Height of one booking lane in the day view (px at the default text size; grows with the text). @default 44 */
  laneHeight?: number;
  /** Width of the name column (px); at most 34vw on narrow screens. @default 200 */
  resourceWidth?: number;
  /** Maximum height; taller = scrolls with sticky column headings */
  height?: number | string;
  /** Texts: today, day, week, view, prevDay, nextDay, prevWeek, nextWeek, resource, free, busy, events(n), noResources, status { tentative, pending, confirmed, cancelled }, loading, loadFailed, retry, conflict(names), conflictShort, noEvents, noEventsHint, noBookings, unavailable, noFreeSlot, firstFree(time), book(time), lang */
  locale?: SchedulerLocale;
  /** Grid name for screen readers (default the title) */
  'aria-label'?: string;
}

/** A row of the grid: a group heading or a resource. */
type Row<R> = { type: 'group'; name: string } | { type: 'resource'; resource: R; index: number };

/** An event clipped to a day / window (eventsIn). */
type EventItem<E extends SchedulerEvent> = { event: NormalizedEvent<E> } & ClippedRange;

/**
 * Hour-by-hour schedule of resources (meeting rooms, vehicles, equipment, people) for a day or a
 * week. Day view: resources down, time across, overlapping events stacked in lanes. Week view:
 * resources down, days across, each cell lists that day's events with a busy strip.
 *
 * @param {{ key, title, description?, group? }[]} resources
 * @param {{ key, resource, start, end, title, color?, status? }[]} events   start / end: Date or
 *        'YYYY-MM-DDTHH:mm' (local); color: primary, success, warning, danger, info, default, or a CSS color
 * @param {'day'|'week'} view / defaultView,  onViewChange,  views (switch shown when more than one)
 * @param {string|Date} date / defaultDate,  onDateChange(date: 'YYYY-MM-DD')
 * @param {number} startHour / endHour / slotMinutes   working window and slot size (8, 17, 30)
 * @param {(slot: { resource, start, end, date }) => void} onSlotClick   start / end: 'YYYY-MM-DDTHH:mm'
 * @param {(event) => void} onEventClick
 * @param {(slot) => boolean} slotDisabled
 * @param {(slot) => string} slotDisabledReason   why a disabled slot cannot be booked
 * @param {boolean} loading / error / onRetry   loading placeholders; a failure with "Try again"
 * @param {boolean} responsive   narrower than 640 px: a list per resource (default true)
 * @param {(event, info) => ReactNode} eventRender
 * @param {(resource) => ReactNode} resourceRender   own content of a resource's row header
 * @param {(slot: { resource, start, end, date, view, disabled }) => string} slotClassName   extra classes per
 *        slot (day view) or day cell (week view), e.g. to tint lunch breaks
 * @param {Date|string|false} now   the "now" line (default: the current time)
 * @param {object} classNames / styles   class / style per part: root, toolbar, title, body, header, header-cell,
 *        group, row, resource, slot, event, now, empty (parts carry data-slot="scheduler-<part>")
 * Defaults for every Scheduler can come from <ConfigProvider components={{ Scheduler: {...} }}>.
 */
export default function Scheduler<E extends SchedulerEvent = SchedulerEvent, R extends SchedulerResource = SchedulerResource>(props: SchedulerProps<E, R>) {
  const {
  resources = [],
  events = [],
  view: viewProp,
  defaultView = 'day',
  onViewChange,
  views = ['day', 'week'],
  date: dateProp,
  defaultDate,
  onDateChange,
  startHour = 8,
  endHour = 17,
  slotMinutes = 30,
  weekStartsOn = 1,
  weekDays = 7,
  onSlotClick,
  onEventClick,
  selectable = true,
  slotDisabled,
  slotDisabledReason,
  loading = false,
  error,
  onRetry,
  responsive = true,
  eventRender,
  resourceRender,
  slotClassName,
  now: nowProp,
  toolbar = true,
  title: titleProp,
  extra,
  slotWidth = 40,
  laneHeight = 44,
  dayWidth = 150,
  resourceWidth = 200,
  height,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabel,
  ...rest // id, data-* reach the root element
  } = useComponentProps('Scheduler', props);
  const part = partSlots('scheduler', { className, style, classNames, styles });
  const { ChevronLeft, ChevronRight } = useIcons(ICONS);
  const locale = useComponentLocale('Scheduler', DEFAULT_LOCALE, localeProp);
  const { lang } = useFormatLocale();
  const [view, setView] = useControlled<SchedulerViewName>(viewProp, defaultView);
  const [innerDate, setInnerDate] = useState(() => dayKey(toDate(defaultDate) ?? new Date()));
  const dateIn = dateProp != null ? toDate(dateProp) : null;
  const date = dateIn ? dayKey(dateIn) : innerDate;
  // why the last clicked slot could not be booked (read out and shown under the schedule)
  const [notice, setNotice] = useState<string | null>(null);
  const changeDate = (d: Date) => {
    const k = dayKey(d);
    setNotice(null);
    if (dateProp == null) setInnerDate(k);
    onDateChange?.(k);
  };

  // the current time, refreshed every minute for the now line
  const [clock, setClock] = useState(() => new Date());
  useEffect(() => {
    if (nowProp !== undefined) return undefined;
    const id = setInterval(() => setClock(new Date()), 60e3);
    return () => clearInterval(id);
  }, [nowProp]);
  const now = nowProp === false ? null : nowProp != null ? toDate(nowProp) : clock;
  const todayKey = dayKey(now ?? clock);

  const days = useMemo(() => visibleDays(date, view, { weekStartsOn, weekDays }), [date, view, weekStartsOn, weekDays]);
  const slots = useMemo(() => buildSlots(startHour, endHour, slotMinutes), [startHour, endHour, slotMinutes]);
  const list = useMemo(() => normalizeEvents(events), [events]);
  const conflicts = useMemo(() => conflictsOf(list), [list]);
  const totalMin = slots.length * slotMinutes;

  // resources in group order, with a header row per group
  const rows = useMemo(() => {
    const order: (string | null)[] = [];
    const byGroup = new Map<string | null, R[]>();
    for (const r of resources) {
      const g = r.group ?? null;
      const members = byGroup.get(g);
      if (members) members.push(r);
      else {
        byGroup.set(g, [r]);
        order.push(g);
      }
    }
    const out: Row<R>[] = [];
    let index = 0;
    for (const g of order) {
      if (g != null) out.push({ type: 'group', name: g });
      for (const r of byGroup.get(g) ?? []) out.push({ type: 'resource', resource: r, index: index++ });
    }
    return out;
  }, [resources]);
  const resourceRows = rows.filter((r): r is Extract<Row<R>, { type: 'resource' }> => r.type === 'resource');

  const dateLang = locale.lang ?? lang ?? 'en-US';
  const fmt = (d: Date, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(dateLang, opts).format(d);
  const longDay = (d: Date) => fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const shortDay = (d: Date) => fmt(d, { weekday: 'long', day: 'numeric', month: 'short' });
  // clock time in the habit of the language ('09.00' in Indonesian); callbacks keep 'HH:mm'
  const hm = (d: Date) => formatTime(d, dateLang);
  const slotLabels = slots.map((s) => hm(new Date(2000, 0, 1, 0, s.minutes)));
  const timeLabel = (s: Date, e: Date) => {
    const sameDay = dayKey(s) === dayKey(e) || (e.getTime() - startOfDay(e).getTime() === 0 && e.getTime() - s.getTime() <= 864e5);
    return sameDay ? `${hm(s)}–${hm(e)}` : `${fmt(s, { day: 'numeric', month: 'short' })} ${hm(s)} – ${fmt(e, { day: 'numeric', month: 'short' })} ${hm(e)}`;
  };
  const resourceTitle = (key: string | number) => resources.find((r) => r.key === key)?.title ?? key;
  // status names by status; an app locale may leave some out, and an own status has none
  const statusNames: Partial<Record<string, string>> = locale.status;
  const statusName = (e: NormalizedEvent<E>) => (e.status ? (statusNames?.[e.status] ?? e.status) : null);
  // 'Conflicts with X, Y' for a booking that overlaps others of its resource
  const conflictText = (e: NormalizedEvent<E>) => {
    const with_ = conflicts.get(e);
    return with_?.length ? locale.conflict(with_.map((o) => o.title).join(', ')) : null;
  };
  const eventLabel = (e: NormalizedEvent<E>) =>
    [e.title, resourceTitle(e.resource), `${fmt(e._s, { weekday: 'long', day: 'numeric', month: 'long' })} ${timeLabel(e._s, e._e)}`, statusName(e), conflictText(e)].filter(Boolean).join(', ');
  const slotInfo = (resource: string | number, s: Date, e: Date): SchedulerSlotInfo => ({
    resource,
    start: toLocalISO(s),
    end: toLocalISO(e),
    date: dayKey(s),
  });
  const isDisabled = (resource: string | number, s: Date, e: Date) => !!slotDisabled?.(slotInfo(resource, s, e));
  const disabledReason = (resource: string | number, s: Date, e: Date) => slotDisabledReason?.(slotInfo(resource, s, e)) || locale.unavailable;
  const failed = !loading && error !== undefined && error !== null && error !== false;

  // ---- keyboard: one tab stop in the grid, arrows move (rows = resources, columns = slots or days)
  const cols = view === 'week' ? days.length : slots.length;
  const [cursor, setCursor] = useState<[number, number]>([0, 0]);
  const [keyboard, setKeyboard] = useState(false);
  const [sel, setSel] = useState<{ row: number; from: number; to: number } | null>(null); // slots picked by drag or Shift+arrows (day view)
  const drag = useRef<{ resource: string | number; row: number; from: number; to: number } | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<HTMLDivElement>(null);
  // the focus was inside the schedule body (a removed cell does not report a blur)
  const focusInBody = useRef(false);
  const [width, setWidth] = useState(0);

  // the root's width picks the grid or the list (0 = not measured yet: the grid)
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;
    setWidth(Math.floor(el.getBoundingClientRect().width));
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // loading failed while the focus was in the grid: move it to "Try again" (or the message) so it is not lost
  useLayoutEffect(() => {
    if (!failed || !focusInBody.current) return;
    const active = document.activeElement;
    if (active && active !== document.body && !scrollRef.current?.contains(active)) return;
    const target = stateRef.current?.querySelector<HTMLElement>('button') ?? stateRef.current;
    target?.focus();
  }, [failed]);
  const cur: [number, number] = [Math.min(cursor[0], Math.max(0, resourceRows.length - 1)), Math.min(cursor[1], Math.max(0, cols - 1))];

  useEffect(() => {
    if (!keyboard) return;
    const el = gridRef.current?.querySelector<HTMLElement>(`[data-cell="${cur[0]}-${cur[1]}"]`);
    if (!el) return;
    el.focus({ preventScroll: true });
    // keep the cell clear of the sticky resource column
    const pane = scrollRef.current;
    const colW = gridRef.current?.querySelector<HTMLElement>('[data-col-head]')?.offsetWidth ?? 0;
    if (pane) {
      if (el.offsetLeft - pane.scrollLeft < colW) pane.scrollLeft = el.offsetLeft - colW;
      else if (el.offsetLeft + el.offsetWidth > pane.scrollLeft + pane.clientWidth) pane.scrollLeft = el.offsetLeft + el.offsetWidth - pane.clientWidth;
    }
    el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursor, keyboard, view]);

  // day view: open at "now" (or the start of the day)
  useLayoutEffect(() => {
    const pane = scrollRef.current;
    if (!pane || view !== 'day') return;
    const colW = gridRef.current?.querySelector<HTMLElement>('[data-col-head]')?.offsetWidth ?? 0;
    const track = pane.scrollWidth - colW;
    const from = new Date(days[0].getFullYear(), days[0].getMonth(), days[0].getDate(), startHour);
    const at = now && dayKey(now) === date ? share(now, from, totalMin) : 0;
    pane.scrollLeft = at > 0 && at < 1 ? Math.max(0, at * track - (pane.clientWidth - colW) / 3) : 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, view]);

  // finish a drag anywhere on the page
  useEffect(() => {
    const up = () => {
      const d = drag.current;
      drag.current = null;
      if (!d || d.from === d.to) return;
      const [s, e] = slotRange(days[0], d.from, d.to, startHour, slotMinutes);
      setSel(null);
      if (loading) return;
      if (isDisabled(d.resource, s, e)) setNotice(disabledReason(d.resource, s, e));
      else {
        setNotice(null);
        onSlotClick?.(slotInfo(d.resource, s, e));
      }
    };
    window.addEventListener('pointerup', up);
    return () => window.removeEventListener('pointerup', up);
  });

  const activate = (row: number, col: number) => {
    const r = resourceRows[row]?.resource;
    if (!r || loading) return;
    if (view === 'week') {
      const day = days[col];
      const pick = freeSlotOf(r.key, day);
      setNotice(pick ? null : locale.noFreeSlot);
      if (pick) onSlotClick?.(slotInfo(r.key, pick[0], pick[1]));
      return;
    }
    const range = sel && sel.row === row ? [sel.from, sel.to] : [col, col];
    const [s, e] = slotRange(days[0], range[0], range[1], startHour, slotMinutes);
    if (isDisabled(r.key, s, e)) {
      setNotice(disabledReason(r.key, s, e));
      return;
    }
    setSel(null);
    setNotice(null);
    onSlotClick?.(slotInfo(r.key, s, e));
  };

  const onGridKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!resourceRows.length) return;
    if ((e.target as Element).closest('[data-event]')) return; // keys on an event button are its own
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      activate(cur[0], cur[1]);
      return;
    }
    if (e.key === 'Escape' && sel) {
      setSel(null);
      return;
    }
    const next = moveCell(cur, e.key, resourceRows.length, cols, e.ctrlKey || e.metaKey);
    if (!next) return;
    e.preventDefault();
    if (view === 'day' && e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && selectable) {
      setSel((s) => (s && s.row === cur[0] ? { ...s, to: next[1] } : { row: cur[0], from: cur[1], to: next[1] }));
    } else setSel(null);
    setKeyboard(true);
    setCursor(next);
  };

  // free slot to book from a week cell: first free (and allowed) slot, after now on today
  function freeSlotOf(resource: string | number, day: Date) {
    const from = new Date(day.getFullYear(), day.getMonth(), day.getDate(), startHour);
    const parts = eventsIn(list, resource, from, new Date(from.getTime() + totalMin * 6e4));
    const after = now && dayKey(now) === dayKey(day) ? now : null;
    const i = firstFreeSlot(parts, slots, day, slotMinutes, after, (a, b) => isDisabled(resource, a, b));
    return i < 0 ? null : slotRange(day, i, i, startHour, slotMinutes);
  }

  // ---- toolbar
  const step = (dir: number) => changeDate(stepDate(date, view, dir, now ?? new Date()));
  const showsToday = days.some((d) => dayKey(d) === todayKey);
  const title =
    titleProp ?? (view === 'week' ? `${fmt(days[0], { day: 'numeric', month: 'short' })} – ${fmt(days[days.length - 1], { day: 'numeric', month: 'short', year: 'numeric' })}` : longDay(days[0]));
  // a title that is not text (an own ReactNode) cannot name the grid
  const gridLabel = ariaLabel ?? (typeof title === 'string' || typeof title === 'number' ? String(title) : undefined);
  const iconBtn = 'size-8 justify-center p-0';
  const bar = toolbar && (
    <div {...part('toolbar', 'flex flex-wrap items-center gap-2 border-b border-line px-3 py-2 dark:border-line-dark')}>
      <div className="flex items-center gap-1">
        <Button type="text" size="small" className={iconBtn} icon={<ChevronLeft />} onClick={() => step(-1)} aria-label={view === 'week' ? locale.prevWeek : locale.prevDay} />
        <Button size="small" onClick={() => step(0)} disabled={showsToday}>
          {locale.today}
        </Button>
        <Button type="text" size="small" className={iconBtn} icon={<ChevronRight />} onClick={() => step(1)} aria-label={view === 'week' ? locale.nextWeek : locale.nextDay} />
      </div>
      <h3 {...part('title', 'min-w-0 text-base font-semibold')} aria-live="polite">
        {title}
      </h3>
      {(extra || views.length > 1) && (
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {extra}
          {views.length > 1 && (
            <Radio.Group
              optionType="button"
              size="small"
              value={view}
              aria-label={locale.view}
              onChange={(e) => {
                // the group only offers the `views` entries
                const next = e.target.value as SchedulerViewName;
                setView(next);
                setSel(null);
                setNotice(null);
                onViewChange?.(next);
              }}
              options={views.map((v) => ({ label: locale[v] ?? v, value: v }))}
            />
          )}
        </div>
      )}
    </div>
  );

  // ---- shared pieces
  const headCell = 'sticky left-0 z-10 border-r border-line bg-surface dark:border-line-dark dark:bg-surface-dark';
  // part props once per render, not per slot / event
  const resourceProps = part('resource', cx(headCell, 'flex min-w-0 flex-col justify-center border-b px-3 py-1.5'));
  const headerProps = part('header', 'sticky top-0 z-20 grid border-b border-line bg-surface dark:border-line-dark dark:bg-surface-dark');
  const cornerProps = part('header-cell', cx(headCell, 'flex items-center px-3 text-xs font-medium text-ink/65 dark:text-ink-dark/65'));
  const rowProps = part('row', 'grid');
  const groupProps = part(
    'group',
    'col-span-2 border-b border-line bg-black/[0.03] px-3 py-1 text-xs font-semibold tracking-wide text-ink/65 uppercase dark:border-line-dark dark:bg-white/[0.04] dark:text-ink-dark/65'
  );
  const slotUser = classNames?.slot;
  const slotStyle = styles?.slot;
  const eventUser = classNames?.event;
  const eventStyle = styles?.event;
  const headerCellUser = classNames?.['header-cell'];
  const headerCellStyle = styles?.['header-cell'];
  /** classes of a slot / day cell: defaults, then classNames.slot, then slotClassName(slot) */
  const slotCls = (base: string, info: SchedulerSlotClassInfo | null) => (slotUser || slotClassName ? tw(base, slotUser, info ? slotClassName?.(info) : undefined) : base);
  const resourceHead = (r: R) => (
    <div role="rowheader" {...resourceProps}>
      {resourceRender ? (
        resourceRender(r)
      ) : (
        <>
          <span className="truncate text-sm font-medium" title={r.title}>
            {r.title}
          </span>
          {r.description && (
            <span className="truncate text-xs text-ink/65 dark:text-ink-dark/65" title={typeof r.description === 'string' ? r.description : undefined}>
              {r.description}
            </span>
          )}
        </>
      )}
    </div>
  );
  const groupRow = (name: string, key: string) => (
    <div
      key={key}
      role="row"
      className="grid"
      style={{
        gridTemplateColumns: `${COL} 1fr`,
        height: view === 'day' ? rem(GROUP_H) : undefined,
      }}
    >
      <div role="rowheader" aria-colspan={cols + 1} {...groupProps}>
        <span className="sticky left-3">{name}</span>
      </div>
    </div>
  );

  const eventBody = (item: EventItem<E>, info: SchedulerEventInfo<R>) => {
    const e = item.event;
    const custom = eventRender?.(e, info);
    if (custom != null) return custom;
    const status = e.status && e.status !== 'confirmed' ? statusName(e) : null;
    return (
      <>
        <span className="block truncate font-semibold tabular-nums">
          {item.clippedStart ? '‹ ' : ''}
          {timeLabel(e._s, e._e)}
          {item.clippedEnd ? ' ›' : ''}
          {status && <span className="font-normal"> · {status}</span>}
        </span>
        <span className="block truncate">
          {conflicts.has(e) && <span className="font-semibold text-danger-strong dark:text-danger-light">{locale.conflictShort} · </span>}
          {e.title}
        </span>
      </>
    );
  };

  const eventEl = (item: EventItem<E>, info: SchedulerEventInfo<R>, extraClass: string, styleObj?: CSSProperties) => {
    const e = item.event;
    const look = eventLook(e.color);
    const Tag = onEventClick ? 'button' : 'div';
    return (
      <Tag
        key={e.key ?? `${e.resource}-${e._s.getTime()}-${e.title}`}
        data-event=""
        type={onEventClick ? 'button' : undefined}
        title={eventLabel(e)}
        onClick={
          onEventClick &&
          ((ev) => {
            ev.stopPropagation();
            onEventClick(e);
          })
        }
        onPointerDown={(ev) => ev.stopPropagation()}
        data-slot="scheduler-event"
        className={tw(cx(
          'overflow-hidden border-l-[3px] px-1.5 py-1 text-left text-xs leading-tight outline-none',
          look.className,
          e.status === 'tentative' && 'border-y border-r border-dashed',
          e.status === 'pending' && 'border-y border-r border-dotted',
          conflicts.has(e) && 'ring-1 ring-danger ring-inset',
          e.status === 'cancelled' && 'line-through',
          onEventClick &&
            'cursor-pointer hover:brightness-95 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 dark:hover:brightness-125 dark:focus-visible:ring-offset-surface-dark',
          extraClass,
        ), eventUser)}
        style={{ ...look.style, ...styleObj, ...eventStyle }}
      >
        <span className="sr-only">{eventLabel(e)}</span>
        <span aria-hidden="true" className="block min-w-0">
          {eventBody(item, info)}
        </span>
      </Tag>
    );
  };

  // ---- day view
  const day = days[0];
  const winStart = new Date(day.getFullYear(), day.getMonth(), day.getDate(), startHour);
  const winEnd = new Date(winStart.getTime() + totalMin * 6e4);
  const dayRows = useMemo(() => {
    if (view !== 'day') return [];
    let top = 0;
    return rows.map((row) => {
      if (row.type === 'group') {
        const out = { ...row, top, h: GROUP_H };
        top += GROUP_H;
        return out;
      }
      const parts = eventsIn(list, row.resource.key, winStart, winEnd);
      const laid = overlapColumns(parts);
      const lanes = maxColumns(laid);
      const h = Math.max(ROW_MIN, lanes * laneHeight + 8);
      const out = {
        ...row,
        top,
        h,
        laid,
        parts,
        busy: busySlots(parts, slots, day, slotMinutes),
      };
      top += h;
      return out;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, rows, list, date, startHour, slotMinutes, totalMin, slots, laneHeight]);

  const nowShare = now && dayKey(now) === date ? share(now, winStart, totalMin) : -1;

  const renderDay = () => {
    const template = `${COL} repeat(${slots.length}, minmax(0, 1fr))`;
    return (
      <div className="relative" style={{ minWidth: `calc(${COL} + ${slots.length} * ${grow(slotWidth)})` }}>
        <div
          ref={gridRef}
          role="grid"
          aria-label={gridLabel}
          aria-busy={loading || undefined}
          aria-rowcount={resourceRows.length + 1}
          aria-colcount={slots.length + 1}
          onKeyDown={onGridKey}
          onBlur={() => setKeyboard(false)}
        >
          <div role="row" {...headerProps} style={{ gridTemplateColumns: template, height: rem(HEAD_DAY), ...headerProps.style }}>
            <div role="columnheader" data-col-head="" {...cornerProps}>
              {locale.resource}
            </div>
            {slots.map((s) => (
              <div
                key={s.index}
                role="columnheader"
                aria-label={slotLabels[s.index]}
                data-slot="scheduler-header-cell"
                className={tw(cx('relative flex items-center text-xs text-ink/65 tabular-nums dark:text-ink-dark/65', s.hourStart && s.index > 0 && 'border-l border-line dark:border-line-dark'), headerCellUser)}
                style={headerCellStyle}
              >
                {s.hourStart || slotMinutes >= 60 ? <span className="pl-1">{slotLabels[s.index]}</span> : null}
              </div>
            ))}
          </div>
          {dayRows.map((row) => {
            if (row.type === 'group') return groupRow(row.name, `g-${row.name}`);
            const r = row.resource;
            return (
              <div key={r.key} role="row" {...rowProps} style={{ gridTemplateColumns: template, height: rem(row.h), ...rowProps.style }}>
                {resourceHead(r)}
                {slots.map((s) => {
                  const [a, b] = slotRange(day, s.index, s.index, startHour, slotMinutes);
                  const disabled = isDisabled(r.key, a, b);
                  const info: SchedulerSlotClassInfo | null = slotClassName ? { ...slotInfo(r.key, a, b), view: 'day', disabled } : null;
                  const focused = cur[0] === row.index && cur[1] === s.index;
                  const inSel = sel && sel.row === row.index && s.index >= Math.min(sel.from, sel.to) && s.index <= Math.max(sel.from, sel.to);
                  const busyTitles = row.busy.has(s.index) ? row.parts.filter((p) => p.start < b && p.end > a).map((p) => p.event.title) : [];
                  const reason = disabled ? disabledReason(r.key, a, b) : null;
                  const state = busyTitles.length ? `${locale.busy}: ${busyTitles.join(', ')}` : locale.free;
                  return (
                    <div
                      key={s.index}
                      role="gridcell"
                      data-cell={`${row.index}-${s.index}`}
                      tabIndex={focused ? 0 : -1}
                      aria-disabled={disabled || undefined}
                      aria-selected={inSel ? true : undefined}
                      aria-label={[shortDay(a), `${hm(a)}–${hm(b)}`, r.title, state, reason].filter(Boolean).join(', ')}
                      title={reason ?? undefined}
                      onPointerDown={(ev) => {
                        if (!selectable || disabled || loading || ev.button !== 0 || ev.pointerType !== 'mouse') return;
                        drag.current = {
                          resource: r.key,
                          row: row.index,
                          from: s.index,
                          to: s.index,
                        };
                        setSel({ row: row.index, from: s.index, to: s.index });
                      }}
                      onPointerEnter={() => {
                        const d = drag.current;
                        if (!d || d.row !== row.index) return;
                        d.to = s.index;
                        setSel({ row: row.index, from: d.from, to: s.index });
                      }}
                      onClick={() => {
                        setCursor([row.index, s.index]);
                        setKeyboard(false);
                        if (loading) return;
                        if (disabled) setNotice(reason);
                        else {
                          setSel(null);
                          setNotice(null);
                          onSlotClick?.(slotInfo(r.key, a, b));
                        }
                      }}
                      data-slot="scheduler-slot"
                      className={slotCls(
                        cx(
                          'border-b border-line outline-none focus-visible:relative focus-visible:z-[6] focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset dark:border-line-dark',
                          s.index > 0 && (s.hourStart ? 'border-l' : 'border-l border-l-line/50 dark:border-l-line-dark/50'),
                          disabled ? 'cursor-not-allowed bg-black/[0.035] dark:bg-white/[0.04]' : 'cursor-pointer hover:bg-primary/[0.07] dark:hover:bg-primary/15',
                          inSel && 'bg-primary/15 dark:bg-primary/25',
                        ),
                        info
                      )}
                      style={slotStyle}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* events on top of the slots; the sticky resource column (z-10) covers them when scrolled */}
        <div className="pointer-events-none absolute right-0 bottom-0 z-[5]" style={{ left: COL, top: rem(HEAD_DAY) }}>
          {dayRows.map((row) =>
            row.type !== 'resource'
              ? null
              : loading
                ? (
                    <div
                      key={row.resource.key}
                      aria-hidden="true"
                      data-state="loading"
                      className="absolute animate-pulse rounded-md bg-black/[0.07] dark:bg-white/10"
                      style={{ left: `${8 + ((row.index * 23) % 40)}%`, width: '28%', top: rem(row.top + 8), height: rem(row.h - 16) }}
                    />
                  )
                : row.laid.map((item) => {
                  const left = share(item.start, winStart, totalMin);
                  const width = Math.max(share(item.end, winStart, totalMin) - left, 0.004);
                  const inner = row.h - 8;
                  const h = inner / item.cols;
                  return eventEl(
                    item,
                    {
                      view: 'day',
                      resource: row.resource,
                      start: item.start,
                      end: item.end,
                    },
                    cx('pointer-events-auto absolute rounded-md shadow-sm', item.clippedStart && 'rounded-l-none', item.clippedEnd && 'rounded-r-none'),
                    {
                      left: `calc(${left * 100}% + 2px)`,
                      width: `calc(${width * 100}% - 4px)`,
                      top: rem(row.top + 4 + item.col * h),
                      height: rem(h - 3),
                    },
                  );
                }),
          )}
          {nowShare >= 0 && nowShare <= 1 && (
            <div aria-hidden="true" {...part('now', 'absolute top-0 bottom-0 w-0.5 -translate-x-px bg-danger', { left: `${nowShare * 100}%` })}>
              <span className="absolute -top-1 -left-[3px] size-2 rounded-full bg-danger" />
            </div>
          )}
        </div>
      </div>
    );
  };

  // ---- week view
  const renderWeek = () => {
    const template = `${COL} repeat(${days.length}, minmax(0, 1fr))`;
    return (
      <div style={{ minWidth: `calc(${COL} + ${days.length} * ${grow(dayWidth)})` }}>
        <div
          ref={gridRef}
          role="grid"
          aria-label={gridLabel}
          aria-busy={loading || undefined}
          aria-rowcount={resourceRows.length + 1}
          aria-colcount={days.length + 1}
          onKeyDown={onGridKey}
          onBlur={() => setKeyboard(false)}
        >
          <div role="row" {...headerProps} style={{ gridTemplateColumns: template, minHeight: rem(HEAD_WEEK), ...headerProps.style }}>
            <div role="columnheader" data-col-head="" {...cornerProps}>
              {locale.resource}
            </div>
            {days.map((d) => {
              const isToday = dayKey(d) === todayKey;
              return (
                <div
                  key={dayKey(d)}
                  role="columnheader"
                  aria-label={longDay(d)}
                  data-slot="scheduler-header-cell"
                  className={tw(cx('flex flex-col justify-center border-l border-line px-2 leading-tight dark:border-line-dark', isToday ? 'text-primary-strong dark:text-primary-light' : ''), headerCellUser)}
                  style={headerCellStyle}
                >
                  <span className={cx('text-xs', !isToday && 'text-ink/65 dark:text-ink-dark/65')}>{fmt(d, { weekday: 'short' })}</span>
                  <span className="text-sm font-semibold">{fmt(d, { day: 'numeric', month: 'short' })}</span>
                </div>
              );
            })}
          </div>
          {rows.map((row) => {
            if (row.type === 'group') return groupRow(row.name, `g-${row.name}`);
            const r = row.resource;
            return (
              <div key={r.key} role="row" {...rowProps} style={{ gridTemplateColumns: template, ...rowProps.style }}>
                {resourceHead(r)}
                {days.map((d, col) => {
                  const [from, to] = [new Date(d.getFullYear(), d.getMonth(), d.getDate()), new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)];
                  const items = eventsIn(list, r.key, from, to);
                  const ws = new Date(d.getFullYear(), d.getMonth(), d.getDate(), startHour);
                  const strip = mergeBusy(
                    items
                      .map((p) => ({
                        start: new Date(Math.max(p.start.getTime(), ws.getTime())),
                        end: new Date(Math.min(p.end.getTime(), ws.getTime() + totalMin * 6e4)),
                      }))
                      .filter((p) => p.end > p.start),
                  );
                  const pick = freeSlotOf(r.key, d);
                  const focused = cur[0] === row.index && cur[1] === col;
                  const isToday = dayKey(d) === todayKey;
                  const nowAt = isToday && now ? share(now, ws, totalMin) : -1;
                  const booking = pick ? locale.firstFree(`${hm(pick[0])}–${hm(pick[1])}`) : locale.noFreeSlot;
                  return (
                    <div
                      key={col}
                      role="gridcell"
                      data-cell={`${row.index}-${col}`}
                      tabIndex={focused ? 0 : -1}
                      aria-disabled={!pick || undefined}
                      aria-label={`${r.title}, ${longDay(d)}, ${loading ? locale.loading : `${items.length ? locale.events(items.length) : locale.free}, ${booking}`}`}
                      title={pick ? undefined : locale.noFreeSlot}
                      onClick={() => {
                        setCursor([row.index, col]);
                        setKeyboard(false);
                        if (loading) return;
                        setNotice(pick ? null : locale.noFreeSlot);
                        if (pick) onSlotClick?.(slotInfo(r.key, pick[0], pick[1]));
                      }}
                      data-slot="scheduler-slot"
                      className={slotCls(
                        cx(
                          'group/cell flex min-h-20 min-w-0 flex-col gap-1 border-b border-l border-line p-1 outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset dark:border-line-dark',
                          isToday && 'bg-primary/[0.04] dark:bg-primary/[0.08]',
                          pick ? 'cursor-pointer hover:bg-primary/[0.06] dark:hover:bg-primary/15' : 'cursor-not-allowed bg-black/[0.035] dark:bg-white/[0.04]',
                        ),
                        slotClassName ? { resource: r.key, start: toLocalISO(from), end: toLocalISO(to), date: dayKey(d), view: 'week', disabled: !pick } : null
                      )}
                      style={slotStyle}
                    >
                      {/* busy strip of the working hours */}
                      <div aria-hidden="true" className="relative h-1.5 shrink-0 overflow-hidden rounded-full bg-success/25 dark:bg-success/30">
                        {!loading && strip.map((p, i) => {
                          const l = share(p.start, ws, totalMin);
                          return (
                            <span
                              key={i}
                              className={cx('absolute inset-y-0', STRIP.primary)}
                              style={{
                                left: `${l * 100}%`,
                                width: `${(share(p.end, ws, totalMin) - l) * 100}%`,
                              }}
                            />
                          );
                        })}
                        {nowAt > 0 && nowAt < 1 && <span className="absolute inset-y-0 w-0.5 bg-danger" style={{ left: `${nowAt * 100}%` }} />}
                      </div>
                      {loading && <div aria-hidden="true" data-state="loading" className="h-8 animate-pulse rounded bg-black/[0.07] dark:bg-white/10" />}
                      {!loading && items.map((item) =>
                        eventEl(
                          item,
                          {
                            view: 'week',
                            resource: r,
                            start: item.start,
                            end: item.end,
                          },
                          'block w-full rounded',
                        ),
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // ---- list per resource on narrow screens: full times, titles, status and clashes, no sideways scroll
  const renderAgenda = () => (
    <div {...part('agenda', 'divide-y divide-line dark:divide-line-dark')} aria-busy={loading || undefined}>
      {rows.map((row) => {
        if (row.type === 'group')
          return (
            <h4 key={`g-${row.name}`} {...groupProps}>
              {row.name}
            </h4>
          );
        const r = row.resource;
        return (
          <section key={r.key} aria-label={r.title} className="px-3 py-2">
            <div className="text-sm font-semibold">{resourceRender ? resourceRender(r) : r.title}</div>
            {!resourceRender && r.description && <div className="text-xs text-ink/65 dark:text-ink-dark/65">{r.description}</div>}
            {days.map((d) => {
              const from = startOfDay(d);
              const items = loading ? [] : eventsIn(list, r.key, from, addDays(from, 1));
              const pick = loading ? null : freeSlotOf(r.key, d);
              return (
                <div key={dayKey(d)} className="mt-2">
                  {view === 'week' && <div className="text-xs font-medium text-ink/65 dark:text-ink-dark/65">{longDay(d)}</div>}
                  {loading ? (
                    <div aria-hidden="true" data-state="loading" className="mt-1 h-10 animate-pulse rounded bg-black/[0.07] dark:bg-white/10" />
                  ) : items.length ? (
                    <ul className="mt-1 flex flex-col gap-1">
                      {items.map((item) => {
                        const e = item.event;
                        const Tag = onEventClick ? 'button' : 'div';
                        const look = eventLook(e.color);
                        const status = statusName(e);
                        const clash = conflictText(e);
                        return (
                          <li key={e.key ?? `${e.resource}-${e._s.getTime()}-${e.title}`}>
                            <Tag
                              type={onEventClick ? 'button' : undefined}
                              data-slot="scheduler-event"
                              onClick={onEventClick && (() => onEventClick(e))}
                              className={tw(
                                cx(
                                  'block w-full rounded border-l-[3px] px-2 py-1.5 text-left text-sm leading-snug outline-none',
                                  look.className,
                                  e.status === 'tentative' && 'border-y border-r border-dashed',
                                  e.status === 'pending' && 'border-y border-r border-dotted',
                                  onEventClick && 'cursor-pointer focus-visible:ring-2 focus-visible:ring-primary',
                                ),
                                eventUser,
                              )}
                              style={{ ...look.style, ...eventStyle }}
                            >
                              <span className="block font-semibold tabular-nums">
                                {timeLabel(e._s, e._e)}
                                {status && <span className="font-normal"> · {status}</span>}
                              </span>
                              <span className={cx('block break-words', e.status === 'cancelled' && 'line-through')}>{e.title}</span>
                              {clash && <span className="block text-xs font-semibold text-danger-strong dark:text-danger-light">{clash}</span>}
                            </Tag>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="mt-1 text-xs text-ink/65 dark:text-ink-dark/65">{locale.noBookings}</p>
                  )}
                  {onSlotClick && !loading && (
                    pick ? (
                      <Button
                        size="small"
                        className="mt-1"
                        onClick={() => {
                          setNotice(null);
                          onSlotClick(slotInfo(r.key, pick[0], pick[1]));
                        }}
                      >
                        {locale.book(`${hm(pick[0])}–${hm(pick[1])}`)}
                      </Button>
                    ) : (
                      <p className="mt-1 text-xs text-ink/65 dark:text-ink-dark/65">{locale.noFreeSlot}</p>
                    )
                  )}
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );

  const narrow = responsive && width > 0 && width < AGENDA_WIDTH;
  // nothing booked in the shown period (among the shown resources)
  const periodFrom = startOfDay(days[0]);
  const periodTo = addDays(days[days.length - 1], 1);
  const shown = new Set<unknown>(resources.map((r) => r.key));
  const anyInPeriod = list.some((e) => shown.has(e.resource) && clipRange(e._s, e._e, periodFrom, periodTo));
  const emptyCls = 'px-3 py-6 text-center text-sm text-ink/65 dark:text-ink-dark/65';
  const live = loading ? locale.loading : notice;

  const rootStyle: CSSVarStyle = { '--sch-col': `min(max(${resourceWidth}px, ${resourceWidth / 16}rem), 34vw)` };
  return (
    <div
      ref={rootRef}
      {...rest}
      {...part('root', 'overflow-hidden rounded-lg border border-line bg-surface text-ink dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark', rootStyle)}
    >
      {bar}
      <div
        ref={scrollRef}
        onFocus={() => {
          focusInBody.current = true;
        }}
        onBlur={(e) => {
          if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) focusInBody.current = false;
        }}
        {...part('body', 'relative overflow-auto', { maxHeight: height })}
      >
        {failed ? (
          <div ref={stateRef} tabIndex={-1} role="alert" data-state="error" {...part('state', 'flex flex-col items-start gap-3 px-4 py-6 text-sm outline-none')}>
            <p className="font-medium text-danger-strong dark:text-danger-light">{error === true ? locale.loadFailed : error}</p>
            {onRetry && (
              <Button size="small" onClick={onRetry}>
                {locale.retry}
              </Button>
            )}
          </div>
        ) : loading && resourceRows.length === 0 ? (
          <div aria-hidden="true" data-state="loading" {...part('state', 'flex flex-col gap-2 p-3')}>
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded bg-black/[0.07] dark:bg-white/10" />
            ))}
          </div>
        ) : narrow ? (
          renderAgenda()
        ) : view === 'week' ? (
          renderWeek()
        ) : (
          renderDay()
        )}
      </div>
      {!failed && !loading && resourceRows.length === 0 && <p {...part('empty', emptyCls)}>{locale.noResources}</p>}
      {!failed && !loading && resourceRows.length > 0 && !anyInPeriod && (
        <p {...part('empty', emptyCls)}>
          {locale.noEvents}
          {onSlotClick ? ` ${locale.noEventsHint}` : ''}
        </p>
      )}
      <div role="status" {...part('notice', live ? 'border-t border-line px-3 py-2 text-xs text-ink/65 dark:border-line-dark dark:text-ink-dark/65' : 'sr-only')}>
        {live}
      </div>
    </div>
  );
}

