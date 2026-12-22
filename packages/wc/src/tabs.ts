/*
 * <eui-tabs>: the Tabs component as a custom element.
 *   <eui-tabs items='[{"key":"general","label":"General"},{"key":"items","label":"Items","icon":"list"}]'>
 *     <div slot="general">Requester, cost center, ...</div>
 *     <div slot="items">Office chairs, printer toner, ...</div>
 *     <eui-button slot="extra" size="small">Export</eui-button>
 *   </eui-tabs>
 * Props: items (JSON: [{ key, label, children?, icon?, disabled?, closable?, className?, style?,
 * classNames? { tab, panel }, styles? { tab, panel } }], icon = built-in icon name, children = plain
 * text panel content), active-key (controlled: the tabs show this key and only report clicks),
 * default-active-key, type ('pills' default | 'line' | 'card' | 'editable-card' | 'segmented'), size,
 * tab-position, centered, hide-add, destroy-on-hidden (or destroy-inactive-tab-pane), indicator (JSON,
 * false | { size, align }), locale (JSON, { close, tab, add }).
 * Panel content: children with slot="<item key>" go into that item's panel (recommended for server
 * rendered pages). Every panel is in the page and inactive ones are `hidden`, so fields inside keep
 * their values and are posted with their form. destroy-on-hidden takes the content of inactive panels
 * out of the page instead (it is kept and comes back when its tab is chosen again).
 * Slots: slot="extra" or slot="extra-right" (right of the tab bar), slot="extra-left"
 * (tabBarExtraContent { left, right }). Item keys named like these slots are not available.
 * Parts: root, nav, list, item, tab, indicator, extra, add, remove, panels, panel
 * (data-slot="tabs", "tabs-nav", ...); the active tab and its item carry data-active.
 * Keyboard: arrow keys move to the previous / next enabled tab (wrapping), Home / End to the first /
 * last, and the moved-to tab is chosen and focused.
 * Events:
 *   `change`     detail { activeKey }: another tab was chosen (onChange)
 *   `tab-click`  detail { key }: an enabled tab was clicked, also the active one
 *   `edit`       detail { targetKey, action: 'add' | 'remove' } (onEdit, editable-card): the + or ×
 *                was pressed. The app adds or removes the item; closing the active tab first moves to
 *                its neighbour (with a `change`).
 */
import {
  TABS_PARTS,
  tabsAddClass,
  tabsExtraClass,
  tabsIndicatorClass,
  tabsInkStyle,
  tabsItemClass,
  tabsKeyTarget,
  tabsListClass,
  tabsMode,
  tabsNavClass,
  tabsNeighbour,
  tabsPanelsClass,
  tabsRootClass,
  tabsTabClass,
  tabsThumbClass,
} from '@klaveriuzent/essential-ui-core/recipes/tabs.js';
import { Plus, X } from '@klaveriuzent/essential-ui-core/icons.js';
import type { TabsInkBox } from '@klaveriuzent/essential-ui-core/recipes/tabs.js';
import { tw } from '@klaveriuzent/essential-ui-core/tw.js';
import type { StyleObject } from '@klaveriuzent/essential-ui-core/slots.js';
import { EuiElement } from './base.ts';
import type { ElementProps, EventDefs, PropDefs } from './base.ts';
import { h, setAttrs, setStyle, svgIcon } from './dom.ts';
import type { StyleMap } from './dom.ts';
import { icon as builtInIcon } from './icons.ts';
import tabsTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Tabs.js';

/** detail of the change event: the key of the tab now active */
export interface TabsChangeDetail {
  activeKey: string;
}
/** detail of the tab-click event: the key of the clicked tab */
export interface TabsTabClickDetail {
  key: string;
}
/** detail of the edit event (editable-card tabs): a tab's close button (remove, with its key) or the + button (add) */
export interface TabsEditDetail {
  targetKey: string | undefined;
  action: 'add' | 'remove';
}

let uid = 0;

/**
 * Puts `kids` into `parent` in this order and takes out the elements of `all` that are not in `kids`.
 */
function arrange(parent: HTMLElement, kids: HTMLElement[], all: (HTMLElement | null | undefined)[]): void {
  for (const k of all) if (k && !kids.includes(k) && k.parentNode === parent) parent.removeChild(k);
  kids.forEach((k, i) => {
    if (parent.children[i] !== k) parent.insertBefore(k, parent.children[i] ?? null);
  });
}

