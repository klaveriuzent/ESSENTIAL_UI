/*
 * <eui-breadcrumb>: the Breadcrumb component as a custom element (where the page sits in the app).
 *   <eui-breadcrumb items='[{"title":"Home","href":"/","icon":"house"},{"title":"Purchasing","href":"/purchasing"},{"title":"PR-2026-0012"}]'></eui-breadcrumb>
 *   <eui-breadcrumb separator="/" items='[{"title":"Vendors","path":"vendors"},{"title":"PT Sinar Kirana","path":"42"}]'></eui-breadcrumb>
 *
 * Props (same names as React): items (JSON: { title, href, path (joined with the paths before it into
 * "#/a/b"), icon (built-in icon name), menu (Dropdown menu entries, or { items }: the title opens a
 * menu of sibling pages), separator (this item's divider), key, className }[]), separator (text;
 * default a small chevron), locale (JSON, { label }: the nav's accessible name). As properties only:
 * itemRender(item, params, items, paths) -> Node (draw an item yourself, e.g. a router link) and params.
 *
 * Events:
 *   navigate  { href, index, key, title }: a link was clicked (not with a modifier key or another
 *             button). Cancelable: preventDefault() keeps the browser from following the link, so a
 *             router can take over (router.push(e.detail.href)).
 *   select    { index, key, keyPath }: an entry of an item's menu was picked.
 *
 * The trail is a <nav aria-label="Breadcrumb"> with an ordered list; the last item is the current
 * page (aria-current="page", not a link); separators are hidden from screen readers.
 * Parts (data-slot="breadcrumb-<part>", classNames / styles keys): root, list, item, link, current,
 * text, separator.
 */
import { BREADCRUMB_PARTS, breadcrumbHrefs, breadcrumbMenuClass } from '@klaveriuzent/essential-ui-core/recipes/breadcrumb.js';
import { ChevronDown, ChevronRight } from '@klaveriuzent/essential-ui-core/icons.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import breadcrumbTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Breadcrumb.js';
import { EuiElement } from './base.ts';
import type { ElementProps, EventDefs, PropDefs } from './base.ts';
import { h, setAttrs, svgIcon } from './dom.ts';
import { icon as builtInIcon } from './icons.ts';

/** One item of <eui-breadcrumb items>. */
export interface BreadcrumbItem {
  key?: string | number;
  /** text (a DOM node, from JavaScript) */
  title?: string | Node;
  /** link URL */
  href?: string;
  /** path segment; joined with the paths before it into "#/a/b" when there is no href */
  path?: string;
  /** a built-in icon name before the title */
  icon?: string;
  /** a menu of sibling pages: Dropdown menu entries (see <eui-dropdown>), or { items } */
  menu?: unknown[] | { items?: unknown[] };
  /** this item's divider (text) */
  separator?: string;
  /** extra class of this item's <li> */
  className?: string;
}

/** detail of the navigate event */
export interface BreadcrumbNavigateDetail {
  href: string;
  index: number;
  key: string | number | undefined;
  title: string;
}

/** detail of the select event */
export interface BreadcrumbSelectDetail {
  /** the breadcrumb item whose menu was used */
  index: number;
  key: string | number;
  keyPath: (string | number)[];
}

export class EuiBreadcrumb extends EuiElement {
  static override part = 'breadcrumb';
  static override preset = 'Breadcrumb';
  static override defaultTexts = { Breadcrumb: breadcrumbTexts };
  static override events = {
    navigate: "import('./breadcrumb.js').BreadcrumbNavigateDetail",
    select: "import('./breadcrumb.js').BreadcrumbSelectDetail",
  } satisfies EventDefs;
  static override props = {
    items: { type: 'json', tsType: "import('./breadcrumb.js').BreadcrumbItem[]" },
    separator: { type: 'string' },
    itemRender: { type: 'json', attribute: false, tsType: "(item: import('./breadcrumb.js').BreadcrumbItem, params: Record<string, unknown>, items: import('./breadcrumb.js').BreadcrumbItem[], paths: string[]) => Node" },
    params: { type: 'json', attribute: false, tsType: 'Record<string, unknown>' },
    locale: { type: 'json', tsType: '{ label?: string }' },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts)
  declare items: BreadcrumbItem[] | undefined;
  declare separator: string | undefined;
  declare itemRender: ((item: BreadcrumbItem, params: Record<string, unknown>, items: BreadcrumbItem[], paths: string[]) => Node) | undefined;
  declare params: Record<string, unknown> | undefined;
  declare locale: { label?: string } | undefined;

