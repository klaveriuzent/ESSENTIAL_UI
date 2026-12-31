/*
 * <eui-ribbon>: Badge.Ribbon as a custom element.
 *   <eui-ribbon text="New" color="success"><eui-card title="Purchase portal">...</eui-card></eui-ribbon>
 *   <eui-ribbon placement="start"><span slot="text">v0.6.0</span><div>...</div></eui-ribbon>
 * A label on the top corner of what it wraps (usually a card), sticking out past its edge with a folded
 * corner under it. The text may also be content with slot="text".
 * Props: text, color (theme or preset name, or a plain CSS color; default primary), placement (start | end).
 * Parts: root, ribbon, text, corner (data-slot="ribbon", "ribbon-ribbon", ...).
 * No events.
 */
import { RIBBON_ROOT, RIBBON_TEXT, ribbonLook } from '@klaveriuzent/essential-ui-core/recipes/ribbon.js';
import type { RibbonPlacement } from '@klaveriuzent/essential-ui-core/recipes/ribbon.js';
import { EuiElement } from './base.ts';
import type { ElementProps, PropDefs } from './base.ts';
import { h } from './dom.ts';

export class EuiRibbon extends EuiElement {
  static override part = 'ribbon';
  static override preset = 'Ribbon';
  static override props = {
    text: { type: 'string' },
    color: { type: 'string', default: 'primary' },
    placement: { type: 'string', default: 'end', tsType: "'start' | 'end'" },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts)
  declare text: string | undefined;
  declare color: string;
  declare placement: 'start' | 'end';

  declare _root: HTMLDivElement | undefined;
  declare _content: HTMLDivElement;
  declare _ribbon: HTMLDivElement;
  declare _text: HTMLSpanElement;
  declare _textNode: HTMLSpanElement;
  declare _corner: HTMLSpanElement;

  override render(p: ElementProps<typeof EuiRibbon>): void {
    if (!this._root) {
      this._root = h('div');
      this._content = this.mark(h('div'));
      this._text = this.mark(h('span'));
      this._textNode = this.mark(h('span'));
      this._corner = this.mark(h('span', { attrs: { 'aria-hidden': 'true' } }));
      this._ribbon = this.mark(h('div', {}, [this._text, this._corner]));
      this._root.append(this._content, this._ribbon);
      this.slotTarget('default', this._content);
      this.slotTarget('text', this._text);
    }
    const root = this._root;
    this.own(root);
    const part = this.parts(p);
    const placement: RibbonPlacement = p.placement === 'start' ? 'start' : 'end';
    const look = ribbonLook({ color: p.color, placement });
    this.applyPart(root, part('root', RIBBON_ROOT));
    this.applyPart(this._ribbon, part('ribbon', look.ribbon, look.style));
    this.applyPart(this._text, part('text', RIBBON_TEXT));
    this.applyPart(this._corner, part('corner', look.corner, look.cornerStyle));
    // slot="text" content wins over the text prop
    if (!this.hasSlotted('text')) {
      this._textNode.textContent = p.text == null ? '' : String(p.text);
      if (this._textNode.parentNode !== this._text) this._text.append(this._textNode);
      if (p.text) this._text.title = String(p.text);
      else this._text.removeAttribute('title');
    } else {
      this._textNode.remove();
      this._text.removeAttribute('title');
    }
  }
}

EuiRibbon.define('eui-ribbon');
