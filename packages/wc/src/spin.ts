/*
 * <eui-spin>: the Spin component as a custom element.
 *   <eui-spin></eui-spin>                                  a spinner on its own
 *   <eui-spin spinning tip="Loading orders"><eui-table ...></eui-table></eui-spin>   covers its content
 *   <eui-spin fullscreen tip="Saving"></eui-spin>           a dark layer over the whole page
 *
 * Props: spinning (default true), size ('small' | 'default' | 'large'), tip (text below the indicator,
 * shown when wrapping content or fullscreen), delay (ms to wait before showing, so quick loads never
 * flash it), fullscreen, locale (JSON, { loading }: the screen reader name when there is no tip text).
 * Slots: default (the content to cover), slot="indicator" (a custom indicator), slot="tip".
 * Parts: root, indicator, tip, mask (the layer over wrapped content), container (the wrapped content)
 * (data-slot="spin", "spin-indicator", ...). With nothing to wrap, the root is there only while
 * spinning; the fullscreen layer renders into <body>.
 * Screen readers: a role="status" live region (sr-only) gets the tip or "Loading" a moment after the
 * spinner shows; the visible spinner is aria-hidden. Wrapped content is inert while covered, and the
 * fullscreen layer makes the rest of the page inert, giving focus back when it goes.
 */
import { SPIN_PARTS, SPIN_RING, spinLook } from '@klaveriuzent/essential-ui-core/recipes/spin.js';
import { blockPage } from '@klaveriuzent/essential-ui-core/Spin/blockPage.js';
import { themeVars } from '@klaveriuzent/essential-ui-core/theme.js';
import spinTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Spin.js';
import { EuiElement } from './base.ts';
import type { ElementProps, PropDefs } from './base.ts';
import type { EuiOwned } from './config.ts';
import { h, setAttrs, svgIcon } from './dom.ts';
import { place } from './portal.ts';

export class EuiSpin extends EuiElement {
  static override part = 'spin';
  static override preset = 'Spin';
  static override defaultTexts = { Spin: spinTexts };
  static override props = {
    spinning: { type: 'boolean', default: true },
    size: { type: 'string', default: 'default', tsType: "'small' | 'default' | 'large'" },
    tip: { type: 'string' },
    delay: { type: 'number' },
    fullscreen: { type: 'boolean', default: false },
    locale: { type: 'json', tsType: '{ loading?: string }' },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts)
  declare spinning: boolean;
  declare size: 'small' | 'default' | 'large';
  declare tip: string | undefined;
  declare delay: number | undefined;
  declare fullscreen: boolean;
  declare locale: { loading?: string } | undefined;

  // Internal state
  /** shown: spinning, and the delay has passed */
  declare _shown: boolean | undefined;
  /** the spinning value the delay timer runs for */
  declare _was: boolean | undefined;
  declare _timer: ReturnType<typeof setTimeout> | undefined;
  /** the status text goes in a moment after the spinner shows, so it is announced once */
  declare _say: boolean | undefined;
  declare _sayTimer: ReturnType<typeof setTimeout> | undefined;
  /** undoes the inert page while the fullscreen layer shows */
  declare _unblock: (() => void) | undefined;
  // made on the first render
  declare _root: HTMLDivElement | undefined;
  declare _mask: HTMLDivElement;
  declare _container: HTMLDivElement;
  declare _status: HTMLSpanElement;
  declare _box: HTMLDivElement;
  declare _ring: SVGSVGElement;
  declare _indicator: HTMLSpanElement;
  declare _tip: HTMLDivElement;
  declare _tipText: Text;

