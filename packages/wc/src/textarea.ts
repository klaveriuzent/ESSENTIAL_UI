/*
 * <eui-textarea>: Input.TextArea as a custom element.
 *   <eui-textarea name="note" rows="3" show-count maxlength="200"></eui-textarea>
 *   <eui-textarea auto-size='{"minRows":2,"maxRows":6}'></eui-textarea>
 *
 * Form: the native <textarea> inside carries name / value / required / disabled / readonly /
 * placeholder / maxlength / form, so a plain form post sends the text and native validation works.
 * `id` moves to the inner textarea, so <label for="..."> points at it.
 *
 * auto-size: presence (or true) grows with the content; { minRows, maxRows } limits it.
 *
 * Events (CustomEvent, bubbling):
 *   input   on every keystroke: detail { value }  (React's onChange)
 *   change  when the text is committed (blur after editing): detail { value }; the native input /
 *           change events of the inner textarea do not leave the element
 *
 * The `value` property reads the current text; setting it (or the attribute) replaces the text.
 * Methods: focus(), blur(), select().
 * Parts: root, textarea, count (data-slot="textarea", "textarea-textarea", "textarea-count").
 * Preset: configure({ components: { 'Input.TextArea': { ... } } }).
 */
import { INPUT_PARTS, autoSizeHeight, inputStatusIcon, textareaLook } from '@klaveriuzent/essential-ui-core/recipes/input.js';
import inputTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Input.js';
import { EuiElement } from './base.ts';
import type { ElementProps, EventDefs, PropDefs } from './base.ts';
import { h, setAttrs } from './dom.ts';
import { FIELD_PROPS, fieldA11yParts, renderFieldA11y, stopFieldA11y, syncValue, textValueAccessor, wireField } from './input.ts';
import type { FieldA11yParts } from './input.ts';
import { place } from './portal.ts';

export class EuiTextarea extends EuiElement {
  static override part = 'textarea';
  static override preset = 'Input.TextArea';
  static override defaultTexts = { Input: inputTexts };
  static override events = {
    input: "import('./input.js').InputValueDetail",
    change: "import('./input.js').InputValueDetail",
  } satisfies EventDefs;
  static override props = {
    ...FIELD_PROPS,
    rows: { type: 'number', default: 4 },
    autoSize: { type: 'json', attribute: 'auto-size', tsType: 'boolean | { minRows?: number; maxRows?: number }' },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts). id is an HTMLElement member: not declared.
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
  declare rows: number;
  declare autoSize: boolean | { minRows?: number; maxRows?: number } | undefined;

  // Internal state (`declare`: the constructor and wireField / syncValue set them)
  /** the current text */
  declare _value: string | undefined;
  /** the last `value` prop seen, so a new one replaces the text */
  declare _seen: unknown;
  /** follows a form reset (set by wireField) */
  declare _onReset: ((e: Event) => void) | undefined;
  /** re-measures auto-size when the width changes */
  declare _ro: ResizeObserver | undefined;
  // made on the first render
  declare _field: HTMLTextAreaElement | undefined;
  declare _root: HTMLDivElement | undefined;
  declare _count: HTMLDivElement | undefined;
  /** screen reader parts: count text, status icon, live announcement */
  declare _a11y: FieldA11yParts | undefined;

  constructor() {
    super();
    this._value = undefined;
    this._seen = undefined;
  }

  override connected(): void {
    if (this._onReset) document.addEventListener('reset', this._onReset, true);
  }

  override disconnected(): void {
    if (this._onReset) document.removeEventListener('reset', this._onReset, true);
    this._ro?.disconnect();
    this._ro = undefined;
    stopFieldA11y(this._a11y);
  }

  /** auto-size from the prop, or true for the bare attribute */
  _autoSize(): boolean | { minRows?: number; maxRows?: number } | undefined {
    const v = this.prop('autoSize');
    if (v !== undefined) return v;
    return this.getAttribute('auto-size') === '' ? true : undefined;
  }

