/*
 * <eui-select>: the Select component as a custom element.
 *   <eui-select name="vendor" placeholder="Choose a vendor" allow-clear
 *     options='[{"value":"alfa","label":"PT Alfa Jaya"},{"value":"beta","label":"CV Beta Mandiri"}]'></eui-select>
 *   <eui-select name="items" mode="multiple" required>
 *     <option value="chair">Office chairs</option>
 *     <optgroup label="Supplies"><option value="toner" selected>Printer toner</option></optgroup>
 *   </eui-select>
 *
 * Options: the `options` JSON attribute / property ({ value, label, disabled? }, or a group
 * { label, options: [...] }), or, when there is none, native <option> / <optgroup> children (value,
 * text, disabled; `selected` marks the starting value). Children are read when they are added or
 * removed; editing an option's text in place is not picked up (set `options` instead).
 * columns (JSON) shows the options as table rows; optionRender / popupRender / tagRender and a
 * column's render are functions, so they are properties only.
 *
 * Form: with `name`, hidden inputs keep the value for a plain form post (one per chosen value in
 * multiple mode, all with that name; an empty single select posts ""). `required` blocks the submit
 * through a visually hidden required input while nothing is chosen. disabled / form pass through.
 *
 * Events (CustomEvent, bubbling):
 *   change       a value was chosen, removed or cleared: detail { value, option } (value is an
 *                array in multiple mode, option the matching option objects)
 *   search       the search text changed (show-search / multiple): detail { value }
 *   open-change  the list opened or closed: detail { open }
 *   retry        "Try again" next to load-error was pressed (or Enter in an empty list)
 *
 * States: `loading` shows a spinner, a "Loading…" row and aria-busy; `load-error` (present: the
 * built-in text, or its own text) shows the message with "Try again"; the search text stays. A live
 * region reads the number of results, loading, the error and what was added / removed / cleared.
 * `max-tag-count` shows that many tags and a "+n" tag naming the rest.
 *
 * Keyboard (as in React): ArrowDown / ArrowUp / Enter / Space open; arrows move past disabled
 * options; Home / End and typing a letter jump (without search); Enter chooses; Esc and Tab close;
 * Backspace removes the last tag in multiple mode; Ctrl+Z puts back what Backspace, a tag's × or the
 * clear button removed; typing filters when searchable. Enter / Space on a × or the clear button only
 * remove. The combobox (an inner span, or the search input) carries aria-expanded,
 * aria-controls (while open) and aria-activedescendant; the list is a listbox of options, groups are
 * role="group" named by their title.
 *
 * The `value` property reads the current value; setting it (or the attribute) replaces it.
 * Methods: focus(), blur(), open(), close().
 * Parts (data-slot="select-<part>"): root, value, placeholder, tag, search, arrow, clear, popup,
 * header, list, group, option, empty. The list renders in <body> (data-popup) and takes the theme
 * of the surrounding <eui-config-provider>.
 */
import { SELECT_PARTS, selectCell, selectHeaderCell, selectOption, selectRoot, selectSearch, selectSearchBox } from '@klaveriuzent/essential-ui-core/recipes/select.js';
import {
  cellValue,
  columnFilter,
  defaultFilter,
  edgeIndex,
  flattenOptions,
  gridColumns,
  isTypeAheadKey,
  optionRuns,
  selectPopupPosition,
  selectStatusText,
  splitTags,
  stepIndex,
  TYPE_AHEAD_PAUSE,
  typeAhead,
  wantedPopupWidth,
} from '@klaveriuzent/essential-ui-core/Select/select.js';
import { textOf } from '@klaveriuzent/essential-ui-core/Select/textOf.js';
import { escapeLayer, inNestedPopup } from '@klaveriuzent/essential-ui-core/overlay.js';
import { themeVars } from '@klaveriuzent/essential-ui-core/theme.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { Check, ChevronDown, CircleX, Loader2, Search, X } from '@klaveriuzent/essential-ui-core/icons.js';
import type { SelectOption, TypeAheadState } from '@klaveriuzent/essential-ui-core/Select/select.js';
import type { Slot } from '@klaveriuzent/essential-ui-core/slots.js';
import { EuiElement } from './base.ts';
import type { ComponentTextsMap, ElementProps, EventDefs, PropDefs } from './base.ts';
import { h, setAttrs, svgIcon } from './dom.ts';
import { place } from './portal.ts';
import selectTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Select.js';

/** The value: one option value, or an array of them in multiple mode (null: nothing chosen). */
export type SelectValue = string | number | (string | number)[] | null;
/** detail of the change event: option is the chosen option (an array of them in multiple mode) */
export interface SelectChangeDetail {
  value: SelectValue | undefined;
  option: SelectOption | SelectOption[] | undefined;
}
/** detail of the search event */
export interface SelectSearchDetail {
  value: string;
}
/** detail of the open-change event */
export interface SelectOpenChangeDetail {
  open: boolean;
}

/** One item of `options`: an option, or a group ({ label, options }) of options. Extra fields stay on it. */
export interface SelectOptionItem {
  value?: string | number;
  label?: unknown;
  disabled?: boolean;
  options?: { value?: string | number; label?: unknown; disabled?: boolean; [key: string]: unknown }[];
  [key: string]: unknown;
}

// Callbacks get an option as found in `options` (core SelectOption: its fields as given). They are written as methods ({ f(...): R }['f']): an app may type the option
// with its own interface, (input, option: VendorOption) => ..., and still pass the callback.
/** `filterOption` as a function: whether `option` matches the typed text. */
export type SelectFilter = { f(input: string, option: SelectOption): boolean }['f'];
/** What an option row shows. */
export type SelectOptionRender = { f(option: SelectOption, info: { selected: boolean; index: number }): Node | string }['f'];
/** What a selected value shows as a tag (mode="multiple"); `option` is undefined for a value not in `options`. */
export type SelectTagRender = {
  f(props: { label: unknown; value: unknown; option: SelectOption | undefined; closable: boolean; onClose: (e?: Event) => void }): Node;
}['f'];
/** A column of the option list (`columns`). */
export interface SelectColumn {
  title?: string;
  dataIndex?: string | string[];
  width?: number;
  align?: 'left' | 'center' | 'right';
  key?: string | number;
  render?: { f(value: unknown, option: SelectOption, index: number): Node | string | number | null | undefined }['f'];
}
/** The `locale` prop: the texts of the select. */
export type SelectLocale = Partial<ComponentTextsMap['Select']>;

