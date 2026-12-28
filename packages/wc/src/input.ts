/*
 * <eui-input>, <eui-input-password>, <eui-input-search>: the Input component and its Password and
 * Search members as custom elements.
 *   <eui-input name="vendor" placeholder="Vendor name" allow-clear show-count maxlength="40"></eui-input>
 *   <eui-input addon-before="https://" addon-after=".co.id" name="site"></eui-input>
 *   <eui-input-password name="password" required></eui-input-password>
 *   <eui-input-search enter-button="Search" placeholder="Order number"></eui-input-search>
 *
 * Form: the native <input> inside carries name / value / required / disabled / readonly /
 * placeholder / maxlength / autocomplete / type / form / inputmode / pattern, so a plain form post
 * (Razor, Laravel, ...) sends the value and native validation works. `id` moves to the inner input,
 * so <label for="..."> points at it.
 *
 * Content: prefix, suffix, addon-before and addon-after are text attributes or slotted elements
 * (slot="prefix", slot="suffix", slot="addon-before", slot="addon-after"); slotted content wins.
 * The prefix property is `prefixText` (Element already has a read-only `prefix`); the attribute
 * stays prefix="...".
 *
 * Events (CustomEvent, bubbling):
 *   input        on every keystroke and on clear: detail { value }  (React's onChange)
 *   change       when the value is committed (blur after editing, or clear): detail { value }; the
 *                native input / change events of the inner input do not leave the element
 *   press-enter  Enter in the input: detail { value }
 *   search       (<eui-input-search>) Enter or the search button: detail { value }
 *
 * The `value` property reads the current text; setting it (or the attribute) replaces the text.
 * default-value is the starting text when there is no value. Methods: focus(), blur(), select().
 *
 * Parts (data-slot="input-<part>"): root, box, input, prefix, suffix, clear, count, addon-before,
 * addon-after; Password adds toggle, Search adds search. Without addons the box is the root itself.
 * Presets: configure({ components: { Input, 'Input.Password', 'Input.Search' } }); the member's
 * preset sits on top of the Input preset.
 */
import { INPUT_PARTS, inputAddon, inputBox, inputGroup, inputStatusIcon, searchButton } from '@klaveriuzent/essential-ui-core/recipes/input.js';
import { innerInput } from '@klaveriuzent/essential-ui-core/recipes/field.js';
import { COUNT_ANNOUNCE_DELAY, charCount, countNearLimit, describedBy, showStatusIcon } from '@klaveriuzent/essential-ui-core/Input/count.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { CircleAlert, CircleX, Eye, EyeOff, Loader2, Search, TriangleAlert } from '@klaveriuzent/essential-ui-core/icons.js';
import type { Slot } from '@klaveriuzent/essential-ui-core/slots.js';
import { EuiElement } from './base.ts';
import type { ComponentTextsMap, ElementProps, EventDefs, PropDefs } from './base.ts';
import { h, setAttrs, svgIcon } from './dom.ts';
import { place } from './portal.ts';
import inputTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Input.js';

/** detail of the input / change / press-enter / search events */
export type InputValueDetail = { value: string };

/**
 * A text field element (Input and its members, TextArea), as the shared helpers below see it.
 */
export interface TextFieldElement extends EuiElement {
  /** the current text (undefined before the first render) */
  _value: string | undefined;
  /** the `value` prop last taken over */
  _seen: unknown;
  /** follows a form reset (set by wireField) */
  _onReset?: ((e: Event) => void) | undefined;
}

let uid = 0;
/** A unique id prefix for the screen reader parts of one text field. */
export const fieldUid = (): string => `eui-field-${++uid}`;

/** The screen reader parts of a text field: count text, status icon and word, live announcement. */
export interface FieldA11yParts {
  /** id prefix */
  id: string;
  /** sr-only full count text (aria-describedby) */
  countText: HTMLSpanElement;
  /** the status icon with its sr-only word */
  status: HTMLSpanElement;
  statusWord: HTMLSpanElement;
  statusKey: string | undefined;
  /** polite live region for the characters left */
  live: HTMLSpanElement;
  /** text the live region last saw */
  seen: string;
  timer: ReturnType<typeof setTimeout> | undefined;
}

