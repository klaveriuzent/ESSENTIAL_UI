/*
 * <eui-empty>: the Empty component as a custom element ("no data yet", optionally with an action).
 *   <eui-empty></eui-empty>
 *   <eui-empty image="simple" description="No purchase requests"></eui-empty>
 *   <eui-empty description="No vendors yet"><eui-button type="primary">Add vendor</eui-button></eui-empty>
 *
 * Props: image ('default' | 'simple' (small, for tight places) | an image URL | false / null: no
 * picture), image-style (JSON style of the picture box), description (text; false hides it; default
 * from the locale: 'No data'), locale (JSON, { description }).
 * Slots: default (the footer, e.g. a button), slot="image" (any picture), slot="description".
 * Parts: root, image, description, footer (data-slot="empty", "empty-image", ...).
 */
import { EMPTY_IMAGES, emptyLook } from '@klaveriuzent/essential-ui-core/recipes/empty.js';
import { Inbox } from '@klaveriuzent/essential-ui-core/icons.js';
import emptyTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Empty.js';
import { EuiElement } from './base.ts';
import type { ElementProps, PropDefs } from './base.ts';
import { h, svgIcon } from './dom.ts';
import type { StyleMap } from './dom.ts';
import { place } from './portal.ts';

/**
 * The built-in picture of a preset ('default' or 'simple'): the Inbox icon in a soft grey tile.
 * Also used by other elements for their empty state.
 */
export function emptyImage(preset: 'default' | 'simple' = 'default'): HTMLSpanElement {
  const look = EMPTY_IMAGES[preset] ?? EMPTY_IMAGES.default;
  return h('span', { className: look.tile, attrs: { 'aria-hidden': 'true' } }, [svgIcon(Inbox, { className: look.icon, strokeWidth: look.strokeWidth })]);
}

export class EuiEmpty extends EuiElement {
  static override part = 'empty';
  static override preset = 'Empty';
  static override defaultTexts = { Empty: emptyTexts };
  static override props = {
    image: { type: 'json', default: 'default', tsType: 'string | false | null' },
    imageStyle: { type: 'json', attribute: 'image-style', tsType: 'Record<string, string | number>' },
    description: { type: 'json', tsType: 'string | false' },
    locale: { type: 'json', tsType: '{ description?: string }' },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts)
  declare image: string | false | null;
  declare imageStyle: Record<string, string | number> | undefined;
  declare description: string | false | undefined;
  declare locale: { description?: string } | undefined;

  // Internal state, made on the first render
  declare _root: HTMLDivElement | undefined;
  declare _image: HTMLDivElement;
  declare _description: HTMLDivElement;
  declare _footer: HTMLDivElement;
  declare _descText: Text;
  /** the picture drawn, and what it was drawn for */
  declare _picture: Element | null | undefined;
  declare _pictureKey: string | undefined;

  override render(p: ElementProps<typeof EuiEmpty>): void {
    if (!this._root) {
      this._root = h('div');
      this._image = h('div');
      this._description = h('div');
      this._footer = h('div');
      this._descText = document.createTextNode('');
      for (const n of [this._image, this._description, this._footer, this._descText]) this.mark(n);
      this.own(this._root);
      this.slotTarget('default', this._footer);
      this.slotTarget('image', this._image);
      this.slotTarget('description', this._description);
    }
    const part = this.parts(p);
    const slottedImage = this.hasSlotted('image');
    const image = p.image === false || p.image === null || p.image === 'false' || p.image === '' ? null : String(p.image ?? 'default');
    const simple = !slottedImage && image === 'simple';
    const look = emptyLook(simple);
    this.applyPart(this._root, part('root', look.root));

    // picture: slot="image", a preset, or an image URL
    const key = slottedImage ? '' : (image ?? '');
    if (this._pictureKey !== key) {
      this._picture?.remove();
      this._picture = !key ? null : key === 'default' || key === 'simple' ? emptyImage(key) : h('img', { attrs: { src: key, alt: '' } });
      if (this._picture) this._image.prepend(this.mark(this._picture));
      this._pictureKey = key;
    }
    if (this._picture?.localName === 'img') this._picture.setAttribute('class', look.img);
    const hasImage = slottedImage || !!this._picture;
    if (hasImage) this.applyPart(this._image, part('image', look.image, p.imageStyle as StyleMap | undefined));

    // description: slot="description", the prop, or the locale's text; false hides it
    const slottedDesc = this.hasSlotted('description');
    const text = p.description === undefined ? this.texts('Empty', p.locale).description : p.description;
    const hasDesc = slottedDesc || (text !== false && text !== 'false' && text !== null);
    if (hasDesc) {
      this.applyPart(this._description, part('description', look.description));
      if (!slottedDesc) {
        const value = String(text ?? '');
        if (this._descText.data !== value) this._descText.data = value;
        if (this._descText.parentNode !== this._description) this._description.prepend(this._descText);
      } else this._descText.remove();
    }

    const hasFooter = this.hasSlotted('default');
    if (hasFooter) this.applyPart(this._footer, part('footer', look.footer));
    place(this._root, [hasImage && this._image, hasDesc && this._description, hasFooter && this._footer], [this._image, this._description, this._footer]);
  }
}

EuiEmpty.define('eui-empty');
