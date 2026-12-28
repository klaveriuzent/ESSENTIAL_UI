/*
 * <eui-tag> and <eui-checkable-tag>: the Tag component (and Tag.CheckableTag) as custom elements.
 *   <eui-tag color="success">Approved</eui-tag>
 *   <eui-tag color="#7c3aed" variant="solid" icon="star">Priority</eui-tag>
 *   <eui-tag closable>Office chairs</eui-tag>
 *   <eui-checkable-tag checked>Printer toner</eui-checkable-tag>
 *
 * <eui-tag>
 *   Props: color (preset name or any CSS color), variant, bordered, shape, icon (built-in icon name),
 *   closable, close-icon (built-in icon name), locale (JSON, { close, remove(text), removed(text) }).
 *   The × button is named "Remove <text>".
 *   Slots: default (the label), slot="icon", slot="close-icon".
 *   Parts: root, dot, icon, label, close (data-slot="tag", "tag-dot", "tag-icon", ...).
 *   Events: `close` (detail { event }), cancelable: call preventDefault() to keep the tag visible,
 *   like e.preventDefault() in React's onClose. Otherwise the tag hides, focus moves to the next (or previous)
 *   tag, never to the page body, and screen readers hear "<text> removed".
 *
 * <eui-checkable-tag>
 *   Props: checked, shape, icon (built-in icon name). Slots: default, slot="icon".
 *   Parts: root, icon (data-slot="tag-checkable", "tag-checkable-icon"). Preset key: 'Tag.CheckableTag'.
 *   role="checkbox" with aria-checked, focusable, toggles on click, Space and Enter.
 *   Events: `change` (detail { checked }: the new value), cancelable. When no listener cancels it the
 *   element takes the new value itself, so it also works in plain HTML pages; frameworks that bind
 *   `checked` keep it controlled as in React.
 */
import { TAG_PARTS, checkableTagLook, tagDotLook, tagLook } from '@klaveriuzent/essential-ui-core/recipes/tag.js';
import { X } from '@klaveriuzent/essential-ui-core/icons.js';
import { EuiElement } from './base.ts';
import type { CloseDetail, ElementProps, EventDefs, PropDefs } from './base.ts';
import { h, setAttrs, svgIcon } from './dom.ts';
import { icon as builtInIcon } from './icons.ts';
import tagTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Tag.js';
import { announce } from '@klaveriuzent/essential-ui-core/Button/a11y.js';
import { focusAfterRemove } from '@klaveriuzent/essential-ui-core/Tag/remove.js';

/** detail of the change event of a checkable tag: the checked state it asks for (cancelable) */
export interface CheckableTagChangeDetail {
  checked: boolean;
}

const SHAPE = "'default' | 'round'";

/**
 * Puts `kids` into `parent` in this order and takes out the parts of `all` that are not in `kids`.
 */
function order(parent: HTMLElement, kids: HTMLElement[], all: HTMLElement[]): void {
  for (const k of all) if (!kids.includes(k) && k.parentNode === parent) parent.removeChild(k);
  kids.forEach((k, i) => {
    if (parent.childNodes[i] !== k) parent.insertBefore(k, parent.childNodes[i] ?? null);
  });
}

export class EuiTag extends EuiElement {
  static override part = 'tag';
  static override preset = 'Tag';
  static override defaultTexts = { Tag: tagTexts };
  static override events = {
    close: "import('./base.js').CloseDetail<MouseEvent>",
  } satisfies EventDefs;
  static override props = {
    color: { type: 'string', default: 'default' },
    variant: { type: 'string', tsType: "'filled' | 'outlined' | 'solid' | 'dot'" },
    bordered: { type: 'boolean' },
    shape: { type: 'string', default: 'default', tsType: SHAPE },
    icon: { type: 'string' },
    closable: { type: 'boolean', default: false },
    closeIcon: { type: 'string', attribute: 'close-icon' },
    locale: { type: 'json', tsType: '{ close?: string; remove?: (tag: string) => string; removed?: (tag: string) => string }' },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts)
  declare color: string;
  declare variant: 'filled' | 'outlined' | 'solid' | 'dot' | undefined;
  declare bordered: boolean | undefined;
  declare shape: 'default' | 'round';
  declare icon: string | undefined;
  declare closable: boolean;
  declare closeIcon: string | undefined;
  declare locale: { close?: string; remove?: (tag: string) => string; removed?: (tag: string) => string } | undefined;

