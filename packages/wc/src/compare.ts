/*
 * <eui-compare>: the Compare component as a custom element.
 *   <eui-compare before-label="2024" after-label="2026">
 *     <img slot="before" src="area-2024.jpg" alt="Area in 2024">
 *     <img slot="after" src="area-2026.jpg" alt="Area in 2026">
 *   </eui-compare>
 * Two versions of the same view on top of each other (a map, aerial photo or video before and after),
 * with a divider to slide between them. Both layers keep the same size and position.
 * Props: value (controlled, percent 0-100), default-value (default 50), layout (horizontal | vertical),
 * trigger (drag: drag the line, or tap / click the area to move it there | hover), step (arrow keys, default 1), handle (round handle with arrows; default off = only the line), before-label, after-label, height (JSON: number =
 * px, or a CSS length), locale.
 * Slots: before, after. Parts: root, before, after, divider, handle, label (data-slot="compare", ...).
 * Events: change ({ value }).
 */
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from '@klaveriuzent/essential-ui-core/icons.js';
import { compareClip, compareIsTap, compareKey, compareName, comparePercent, compareTapIgnored, compareValueText, pointerPercent } from '@klaveriuzent/essential-ui-core/Compare/compare.js';
import type { CompareLayout } from '@klaveriuzent/essential-ui-core/Compare/compare.js';
import { COMPARE_AFTER, COMPARE_BEFORE, COMPARE_ROOT, compareDividerClass, compareHandleClass, compareLabelClass, compareLabelHidden, compareMotion } from '@klaveriuzent/essential-ui-core/recipes/compare.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { EuiElement } from './base.ts';
import type { ElementProps, EventDefs, PropDefs } from './base.ts';
import { h, setAttrs, svgIcon } from './dom.ts';
import compareTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Compare.js';

/** detail of the change event */
export interface CompareChangeDetail {
  value: number;
}

export class EuiCompare extends EuiElement {
  static override part = 'compare';
  static override preset = 'Compare';
  static override defaultTexts = { Compare: compareTexts };
  static override events = {
    change: "import('./compare.js').CompareChangeDetail",
  } satisfies EventDefs;
  static override props = {
    value: { type: 'number' },
    defaultValue: { type: 'number', attribute: 'default-value', default: 50 },
    layout: { type: 'string', default: 'horizontal', tsType: "'horizontal' | 'vertical'" },
    trigger: { type: 'string', default: 'drag', tsType: "'drag' | 'hover'" },
    step: { type: 'number', default: 1 },
    handle: { type: 'boolean', default: false },
    beforeLabel: { type: 'string', attribute: 'before-label' },
    afterLabel: { type: 'string', attribute: 'after-label' },
    height: { type: 'json', tsType: 'number | string' },
    locale: { type: 'json', tsType: 'Record<string, unknown>' },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts)
  declare value: number | undefined;
  declare defaultValue: number;
  declare layout: 'horizontal' | 'vertical';
  declare trigger: 'drag' | 'hover';
  declare step: number;
  declare handle: boolean;
  declare beforeLabel: string | undefined;
  declare afterLabel: string | undefined;
  declare height: number | string | undefined;
  declare locale: Record<string, unknown> | undefined;

  // Internal state, made on the first render
  declare _root: HTMLDivElement | undefined;
  declare _before: HTMLDivElement;
  declare _after: HTMLDivElement;
  declare _labelBefore: HTMLSpanElement;
  declare _labelAfter: HTMLSpanElement;
  declare _divider: HTMLDivElement;
  declare _handle: HTMLDivElement;
  declare _current: number | undefined;
  declare _dragging: boolean;
  /** where a press on the area started: released close by, it is a tap that moves the divider there */
  declare _press: { id: number; x: number; y: number } | null;
  /** what the handle's icons were drawn for: the layout, or 'none' */
  declare _icons: string | undefined;

  /** The position shown: the value prop, else the one moved to, else default-value. */
  get _value(): number {
    const own = this.prop('value');
    if (own !== undefined && own !== null && String(own) !== '') return comparePercent(own);
    return this._current ?? comparePercent(this.prop('defaultValue'));
  }

  get _layout(): CompareLayout {
    return this.prop('layout') === 'vertical' ? 'vertical' : 'horizontal';
  }

  _move(next: number): void {
    if (next === this._value) return;
    this._current = next;
    this.emit('change', { value: next } satisfies CompareChangeDetail);
    this.requestUpdate();
  }

  _fromPointer(e: PointerEvent): void {
    const box = this._root?.getBoundingClientRect();
    if (box) this._move(pointerPercent(e.clientX, e.clientY, box, this._layout));
  }

