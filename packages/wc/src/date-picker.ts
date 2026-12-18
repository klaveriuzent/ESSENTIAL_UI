/*
 * <eui-date-picker>: the DatePicker component as a custom element.
 *   <eui-date-picker name="deliveryDate" default-value="2026-03-15"></eui-date-picker>
 *   <eui-date-picker min="2026-01-01" max="2026-12-31" required></eui-date-picker>
 *   <eui-date-picker picker="month" name="period"></eui-date-picker>
 * Values are plain strings, like in React: date 'YYYY-MM-DD', month 'YYYY-MM', week 'YYYY-Www',
 * time 'HH:mm', show-time 'YYYY-MM-DDTHH:mm'. picker="date" (the default) has its own calendar popup;
 * the other pickers and show-time use the browser's own input.
 *
 * Value: the `value` property / attribute (null or '' is empty), or `default-value` for the first
 * value. A pick or a typed date updates the `value` property and fires `change`; setting the `value`
 * attribute again later takes over.
 * Events:
 *   change       detail { value: string | null, dateString: string }, as React's onChange(value, dateString)
 *   open-change  detail { open: boolean } when the calendar opens or closes
 *   input        the native event of the text input, while typing
 * Forms: with `name`, a visually hidden input (inside the element) holds the value, so a native form
 * post sends name=YYYY-MM-DD; `required` blocks submitting while it is empty (focus then goes to the
 * visible input); `form` and `disabled` pass through. week / month / time / show-time post the
 * browser input itself.
 * Calendar keys, like React: ArrowDown / Enter open; arrows move the day; PageUp / PageDown change
 * the month (with Shift: the year); Enter picks the highlighted (or typed) day; Esc closes and undoes
 * the typing; Tab keeps a valid typed date and closes.
 * Content: slot="footer" (or the renderExtraFooter property) adds content at the bottom of the calendar.
 * The cellRender property (date, info) => Node | string draws the content of a day.
 * Parts (classNames / styles keys, data-slot="date-picker-<part>"): root, input, suffix, clear, popup,
 * header, body, weekday, cell, extra, footer. popup-class-name / popup-style are aliases of the popup part.
 * Texts: the DatePicker locale (configure({ locale }) / <eui-config-provider>) and the `locale` prop.
 */
import { DATE_PICKER_PARTS, dayCell, nativeInput, pickerClear, pickerNav, pickerRoot, pickerSuffix, popupPlacement } from '@klaveriuzent/essential-ui-core/recipes/date-picker.js';
import { addDays, addMonths, monthGrid, parseISO, startOfToday, toISO } from '@klaveriuzent/essential-ui-core/DatePicker/dates.js';
import { Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CircleX } from '@klaveriuzent/essential-ui-core/icons.js';
import { computePosition } from '@klaveriuzent/essential-ui-core/floating.js';
import { escapeLayer, inNestedPopup } from '@klaveriuzent/essential-ui-core/overlay.js';
import { themeVars } from '@klaveriuzent/essential-ui-core/theme.js';
import { tw } from '@klaveriuzent/essential-ui-core/tw.js';
import type { Slot } from '@klaveriuzent/essential-ui-core/slots.js';
import { EuiElement } from './base.ts';
import type { ComponentTextsMap, ElementProps, EventDefs, HostProps, OpenChangeDetail, PropDefs } from './base.ts';
import { h, setAttrs, setStyle, svgIcon } from './dom.ts';
import type { IconShapes } from './dom.ts';
import datePickerTexts from '@klaveriuzent/essential-ui-core/locale/en_US/DatePicker.js';

/** detail of the change event: the ISO date (null when cleared) and the same as text ('' when cleared) */
export interface DatePickerChangeDetail {
  value: string | null;
  dateString: string;
}

const INPUT_TYPES: Record<string, string> = { date: 'date', week: 'week', month: 'month', time: 'time' };

// ---------- helpers shared with <eui-range-picker>

/** Props that have popup-class-name / popup-style aliases (see withPopupAlias). */
/** The `locale` prop: the texts of the date picker. */
export type DatePickerLocale = Partial<ComponentTextsMap['DatePicker']>;