  // Internal state
  /** set once the tag was closed: it renders nothing from then on */
  declare _closed: boolean | undefined;
  // made on the first render
  declare _root: HTMLSpanElement | undefined;
  declare _dot: HTMLSpanElement;
  declare _iconBox: HTMLSpanElement;
  declare _label: HTMLSpanElement;
  declare _close: HTMLButtonElement;
  /** the built-in icon drawn for `icon`, and its name */
  declare _builtIn: SVGSVGElement | null | undefined;
  declare _iconName: string | undefined;
  /** the close icon drawn, and its key ('' when slotted, 'X' for the default ×) */
  declare _closeSvg: SVGSVGElement | null | undefined;
  declare _closeKey: string | undefined;

  override render(p: ElementProps<typeof EuiTag>): void {
    if (this._closed) return;
    if (!this._root) {
      this._root = h('span');
      this._dot = h('span', { attrs: { 'aria-hidden': 'true' } });
      this._iconBox = h('span');
      this._label = h('span');
      this._close = h('button', { attrs: { type: 'button' }, on: { click: (e) => this._onClose(e) } });
      this.own(this._root);
      this.slotTarget('default', this._label);
      this.slotTarget('icon', this._iconBox);
      this.slotTarget('close-icon', this._close);
    }
    const part = this.parts(p);
    const look = tagLook({ color: p.color, variant: p.variant, bordered: p.bordered, shape: p.shape });
    this.applyPart(this._root, part('root', look.className, look.style));

    // icon: a built-in name, or slotted content
    if (this._iconName !== p.icon) {
      this._builtIn?.remove();
      this._builtIn = p.icon ? builtInIcon(p.icon) : null;
      if (this._builtIn) this._iconBox.prepend(this.mark(this._builtIn));
      this._iconName = p.icon;
    }
    // close icon: slotted content, else a built-in name, else ×
    const slottedClose = this.hasSlotted('close-icon');
    const closeKey = slottedClose ? '' : p.closeIcon || 'X';
    if (this._closeKey !== closeKey) {
      this._closeSvg?.remove();
      this._closeSvg = closeKey ? (closeKey === 'X' ? svgIcon(X) : (builtInIcon(closeKey) ?? svgIcon(X))) : null;
      if (this._closeSvg) this._close.prepend(this.mark(this._closeSvg));
      this._closeKey = closeKey;
    }

    const dot = look.variant === 'dot';
    const hasIcon = !!this._builtIn || this.hasSlotted('icon');
    const hasLabel = this.hasSlotted('default');
    const hasClose = !!(p.closable || p.closeIcon || slottedClose);
    const kids = [dot && this._dot, hasIcon && this._iconBox, hasLabel && this._label, hasClose && this._close].filter(Boolean) as HTMLElement[];
    order(this._root, kids, [this._dot, this._iconBox, this._label, this._close]);

    if (dot) {
      const d = tagDotLook(p.color);
      this.applyPart(this._dot, part('dot', d.className, d.style));
    }
    if (hasIcon) this.applyPart(this._iconBox, part('icon', TAG_PARTS.icon));
    if (hasLabel) this.applyPart(this._label, part('label', TAG_PARTS.label));
    if (hasClose) {
      this.applyPart(this._close, part('close', TAG_PARTS.close));
      const t = this.texts('Tag', p.locale);
      const text = this._text();
      // an own locale with only `close` (a JSON attribute cannot hold functions) still names the tag: "Tutup A"
      const label = !text ? t.close : p.locale?.close && !p.locale.remove ? `${t.close} ${text}` : t.remove(text);
      setAttrs(this._close, { type: 'button', 'aria-label': label });
    }
  }