/** Makes the screen reader parts of a text field. */
export function fieldA11yParts(text: string): FieldA11yParts {
  const id = fieldUid();
  return {
    id,
    countText: h('span', { className: INPUT_PARTS.srOnly, attrs: { id: `${id}-count` } }),
    status: h('span'),
    statusWord: h('span', { className: INPUT_PARTS.srOnly, attrs: { id: `${id}-status` } }),
    statusKey: undefined,
    live: h('span', { className: INPUT_PARTS.srOnly, attrs: { role: 'status' } }),
    seen: text,
    timer: undefined,
  };
}

/** What renderFieldA11y() needs to know about the field. */
export interface FieldA11yState {
  text: string;
  maxLength: number | null | undefined;
  showCount: boolean;
  status: string | null | undefined;
  /** the app's (or the form item's) aria-describedby */
  describedby: string | null | undefined;
  texts: { count: (n: number, max?: number) => string; remaining: (n: number) => string; error: string; warning: string };
}

/**
 * Updates the screen reader parts like the React Input does and returns what the native field needs:
 * the count, aria-describedby and whether the status icon shows. The characters left are announced
 * once typing pauses near maxLength (with show-count), or when the limit is reached (without).
 */
export function renderFieldA11y(a: FieldA11yParts, s: FieldA11yState): { count: number; describedby: string | undefined; statusIcon: boolean } {
  const count = charCount(s.text, s.maxLength);
  const max = s.maxLength && s.maxLength > 0 ? s.maxLength : 0;
  if (s.showCount) a.countText.textContent = s.texts.count(count, max || undefined);
  const statusIcon = showStatusIcon(s.status === 'error' || s.status === 'warning' ? s.status : undefined, !!s.describedby);
  if (statusIcon) {
    a.statusWord.textContent = s.status === 'warning' ? s.texts.warning : s.texts.error;
    if (a.statusKey !== s.status) {
      a.status.replaceChildren(svgIcon(s.status === 'warning' ? TriangleAlert : CircleAlert), a.statusWord);
      a.statusKey = s.status ?? undefined;
    }
  }
  if (a.seen !== s.text) {
    a.seen = s.text;
    clearTimeout(a.timer);
    a.timer = undefined;
    const due = max > 0 && (s.showCount ? countNearLimit(count, max) : count >= max);
    if (!due) a.live.textContent = '';
    else {
      const left = max - count;
      const say = s.texts.remaining;
      a.timer = setTimeout(() => {
        a.timer = undefined;
        a.live.textContent = say(left);
      }, COUNT_ANNOUNCE_DELAY);
    }
  }
  return { count, describedby: describedBy(s.describedby, s.showCount && `${a.id}-count`, statusIcon && `${a.id}-status`), statusIcon };
}

/** Stops a pending announcement (the element left the page). */
export function stopFieldA11y(a: FieldA11yParts | undefined): void {
  if (a?.timer !== undefined) clearTimeout(a.timer);
  if (a) a.timer = undefined;
}

/** The field the `value` accessor writes to: the inner <input> (Input) or <textarea> (TextArea). */
type TextFieldHost = TextFieldElement & { _input?: HTMLInputElement | undefined; _field?: HTMLTextAreaElement | undefined };

const SIZE = "'large' | 'middle' | 'small'" as const;
const VARIANT = "'outlined' | 'filled' | 'borderless' | 'underlined'" as const;
const STATUS = "'error' | 'warning' | ''" as const;