export type PopupAliasProps = HostProps & { popupClassName?: string; popupStyle?: Record<string, string | number> };

/**
 * Props with popupClassName / popupStyle folded into the popup part.
 */
export function withPopupAlias<P extends PopupAliasProps>(p: P): P {
  const { classNames, styles, popupClassName, popupStyle } = p;
  return {
    ...p,
    classNames: popupClassName ? { ...classNames, popup: classNames?.popup ? tw(popupClassName, classNames.popup) : popupClassName } : classNames,
    styles: popupStyle ? { ...styles, popup: { ...popupStyle, ...styles?.popup } } : styles,
  };
}

/**
 * A visually hidden input that carries the value in a native form post and blocks submitting when
 * `required` and empty. It takes no focus with Tab; the browser's "fill in this field" focus goes on
 * to `focusTarget()`.
 */
export function formProxy(focusTarget: () => HTMLElement | null | undefined): HTMLInputElement {
  const input = h('input', { attrs: { tabindex: '-1', 'aria-hidden': 'true', autocomplete: 'off' }, on: { focus: () => focusTarget()?.focus() } });
  setStyle(input, { position: 'absolute', width: 1, height: 1, margin: 0, padding: 0, border: 0, opacity: 0, pointerEvents: 'none' });
  return input;
}

/** What syncProxy() writes on a form proxy. */
export interface ProxyState {
  name?: string;
  value: string;
  required?: boolean;
  disabled?: boolean;
  form?: string;
}

/**
 * Updates a form proxy: name, value, required, disabled, form.
 */
export function syncProxy(input: HTMLInputElement, { name, value, required, disabled, form }: ProxyState): void {
  setAttrs(input, { name: name ?? null, required: !!required, disabled: !!disabled, form: form ?? null });
  if (input.value !== value) input.value = value;
}

/**
 * Follows a reset of the picker's form (its `form` attribute, else the form around it): once the
 * browser has reset the fields, `restore()` puts the starting value back. Returns the listener to
 * add on connect and remove on disconnect (capture phase on the document).
 */
export function formResetListener(el: EuiElement, restore: () => void): (e: Event) => void {
  return (e: Event) => {
    const id = el.prop('form');
    const form = typeof id === 'string' && id ? document.getElementById(id) : el.closest('form');
    if (!form || e.target !== form) return;
    // the browser resets the fields after the event (and not at all when it is cancelled)
    setTimeout(() => {
      if (!e.defaultPrevented) restore();
    }, 0);
  };
}

/** Options of popupListeners(). */
export interface PopupListenerOptions {
  /** true for a press inside the picker (field or popup) */
  inside: (t: EventTarget | null) => boolean;
  popup: () => HTMLElement | null;
  onOutside: () => void;
  onMove: () => void;
  onEscape?: (e: KeyboardEvent) => void;
}

/**
 * While a popup is open: outside presses (not in a popup opened from it), page scroll / resize, and
 * an Esc layer so a Modal around the picker does not close on the picker's Esc. Returns the cleanup;
 * the Esc layer goes a moment later, so the Esc that closed the popup does not also reach the layer below.
 */
export function popupListeners({ inside, popup, onOutside, onMove, onEscape }: PopupListenerOptions): () => void {
  const offEsc = escapeLayer(onEscape);
  const down = (e: Event) => {
    if (!inside(e.target) && !inNestedPopup(e.target, popup())) onOutside();
  };
  const scroll = (e: Event) => {
    const pop = popup();
    if (!(e.target instanceof Node && pop?.contains(e.target))) onMove();
  };
  document.addEventListener('mousedown', down);
  window.addEventListener('resize', onMove);
  window.addEventListener('scroll', scroll, true);
  return () => {
    document.removeEventListener('mousedown', down);
    window.removeEventListener('resize', onMove);
    window.removeEventListener('scroll', scroll, true);
    setTimeout(offEsc, 0);
  };
}

/**
 * Where the popup goes under `anchor` (bottomLeft, 4px gap).
 */
