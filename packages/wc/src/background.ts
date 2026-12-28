/*
 * <eui-background>: the Background component as a custom element.
 *   <eui-background variant="grid" fade="edges" class="block min-h-64 rounded-lg">
 *     <h2>Purchasing portal</h2>
 *   </eui-background>
 *   <eui-background variant="aurora" animated grain colors='["primary","purple"]'>...</eui-background>
 * A decorative background behind the children: a dot, grid, line, plus or wave pattern, stars, a
 * gradient, a glow from the top (spotlight), soft color spots (mesh) or slowly moving blurred spots (aurora). Plain CSS only: nothing is loaded, the layers
 * ignore the mouse and are hidden from screen readers, movement stops when the OS asks for reduced
 * motion, and colors that are not plain colors (url(), quotes, ...) are ignored.
 * Props: variant (dots | grid | lines | plus | waves | stars | gradient | spotlight | mesh | aurora), colors (JSON list: theme names,
 * preset names or CSS colors), size (pattern spacing px), opacity (0 to 1), fade (none | top | bottom |
 * edges | center), grain (true or a strength 0 to 1), animated, paused (holds the movement; bind it to a
 * visible pause button), scrim (a dark veil for light text: true or a strength 0 to 1), speed, angle.
 * The layers clip to the root's corners; the root does not clip. Hidden in forced colors and in print.
 * Parts: root, layer, paint, grain, scrim (data-slot="background", "background-layer", ...).
 * No events.
 */
import { backgroundLook } from '@klaveriuzent/essential-ui-core/recipes/background.js';
import { EuiElement } from './base.ts';
import type { ElementProps, PropDefs } from './base.ts';
import { h } from './dom.ts';

/** The grain / scrim prop from an attribute ('' / 'true' / '0.5') or a property (true / 0.5). */
function grainOf(v: unknown): boolean | number {
  if (typeof v === 'boolean' || typeof v === 'number') return v;
  if (typeof v !== 'string') return false;
  const t = v.trim();
  if (t === '' || t === 'true') return true;
  const n = Number(t);
  return Number.isFinite(n) ? n : false;
}

export class EuiBackground extends EuiElement {
  static override part = 'background';
  static override preset = 'Background';
  static override props = {
    variant: { type: 'string', default: 'dots', tsType: "'dots' | 'grid' | 'lines' | 'plus' | 'waves' | 'stars' | 'gradient' | 'spotlight' | 'mesh' | 'aurora'" },
    colors: { type: 'json', tsType: 'string[]' },
    size: { type: 'number' },
    opacity: { type: 'number' },
    fade: { type: 'string', default: 'none', tsType: "'none' | 'top' | 'bottom' | 'edges' | 'center'" },
    // a bare grain attribute (or "true") turns it on, grain="0.5" is a strength; read in render()
    grain: { type: 'string', tsType: 'boolean | number' },
    animated: { type: 'boolean', default: false },
    paused: { type: 'boolean', default: false },
    // like grain: a bare attribute turns it on, scrim="0.6" is a strength
    scrim: { type: 'string', tsType: 'boolean | number' },
    speed: { type: 'number' },
    angle: { type: 'number' },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts)
  declare variant: 'dots' | 'grid' | 'lines' | 'plus' | 'waves' | 'stars' | 'gradient' | 'spotlight' | 'mesh' | 'aurora';
  declare colors: string[] | undefined;
  declare size: number | undefined;
  declare opacity: number | undefined;
  declare fade: 'none' | 'top' | 'bottom' | 'edges' | 'center';
  declare grain: boolean | number | undefined; // an attribute value stays a string until grainOf()
  declare animated: boolean;
  declare paused: boolean;
  declare scrim: boolean | number | undefined; // an attribute value stays a string until grainOf()
  declare speed: number | undefined;
  declare angle: number | undefined;

  // Internal state, made on the first render
  declare _root: HTMLDivElement | undefined;
  declare _layer: HTMLDivElement;
  declare _paint: HTMLDivElement;
  declare _grain: HTMLDivElement;
  declare _scrim: HTMLDivElement;

  override render(p: ElementProps<typeof EuiBackground>): void {
    if (!this._root) {
      this._root = h('div');
      this._paint = this.mark(h('div'));
      this._layer = this.mark(h('div', { attrs: { 'aria-hidden': 'true' } }, [this._paint]));
      this._grain = this.mark(h('div', { attrs: { 'aria-hidden': 'true' } }));
      this._scrim = this.mark(h('div', { attrs: { 'aria-hidden': 'true' } }));
      this._root.append(this._layer);
      this.slotTarget('default', this._root);
    }
    const root = this._root;
    this.own(root);
    const part = this.parts(p);
    const look = backgroundLook({
      variant: p.variant,
      colors: Array.isArray(p.colors) ? p.colors.map(String) : undefined,
      size: p.size,
      opacity: p.opacity,
      fade: p.fade,
      grain: grainOf(p.grain),
      animated: p.animated,
      paused: p.paused,
      scrim: grainOf(p.scrim),
      speed: p.speed,
      angle: p.angle,
    });
    this.applyPart(root, part('root', look.root));
    this.applyPart(this._layer, part('layer', look.layer.className, look.layer.style));
    this.applyPart(this._paint, part('paint', look.paint.className, look.paint.style));
    if (root.firstChild !== this._layer) root.prepend(this._layer);
    if (look.grain) {
      this.applyPart(this._grain, part('grain', look.grain.className, look.grain.style));
      if (this._layer.nextSibling !== this._grain) this._layer.after(this._grain);
    } else this._grain.remove();
    if (look.scrim) {
      this.applyPart(this._scrim, part('scrim', look.scrim.className, look.scrim.style));
      const before = look.grain ? this._grain : this._layer;
      if (before.nextSibling !== this._scrim) before.after(this._scrim);
    } else this._scrim.remove();
  }
}

EuiBackground.define('eui-background');
