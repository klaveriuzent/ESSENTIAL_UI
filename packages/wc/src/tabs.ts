/*
 * <eui-tabs>: the Tabs component as a custom element.
 *   <eui-tabs items='[{"key":"general","label":"General"},{"key":"items","label":"Items","icon":"list"}]'>
 *     <div slot="general">Requester, cost center, ...</div>
 *     <div slot="items">Office chairs, printer toner, ...</div>
 *     <eui-button slot="extra" size="small">Export</eui-button>
 *   </eui-tabs>
 * Props: items (JSON: [{ key, label, children?, icon?, disabled?, disabledReason?, status?, labelText?,
 * closable?, className?, style?, classNames? { tab, panel }, styles? { tab, panel } }], icon = built-in
 * icon name, children = plain text panel content, disabledReason = why a disabled tab is off (hover text
 * and screen readers), status = 'error' | 'dirty' (a dot for errors / unsaved changes in the panel),
 * labelText = the name used in the × label), active-key (controlled: the tabs show this key and only report clicks),
 * default-active-key, type ('pills' default | 'line' | 'card' | 'editable-card' | 'segmented'), size,
 * tab-position, centered, hide-add, destroy-on-hidden (or destroy-inactive-tab-pane), indicator (JSON,
 * false | { size, align }), locale (JSON, { close, tab, add, scrollBack, scrollForward, error, dirty }).
 * Panel content: children with slot="<item key>" go into that item's panel (recommended for server
 * rendered pages). Every panel is in the page and inactive ones are `hidden`, so fields inside keep
 * their values and are posted with their form. destroy-on-hidden takes the content of inactive panels
 * out of the page instead (it is kept and comes back when its tab is chosen again).
 * Slots: slot="extra" or slot="extra-right" (right of the tab bar), slot="extra-left"
 * (tabBarExtraContent { left, right }). Item keys named like these slots are not available.
 * Parts: root, nav, list, item, tab, indicator, extra, add, remove, scroll, status, panels, panel
 * (data-slot="tabs", "tabs-nav", ...); the active tab and its item carry data-active.
 * Keyboard: arrow keys move to the previous / next enabled tab (wrapping), Home / End to the first /
 * last, and the moved-to tab is chosen and focused. Delete closes the focused tab of editable-card
 * (when closable); after a close, focus goes to the active tab, or the + button when no tab is left.
 * Tabs that do not fit get scroll arrows at the ends of the strip (for the pointer) and faded edges.
 * Events:
 *   `change`     detail { activeKey }: another tab was chosen (onChange)
 *   `tab-click`  detail { key }: an enabled tab was clicked, also the active one
 *   `edit`       detail { targetKey, action: 'add' | 'remove' } (onEdit, editable-card): the + or ×
 *                was pressed (or Delete on a tab). The app adds or removes the item. preventDefault()
 *                on a remove keeps the tab; otherwise closing the active tab then moves to its
 *                neighbour (with a `change`), unless the handler already chose another tab.
 */