export const placeUnder = (anchor: Element, panel: HTMLElement): { top: number; left: number } => {
  const p = computePosition(anchor.getBoundingClientRect(), panel.offsetWidth, panel.offsetHeight, 'bottomLeft', 4);
  return { top: p.top, left: p.left };
};

/**
 * A previous / next button of the calendar header.
 */
export const headerButton = (shape: IconShapes, onClick: () => void): HTMLButtonElement => h('button', { attrs: { type: 'button' }, on: { click: onClick } }, [svgIcon(shape, { className: DATE_PICKER_PARTS.navIcon })]);

/**
 * Puts the result of a render property (a Node, a string or a number) into `box`, replacing what an
 * earlier call put there. Returns the nodes put in.
 * @param content  a Node, or a value shown as text (null, undefined, false and '' put nothing)
 * @param mark  called for each node put in
 */
export function putContent(box: Element, old: Node[], content: unknown, mark: (n: Node) => Node = (n) => n): Node[] {
  for (const n of old) n.parentNode?.removeChild(n);
  if (content === null || content === undefined || content === false || content === '') return [];
  const node = content instanceof Node ? content : document.createTextNode(String(content));
  const nodes = node.nodeType === 11 ? [...node.childNodes] : [node];
  for (const n of nodes) mark(n);
  box.insertBefore(node, box.firstChild);
  return nodes;
}

const contains = (a: Node | null, b: Node | null) => !!(a && b && a.contains(b));

// ---------- the element

export class EuiDatePicker extends EuiElement {
  static override part = 'date-picker';
  static override preset = 'DatePicker';
  static override defaultTexts = { DatePicker: datePickerTexts };
  static override events = {
    change: "import('./date-picker.js').DatePickerChangeDetail",
    'open-change': "import('./base.js').OpenChangeDetail",
  } satisfies EventDefs;
  static override props = {
    value: { type: 'string', tsType: 'string | null' },
    defaultValue: { type: 'string', attribute: 'default-value', tsType: 'string | null' },
    picker: { type: 'string', default: 'date', tsType: "'date' | 'week' | 'month' | 'time'" },
    showTime: { type: 'boolean', attribute: 'show-time', default: false },
    min: { type: 'string' },
    max: { type: 'string' },
    allowClear: { type: 'boolean', attribute: 'allow-clear', default: true },
    placeholder: { type: 'string' },
    size: { type: 'string', tsType: "'large' | 'middle' | 'small'" },
    status: { type: 'string', tsType: "'error' | 'warning' | ''" },
    disabled: { type: 'boolean', default: false },
    variant: { type: 'string', tsType: "'outlined' | 'filled' | 'borderless' | 'underlined'" },
    popupClassName: { type: 'string', attribute: 'popup-class-name' },
    popupStyle: { type: 'json', attribute: 'popup-style', tsType: 'Record<string, string | number>' },
    locale: { type: 'json', tsType: "import('./date-picker.js').DatePickerLocale" },
    cellRender: {
      type: 'json',
      attribute: false,
      tsType: "(date: string, info: { date: Date, type: 'date', today: boolean, selected: boolean, disabled: boolean, outside: boolean }) => Node | string | number | null | undefined",
    },
    renderExtraFooter: { type: 'json', attribute: false, tsType: '() => Node | string | number | null | undefined' },
    name: { type: 'string' },
    required: { type: 'boolean', default: false },
    form: { type: 'string' },
    label: { type: 'string', attribute: 'aria-label' },
  } satisfies PropDefs;

  // Props (see button.ts): declared only, define() creates the accessors.
  declare value: string | null | undefined;
  declare defaultValue: string | null | undefined;
  declare picker: 'date' | 'week' | 'month' | 'time';
  declare showTime: boolean;
  declare min: string | undefined;
  declare max: string | undefined;
  declare allowClear: boolean;
  declare placeholder: string | undefined;
  declare size: 'large' | 'middle' | 'small' | undefined;
  declare status: 'error' | 'warning' | '' | undefined;
  declare disabled: boolean;
  declare variant: 'outlined' | 'filled' | 'borderless' | 'underlined' | undefined;
  declare popupClassName: string | undefined;
  declare popupStyle: Record<string, string | number> | undefined;
  declare locale: DatePickerLocale | undefined;
  declare cellRender: ((date: string, info: { date: Date; type: 'date'; today: boolean; selected: boolean; disabled: boolean; outside: boolean }) => Node | string | number | null | undefined) | undefined;
  declare renderExtraFooter: (() => Node | string | number | null | undefined) | undefined;
  declare name: string | undefined;
  declare required: boolean;
  declare form: string | undefined;
  declare label: string | undefined;