const OPTION_TYPE = "import('./select.js').SelectOptionItem[]";
const COLUMN_TYPE = "import('./select.js').SelectColumn[]";
const VALUE_TYPE = 'string | number | (string | number)[] | null';

let uid = 0;

/** Values from attributes may arrive as numbers ("1" is JSON); compare as text too. */
const same = (a: unknown, b: unknown): boolean => a === b || (a !== null && a !== undefined && b !== null && b !== undefined && typeof a !== 'object' && String(a) === String(b));
const serialize = (v: unknown): string => (v !== null && typeof v === 'object' ? JSON.stringify(v) : String(v ?? ''));

/** A node as is; any other value as text (null, undefined and booleans as empty text). */
const asNode = (c: unknown): Node => (c instanceof Node ? c : document.createTextNode(c === null || c === undefined || typeof c === 'boolean' ? '' : String(c)));

export class EuiSelect extends EuiElement {
  static override part = 'select';
  static override preset = 'Select';
  static override defaultTexts = { Select: selectTexts };
  static override events = {
    change: "import('./select.js').SelectChangeDetail",
    search: "import('./select.js').SelectSearchDetail",
    'open-change': "import('./select.js').SelectOpenChangeDetail",
    retry: 'undefined',
  } satisfies EventDefs;
  static override props = {
    options: { type: 'json', tsType: OPTION_TYPE },
    value: { type: 'json', tsType: VALUE_TYPE },
    defaultValue: { type: 'json', attribute: 'default-value', tsType: VALUE_TYPE },
    mode: { type: 'string', tsType: "'multiple'" },
    showSearch: { type: 'boolean', attribute: 'show-search', default: false },
    filterOption: { type: 'json', attribute: 'filter-option', tsType: "boolean | import('./select.js').SelectFilter" },
    allowClear: { type: 'boolean', attribute: 'allow-clear', default: false },
    loading: { type: 'boolean', default: false },
    loadError: { type: 'string', attribute: 'load-error', tsType: 'string | boolean' },
    maxTagCount: { type: 'number', attribute: 'max-tag-count' },
    placeholder: { type: 'string' },
    notFoundContent: { type: 'string', attribute: 'not-found-content' },
    listHeight: { type: 'number', attribute: 'list-height', default: 256 },
    columns: { type: 'json', tsType: COLUMN_TYPE },
    popupWidth: { type: 'number', attribute: 'popup-width' },
    optionRender: { type: 'json', attribute: false, tsType: "import('./select.js').SelectOptionRender" },
    popupRender: { type: 'json', attribute: false, tsType: '(menu: DocumentFragment) => Node' },
    tagRender: { type: 'json', attribute: false, tsType: "import('./select.js').SelectTagRender" },
    popupClassName: { type: 'string', attribute: 'popup-class-name' },
    popupStyle: { type: 'json', attribute: 'popup-style', tsType: 'Record<string, string | number>' },
    size: { type: 'string', tsType: "'large' | 'middle' | 'small'" },
    status: { type: 'string', tsType: "'error' | 'warning' | ''" },
    disabled: { type: 'boolean', default: false },
    variant: { type: 'string', tsType: "'outlined' | 'filled' | 'borderless' | 'underlined'" },
    name: { type: 'string' },
    required: { type: 'boolean', default: false },
    form: { type: 'string' },
    id: { type: 'string', consume: true },
    label: { type: 'string', attribute: 'aria-label' },
    labelledby: { type: 'string', attribute: 'aria-labelledby' },
    describedby: { type: 'string', attribute: 'aria-describedby' },
    locale: { type: 'json', tsType: "import('./select.js').SelectLocale" },
  } satisfies PropDefs;

  // Props (see button.ts): declared only, define() creates the accessors. `value` has its own
  // accessor below; id is an HTMLElement member.
  declare options: SelectOptionItem[] | undefined;
  declare defaultValue: SelectValue | undefined;
  declare mode: 'multiple' | undefined;
  declare showSearch: boolean;
  declare filterOption: boolean | SelectFilter | undefined;
  declare allowClear: boolean;
  declare loading: boolean;
  declare loadError: string | boolean | undefined;
  declare maxTagCount: number | undefined;
  declare placeholder: string | undefined;
  declare notFoundContent: string | undefined;
  declare listHeight: number;
  declare columns: SelectColumn[] | undefined;
  declare popupWidth: number | undefined;
  declare optionRender: SelectOptionRender | undefined;
  declare popupRender: ((menu: DocumentFragment) => Node) | undefined;
  declare tagRender: SelectTagRender | undefined;
  declare popupClassName: string | undefined;
  declare popupStyle: Record<string, string | number> | undefined;
  declare size: 'large' | 'middle' | 'small' | undefined;
  declare status: 'error' | 'warning' | '' | undefined;
  declare disabled: boolean;
  declare variant: 'outlined' | 'filled' | 'borderless' | 'underlined' | undefined;
  declare name: string | undefined;
  declare required: boolean;
  declare form: string | undefined;
  declare label: string | undefined;
  declare labelledby: string | undefined;
  declare describedby: string | undefined;
  declare locale: SelectLocale | undefined;