  _resize(): void {
    const el = this._field;
    const auto = this._autoSize();
    if (!auto || !el) return;
    el.style.height = 'auto';
    const { height, overflowY } = autoSizeHeight(el, typeof auto === 'object' ? auto.maxRows : undefined);
    el.style.height = `${height}px`;
    el.style.overflowY = overflowY;
  }

  override render(p: ElementProps<typeof EuiTextarea>): void {
    if (!this._field) {
      this._field = h('textarea');
      wireField(this, this._field);
      // set by wireField just above
      document.addEventListener('reset', this._onReset as (e: Event) => void, true);
      this._root = h('div');
      this._count = h('div', { attrs: { 'aria-hidden': 'true' } });
    }
    syncValue(this, p);
    const field = this._field;
    const root = this._root as HTMLDivElement;
    const text = this._value ?? '';
    const part = this.parts(p);
    const size = p.size ?? this.config.componentSize ?? 'middle';
    const disabled = !!p.disabled;
    const auto = this._autoSize();
    // made after the first syncValue, so a starting text is not announced
    const a11y = (this._a11y ??= fieldA11yParts(text));
    const sr = renderFieldA11y(a11y, { text, maxLength: p.maxLength, showCount: !!p.showCount, status: p.status, describedby: p.describedby, texts: this.texts('Input', p.locale) });
    const live = !!p.maxLength && p.maxLength > 0;

    this.own(root);
    place(
      root,
      [field, sr.statusIcon && a11y.status, p.showCount && this._count, p.showCount && a11y.countText, live && a11y.live],
      [field, a11y.status, this._count, a11y.countText, a11y.live]
    );
    if (sr.statusIcon) this.applyPart(a11y.status, part('status', inputStatusIcon(p.status, true)));
    this.applyPart(root, part('root', INPUT_PARTS.textareaRoot));
    // a height the user dragged to (resize handle) survives the re-render on each keystroke
    const dragged = field.style.height;
    this.applyPart(field, part('textarea', textareaLook({ size, status: p.status, disabled, variant: p.variant ?? 'outlined', autoSize: !!auto, statusIcon: sr.statusIcon })));
    if (!auto && dragged && !field.style.height) field.style.height = dragged;
    if (p.showCount) {
      const count = this._count as HTMLDivElement;
      this.applyPart(count, part('count', INPUT_PARTS.textareaCount));
      count.textContent = `${sr.count}${p.maxLength ? ` / ${p.maxLength}` : ''}`;
    }
    setAttrs(field, {
      id: p.id ?? null,
      rows: (auto && typeof auto === 'object' ? auto.minRows : undefined) ?? p.rows,
      name: p.name ?? null,
      placeholder: p.placeholder ?? null,
      required: !!p.required,
      disabled,
      readonly: !!p.readOnly,
      maxlength: p.maxLength ?? null,
      autocomplete: p.autoComplete ?? null,
      form: p.form ?? null,
      'aria-invalid': p.status === 'error' ? 'true' : null,
      'aria-label': p.label ?? null,
      'aria-labelledby': p.labelledby ?? null,
      'aria-describedby': sr.describedby ?? null,
    });
    const initial = String(p.defaultValue ?? p.value ?? '');
    if (field.defaultValue !== initial) field.defaultValue = initial;
    if (field.value !== text) field.value = text;

    this._resize();
    // lines re-wrap when the width changes, and a textarea shown later (closed tab) measured 0
    if (auto && !this._ro && typeof ResizeObserver !== 'undefined') {
      let width = field.offsetWidth;
      this._ro = new ResizeObserver(() => {
        if (field.offsetWidth === width) return;
        width = field.offsetWidth;
        this._resize();
      });
      this._ro.observe(field);
    } else if (!auto && this._ro) {
      this._ro.disconnect();
      this._ro = undefined;
    }
  }

  /**
   * Moves focus to the inner textarea.
   */
  override focus(options?: FocusOptions): void {
    this._field?.focus(options);
  }

  override blur(): void {
    this._field?.blur();
  }

  /** Selects the text. */
  select(): void {
    this._field?.select();
  }
}

EuiTextarea.define('eui-textarea');
textValueAccessor(EuiTextarea);