  // Internal state
  declare _open: boolean;
  /** the text in the input (may differ from the value while typing) */
  declare _text: string;
  /** the value the text was last synced to */
  declare _seen: string | null | undefined;
  /** the highlighted day; its month is the one shown */
  declare _view: Date;
  /** the 42 days of the calendar shown */
  declare _days: Date[];
  /** where the popup goes (null: not measured yet) */
  declare _pos: { top: number; left: number } | null;
  /** nodes put in the extra part by renderExtraFooter */
  declare _extraNodes: Node[];
  /** removes the popup listeners */
  declare _off: (() => void) | undefined;
  /** follows a reset of the form */
  declare _onReset: ((e: Event) => void) | undefined;
  /** true: the calendar field was built, false: the browser input */
  declare _mode: boolean | undefined;
  declare _root: HTMLSpanElement | undefined;
  declare _input: HTMLInputElement | undefined;
  declare _clear: HTMLButtonElement | undefined;
  /** calendar mode only */
  declare _suffix: SVGSVGElement | undefined;
  declare _proxy: HTMLInputElement | undefined;
  declare _popup: HTMLDivElement | undefined;
  /** the parts of the popup (made with it) */
  declare _pp: DatePickerPopupParts | undefined;

  constructor() {
    super();
    this._open = false;
    this._text = '';
    this._seen = undefined;
    this._view = startOfToday();
    this._days = [];
    this._pos = null;
    this._extraNodes = [];
  }

  override attributeChangedCallback(name: string, old?: string | null, next?: string | null): void {
    // a new value attribute takes over from the value the user picked
    if (name === 'value' && !this._internal && old !== next) delete this._own.value;
    super.attributeChangedCallback(name);
  }

  override connected(): void {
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

  /** The current value. */
  _current(): string | null {
    const p = this.props as DatePickerProps;
    return p.value !== undefined ? p.value || null : p.defaultValue || null;
  }

  _inRange(iso: string): boolean {
    const { min, max } = this.props as DatePickerProps;
    return (!min || iso >= min) && (!max || iso <= max);
  }

  _change(v: string): void {
    const next = v === '' ? null : v;
    this._own.value = next;
    this.requestUpdate();
    this.emit('change', { value: next, dateString: v } satisfies DatePickerChangeDetail);
  }

  _openPanel(): void {
    if (this.props.disabled || this._open) return;
    this._view = parseISO(this._current()) ?? startOfToday();
    this._pos = null;
    this._open = true;
    this._off = popupListeners({
      inside: (t) => t instanceof Node && (contains(this._root ?? null, t) || contains(this._popup ?? null, t)),
      popup: () => this._popup ?? null,
      onOutside: () => this._finish(),
      onMove: () => this.requestUpdate(),
    });
    this.requestUpdate();
    this.emit('open-change', { open: true } satisfies OpenChangeDetail);
  }

  _close(notify = true): void {
    if (!this._open) return;
    this._open = false;
    this._off?.();
    this._off = undefined;
    this.slotTarget('footer', null);
    this._popup?.remove();
    this._popup = undefined;
    this._extraNodes = [];
    this.requestUpdate();
    if (notify) this.emit('open-change', { open: false } satisfies OpenChangeDetail);
  }

  /** Keep what was typed when it is a valid, allowed date; otherwise go back to the current value. */
  _applyText(): void {
    const value = this._current();
    const text = this._text;
    if (text === '') {
      if (value) this._change('');
    } else if (text !== value) {
      if (parseISO(text) && this._inRange(text)) this._change(text);
      else {
        this._text = value ?? '';
        this.requestUpdate();
      }
    }
  }

  _finish(): void {
    this._close();
    this._applyText();
  }

  _commit(date: Date): void {
    const iso = toISO(date);
    if (!this._inRange(iso)) return;
    if (iso !== this._current()) this._change(iso);
    this._text = iso;
    this._close();
  }

  _onKeyDown(e: KeyboardEvent): void {
    if (!this._open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault();
        this._openPanel();
      }
      return;
    }
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (moves[e.key]) {
      e.preventDefault();
      this._view = addDays(this._view, moves[e.key]);
      this.requestUpdate();
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      this._view = addMonths(this._view, (e.key === 'PageUp' ? -1 : 1) * (e.shiftKey ? 12 : 1));
      this.requestUpdate();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const text = this._text;
      const value = this._current();
      const typed = parseISO(text);
      if (text === '') {
        if (value) this._change('');
        this._close();
      } else this._commit(typed && text !== value ? typed : this._view);
    } else if (e.key === 'Escape') {
      this._close();
      this._text = this._current() ?? '';
      this.requestUpdate();
    } else if (e.key === 'Tab') {
      this._finish();
    }
  }

