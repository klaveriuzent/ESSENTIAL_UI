/*
 * <eui-range-picker>: DatePicker.RangePicker as a custom element: two typed inputs and a two-month
 * calendar with quick ranges.
 *   <eui-range-picker name="period" value='["2026-01-01","2026-01-31"]' presets></eui-range-picker>
 *   <eui-range-picker presets='["today","last7Days","thisMonth"]' min="2026-01-01"></eui-range-picker>
 * The value is [start, end] as 'YYYY-MM-DD' strings, or null, like in React: the `value` property, or
 * a JSON attribute; `default-value` for the first value. A pick updates the `value` property and
 * fires `change`; setting the `value` attribute again later takes over.
 * presets: true (the attribute alone) = the common ranges, or a list of built-in names ('today',
 * 'yesterday', 'last7Days', 'last30Days', 'thisWeek', 'lastWeek', 'thisMonth', 'lastMonth',
 * 'thisQuarter', 'lastQuarter', 'thisYear', 'lastYear') and own { label, value: [start, end] }
 * (value may also be a function of today, from JS).
 * placeholder: JSON ["Start", "End"].
 * Events:
 *   change       detail { value: [string, string] | null, dateStrings: [string, string] }, as React's onChange
 *   open-change  detail { open: boolean }
 *   input        the native event of the text inputs, while typing
 * Forms: with `name`, two visually hidden inputs with that same name carry the start and then the end
 * date, so a native post sends name=START&name=END (bind to a string[] / List<string>, or use
 * name="period[]" in PHP); both are empty when there is no range. `required` blocks submitting while
 * empty; `form` and `disabled` pass through.
 * The fields show the dates in the locale's format (locale.format, e.g. 'DD/MM/YYYY') and read loose
 * typing (25/12/2026, 25-12-26, 2026-12-25); a typed date that does not exist or may not be picked stays
 * with a message under the field (part message, aria-invalid). disabledDate (property) blocks days.
 * The field is a group named by aria-label (else the locale's rangeLabel); each input is named.
 * Keys, like React: ArrowDown / Enter open; arrows move the keyboard day; Home / End go to the start /
 * end of the week; PageUp / PageDown change the month (Shift: the year); Enter picks the day (the first pick moves to the end input); Esc closes and
 * undoes the typing; Tab from the end input (or Shift+Tab) keeps valid typed dates and closes.
 * Content: slot="footer" (or renderExtraFooter) adds content under the months; cellRender draws a day.
 * Parts (data-slot="range-picker-<part>"): root, input, separator, suffix, clear, popup, presets,
 * preset, panel, header, body, weekday, cell, extra, footer, message. popup-class-name / popup-style alias popup.
 * Texts: the RangePicker locale and the `locale` prop. Presets: configure({ components: { 'DatePicker.RangePicker': {...} } }).
 */
import { RANGE_PICKER_PARTS, pickerNav, pickerRoot, pickerSuffix, popupPlacement, rangeBand, rangeCell, rangePanel, rangePreset } from '@klaveriuzent/essential-ui-core/recipes/date-picker.js';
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
import type { DateRules } from '@klaveriuzent/essential-ui-core/DatePicker/dates.js';
import { Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CircleX } from '@klaveriuzent/essential-ui-core/icons.js';
import { themeVars } from '@klaveriuzent/essential-ui-core/theme.js';
import type { Slot } from '@klaveriuzent/essential-ui-core/slots.js';
import { EuiElement } from './base.ts';
import type { ComponentTextsMap, ElementProps, EventDefs, OpenChangeDetail, PropDefs } from './base.ts';
import { h, setAttrs, svgIcon } from './dom.ts';
import { formProxy, formResetListener, headerButton, placeUnder, popupListeners, putContent, syncProxy, withPopupAlias } from './date-picker.ts';
import rangePickerTexts from '@klaveriuzent/essential-ui-core/locale/en_US/RangePicker.js';

/** detail of the change event: the ISO start and end dates (null when cleared), and the same as texts */
export interface RangePickerChangeDetail {
  value: [string, string] | null;
  dateStrings: [string, string];
}

const firstOfMonth = (d: Date): Date => new Date(d.getFullYear(), d.getMonth(), 1);
const daysBetween = (a: string, b: string): number => Math.round((Number(parseISO(b)) - Number(parseISO(a))) / 864e5) + 1;

/** One day cell of a month grid. */
/** The `locale` prop: the texts of the range picker. */
export type RangePickerLocale = Partial<ComponentTextsMap['RangePicker']>;

