/*
 * Base class of every <eui-*> element.
 *
 * Light DOM, no shadow root: the app's Tailwind classes, `classNames`, data-slot selectors and plain
 * CSS reach every part, like in the React components.
 *
 * Host and root: the <eui-*> host itself takes no room (display: contents, from host.css). Its
 * `class` and `style` are mirrored onto the root part, so <eui-button class="w-full"> works like
 * className in React, also when a framework changes the class later.
 *
 * Content: children written inside the element are "slotted" into the right part (the label of a
 * button, the body of a card; children with slot="title" go to the title, and so on). Frameworks
 * keep references to those nodes and insert, move and remove them later, so the host's
 * appendChild / insertBefore / removeChild / replaceChild / textContent are redirected to the slot
 * the node belongs to, and changes made through the nodes themselves (node.after(), node.remove())
 * are picked up by a MutationObserver. Angular, Vue, Svelte, Blazor and server-rendered pages can all
 * render content into the elements.
 *
 * Props: declared in `static props` ({ name: { type, attribute?, default? } }). Each one is both an
 * attribute (kebab-case) and a property; a property set from JS wins over the attribute. JSON props
 * (options, columns, classNames, ...) also accept a JSON string attribute, handy in Razor pages.
 * A preset from configure() / <eui-config-provider> sits under them.
 */
import { mergeProps, slots as partHelpers } from '@klaveriuzent/essential-ui-core/slots.js';
import type { Slot, SlotOptions } from '@klaveriuzent/essential-ui-core/slots.js';
import { mergeLocale } from '@klaveriuzent/essential-ui-core/locale/merge.js';
import type { enUS } from '@klaveriuzent/essential-ui-core/locale/en_US.js';
import { configFor, live } from './config.ts';
import type { ResolvedConfig } from './config.ts';
import { applyPart } from './dom.ts';
import type { PartProps } from './dom.ts';

/** How an attribute value is read: 'json' takes JSON (or the plain string when it is not JSON). */
export type PropType = 'boolean' | 'string' | 'number' | 'json';

/** One entry of `static props`. */
export interface PropDef {
  type: PropType;
  /** the attribute name (default: the prop name in kebab-case); false: a property only */
  attribute?: string | false;
  /** the value when neither the element nor a preset gives one */
  default?: unknown;
  /**
   * the attribute is read and then removed from the host (for names that are also global HTML
   * attributes, such as title, which would otherwise show the browser's own tooltip)
   */
  consume?: boolean;
  /**
   * the prop's TypeScript type, when it is narrower than `type` gives (a union of strings, an object
   * shape); the class declares the prop with this type and scripts/element-types.mjs checks that it does.
   * Global types only (string, Node, Date, Record<...>): it is checked against the built declarations.
   */
  tsType?: string;
}

/** The `static props` of an element: { name: PropDef }. Write it with `satisfies PropDefs` to keep the literal types. */
export type PropDefs = Record<string, PropDef>;

/**
 * The `static events` of an element: { 'event-name': TypeScript type of its `detail` }, as a type
 * string like a prop's tsType ('{ open: boolean }', "import('./select.js').SelectChangeDetail",
 * 'null' for an event fired without a detail). Metadata only: scripts/element-types.mjs checks it against
 * the element's emit() calls, and the Vue package types its event handlers with it.
 * Write it with `satisfies EventDefs`.
 */
export type EventDefs = Record<string, string>;

/** detail of the open-change / after-open-change events */
export interface OpenChangeDetail {
  open: boolean;
}

/** detail of a cancelable close event fired by a close button: the click that asked for it */
export interface CloseDetail<E extends Event = Event> {
  event: E;
}

/** Classes per part name ({ root: '...', icon: '...' }); every element has this prop. */
export type PartClassNames = Record<string, string>;
/** Style objects per part name ({ root: { padding: 8 } }); every element has this prop. */
export type PartStyles = Record<string, Record<string, string | number>>;

/** HTMLElement members that are also element props: the element keeps the DOM's declaration. */
export type DomMemberProp = 'title' | 'lang' | 'dir' | 'id' | 'slot' | 'hidden' | 'translate' | 'accessKey' | 'inputMode' | 'nonce';

/** What render() and parts() get besides the element's own props: the host's class and style, and the part maps. */
export type HostProps = {
  /** the host's class attribute */
  className?: string;
  /** the host's inline style */
  style?: Record<string, string>;
  classNames?: PartClassNames;
  styles?: PartStyles;
};

