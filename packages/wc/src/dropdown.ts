/*
 * <eui-dropdown>: the Dropdown component as a custom element: a menu that opens from the element it
 * wraps (hover, click or right click).
 *   <eui-dropdown trigger="click" menu='[{"key":"edit","label":"Edit","icon":"pencil"},{"type":"divider"},{"key":"delete","label":"Delete","danger":true}]'>
 *     <eui-button>Actions</eui-button>
 *   </eui-dropdown>
 *   <eui-dropdown-button menu='[...]' type="primary">Approve</eui-dropdown-button>
 *
 * menu (JSON attribute or property): a list of items { key, label, icon (built-in icon name), extra
 * (small text on the right), danger, disabled, disabledReason (why a disabled item cannot be picked:
 * small text under it, aria-describedby), children (a submenu) }, { type: 'divider' } and
 * { type: 'group', label, children }; { items: [...] } works too. Empty entries (null / false) are skipped.
 * Props: trigger ('hover' (default; prefer click for actions, hover is hard on touch screens) | 'click' |
 * 'contextMenu', or a JSON list of them), placement
 * (bottomLeft (default), bottom, bottomRight, topLeft, top, topRight; flips when it does not fit), arrow,
 * open (controlled: when given, it alone decides), disabled, selectable (the picked item stays
 * highlighted), multiple (several highlighted items; picking one again removes it), selected-keys
 * (controlled) / default-selected-keys (JSON), keep-open (picking does not close the menu),
 * popup-class-name.
 * Events: select (detail { key, keyPath, item, selectedKeys, selected }) for every picked item;
 * open-change (detail { open }) whenever it asks to open or close; without `open` it follows itself.
 *
 * Keyboard (menu pattern): ArrowDown / Enter / Space on the trigger open the menu and focus the first
 * item; ArrowUp / ArrowDown / Home / End move, typing jumps to the next item starting with those
 * letters, Enter / Space pick, ArrowRight opens a submenu and ArrowLeft / Esc close it (one level), Esc
 * on the top level closes and puts focus back on the trigger, Tab closes. A long menu without
 * submenus scrolls; the pointer crossing other items on its way into a submenu does not switch it at once. The trigger (its first focusable part) carries
 * aria-haspopup / aria-expanded / aria-controls; the menu is role="menu" with role="menuitem" items
 * (menuitemcheckbox with aria-checked when selectable).
 * Parts (data-slot="dropdown-<part>"): root (the box around the trigger), popup, arrow, menu, item,
 * label, extra, divider, group, group-title, disabled-reason. The popup renders into <body> (data-popup) with the theme
 * of the surrounding <eui-config-provider>; Esc and outside clicks inside a modal close only the menu.
 *
 * <eui-dropdown-button>: a split button, the main action (its content; a normal click event) with an
 * arrow button that opens the menu. Same menu props as <eui-dropdown> (trigger defaults to click,
 * placement to bottomRight), plus type, danger, size, loading, disabled, icon (the arrow's built-in
 * icon name) and locale ({ more }: the arrow's accessible name). class / style go to the button group;
 * class-names / styles to the menu parts.
 *
 * Placing, Esc, outside presses and nested popups go through the shared Popup of ./popup.ts.
 */
import { DROPDOWN_PARTS, dropdownItemClass, dropdownSubmenuClass } from '@klaveriuzent/essential-ui-core/recipes/dropdown.js';
import { arrowStyle } from '@klaveriuzent/essential-ui-core/floating.js';
import type { AnchorRect } from '@klaveriuzent/essential-ui-core/floating.js';
import { themeVars } from '@klaveriuzent/essential-ui-core/theme.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { ChevronRight } from '@klaveriuzent/essential-ui-core/icons.js';
import dropdownTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Dropdown.js';
import { EuiElement } from './base.ts';
import type { ComponentTextsMap, ElementProps, EventDefs, OpenChangeDetail, PropDefs } from './base.ts';
import type { EuiOwned } from './config.ts';
import { h, setAttrs, svgIcon } from './dom.ts';
import { icon as builtInIcon } from './icons.ts';
import { place, setProps } from './portal.ts';
import { Popup } from './popup.ts';
import './button.ts';