/** Props shared by the text fields (Input and its members, TextArea). */
export const FIELD_PROPS = {
  value: { type: 'string' },
  defaultValue: { type: 'string', attribute: 'default-value' },
  name: { type: 'string' },
  placeholder: { type: 'string' },
  required: { type: 'boolean' },
  disabled: { type: 'boolean' },
  readOnly: { type: 'boolean', attribute: 'readonly' },
  maxLength: { type: 'number', attribute: 'maxlength' },
  autoComplete: { type: 'string', attribute: 'autocomplete' },
  form: { type: 'string' },
  size: { type: 'string', tsType: SIZE },
  variant: { type: 'string', tsType: VARIANT },
  status: { type: 'string', tsType: STATUS },
  showCount: { type: 'boolean', attribute: 'show-count' },
  id: { type: 'string', consume: true },
  label: { type: 'string', attribute: 'aria-label' },
  labelledby: { type: 'string', attribute: 'aria-labelledby' },
  describedby: { type: 'string', attribute: 'aria-describedby' },
  locale: { type: 'json', tsType: 'Record<string, string>' },
} satisfies PropDefs;

/**
 * Value handling shared by the text fields: the text lives in the element (and the native field);
 * a new `value` prop (attribute or property) replaces it.
 */
export function syncValue(el: TextFieldElement, p: { value?: string | null; defaultValue?: string | null }): void {
  if (el._value === undefined) {
    el._value = String(p.value ?? p.defaultValue ?? '');
    el._seen = p.value;
  } else if (p.value !== el._seen) {
    el._value = p.value == null ? '' : String(p.value);
    el._seen = p.value;
  }
}

/**
 * Wires a native <input> / <textarea> to the element's input / change events and form reset.
 */
export function wireField(el: TextFieldElement, field: HTMLInputElement | HTMLTextAreaElement): void {
  field.addEventListener('input', (e) => {
    e.stopPropagation();
    el._value = field.value;
    el.requestUpdate();
    el.emit('input', { value: field.value } satisfies InputValueDetail);
  });
  field.addEventListener('change', (e) => {
    e.stopPropagation();
    el.emit('change', { value: field.value } satisfies InputValueDetail);
  });
  // a form reset puts the native field back to its default; follow it
  el._onReset = (e: Event) => {
    if (!field.form || e.target !== field.form) return;
    setTimeout(() => {
      el._value = field.value;
      el.requestUpdate();
    }, 0);
  };
}

/**
 * Installs the `value` accessor of a text field: it reads the current text, and setting it replaces
 * the text. Installed at runtime (after define), so the declarations keep `value` a plain typed prop
 * that subclasses share.
 */
export function textValueAccessor(Class: { prototype: TextFieldElement }): void {
  Object.defineProperty(Class.prototype, 'value', {
    configurable: true,
    get(this: TextFieldHost) {
      return this._value ?? this.prop('value') ?? this.prop('defaultValue') ?? '';
    },
    set(this: TextFieldHost, v: unknown) {
      this._own.value = v;
      this._value = v == null ? '' : String(v);
      this._seen = v;
      const field = this._input ?? this._field;
      // the same text is not written again, so the caret stays where it is
      if (field && field.value !== this._value) field.value = this._value;
      this.requestUpdate();
    },
  });
}

/** The props render() reads: the Input's own, plus the Password and Search members' (absent on the others). */
type InputRenderProps = ElementProps<typeof EuiInput> &
  Partial<Pick<EuiInputPassword, 'visibilityToggle' | 'iconRender'>> &
  Partial<Pick<EuiInputSearch, 'enterButton' | 'loading'>>;

type InputTexts = ComponentTextsMap['Input'];

export class EuiInput extends EuiElement {
  static override part = 'input';
  static override preset = 'Input';
  static override defaultTexts = { Input: inputTexts };
  /** 'input' | 'password' | 'search' */
  static kind: 'input' | 'password' | 'search' = 'input';
  static override events = {
    input: "import('./input.js').InputValueDetail",
    change: "import('./input.js').InputValueDetail",
    'press-enter': "import('./input.js').InputValueDetail",
  } satisfies EventDefs;
  static override props = {
    ...FIELD_PROPS,
    type: { type: 'string', default: 'text' },
    inputMode: { type: 'string', attribute: 'inputmode', consume: true },
    pattern: { type: 'string' },
    prefixText: { type: 'string', attribute: 'prefix' },
    suffix: { type: 'string' },
    addonBefore: { type: 'string', attribute: 'addon-before' },
    addonAfter: { type: 'string', attribute: 'addon-after' },
    allowClear: { type: 'boolean', attribute: 'allow-clear' },
  } satisfies PropDefs;

