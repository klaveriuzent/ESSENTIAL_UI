/*
 * <eui-breadcrumb>: the Breadcrumb component as a custom element (where the page sits in the app).
 *   <eui-breadcrumb items='[{"title":"Home","href":"/","icon":"house"},{"title":"Purchasing","href":"/purchasing"},{"title":"PR-2026-0012"}]'></eui-breadcrumb>
 *   <eui-breadcrumb separator="/" items='[{"title":"Vendors","path":"vendors"},{"title":"PT Sinar Kirana","path":"42"}]'></eui-breadcrumb>
 *
 * Props (same names as React): items (JSON: { title, href, path (joined with the paths before it into
 * "#/a/b"), icon (built-in icon name), menu (Dropdown menu entries, or { items }: the title opens a
 * menu of sibling pages), separator (this item's divider), key, className }[]), separator (text;
 * default a small chevron), max-items (longest trail shown: beyond it the middle items fold into a "…"
 * button that shows them again; the first item and the last max-items - 1 stay), locale (JSON, { label,
 * menu, expand }: the nav's accessible name, the menu button's and the "…" button's). As properties only:
 * itemRender(item, params, items, paths) -> Node (draw an item yourself, e.g. a router link) and params.
 *
 * Events:
 *   navigate  { href, index, key, title }: a link was clicked (not with a modifier key or another
 *             button). Cancelable: preventDefault() keeps the browser from following the link, so a
 *             router can take over (router.push(e.detail.href)).
 *   select    { index, key, keyPath }: an entry of an item's menu was picked.
 *
 * The trail is a <nav aria-label="Breadcrumb"> with an ordered list; the last item is the current
 * page (aria-current="page", not a link); separators are hidden from screen readers. An item with a menu
 * and no link: its title is a button that opens the menu (click / tap, Enter, Space, ArrowDown). An item
 * with a link and a menu keeps the link and gets a chevron button for the menu.
 * Parts (data-slot="breadcrumb-<part>", classNames / styles keys): root, list, item, link, current,
 * text, separator.
 */
