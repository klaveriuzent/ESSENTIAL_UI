/*
 * <eui-input-number>: the InputNumber component as a custom element.
 *   <eui-input-number name="qty" min="1" max="99" value="1"></eui-input-number>
 *   <eui-input-number name="price" step="0.5" precision="2" addon-before="Rp" controls-layout="stacked"></eui-input-number>
 *
 * Form: the native <input> inside carries name / required / readonly / placeholder / form and the
 * number as text (with `precision` decimals), so a plain form post sends it. `id` moves to the inner
 * input, so <label for="..."> points at it. The input has role="spinbutton" with aria-valuemin /
 * aria-valuemax / aria-valuenow.
 * Typing: digits, "." / "," and a leading minus ("1.000" is 1000 when "." is the group separator, see
 * numberText.ts). A number in range is taken while typing; a number out of range is not: the input gets
 * aria-invalid and a message ("Maximum 100") shows under it. On blur and Enter the text is changed to
 * min / max (with a notice) and rounded to `precision`; unreadable text keeps the last number. Pasted
 * text is cleaned ("Rp 1.250.000" -> 1250000). Keyboard: ArrowUp / ArrowDown step by `step`, PageUp /
 * PageDown by 10 steps, Home / End go to min / max (when set), Escape undoes the typing. The step
 * buttons (`controls`, default on) are − / + at both ends (controls-layout="sides", default) or a ▲ / ▼
 * pair at the right (stacked); both are disabled at the bounds.
 * Props: value, default-value, min, max, step (default 1), precision, controls, controls-layout,
 * placeholder, name, required, disabled, readonly, form, size, variant, status, prefix, addon-before,
 * addon-after, locale (JSON, texts of InputNumber), aria-label / aria-labelledby / aria-describedby.
 * Shown text: format="thousands" groups the digits while the field is not focused ("1.250.000,5"),
 * with group-separator / decimal-separator (default: the locale's global groupSeparator /
 * decimalSeparator, else "." and ","); without a format the decimal separator is the locale's (else
 * "."). The input's aria-valuetext is the shown text when it differs from the number. As JS properties:
 * formatter(text) -> string (the text shown while not focused; wins over `format`) and parser(text)
 * -> number | string (reads typed text; with it any character may be typed). While focused the field
 * shows the plain number, so the caret stays where the user puts it. With a format and `name`, a
 * hidden input posts the plain number (the visible text is not sent); so does a decimal separator other than ".".
 * Slots: slot="prefix", slot="addon-before", slot="addon-after" (they win over the text attributes).
 * Parts: root, box, input, prefix, decrease, increase, controls, addon-before, addon-after, message
 * (data-slot="input-number-<part>").
 * Events: `change` (detail { value }: a number, or null when empty) whenever the number changes.
 * The `value` property reads the current number (null when empty). Methods: focus(), blur().
 */
import { INPUT_NUMBER_PARTS, inputNumberBox, inputNumberInput, inputNumberMessage, inputNumberSideButton, inputNumberSideIcon } from '@klaveriuzent/essential-ui-core/recipes/input-number.js';
import { INPUT_PARTS, inputAddon, inputGroup } from '@klaveriuzent/essential-ui-core/recipes/input.js';
import { toNumber } from '@klaveriuzent/essential-ui-core/InputNumber/toNumber.js';
import {
  cleanNumberText,
  formatNumberText,
  groupNumberText,
  isNumberTyping,
  numberSeparators,
  parseNumberText,
  rangeIssue,
} from '@klaveriuzent/essential-ui-core/InputNumber/numberText.js';
import type { NumberSeparators } from '@klaveriuzent/essential-ui-core/InputNumber/numberText.js';
import { ChevronDown, ChevronUp, Minus, Plus } from '@klaveriuzent/essential-ui-core/icons.js';
import inputNumberTexts from '@klaveriuzent/essential-ui-core/locale/en_US/InputNumber.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { EuiElement } from './base.ts';
import type { ElementProps, EventDefs, PropDefs } from './base.ts';
import { h, setAttrs, svgIcon } from './dom.ts';
import { place } from './portal.ts';

/** detail of the change event: the number, or null when empty */
export interface InputNumberChangeDetail {
  value: number | null;
}

/** The plain number posted by a form: "." decimals. */
const toText = (n: number | null, precision: number | undefined): string => formatNumberText(n, precision, '.');

/** InputNumber texts; the messages take the bound already formatted. */
type InputNumberTexts = typeof inputNumberTexts;