/** Key of a menu item. */
export type DropdownKey = string | number;
/** How a dropdown opens. */
export type DropdownTrigger = 'hover' | 'click' | 'contextMenu';
/** Where the menu sits next to the trigger. */
export type DropdownPlacement = 'bottomLeft' | 'bottom' | 'bottomRight' | 'topLeft' | 'top' | 'topRight';

/** A clickable item of `menu` (a submenu when it has children). */
export interface DropdownMenuItem {
  key: DropdownKey;
  /** text (a node when set as a property) */
  label?: string | Node;
  /** a built-in icon name, e.g. 'pencil' */
  icon?: string;
  /** small text on the right, e.g. a shortcut */
  extra?: string;
  danger?: boolean;
  disabled?: boolean;
  /** why a disabled item cannot be picked (text, or a node when set as a property) */
  disabledReason?: string | Node;
  children?: DropdownMenuEntry[];
  type?: undefined;
}
/** A line between items. */
export interface DropdownMenuDivider {
  type: 'divider';
  key?: DropdownKey;
}
/** A titled group of items. */
export interface DropdownMenuGroup {
  type: 'group';
  key?: DropdownKey;
  label?: string | Node;
  children?: (DropdownMenuItem | null | false)[];
}
/** One entry of `menu`; empty entries are skipped. */
export type DropdownMenuEntry = DropdownMenuItem | DropdownMenuDivider | DropdownMenuGroup | null | false;
/** detail of the select event */
export interface DropdownSelectDetail {
  key: DropdownKey;
  /** keys from the picked item up to the top level */
  keyPath: DropdownKey[];
  item: DropdownMenuItem;
  /** the highlighted keys after the pick (unchanged when the menu is not selectable) */
  selectedKeys: DropdownKey[];
  /** the picked item is highlighted now */
  selected: boolean;
}
/** The `locale` prop of <eui-dropdown-button>. */
export type DropdownLocale = Partial<ComponentTextsMap['Dropdown']>;

const MENU_TYPE = "import('./dropdown.js').DropdownMenuEntry[] | { items?: import('./dropdown.js').DropdownMenuEntry[] }";
const TRIGGER_TYPE = "import('./dropdown.js').DropdownTrigger | import('./dropdown.js').DropdownTrigger[]";
const PLACEMENT_TYPE = "import('./dropdown.js').DropdownPlacement";
const KEYS_TYPE = '(string | number)[]';
const FOCUSABLE = 'button, a[href], input, select, textarea, [tabindex]';
// the items of one menu level, also those inside a group, not those of a submenu
// (disabled ones too: the arrow keys stop on them, so their disabledReason is read out)
const LEVEL = ':scope > li > [data-key], :scope > li > ul > li > [data-key]';
const LEVEL_ENABLED = ':scope > li > [data-key]:not([aria-disabled]), :scope > li > ul > li > [data-key]:not([aria-disabled])';
/** Focuses a menu that opens: the first item that can be picked, else the first one. */
const focusFirstOf = (list: Element | null): void => ((list?.querySelector(LEVEL_ENABLED) ?? list?.querySelector(LEVEL)) as HTMLElement | null | undefined)?.focus();
// the pointer moving across other items on its way into an open submenu does not switch it at once
const SUBMENU_DELAY = 150;

/** The props <eui-dropdown> and <eui-dropdown-button> share. */
const MENU_PROPS = {
  menu: { type: 'json', tsType: MENU_TYPE },
  trigger: { type: 'json', default: 'hover', tsType: TRIGGER_TYPE },
  placement: { type: 'string', default: 'bottomLeft', tsType: PLACEMENT_TYPE },
  arrow: { type: 'boolean', default: false },
  open: { type: 'boolean' },
  disabled: { type: 'boolean', default: false },
  selectable: { type: 'boolean', default: false },
  multiple: { type: 'boolean', default: false },
  selectedKeys: { type: 'json', attribute: 'selected-keys', tsType: KEYS_TYPE },
  defaultSelectedKeys: { type: 'json', attribute: 'default-selected-keys', tsType: KEYS_TYPE },
  keepOpen: { type: 'boolean', attribute: 'keep-open', default: false },
  popupClassName: { type: 'string', attribute: 'popup-class-name' },
} satisfies PropDefs;