/** An element class, as seen from its static side. */
export interface EuiElementClass<E extends EuiElement = EuiElement> {
  props: PropDefs;
  events: EventDefs;
  prototype: E;
}

/**
 * The props an element's render() receives: every key of its `static props`, typed as the class
 * declares it (DOM members such as title may also be undefined), plus HostProps. Write
 * `override render(p: ElementProps<typeof EuiButton>)`.
 */
export type ElementProps<C extends EuiElementClass> = {
  [K in keyof C['props'] & keyof C['prototype']]: K extends DomMemberProp ? C['prototype'][K] | undefined : C['prototype'][K];
} & HostProps;

/** The English texts of every component (enUS from the core package), by component name. */
export type ComponentTextsMap = typeof enUS;
/** The `static defaultTexts` of an element: the English texts of the components it shows. */
export type DefaultTexts = { [N in keyof ComponentTextsMap]?: ComponentTextsMap[N] };

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

const PARSE: Record<PropType, (value: string | null) => unknown> = {
  boolean: (v) => (v === null ? undefined : v !== 'false'),
  string: (v) => (v === null ? undefined : v),
  number: (v) => (v === null || v.trim() === '' ? undefined : Number(v)),
  json: (v) => {
    if (v === null || v.trim() === '') return undefined;
    try {
      return JSON.parse(v);
    } catch {
      return v;
    }
  },
};

const BASE_PROPS: PropDefs = {
  classNames: { type: 'json', attribute: 'class-names' },
  styles: { type: 'json' },
};

// Importing must also work where there is no DOM (server rendering in Angular, SvelteKit, Nuxt or
// .NET prerendering): the classes are then defined on a stand-in and never registered.
const HAS_DOM = typeof HTMLElement !== 'undefined' && typeof Node !== 'undefined';
const Base: typeof HTMLElement = HAS_DOM ? HTMLElement : (class {} as unknown as typeof HTMLElement);

interface NativeNodeMethods {
  appendChild: (this: Node, node: Node) => Node;
  insertBefore: (this: Node, node: Node, child: Node | null) => Node;
  removeChild: (this: Node, child: Node) => Node;
  replaceChild: (this: Node, node: Node, child: Node) => Node;
}

/** The native node methods, so the redirected ones on the host can still reach them. */
const native: NativeNodeMethods = HAS_DOM
  ? {
      appendChild: Node.prototype.appendChild,
      insertBefore: Node.prototype.insertBefore,
      removeChild: Node.prototype.removeChild,
      replaceChild: Node.prototype.replaceChild,
    }
  : // never called without a DOM: no element is created there
    ({} as NativeNodeMethods);

/** One slot: its content nodes and the element they live in. */
interface SlotEntry {
  nodes: Node[];
  target: Element | null;
}

/** Optional hooks of a subclass, declared here so `override connected() {...}` is checked. */
export interface EuiElement {
  /** Called at the end of every connectedCallback. */
  connected?(): void;
  /** Called at the end of every disconnectedCallback. */
  disconnected?(): void;
}

export class EuiElement extends Base {
  static props: PropDefs = {};
  /** the CustomEvents the element fires, with the type of their detail (see EventDefs) */
  static events: EventDefs = {};
  /** data-slot name of the root part, e.g. 'button' */
  static part = '';
  /** key of the component in configure({ components }), e.g. 'Button' */
  static preset = '';
  /** keys whose presets sit under `preset`, nearest first, e.g. ['Input'] for 'Input.Password' */
  static basePresets: string[] = [];
  /**
   * The English default texts the element reads with texts(name), by component name. Each element
   * imports only its own components' texts, one core file each, so the bundle carries only the texts
   * of the elements in it (not the whole enUS pack):
   *   import alertTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Alert.js';
   *   static override defaultTexts = { Alert: alertTexts };
   * An element that also shows another component's texts lists that one too ({ Table, Spin, Pagination }).
   * configure({ locale }), <eui-config-provider locale> and the `locale` prop sit on top, as before.
   * Icons: draw fixed icons with svgIcon(Shape) imported from the core icons.js; icon="name" props go
   * through icon() of ./icons.ts, which loads the full icon set on first use of a name it does not hold.
   */
  static defaultTexts: DefaultTexts = {};