  // Props (see button.ts): declared only, define() makes the accessors. id and inputMode are
  // HTMLElement members. `value` gets its own accessor from textValueAccessor() below.
  declare value: string | undefined;
  declare defaultValue: string | undefined;
  declare name: string | undefined;
  declare placeholder: string | undefined;
  declare required: boolean | undefined;
  declare disabled: boolean | undefined;
  declare readOnly: boolean | undefined;
  declare maxLength: number | undefined;
  declare autoComplete: string | undefined;
  declare form: string | undefined;
  declare size: 'large' | 'middle' | 'small' | undefined;
  declare variant: 'outlined' | 'filled' | 'borderless' | 'underlined' | undefined;
  declare status: 'error' | 'warning' | '' | undefined;
  declare showCount: boolean | undefined;
  declare label: string | undefined;
  declare labelledby: string | undefined;
  declare describedby: string | undefined;
  declare locale: Record<string, string> | undefined;
  declare type: string;
  declare pattern: string | undefined;
  declare prefixText: string | undefined;
  declare suffix: string | undefined;
  declare addonBefore: string | undefined;
  declare addonAfter: string | undefined;
  declare allowClear: boolean | undefined;

  // Internal state
  declare _value: string | undefined;
  declare _seen: unknown;
  /** text nodes standing in for empty slots */
  declare _texts: Record<string, Text | undefined>;
  /** password: the text is shown */
  declare _visible: boolean;
  declare _onReset: ((e: Event) => void) | undefined;
  // made by _build(), on the first render
  declare _input: HTMLInputElement | undefined;
  declare _box: HTMLSpanElement;
  declare _group: HTMLDivElement;
  declare _prefix: HTMLSpanElement;
  declare _suffix: HTMLSpanElement;
  declare _before: HTMLSpanElement;
  declare _after: HTMLSpanElement;
  declare _count: HTMLSpanElement;
  declare _clear: HTMLButtonElement;
  // password only
  declare _suffixApp: HTMLSpanElement | undefined;
  declare _toggle: HTMLButtonElement | undefined;
  declare _toggleGroup: HTMLSpanElement | undefined;
  declare _iconKey: string | null | undefined;
  // search only
  declare _searchBtn: HTMLButtonElement | undefined;
  declare _searchIcon: SVGSVGElement | undefined;
  declare _searchIconKey: string | undefined;
  /** screen reader parts: count text, status icon, live announcement */
  declare _a11y: FieldA11yParts | undefined;

  constructor() {
    super();
    this._value = undefined;
    this._seen = undefined;
    /** text nodes standing in for empty slots */
    this._texts = {};
    this._visible = false;
  }


  override connected(): void {
    if (this._onReset) document.addEventListener('reset', this._onReset, true);
  }

  override disconnected(): void {
    if (this._onReset) document.removeEventListener('reset', this._onReset, true);
    stopFieldA11y(this._a11y);
  }

  _build(): void {
    const kind = (this.constructor as typeof EuiInput).kind;
    this._input = h('input');
    wireField(this, this._input);
    document.addEventListener('reset', this._onReset as (e: Event) => void, true);
    this._input.addEventListener('keydown', (e) => {
      // isComposing / 229: the Enter that confirms a word of an input method is not a press-enter
      if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
      // InputValueDetail: the value accessor (textValueAccessor) always returns a string
      this.emit('press-enter', { value: this.value });
      if (kind === 'search') this._search();
    });
    this._box = h('span');
    this._group = h('div');
    this._prefix = h('span');
    this._suffix = h('span');
    this._before = h('span');
    this._after = h('span');
    this._count = h('span', { attrs: { 'aria-hidden': 'true' } });
    this._clear = h('button', { attrs: { type: 'button' }, on: { click: () => this._clearValue() } }, [svgIcon(CircleX)]);
    this.slotTarget('prefix', this._prefix);
    this.slotTarget('addon-before', this._before);
    if (kind === 'password') {
      // the toggle comes after the app's own suffix instead of replacing it
      this._suffixApp = h('span', { className: 'contents' });
      this._toggle = h('button', { attrs: { type: 'button' }, on: { click: () => this._flip() } });
      this._toggleGroup = h('span', { className: INPUT_PARTS.toggleGroup }, [this._suffixApp, this._toggle]);
      this._suffix.append(this._toggleGroup);
      this.slotTarget('suffix', this._suffixApp);
    } else if (kind === 'input') {
      this.slotTarget('suffix', this._suffix);
    }
    if (kind === 'search') {
      this._searchBtn = h('button', { attrs: { type: 'button' }, on: { click: () => this._search() } });
      this.slotTarget('enter-button', this._searchBtn);
    } else {
      this.slotTarget('addon-after', this._after);
    }
  }