  _onText(): void {
    const t = this._input?.value ?? '';
    this._text = t;
    if (t === '') return;
    const d = parseISO(t);
    if (d) this._view = d;
    if (!this._open) this._openPanel();
    else this.requestUpdate();
  }

  _build(calendar: boolean): void {
    const old = this._root;
    this._mode = calendar;
    const root = h('span');
    this._root = root;
    this._clear = h('button', { attrs: { type: 'button' }, on: { mousedown: (e) => e.preventDefault() } }, [svgIcon(CircleX)]);
    if (calendar) {
      const input = h('input', {
        attrs: { autocomplete: 'off', role: 'combobox', 'aria-haspopup': 'dialog' },
        on: {
          input: () => this._onText(),
          keydown: (e) => this._onKeyDown(e),
          // while open, the popup keeps focus in the input and outside presses finish; this covers a closed popup
          blur: () => !this._open && this._applyText(),
          change: (e) => e.stopPropagation(),
        },
      });
      this._input = input;
      this._suffix = svgIcon(Calendar);
      this._proxy = formProxy(() => this._input);
      root.addEventListener('click', () => {
        this._input?.focus();
        this._openPanel();
      });
      this._clear.addEventListener('click', (e) => {
        e.stopPropagation();
        this._change('');
        this._text = '';
        this._input?.focus();
      });
      root.append(input, this._suffix, this._proxy);
    } else {
      const input = h('input', {
        on: {
          input: () => this._change(this._input?.value ?? ''),
          change: (e) => e.stopPropagation(),
        },
      });
      this._input = input;
      this._suffix = undefined;
      this._proxy = undefined;
      this._clear.addEventListener('click', () => this._change(''));
      root.append(input);
    }
    this.own(root, old ?? null);
    this.drop(old);
  }

  override render(p: DatePickerProps): void {
    const calendar = p.picker === 'date' && !p.showTime;
    if (this._mode !== calendar || !this._root) {
      this._close(false);
      this._build(calendar);
    }
    const value = p.value !== undefined ? p.value || null : p.defaultValue || null;
    if (value !== this._seen) {
      this._seen = value;
      this._text = value ?? '';
    }
    const texts = this.texts('DatePicker', p.locale);
    const pp = withPopupAlias(p);
    const part = this.parts(pp);
    const size = p.size ?? this.config.componentSize ?? 'middle';
    const disabled = !!p.disabled;
    // made by _build
    const input = this._input as HTMLInputElement;
    const root = this._root as HTMLSpanElement;
    const common = { disabled, 'aria-invalid': p.status === 'error' ? 'true' : null, 'aria-label': p.label ?? null };

    if (!calendar) {
      this.applyPart(root, part('root', pickerRoot({ size, status: p.status, disabled, variant: p.variant, calendar: false })));
      const type = p.showTime && p.picker === 'date' ? 'datetime-local' : (INPUT_TYPES[p.picker] ?? 'date');
      if (input.type !== type) input.type = type;
      setAttrs(input, { ...common, min: p.min ?? null, max: p.max ?? null, placeholder: p.placeholder ?? null, name: p.name ?? null, required: !!p.required, form: p.form ?? null });
      if (input.value !== (value ?? '')) input.value = value ?? '';
      this.applyPart(input, part('input', nativeInput(!value)));
      const clearable = p.allowClear && value && !disabled;
      this._showClear(clearable, part, texts, true, null);
      return;
    }

    const clearable = !!(p.allowClear && value && !disabled);
    this.applyPart(root, part('root', pickerRoot({ size, status: p.status, disabled, variant: p.variant, active: this._open })));
    setAttrs(input, { ...common, placeholder: p.placeholder ?? texts.placeholder, 'aria-expanded': this._open ? 'true' : 'false' });
    if (input.value !== this._text) input.value = this._text;
    this.applyPart(input, part('input', DATE_PICKER_PARTS.input));
    this.applyPart(this._suffix as SVGSVGElement, part('suffix', pickerSuffix(clearable)));
    this._showClear(clearable, part, texts, false, this._proxy ?? null);
    syncProxy(this._proxy as HTMLInputElement, { name: p.name, value: value ?? '', required: p.required, disabled, form: p.form });

    if (this._open) this._renderPopup(p, part, texts, value);
  }