import { BREADCRUMB_PARTS, breadcrumbHrefs, breadcrumbMenuClass, breadcrumbVisible } from '@klaveriuzent/essential-ui-core/recipes/breadcrumb.js';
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
    maxItems: { type: 'number', attribute: 'max-items' },
    itemRender: { type: 'json', attribute: false, tsType: "(item: import('./breadcrumb.js').BreadcrumbItem, params: Record<string, unknown>, items: import('./breadcrumb.js').BreadcrumbItem[], paths: string[]) => Node" },
    params: { type: 'json', attribute: false, tsType: 'Record<string, unknown>' },
    locale: { type: 'json', tsType: '{ label?: string; menu?: string; expand?: string }' },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts)
  declare items: BreadcrumbItem[] | undefined;
  declare separator: string | undefined;
  declare maxItems: number | undefined;
  declare itemRender: ((item: BreadcrumbItem, params: Record<string, unknown>, items: BreadcrumbItem[], paths: string[]) => Node) | undefined;
  declare params: Record<string, unknown> | undefined;
  declare locale: { label?: string; menu?: string; expand?: string } | undefined;

  // Internal state, made on the first render
  declare _nav: HTMLElement | undefined;
  declare _list: HTMLOListElement;
  /** the "…" was used: the whole trail shows */
  declare _expanded: boolean;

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
    const visible = breadcrumbVisible(items.length, p.maxItems, !!this._expanded);
    const divider = (item: BreadcrumbItem | undefined): HTMLLIElement => {
      const text = item?.separator ?? p.separator;
      const sep = h('li', { attrs: { 'aria-hidden': 'true' } }, [text !== undefined && text !== '' ? String(text) : svgIcon(ChevronRight)]);
      this.applyPart(sep, part('separator', BREADCRUMB_PARTS.separator));
      return sep;
    };
    const kids: Node[] = [];
    visible.forEach((i, at) => {
      if (i === null) {
        // the folded middle: a "…" button that shows the whole trail
        const expand = h('button', { attrs: { type: 'button', 'aria-label': t.expand, title: t.expand }, on: { click: () => this._expand() } }, ['…']);
        expand.className = BREADCRUMB_PARTS.ellipsis;
        const li = h('li', {}, [expand]);
        this.applyPart(li, part('item', BREADCRUMB_PARTS.item));
        kids.push(li, divider(items[(visible[at + 1] ?? 1) - 1]));
        return;
      }
      const item = items[i];
      const last = i === items.length - 1;
      const href = hrefs[i];
      const content = (): Node[] => {
        const out: Node[] = [];
        const shown = item.icon ? builtInIcon(item.icon) : null;
        if (shown) out.push(shown);
        if (item.title !== undefined && item.title !== null) out.push(typeof item.title === 'string' || typeof item.title === 'number' ? document.createTextNode(String(item.title)) : item.title);
        return out;
      };
      const link = (): HTMLAnchorElement => {
        const a = h('a', { attrs: { href: href ?? null }, on: { click: (e) => this._navigate(e, href ?? '', item, i) } }, content());
        this.applyPart(a, part('link', BREADCRUMB_PARTS.link));
        return a;
      };

      let nodes: Node[];
      if (typeof p.itemRender === 'function') {
        nodes = [p.itemRender(item, p.params ?? {}, items, paths[i] ?? []) ?? document.createTextNode('')];
      } else if (item.menu && href && !last) {
        // a link with a menu: the link still goes to its page; a chevron button next to it opens the menu
        const name = typeof item.title === 'string' || typeof item.title === 'number' ? `${t.menu}: ${item.title}` : (t.menu as string);
        const chevron = h('button', { attrs: { type: 'button', 'aria-label': name } }, [svgIcon(ChevronDown)]);
        chevron.className = BREADCRUMB_PARTS.menuButton;
        nodes = [link(), this._dropdown(item, i, chevron)];
      } else if (item.menu) {
        nodes = [this._menu(item, i, last, content(), part)];
      } else if (last) {
        const node = h('span', { attrs: { 'aria-current': 'page' } }, content());
        this.applyPart(node, part('current', BREADCRUMB_PARTS.current));
        nodes = [node];
      } else if (href) {
        nodes = [link()];
      } else {
        const node = h('span', {}, content());
        this.applyPart(node, part('text', BREADCRUMB_PARTS.text));
        nodes = [node];
      }

      const li = h('li', {}, nodes);
      this.applyPart(li, part('item', cx(BREADCRUMB_PARTS.item, item.className)));
      kids.push(li);
      if (at < visible.length - 1) kids.push(divider(item));
    });
    this._list.replaceChildren(...kids);
  }

  /** An item whose title opens a menu (<eui-dropdown>, loaded when first needed). */
  _menu(item: BreadcrumbItem, index: number, last: boolean, content: Node[], part: ReturnType<EuiElement['parts']>): HTMLElement {
    // a native button: Enter and Space click it, which opens the menu with the focus on its first entry
    const trigger = h('button', { attrs: { type: 'button', 'aria-current': last ? 'page' : null } }, [...content, svgIcon(ChevronDown, { className: BREADCRUMB_PARTS.menuIcon })]);
    this.applyPart(trigger, part(last ? 'current' : 'link', breadcrumbMenuClass(last)));
    return this._dropdown(item, index, trigger);
  }

  /** The <eui-dropdown> around a menu trigger; its pick becomes the breadcrumb's select event. */
  _dropdown(item: BreadcrumbItem, index: number, trigger: HTMLElement): HTMLElement {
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

  /** The "…" button: shows the whole trail and puts the focus on the first item that was folded away. */
  _expand(): void {
    this._expanded = true;
    this.requestUpdate();
    void this.updateComplete.then(() => {
      const li = this._list?.querySelectorAll<HTMLElement>(':scope > li:not([aria-hidden])')[1];
      const target = li?.querySelector<HTMLElement>('a[href], button, [tabindex]') ?? li;
      if (target === li && li) li.tabIndex = -1;
      target?.focus();
    });
  }

  /** A link click: fires navigate; a cancelled navigate keeps the browser on the page. */
  _navigate(e: MouseEvent, href: string, item: BreadcrumbItem, index: number): void {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const title = typeof item.title === 'string' || typeof item.title === 'number' ? String(item.title) : (item.title?.textContent ?? '');
    if (!this.emit('navigate', { href, index, key: item.key, title } satisfies BreadcrumbNavigateDetail, { cancelable: true })) e.preventDefault();
  }
}

EuiBreadcrumb.define('eui-breadcrumb');