const MENU_EVENTS = {
  select: "import('./dropdown.js').DropdownSelectDetail",
  'open-change': "import('./base.js').OpenChangeDetail",
} satisfies EventDefs;

/** Keys from attributes may arrive as numbers ("1" is JSON); compare as text too. */
const same = (a: unknown, b: unknown): boolean => a === b || (a != null && b != null && String(a) === String(b));
const asNode = (c: unknown): Node => (c instanceof Node ? c : document.createTextNode(c == null ? '' : String(c)));
/** A list with a submenu somewhere on its level (also inside a group): it must not scroll. */
const hasSubmenu = (entries: DropdownMenuEntry[]): boolean =>
  entries.some((e) => e && (e.type === 'group' ? (e.children ?? []).some((c) => !!c && (c.children ?? []).some(Boolean)) : e.type !== 'divider' && (e.children ?? []).some(Boolean)));

/** What the popup knows about each item button. */
interface ItemInfo {
  item: DropdownMenuItem;
  /** keys of the submenus around it, top first */
  path: DropdownKey[];
  sub: HTMLUListElement | null;
}

let uid = 0;

export class EuiDropdown extends EuiElement {
  static override part = 'dropdown';
  static override preset = 'Dropdown';
  static override events = MENU_EVENTS;
  static override props = MENU_PROPS;

  declare menu: DropdownMenuEntry[] | { items?: DropdownMenuEntry[] } | undefined;
  declare trigger: DropdownTrigger | DropdownTrigger[];
  declare placement: DropdownPlacement;
  declare arrow: boolean;
  declare open: boolean | undefined;
  declare disabled: boolean;
  declare selectable: boolean;
  declare multiple: boolean;
  declare selectedKeys: (string | number)[] | undefined;
  declare defaultSelectedKeys: (string | number)[] | undefined;
  declare keepOpen: boolean;
  declare popupClassName: string | undefined;

  // Internal state
  /** the open state when `open` is not given */
  declare _inner: boolean;
  /** the highlighted keys when `selected-keys` is not given (undefined: take default-selected-keys) */
  declare _selected: DropdownKey[] | undefined;
  declare _timer: ReturnType<typeof setTimeout> | undefined;
  /** the cursor point of a right click (contextMenu), else null: the trigger's box */
  declare _point: AnchorRect | null;
  /** focus the first item once the menu is drawn (opened from the keyboard) */
  declare _focusFirst: boolean;
  /** the popup in <body>: placing, Esc, a press outside */
  declare _ctl: Popup;
  declare _id: string;
  /** the element that carries aria-haspopup / aria-expanded */
  declare _ariaEl: Element | null;
  /** typeahead: the typed letters and when they expire */
  declare _typed: string;
  declare _typedTimer: ReturnType<typeof setTimeout> | undefined;
  /** a submenu switch waiting for the pointer to settle */
  declare _subTimer: ReturnType<typeof setTimeout> | undefined;
  // made on the first render
  declare _wrap: HTMLSpanElement | undefined;
  declare _popup: HTMLDivElement;
  declare _arrowEl: HTMLSpanElement;
  declare _body: HTMLDivElement;
  /** the menu drawn and what it was drawn from */
  declare _menuKey: string | undefined;
  declare _menuItems: unknown;
  declare _infos: Map<Element, ItemInfo>;

  constructor() {
    super();
    this._inner = false;
    this._point = null;
    this._focusFirst = false;
    this._id = `eui-dropdown-${++uid}`;
    this._ariaEl = null;
    this._typed = '';
    this._infos = new Map();
  }