export type DaySlot = { out: HTMLElement; day: HTMLElement; band: HTMLElement; btn: HTMLElement; nodes: Node[] };
/** The elements of one month of the popup; rows: the 6 week rows (role="row") of the grid. */
export type MonthBox = { panel: HTMLElement; header: HTMLElement; title: HTMLElement; navs: HTMLElement[]; body: HTMLElement; weekdays: HTMLElement[]; rows: HTMLElement[]; slots: DaySlot[]; days: Date[] };

let uid = 0;

/** Whether both months show (the second hides below the sm breakpoint, 640px). */
const twoMonths = (): boolean => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia('(min-width: 640px)').matches : true);

/** The elements of the open popup. */
type RangePopupParts = { presets: HTMLUListElement; main: HTMLDivElement; months: MonthBox[]; extra: HTMLDivElement; footer: HTMLDivElement };
/** One entry of the `presets` list: a built-in name or an own { label, value }. */
type RangePresetItem = Exclude<EuiRangePicker['presets'], boolean | undefined>[number];
type RangePickerTexts = ComponentTextsMap['RangePicker'];
type RangePickerProps = ElementProps<typeof EuiRangePicker>;

export class EuiRangePicker extends EuiElement {
  static override part = 'range-picker';
  static override preset = 'DatePicker.RangePicker';
  static override defaultTexts = { RangePicker: rangePickerTexts };
  static override events = {
    change: "import('./range-picker.js').RangePickerChangeDetail",
    'open-change': "import('./base.js').OpenChangeDetail",
  } satisfies EventDefs;
  static override props = {
    value: { type: 'json', tsType: '[string, string] | null' },
    defaultValue: { type: 'json', attribute: 'default-value', tsType: '[string, string] | null' },
    presets: {
      type: 'json',
      tsType: 'boolean | (string | { label: string, value: [string, string] | ((today: Date) => [string | Date, string | Date]) })[]',
    },
    min: { type: 'string' },
    max: { type: 'string' },
    disabledDate: { type: 'json', attribute: false, tsType: '(date: string) => boolean | string | null | undefined' },
    allowClear: { type: 'boolean', attribute: 'allow-clear', default: true },
    placeholder: { type: 'json', tsType: '[string, string]' },
    size: { type: 'string', tsType: "'large' | 'middle' | 'small'" },
    status: { type: 'string', tsType: "'error' | 'warning' | ''" },
    disabled: { type: 'boolean', default: false },
    variant: { type: 'string', tsType: "'outlined' | 'filled' | 'borderless' | 'underlined'" },
    popupClassName: { type: 'string', attribute: 'popup-class-name' },
    popupStyle: { type: 'json', attribute: 'popup-style', tsType: 'Record<string, string | number>' },
    locale: { type: 'json', tsType: "import('./range-picker.js').RangePickerLocale" },
    cellRender: {
      type: 'json',
      attribute: false,
      tsType:
        "(date: string, info: { date: Date, type: 'date', today: boolean, selected: boolean, disabled: boolean, inRange: boolean, start: boolean, end: boolean }) => Node | string | number | null | undefined",
    },
    renderExtraFooter: { type: 'json', attribute: false, tsType: '() => Node | string | number | null | undefined' },
    name: { type: 'string' },
    required: { type: 'boolean', default: false },
    form: { type: 'string' },
    label: { type: 'string', attribute: 'aria-label' },
  } satisfies PropDefs;

  // Props (see button.ts): declared only, define() makes the accessors.
  declare value: [string, string] | null | undefined;
  declare defaultValue: [string, string] | null | undefined;
  declare presets: boolean | (string | { label: string; value: [string, string] | ((today: Date) => [string | Date, string | Date]) })[] | undefined;
  declare min: string | undefined;
  declare max: string | undefined;
  declare disabledDate: ((date: string) => boolean | string | null | undefined) | undefined;
  declare allowClear: boolean;
  declare placeholder: [string, string] | undefined;
  declare size: 'large' | 'middle' | 'small' | undefined;
  declare status: 'error' | 'warning' | '' | undefined;
  declare disabled: boolean;
  declare variant: 'outlined' | 'filled' | 'borderless' | 'underlined' | undefined;
  declare popupClassName: string | undefined;
  declare popupStyle: Record<string, string | number> | undefined;
  declare locale: RangePickerLocale | undefined;
  declare cellRender:
    | ((
        date: string,
        info: { date: Date; type: 'date'; today: boolean; selected: boolean; disabled: boolean; inRange: boolean; start: boolean; end: boolean }
      ) => Node | string | number | null | undefined)
    | undefined;
  declare renderExtraFooter: (() => Node | string | number | null | undefined) | undefined;
  declare name: string | undefined;
  declare required: boolean;
  declare form: string | undefined;
  declare label: string | undefined;