  // Internal state
  /** the current value (in the shape of the mode), once _hasValue */
  declare _value: SelectValue | undefined;
  declare _hasValue: boolean;
  /** the value prop last taken over */
  declare _seen: unknown;
  declare _open: boolean;
  declare _search: string;
  /** index of the highlighted option in the filtered list */
  declare _active: number;
  declare _listId: string;
  /** hidden inputs for a form post */
  declare _hidden: HTMLInputElement[];
  /** the tags shown in multiple mode */
  declare _tags: Node[];
  // while open
  declare _offEsc: (() => void) | undefined;
  declare _onDown: ((e: Event) => void) | undefined;
  declare _onMove: ((e: Event) => void) | undefined;
  declare _onResize: (() => void) | undefined;
  declare _ro: ResizeObserver | undefined;
  declare _onReset: ((e: Event) => void) | undefined;
  // the field's parts (made by _build)
  declare _root: HTMLDivElement | undefined;
  /** the combobox without search (holds the value / placeholder) */
  declare _combo: HTMLSpanElement | undefined;
  /** the live region */
  declare _live: HTMLSpanElement | undefined;
  /** the "+n" tag of maxTagCount */
  declare _more: HTMLSpanElement | undefined;
  /** what the live region says after an action ('' = the list's own state) */
  declare _said: string;
  /** the value before the last remove / clear (Ctrl+Z) */
  declare _undo: { value: SelectValue | undefined } | null;
  declare _typed: TypeAheadState;
  /** focus put back on the search input must not open the list */
  declare _quietFocus: boolean;
  /** aria-required was set by the select (a Form item may set it too: only ours is taken back) */
  declare _reqOn: boolean;
  declare _input: HTMLInputElement | undefined;
  declare _searchBox: HTMLSpanElement | undefined;
  declare _searchValue: HTMLSpanElement | undefined;
  declare _searchPlaceholder: HTMLSpanElement | undefined;
  declare _valueEl: HTMLSpanElement | undefined;
  declare _placeholderEl: HTMLSpanElement | undefined;
  declare _arrow: HTMLSpanElement | undefined;
  declare _clear: HTMLButtonElement | undefined;
  declare _required: HTMLInputElement | undefined;
  /** what the tags, the arrow icon and the field's children were last made for */
  declare _tagKey: string | undefined;
  declare _tagRender: EuiSelect['tagRender'];
  declare _arrowKey: string | undefined;
  declare _placed: Node[] | undefined;
  // the popup in <body> and its parts
  declare _popup: HTMLDivElement | undefined;
  declare _listKey: string | undefined;
  declare _optionRender: EuiSelect['optionRender'];
  declare _popupRender: EuiSelect['popupRender'];
  declare _header: HTMLDivElement | undefined;
  declare _empty: HTMLLIElement | undefined;
  declare _loadingRow: HTMLDivElement | undefined;
  declare _errorRow: HTMLDivElement | undefined;
  declare _ul: HTMLUListElement | undefined;
  declare _rows: HTMLLIElement[] | undefined;
  declare _groups: HTMLElement[] | undefined;
  declare _activeShown: number | undefined;

  constructor() {
    super();
    this._value = undefined;
    this._hasValue = false;
    this._seen = undefined;
    this._open = false;
    this._search = '';
    this._active = 0;
    this._listId = `eui-select-${++uid}`;
    this._hidden = [];
    this._tags = [];
    this._said = '';
    this._undo = null;
    this._typed = { text: '', at: 0 };
    this._quietFocus = false;
    this._reqOn = false;
  }

  // ---------- value

  /**
   * The current value (an array in multiple mode).
   */
  get value(): SelectValue | undefined {
    if (this._hasValue) return this._value;
    const p = this.props as SelectProps;
    return this._canon(p.value ?? p.defaultValue ?? this._childDefault(), p.mode === 'multiple', this._flat(p).flat);
  }

  set value(v: SelectValue | undefined) {
    this._own.value = v;
    this.requestUpdate();
    this._setFromProp(v);
  }

  _setFromProp(v: unknown): void {
    const p = this.props as SelectProps;
    this._value = this._canon(v, p.mode === 'multiple', this._flat(p).flat);
    this._hasValue = true;
    this._seen = v;
  }

  /**
   * A value in the shape of the mode, with option values in place of look-alikes ("1" -> 1).
   */
  _canon(v: unknown, multiple: boolean, flat: SelectOption[]): SelectValue | undefined {
    // option values and given values are strings or numbers
    const fix = (x: unknown) => (flat.find((o) => same(o?.value, x))?.value ?? x) as string | number;
    if (multiple) return (Array.isArray(v) ? v : v === undefined || v === null || v === '' ? [] : [v]).map(fix);
    if (Array.isArray(v)) v = v[0];
    return v === undefined || v === null ? v : fix(v);
  }

  // ---------- options

  /** native <option> / <optgroup> children as options */
  _childOptions(): SelectOption[] {
    const read = (o: Element): SelectOption => {
      const text = (o.textContent ?? '').trim();
      return { value: o.getAttribute('value') ?? text, label: o.getAttribute('label') ?? text, ...(o.hasAttribute('disabled') ? { disabled: true } : {}) };
    };
    const out: SelectOption[] = [];
    for (const n of this.slotted('default')) {
      if (n.nodeType !== 1) continue;
      const el = n as Element;
      if (el.localName === 'option') out.push(read(el));
      else if (el.localName === 'optgroup') out.push({ label: el.getAttribute('label') ?? '', options: [...el.children].filter((c) => c.localName === 'option').map(read) });
    }
    return out;
  }

  /** the starting value marked with `selected` on native option children */
  _childDefault(): string | string[] | undefined {
    const picked: string[] = [];
    for (const n of this.slotted('default')) {
      if (n.nodeType !== 1) continue;
      const el = n as Element;
      const opts = el.localName === 'option' ? [el] : el.localName === 'optgroup' ? [...el.querySelectorAll('option')] : [];
      for (const o of opts) if (o.hasAttribute('selected')) picked.push(o.getAttribute('value') ?? (o.textContent ?? '').trim());
    }
    if (!picked.length) return undefined;
    return this.prop('mode') === 'multiple' ? picked : picked[0];
  }

  _flat(p: SelectProps): { flat: SelectOption[]; groupOf: Map<SelectOption, unknown> } {
    return flattenOptions(Array.isArray(p.options) ? p.options : this._childOptions());
  }

  // ---------- open / close

  /** Opens the list. */
  open(at?: number): void {
    const p = this.props as SelectProps;
    if (p.disabled || this._open) return;
    this._open = true;
    this._said = '';
    const { flat } = this._flat(p);
    const list = this._filtered(p, flat);
    const chosen = this._list(p.mode === 'multiple');
    const idx = list.findIndex((o) => chosen.some((v) => same(v, o?.value)));
    this._active = at !== undefined && at >= 0 ? at : Math.max(0, idx >= 0 ? idx : edgeIndex(list, 1));
    this._offEsc = escapeLayer(() => this.close());
    this._onDown = (e: Event) => {
      const t = e.target as Node;
      if (this._root?.contains(t) || this._popup?.contains(t) || inNestedPopup(e.target, this._popup ?? null)) return;
      this.close();
    };
    this._onMove = (e: Event) => {
      if (!this._popup?.contains(e.target as Node)) this.requestUpdate();
    };
    this._onResize = () => this.requestUpdate();
    document.addEventListener('mousedown', this._onDown);
    window.addEventListener('resize', this._onResize);
    window.addEventListener('scroll', this._onMove, true);
    // the field grows when chosen tags wrap to a new line; keep the list below it
    if (typeof ResizeObserver !== 'undefined' && this._root) {
      this._ro = new ResizeObserver(() => this.requestUpdate());
      this._ro.observe(this._root);
    }
    this.emit('open-change', { open: true } satisfies SelectOpenChangeDetail);
    this.requestUpdate();
  }