/** A message under the field: error (red) or notice (grey). */
interface Notice {
  tone: 'error' | 'notice';
  text: string;
}

let uid = 0;

const finite = (n: number | undefined, fallback: number): number => (typeof n === 'number' && !Number.isNaN(n) ? n : fallback);

export class EuiInputNumber extends EuiElement {
  static override part = 'input-number';
  static override preset = 'InputNumber';
  static override defaultTexts = { InputNumber: inputNumberTexts };
  static override events = {
    change: "import('./input-number.js').InputNumberChangeDetail",
  } satisfies EventDefs;
  static override props = {
    value: { type: 'string', tsType: 'number | string | null' },
    defaultValue: { type: 'string', attribute: 'default-value', tsType: 'number | string | null' },
    min: { type: 'number' },
    max: { type: 'number' },
    step: { type: 'number', default: 1 },
    precision: { type: 'number' },
    controls: { type: 'boolean', default: true },
    controlsLayout: { type: 'string', attribute: 'controls-layout', default: 'sides', tsType: "'sides' | 'stacked'" },
    placeholder: { type: 'string' },
    name: { type: 'string' },
    required: { type: 'boolean' },
    disabled: { type: 'boolean' },
    readOnly: { type: 'boolean', attribute: 'readonly' },
    form: { type: 'string' },
    size: { type: 'string', tsType: "'large' | 'middle' | 'small'" },
    variant: { type: 'string', tsType: "'outlined' | 'filled' | 'borderless' | 'underlined'" },
    status: { type: 'string', tsType: "'error' | 'warning' | ''" },
    prefixText: { type: 'string', attribute: 'prefix' },
    addonBefore: { type: 'string', attribute: 'addon-before' },
    addonAfter: { type: 'string', attribute: 'addon-after' },
    locale: {
      type: 'json',
      tsType:
        '{ increase?: string; decrease?: string; invalid?: string; pasteInvalid?: string; max?: (n: string) => string; min?: (n: string) => string; clampedMax?: (n: string) => string; clampedMin?: (n: string) => string }',
    },
    format: { type: 'string', tsType: "'thousands' | ''" },
    groupSeparator: { type: 'string', attribute: 'group-separator' },
    decimalSeparator: { type: 'string', attribute: 'decimal-separator' },
    formatter: { type: 'json', attribute: false, tsType: '(text: string) => string' },
    parser: { type: 'json', attribute: false, tsType: '(text: string) => number | string' },
    id: { type: 'string', consume: true },
    label: { type: 'string', attribute: 'aria-label' },
    labelledby: { type: 'string', attribute: 'aria-labelledby' },
    describedby: { type: 'string', attribute: 'aria-describedby' },
  } satisfies PropDefs;

  // Props (accessors made by define(); `value` gets its own accessor below)
  declare value: number | string | null | undefined;
  declare defaultValue: number | string | null | undefined;
  declare min: number | undefined;
  declare max: number | undefined;
  declare step: number;
  declare precision: number | undefined;
  declare controls: boolean;
  declare controlsLayout: 'sides' | 'stacked';
  declare placeholder: string | undefined;
  declare name: string | undefined;
  declare required: boolean | undefined;
  declare disabled: boolean | undefined;
  declare readOnly: boolean | undefined;
  declare form: string | undefined;
  declare size: 'large' | 'middle' | 'small' | undefined;
  declare variant: 'outlined' | 'filled' | 'borderless' | 'underlined' | undefined;
  declare status: 'error' | 'warning' | '' | undefined;
  declare prefixText: string | undefined;
  declare addonBefore: string | undefined;
  declare addonAfter: string | undefined;
  declare locale: Partial<InputNumberTexts> | undefined;
  declare format: 'thousands' | '' | undefined;
  declare groupSeparator: string | undefined;
  declare decimalSeparator: string | undefined;
  declare formatter: ((text: string) => string) | undefined;
  declare parser: ((text: string) => number | string) | undefined;
  declare label: string | undefined;
  declare labelledby: string | undefined;
  declare describedby: string | undefined;