  // Internal state
  declare _open: boolean;
  /** the input being edited: 0 start, 1 end */
  declare _active: number;
  /** the text of the two inputs */
  declare _texts: [string, string];
  /** the first picked day, while waiting for the second */
  declare _draft: string | null;
  /** day (or preset range) under the pointer */
  declare _hover: string | [string, string] | null;
  /** the keyboard day */
  declare _cursor: Date;
  /** the first day of the left month */
  declare _view: Date;
  /** the value the texts were last taken from */
  declare _seen: string | undefined;
  declare _pos: { top: number; left: number } | null;
  /** a typed date that cannot be used: shown under the field */
  declare _error: string | null;
  /** why a chosen day cannot be picked: read out in the footer */
  declare _notice: string;
  /** base of the element ids */
  declare _uid: string;
  /** the format hint (screen readers) and the error message */
  declare _hint: HTMLSpanElement;
  declare _msg: HTMLSpanElement;
  declare _extraNodes: Node[];
  declare _presetButtons: HTMLButtonElement[];
  declare _presetList: RangePresetItem[];
  /** removes the listeners of the open popup */
  declare _off: (() => void) | undefined;
  /** follows a reset of the form */
  declare _onReset: ((e: Event) => void) | undefined;
  declare _root: HTMLSpanElement | undefined;
  // made by _build(), with _root
  declare _inputs: HTMLInputElement[] | undefined;
  declare _boxes: HTMLSpanElement[];
  declare _bars: HTMLSpanElement[];
  declare _separator: HTMLSpanElement;
  declare _suffix: SVGSVGElement;
  declare _clear: HTMLButtonElement;
  declare _proxies: HTMLInputElement[];
  // the popup, while open
  declare _popup: HTMLDivElement | undefined;
  declare _pp: RangePopupParts | undefined;

  constructor() {
    super();
    this._open = false;
    this._active = 0;
    this._texts = ['', ''];
    /** the first picked day, while waiting for the second */
    this._draft = null;
    /** day (or preset range) under the pointer */
    this._hover = null;
    this._cursor = startOfToday();
    this._view = firstOfMonth(this._cursor);
    this._seen = undefined;
    this._pos = null;
    this._error = null;
    this._notice = '';
    this._uid = `eui-range-picker-${++uid}`;
    this._extraNodes = [];
    this._presetButtons = [];
    this._presetList = [];
  }

  override attributeChangedCallback(name: string, old?: string | null, next?: string | null): void {
    if (name === 'value' && !this._internal && old !== next) delete this._own.value;
    super.attributeChangedCallback(name);
  }

  override connected(): void {
    if (this._seen === undefined) {
      const v = this._current();
      this._cursor = parseISO(v?.[0]) ?? startOfToday();
      this._view = firstOfMonth(this._cursor);
    }
    // a form reset goes back to the starting value (the value attribute, else default-value)
    this._onReset ??= formResetListener(this, () => {
      delete this._own.value;
      this._close(false);
      this._seen = undefined;
      this.requestUpdate();
    });
    document.addEventListener('reset', this._onReset, true);
  }

  override disconnected(): void {
    if (this._onReset) document.removeEventListener('reset', this._onReset, true);
    this._close(false);
  }

  _current(): [string, string] | null {
    const p = this.props;
    const v = p.value !== undefined ? p.value : p.defaultValue;
    return Array.isArray(v) && v[0] && v[1] ? [String(v[0]), String(v[1])] : null;
  }

  _localeTexts(): RangePickerTexts {
    return this.texts('RangePicker', (this.props as RangePickerProps).locale) as RangePickerTexts;
  }

  /** The display format of the fields (values stay 'YYYY-MM-DD'). */
  _format(): string {
    return this._localeTexts().format || 'YYYY-MM-DD';
  }

  _show(v: string | null | undefined): string {
    return formatDate(v, this._format());
  }

  /** The value as the two fields show it. */
  _shown(value: [string, string] | null): [string, string] {
    return [this._show(value?.[0]), this._show(value?.[1])];
  }

  _rules(): DateRules {
    const { min, max, disabledDate } = this.props as RangePickerProps;
    return { min, max, disabledDate };
  }

  /** Why a day cannot be picked, or null. */
  _blocked(iso: string): string | null {
    return dateBlocked(iso, this._rules(), this._localeTexts(), this._format());
  }

  _allowed(iso: string): boolean {
    return !this._blocked(iso);
  }

  _change(range: [string, string] | null): void {
    const next: [string, string] | null = range && range[0] && range[1] ? [range[0], range[1]] : null;
    this._own.value = next;
    this.requestUpdate();
    this.emit('change', { value: next, dateStrings: next ? [...next] : ['', ''] } satisfies RangePickerChangeDetail);
  }