  /** Closes the list. */
  close(): void {
    if (!this._open) return;
    this._open = false;
    this._search = '';
    this._teardown();
    this.emit('open-change', { open: false } satisfies SelectOpenChangeDetail);
    this.requestUpdate();
  }

  _teardown(): void {
    this._offEsc?.();
    this._offEsc = undefined;
    if (this._onDown) document.removeEventListener('mousedown', this._onDown);
    if (this._onResize) window.removeEventListener('resize', this._onResize);
    if (this._onMove) window.removeEventListener('scroll', this._onMove, true);
    this._ro?.disconnect();
    this._ro = undefined;
    this._popup?.remove();
    this._popup = undefined;
    this._listKey = undefined;
  }

  override connected(): void {
    if (!this._onReset) {
      // a form reset puts the starting value back
      this._onReset = (e: Event) => {
        const form = this._formOf();
        if (!form || e.target !== form) return;
        const p = this.props as SelectProps;
        this._setFromProp(p.defaultValue ?? p.value ?? this._childDefault());
        this._seen = p.value;
        this.requestUpdate();
      };
    }
    document.addEventListener('reset', this._onReset, true);
  }

  override disconnected(): void {
    if (this._onReset) document.removeEventListener('reset', this._onReset, true);
    if (this._open) {
      this._open = false;
      this._search = '';
    }
    this._teardown();
  }

  _formOf(): HTMLElement | null {
    const id = this.prop('form');
    if (id) return document.getElementById(id);
    return this.closest('form');
  }

  // ---------- slotted option children: re-read when the framework adds or removes them

  override appendChild<T extends Node>(node: T): T {
    const out = super.appendChild(node);
    this.requestUpdate();
    return out;
  }

  override insertBefore<T extends Node>(node: T, ref: Node | null): T {
    const out = super.insertBefore(node, ref);
    this.requestUpdate();
    return out;
  }

  override removeChild<T extends Node>(node: T): T {
    const out = super.removeChild(node);
    this.requestUpdate();
    return out;
  }

  // ---------- helpers

  /** The chosen values as a list. */
  _list(multiple: boolean): (string | number)[] {
    const v = this._value;
    // single mode: _canon keeps a single value, never an array
    return multiple ? (Array.isArray(v) ? v : []) : v === undefined || v === null ? [] : [v as string | number];
  }

  _filtered(p: SelectProps, flat: SelectOption[], text: string = this._search): SelectOption[] {
    const searchable = p.showSearch || p.mode === 'multiple';
    const filterOption = p.filterOption ?? true;
    const table = Array.isArray(p.columns) && p.columns.length > 0;
    const matches = typeof filterOption === 'function' ? filterOption : table ? columnFilter(p.columns as SelectColumns) : defaultFilter;
    return searchable && text && filterOption ? flat.filter((o) => matches(text, o)) : flat;
  }

  /** The load error's text, or undefined when there is none. */
  _errorText(p: SelectProps, t: SelectTexts): string | undefined {
    const e = p.loadError;
    if (e === undefined || e === null || e === false) return undefined;
    return e === true || e === '' || e === 'true' ? t.loadFailed : String(e);
  }

  /** Text of a value's label (the value itself for a value not in the options). */
  _labelText(v: unknown, flat: SelectOption[]): string {
    const o = flat.find((x) => same(x?.value, v));
    return textOf(o?.label ?? '') || String(v ?? '');
  }

  /** Focus back on the combobox (the search input, without opening the list). */
  _focusField(): void {
    const p = this.props as SelectProps;
    if (!(p.showSearch || p.mode === 'multiple')) {
      this._combo?.focus();
      return;
    }
    const el = this._input;
    if (!el || document.activeElement === el) return;
    this._quietFocus = true;
    try {
      el.focus();
    } finally {
      this._quietFocus = false;
    }
  }

  _change(value: SelectValue | undefined, option: SelectOption | SelectOption[] | undefined): void {
    this._value = value;
    this._hasValue = true;
    this.emit('change', { value, option } satisfies SelectChangeDetail);
    this.requestUpdate();
  }

  _choose(option: SelectOption | undefined, p: SelectProps, flat: SelectOption[]): void {
    if (!option || option.disabled) return;
    const multiple = p.mode === 'multiple';
    this._undo = null;
    if (multiple) {
      const list = this._list(true);
      const had = list.some((v) => same(v, option.value));
      const next = had ? list.filter((v) => !same(v, option.value)) : [...list, option.value as string | number];
      this._search = '';
      // the search is cleared, so the whole list shows again: keep the highlight on the option just chosen
      this._active = Math.max(0, flat.indexOf(option));
      const t = this.texts('Select', p.locale);
      this._said = (had ? t.removed : t.added)(this._labelText(option.value, flat));
      this._change(next, flat.filter((o) => next.some((v) => same(v, o?.value))));
      this._input?.focus();
    } else {
      this._said = '';
      this._change(option.value as string | number, option);
      this.close();
      this._focusField();
    }
  }

  _removeTag(v: unknown, e?: Event): void {
    e?.stopPropagation?.();
    const p = this.props as SelectProps;
    const { flat } = this._flat(p);
    const list = this._list(true);
    if (!list.some((x) => same(x, v))) return;
    this._undo = { value: [...list] };
    const next = list.filter((x) => !same(x, v));
    const t = this.texts('Select', p.locale);
    this._said = `${t.removed(this._labelText(v, flat))}. ${t.undoHint}`;
    this._change(next, flat.filter((o) => next.some((x) => same(x, o?.value))));
    this._focusField();
  }