/** Joins style layers, or undefined when there is none. */
const joinStyles = (...layers: (StyleObject | null | undefined)[]): StyleMap | undefined => {
  const set = layers.filter(Boolean);
  return set.length ? (Object.assign({}, ...set) as StyleMap) : undefined;
};

/** One tab of `items`. */
export interface TabsItem {
  key: string;
  label?: string;
  children?: string;
  icon?: string;
  disabled?: boolean;
  closable?: boolean;
  className?: string;
  style?: Record<string, string | number>;
  classNames?: { tab?: string; panel?: string };
  styles?: { tab?: Record<string, string | number>; panel?: Record<string, string | number> };
}

/** The elements made for one tab. */
export interface TabParts {
  item: HTMLElement;
  tab: HTMLButtonElement;
  remove: HTMLElement;
  panel: HTMLElement;
  panelText: Text;
  iconName?: string;
  iconEl?: Element | null;
}

export class EuiTabs extends EuiElement {
  static override part = 'tabs';
  static override preset = 'Tabs';
  static override defaultTexts = { Tabs: tabsTexts };
  static override events = {
    change: "import('./tabs.js').TabsChangeDetail",
    'tab-click': "import('./tabs.js').TabsTabClickDetail",
    edit: "import('./tabs.js').TabsEditDetail",
  } satisfies EventDefs;
  static override props = {
    items: {
      type: 'json',
      default: [],
      tsType:
        'Array<{ key: string; label?: string; children?: string; icon?: string; disabled?: boolean; closable?: boolean; className?: string; style?: Record<string, string | number>; classNames?: { tab?: string; panel?: string }; styles?: { tab?: Record<string, string | number>; panel?: Record<string, string | number> } }>',
    },
    activeKey: { type: 'string', attribute: 'active-key' },
    defaultActiveKey: { type: 'string', attribute: 'default-active-key' },
    type: { type: 'string', default: 'pills', tsType: "'pills' | 'line' | 'card' | 'editable-card' | 'segmented'" },
    size: { type: 'string', default: 'middle', tsType: "'large' | 'middle' | 'small'" },
    tabPosition: { type: 'string', attribute: 'tab-position', default: 'top', tsType: "'top' | 'left' | 'right' | 'bottom'" },
    centered: { type: 'boolean', default: false },
    hideAdd: { type: 'boolean', attribute: 'hide-add', default: false },
    destroyOnHidden: { type: 'boolean', attribute: 'destroy-on-hidden' },
    destroyInactiveTabPane: { type: 'boolean', attribute: 'destroy-inactive-tab-pane' },
    indicator: { type: 'json', tsType: "false | { size?: number; align?: 'start' | 'center' | 'end' }" },
    locale: { type: 'json', tsType: '{ close?: string | ((label: string) => string); tab?: string; add?: string }' },
  } satisfies PropDefs;

  // Props (see button.ts): declared only, define() makes the accessors.
  declare items: TabsItem[];
  declare activeKey: string | undefined;
  declare defaultActiveKey: string | undefined;
  declare type: 'pills' | 'line' | 'card' | 'editable-card' | 'segmented';
  declare size: 'large' | 'middle' | 'small';
  declare tabPosition: 'top' | 'left' | 'right' | 'bottom';
  declare centered: boolean;
  declare hideAdd: boolean;
  declare destroyOnHidden: boolean | undefined;
  declare destroyInactiveTabPane: boolean | undefined;
  declare indicator: false | { size?: number; align?: 'start' | 'center' | 'end' } | undefined;
  declare locale: { close?: string | ((label: string) => string); tab?: string; add?: string } | undefined;

  // Internal state
  declare _id: string;
  /** active key while `active-key` is not set */
  declare _current: string | undefined;
  declare _tabs: Map<string, TabParts>;
  /** where the ink bar goes (line type) */
  declare _ink: TabsInkBox | null;
  declare _resize: ResizeObserver | undefined;
  /** the tab the ResizeObserver watches */
  declare _observed: HTMLButtonElement | null | undefined;
  declare _measuredKey: string | undefined;
  declare _root: HTMLDivElement | undefined;
  // made with _root, on the first render
  declare _nav: HTMLDivElement;
  declare _list: HTMLDivElement;
  declare _indicator: HTMLSpanElement;
  declare _add: HTMLButtonElement;
  declare _extraLeft: HTMLDivElement;
  declare _extraRight: HTMLDivElement;
  declare _panels: HTMLDivElement;