  override render(p: DropdownProps): void {
    if (!this._wrap) this._build();
    const wrap = this._wrap as HTMLSpanElement;
    const part = this._part(p);
    this.applyPart(wrap, part('root', DROPDOWN_PARTS.root));
    const items = this._items(p);
    if (p.disabled) this._inner = false;
    const open = (p.open ?? this._inner) && !p.disabled && items.length > 0;
    // the child's own focusable part may render after this element: mark it once that is done
    queueMicrotask(() => this._aria(open));
    if (!open) {
      this._close();
      return;
    }
    this._ctl.open();
    const keys = this._keys(p);
    const key = JSON.stringify([items, keys, p.selectable || p.multiple, p.multiple, p.classNames, p.styles, p.popupClassName]);
    if (key !== this._menuKey || p.menu !== this._menuItems) {
      // keep the focused item focused across a rebuild (a pick in a keep-open menu)
      const focused = this._popup.contains(document.activeElement) ? document.activeElement?.getAttribute('data-key') : null;
      this._menuKey = key;
      this._menuItems = p.menu;
      this._infos = new Map();
      const ul = this._list(items, [], part, p, keys);
      ul.id = this._id;
      this._body.replaceChildren(ul);
      if (focused != null) ([...this._infos.keys()].find((b) => b.getAttribute('data-key') === focused) as HTMLElement | undefined)?.focus();
    }
    this._draw(p);
    this._ctl.update();
    if (this._focusFirst) {
      this._focusFirst = false;
      focusFirstOf(this._body.querySelector('[role=menu]'));
    }
  }

  override disconnected(): void {
    clearTimeout(this._timer);
    clearTimeout(this._subTimer);
    clearTimeout(this._typedTimer);
    this._inner = false;
    this._close();
  }

  _part(p: DropdownProps): ReturnType<EuiElement['parts']> {
    return this.parts(p.popupClassName ? { ...p, classNames: { ...p.classNames, popup: cx(p.classNames?.popup, p.popupClassName) } } : p);
  }

  _items(p: DropdownProps): DropdownMenuEntry[] {
    const m = p.menu;
    const list = Array.isArray(m) ? m : m && typeof m === 'object' ? m.items : undefined;
    return Array.isArray(list) ? list.filter(Boolean) : [];
  }

  _keys(p: DropdownProps): DropdownKey[] {
    return p.selectedKeys ?? this._selected ?? p.defaultSelectedKeys ?? [];
  }

  _triggers(): string[] {
    return ([] as string[]).concat(this.prop('trigger') ?? 'hover').map((t) => String(t).toLowerCase());
  }

  _build(): void {
    const has = (t: string) => this._triggers().includes(t);
    const wrap = h('span', {
      on: {
        mouseenter: () => has('hover') && this._later(true, 100),
        mouseleave: () => has('hover') && this._later(false, 150),
        click: (e) => {
          if (!has('click')) return;
          e.stopPropagation();
          if (this._isOpen()) this._setOpen(false);
          else this._show(null, e.detail === 0);
        },
        contextmenu: (e) => {
          if (!has('contextmenu')) return;
          e.preventDefault();
          this._show({ top: e.clientY, bottom: e.clientY, left: e.clientX, right: e.clientX, width: 0, height: 0 }, false);
        },
        keydown: (e) => {
          const open = this._isOpen();
          if (e.key === 'ArrowDown' || (!open && (e.key === 'Enter' || e.key === ' ') && !has('click'))) {
            e.preventDefault();
            if (open) focusFirstOf(this._body.querySelector('[role=menu]'));
            else this._show(null, true);
          }
        },
      },
    });
    this._wrap = wrap;
    this.own(wrap);
    this.slotTarget('default', wrap);

    this._popup = h('div', {
      attrs: { 'data-popup': '' },
      on: {
        mouseenter: () => has('hover') && clearTimeout(this._timer),
        mouseleave: () => has('hover') && this._later(false, 150),
        mouseover: (e) => {
          // any move inside the popup cancels a pending submenu switch (e.g. the pointer reached the open submenu)
          clearTimeout(this._subTimer);
          const btn = (e.target as Element).closest?.('[data-key]');
          if (btn) this._hoverItem(btn, true);
        },
        click: (e) => this._clickItem(e),
        keydown: (e) => this._onKey(e),
      },
    });
    (this._popup as EuiOwned).euiOwner = this;
    this._ctl = new Popup({
      panel: this._popup,
      // a right click points at the cursor, else at the trigger's box
      anchor: () => (this._point ? ({ getBoundingClientRect: () => this._point } as unknown as Element) : this._wrap),
      placement: () => this.prop('placement'),
      gap: () => (this.prop('arrow') ? 10 : 4),
      onPosition: () => this._draw(this.props as DropdownProps),
      onEscape: () => this._setOpen(false),
      onOutside: () => this._setOpen(false),
      inside: () => [this._wrap],
    });
    this._arrowEl = h('span', { attrs: { 'aria-hidden': 'true' } });
    this._body = h('div', { className: 'relative' });
    for (const n of [this._popup, this._arrowEl, this._body]) this.mark(n);
  }