  /**
   * @param show  a falsy value hides the clear button
   * @param native  the browser-input pickers
   * @param before  where the button goes in the field (null: at the end)
   */
  _showClear(show: boolean | string | null, part: Slot, texts: DatePickerTexts, native: boolean, before: Node | null): void {
    const clear = this._clear as HTMLButtonElement;
    const root = this._root as HTMLSpanElement;
    if (!show) {
      clear.remove();
      return;
    }
    if (clear.parentNode !== root) root.insertBefore(clear, before);
    setAttrs(clear, { 'aria-label': texts.clear });
    this.applyPart(clear, part('clear', pickerClear(native)));
  }

  _makePopup(): void {
    const pop = h('div', { attrs: { 'data-popup': '', role: 'dialog' }, on: { mousedown: (e) => e.preventDefault() } });
    const header = h('div');
    const title = h('span', { className: DATE_PICKER_PARTS.title, attrs: { 'aria-live': 'polite' } });
    const nav = (delta: number) => () => {
      this._view = addMonths(this._view, delta);
      this.requestUpdate();
    };
    const navs = [headerButton(ChevronsLeft, nav(-12)), headerButton(ChevronLeft, nav(-1)), headerButton(ChevronRight, nav(1)), headerButton(ChevronsRight, nav(12))];
    header.append(navs[0], navs[1], title, navs[2], navs[3]);
    const body = h('div', { attrs: { role: 'grid' } });
    const weekdays = Array.from({ length: 7 }, () => h('span', { attrs: { role: 'columnheader' } }));
    const cells = Array.from({ length: 42 }, (_, i) =>
      h('button', {
        attrs: { type: 'button', role: 'gridcell', tabindex: '-1' },
        on: {
          click: () => this._commit(this._days[i]),
          mouseenter: () => {
            const d = this._days[i];
            if (!d || d.getMonth() !== this._view.getMonth() || !this._inRange(toISO(d)) || toISO(d) === toISO(this._view)) return;
            this._view = d;
            this.requestUpdate();
          },
        },
      })
    );
    body.append(...weekdays, ...cells);
    const extra = h('div');
    const today = h('button', { className: DATE_PICKER_PARTS.today, attrs: { type: 'button' }, on: { click: () => this._commit(startOfToday()) } });
    const footer = h('div', {}, [today]);
    pop.append(header, body, footer);
    document.body.append(pop);
    this._popup = pop;
    this._pp = { header, title, navs, body, weekdays, cells, extra, today, footer, cellNodes: cells.map((): Node[] => []) };
    this.slotTarget('footer', extra);
  }