  // Internal state
  /** the number (undefined before the first render) */
  declare _num: number | null | undefined;
  /** the `value` prop last taken over */
  declare _seen: unknown;
  /** the text in the input */
  declare _text: string;
  declare _focused: boolean;
  /** the message shown after blur / Enter / a refused paste (null: none) */
  declare _notice: Notice | null;
  /** text nodes standing in for empty slots */
  declare _texts: Record<string, Text | undefined>;
  declare _onReset: ((e: Event) => void) | undefined;
  // made on the first render
  declare _input: HTMLInputElement | undefined;
  /** posts the plain number while the shown text is formatted */
  declare _hidden: HTMLInputElement;
  declare _rootBox: HTMLSpanElement;
  declare _group: HTMLDivElement;
  declare _box: HTMLSpanElement;
  declare _prefix: HTMLSpanElement;
  declare _before: HTMLSpanElement;
  declare _after: HTMLSpanElement;
  declare _dec: HTMLButtonElement;
  declare _inc: HTMLButtonElement;
  declare _controls: HTMLSpanElement;
  declare _message: HTMLSpanElement;
  declare _messageId: string | undefined;
  declare _up: HTMLButtonElement;
  declare _down: HTMLButtonElement;
  /** the size the side icons were drawn for */
  declare _iconSize: string | undefined;

  constructor() {
    super();
    this._text = '';
    this._focused = false;
    this._notice = null;
    this._texts = {};
  }

  override connected(): void {
    if (this._onReset) document.addEventListener('reset', this._onReset, true);
  }

  override disconnected(): void {
    if (this._onReset) document.removeEventListener('reset', this._onReset, true);
  }