import {
  TABS_PARTS,
  tabsAddClass,
  tabsClosable,
  tabsExtraClass,
  tabsFadeClass,
  tabsIndicatorClass,
  tabsInkStyle,
  tabsItemClass,
  tabsKeyTarget,
  tabsListClass,
  tabsMode,
  tabsNavClass,
  tabsNeighbour,
  tabsOverflow,
  tabsOverflowSame,
  tabsPanelsClass,
  tabsRootClass,
  tabsScrollBy,
  tabsScrollClass,
  tabsScrollIntoList,
  tabsStatusClass,
  tabsTabClass,
  tabsThumbClass,
} from '@klaveriuzent/essential-ui-core/recipes/tabs.js';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Plus, X } from '@klaveriuzent/essential-ui-core/icons.js';
import type { TabsInkBox, TabsOverflow, TabStatus } from '@klaveriuzent/essential-ui-core/recipes/tabs.js';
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
  disabledReason?: string;
  status?: TabStatus;
  labelText?: string;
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
  /** dot of a tab with a status */
  status: HTMLSpanElement;
  /** hidden text read as the tab's description (status, disabled reason) */
  note: HTMLSpanElement;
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
        "Array<{ key: string; label?: string; children?: string; icon?: string; disabled?: boolean; disabledReason?: string; status?: 'error' | 'dirty'; labelText?: string; closable?: boolean; className?: string; style?: Record<string, string | number>; classNames?: { tab?: string; panel?: string }; styles?: { tab?: Record<string, string | number>; panel?: Record<string, string | number> } }>",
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
    locale: {
      type: 'json',
      tsType: '{ close?: string | ((label: string) => string); tab?: string; add?: string; scrollBack?: string; scrollForward?: string; error?: string; dirty?: string }',
    },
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
  declare locale:
    | { close?: string | ((label: string) => string); tab?: string; add?: string; scrollBack?: string; scrollForward?: string; error?: string; dirty?: string }
    | undefined;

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
  /** which ends of the tab strip have tabs out of view */
  declare _overflow: TabsOverflow;
  /** key of the tab just closed: focus goes to the active tab once it has left items */
  declare _closed: string | null;
  declare _scrollBack: HTMLButtonElement;
  declare _scrollForward: HTMLButtonElement;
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
    this._overflow = { start: false, end: false };
    this._closed = null;
  }

  override connected(): void {
    if (typeof ResizeObserver !== 'undefined' && !this._resize)
      this._resize = new ResizeObserver(() => {
        this._measure();
        this._checkOverflow();
      });
    // observe again after a reconnect (disconnected() stopped it)
    this._observed = undefined;
  }

  /** Updates the overflow state (scroll arrows, faded edges); re-renders only when it changed. */
  _checkOverflow(): void {
    const vertical = this.prop('tabPosition') === 'left' || this.prop('tabPosition') === 'right';
    const next = tabsOverflow(this._list, vertical);
    if (tabsOverflowSame(this._overflow, next)) return;
    this._overflow = next;
    this.requestUpdate();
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
    if (key === this._activeKey || this._items.find((i) => i.key === key)?.disabled) return;
    if (this.prop('activeKey') === undefined) this._current = key;
    this.emit('change', { activeKey: key } satisfies TabsChangeDetail);
    this.requestUpdate();
  }

  /**
   * Reports the close first (a cancelable `edit`): preventDefault() keeps the tab. Otherwise, when the
   * closed tab is still the active one, moves to its neighbour (next, else previous).
   */
  _remove(key: string): void {
    const neighbour = key === this._activeKey ? tabsNeighbour(this._items, key) : undefined;
    if (!this.emit('edit', { targetKey: key, action: 'remove' } satisfies TabsEditDetail, { cancelable: true })) return;
    this._closed = key;
    if (neighbour && this._activeKey === key) this._select(neighbour.key);
    this.requestUpdate();
  }

  _onKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Delete') {
      // Delete closes the focused tab when it can be closed
      const key = [...this._tabs].find(([, t]) => t.tab === e.target)?.[0];
      const item = key === undefined ? undefined : this._items.find((i) => i.key === key);
      if (item && tabsClosable(this.prop('type'), item)) {
        e.preventDefault();
        this._remove(item.key);
      }
      return;
    }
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
            if (this._items.find((i) => i.key === key)?.disabled) return;
            this.emit('tab-click', { key } satisfies TabsTabClickDetail);
            this._select(key);
          },
        },
      });
      // tabindex -1: one Tab stop for the tab list; Delete closes the focused tab
      const remove = h('button', { attrs: { type: 'button', tabindex: '-1' }, on: { click: () => this._remove(key) } }, [svgIcon(X, { className: TABS_PARTS.removeIcon })]);
      const panel = h('div', { attrs: { role: 'tabpanel' } });
      const status = h('span', { attrs: { 'aria-hidden': 'true' } });
      const note = h('span', { attrs: { hidden: true } });
      t = { item: h('div', {}, [tab]), tab, remove, status, note, panel, panelText: this.mark(document.createTextNode('')) };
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
    const vertical = this.prop('tabPosition') === 'left' || this.prop('tabPosition') === 'right';
    tabsScrollIntoList(this._list, this._tabs.get(this._activeKey ?? '')?.tab, vertical);
  }

  override render(p: ElementProps<typeof EuiTabs>): void {
    if (!this._root) {
      this._root = h('div');
      this._nav = h('div');
      this._list = h('div', { attrs: { role: 'tablist' }, on: { keydown: (e) => this._onKeyDown(e), scroll: () => this._checkOverflow() } });
      // scroll arrows, for the pointer only: the arrow keys already reach every tab
      const vert = () => this.prop('tabPosition') === 'left' || this.prop('tabPosition') === 'right';
      this._scrollBack = h('button', { attrs: { type: 'button', tabindex: '-1' }, on: { click: () => tabsScrollBy(this._list, -1, vert()) } });
      this._scrollForward = h('button', { attrs: { type: 'button', tabindex: '-1' }, on: { click: () => tabsScrollBy(this._list, 1, vert()) } });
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
      const closable = tabsClosable(type, item);
      const disabled = !!item.disabled;
      const reason = disabled && item.disabledReason ? String(item.disabledReason) : null;
      const status = item.status === 'error' || item.status === 'dirty' ? item.status : null;
      const note = [status ? texts[status] : '', reason ?? ''].filter(Boolean).join('. ');
      const noteId = `${this._id}-note-${item.key}`;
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
        // only point at a panel that is in the page (destroy-on-hidden takes inactive ones out)
        'aria-controls': active || !destroy ? `${this._id}-panel-${item.key}` : null,
        'data-active': active || null,
        tabindex: active ? '0' : '-1',
        // aria-disabled, not disabled: the tab stays readable and its reason shows on hover
        'aria-disabled': disabled ? 'true' : null,
        'aria-describedby': note ? noteId : null,
        'aria-keyshortcuts': closable ? 'Delete' : null,
        title: reason,
      });
      if (tab.disabled) tab.disabled = false;
      if (t.iconName !== item.icon) {
        t.iconEl?.remove();
        t.iconEl = item.icon ? builtInIcon(item.icon) : null;
        t.iconName = item.icon;
      }
      const label = item.label ?? '';
      const kids: Node[] = t.iconEl ? [t.iconEl] : [];
      if (label) {
        const old = [...tab.childNodes].find((n) => n.nodeType === 3 && n.textContent === label);
        kids.push(old ?? document.createTextNode(label));
      }
      if (status) {
        this.applyPart(t.status, part('status', tabsStatusClass(status)));
        kids.push(t.status);
      }
      if (kids.length !== tab.childNodes.length || kids.some((k, i) => tab.childNodes[i] !== k)) tab.replaceChildren(...kids);

      // hidden description: status and disabled reason
      if (note) {
        t.note.id = noteId;
        t.note.textContent = note;
      }

      // × of editable-card tabs
      if (closable) {
        const close = texts.close;
        this.applyPart(t.remove, part('remove', TABS_PARTS.remove));
        const name = item.labelText ?? (label || texts.tab);
        t.remove.setAttribute('aria-label', typeof close === 'function' ? close(name) : String(close));
      }
      const itemKids: HTMLElement[] = [tab];
      if (note) itemKids.push(t.note);
      if (closable) itemKids.push(t.remove);
      arrange(t.item, itemKids, [t.note, t.remove]);
      return t.item;
    });

    // ink bar of the line type, or the sliding background of pills / segmented
    const inkStyle = thumb ? this._ink : tabsInkStyle(this._ink, p.indicator, vertical);
    const showInk = slides && !!inkStyle;
    if (showInk) this.applyPart(this._indicator, part('indicator', thumb ? tabsThumbClass(type) : tabsIndicatorClass(tabPosition), inkStyle as TabsInkBox));
    arrange(this._list, showInk ? [...boxes, this._indicator] : boxes, [...[...this._tabs.values()].map((t) => t.item), this._indicator]);
    this.applyPart(this._list, part('list', tw(tabsListClass({ type, tabPosition, centered: p.centered }), tabsFadeClass(this._overflow, vertical))));
    this._list.setAttribute('aria-orientation', vertical ? 'vertical' : 'horizontal');

    // tab bar
    const showAdd = type === 'editable-card' && !p.hideAdd;
    if (showAdd) {
      this.applyPart(this._add, part('add', tabsAddClass(vertical)));
      this._add.setAttribute('aria-label', texts.add);
    }
    const overflow = this._overflow;
    const showScroll = overflow.start || overflow.end;
    if (showScroll) {
      for (const [btn, dir] of [
        [this._scrollBack, -1],
        [this._scrollForward, 1],
      ] as const) {
        this.applyPart(btn, part('scroll', tabsScrollClass(vertical)));
        btn.setAttribute('aria-label', dir < 0 ? texts.scrollBack : texts.scrollForward);
        btn.disabled = dir < 0 ? !overflow.start : !overflow.end;
        const shape = dir < 0 ? (vertical ? ChevronUp : ChevronLeft) : vertical ? ChevronDown : ChevronRight;
        if (btn.dataset.icon !== String(shape === ChevronUp || shape === ChevronDown) + dir) {
          btn.dataset.icon = String(shape === ChevronUp || shape === ChevronDown) + dir;
          btn.replaceChildren(svgIcon(shape, { className: TABS_PARTS.scrollIcon }));
        }
      }
    }
    this.applyPart(this._nav, part('nav', tabsNavClass({ type, tabPosition })));
    const navKids = [
      hasLeft ? this._extraLeft : null,
      showScroll ? this._scrollBack : null,
      this._list,
      showScroll ? this._scrollForward : null,
      showAdd ? this._add : null,
      hasRight ? this._extraRight : null,
    ].filter((x) => !!x);
    arrange(this._nav, navKids as HTMLElement[], [this._extraLeft, this._scrollBack, this._scrollForward, this._add, this._extraRight]);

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
    const activeTab = slides ? (this._tabs.get(activeKey ?? '')?.tab ?? null) : null;
    if (this._resize && this._observed !== activeTab) {
      this._resize.disconnect();
      this._resize.observe(this._list);
      if (activeTab) this._resize.observe(activeTab);
      this._observed = activeTab;
    }
    const key = `${activeKey}|${type}|${tabPosition}|${size}|${items.length}|${slides}`;
    if (this._measuredKey !== key) {
      this._measuredKey = key;
      // bring the active tab into view for every type (also card / editable-card, indicator false)
      this._scrollIntoList();
      if (slides) this._measure();
    }
    this._checkOverflow();

    // after a close (× or Delete), once the tab has left items: focus the active tab, or the + button
    // when no tab is left, so focus does not fall to the page; not when the user focused elsewhere
    const closed = this._closed;
    if (closed !== null && !items.some((i) => i.key === closed)) {
      this._closed = null;
      const focused = document.activeElement;
      if (!focused || focused === document.body || this.contains(focused)) {
        const target = this._tabs.get(activeKey ?? '')?.tab ?? (showAdd ? this._add : null);
        target?.focus();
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