  // Props of every element, created at runtime by define(); `declare` keeps them off the instance.
  declare classNames: PartClassNames | undefined;
  declare styles: PartStyles | undefined;

  /** values set as properties (a write is followed by requestUpdate(), which drops the resolved props) */
  declare _own: Record<string, unknown>;
  /** values read from consumed attributes */
  declare _consumed: Record<string, unknown>;
  /** slot name -> { nodes, target } */
  declare _slotMap: Map<string, SlotEntry>;
  /** nodes the element made itself */
  declare _managed: WeakSet<Node>;
  /** parts the element removed itself (their removal is not a reason to render again) */
  declare _dropped: WeakSet<Node>;
  /** where content waits while its slot has no target */
  declare _holder: DocumentFragment;
  declare _ready: boolean;
  declare _queued: boolean;
  declare _pending: Promise<void> | null;
  declare _internal: number;
  declare _observer: MutationObserver | undefined;
  /** watches the slot attribute of slotted content (see _observeTargets) */
  declare _renames: MutationObserver | undefined;
  /** the resolved props, until something they depend on changes (see _invalidate) */
  declare _cache: Record<string, unknown> | null | undefined;
  declare _cfg: ResolvedConfig | null | undefined;
  /** JSON attributes already parsed: name -> [attribute text, value] */
  declare _json: Map<string, [string | null, unknown]>;

  static get observedAttributes(): string[] {
    const all = { ...BASE_PROPS, ...this.props };
    return ['class', 'style', ...Object.entries(all).filter(([, d]) => d.attribute !== false).map(([n, d]) => d.attribute || kebab(n))];
  }

  /**
   * Registers the element (once) and creates its property accessors.
   */
  static define(tag: string): void {
    const all = { ...BASE_PROPS, ...this.props };
    for (const name of Object.keys(all)) {
      if (Object.prototype.hasOwnProperty.call(this.prototype, name)) continue;
      Object.defineProperty(this.prototype, name, {
        configurable: true,
        get(this: EuiElement) {
          return this.prop(name);
        },
        set(this: EuiElement, value: unknown) {
          this._own[name] = value;
          this.requestUpdate();
        },
      });
    }
    if (HAS_DOM && typeof customElements !== 'undefined' && !customElements.get(tag)) customElements.define(tag, this);
  }

  constructor() {
    super();
    this._own = {};
    this._consumed = {};
    this._json = new Map();
    this._slotMap = new Map();
    this._managed = new WeakSet();
    this._dropped = new WeakSet();
    this._holder = document.createDocumentFragment();
    this._ready = false;
    this._queued = false;
    this._pending = null;
    this._internal = 0;
  }

  connectedCallback(): void {
    if (!this.hasAttribute('data-eui-host')) this.setAttribute('data-eui-host', '');
    live.add(this);
    if (!this._ready) {
      // Properties set before the element was defined (a framework rendered it before this script
      // loaded) are own properties of the instance that hide the class accessors: move them over.
      const all = { ...BASE_PROPS, ...(this.constructor as typeof EuiElement).props };
      const self = this as unknown as Record<string, unknown>;
      for (const name of Object.keys(all)) {
        if (!Object.prototype.hasOwnProperty.call(this, name)) continue;
        const value = self[name];
        delete self[name];
        self[name] = value;
      }
      // first connection: take the children written inside the element
      const initial = [...this.childNodes].filter((n) => !this._managed.has(n));
      this._ready = true;
      for (const n of initial) this._assign(n, null);
      this._observer = new MutationObserver((records) => this._onMutations(records));
    }
    this._consumeAttributes();
    this.requestUpdate();
    this.connected?.();
  }

  disconnectedCallback(): void {
    live.delete(this);
    this.disconnected?.();
  }

  attributeChangedCallback(name: string): void {
    this._invalidate();
    if (this._internal) return;
    const def = this._defForAttribute(name);
    if (def?.[1].consume && this.hasAttribute(name)) this._consumeAttributes();
    this.requestUpdate();
  }

  // ---------- props

  _defForAttribute(attr: string): [string, PropDef] | undefined {
    const all = { ...BASE_PROPS, ...(this.constructor as typeof EuiElement).props };
    return Object.entries(all).find(([n, d]) => (d.attribute || kebab(n)) === attr);
  }