  _renderPopup(p: DatePickerProps, part: Slot, texts: DatePickerTexts, value: string | null): void {
    if (!this._popup) this._makePopup();
    // made by _makePopup
    const pop = this._popup as HTMLDivElement;
    const x = this._pp as DatePickerPopupParts;
    const view = this._view;
    const label = `${texts.months[view.getMonth()]} ${view.getFullYear()}`;
    setAttrs(pop, { 'aria-label': label });
    this.applyPart(x.header, part('header', DATE_PICKER_PARTS.header));
    x.title.textContent = label;
    [texts.prevYear, texts.prevMonth, texts.nextMonth, texts.nextYear].forEach((l, i) => {
      setAttrs(x.navs[i], { 'aria-label': l });
      x.navs[i].className = pickerNav();
    });
    this.applyPart(x.body, part('body', DATE_PICKER_PARTS.body));
    x.weekdays.forEach((w, i) => {
      w.textContent = texts.weekdays[i] ?? '';
      this.applyPart(w, part('weekday', DATE_PICKER_PARTS.weekday));
    });
    const days = monthGrid(view);
    this._days = days;
    const todayISO = toISO(startOfToday());
    const viewISO = toISO(view);
    days.forEach((d, i) => {
      const iso = toISO(d);
      const cell = x.cells[i];
      const outside = d.getMonth() !== view.getMonth();
      const selected = iso === value;
      const allowed = this._inRange(iso);
      const today = iso === todayISO;
      setAttrs(cell, { 'aria-selected': selected ? 'true' : 'false', 'aria-disabled': allowed ? null : 'true', 'aria-current': today ? 'date' : null });
      this.applyPart(cell, part('cell', dayCell({ allowed, selected, outside, today, focused: iso === viewISO })));
      const content = p.cellRender ? p.cellRender(iso, { date: d, type: 'date', today, selected, disabled: !allowed, outside }) : String(d.getDate());
      if (typeof content === 'string' && !p.cellRender) {
        if (cell.textContent !== content || cell.childNodes.length !== 1) cell.textContent = content;
        x.cellNodes[i] = [];
      } else {
        if (!x.cellNodes[i].length) cell.textContent = '';
        x.cellNodes[i] = putContent(cell, x.cellNodes[i], content);
      }
    });

    // extra: slot="footer" content and / or renderExtraFooter()
    this._extraNodes = putContent(x.extra, this._extraNodes, p.renderExtraFooter ? p.renderExtraFooter() : null, (n) => this.mark(n));
    if (this._extraNodes.length || this.hasSlotted('footer')) {
      if (x.extra.parentNode !== pop) pop.insertBefore(x.extra, x.footer);
      this.applyPart(x.extra, part('extra', DATE_PICKER_PARTS.extra));
    } else x.extra.remove();
    this.applyPart(x.footer, part('footer', DATE_PICKER_PARTS.footer));
    x.today.textContent = texts.today;
    x.today.disabled = !this._inRange(todayISO);

    // placement: measured with the content in place, then shown
    const theme = themeVars(this.config.theme);
    this.applyPart(pop, part('popup', DATE_PICKER_PARTS.popup, { ...theme, ...popupPlacement(this._pos) }));
    if (this._root) this._pos = placeUnder(this._root, pop);
    this.applyPart(pop, part('popup', DATE_PICKER_PARTS.popup, { ...theme, ...popupPlacement(this._pos) }));
  }

  /**
   * Moves focus to the text input.
   */
  override focus(options?: FocusOptions): void {
    this._input?.focus(options);
  }

  override blur(): void {
    this._input?.blur();
  }
}

/** What render() gets. */
type DatePickerProps = ElementProps<typeof EuiDatePicker>;
/** The DatePicker texts (enUS.DatePicker with the locale on top). */
type DatePickerTexts = ComponentTextsMap['DatePicker'];

/** The parts of the calendar popup, made once per opening. */
interface DatePickerPopupParts {
  header: HTMLDivElement;
  title: HTMLSpanElement;
  /** previous year, previous month, next month, next year */
  navs: HTMLButtonElement[];
  body: HTMLDivElement;
  weekdays: HTMLSpanElement[];
  cells: HTMLButtonElement[];
  extra: HTMLDivElement;
  today: HTMLButtonElement;
  footer: HTMLDivElement;
  /** per cell, the nodes cellRender put in */
  cellNodes: Node[][];
}

EuiDatePicker.define('eui-date-picker');