  // Internal state, made on the first render
  declare _nav: HTMLElement | undefined;
  declare _list: HTMLOListElement;

  override render(p: ElementProps<typeof EuiBreadcrumb>): void {
    if (!this._nav) {
      this._list = h('ol');
      this._nav = h('nav', {}, [this._list]);
      this.mark(this._list);
      this.own(this._nav);
    }
    const part = this.parts(p);
    const t = this.texts('Breadcrumb', p.locale);
    this.applyPart(this._nav, part('root', BREADCRUMB_PARTS.root));
    setAttrs(this._nav, { 'aria-label': t.label });
    this.applyPart(this._list, part('list', BREADCRUMB_PARTS.list));

    const items = Array.isArray(p.items) ? p.items.filter((i): i is BreadcrumbItem => !!i && typeof i === 'object') : [];
    const { hrefs, paths } = breadcrumbHrefs(items);
    const kids: Node[] = [];
    items.forEach((item, i) => {
      const last = i === items.length - 1;
      const href = hrefs[i];
      const content = (): Node[] => {
        const out: Node[] = [];
        const shown = item.icon ? builtInIcon(item.icon) : null;
        if (shown) out.push(shown);
        if (item.title !== undefined && item.title !== null) out.push(typeof item.title === 'string' || typeof item.title === 'number' ? document.createTextNode(String(item.title)) : item.title);
        return out;
      };

      let node: Node;
      if (typeof p.itemRender === 'function') {
        node = p.itemRender(item, p.params ?? {}, items, paths[i] ?? []) ?? document.createTextNode('');
      } else if (item.menu) {
        node = this._menu(item, i, last, content(), part);
      } else if (last) {
        node = h('span', { attrs: { 'aria-current': 'page' } }, content());
        this.applyPart(node as HTMLElement, part('current', BREADCRUMB_PARTS.current));
      } else if (href) {
        node = h('a', { attrs: { href }, on: { click: (e) => this._navigate(e, href, item, i) } }, content());
        this.applyPart(node as HTMLElement, part('link', BREADCRUMB_PARTS.link));
      } else {
        node = h('span', {}, content());
        this.applyPart(node as HTMLElement, part('text', BREADCRUMB_PARTS.text));
      }

      const li = h('li', {}, [node]);
      this.applyPart(li, part('item', cx(BREADCRUMB_PARTS.item, item.className)));
      kids.push(li);
      if (!last) {
        const divider = item.separator ?? p.separator;
        const sep = h('li', { attrs: { 'aria-hidden': 'true' } }, [divider !== undefined && divider !== '' ? String(divider) : svgIcon(ChevronRight)]);
        this.applyPart(sep, part('separator', BREADCRUMB_PARTS.separator));
        kids.push(sep);
      }
    });
    this._list.replaceChildren(...kids);
  }

  /** An item whose title opens a menu (<eui-dropdown>, loaded when first needed). */
  _menu(item: BreadcrumbItem, index: number, last: boolean, content: Node[], part: ReturnType<EuiElement['parts']>): HTMLElement {
    const trigger = h('span', { attrs: { tabindex: '0', role: 'button', 'aria-current': last ? 'page' : null } }, [...content, svgIcon(ChevronDown, { className: BREADCRUMB_PARTS.menuIcon })]);
    this.applyPart(trigger, part(last ? 'current' : 'link', breadcrumbMenuClass(last)));
    const dropdown = h('eui-dropdown', {
      attrs: { trigger: 'click', placement: 'bottomLeft' },
      on: {
        select: (e) => {
          e.stopPropagation(); // the breadcrumb's own select follows
          const d = (e as CustomEvent<{ key: string | number; keyPath: (string | number)[] }>).detail;
          if (d) this.emit('select', { index, key: d.key, keyPath: d.keyPath } satisfies BreadcrumbSelectDetail);
        },
        'open-change': (e) => e.stopPropagation(),
      },
    }, [trigger]);
    (dropdown as HTMLElement & { menu?: unknown }).menu = item.menu;
    if (!customElements.get('eui-dropdown')) void import('./dropdown.ts');
    return dropdown;
  }

  /** A link click: fires navigate; a cancelled navigate keeps the browser on the page. */
  _navigate(e: MouseEvent, href: string, item: BreadcrumbItem, index: number): void {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const title = typeof item.title === 'string' || typeof item.title === 'number' ? String(item.title) : (item.title?.textContent ?? '');
    if (!this.emit('navigate', { href, index, key: item.key, title } satisfies BreadcrumbNavigateDetail, { cancelable: true })) e.preventDefault();
  }
}

EuiBreadcrumb.define('eui-breadcrumb');