  _consumeAttributes(): void {
    const { props } = this.constructor as typeof EuiElement;
    for (const [name, def] of Object.entries(props)) {
      if (!def.consume) continue;
      const attr = def.attribute || kebab(name);
      if (!this.hasAttribute(attr)) continue;
      this._consumed[name] = PARSE[def.type](this.getAttribute(attr));
      this._internal++;
      this.removeAttribute(attr);
      this._internal--;
    }
  }

  /**
   * One prop: the property value, else the attribute, else the preset, else the default.
   * prop('loading') has the type the class declares for `loading`.
   */
  prop<K extends keyof this & string>(name: K): this[K];
  prop(name: string): unknown;
  prop(name: string): unknown {
    return this._resolve()[name];
  }

  /** All props, with the preset from configure() / <eui-config-provider> under them. */
  get props(): Record<string, unknown> {
    return { ...this._resolve() };
  }

  /** Drops the resolved props and settings: the next read works them out again. */
  _invalidate(): void {
    this._cache = null;
    this._cfg = null;
  }

  /** A JSON attribute's value, parsed once per attribute text. */
  _parseJson(attr: string): unknown {
    const raw = this.getAttribute(attr);
    if (this._json.get(attr)?.[0] !== raw) this._json.set(attr, [raw, PARSE.json(raw)]);
    return this._json.get(attr)?.[1];
  }

  // Resolved once and kept until a property, attribute, preset or provider changes: prop() is also
  // read in pointer and click handlers.
  _resolve(): Record<string, unknown> {
    if (this._cache) return this._cache;
    const C = this.constructor as typeof EuiElement;
    const all = { ...BASE_PROPS, ...C.props };
    const own: Record<string, unknown> = {};
    for (const [name, def] of Object.entries(all)) {
      let value = Object.prototype.hasOwnProperty.call(this._own, name) ? this._own[name] : undefined;
      if (value === undefined && def.attribute !== false) {
        const attr = def.attribute || kebab(name);
        value = def.consume ? this._consumed[name] : def.type === 'json' ? this._parseJson(attr) : PARSE[def.type](this.getAttribute(attr));
      }
      if (value !== undefined) own[name] = value;
    }
    const cls = this.getAttribute('class');
    if (cls) own.className = cls;
    const style = this._hostStyle();
    if (style) own.style = style;
    const config = this.config;
    const preset = C.basePresets.reduce<Record<string, unknown> | undefined>((acc, key) => mergeProps(config.components[key], acc ?? {}), C.preset ? config.components[C.preset] : undefined);
    const merged: Record<string, unknown> = mergeProps(preset, own);
    for (const [name, def] of Object.entries(all)) if (merged[name] === undefined && def.default !== undefined) merged[name] = def.default;
    return (this._cache = merged);
  }

  /** The settings that apply to this element (global configure() plus surrounding providers). */
  get config(): ResolvedConfig {
    return (this._cfg ??= configFor(this));
  }

  /**
   * A component's texts: the English defaults (the element's `static defaultTexts[name]`, the same as
   * enUS[name] from the core package), then the locale from configure() / <eui-config-provider>, then
   * the element's own `locale` prop.
   * texts('Alert', p.locale) has the type of enUS.Alert.
   * @param name  component name; defaults to the element's preset key
   * @param own  the element's own texts (its `locale` prop)
   */
  texts<N extends keyof ComponentTextsMap>(name: N, own?: Record<string, unknown> | null): ComponentTextsMap[N];
  texts(name?: string, own?: Record<string, unknown> | null): Record<string, unknown>;
  texts(name: string = (this.constructor as typeof EuiElement).preset, own: Record<string, unknown> | null | undefined = undefined): Record<string, unknown> {
    const defaults = ((this.constructor as typeof EuiElement).defaultTexts as Record<string, Record<string, unknown> | undefined>)[name];
    return mergeLocale(defaults, this.config.locale[name], own);
  }

  _hostStyle(): Record<string, string> | undefined {
    const s = this.style;
    if (!s || !s.length) return undefined;
    const out: Record<string, string> = {};
    for (let i = 0; i < s.length; i++) out[s[i]] = s.getPropertyValue(s[i]);
    return out;
  }

  // ---------- rendering

  /** Schedules a render (batched in a microtask). */
  requestUpdate(): void {
    // every change goes through here (props, attributes, configure(), providers, connecting)
    this._invalidate();
    if (this._queued) return;
    this._queued = true;
    this._pending = Promise.resolve().then(() => {
      this._queued = false;
      if (this.isConnected) this._render();
    });
  }