  _build(): void {
    const input = (this._input = h('input', { attrs: { type: 'text', inputmode: 'decimal', role: 'spinbutton', autocomplete: 'off' } }));
    input.addEventListener('input', (e) => {
      e.stopPropagation();
      this._onText();
    });
    input.addEventListener('change', (e) => e.stopPropagation());
    input.addEventListener('focus', () => {
      this._focused = true;
      // the plain number while typing (a formatted text goes away at once, before the first key)
      if (input.value !== this._text) input.value = this._text;
      if (this._notice) {
        this._notice = null;
        this.requestUpdate();
      }
    });
    input.addEventListener('blur', () => {
      this._focused = false;
      this._commitText();
    });
    input.addEventListener('paste', (e) => this._onPaste(e));
    input.addEventListener('keydown', (e) => {
      const { min, max } = this._limits();
      const plain = !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey;
      const steps: Record<string, number> = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 };
      if (plain && e.key in steps) {
        e.preventDefault();
        this._stepBy(steps[e.key]);
      } else if (plain && ((e.key === 'Home' && Number.isFinite(min)) || (e.key === 'End' && Number.isFinite(max)))) {
        // Home / End go to a bound only when there is one; otherwise they move the caret
        e.preventDefault();
        this._stepTo(e.key === 'Home' ? min : max);
      } else if (e.key === 'Escape' && this._text !== this._toText(this._num ?? null)) {
        // undo the typing; a dialog around stays open
        e.preventDefault();
        e.stopPropagation();
        this._text = this._toText(this._num ?? null);
        input.value = this._text;
        this._notice = null;
        this.requestUpdate();
      } else if (e.key === 'Enter' && !e.isComposing) {
        this._commitText(); // an out-of-range number is changed to the bound before a form submits
      }
    });
    const stepButton = (dir: 1 | -1) =>
      h('button', {
        attrs: { type: 'button', tabindex: '-1' },
        on: {
          // keeps the focus in the input
          mousedown: (e) => e.preventDefault(),
          click: () => this._stepBy(dir),
        },
      });
    this._dec = stepButton(-1);
    this._inc = stepButton(1);
    this._up = stepButton(1);
    this._down = stepButton(-1);
    this._up.append(svgIcon(ChevronUp, { className: INPUT_NUMBER_PARTS.stackedIcon }));
    this._down.append(svgIcon(ChevronDown, { className: INPUT_NUMBER_PARTS.stackedIcon }));
    this._controls = h('span', {}, [this._up, this._down]);
    // always there, so screen readers announce a message as it appears
    this._message = h('span', { attrs: { role: 'status' } });
    this._hidden = this.mark(h('input', { attrs: { type: 'hidden' } }));
    this._prefix = h('span');
    this._box = h('span');
    this._rootBox = h('span');
    this._group = h('div');
    this._before = h('span');
    this._after = h('span');
    this.slotTarget('prefix', this._prefix);
    this.slotTarget('addon-before', this._before);
    this.slotTarget('addon-after', this._after);
    // a form reset puts the native input back to its default; follow it
    this._onReset = (e: Event) => {
      if (!input.form || e.target !== input.form) return;
      setTimeout(() => {
        this._text = input.value;
        this._num = toNumber(input.value);
        this.requestUpdate();
      }, 0);
    };
    document.addEventListener('reset', this._onReset, true);
  }

  _limits(): { min: number; max: number; precision: number | undefined } {
    const p = this.prop('precision');
    return { min: finite(this.prop('min'), -Infinity), max: finite(this.prop('max'), Infinity), precision: typeof p === 'number' && p >= 0 ? p : undefined };
  }

  /** The typed text as a number: null when empty, NaN when unreadable. */
  _parse(t: string): number | null {
    if (t === '' || t === '-') return null;
    const parser = this.prop('parser');
    return typeof parser === 'function' ? Number(parser(t)) : parseNumberText(t, this._seps());
  }

  /** The separators: own attributes, then the locale's global format (an own formatter / parser keeps "."). */
  _seps(): NumberSeparators {
    const custom = typeof this.prop('formatter') === 'function' || typeof this.prop('parser') === 'function';
    const g = this.config.locale?.global as { groupSeparator?: string; decimalSeparator?: string } | undefined;
    return numberSeparators({ format: this.prop('format'), groupSeparator: this.prop('groupSeparator'), decimalSeparator: this.prop('decimalSeparator'), global: custom ? null : g });
  }

  /** The text of a number while typing (the field's decimal separator). */
  _toText(n: number | null): string {
    return formatNumberText(n, this._limits().precision, this._seps().decimal);
  }

  /** `t` as shown while not focused: the formatter's text, grouped digits or the plain number. */
  _format(t: string): string {
    const formatter = this.prop('formatter');
    if (typeof formatter === 'function') return String(formatter(t));
    const seps = this._seps();
    return this.prop('format') === 'thousands' && seps.group ? groupNumberText(t, seps.group, seps.decimal) : t;
  }

  /** The text shown: formatted while not focused. */
  _shown(): string {
    return this._focused ? this._text : this._format(this._text);
  }

  /** Takes a new number (clamped and rounded); fires change when it differs. Returns it. */
  _commit(n: number | null): number | null {
    const { min, max, precision } = this._limits();
    const next = n === null ? null : Number(Math.min(max, Math.max(min, n)).toFixed(precision ?? 10));
    if (next !== this._num) {
      this._num = next;
      this.emit('change', { value: next } satisfies InputNumberChangeDetail);
    }
    return next;
  }

  /** Typed text: kept while it can become a number; a number in range is taken at once. */
  _take(t: string): void {
    this._text = t;
    this._notice = null;
    const { min, max } = this._limits();
    const n = this._parse(t);
    if (n === null) this._commit(null);
    else if (!Number.isNaN(n) && !rangeIssue(n, min, max)) this._commit(n);
    this.requestUpdate();
  }

  _onText(): void {
    const input = this._input as HTMLInputElement;
    const t = input.value;
    if (typeof this.prop('parser') === 'function' || isNumberTyping(t, this._seps())) return this._take(t);
    // dropped or auto-filled text with other characters ("Rp 1.000"): the number in it, if any; else put back
    const clean = cleanNumberText(t);
    if (clean && clean !== this._text && !Number.isNaN(this._parse(clean))) {
      input.value = clean;
      this._take(clean);
    } else input.value = this._text;
  }

  /** Pasted text with other characters is cleaned ("Rp 1.250.000"); with no number in it a message shows. */
  _onPaste(e: ClipboardEvent): void {
    if (typeof this.prop('parser') === 'function' || this.prop('readOnly') || this.prop('disabled')) return;
    const pasted = e.clipboardData?.getData('text') ?? '';
    if (isNumberTyping(pasted, this._seps())) return; // plain digits: the browser inserts them
    e.preventDefault();
    const input = this._input as HTMLInputElement;
    const clean = cleanNumberText(pasted);
    const from = input.selectionStart ?? this._text.length;
    const to = input.selectionEnd ?? this._text.length;
    const next = this._text.slice(0, from) + clean + this._text.slice(to);
    if (!clean || Number.isNaN(this._parse(next))) {
      this._notice = { tone: 'error', text: this._texts_().pasteInvalid };
      this.requestUpdate();
      return;
    }
    input.value = next;
    input.setSelectionRange(from + clean.length, from + clean.length);
    this._take(next);
  }

  /** The texts in use (locale prop over the configured locale over English). */
  _texts_(): InputNumberTexts {
    return this.texts('InputNumber', this.prop('locale') as Record<string, unknown> | undefined) as InputNumberTexts;
  }

  /** Typed text -> clamped, rounded number (on blur and Enter), with a notice when it was changed to a bound. */
  _commitText(): void {
    const n = this._parse(this._text);
    if (n !== null && Number.isNaN(n)) {
      this._text = this._toText(this._num ?? null);
      this._notice = { tone: 'error', text: this._texts_().invalid };
      this.requestUpdate();
      return;
    }
    const { min, max } = this._limits();
    const next = this._commit(n);
    const issue = rangeIssue(n, min, max);
    if (issue && next !== null) {
      const t = this._texts_();
      const bound = this._format(this._toText(next));
      this._notice = { tone: 'notice', text: issue === 'max' ? t.clampedMax(bound) : t.clampedMin(bound) };
    }
    this._text = this._toText(next);
    this.requestUpdate();
  }

  _stepTo(n: number): void {
    if (this.prop('disabled') || this.prop('readOnly')) return;
    this._notice = null;
    this._text = this._toText(this._commit(n));
    this.requestUpdate();
  }

  _stepBy(dir: number): void {
    const step = finite(Number(this.prop('step')), 1);
    this._stepTo((this._num ?? 0) + dir * step);
  }

  /** Shows `text` in `target` while slot `name` is empty; true when there is something to show. */
  _fill(name: string, target: Element, text: string | undefined): boolean {
    let node = this._texts[name];
    if (this.hasSlotted(name)) {
      node?.remove();
      return true;
    }
    if (!text) {
      node?.remove();
      return false;
    }
    if (!node) node = this._texts[name] = this.mark(document.createTextNode(''));
    node.data = text;
    if (node.parentNode !== target) target.append(node);
    return true;
  }

  override render(p: ElementProps<typeof EuiInputNumber>): void {
    if (!this._input) this._build();
    const input = this._input as HTMLInputElement;
    const { min, max, precision } = this._limits();
    // value handling: a new `value` prop replaces the number (and the text, unless typing)
    if (this._num === undefined) {
      this._num = toNumber(p.value ?? p.defaultValue);
      this._seen = p.value;
      this._text = this._toText(this._num);
    } else if (p.value !== this._seen) {
      this._seen = p.value;
      const n = toNumber(p.value);
      if (n !== this._num) {
        this._num = n;
        if (!this._focused) this._text = this._toText(n);
      }
    }
    const value = this._num;
    const size = p.size ?? this.config.componentSize ?? 'middle';
    const disabled = !!p.disabled;
    const status = p.status;
    const show = !!p.controls && !disabled;
    const sides = show && p.controlsLayout !== 'stacked';
    const stacked = show && p.controlsLayout === 'stacked';
    const part = this.parts(p);
    const t = this.texts('InputNumber', p.locale) as InputNumberTexts;
    const atLimit = (dir: 1 | -1) => !!p.readOnly || (value !== null && (dir > 0 ? value >= max : value <= min));
    // a typed number out of range: marked invalid and told at once (it is not taken)
    const typed = this._focused ? this._parse(this._text) : null;
    const typedIssue = typed !== null && !Number.isNaN(typed) ? rangeIssue(typed, min, max) : null;
    const message: Notice | null = typedIssue
      ? { tone: 'error', text: typedIssue === 'max' ? t.max(this._format(this._toText(max))) : t.min(this._format(this._toText(min))) }
      : this._notice;
    const messageId = (this._messageId ??= `eui-input-number-message-${++uid}`);
    const valueText = value === null ? '' : this._format(this._toText(value));

    const hasPrefix = this._fill('prefix', this._prefix, p.prefixText);
    const hasBefore = this._fill('addon-before', this._before, p.addonBefore);
    const hasAfter = this._fill('addon-after', this._after, p.addonAfter);

    // structure: root > [addon-before] box [addon-after]; the root is a span without addons
    const root = hasBefore || hasAfter ? this._group : this._rootBox;
    this.own(root);
    this.drop(root === this._group ? this._rootBox : this._group);
    place(root, [hasBefore && this._before, this._box, hasAfter && this._after, this._message], [this._before, this._box, this._after, this._message]);
    place(
      this._box,
      [sides && this._dec, hasPrefix && this._prefix, input, sides && this._inc, stacked && this._controls],
      [this._dec, this._prefix, input, this._inc, this._controls]
    );

    if (root === this._group) this.applyPart(root, part('root', cx(inputGroup(size), 'flex-wrap')));
    else this.applyPart(root, part('root', INPUT_NUMBER_PARTS.root));
    this.applyPart(
      this._box,
      part('box', inputNumberBox({ size, status, disabled, variant: p.variant, controls: sides ? 'sides' : stacked ? 'stacked' : null, addonBefore: hasBefore, addonAfter: hasAfter }))
    );
    if (hasBefore) this.applyPart(this._before, part('addon-before', inputAddon('before', size)));
    if (hasAfter) this.applyPart(this._after, part('addon-after', inputAddon('after', size)));
    if (hasPrefix) this.applyPart(this._prefix, part('prefix', INPUT_PARTS.icon));

    if (sides) {
      if (this._iconSize !== size) {
        const cls = inputNumberSideIcon(size);
        this._dec.replaceChildren(svgIcon(Minus, { className: cls, strokeWidth: 2.5 }));
        this._inc.replaceChildren(svgIcon(Plus, { className: cls, strokeWidth: 2.5 }));
        this._iconSize = size;
      }
      for (const [btn, dir] of [
        [this._dec, -1],
        [this._inc, 1],
      ] as const) {
        this.applyPart(btn, part(dir > 0 ? 'increase' : 'decrease', inputNumberSideButton(dir, size)));
        setAttrs(btn, { type: 'button', tabindex: '-1', 'aria-label': dir > 0 ? t.increase : t.decrease, disabled: atLimit(dir) });
      }
    }
    if (stacked) {
      this.applyPart(this._controls, part('controls', INPUT_NUMBER_PARTS.controls));
      this.applyPart(this._up, part('increase', INPUT_NUMBER_PARTS.stackedButton));
      this.applyPart(this._down, part('decrease', INPUT_NUMBER_PARTS.stackedButton));
      setAttrs(this._up, { 'aria-label': t.increase, disabled: atLimit(1) });
      setAttrs(this._down, { 'aria-label': t.decrease, disabled: atLimit(-1) });
    }

    this.applyPart(input, part('input', inputNumberInput(sides)));
    const formatted = typeof p.formatter === 'function' || p.format === 'thousands' || this._seps().decimal !== '.';
    setAttrs(input, {
      id: p.id ?? null,
      type: 'text',
      inputmode: 'decimal',
      role: 'spinbutton',
      // a formatted text is not posted: the hidden input sends the plain number
      name: (formatted ? null : p.name) ?? null,
      placeholder: p.placeholder ?? null,
      required: !!p.required,
      disabled,
      readonly: !!p.readOnly,
      form: p.form ?? null,
      'aria-valuemin': Number.isFinite(min) ? min : null,
      'aria-valuemax': Number.isFinite(max) ? max : null,
      'aria-valuenow': value ?? null,
      'aria-valuetext': valueText && valueText !== String(value) ? valueText : null,
      'aria-invalid': status === 'error' || typedIssue ? 'true' : null,
      'aria-label': p.label ?? null,
      'aria-labelledby': p.labelledby ?? null,
      'aria-describedby': [p.describedby, message && messageId].filter(Boolean).join(' ') || null,
    });
    this.applyPart(this._message, part('message', inputNumberMessage(message ? message.tone : null)));
    setAttrs(this._message, { id: messageId, role: 'status' });
    if (this._message.textContent !== (message?.text ?? '')) this._message.textContent = message?.text ?? '';
    // the starting text is the native default, so a form reset goes back to it
    const initial = this._toText(toNumber(p.defaultValue ?? p.value));
    if (input.defaultValue !== initial) input.defaultValue = initial;
    const shown = this._shown();
    if (input.value !== shown) input.value = shown;
    if (formatted && p.name) {
      this.own(this._hidden);
      setAttrs(this._hidden, { type: 'hidden', name: p.name, value: toText(value, precision), form: p.form ?? null, disabled });
    } else this.drop(this._hidden);
  }

  /** Moves focus to the inner input. */
  override focus(options?: FocusOptions): void {
    this._input?.focus(options);
  }

  override blur(): void {
    this._input?.blur();
  }
}

EuiInputNumber.define('eui-input-number');

// the `value` property reads the current number (null when empty); setting it replaces it
Object.defineProperty(EuiInputNumber.prototype, 'value', {
  configurable: true,
  get(this: EuiInputNumber) {
    return this._num !== undefined ? this._num : toNumber(this.prop('value') ?? this.prop('defaultValue'));
  },
  set(this: EuiInputNumber, v: unknown) {
    this._own.value = v;
    // taken over on the next render even when it equals the last value set (the user changed it since)
    if (this._num !== undefined) this._seen = {};
    this.requestUpdate();
  },
});