  /** A menu level: its items, dividers and groups; submenus are built hidden inside their item. */
  _list(entries: DropdownMenuEntry[], path: DropdownKey[], part: ReturnType<EuiElement['parts']>, p: DropdownProps, keys: DropdownKey[]): HTMLUListElement {
    const ul = h('ul', { attrs: { role: 'menu' } });
    // a level with submenus must not scroll: that would cut off the submenus next to it
    const scroll = !hasSubmenu(entries);
    if (scroll) ul.dataset.scroll = '1';
    this.applyPart(ul, part('menu', path.length ? dropdownSubmenuClass(false, scroll) : cx(DROPDOWN_PARTS.menu, scroll && DROPDOWN_PARTS.menuScroll)));
    const entry = (item: DropdownMenuItem): HTMLLIElement => {
      const kids = (item.children ?? []).filter(Boolean);
      const sub = kids.length ? this._list(kids, [...path, item.key], part, p, keys) : null;
      const selectable = p.selectable || p.multiple;
      const active = selectable && keys.some((k) => same(k, item.key));
      const reason = item.disabled && item.disabledReason != null && item.disabledReason !== '' ? item.disabledReason : null;
      const reasonId = reason != null ? `${this._id}-r${++uid}` : null;
      const btn = h(
        'button',
        {
          attrs: {
            type: 'button',
            tabindex: '-1',
            role: selectable && !sub ? 'menuitemcheckbox' : 'menuitem',
            'aria-checked': selectable && !sub ? String(active) : null,
            'aria-disabled': item.disabled ? 'true' : null,
            'aria-describedby': reasonId,
            'aria-haspopup': sub ? 'menu' : null,
            'aria-expanded': sub ? 'false' : null,
            'data-key': String(item.key),
          },
        },
        [
          item.icon ? builtInIcon(item.icon) : null,
          h('span', {}, [asNode(item.label)]),
          item.extra ? h('span', {}, [item.extra]) : null,
          sub ? svgIcon(ChevronRight, { className: DROPDOWN_PARTS.submenuIcon }) : null,
        ]
      );
      this.applyPart(btn, part('item', dropdownItemClass(item.danger, active, item.disabled)));
      this.applyPart(btn.children[item.icon ? 1 : 0] as HTMLElement, part('label', DROPDOWN_PARTS.label));
      if (item.extra) this.applyPart(btn.children[item.icon ? 2 : 1] as HTMLElement, part('extra', DROPDOWN_PARTS.extra));
      let reasonEl: HTMLSpanElement | null = null;
      if (reason != null && reasonId) {
        reasonEl = h('span', { attrs: { id: reasonId } }, [asNode(reason)]);
        this.applyPart(reasonEl, part('disabled-reason', cx(DROPDOWN_PARTS.disabledReason, item.icon && DROPDOWN_PARTS.disabledReasonIndent)));
      }
      if (sub) sub.hidden = true;
      this._infos.set(btn, { item, path, sub });
      return h('li', { className: sub ? DROPDOWN_PARTS.entry : undefined, attrs: { role: 'presentation' } }, [btn, reasonEl, sub]);
    };
    for (const e of entries) {
      if (!e) continue;
      if (e.type === 'divider') {
        const li = h('li', { attrs: { role: 'separator' } });
        this.applyPart(li, part('divider', DROPDOWN_PARTS.divider));
        ul.append(li);
      } else if (e.type === 'group') {
        const titleId = e.label != null && e.label !== '' ? `${this._id}-g${++uid}` : null;
        const title = h('div', { attrs: { id: titleId } }, [asNode(e.label)]);
        this.applyPart(title, part('group-title', DROPDOWN_PARTS.groupTitle));
        const group = h('ul', { attrs: { role: 'group', 'aria-labelledby': titleId } }, (e.children ?? []).filter((c): c is DropdownMenuItem => !!c).map(entry));
        const li = h('li', { attrs: { role: 'presentation' } }, [title, group]);
        this.applyPart(li, part('group'));
        ul.append(li);
      } else ul.append(entry(e));
    }
    return ul;
  }