  _onClose(e: MouseEvent): void {
    e.stopPropagation();
    if (!this.emit('close', { event: e } satisfies CloseDetail<MouseEvent>, { cancelable: true })) return;
    const text = this._text();
    // before the tag goes: focus to the next / previous tag (never lost to the page), then say what went
    focusAfterRemove(this);
    if (text) announce(this.texts('Tag', this.prop('locale') as Record<string, unknown> | undefined).removed(text), this);
    this._closed = true;
    this.drop(this._root);
  }

  /** The tag's label text, for the close button's name. */
  _text(): string {
    return this.slotted('default')
      .map((n) => n.textContent ?? '')
      .join('')
      .trim();
  }
}

export class EuiCheckableTag extends EuiElement {
  static override part = 'tag-checkable';
  static override preset = 'Tag.CheckableTag';
  static override events = {
    change: "import('./tag.js').CheckableTagChangeDetail",
  } satisfies EventDefs;
  static override props = {
    checked: { type: 'boolean', default: false },
    shape: { type: 'string', default: 'default', tsType: SHAPE },
    icon: { type: 'string' },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts)
  declare checked: boolean;
  declare shape: 'default' | 'round';
  declare icon: string | undefined;

  // Internal state, made on the first render
  declare _root: HTMLSpanElement | undefined;
  declare _iconBox: HTMLSpanElement;
  /** the built-in icon drawn for `icon`, and its name */
  declare _builtIn: SVGSVGElement | null | undefined;
  declare _iconName: string | undefined;

  override attributeChangedCallback(name: string, old?: string | null, next?: string | null): void {
    // a new checked attribute takes over from the state a click left (server-driven pages, Blazor)
    if (name === 'checked' && !this._internal && old !== next) delete this._own.checked;
    super.attributeChangedCallback(name);
  }

  override render(p: ElementProps<typeof EuiCheckableTag>): void {
    if (!this._root) {
      this._root = h('span', {
        attrs: { role: 'checkbox', tabindex: '0' },
        on: {
          click: () => this._toggle(),
          keydown: (e) => {
            const key = e.key;
            if (key === ' ' || key === 'Enter') {
              e.preventDefault();
              this._toggle();
            }
          },
        },
      });
      this._iconBox = h('span');
      this.own(this._root);
      this.slotTarget('default', this._root);
      this.slotTarget('icon', this._iconBox);
    }
    const part = this.parts(p);
    this.applyPart(this._root, part('root', checkableTagLook({ checked: p.checked, shape: p.shape })));
    setAttrs(this._root, { role: 'checkbox', tabindex: '0', 'aria-checked': p.checked ? 'true' : 'false' });

    if (this._iconName !== p.icon) {
      this._builtIn?.remove();
      this._builtIn = p.icon ? builtInIcon(p.icon) : null;
      if (this._builtIn) this._iconBox.prepend(this.mark(this._builtIn));
      this._iconName = p.icon;
    }
    const hasIcon = !!this._builtIn || this.hasSlotted('icon');
    if (hasIcon) {
      this.mark(this._iconBox);
      if (this._root.firstChild !== this._iconBox) this._root.insertBefore(this._iconBox, this._root.firstChild);
      this.applyPart(this._iconBox, part('icon', TAG_PARTS.icon));
    } else if (this._iconBox.parentNode) this._iconBox.remove();
  }

  _toggle(): void {
    const checked = !this.prop('checked');
    // set through the generated accessor
    if (this.emit('change', { checked } satisfies CheckableTagChangeDetail, { cancelable: true })) this.checked = checked;
  }

  /**
   * Moves focus to the tag.
   */
  override focus(options?: FocusOptions): void {
    this._root?.focus(options);
  }
}

EuiTag.define('eui-tag');
EuiCheckableTag.define('eui-checkable-tag');
