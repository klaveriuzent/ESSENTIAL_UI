/*
 * <eui-anchor>: the Anchor component as a custom element.
 *   <eui-anchor affix-top="64" items='[{"href":"#vendor","title":"Vendor"},{"href":"#items","title":"Items","children":[{"href":"#tax","title":"Tax"}]}]'></eui-anchor>
 * Links to the sections of a long page: the section in view is marked while the page scrolls, and a
 * click scrolls to its section.
 * Props: items (JSON: { href, title, key?, children? }[]), direction (vertical | horizontal), affix
 * (default true), affix-top (offsetTop in React: that name is a built-in DOM property), target-offset, bounds, container (CSS selector of the scroll area; default
 * the page), replace, update-hash (default true; turn off for apps whose router uses the hash; on, the section in
 * the address is scrolled to on load and after Back / Forward), locale.
 * After a click, focus moves to the section. Nothing shows when there are no links.
 * Parts: root, list, item, link (data-slot="anchor", "anchor-list", ...).
 * Events: change ({ activeHref }), navigate ({ href, title }; cancelable: preventDefault() stops the scroll).
 */
import {
  activeAnchor,
  anchorId,
  anchorTarget,
  flatAnchors,
  focusAnchorTarget,
  hashAnchor,
  revealInRow,
  rowEdgeMask,
  scrollToAnchor,
  setRowMask,
  warnMissingAnchor,
  writeHash,
} from '@klaveriuzent/essential-ui-core/Anchor/anchor.js';
import type { AnchorContainer } from '@klaveriuzent/essential-ui-core/Anchor/anchor.js';
import { ANCHOR_ITEM, anchorIndent, anchorLinkClass, anchorListClass, anchorRootClass, anchorRootStyle } from '@klaveriuzent/essential-ui-core/recipes/anchor.js';
import type { AnchorDirection } from '@klaveriuzent/essential-ui-core/recipes/anchor.js';
import { EuiElement } from './base.ts';
import type { ElementProps, EventDefs, PropDefs } from './base.ts';
import { h, setAttrs } from './dom.ts';
import anchorTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Anchor.js';

/** One link of <eui-anchor items>. */
export interface AnchorItem {
  key?: string;
  href: string;
  title: string;
  children?: AnchorItem[];
}
/** detail of the change event */
export interface AnchorChangeDetail {
  activeHref: string;
}
/** detail of the navigate event */
export interface AnchorNavigateDetail {
  href: string;
  title: string;
}

export class EuiAnchor extends EuiElement {
  static override part = 'anchor';
  static override preset = 'Anchor';
  static override defaultTexts = { Anchor: anchorTexts };
  static override events = {
    change: "import('./anchor.js').AnchorChangeDetail",
    navigate: "import('./anchor.js').AnchorNavigateDetail",
  } satisfies EventDefs;
  static override props = {
    items: { type: 'json', tsType: "import('./anchor.js').AnchorItem[]" },
    direction: { type: 'string', default: 'vertical', tsType: "'vertical' | 'horizontal'" },
    affix: { type: 'boolean', default: true },
    // offsetTop is a built-in (read-only) DOM property of every element, so here it is affix-top
    affixTop: { type: 'number', attribute: 'affix-top' },
    targetOffset: { type: 'number', attribute: 'target-offset' },
    bounds: { type: 'number' },
    container: { type: 'string' },
    replace: { type: 'boolean', default: false },
    updateHash: { type: 'boolean', attribute: 'update-hash', default: true },
    locale: { type: 'json', tsType: 'Record<string, unknown>' },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts)
  declare items: AnchorItem[] | undefined;
  declare direction: 'vertical' | 'horizontal';
  declare affix: boolean;
  declare affixTop: number | undefined;
  declare targetOffset: number | undefined;
  declare bounds: number | undefined;
  declare container: string | undefined;
  declare replace: boolean;
  declare updateHash: boolean;
  declare locale: Record<string, unknown> | undefined;