  /** Resolves after the pending render. */
  get updateComplete(): Promise<void> {
    return this._pending ?? Promise.resolve();
  }

  _render(): void {
    this._internal++;
    try {
      this.render(this.props);
    } finally {
      this._internal--;
    }
  }

  /**
   * Draws the element. Subclasses keep references to the elements they made and update them, so
   * focus and the slotted content stay where they are.
   * Subclasses type the parameter: `override render(p: ElementProps<typeof EuiButton>)`.
   */
  render(_props: Record<string, unknown>): void {}

  /**
   * Part helper for this render: part(name, baseClass, baseStyle) -> { 'data-slot', className, style }.
   */
  parts(props: SlotOptions): Slot {
    return partHelpers((this.constructor as typeof EuiElement).part, props);
  }

  /**
   * Applies a part's data-slot / class / style to an element.
   */
  applyPart(el: HTMLElement | SVGElement, part: PartProps): void {
    applyPart(el, part);
  }

  /**
   * Adds an element the component made itself to the host (at the end, or before `ref`).
   */
  own<T extends Node>(node: T, ref: Node | null = null): T {
    this._managed.add(node);
    if (node.parentNode !== this || (ref && node.nextSibling !== ref)) native.insertBefore.call(this, node, ref && ref.parentNode === this ? ref : null);
    return node;
  }

  /**
   * Removes an element the component made itself.
   */
  drop(node: Node | null | undefined): void {
    if (!node?.parentNode) return;
    this._dropped.add(node);
    native.removeChild.call(node.parentNode, node);
  }

  /**
   * Marks a node as made by the component (when it is placed somewhere other than the host).
   */
  mark<T extends Node>(node: T): T {
    this._managed.add(node);
    return node;
  }