  constructor() {
    super();
    this._id = `eui-tabs-${++uid}`;
    /** active key while `active-key` is not set */
    this._current = undefined;
    this._tabs = new Map();
    this._ink = null;
  }

  override connected(): void {
    if (typeof ResizeObserver !== 'undefined' && !this._resize) this._resize = new ResizeObserver(() => this._measure());
  }

  override disconnected(): void {
    this._resize?.disconnect();
    this._observed = null;
  }

  get _items(): TabsItem[] {
    const items = this.prop('items');
    return Array.isArray(items) ? items.filter((i) => i && i.key != null).map((i) => ({ ...i, key: String(i.key) })) : [];
  }

  /**
   * The key of the active tab. When the key is not in items (e.g. the remembered tab was removed),
   * default-active-key when it is in items, else the first enabled tab.
   */
  get _activeKey(): string | undefined {
    const items = this._items;
    const has = (key: string | undefined) => key !== undefined && items.some((i) => i.key === key);
    const own = this.prop('activeKey');
    const fallback = this.prop('defaultActiveKey');
    const current = own !== undefined ? own : (this._current ?? fallback);
    if (has(current)) return current;
    return has(fallback) ? fallback : items.find((i) => !i.disabled)?.key;
  }

  _select(key: string): void {
    if (key === this._activeKey) return;
    if (this.prop('activeKey') === undefined) this._current = key;
    this.emit('change', { activeKey: key } satisfies TabsChangeDetail);
    this.requestUpdate();
  }

  _remove(key: string): void {
    if (key === this._activeKey) {
      const neighbour = tabsNeighbour(this._items, key);
      if (neighbour) this._select(neighbour.key);
    }
    this.emit('edit', { targetKey: key, action: 'remove' } satisfies TabsEditDetail);
  }

  _onKeyDown(e: KeyboardEvent): void {
    const target = tabsKeyTarget(this._items, this._activeKey, e.key);
    if (!target) return;
    e.preventDefault();
    this._select(target.key);
    this._tabs.get(target.key)?.tab.focus();
  }

  _parts(key: string): TabParts {
    let t = this._tabs.get(key);
    if (!t) {
      const tab = h('button', {
        attrs: { type: 'button', role: 'tab' },
        on: {
          click: () => {
            this.emit('tab-click', { key } satisfies TabsTabClickDetail);
            this._select(key);
          },
        },
      });
      const remove = h('button', { attrs: { type: 'button' }, on: { click: () => this._remove(key) } }, [svgIcon(X, { className: TABS_PARTS.removeIcon })]);
      const panel = h('div', { attrs: { role: 'tabpanel' } });
      t = { item: h('div', {}, [tab]), tab, remove, panel, panelText: this.mark(document.createTextNode('')) };
      this._tabs.set(key, t);
    }
    return t;
  }

  /** Whether something slides to the active tab: the ink bar (line) or the thumb (pills / segmented). */
  get _slides(): boolean {
    const { noInk, thumb } = tabsMode(this.prop('type'), this.prop('tabPosition'));
    return (!noInk || thumb) && this.prop('indicator') !== false;
  }

  /** Measures where the ink bar (line) or the thumb (pills / segmented) goes: the active tab's box. */
  _measure(): void {
    const list = this._list;
    const el = this._tabs.get(this._activeKey ?? '')?.tab;
    if (!list || !el || !el.isConnected || !this._slides) return;
    const { vertical, thumb } = tabsMode(this.prop('type'), this.prop('tabPosition'));
    const a = el.getBoundingClientRect();
    const b = list.getBoundingClientRect();
    const left = a.left - b.left + list.scrollLeft;
    const top = a.top - b.top + list.scrollTop;
    // the thumb covers the whole tab; the ink bar only needs the length along the bar
    const ink: TabsInkBox = thumb ? { left, top, width: el.offsetWidth, height: el.offsetHeight } : vertical ? { top, height: el.offsetHeight } : { left, width: el.offsetWidth };
    const prev = this._ink;
    if (!prev || Object.keys(prev).length !== Object.keys(ink).length || Object.entries(ink).some(([k, v]) => (prev as Record<string, number | undefined>)[k] !== v)) {
      this._ink = ink;
      this.requestUpdate();
    }
  }