  _showMonthOf(d: Date): void {
    const v = this._view;
    if (d < v) this._view = firstOfMonth(d);
    else if (d >= addMonths(v, 2)) this._view = firstOfMonth(addMonths(d, -1));
  }

  _openPanel(which: number): void {
    this._active = which;
    this.requestUpdate();
    if (this.props.disabled || this._open) return;
    const value = this._current();
    const start = parseISO(value?.[which]) ?? parseISO(value?.[0]) ?? startOfToday();
    this._cursor = start;
    this._view = firstOfMonth(which === 1 && value ? addMonths(start, -1) : start);
    this._draft = null;
    this._hover = null;
    this._notice = '';
    this._pos = null;
    this._open = true;
    this._off = popupListeners({
      inside: (t) => t instanceof Node && (!!this._root?.contains(t) || !!this._popup?.contains(t)),
      popup: () => this._popup ?? null,
      onOutside: () => this._finish(),
      onMove: () => this.requestUpdate(),
    });
    this.emit('open-change', { open: true } satisfies OpenChangeDetail);
  }

  _close(notify = true): void {
    this._draft = null;
    this._hover = null;
    if (!this._open) return;
    this._open = false;
    this._off?.();
    this._off = undefined;
    this.slotTarget('footer', null);
    this._popup?.remove();
    this._popup = undefined;
    this._extraNodes = [];
    this._presetButtons = [];
    this.requestUpdate();
    if (notify) this.emit('open-change', { open: false } satisfies OpenChangeDetail);
  }

  /**
   * Keep typed dates when both are valid and allowed; a date that is wrong stays with a message.
   * Only one filled (a pick left halfway) goes back to the value.
   */
  _applyTexts(): void {
    const [a, b] = this._texts;
    const value = this._current();
    this._error = null;
    if (a.trim() === '' && b.trim() === '') {
      if (value) this._change(null);
      this._texts = ['', ''];
    } else if (a.trim() === '' || b.trim() === '') this._texts = this._shown(value);
    else {
      const texts = this._localeTexts();
      const [ra, rb] = [readTypedDate(a, this._format(), this._rules(), texts), readTypedDate(b, this._format(), this._rules(), texts)];
      if (ra.iso && rb.iso) {
        const next = orderRange(ra.iso, rb.iso);
        if (next[0] !== value?.[0] || next[1] !== value?.[1]) this._change(next);
        this._texts = this._shown(next);
      } else this._error = ra.error ?? rb.error;
    }
    this.requestUpdate();
  }

  _finish(): void {
    this._close();
    this._applyTexts();
  }

  _commit(range: [string, string]): void {
    this._change(range);
    this._texts = this._shown(range);
    this._error = null;
    this._close();
  }

  _pick(d: Date): void {
    const iso = toISO(d);
    const why = this._blocked(iso);
    if (why) {
      this._notice = why;
      this.requestUpdate();
      return;
    }
    this._notice = '';
    this._cursor = d;
    const value = this._current();
    if (this._draft) this._commit(orderRange(this._draft, iso));
    else if (this._active === 1 && value) this._commit(orderRange(value[0], iso)); // changing only the end
    else {
      this._draft = iso;
      this._texts = [this._show(iso), ''];
      this._active = 1;
      this.requestUpdate();
    }
  }

  _onText(which: number): void {
    const t = this._inputs?.[which].value ?? '';
    this._texts = which === 0 ? [t, this._texts[1]] : [this._texts[0], t];
    this._error = null;
    const d = parseISO(parseDate(t, this._format()).iso);
    if (d) {
      this._cursor = d;
      this._showMonthOf(d);
    }
    if (!this._open) this._openPanel(which);
    else this.requestUpdate();
  }