  /**
   * Shows `text` in `target` while slot `name` is empty.
   */
  _fill(name: string, target: Element, text: unknown): void {
    let node = this._texts[name];
    if (this.hasSlotted(name) || text === undefined || text === null || text === '') {
      node?.remove();
      return;
    }
    if (!node) node = this._texts[name] = this.mark(document.createTextNode(''));
    node.data = String(text);
    if (node.parentNode !== target) target.append(node);
  }

  _has(name: string, text: unknown): boolean {
    return this.hasSlotted(name) || (text !== undefined && text !== null && text !== '');
  }

  _clearValue(): void {
    if (!this._input) return;
    this._value = '';
    this._input.value = '';
    this.requestUpdate();
    this.emit('input', { value: '' } satisfies InputValueDetail);
    this.emit('change', { value: '' } satisfies InputValueDetail);
    this._input.focus();
  }

  _flip(): void {
    this._visible = !this._visible;
    this.requestUpdate();
  }

  _search(): void {
    // a search still running is not started again (Enter held down, a double click)
    if (this.prop('loading')) return;
    // InputValueDetail: the value accessor (textValueAccessor) always returns a string
    this.emit('search', { value: this.value });
  }

  override render(p: InputRenderProps): void {
    const kind = (this.constructor as typeof EuiInput).kind;
    if (!this._input) this._build();
    syncValue(this, p);
    const input = this._input as HTMLInputElement;
    const text = this._value ?? '';
    const part = this.parts(p);
    const size = p.size ?? this.config.componentSize ?? 'middle';
    const disabled = !!p.disabled;
    const variant = p.variant ?? 'outlined';
    const status = p.status;
    const t = this.texts('Input', p.locale);

    // search: enter-button is true (presence), false, or the button's text
    const eb = p.enterButton;
    const enterText = typeof eb === 'string' && eb !== '' && eb !== 'true' && eb !== 'false' ? eb : undefined;
    const enter = kind === 'search' && (this.hasSlotted('enter-button') || !!enterText || eb === true || eb === '' || eb === 'true');

    this._fill('prefix', this._prefix, p.prefixText);
    this._fill('addon-before', this._before, p.addonBefore);
    const hasPrefix = this._has('prefix', p.prefixText);
    const hasBefore = this._has('addon-before', p.addonBefore);
    let hasSuffix: boolean;
    let hasAfter: boolean;
    if (kind === 'search') {
      // like the React Search: the search button takes the suffix (or, with enter-button, the addon after)
      hasSuffix = !enter;
      hasAfter = enter;
    } else {
      this._fill('addon-after', this._after, p.addonAfter);
      hasAfter = this._has('addon-after', p.addonAfter);
      if (kind === 'password') {
        this._fill('suffix', this._suffixApp as HTMLSpanElement, p.suffix);
        hasSuffix = p.visibilityToggle !== false || this._has('suffix', p.suffix);
      } else {
        this._fill('suffix', this._suffix, p.suffix);
        hasSuffix = this._has('suffix', p.suffix);
      }
    }
    const hasAddon = hasBefore || hasAfter;

    // structure: the box alone, or the group with addons around the box
    const box = this._box;
    const group = this._group;
    if (hasAddon) {
      this.own(group);
      place(group, [hasBefore && this._before, box, hasAfter && this._after], [this._before, box, this._after]);
    } else {
      this.own(box);
      this.drop(group);
    }
    // no clear button on a read-only field: it would change what cannot be edited
    const showClear = !!p.allowClear && text !== '' && !disabled && !p.readOnly;
    // made after the first syncValue, so a starting text is not announced
    const a11y = (this._a11y ??= fieldA11yParts(text));
    const sr = renderFieldA11y(a11y, { text, maxLength: p.maxLength, showCount: !!p.showCount, status, describedby: p.describedby, texts: t });
    const live = !!p.maxLength && p.maxLength > 0;
    place(
      box,
      [hasPrefix && this._prefix, input, showClear && this._clear, p.showCount && this._count, p.showCount && a11y.countText, live && a11y.live, sr.statusIcon && a11y.status, hasSuffix && this._suffix],
      [this._prefix, input, this._clear, this._count, a11y.countText, a11y.live, a11y.status, this._suffix]
    );

    // parts
    const boxClass = inputBox({ size, status, disabled, variant, addonBefore: hasBefore, addonAfter: hasAfter });
    if (hasAddon) {
      this.applyPart(group, part('root', inputGroup(size)));
      this.applyPart(box, part('box', boxClass));
    } else this.applyPart(box, part('root', part.cls('box', boxClass), part.sty('box')));
    if (hasPrefix) this.applyPart(this._prefix, part('prefix', INPUT_PARTS.icon));
    if (hasSuffix) this.applyPart(this._suffix, part('suffix', INPUT_PARTS.icon));
    if (hasBefore) this.applyPart(this._before, part('addon-before', inputAddon('before', size)));
    if (hasAfter) this.applyPart(this._after, part('addon-after', inputAddon('after', size)));
    if (showClear) {
      this.applyPart(this._clear, part('clear', INPUT_PARTS.clear));
      setAttrs(this._clear, { 'aria-label': t.clear });
    }
    if (p.showCount) {
      this.applyPart(this._count, part('count', INPUT_PARTS.count));
      this._count.textContent = `${sr.count}${p.maxLength ? ` / ${p.maxLength}` : ''}`;
    }
    if (sr.statusIcon) this.applyPart(a11y.status, part('status', inputStatusIcon(status)));

    if (kind === 'password') this._renderToggle(p, part, t);
    if (kind === 'search') this._renderSearch(p, part, t, { enter, enterText, size, disabled });

    // the native input
    // search: type="search" and the search key on touch keyboards, unless the app set its own type
    const type = kind === 'password' ? (this._visible ? 'text' : 'password') : kind === 'search' && !this.hasAttribute('type') && this._own.type === undefined ? 'search' : p.type;
    this.applyPart(input, part('input', cx(innerInput, type === 'search' && INPUT_PARTS.searchInput)));
    setAttrs(input, {
      id: p.id ?? null,
      type,
      enterkeyhint: kind === 'search' ? 'search' : null,
      name: p.name ?? null,
      placeholder: p.placeholder ?? null,
      required: !!p.required,
      disabled,
      readonly: !!p.readOnly,
      maxlength: p.maxLength ?? null,
      autocomplete: p.autoComplete ?? null,
      form: p.form ?? null,
      inputmode: p.inputMode ?? null,
      pattern: p.pattern ?? null,
      'aria-invalid': status === 'error' ? 'true' : null,
      'aria-label': p.label ?? null,
      'aria-labelledby': p.labelledby ?? null,
      'aria-describedby': sr.describedby ?? null,
    });
    // the starting text is the native default, so a form reset goes back to it
    const initial = String(p.defaultValue ?? p.value ?? '');
    if (input.defaultValue !== initial) input.defaultValue = initial;
    if (input.value !== text) input.value = text;
  }