  /** Brings the active tab into view inside the tab strip only (not the page). */
  _scrollIntoList(): void {
    const list = this._list;
    const el = this._tabs.get(this._activeKey ?? '')?.tab;
    if (!list || !el) return;
    const vertical = this.prop('tabPosition') === 'left' || this.prop('tabPosition') === 'right';
    const a = el.getBoundingClientRect();
    const b = list.getBoundingClientRect();
    if (vertical) {
      if (a.top < b.top) list.scrollTop -= b.top - a.top;
      else if (a.bottom > b.bottom) list.scrollTop += a.bottom - b.bottom;
    } else if (a.left < b.left) list.scrollLeft -= b.left - a.left;
    else if (a.right > b.right) list.scrollLeft += a.right - b.right;
  }

  override render(p: ElementProps<typeof EuiTabs>): void {
    if (!this._root) {
      this._root = h('div');
      this._nav = h('div');
      this._list = h('div', { attrs: { role: 'tablist' }, on: { keydown: (e) => this._onKeyDown(e) } });
      this._indicator = h('span', { attrs: { 'aria-hidden': 'true' } });
      this._add = h('button', { attrs: { type: 'button' }, on: { click: () => this.emit('edit', { targetKey: undefined, action: 'add' } satisfies TabsEditDetail) } }, [svgIcon(Plus, { className: TABS_PARTS.addIcon })]);
      this._extraLeft = h('div');
      this._extraRight = h('div');
      this._panels = h('div');
      this.own(this._root);
      this.slotTarget('extra-left', this._extraLeft);
    }
    const part = this.parts(p);
    const items = this._items;
    const activeKey = this._activeKey;
    const { type, size, tabPosition } = p;
    const { vertical, thumb } = tabsMode(type, tabPosition);
    const slides = this._slides;
    if (!slides) this._ink = null;
    const thumbReady = thumb && slides && !!this._ink;
    const destroy = p.destroyOnHidden ?? p.destroyInactiveTabPane;
    const texts = this.texts('Tabs', p.locale);

    // extra content: slot="extra" and slot="extra-right" both go right
    const rightName = this.hasSlotted('extra-right') ? 'extra-right' : 'extra';
    this.slotTarget(rightName, this._extraRight);
    this.slotTarget(rightName === 'extra' ? 'extra-right' : 'extra', null);
    const hasLeft = this.hasSlotted('extra-left');
    const hasRight = this.hasSlotted(rightName);
    if (hasLeft) this.applyPart(this._extraLeft, part('extra', tabsExtraClass('left', vertical)));
    if (hasRight) this.applyPart(this._extraRight, part('extra', tabsExtraClass('right', vertical)));

    // tabs
    for (const [key, t] of this._tabs) {
      if (items.some((i) => i.key === key)) continue;
      this.slotTarget(key, null);
      t.item.remove();
      t.panel.remove();
      this._tabs.delete(key);
    }
    const boxes = items.map((item) => {
      const t = this._parts(item.key);
      const active = item.key === activeKey;
      const closable = type === 'editable-card' && item.closable !== false;
      this.applyPart(t.item, part('item', tabsItemClass({ type, tabPosition, active })));
      setAttrs(t.item, { 'data-active': active || null });

      // tab button: icon + label
      const tab = t.tab;
      tab.setAttribute('data-slot', 'tabs-tab');
      tab.className = tw(part.cls('tab', tabsTabClass({ type, size, active, closable, thumbReady })), item.classNames?.tab, item.className);
      setStyle(tab, joinStyles(part.sty('tab'), item.styles?.tab, item.style));
      setAttrs(tab, {
        id: `${this._id}-tab-${item.key}`,
        'aria-selected': String(active),
        'aria-controls': `${this._id}-panel-${item.key}`,
        'data-active': active || null,
        tabindex: active ? '0' : '-1',
        disabled: !!item.disabled,
      });
      if (t.iconName !== item.icon) {
        t.iconEl?.remove();
        t.iconEl = item.icon ? builtInIcon(item.icon) : null;
        t.iconName = item.icon;
      }
      const label = item.label ?? '';
      const kids: Node[] = t.iconEl ? [t.iconEl] : [];
      if (label) kids.push(tab.lastChild?.nodeType === 3 && tab.lastChild.textContent === label ? tab.lastChild : document.createTextNode(label));
      if (kids.length !== tab.childNodes.length || kids.some((k, i) => tab.childNodes[i] !== k)) tab.replaceChildren(...kids);

      // × of editable-card tabs
      if (closable) {
        const close = texts.close;
        this.applyPart(t.remove, part('remove', TABS_PARTS.remove));
        t.remove.setAttribute('aria-label', typeof close === 'function' ? close(item.label ? label : texts.tab) : String(close));
        if (t.remove.parentNode !== t.item) t.item.append(t.remove);
      } else t.remove.remove();
      return t.item;
    });

    // ink bar of the line type, or the sliding background of pills / segmented
    const inkStyle = thumb ? this._ink : tabsInkStyle(this._ink, p.indicator, vertical);
    const showInk = slides && !!inkStyle;
    if (showInk) this.applyPart(this._indicator, part('indicator', thumb ? tabsThumbClass(type) : tabsIndicatorClass(tabPosition), inkStyle as TabsInkBox));
    arrange(this._list, showInk ? [...boxes, this._indicator] : boxes, [...[...this._tabs.values()].map((t) => t.item), this._indicator]);
    this.applyPart(this._list, part('list', tabsListClass({ type, tabPosition, centered: p.centered })));
    this._list.setAttribute('aria-orientation', vertical ? 'vertical' : 'horizontal');

    // tab bar
    const showAdd = type === 'editable-card' && !p.hideAdd;
    if (showAdd) {
      this.applyPart(this._add, part('add', tabsAddClass(vertical)));
      this._add.setAttribute('aria-label', texts.add);
    }
    this.applyPart(this._nav, part('nav', tabsNavClass({ type, tabPosition })));
    const navKids = [hasLeft ? this._extraLeft : null, this._list, showAdd ? this._add : null, hasRight ? this._extraRight : null].filter((x) => !!x);
    arrange(this._nav, navKids as HTMLElement[], [this._extraLeft, this._add, this._extraRight]);

    // panels: content from slot="<key>", else the item's text
    const panels: HTMLElement[] = [];
    for (const item of items) {
      const t = this._tabs.get(item.key) as TabParts;
      const active = item.key === activeKey;
      const shown = active || !destroy;
      this.slotTarget(item.key, shown ? t.panel : null);
      if (!shown) continue;
      const slotted = this.hasSlotted(item.key);
      t.panelText.data = slotted ? '' : String(item.children ?? '');
      if (slotted || !t.panelText.data) t.panelText.remove();
      else if (t.panelText.parentNode !== t.panel) t.panel.prepend(t.panelText);
      t.panel.setAttribute('data-slot', 'tabs-panel');
      t.panel.className = tw(part.cls('panel', TABS_PARTS.panel), item.classNames?.panel);
      setStyle(t.panel, joinStyles(part.sty('panel'), item.styles?.panel));
      setAttrs(t.panel, {
        id: `${this._id}-panel-${item.key}`,
        'aria-labelledby': `${this._id}-tab-${item.key}`,
        hidden: !active,
        tabindex: '0',
      });
      panels.push(t.panel);
    }
    arrange(this._panels, panels, [...this._tabs.values()].map((t) => t.panel));
    this.applyPart(this._panels, part('panels', tabsPanelsClass(tabPosition)));

    this.applyPart(this._root, part('root', tabsRootClass(vertical)));
    arrange(this._root, tabPosition === 'bottom' || tabPosition === 'right' ? [this._panels, this._nav] : [this._nav, this._panels], []);

    // measure the ink bar / thumb once the layout is there, and again when sizes change
    const activeTab = this._tabs.get(activeKey ?? '')?.tab ?? null;
    if (this._resize && slides && this._observed !== activeTab) {
      this._resize.disconnect();
      this._resize.observe(this._list);
      if (activeTab) this._resize.observe(activeTab);
      this._observed = activeTab;
    }
    const key = `${activeKey}|${type}|${tabPosition}|${size}|${items.length}|${slides}`;
    if (this._measuredKey !== key) {
      this._measuredKey = key;
      if (slides) {
        this._measure();
        this._scrollIntoList();
      }
    }
  }

  /**
   * Moves focus to the active tab.
   */
  override focus(options?: FocusOptions): void {
    this._tabs.get(this._activeKey ?? '')?.tab.focus(options);
  }
}

EuiTabs.define('eui-tabs');