  override render(p: ElementProps<typeof EuiCompare>): void {
    if (!this._root) {
      this._dragging = false;
      this._press = null;
      this._root = h('div', {
        on: {
          pointermove: (e) => this.prop('trigger') === 'hover' && this._fromPointer(e as PointerEvent),
          pointerdown: (ev) => {
            const e = ev as PointerEvent;
            this._press = e.button === 0 && !compareTapIgnored(e.target, this._root ?? null) ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
          },
          pointerup: (ev) => {
            const e = ev as PointerEvent;
            const p = this._press;
            this._press = null;
            if (p && p.id === e.pointerId && compareIsTap(p.x, p.y, e.clientX, e.clientY)) this._fromPointer(e);
          },
          pointercancel: () => (this._press = null),
        },
      });
      this._after = this.mark(h('div'));
      this._before = this.mark(h('div'));
      this._labelBefore = this.mark(h('span', { attrs: { 'aria-hidden': 'true' } }));
      this._labelAfter = this.mark(h('span', { attrs: { 'aria-hidden': 'true' } }));
      const stop = () => {
        this._dragging = false;
        this.requestUpdate();
      };
      this._handle = this.mark(
        h('div', {
          attrs: { role: 'slider', tabindex: '0', 'aria-valuemin': '0', 'aria-valuemax': '100' },
          on: {
            pointerdown: (ev) => {
              const e = ev as PointerEvent;
              if (e.button !== 0) return;
              e.preventDefault();
              this._handle.setPointerCapture?.(e.pointerId);
              this._handle.focus();
              this._dragging = true;
              this.requestUpdate();
            },
            pointermove: (ev) => this._dragging && this._fromPointer(ev as PointerEvent),
            pointerup: stop,
            pointercancel: stop,
            keydown: (ev) => {
              const e = ev as KeyboardEvent;
              const next = compareKey(e.key, this._value, Number(this.prop('step')) || 1, this._layout);
              if (next === null) return;
              e.preventDefault();
              this._move(next);
            },
          },
        })
      );
      this._divider = this.mark(h('div', {}, [this._handle]));
      this._root.append(this._after, this._before, this._labelBefore, this._labelAfter, this._divider);
      this.slotTarget('after', this._after);
      this.slotTarget('before', this._before);
    }
    const root = this._root;
    this.own(root);
    const part = this.parts(p);
    const texts = this.texts('Compare', p.locale) as { label: string; before?: string; after?: string };
    const layout = this._layout;
    const vertical = layout === 'vertical';
    const value = this._value;
    const pos = `${value}%`;
    // glide to a new position (buttons, value, keys); none while dragging or following the pointer
    const motion = compareMotion(!this._dragging && this.prop('trigger') !== 'hover');
    const height = p.height;

    this.applyPart(root, part('root', COMPARE_ROOT, height == null || height === '' ? undefined : { height: typeof height === 'number' ? `${height}px` : String(height) }));
    this.applyPart(this._after, part('after', COMPARE_AFTER));
    this.applyPart(this._before, part('before', cx(COMPARE_BEFORE, motion), { clipPath: compareClip(value, layout) }));
    this.applyPart(this._divider, part('divider', cx(compareDividerClass(layout), motion), vertical ? { top: pos } : { left: pos }));
    this.applyPart(this._handle, part('handle', compareHandleClass(layout, this._dragging, !!p.handle)));
    setAttrs(this._handle, {
      'aria-label': compareName(texts.label, p.beforeLabel, p.afterLabel),
      'aria-orientation': layout,
      'aria-valuenow': String(Math.round(value)),
      'aria-valuetext': compareValueText(value, p.beforeLabel, p.afterLabel, texts),
    });
    const icons = p.handle ? layout : 'none';
    if (this._icons !== icons) {
      this._icons = icons;
      this._handle.replaceChildren(...(icons === 'none' ? [] : vertical ? [svgIcon(ChevronUp), svgIcon(ChevronDown)] : [svgIcon(ChevronLeft), svgIcon(ChevronRight)]));
    }

    const labels: [HTMLSpanElement, 'before' | 'after', unknown][] = [
      [this._labelBefore, 'before', p.beforeLabel],
      [this._labelAfter, 'after', p.afterLabel],
    ];
    for (const [el, side, text] of labels) {
      if (text == null || text === '') {
        el.hidden = true;
        continue;
      }
      el.hidden = false;
      this.applyPart(el, part('label', compareLabelClass(side, layout, compareLabelHidden(side, value))));
      el.textContent = String(text);
    }
  }
}

EuiCompare.define('eui-compare');