  _renderToggle(p: InputRenderProps, part: Slot, t: InputTexts): void {
    const toggle = this._toggle as HTMLButtonElement;
    const on = p.visibilityToggle !== false;
    place(this._toggleGroup as HTMLSpanElement, [this._suffixApp, on && toggle], [this._suffixApp, toggle]);
    if (!on) return;
    this.applyPart(toggle, part('toggle', INPUT_PARTS.toggle));
    setAttrs(toggle, { 'aria-label': this._visible ? t.hidePassword : t.showPassword });
    const custom = typeof p.iconRender === 'function' ? p.iconRender(this._visible) : null;
    const key = custom ? null : this._visible ? 'off' : 'on';
    if (custom || this._iconKey !== key) {
      toggle.replaceChildren(custom ?? svgIcon(this._visible ? EyeOff : Eye));
      this._iconKey = key;
    }
  }

  _renderSearch(
    p: InputRenderProps,
    part: Slot,
    t: InputTexts,
    { enter, enterText, size, disabled }: { enter: boolean; enterText: string | undefined; size: 'large' | 'middle' | 'small'; disabled: boolean }
  ): void {
    const btn = this._searchBtn as HTMLButtonElement;
    const iconKey = p.loading ? 'loading' : 'search';
    if (this._searchIconKey !== iconKey) {
      this._searchIcon = this.mark(svgIcon(p.loading ? Loader2 : Search, { className: p.loading ? INPUT_PARTS.spinner : undefined }));
      this._searchIconKey = iconKey;
    }
    const icon = this._searchIcon as SVGSVGElement;
    const parent = enter ? this._after : this._suffix;
    place(parent, [btn], [btn]);
    // a new icon replaces the old one; slotted enter-button content (always in the button) stays
    for (const n of [...btn.childNodes]) if (n !== icon && n.nodeType === 1 && this._managed.has(n)) (n as Element).remove();
    const custom = enter && (this.hasSlotted('enter-button') || !!enterText);
    this._fill('enter-button', btn, enter ? enterText : undefined);
    // the icon alone, or the spinner before the button's own text while loading
    if (!custom || p.loading) {
      if (btn.firstChild !== icon) btn.insertBefore(icon, btn.firstChild);
    } else icon.remove();
    this.applyPart(btn, enter ? part('search', searchButton({ disabled, size })) : part('search', INPUT_PARTS.searchIcon));
    // an icon-only button is named by the locale ("Searching…" while loading); one with its own text by that text
    const iconLabel = p.loading ? t.searching : t.search;
    setAttrs(btn, { disabled, 'aria-label': custom ? null : iconLabel, 'aria-busy': p.loading ? 'true' : null });
  }