  // Internal state
  declare _root: HTMLElement | undefined;
  declare _links: { href: string; depth: number; a: HTMLAnchorElement }[];
  declare _shape: string | undefined;
  declare _found: string;
  declare _reported: string;
  declare _locked: string | null;
  declare _unlock: ReturnType<typeof setTimeout> | undefined;
  declare _frame: number;
  declare _area: AnchorContainer | null;
  declare _onScroll: () => void;
  declare _schedule: () => void;
  declare _row: HTMLUListElement | null;
  declare _onRow: () => void;
  declare _onHistory: () => void;
  declare _hashFrame: number;
  declare _loaded: boolean;

  override connected(): void {
    this._found ??= '';
    this._reported ??= '';
    this._locked ??= null;
    this._frame ??= 0;
    this._schedule ??= () => {
      if (!this._frame) this._frame = requestAnimationFrame(() => this._measure());
    };
    this._onScroll ??= () => {
      if (this._locked !== null) {
        clearTimeout(this._unlock);
        // a short pause after the last scroll event: the smooth scroll is over
        this._unlock = setTimeout(() => {
          this._locked = null;
          this._measure();
        }, 120);
      }
      this._schedule();
    };
    this._onRow ??= () => {
      if (this._row) setRowMask(this._row, rowEdgeMask(this._row));
    };
    this._hashFrame ??= 0;
    // popstate and hashchange can both come for one step back: one scroll
    this._onHistory ??= () => {
      if (!this._hashFrame) this._hashFrame = requestAnimationFrame(() => this._toHash());
    };
    window.addEventListener('resize', this._schedule);
    window.addEventListener('resize', this._onRow);
    window.addEventListener('popstate', this._onHistory);
    window.addEventListener('hashchange', this._onHistory);
    this._bind();
    // the section in the address bar on page load (once)
    if (!this._loaded) {
      this._loaded = true;
      if (window.location.hash) this._hashFrame = requestAnimationFrame(() => this._toHash('auto'));
    }
  }

  override disconnected(): void {
    this._unbind();
    window.removeEventListener('resize', this._schedule);
    window.removeEventListener('resize', this._onRow);
    window.removeEventListener('popstate', this._onHistory);
    window.removeEventListener('hashchange', this._onHistory);
    clearTimeout(this._unlock);
    if (this._frame) cancelAnimationFrame(this._frame);
    if (this._hashFrame) cancelAnimationFrame(this._hashFrame);
    this._frame = 0;
    this._hashFrame = 0;
  }

  /** Scrolls to the section the address bar names (when it is one of the links). */
  _toHash(behavior?: ScrollBehavior): void {
    this._hashFrame = 0;
    if (!this.isConnected || this.prop('updateHash') === false) return;
    const href = hashAnchor(this._hrefs, window.location.hash);
    const target = href ? anchorTarget(href) : null;
    if (!target) return;
    this._lockOn(href);
    scrollToAnchor(this._areaOf(), target, this._offset, behavior);
  }

  /** Marks a link while its smooth scroll runs. */
  _lockOn(href: string): void {
    this._locked = href;
    this._found = href;
    this.requestUpdate();
    clearTimeout(this._unlock);
    this._unlock = setTimeout(() => {
      this._locked = null;
    }, 1000);
  }

  /** The scroll area: the element the container selector finds, or the page. */
  _areaOf(): AnchorContainer {
    const sel = this.prop('container');
    if (typeof sel === 'string' && sel.trim()) {
      try {
        const el = document.querySelector(sel);
        if (el instanceof HTMLElement) return el;
      } catch {
        // not a valid selector: the page
      }
    }
    return window;
  }

  _bind(): void {
    const area = this._areaOf();
    if (area === this._area) return;
    this._unbind();
    this._area = area;
    area.addEventListener('scroll', this._onScroll, { passive: true });
    this._schedule();
  }

  _unbind(): void {
    this._area?.removeEventListener('scroll', this._onScroll);
    this._area = null;
  }

  get _hrefs(): string[] {
    return flatAnchors<string>(this.prop('items') as AnchorItem[] | undefined).map((x) => x.item.href);
  }

  get _offset(): number {
    const t = Number(this.prop('targetOffset'));
    const o = Number(this.prop('affixTop'));
    return Number.isFinite(t) ? t : Number.isFinite(o) ? o : 0;
  }