  /** Ctrl+Z: puts back the value from before the last remove / clear. */
  _restore(): boolean {
    const prev = this._undo;
    if (!prev) return false;
    this._undo = null;
    const p = this.props as SelectProps;
    const { flat } = this._flat(p);
    this._said = this.texts('Select', p.locale).restored;
    if (p.mode === 'multiple') {
      const list = (Array.isArray(prev.value) ? prev.value : []) as (string | number)[];
      this._change(list, flat.filter((o) => list.some((v) => same(v, o?.value))));
    } else {
      const v = prev.value as string | number | undefined;
      this._change(v, v === undefined || v === null ? undefined : flat.find((o) => same(o?.value, v)));
    }
    return true;
  }

  _onKey(e: KeyboardEvent): void {
    const p = this.props as SelectProps;
    // keys of an input method composing a word (Enter confirms the word) are not the select's
    if (p.disabled || e.isComposing || e.keyCode === 229) return;
    const multiple = p.mode === 'multiple';
    const searchable = p.showSearch || multiple;
    // keys on a tag's ×, the clear button or anything else inside are theirs; Esc still closes the list
    if (e.target !== (searchable ? this._input : this._combo)) {
      if (this._open && e.key === 'Escape') this.close();
      return;
    }
    const list = this._list(multiple);
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'z' && !this._search && this._undo) {
      e.preventDefault();
      this._restore();
      return;
    }
    const { flat } = this._flat(p);
    const filtered = this._filtered(p, flat);
    // without search: Home / End jump to the ends, typing jumps to a matching option
    if (!searchable && (e.key === 'Home' || e.key === 'End')) {
      e.preventDefault();
      const i = edgeIndex(filtered, e.key === 'Home' ? 1 : -1);
      if (!this._open) this.open(i);
      else if (i >= 0) {
        this._active = i;
        this.requestUpdate();
      }
      return;
    }
    const now = Date.now();
    const typing = this._typed.text !== '' && now - this._typed.at <= TYPE_AHEAD_PAUSE;
    if (!searchable && isTypeAheadKey(e) && (e.key !== ' ' || typing)) {
      e.preventDefault();
      const from = this._open ? this._active : filtered.findIndex((o) => list.some((v) => same(v, o?.value)));
      const r = typeAhead(filtered, this._typed, e.key, from, now);
      this._typed = r.state;
      if (r.index >= 0) {
        if (!this._open) this.open(r.index);
        else {
          this._active = r.index;
          this.requestUpdate();
        }
      }
      return;
    }
    if (!this._open && ['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key) && !(e.key === ' ' && searchable)) {
      e.preventDefault();
      this.open();
      return;
    }
    if (!this._open) {
      if (e.key === 'Backspace' && multiple && !this._search && list.length) this._removeTag(list.at(-1), e);
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      this._active = stepIndex(filtered, this._active, e.key === 'ArrowDown' ? 1 : -1);
      this.requestUpdate();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[this._active]) this._choose(filtered[this._active], p, flat);
      else if (this._errorText(p, this.texts('Select', p.locale)) !== undefined && !p.loading) this.emit('retry');
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      this.close();
    } else if (e.key === 'Backspace' && multiple && !this._search && list.length) {
      this._removeTag(list.at(-1), e);
    }
  }

  _build(): void {
    this._root = h('div', {
      on: {
        click: () => {
          const p = this.props as SelectProps;
          if (p.disabled) return;
          const searchable = p.showSearch || p.mode === 'multiple';
          if (this._open && !searchable) this.close();
          else {
            this.open();
            (searchable ? this._input : this._combo)?.focus();
          }
        },
        keydown: (e) => this._onKey(e),
      },
    });
    this._input = h('input', {
      on: {
        input: (e) => {
          e.stopPropagation();
          if (!this._open) this.open();
          this._search = (this._input as HTMLInputElement).value;
          this._said = '';
          const p = this.props as SelectProps;
          this._active = Math.max(0, edgeIndex(this._filtered(p, this._flat(p).flat), 1));
          this.emit('search', { value: this._search } satisfies SelectSearchDetail);
          this.requestUpdate();
        },
        // the search text is not the select's value: its native change stays inside
        change: (e) => e.stopPropagation(),
        focus: () => {
          if (!this._open && !this._quietFocus) this.open();
        },
      },
    });
    this._searchBox = h('span', {}, [this._input]);
    this._searchValue = h('span');
    this._searchPlaceholder = h('span');
    this._valueEl = h('span');
    this._placeholderEl = h('span');
    this._combo = h('span', { className: SELECT_PARTS.combo });
    this._live = h('span', { className: SELECT_PARTS.srOnly, attrs: { role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' } });
    this._more = h('span');
    this._arrow = h('span');
    this._clear = h('button', { attrs: { type: 'button' }, on: { click: (e) => this._clearValue(e) } }, [svgIcon(CircleX)]);
    this._required = h('input', {
      className: 'pointer-events-none absolute bottom-0 left-0 h-px w-px opacity-0',
      attrs: { tabindex: '-1', 'aria-hidden': 'true', required: true, 'data-select-required': '' },
      // the browser focuses the first invalid field on submit: send that focus to the select
      on: { focus: () => this.focus() },
    });
    this.own(this._root);
  }

  _clearValue(e: Event): void {
    e.stopPropagation();
    const p = this.props as SelectProps;
    const multiple = p.mode === 'multiple';
    const list = this._list(multiple);
    this._undo = { value: multiple ? [...list] : list[0] };
    const t = this.texts('Select', p.locale);
    this._said = `${t.cleared}. ${t.undoHint}`;
    this._change(multiple ? [] : undefined, multiple ? [] : undefined);
    this._focusField();
  }

  // ---------- render

  override render(p: SelectProps): void {
    if (!this._root) this._build();
    // made by _build
    const root = this._root as HTMLDivElement;
    const input = this._input as HTMLInputElement;
    const multiple = p.mode === 'multiple';
    const searchable = !!p.showSearch || multiple;
    const disabled = !!p.disabled;
    const size = p.size ?? this.config.componentSize ?? 'middle';
    const { flat, groupOf } = this._flat(p);

    // value: the element keeps it; a new value prop replaces it
    if (!this._hasValue) {
      this._value = this._canon(p.value ?? p.defaultValue ?? this._childDefault(), multiple, flat);
      this._hasValue = true;
      this._seen = p.value;
    } else if (p.value !== this._seen && JSON.stringify(p.value) !== JSON.stringify(this._seen)) {
      this._value = this._canon(p.value, multiple, flat);
      this._seen = p.value;
    } else this._value = this._canon(this._value, multiple, flat);
    if (disabled && this._open) {
      this._open = false;
      this._search = '';
      this._teardown();
    }

    const t = this.texts('Select', p.locale);
    const notFound = p.notFoundContent ?? (searchable && this._search ? t.noMatch(this._search) : t.notFound);
    const list = this._list(multiple);
    const hasValue = list.length > 0;
    const errorText = this._errorText(p, t);
    const valueId = `${this._listId}-value`;
    const optionOf = (v: unknown) => flat.find((o) => same(o?.value, v));
    const labelOf = (v: unknown) => optionOf(v)?.label ?? String(v);
    const filtered = this._filtered(p, flat);
    const open = this._open;
    if (this._active >= filtered.length) this._active = Math.max(0, filtered.length - 1);

    const part = this.parts({
      ...p,
      classNames: p.popupClassName ? { ...p.classNames, popup: cx(p.popupClassName, p.classNames?.popup) } : p.classNames,
      styles: p.popupStyle ? { ...p.styles, popup: { ...p.popupStyle, ...p.styles?.popup } } : p.styles,
    });
    const listId = this._listId;
    // the chosen label of single + search is drawn over the input: the input reads it through aria-describedby
    const describedBy =
      [...new Set([!multiple && searchable && hasValue && !this._search ? valueId : '', p.describedby].flatMap((x) => (x ? x.split(/\s+/) : [])).filter(Boolean))].join(' ') || null;
    const combo = {
      role: 'combobox',
      'aria-expanded': open ? 'true' : 'false',
      // only while the list is in the page (a closed list has no element to point at)
      'aria-controls': open ? listId : null,
      'aria-haspopup': 'listbox',
      'aria-activedescendant': open && filtered[this._active] ? `${listId}-${this._active}` : null,
      'aria-invalid': p.status === 'error' ? 'true' : null,
      'aria-describedby': describedBy,
    };
    const showClear = !!p.allowClear && hasValue && !disabled;

    // the field (the combobox is an inner span, or the search input)
    this.applyPart(root, part('root', selectRoot({ multiple, size, status: p.status, disabled, variant: p.variant ?? 'outlined', open, clearable: showClear })));
    setAttrs(root, { role: null, id: null, tabindex: null, 'aria-label': null, 'aria-labelledby': null, 'aria-disabled': null });

    // tags (multiple); past max-tag-count one "+n" tag names the rest
    const { shown, rest } = multiple ? splitTags(list, p.maxTagCount) : { shown: [], rest: [] };
    const tagKey = multiple ? JSON.stringify([shown.map((v) => [serialize(v), textOf(labelOf(v))]), disabled, !!p.tagRender]) : '';
    if (tagKey !== this._tagKey || p.tagRender !== this._tagRender) {
      this._tagKey = tagKey;
      this._tagRender = p.tagRender;
      this._tags = multiple ? shown.map((v) => this._tag(v, labelOf(v), optionOf(v), !disabled, p, part, t)) : [];
    }
    const more = this._more as HTMLSpanElement;
    if (rest.length) {
      const names = rest.map((v) => this._labelText(v, flat)).join(', ');
      this.applyPart(more, part('more', SELECT_PARTS.more));
      setAttrs(more, { title: names });
      more.replaceChildren(h('span', { attrs: { 'aria-hidden': 'true' } }, [asNode(t.more(rest.length))]), h('span', { className: SELECT_PARTS.srOnly }, [asNode(t.moreLabel(rest.length, names))]));
    }

    // value / placeholder / search
    let middle: (Node | false | null | undefined)[];
    if (searchable) {
      const box = this._searchBox as HTMLSpanElement;
      const sv = this._searchValue as HTMLSpanElement;
      const sp = this._searchPlaceholder as HTMLSpanElement;
      const showValue = !multiple && !this._search && hasValue;
      const showPlaceholder = !this._search && !hasValue && !!p.placeholder;
      place(box, [showValue && sv, showPlaceholder && sp, input], [sv, sp, input]);
      box.className = selectSearchBox(multiple);
      if (showValue) {
        this.applyPart(sv, part('value', SELECT_PARTS.searchValue));
        setAttrs(sv, { id: valueId, 'aria-hidden': 'true', title: this._labelText(list[0], flat) });
        sv.replaceChildren(asNode(labelOf(list[0])));
      }
      if (showPlaceholder) {
        this.applyPart(sp, part('placeholder', SELECT_PARTS.searchPlaceholder));
        // showPlaceholder: the placeholder is set
        sp.textContent = p.placeholder as string;
      }
      this.applyPart(input, part('search', selectSearch({ multiple, hasValue, search: this._search })));
      setAttrs(input, {
        ...combo,
        id: p.id ?? null,
        disabled,
        autocomplete: 'off',
        'aria-autocomplete': 'list',
        'aria-label': p.label ?? null,
        'aria-labelledby': p.labelledby ?? null,
      });
      if (input.value !== this._search) input.value = this._search;
      middle = [box];
    } else {
      const cb = this._combo as HTMLSpanElement;
      setAttrs(cb, {
        ...combo,
        id: p.id ?? null,
        tabindex: disabled ? '-1' : '0',
        'aria-label': p.label ?? null,
        'aria-labelledby': p.labelledby ?? null,
        'aria-disabled': disabled ? 'true' : null,
      });
      const ve = this._valueEl as HTMLSpanElement;
      const pe = this._placeholderEl as HTMLSpanElement;
      if (hasValue) {
        this.applyPart(ve, part('value', SELECT_PARTS.value));
        setAttrs(ve, { title: this._labelText(list[0], flat) });
        ve.replaceChildren(asNode(labelOf(list[0])));
      } else {
        this.applyPart(pe, part('placeholder', SELECT_PARTS.placeholder));
        pe.textContent = p.placeholder ?? '';
      }
      place(cb, [hasValue ? ve : pe], [ve, pe]);
      middle = [cb];
    }

    // arrow and clear
    const arrow = this._arrow as HTMLSpanElement;
    const arrowKey = p.loading ? 'loading' : open && searchable ? 'search' : 'down';
    if (this._arrowKey !== arrowKey) {
      this._arrowKey = arrowKey;
      arrow.replaceChildren(svgIcon(p.loading ? Loader2 : arrowKey === 'search' ? Search : ChevronDown, { className: p.loading ? SELECT_PARTS.spinner : undefined }));
    }
    this.applyPart(arrow, part('arrow', SELECT_PARTS.arrow));
    const clear = this._clear as HTMLButtonElement;
    if (showClear) {
      this.applyPart(clear, part('clear', SELECT_PARTS.clear));
      setAttrs(clear, { 'aria-label': t.clear });
    }

    // form: hidden inputs with the value, and the required guard
    const posted = p.name ? (multiple ? list : [hasValue ? list[0] : '']) : [];
    while (this._hidden.length > posted.length) (this._hidden.pop() as HTMLInputElement).remove();
    while (this._hidden.length < posted.length) this._hidden.push(h('input', { attrs: { type: 'hidden' } }));
    this._hidden.forEach((el, i) => {
      setAttrs(el, { name: p.name, form: p.form ?? null, disabled });
      el.value = serialize(posted[i]);
    });
    const req = this._required as HTMLInputElement;
    setAttrs(req, { form: p.form ?? null, disabled });
    req.value = hasValue ? '1' : '';

    // aria-required: set while `required`; removed only when the select set it
    const comboEl = (searchable ? input : this._combo) as HTMLElement;
    if (p.required) {
      comboEl.setAttribute('aria-required', 'true');
      this._reqOn = true;
    } else if (this._reqOn) {
      input.removeAttribute('aria-required');
      this._combo?.removeAttribute('aria-required');
      this._reqOn = false;
    }

    // the live region: what was just done, else the list's state (results, loading, error)
    const liveText = this._said || selectStatusText({ open, loading: !!p.loading, error: errorText, search: searchable ? this._search : '', count: filtered.length }, t);
    const liveEl = this._live as HTMLSpanElement;
    if (liveEl.textContent !== liveText) liveEl.textContent = liveText;

    const kids = [...this._tags, rest.length > 0 && more, ...middle, arrow, showClear && clear, liveEl, ...this._hidden, p.required && req];
    const all = [...new Set([...(this._placed ?? []), ...kids])];
    place(root, kids, all);
    this._placed = kids.filter(Boolean) as Node[];

    if (open) this._renderPopup(p, { flat, groupOf, filtered, list, multiple, notFound, part, errorText, t });
  }

  /** A tag of multiple mode (tagRender's, or the built-in one). */
  _tag(v: unknown, label: unknown, option: SelectOption | undefined, closable: boolean, p: SelectProps, part: Slot, t: SelectTexts): Node {
    if (typeof p.tagRender === 'function') {
      return p.tagRender({ label, value: v, option, closable, onClose: (e?: Event) => this._removeTag(v, e) });
    }
    const name = typeof t.remove === 'function' ? t.remove(textOf(label)) : `${t.remove ?? 'Remove'} ${textOf(label)}`;
    const tag = h('span', {}, [h('span', { className: SELECT_PARTS.tagLabel, attrs: { title: textOf(label) || String(v ?? '') } }, [asNode(label)])]);
    if (closable) {
      tag.append(
        h('button', { className: SELECT_PARTS.tagRemove, attrs: { type: 'button', 'aria-label': name }, on: { click: (e) => this._removeTag(v, e) } }, [
          svgIcon(X, { className: SELECT_PARTS.tagRemoveIcon }),
        ])
      );
    }
    this.applyPart(tag, part('tag', SELECT_PARTS.tag));
    return tag;
  }

  _renderPopup(p: SelectProps, { flat, groupOf, filtered, list, multiple, notFound, part, errorText, t }: SelectPopupInput): void {
    const root = this._root as HTMLDivElement;
    const table = Array.isArray(p.columns) && p.columns.length > 0;
    const grid = table ? gridColumns(p.columns as SelectColumns) : undefined;
    const listHeight = p.listHeight ?? 256;
    const pos = selectPopupPosition(root.getBoundingClientRect(), { listHeight, wantedWidth: wantedPopupWidth(p.columns, p.popupWidth) });
    const isSelected = (o: SelectOption | undefined) => list.some((v) => same(v, o?.value));

    if (!this._popup) {
      this._popup = h('div', { attrs: { 'data-popup': '' } });
      document.body.append(this._popup);
    }
    const popup = this._popup;
    // rebuild the rows only when what they show changes; hover / keyboard moves only restyle them
    const key = JSON.stringify([
      filtered.map((o) => [serialize(o?.value), textOf(o?.label), !!o?.disabled, isSelected(o), textOf(groupOf.get(o))]),
      table && p.columns,
      notFound,
      multiple,
      !!p.loading,
      errorText ?? null,
      t.loading,
      t.retry,
      p.label ?? null,
      p.labelledby ?? null,
    ]);
    if (key !== this._listKey || p.optionRender !== this._optionRender || p.popupRender !== this._popupRender) {
      this._listKey = key;
      this._optionRender = p.optionRender;
      this._popupRender = p.popupRender;
      this._buildList(p, { flat, groupOf, filtered, table, grid, multiple, notFound, part, isSelected, errorText, t });
    }

    this.applyPart(popup, part('popup', SELECT_PARTS.popup, { ...themeVars(this.config.theme ?? {}), position: 'fixed', left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom }));
    setAttrs(popup, { 'data-popup': '' });
    const ul = this._ul as HTMLUListElement;
    this.applyPart(ul, part('list', SELECT_PARTS.list, { maxHeight: pos.maxHeight - 2 - (table ? 33 : 0) }));
    if (this._header) this.applyPart(this._header, part('header', SELECT_PARTS.header, { gridTemplateColumns: grid }));
    for (const [i, li] of (this._rows ?? []).entries()) {
      const o = filtered[i];
      this.applyPart(li, part('option', selectOption({ table, grouped: groupOf.has(o), disabled: !!o.disabled, selected: isSelected(o), active: i === this._active }), table ? { gridTemplateColumns: grid } : undefined));
    }
    for (const g of this._groups ?? []) this.applyPart(g, part('group', SELECT_PARTS.group));
    if (this._empty) this.applyPart(this._empty, part('empty', SELECT_PARTS.empty));
    if (this._loadingRow) this.applyPart(this._loadingRow, part('loading', SELECT_PARTS.loading));
    if (this._errorRow) this.applyPart(this._errorRow, part('error', SELECT_PARTS.error));
    if (this._activeShown !== this._active) {
      this._activeShown = this._active;
      this._rows?.[this._active]?.scrollIntoView?.({ block: 'nearest' });
    }
  }

  _buildList(p: SelectProps, { flat, groupOf, filtered, table, multiple, notFound, isSelected, errorText, t }: SelectListInput): void {
    const popup = this._popup as HTMLDivElement;
    const listId = this._listId;
    this._header = undefined;
    this._empty = undefined;
    this._loadingRow = undefined;
    this._errorRow = undefined;
    const rows: HTMLLIElement[] = [];
    const groups: HTMLElement[] = [];
    const loading = !!p.loading;
    const ul = h('ul', {
      attrs: {
        id: listId,
        role: 'listbox',
        'aria-multiselectable': multiple ? 'true' : null,
        'aria-busy': loading ? 'true' : null,
        'aria-label': p.label ?? null,
        'aria-labelledby': p.labelledby ?? null,
      },
    });
    if (filtered.length === 0) {
      if (!loading && errorText === undefined) {
        this._empty = h('li', { attrs: { role: 'presentation' } }, [asNode(notFound)]);
        ul.append(this._empty);
      }
    } else {
      for (const run of optionRuns(filtered, groupOf)) {
        let target: HTMLElement = ul;
        if (run.grouped) {
          // a group: named by its title, its options inside
          const gid = `${listId}-g${run.start}`;
          const title = h('div', { attrs: { id: gid } }, [asNode(run.group)]);
          groups.push(title);
          const inner = h('ul', { className: SELECT_PARTS.groupList, attrs: { role: 'none' } });
          ul.append(h('li', { attrs: { role: 'group', 'aria-labelledby': gid } }, [title, inner]));
          target = inner;
        }
        run.options.forEach((o, k) => {
          const li = this._row(p, o, run.start + k, flat, table, isSelected(o));
          rows.push(li);
          target.append(li);
        });
      }
    }
    const menu: DocumentFragment = document.createDocumentFragment();
    if (table) {
      // column titles above the rows (not options, so outside the listbox)
      this._header = h(
        'div',
        { attrs: { 'aria-hidden': 'true' } },
        (p.columns as SelectColumns).map((c) => h('span', { className: selectHeaderCell(c.align) }, [asNode(c.title)]))
      );
      menu.append(this._header);
    }
    // loading / load error: outside the listbox (not options); the live region reads them
    if (loading) {
      this._loadingRow = h('div', {}, [svgIcon(Loader2, { className: SELECT_PARTS.spinner }), asNode(t.loading)]);
      menu.append(this._loadingRow);
    } else if (errorText !== undefined) {
      const retry = h('button', { className: SELECT_PARTS.retry, attrs: { type: 'button' }, on: { mousedown: (e) => e.preventDefault(), click: () => this.emit('retry') } }, [
        asNode(t.retry),
      ]);
      this._errorRow = h('div', {}, [h('span', {}, [asNode(errorText)]), retry]);
      menu.append(this._errorRow);
    }
    menu.append(ul);
    this._ul = ul;
    this._rows = rows;
    this._groups = groups;
    this._activeShown = undefined;
    popup.replaceChildren(typeof p.popupRender === 'function' ? p.popupRender(menu) : menu);
  }

  /** One option row. */
  _row(p: SelectProps, o: SelectOption, i: number, flat: SelectOption[], table: boolean, selected: boolean): HTMLLIElement {
    const li = h('li', {
      attrs: { id: `${this._listId}-${i}`, 'data-index': i, role: 'option', 'aria-selected': selected ? 'true' : 'false', 'aria-disabled': o.disabled ? 'true' : null },
      on: {
        mouseenter: () => {
          if (o.disabled || this._active === i) return;
          this._active = i;
          this.requestUpdate();
        },
        mousedown: (e) => e.preventDefault(),
        click: () => this._choose(o, this.props as SelectProps, flat),
      },
    });
    if (table) {
      (p.columns as SelectColumns).forEach((c, ci) => li.append(h('span', { className: selectCell(c.align) }, [asNode(cellValue(o, c, ci))])));
    } else if (typeof p.optionRender === 'function') {
      li.append(h('span', { className: SELECT_PARTS.optionContent }, [asNode(p.optionRender(o, { selected, index: i }))]));
    } else {
      li.append(h('span', { className: SELECT_PARTS.optionLabel }, [asNode(o.label)]));
    }
    if (selected) li.append(svgIcon(Check, { strokeWidth: 2.5, className: SELECT_PARTS.check }));
    else if (table) li.append(h('span'));
    return li;
  }

  /**
   * Moves focus to the field (its search input when searchable).
   */
  override focus(options?: FocusOptions): void {
    const p = this.props as SelectProps;
    if (p.showSearch || p.mode === 'multiple') this._input?.focus(options);
    else this._combo?.focus(options);
  }

  override blur(): void {
    this._input?.blur();
    this._combo?.blur();
  }
}

/** What render() gets. */
type SelectProps = ElementProps<typeof EuiSelect>;
/** The `columns` prop when it is set. */
type SelectColumns = NonNullable<EuiSelect['columns']>;
/** The Select texts (enUS.Select with the locale on top). */
type SelectTexts = ComponentTextsMap['Select'];

/** What render() passes to _renderPopup(). */
interface SelectPopupInput {
  flat: SelectOption[];
  groupOf: Map<SelectOption, unknown>;
  filtered: SelectOption[];
  /** the chosen values */
  list: (string | number)[];
  multiple: boolean;
  notFound: unknown;
  part: Slot;
  errorText: string | undefined;
  t: SelectTexts;
}

/** What _renderPopup() passes to _buildList(). */
interface SelectListInput {
  flat: SelectOption[];
  groupOf: Map<SelectOption, unknown>;
  filtered: SelectOption[];
  table: boolean;
  grid: string | undefined;
  multiple: boolean;
  notFound: unknown;
  part: Slot;
  isSelected: (o: SelectOption | undefined) => boolean;
  errorText: string | undefined;
  t: SelectTexts;
}

EuiSelect.define('eui-select');