  /** The popup's look and position (the last one the Popup worked out), and its arrow. */
  _draw(p: DropdownProps): void {
    const part = this._part(p);
    const pos = this._ctl.pos;
    this.applyPart(
      this._popup,
      part('popup', cx(DROPDOWN_PARTS.popup, !pos && 'invisible'), { ...themeVars(this.config.theme ?? {}), position: 'fixed', top: pos?.top ?? -9999, left: pos?.left ?? -9999 })
    );
    setAttrs(this._popup, { 'data-popup': '' });
    const showArrow = p.arrow && !!pos;
    if (showArrow) {
      const a = arrowStyle(pos);
      this.applyPart(this._arrowEl, part('arrow', cx(a.className, DROPDOWN_PARTS.arrow), arrowStyle(pos, 10).style));
    }
    place(this._popup, [showArrow && this._arrowEl, this._body], [this._arrowEl, this._body]);
  }

  /** aria-haspopup / aria-expanded / aria-controls on the trigger's first focusable part. */
  _aria(open: boolean): void {
    const wrap = this._wrap;
    if (!wrap?.isConnected) return;
    const target = wrap.querySelector(FOCUSABLE) ?? wrap;
    if (this._ariaEl && this._ariaEl !== target) setAttrs(this._ariaEl, { 'aria-haspopup': null, 'aria-expanded': null, 'aria-controls': null });
    this._ariaEl = target;
    setAttrs(target, { 'aria-haspopup': 'menu', 'aria-expanded': String(open), 'aria-controls': open ? this._id : null });
  }

  _close(): void {
    this._focusFirst = false;
    clearTimeout(this._subTimer);
    const popup = this._popup;
    if (!popup?.parentNode) return;
    // focus was in the menu (a pick, Esc): give it back to the trigger
    const refocus = popup.contains(document.activeElement);
    this._ctl.close();
    this._menuKey = undefined;
    if (refocus) this._focusTrigger();
  }

  _focusTrigger(): void {
    (this._wrap?.querySelector(FOCUSABLE) as HTMLElement | null)?.focus();
  }

  _isOpen(): boolean {
    return !!(this.prop('open') ?? this._inner);
  }

  _show(point: AnchorRect | null, focusFirst: boolean): void {
    if (this.prop('disabled')) return;
    this._point = point;
    this._focusFirst = focusFirst;
    this._setOpen(true);
    this.requestUpdate();
  }

  _later(next: boolean, ms: number): void {
    clearTimeout(this._timer);
    this._timer = setTimeout(() => (next ? this._show(null, false) : this._setOpen(false)), ms);
  }

  _setOpen(next: boolean): void {
    clearTimeout(this._timer);
    const current = this._isOpen();
    this._inner = next;
    if (current === next) return;
    if (!next) this._point = null;
    this.requestUpdate();
    this.emit('open-change', { open: next } satisfies OpenChangeDetail);
  }

  // ---------- the menu

  /**
   * Shows the submenu of `btn` (if any) and hides the other submenus of its level. From the pointer
   * (`delay`), while another submenu of the level is open, this waits a moment, so a slanted move
   * into that submenu across other items does not switch it.
   */
  _hoverItem(btn: Element, delay = false): void {
    const info = this._infos.get(btn);
    if (!info) return;
    const level = btn.closest('[role=menu]');
    const run = () => {
      for (const [other, o] of this._infos) if (o.sub && other !== btn && other.closest('[role=menu]') === level) this._toggleSub(other, o, false);
      if (info.sub && !info.item.disabled) this._toggleSub(btn, info, true);
    };
    const otherOpen = [...this._infos].some(([other, o]) => o.sub && !o.sub.hidden && other !== btn && other.closest('[role=menu]') === level);
    clearTimeout(this._subTimer);
    if (delay && otherOpen) this._subTimer = setTimeout(run, SUBMENU_DELAY);
    else run();
  }