  _measure(): void {
    this._frame = 0;
    if (this._locked !== null || !this.isConnected) return;
    const b = Number(this.prop('bounds'));
    const found = activeAnchor(this._hrefs, { container: this._areaOf(), offset: this._offset, bounds: Number.isFinite(b) ? b : 5 });
    if (found !== this._found) {
      this._found = found;
      this.requestUpdate();
    }
  }

  _go(e: MouseEvent, item: AnchorItem): void {
    const go = this.emit('navigate', { href: item.href, title: String(item.title ?? '') } satisfies AnchorNavigateDetail, { cancelable: true });
    if (!go || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      if (!go) e.preventDefault();
      return;
    }
    const id = anchorId(item.href);
    const target = id === null ? null : document.getElementById(id);
    if (id !== null && !target) warnMissingAnchor(item.href);
    if (!target) return;
    e.preventDefault();
    this._lockOn(item.href);
    scrollToAnchor(this._areaOf(), target, this._offset);
    if (this.prop('updateHash') !== false) writeHash(item.href, this.prop('replace') === true);
    focusAnchorTarget(target);
  }

  override render(p: ElementProps<typeof EuiAnchor>): void {
    if (!this._root) {
      this._root = h('nav');
      this._links = [];
      this._found ??= '';
      this._reported ??= '';
    }
    const root = this._root;
    this.own(root);
    if (this.isConnected) this._bind();
    const part = this.parts(p);
    const texts = this.texts('Anchor', p.locale) as { label: string };
    const direction: AnchorDirection = p.direction === 'horizontal' ? 'horizontal' : 'vertical';
    const horizontal = direction === 'horizontal';
    const affix = p.affix !== false;
    const top = Number(p.affixTop);
    this.applyPart(root, part('root', anchorRootClass({ affix }), anchorRootStyle({ affix, direction, top: Number.isFinite(top) ? top : 0 })));
    const items = Array.isArray(p.items) ? p.items : [];
    // no links: nothing to show (an empty navigation landmark would still be announced)
    setAttrs(root, { 'aria-label': texts.label, hidden: flatAnchors(items).length ? null : '' });

    const active = this._found;

    // the list is built again only when the links change; scrolling just moves the mark
    const shape = JSON.stringify([items, direction, p.classNames, p.styles]);
    if (shape !== this._shape) {
      this._shape = shape;
      this._links = [];
      const build = (links: AnchorItem[], depth: number): HTMLUListElement => {
        const ul = h('ul') as HTMLUListElement;
        this.applyPart(ul, part('list', anchorListClass({ direction, nested: depth > 0 })));
        for (const item of links) {
          if (!item || typeof item.href !== 'string') continue;
          const li = h('li');
          this.applyPart(li, part('item', ANCHOR_ITEM));
          const text = String(item.title ?? item.href);
          const a = h('a', { attrs: { href: item.href, title: horizontal ? text : null }, on: { click: (e) => this._go(e as MouseEvent, item) } }, [text]) as HTMLAnchorElement;
          this._links.push({ href: item.href, depth, a });
          li.append(a);
          if (!horizontal && Array.isArray(item.children) && item.children.length && depth < 10) li.append(build(item.children, depth + 1));
          ul.append(li);
        }
        return ul;
      };
      this._row?.removeEventListener('scroll', this._onRow);
      const row = build(items, 0);
      root.replaceChildren(row);
      this._row = horizontal ? row : null;
      this._row?.addEventListener('scroll', this._onRow, { passive: true });
      this._schedule?.();
    }
    for (const { href, depth, a } of this._links) {
      const on = href === active;
      this.applyPart(a, part('link', anchorLinkClass({ direction, active: on }), horizontal ? undefined : { paddingLeft: anchorIndent(depth) }));
      setAttrs(a, { 'aria-current': on ? 'location' : null });
    }

    // horizontal row: fade the edges where more links hide, keep the marked link in view (the row only)
    if (this._row) {
      this._onRow?.();
      const on = this._links.find((l) => l.href === active);
      if (on) revealInRow(this._row, on.a);
    }

    if (active !== this._reported) {
      this._reported = active;
      this.emit('change', { activeHref: active } satisfies AnchorChangeDetail);
    }
  }
}

EuiAnchor.define('eui-anchor');