  _onKeyDown(which: number, e: KeyboardEvent): void {
    if (!this._open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault();
        this._openPanel(which);
      }
      return;
    }
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    const weekStart = Number(this._localeTexts().weekStart) || 0;
    const target = (c: Date): Date | null =>
      moves[e.key] ? addDays(c, moves[e.key]) : e.key === 'Home' ? startOfWeek(c, weekStart) : e.key === 'End' ? addDays(startOfWeek(c, weekStart), 6) : null;
    const next = target(this._cursor);
    if (next) {
      e.preventDefault();
      const d = next;
      this._notice = '';
      this._cursor = d;
      this._hover = toISO(d);
      this._showMonthOf(d);
      this.requestUpdate();
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      const d = addMonths(this._cursor, (e.key === 'PageUp' ? -1 : 1) * (e.shiftKey ? 12 : 1));
      this._cursor = d;
      this._showMonthOf(d);
      this.requestUpdate();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const [a, b] = this._texts;
      const shown = this._shown(this._current());
      const format = this._format();
      const changed = a !== shown[0] || b !== shown[1];
      if (changed && parseDate(a, format).iso && parseDate(b, format).iso) this._finish();
      else if (changed && !this._draft && a.trim() && b.trim()) {
        // a typed date that is not a date: say so, keep the text
        const texts = this._localeTexts();
        this._error = readTypedDate(a, format, this._rules(), texts).error ?? readTypedDate(b, format, this._rules(), texts).error;
        this.requestUpdate();
      } else {
        const toEnd = !this._draft && !(this._active === 1 && this._current());
        this._pick(this._cursor);
        if (toEnd) this._inputs?.[1].focus();
      }
    } else if (e.key === 'Escape') {
      this._close();
      this._texts = this._shown(this._current());
      this._error = null;
      this.requestUpdate();
    } else if (e.key === 'Tab' && (which === 1 || e.shiftKey)) {
      this._finish();
    }
  }

  _build(): void {
    const root = h('span', {
      on: {
        mousedown: (e) => {
          // a press on the box (not on an input) opens the panel on the active input
          const t = e.target as Element;
          if (t.tagName !== 'INPUT' && !t.closest('button')) {
            e.preventDefault();
            this._inputs?.[this._active].focus();
            this._openPanel(this._active);
          }
        },
        click: (e) => {
          const t = e.target as Element;
          if (t.tagName === 'INPUT' && this._inputs?.includes(t as HTMLInputElement)) this._openPanel(t === this._inputs[1] ? 1 : 0);
        },
      },
    });
    this._root = root;
    const input = (which: number) =>
      h('input', {
        attrs: { autocomplete: 'off', role: 'combobox', 'aria-haspopup': 'dialog' },
        on: {
          focus: () => {
            if (this._active !== which) {
              this._active = which;
              this.requestUpdate();
            }
          },
          input: () => this._onText(which),
          keydown: (e) => this._onKeyDown(which, e),
          blur: () => !this._open && this._applyTexts(),
          change: (e) => e.stopPropagation(),
        },
      });
    this._inputs = [input(0), input(1)];
    this._boxes = [h('span', { className: RANGE_PICKER_PARTS.inputBox }, [this._inputs[0]]), h('span', { className: RANGE_PICKER_PARTS.inputBox }, [this._inputs[1]])];
    this._bars = [h('span', { className: RANGE_PICKER_PARTS.activeBar, attrs: { 'aria-hidden': 'true' } }), h('span', { className: RANGE_PICKER_PARTS.activeBar, attrs: { 'aria-hidden': 'true' } })];
    this._separator = h('span', { attrs: { 'aria-hidden': 'true' }, text: '→' });
    this._suffix = svgIcon(Calendar);
    this._clear = h(
      'button',
      {
        attrs: { type: 'button' },
        on: {
          mousedown: (e) => e.preventDefault(),
          click: (e) => {
            e.stopPropagation();
            this._change(null);
            this._texts = ['', ''];
            this._error = null;
            this._close();
          },
        },
      },
      [svgIcon(CircleX)]
    );
    this._proxies = [formProxy(() => this._inputs?.[0]), formProxy(() => this._inputs?.[1])];
    this._hint = h('span', { className: RANGE_PICKER_PARTS.hint, attrs: { id: `${this._uid}-hint` } });
    this._msg = h('span', { attrs: { id: `${this._uid}-error`, role: 'alert' } });
    root.append(this._boxes[0], this._separator, this._boxes[1], this._hint, this._suffix, this._proxies[0], this._proxies[1]);
    this.own(root);
  }

  override render(p: RangePickerProps): void {
    if (!this._root) this._build();
    const value = this._current();
    const texts = this.texts('RangePicker', p.locale) as RangePickerTexts;
    const format = texts.format || 'YYYY-MM-DD';
    const key = `${value ? value.join('|') : ''}|${format}`;
    if (key !== this._seen) {
      this._seen = key;
      this._texts = [formatDate(value?.[0], format), formatDate(value?.[1], format)];
      this._error = null;
    }
    const part = this.parts(withPopupAlias(p));
    const size = p.size ?? this.config.componentSize ?? 'middle';
    const disabled = !!p.disabled;
    const root = this._root as HTMLSpanElement;
    const inputs = this._inputs as HTMLInputElement[];
    const clearable = !!(p.allowClear && (value || this._texts[0] || this._texts[1]) && !disabled);

    const error = this._error;
    const invalid = p.status === 'error' || !!error;
    // the keyboard day has a cell only while its month shows (one month on a narrow screen)
    const cursor = this._cursor;
    const cursorShown = cursor >= this._view && cursor < addMonths(this._view, this._open && twoMonths() ? 2 : 1);
    this.applyPart(root, part('root', pickerRoot({ size, status: invalid ? 'error' : p.status, disabled, variant: p.variant, active: this._open })));
    setAttrs(root, { role: 'group', 'aria-label': p.label ?? texts.rangeLabel });
    const hintText = texts.formatHint(format);
    if (this._hint.textContent !== hintText) this._hint.textContent = hintText;
    inputs.forEach((input, which) => {
      const placeholder = Array.isArray(p.placeholder) ? p.placeholder[which] : undefined;
      const name = which === 0 ? texts.startPlaceholder : texts.endPlaceholder;
      setAttrs(input, {
        placeholder: placeholder ?? name,
        disabled,
        'aria-expanded': this._open ? 'true' : 'false',
        'aria-invalid': invalid ? 'true' : null,
        'aria-label': placeholder ?? name,
        'aria-controls': this._open ? `${this._uid}-panel` : null,
        // focus stays in the input: name the day the arrow keys moved to
        'aria-activedescendant': this._open && this._active === which && cursorShown ? `${this._uid}-${toISO(cursor)}` : null,
        'aria-describedby': error ? `${this._uid}-hint ${this._uid}-error` : `${this._uid}-hint`,
      });
      if (input.value !== this._texts[which]) input.value = this._texts[which];
      this.applyPart(input, part('input', RANGE_PICKER_PARTS.input));
      const box = this._boxes[which];
      const bar = this._bars[which];
      if (this._open && this._active === which) {
        if (bar.parentNode !== box) box.append(bar);
      } else bar.remove();
    });
    this.applyPart(this._separator, part('separator', RANGE_PICKER_PARTS.separator));
    this.applyPart(this._suffix, part('suffix', pickerSuffix(clearable)));
    const clear = this._clear;
    if (clearable) {
      if (clear.parentNode !== root) root.insertBefore(clear, this._proxies[0]);
      setAttrs(clear, { 'aria-label': texts.clear });
      this.applyPart(clear, part('clear', RANGE_PICKER_PARTS.clear));
    } else clear.remove();
    this._proxies.forEach((proxy, i) => syncProxy(proxy, { name: p.name, value: value?.[i] ?? '', required: p.required, disabled, form: p.form }));

    // the message under the field
    const msg = this._msg;
    if (error) {
      if (msg.textContent !== error) msg.textContent = error;
      this.applyPart(msg, part('message', RANGE_PICKER_PARTS.message));
      if (msg.parentNode !== this || msg.previousSibling !== root) this.own(msg, root.nextSibling);
    } else this.drop(msg);

    if (this._open) this._renderPopup(p, part, texts, value);
  }

  _makeMonth(second: boolean): MonthBox {
    const nav = (delta: number) => () => {
      this._view = addMonths(this._view, delta);
      this.requestUpdate();
    };
    const title = h('span', { className: RANGE_PICKER_PARTS.title, attrs: { 'aria-live': 'polite' } });
    const navs = second
      ? [headerButton(ChevronRight, nav(1)), headerButton(ChevronsRight, nav(12))]
      : [headerButton(ChevronsLeft, nav(-12)), headerButton(ChevronLeft, nav(-1)), headerButton(ChevronRight, nav(1)), headerButton(ChevronsRight, nav(12))];
    const header = h('div', {}, second ? [title, ...navs] : [navs[0], navs[1], title, navs[2], navs[3]]);
    const body = h('div', { attrs: { role: 'grid' } });
    const weekdays = Array.from({ length: 7 }, () => h('span', { attrs: { role: 'columnheader' } }));
    const row = () => h('div', { className: RANGE_PICKER_PARTS.row, attrs: { role: 'row' } });
    const rows = Array.from({ length: 6 }, row);
    const box: MonthBox = { panel: h('div', {}, [header, body]), header, title, navs, body, weekdays, rows, slots: [], days: [] };
    box.slots = Array.from({ length: 42 }, (_, i) => {
      const band = h('span', { attrs: { 'aria-hidden': 'true' } });
      const btn = h('button', {
        attrs: { type: 'button', tabindex: '-1', role: 'gridcell' },
        on: {
          click: () => this._pick(box.days[i]),
          mouseenter: () => {
            const iso = toISO(box.days[i]);
            if (this._allowed(iso) && (this._draft || !Array.isArray(this._hover)) && this._hover !== iso) {
              this._hover = iso;
              this.requestUpdate();
            }
          },
        },
      });
      return { out: h('span', { attrs: { 'aria-hidden': 'true' } }), day: h('div', { className: RANGE_PICKER_PARTS.day }, [btn]), band, btn, nodes: [] };
    });
    const head = row();
    head.append(...weekdays);
    body.append(head, ...rows);
    return box;
  }

  _makePopup(): void {
    const pop = h('div', { attrs: { 'data-popup': '', role: 'dialog', id: `${this._uid}-panel` }, on: { mousedown: (e) => e.preventDefault() } });
    const presets = h('ul');
    const months = [this._makeMonth(false), this._makeMonth(true)];
    const monthRow = h('div', {
      className: RANGE_PICKER_PARTS.months,
      on: {
        mouseleave: () => {
          if (!Array.isArray(this._hover) && this._hover !== null) {
            this._hover = null;
            this.requestUpdate();
          }
        },
      },
    }, [months[0].panel, months[1].panel]);
    const extra = h('div');
    const footer = h('div', { attrs: { 'aria-live': 'polite' } });
    const main = h('div', { className: RANGE_PICKER_PARTS.main }, [monthRow, footer]);
    pop.append(main);
    document.body.append(pop);
    this._popup = pop;
    this._pp = { presets, main, months, extra, footer };
    this.slotTarget('footer', extra);
  }

  _renderPopup(p: RangePickerProps, part: Slot, texts: RangePickerTexts, value: [string, string] | null): void {
    if (!this._popup) this._makePopup();
    const pop = this._popup as HTMLDivElement;
    const x = this._pp as RangePopupParts;
    const format = texts.format || 'YYYY-MM-DD';
    const weekStart = Number(texts.weekStart) || 0;
    setAttrs(pop, { 'aria-label': p.label ?? texts.rangeLabel });

    // quick ranges
    const presets = p.presets === undefined && this.getAttribute('presets') === '' ? true : p.presets;
    const list: RangePresetItem[] = presets === true ? DEFAULT_PRESETS : Array.isArray(presets) ? presets : [];
    this._presetList = list;
    // a name the texts do not know shows as itself
    const label = (item: RangePresetItem) => (typeof item === 'string' ? ((texts.presets as Record<string, string | undefined> | undefined)?.[item] ?? item) : item?.label);
    if (list.length) {
      if (x.presets.parentNode !== pop) pop.insertBefore(x.presets, x.main);
      this.applyPart(x.presets, part('presets', RANGE_PICKER_PARTS.presets));
      if (this._presetButtons.length !== list.length) {
        this._presetButtons = list.map((_, i) =>
          h('button', {
            attrs: { type: 'button' },
            on: {
              mouseenter: () => {
                const range = presetRange(this._presetList[i], undefined, Number(this._localeTexts().weekStart) || 0);
                if (!this._draft && range) {
                  this._hover = range;
                  this.requestUpdate();
                }
              },
              mouseleave: () => {
                if (!this._draft) {
                  this._hover = null;
                  this.requestUpdate();
                }
              },
              click: () => {
                const range = presetRange(this._presetList[i], undefined, Number(this._localeTexts().weekStart) || 0);
                if (range) this._commit(range);
              },
            },
          })
        );
        x.presets.replaceChildren(...this._presetButtons.map((b) => h('li', {}, [b])));
      }
      list.forEach((item, i) => {
        const btn = this._presetButtons[i];
        const range = presetRange(item, undefined, weekStart);
        btn.textContent = label(item) ?? '';
        btn.disabled = !range || !this._allowed(range[0]) || !this._allowed(range[1]);
        this.applyPart(btn, part('preset', rangePreset(isPreset(value, item, undefined, weekStart))));
      });
    } else x.presets.remove();

    // months
    const hover = this._hover;
    const preview = Array.isArray(hover) ? hover : this._draft ? orderRange(this._draft, hover ?? this._draft) : value;
    const todayISO = toISO(startOfToday());
    const cursorISO = toISO(this._cursor);
    x.months.forEach((m, mi) => {
      const second = mi === 1;
      const first = addMonths(this._view, mi);
      const title = `${texts.months[first.getMonth()]} ${first.getFullYear()}`;
      this.applyPart(m.panel, part('panel', rangePanel(second)));
      this.applyPart(m.header, part('header', RANGE_PICKER_PARTS.header));
      m.title.textContent = title;
      const labels = second ? [texts.nextMonth, texts.nextYear] : [texts.prevYear, texts.prevMonth, texts.nextMonth, texts.nextYear];
      m.navs.forEach((b, i) => {
        setAttrs(b, { 'aria-label': labels[i] });
        // on a narrow screen only one month shows, so it carries the forward buttons too
        b.className = pickerNav(!second && i >= 2 && 'sm:hidden');
      });
      setAttrs(m.body, { 'aria-label': title });
      this.applyPart(m.body, part('body', RANGE_PICKER_PARTS.body));
      const short = weekOrder(texts.weekdays, weekStart);
      const long = weekOrder(texts.weekdaysLong, weekStart);
      m.weekdays.forEach((w, i) => {
        w.textContent = short[i] ?? '';
        setAttrs(w, { 'aria-label': long[i] ?? null });
        this.applyPart(w, part('weekday', RANGE_PICKER_PARTS.weekday));
      });
      m.days = monthGrid(first, weekStart);
      const [a, b] = preview ?? [];
      m.days.forEach((d, i) => {
        const s = m.slots[i];
        const iso = toISO(d);
        const row = m.rows[Math.floor(i / 7)];
        const at = row.childNodes[i % 7] ?? null;
        if (d.getMonth() !== first.getMonth()) {
          if (at !== s.out) row.insertBefore(s.out, at);
          s.day.remove();
          return;
        }
        if (at !== s.day) row.insertBefore(s.day, at);
        s.out.remove();
        const why = this._blocked(iso);
        const ok = !why;
        const isStart = iso === a;
        const isEnd = iso === b;
        const within = !!(a && b && iso > a && iso < b);
        if (a && b && a !== b && (within || isStart || isEnd)) {
          s.band.className = rangeBand(isStart, isEnd);
          if (s.band.parentNode !== s.day) s.day.insertBefore(s.band, s.btn);
        } else s.band.remove();
        setAttrs(s.btn, {
          id: `${this._uid}-${iso}`,
          'aria-label': dayLabel(d, texts, { today: iso === todayISO, selected: isStart || isEnd, note: why }),
          'aria-selected': isStart || isEnd || within ? 'true' : null,
          'aria-disabled': ok ? null : 'true',
          'aria-current': iso === todayISO ? 'date' : null,
        });
        this.applyPart(s.btn, part('cell', rangeCell({ allowed: ok, end: isStart || isEnd, today: iso === todayISO, cursor: iso === cursorISO })));
        if (p.cellRender) {
          if (!s.nodes.length) s.btn.textContent = '';
          s.nodes = putContent(s.btn, s.nodes, p.cellRender(iso, { date: d, type: 'date', today: iso === todayISO, selected: isStart || isEnd, disabled: !ok, inRange: within, start: isStart, end: isEnd }));
        } else {
          s.nodes = [];
          const text = String(d.getDate());
          if (s.btn.textContent !== text || s.btn.childNodes.length !== 1) s.btn.textContent = text;
        }
      });
    });

    // extra: slot="footer" content and / or renderExtraFooter()
    this._extraNodes = putContent(x.extra, this._extraNodes, p.renderExtraFooter ? p.renderExtraFooter() : null, (n) => this.mark(n));
    if (this._extraNodes.length || this.hasSlotted('footer')) {
      if (x.extra.parentNode !== x.main) x.main.insertBefore(x.extra, x.footer);
      this.applyPart(x.extra, part('extra', RANGE_PICKER_PARTS.extra));
    } else x.extra.remove();

    this.applyPart(x.footer, part('footer', RANGE_PICKER_PARTS.footer));
    if (this._notice) x.footer.replaceChildren(h('span', { text: this._notice }));
    else if (this._draft) x.footer.replaceChildren(h('span', { text: texts.pickEnd }));
    else if (preview) {
      x.footer.replaceChildren(
        h('span', { className: RANGE_PICKER_PARTS.footerRange, text: `${formatDate(preview[0], format)} → ${formatDate(preview[1], format)}` }),
        h('span', { className: RANGE_PICKER_PARTS.footerDays, text: texts.days(daysBetween(preview[0], preview[1])) })
      );
    } else x.footer.replaceChildren(h('span', { text: ' ' }));

    const theme = themeVars(this.config.theme);
    this.applyPart(pop, part('popup', RANGE_PICKER_PARTS.popup, { ...theme, ...popupPlacement(this._pos) }));
    if (this._root) this._pos = placeUnder(this._root, pop);
    this.applyPart(pop, part('popup', RANGE_PICKER_PARTS.popup, { ...theme, ...popupPlacement(this._pos) }));
  }

  /**
   * Moves focus to the start input.
   */
  override focus(options?: FocusOptions): void {
    this._inputs?.[0].focus(options);
  }

  override blur(): void {
    for (const input of this._inputs ?? []) input.blur();
  }
}

EuiRangePicker.define('eui-range-picker');