  _toggleSub(btn: Element, info: ItemInfo, show: boolean): void {
    const sub = info.sub as HTMLUListElement;
    if (sub.hidden === !show) return;
    sub.hidden = !show;
    btn.setAttribute('aria-expanded', String(show));
    if (!show) {
      for (const [b, o] of this._infos) if (o.sub && sub.contains(b)) this._toggleSub(b, o, false);
      return;
    }
    // a submenu that would leave the screen opens to the left, and moves up when it is too low
    const part = this._part(this.props as DropdownProps);
    const scroll = sub.dataset.scroll === '1';
    this.applyPart(sub, part('menu', dropdownSubmenuClass(false, scroll)));
    const r = sub.getBoundingClientRect();
    const left = r.right > window.innerWidth - 8 && r.left - r.width - 8 > 0;
    const top = Math.min(0, window.innerHeight - 8 - r.bottom);
    if (left || top) this.applyPart(sub, part('menu', dropdownSubmenuClass(left, scroll), top ? { top } : undefined));
  }

  _clickItem(e: MouseEvent): void {
    const btn = (e.target as Element).closest?.('[data-key]');
    const info = btn && this._infos.get(btn);
    if (!btn || !info || info.item.disabled) return;
    if (info.sub) {
      // the pointer opened it on hover already: a click keeps it open; Enter / Space toggle it
      const show = info.sub.hidden || e.detail > 0;
      this._toggleSub(btn, info, show);
      // Enter / Space (detail 0) rather than a mouse click: go into the submenu
      if (show && e.detail === 0) focusFirstOf(info.sub);
      return;
    }
    this._pick(info);
  }

  _pick({ item, path }: ItemInfo): void {
    const p = this.props as DropdownProps;
    let keys = this._keys(p);
    if (p.selectable || p.multiple) {
      const has = keys.some((k) => same(k, item.key));
      keys = p.multiple ? (has ? keys.filter((k) => !same(k, item.key)) : [...keys, item.key]) : [item.key];
      if (p.selectedKeys === undefined) this._selected = keys;
      this.requestUpdate();
    }
    this.emit('select', { key: item.key, keyPath: [item.key, ...[...path].reverse()], item, selectedKeys: keys, selected: keys.some((k) => same(k, item.key)) } satisfies DropdownSelectDetail);
    if (!p.keepOpen) this._setOpen(false);
  }

  _onKey(e: KeyboardEvent): void {
    const btn = (e.target as Element).closest?.('[data-key]');
    const level = btn?.closest('[role=menu]');
    if (!btn || !level) return;
    const items = [...level.querySelectorAll<HTMLElement>(LEVEL)];
    const i = items.indexOf(btn as HTMLElement);
    const go = (n: number) => {
      e.preventDefault();
      items[(n + items.length) % items.length]?.focus();
    };
    const info = this._infos.get(btn);
    if (e.key === 'ArrowDown') go(i + 1);
    else if (e.key === 'ArrowUp') go(i - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(items.length - 1);
    else if (e.key === 'ArrowRight' && info?.sub && !info.item.disabled) {
      e.preventDefault();
      this._hoverItem(btn);
      focusFirstOf(info.sub);
    } else if ((e.key === 'ArrowLeft' || e.key === 'Escape') && info?.path.length) {
      // close this submenu only (one level); Esc must not reach the layer that closes the whole menu
      e.preventDefault();
      e.stopPropagation();
      const parent = level.parentElement?.firstElementChild as HTMLElement | null;
      const parentInfo = parent && this._infos.get(parent);
      if (parent && parentInfo) this._toggleSub(parent, parentInfo, false);
      parent?.focus();
    } else if (e.key === 'Tab') {
      // leave the menu: Tab goes on from the trigger
      this._setOpen(false);
      this._focusTrigger();
    } else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // typeahead: the next item whose text starts with the typed letters
      clearTimeout(this._typedTimer);
      this._typed += e.key.toLowerCase();
      this._typedTimer = setTimeout(() => (this._typed = ''), 500);
      const order = [...items.slice(i + (this._typed.length > 1 ? 0 : 1)), ...items.slice(0, i + 1)];
      order.find((el) => (el.textContent ?? '').trim().toLowerCase().startsWith(this._typed))?.focus();
    }
  }
}

/** What render() gets. */
type DropdownProps = ElementProps<typeof EuiDropdown>;