  /**
   * Fires a bubbling, composed CustomEvent. Returns false when a listener called preventDefault().
   */
  emit(name: string, detail?: unknown, { cancelable = false }: { cancelable?: boolean } = {}): boolean {
    return this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true, cancelable }));
  }

  // ---------- slotted content

  _slot(name: string): SlotEntry {
    let s = this._slotMap.get(name);
    if (!s) {
      s = { nodes: [], target: null };
      this._slotMap.set(name, s);
    }
    return s;
  }

  _slotNameOf(node: Node): string {
    return (node.nodeType === 1 && (node as Element).getAttribute('slot')) || 'default';
  }

  _findSlot(node: Node): readonly [string, SlotEntry] | null {
    for (const [name, s] of this._slotMap) if (s.nodes.includes(node)) return [name, s] as const;
    return null;
  }

  /**
   * The content nodes of a slot that are still the element's (not removed by the app).
   */
  slotted(name = 'default'): Node[] {
    const s = this._slotMap.get(name);
    if (!s) return [];
    s.nodes = s.nodes.filter((n) => n.parentNode === this._holder || (s.target && n.parentNode === s.target));
    return s.nodes;
  }

  /**
   * True when a slot holds an element or non-blank text.
   */
  hasSlotted(name = 'default'): boolean {
    return this.slotted(name).some((n) => n.nodeType === 1 || (n.nodeType === 3 && n.textContent?.trim()));
  }

  /**
   * Sets the element the content of slot `name` lives in (null: the content waits, out of the page).
   * Existing content moves there in order.
   */
  slotTarget(name: string, target: Element | null): void {
    const s = this._slot(name);
    const nodes = this.slotted(name);
    if (s.target === target) return;
    s.target = target;
    for (const n of nodes) native.appendChild.call(target ?? this._holder, n);
    this._observeTargets();
  }

  _observeTargets(): void {
    if (!this._observer) return;
    this._observer.disconnect();
    for (const s of this._slotMap.values()) if (s.target) this._observer.observe(s.target, { childList: true });
    this._observer.observe(this, { childList: true });
    // slot="..." changed on content already slotted: slotted nodes live in the targets (or the holder),
    // not in the host, so a second observer watches only the slot attribute there (cheap: nothing else
    // is reported). Renames not delivered yet are handled before it starts over.
    const renames = (this._renames ??= new MutationObserver((records) => this._onMutations(records)));
    const pending = renames.takeRecords();
    renames.disconnect();
    const opts: MutationObserverInit = { attributes: true, attributeFilter: ['slot'], subtree: true };
    for (const s of this._slotMap.values()) if (s.target) renames.observe(s.target, opts);
    renames.observe(this._holder, opts);
    if (pending.length) this._onMutations(pending);
  }

  /**
   * Puts `node` in its slot, before `ref` (a node of the same slot) or at the end.
   */
  _assign(node: Node, ref: Node | null): void {
    if (node.nodeType === 11) {
      for (const child of [...node.childNodes]) this._assign(child, ref);
      return;
    }
    const prev = this._findSlot(node);
    if (prev) prev[1].nodes.splice(prev[1].nodes.indexOf(node), 1);
    const s = this._slot(this._slotNameOf(node));
    let at = ref ? s.nodes.indexOf(ref) : -1;
    if (at < 0) at = s.nodes.length;
    s.nodes.splice(at, 0, node);
    const parent = s.target ?? this._holder;
    const next = s.nodes.slice(at + 1).find((n) => n.parentNode === parent) ?? null;
    native.insertBefore.call(parent, node, next);
    // content added through the host: the parts around it may change (a label appears)
    if (this._ready) this.requestUpdate();
  }

  _onMutations(records: MutationRecord[]): void {
    let changed = false;
    for (const r of records) {
      // a slotted node's slot attribute changed: move it to its new slot (nested content is not ours)
      if (r.type === 'attributes') {
        const found = this._findSlot(r.target);
        if (found && found[0] !== this._slotNameOf(r.target)) {
          this._assign(r.target, null);
          changed = true;
        }
        continue;
      }
      // nodes that ended up directly in the host, or next to slotted nodes in a target
      for (const n of r.addedNodes) {
        if (this._managed.has(n) || this._findSlot(n)) continue;
        if (r.target === this) {
          this._assign(n, null);
          changed = true;
        } else {
          for (const [name, s] of this._slotMap) {
            if (s.target !== r.target) continue;
            const s2 = this._slot(name);
            const siblings = [...r.target.childNodes];
            const nextOwned = siblings.slice(siblings.indexOf(n as ChildNode) + 1).find((x) => s2.nodes.includes(x));
            s2.nodes.splice(nextOwned ? s2.nodes.indexOf(nextOwned) : s2.nodes.length, 0, n);
            changed = true;
          }
        }
      }
      // a part the component made was removed by someone else (e.g. textContent on the host)
      for (const n of r.removedNodes) {
        if (this._dropped.has(n)) this._dropped.delete(n);
        else if (this._managed.has(n) && r.target === this) changed = true;
        // slotted content removed by the app: the parts around it may change (an empty label goes)
        else if (r.target !== this && this._findSlot(n) && n.parentNode !== r.target) changed = true;
      }
    }
    if (changed) this.requestUpdate();
  }

  // ---------- redirected node methods (frameworks render content through these)

  override appendChild<T extends Node>(node: T): T {
    if (!this._ready || this._internal || this._managed.has(node)) return native.appendChild.call(this, node) as T;
    this._assign(node, null);
    return node;
  }

  override insertBefore<T extends Node>(node: T, ref: Node | null): T {
    if (!this._ready || this._internal || this._managed.has(node)) return native.insertBefore.call(this, node, ref && ref.parentNode === this ? ref : null) as T;
    if (ref && this._managed.has(ref)) ref = null;
    this._assign(node, ref && this._findSlot(ref) ? ref : null);
    return node;
  }

  override removeChild<T extends Node>(node: T): T {
    const found = this._findSlot(node);
    if (found) {
      found[1].nodes.splice(found[1].nodes.indexOf(node), 1);
      if (node.parentNode) native.removeChild.call(node.parentNode, node);
      this.requestUpdate();
      return node;
    }
    return native.removeChild.call(this, node) as T;
  }

  override replaceChild<T extends Node>(node: Node, old: T): T {
    if (this._findSlot(old)) {
      this.insertBefore(node, old);
      this.removeChild(old);
      return old;
    }
    return native.replaceChild.call(this, node, old) as T;
  }

  override get textContent(): string {
    return super.textContent;
  }

  override set textContent(value: string | null) {
    if (!this._ready) {
      super.textContent = value;
      return;
    }
    for (const n of [...this.slotted('default')]) this.removeChild(n);
    if (value) this._assign(document.createTextNode(String(value)), null);
  }
}