  override render(p: ElementProps<typeof EuiSpin>): void {
    if (!this._root) {
      this._root = h('div');
      this._mask = h('div');
      this._container = h('div');
      this._status = h('span', { className: SPIN_PARTS.status, attrs: { role: 'status' } });
      this._box = h('div', { attrs: { 'aria-hidden': 'true' } });
      this._ring = svgIcon(SPIN_RING);
      this._indicator = h('span');
      this._tip = h('div');
      this._tipText = document.createTextNode('');
      for (const n of [this._mask, this._container, this._status, this._box, this._ring, this._indicator, this._tip, this._tipText]) this.mark(n);
      this.slotTarget('default', this._container);
      this.slotTarget('indicator', this._indicator);
      this.slotTarget('tip', this._tip);
    }
    this._delay(p);
    const shown = !!this._shown;
    this._announce(shown);
    const root = this._root;
    const part = this.parts(p);
    const nested = !p.fullscreen && this.hasSlotted('default');
    const look = spinLook({ size: p.size, light: !!p.fullscreen, shown });

    // the visible box: indicator (custom or the ring) and tip
    const custom = this.hasSlotted('indicator');
    const slottedTip = this.hasSlotted('tip');
    const hasTip = !!p.tip || slottedTip;
    if (custom) this.applyPart(this._indicator, part('indicator', look.indicator));
    else this.applyPart(this._ring, part('indicator', look.ring));
    if (hasTip) this.applyPart(this._tip, part('tip', look.tip));
    if (!slottedTip && p.tip) {
      if (this._tipText.data !== p.tip) this._tipText.data = p.tip;
      if (this._tipText.parentNode !== this._tip) this._tip.prepend(this._tipText);
    } else this._tipText.remove();
    this._box.className = look.status;
    place(this._box, [custom ? this._indicator : this._ring, hasTip && this._tip], [this._indicator, this._ring, this._tip]);
    // the live region: empty at first, the text follows a moment later
    const label = p.tip || this.texts('Spin', p.locale).loading;
    setAttrs(this._status, { role: 'status', 'aria-label': shown ? label : null });
    const say = shown && this._say ? label : '';
    if (this._status.textContent !== say) this._status.textContent = say;
    const all = [this._mask, this._container, this._status, this._box];

    if (p.fullscreen) {
      // in <body>: a transformed / blurred ancestor would otherwise clip "fixed" to itself
      this.slotTarget('default', null);
      if (shown) {
        (root as EuiOwned).euiOwner = this;
        this.applyPart(root, part('root', SPIN_PARTS.fullscreen, themeVars(this.config.theme ?? {})));
        setAttrs(root, { 'aria-busy': null });
        place(root, [this._status, this._box], all);
        if (root.parentNode !== document.body) document.body.append(root);
        // the page behind the layer is inert while it shows
        this._unblock ??= blockPage(root);
      } else {
        root.remove();
        this._release();
      }
      return;
    }
    this._release();
    if (root.parentNode && root.parentNode !== this) root.remove();
    if (nested) {
      this.slotTarget('default', this._container);
      this.applyPart(root, part('root', SPIN_PARTS.nested));
      setAttrs(root, { 'aria-busy': shown ? 'true' : 'false' });
      if (shown) this.applyPart(this._mask, part('mask', SPIN_PARTS.mask));
      place(this._mask, [this._box], [this._box]);
      this.applyPart(this._container, part('container', look.container));
      // covered content is inert: Tab and Enter cannot reach it either
      setAttrs(this._container, { inert: shown });
      place(root, [this._status, shown && this._mask, this._container], all);
      this.own(root);
      return;
    }
    // a spinner on its own: there only while shown
    this.slotTarget('default', this._container);
    if (!shown) {
      this.drop(root);
      return;
    }
    this.applyPart(root, part('root', SPIN_PARTS.inline));
    setAttrs(root, { 'aria-busy': null });
    place(root, [this._status, this._box], all);
    this.own(root);
  }

  /** Works out _shown: spinning, after `delay` ms (a timer re-renders when it is up). */
  _delay(p: ElementProps<typeof EuiSpin>): void {
    const spinning = !!p.spinning;
    const wait = (p.delay ?? 0) > 0;
    if (!spinning) {
      clearTimeout(this._timer);
      this._timer = undefined;
      this._shown = false;
    } else if (!wait) {
      clearTimeout(this._timer);
      this._timer = undefined;
      this._shown = true;
    } else if (!this._was && !this._shown) {
      clearTimeout(this._timer);
      this._timer = setTimeout(() => {
        this._timer = undefined;
        this._shown = true;
        this.requestUpdate();
      }, p.delay);
    }
    this._was = spinning;
  }

  /** Works out _say: true a moment after the spinner shows (a timer re-renders when it is up). */
  _announce(shown: boolean): void {
    if (!shown) {
      clearTimeout(this._sayTimer);
      this._sayTimer = undefined;
      this._say = false;
    } else if (!this._say && !this._sayTimer) {
      this._sayTimer = setTimeout(() => {
        this._sayTimer = undefined;
        this._say = true;
        this.requestUpdate();
      }, 100);
    }
  }

  /** Gives the page back after the fullscreen layer (and focus to where it was). */
  _release(): void {
    const undo = this._unblock;
    this._unblock = undefined;
    undo?.();
  }

  override disconnected(): void {
    clearTimeout(this._timer);
    this._timer = undefined;
    clearTimeout(this._sayTimer);
    this._sayTimer = undefined;
    this._say = false;
    this._was = false;
    this._shown = false;
    this._release();
    // the fullscreen layer lives in <body>
    if (this._root && this._root.parentNode && this._root.parentNode !== this) this._root.remove();
  }
}

EuiSpin.define('eui-spin');