  /**
   * Moves focus to the inner input.
   */
  override focus(options?: FocusOptions): void {
    this._input?.focus(options);
  }

  override blur(): void {
    this._input?.blur();
  }

  /** Selects the text. */
  select(): void {
    this._input?.select();
  }
}

export class EuiInputPassword extends EuiInput {
  static override preset = 'Input.Password';
  static override basePresets = ['Input'];
  static override kind: typeof EuiInput.kind = 'password';
  static override props = {
    ...EuiInput.props,
    visibilityToggle: { type: 'boolean', attribute: 'visibility-toggle', default: true },
    iconRender: { type: 'json', attribute: false, tsType: '(visible: boolean) => Node' },
  } satisfies PropDefs;

  declare visibilityToggle: boolean;
  declare iconRender: ((visible: boolean) => Node) | undefined;
}

export class EuiInputSearch extends EuiInput {
  static override preset = 'Input.Search';
  static override basePresets = ['Input'];
  static override kind: typeof EuiInput.kind = 'search';
  static override events = {
    ...EuiInput.events,
    search: "import('./input.js').InputValueDetail",
  } satisfies EventDefs;
  static override props = {
    ...EuiInput.props,
    enterButton: { type: 'string', attribute: 'enter-button', tsType: 'boolean | string' },
    loading: { type: 'boolean', default: false },
  } satisfies PropDefs;

  declare enterButton: boolean | string | undefined;
  declare loading: boolean;
}

EuiInput.define('eui-input');
EuiInputPassword.define('eui-input-password');
EuiInputSearch.define('eui-input-search');
for (const C of [EuiInput, EuiInputPassword, EuiInputSearch]) textValueAccessor(C);