EuiDropdown.define('eui-dropdown');

export class EuiDropdownButton extends EuiElement {
  static override part = 'dropdown-button';
  static override preset = 'Dropdown.Button';
  static override basePresets = ['Dropdown'];
  static override defaultTexts = { Dropdown: dropdownTexts };
  static override events = MENU_EVENTS;
  static override props = {
    ...MENU_PROPS,
    trigger: { ...MENU_PROPS.trigger, default: 'click' },
    placement: { ...MENU_PROPS.placement, default: 'bottomRight' },
    type: { type: 'string', default: 'default', tsType: "'primary' | 'default' | 'dashed' | 'text' | 'link'" },
    danger: { type: 'boolean', default: false },
    size: { type: 'string', tsType: "'large' | 'middle' | 'small'" },
    loading: { type: 'boolean', default: false },
    icon: { type: 'string' },
    locale: { type: 'json', tsType: "import('./dropdown.js').DropdownLocale" },
  } satisfies PropDefs;

  declare menu: DropdownMenuEntry[] | { items?: DropdownMenuEntry[] } | undefined;
  declare trigger: DropdownTrigger | DropdownTrigger[];
  declare placement: DropdownPlacement;
  declare arrow: boolean;
  declare open: boolean | undefined;
  declare disabled: boolean;
  declare selectable: boolean;
  declare multiple: boolean;
  declare selectedKeys: (string | number)[] | undefined;
  declare defaultSelectedKeys: (string | number)[] | undefined;
  declare keepOpen: boolean;
  declare popupClassName: string | undefined;
  declare type: 'primary' | 'default' | 'dashed' | 'text' | 'link';
  declare danger: boolean;
  declare size: 'large' | 'middle' | 'small' | undefined;
  declare loading: boolean;
  declare icon: string | undefined;
  declare locale: DropdownLocale | undefined;

  declare _group: HTMLSpanElement | undefined;
  declare _main: HTMLElement;
  /** the main button's content (display: contents), where the slotted content goes */
  declare _label: HTMLSpanElement;
  declare _dropdown: EuiDropdown;
  declare _arrowBtn: HTMLElement;

  override render(p: DropdownButtonProps): void {
    if (!this._group) this._build();
    this.applyPart(this._group as HTMLSpanElement, this.parts({ className: p.className, style: p.style })('root', DROPDOWN_PARTS.buttonGroup));
    const look = { type: p.type, danger: p.danger, size: p.size, disabled: p.disabled };
    setProps(this._main, { ...look, loading: p.loading });
    setProps(this._arrowBtn, { ...look, icon: p.icon ?? 'chevron-down', label: this.texts('Dropdown', p.locale).more });
    const menu: Record<string, unknown> = {};
    for (const k of Object.keys(MENU_PROPS)) menu[k] = (p as Record<string, unknown>)[k];
    setProps(this._dropdown, { ...menu, classNames: p.classNames, styles: p.styles });
  }

  _build(): void {
    // the label is in the button before it connects, so the button takes it as its own content
    this._label = h('span', { className: 'contents' });
    this._main = h('eui-button', {}, [this._label]);
    this._arrowBtn = h('eui-button');
    this._dropdown = h('eui-dropdown', {
      on: {
        // the arrow is not the main action; the menu's events come from this element
        click: (e) => e.stopPropagation(),
        select: (e) => this._relay(e) && this.emit('select', (e as CustomEvent<DropdownSelectDetail>).detail),
        'open-change': (e) => this._relay(e) && this.emit('open-change', (e as CustomEvent<OpenChangeDetail>).detail),
      },
    }) as EuiDropdown;
    this._dropdown.append(this._arrowBtn);
    this._group = h('span', {}, [this._main, this._dropdown]);
    this.own(this._group);
    this.slotTarget('default', this._label);
  }

  /** An event of the inner dropdown: it stops there and fires again from this element. */
  _relay(e: Event): boolean {
    if (e.target !== this._dropdown) return false;
    e.stopPropagation();
    return true;
  }
}

/** What render() gets. */
type DropdownButtonProps = ElementProps<typeof EuiDropdownButton>;

EuiDropdownButton.define('eui-dropdown-button');
