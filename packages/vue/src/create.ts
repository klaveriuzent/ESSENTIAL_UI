/*
 * euiComponent(): a Vue 3 component that renders one <eui-*> Web Component.
 *
 * The behaviour (keyboard, popups, forms, a11y) lives in the element; this layer only makes it feel
 * like Vue:
 *   - props: read from the element's `static props`. Plain values (text, numbers, booleans) are
 *     written as attributes, so they are also in the server-rendered HTML (Nuxt); objects, arrays and
 *     functions are set as properties. On the server (where properties are not rendered) plain-data
 *     objects and arrays of JSON props are written as JSON attributes instead, which the element reads. `class`, `style`, `id`, `aria-*` and other attributes fall
 *     through to the element, which copies class and style onto its root part.
 *   - slots: the default slot is the element's content; a named Vue slot (#title, #extra, a tab key,
 *     ...) is passed as that element slot: each element or component in it gets slot="name", text is
 *     wrapped in a <span slot="name">.
 *   - events: the element's own CustomEvents (its `static events`) are emitted again with their detail and the original
 *     event: @change="(detail, event) => ...". event.preventDefault() still works for cancelable ones.
 *     Events of nested elements (a select inside a card) are not taken for the outer one.
 *   - v-model: per component (`models`), e.g. v-model on <EuiInput>, v-model:open on <EuiModal>.
 */
import { Comment, Fragment, Text, cloneVNode, defineComponent, getCurrentInstance, h, inject, nextTick, ref, ssrContextKey } from 'vue';
import type { DefineComponent, Prop, PropType as VuePropType, VNode } from 'vue';

/** How an element prop is written: the `type` of a `static props` entry. */
export type PropType = 'boolean' | 'string' | 'number' | 'json';

/** One entry of an element's `static props` (the fields this layer and scripts/component-types.mjs read). */
export interface PropDef {
  type: PropType;
  /** attribute name (default: the prop in kebab-case); false: property only */
  attribute?: string | false;
  default?: unknown;
  consume?: boolean;
  /** TypeScript type of the prop (scripts/component-types.mjs) */
  tsType?: string;
}

/** The element class, as far as this layer needs it: its `static props` and `static events`. */
export interface ElementClass {
  props?: Record<string, PropDef>;
  /** event name -> TypeScript type of its detail (scripts/component-types.mjs) */
  events?: Record<string, string>;
}

/** The `detail` of an element's CustomEvent (an object for the ESSENTIAL UI elements; null when none). */
export type EventDetail = Record<string, unknown> | null | undefined;

/** Emits a Vue event of the component. */
export type EmitFn = (name: string, ...args: unknown[]) => void;

/** What ComponentConfig.handle gets for each element event. */
export interface HandleContext {
  event: CustomEvent;
  name: string;
  emit: EmitFn;
  /** true when the parent listens to that Vue event (incl. v-model's update:x) */
  bound: (name: string) => boolean;
  /** the component's props (undefined: not given) */
  props: Record<string, unknown>;
}

const kebab = (s: string): string => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const camel = (s: string): string => s.replace(/-(\w)/g, (_, c: string) => c.toUpperCase());
const onName = (event: string): string => `on${camel(event).replace(/^./, (c) => c.toUpperCase())}`;

const BASE_PROPS: Record<string, PropDef> = { classNames: { type: 'json', attribute: 'class-names' }, styles: { type: 'json' } };
const VUE_TYPES: Record<PropType, VuePropType<unknown> | null> = { boolean: [Boolean, String], string: [String, Number], number: [Number, String], json: null };

export interface ModelConfig {
  /** the Vue prop ('modelValue', 'open', 'activeKey', ...) */
  prop: string;
  /** the element prop it sets ('value', 'open', 'activeKey', ...) */
  element: string;
  /** the element event that carries a new value ('input', 'change', ...) */
  event: string;
  /** the new value from the event detail (default: detail.value) */
  read?: (detail: EventDetail) => unknown;
  /** event used instead with the `.lazy` modifier (fields: 'change') */
  lazyEvent?: string;
  /** TypeScript type of the bound value (scripts/component-types.mjs) */
  tsType?: string;
  /**
   * cancel the element's own change when v-model is bound, so the bound
   * state alone decides (a checkable tag that would toggle itself)
   */
  controlled?: boolean;
  /**
   * the element shows the bound value only (text fields): under v-model (not .lazy) the value is set
   * as a property, and typed text the app does not take is put back after the update
   */
  hold?: boolean;
}

export interface ComponentConfig {
  /** the element's CustomEvents, emitted again (default: every event in the element's `static events`) */
  events?: string[];
  models?: ModelConfig[];
  /** extra handling of an event (modal / drawer closing under v-model:open) */
  handle?: (ctx: HandleContext) => void;
  /** last change to the element props; `bound` tells whether the parent listens to an event (incl. update:x) */
  mapProps?: (props: Record<string, unknown>, bound: (name: string) => boolean) => Record<string, unknown>;
  /**
   * element methods the template ref also exposes (validate, resetFields, ...): name -> TypeScript
   * type of the method (scripts/component-types.mjs)
   */
  methods?: Record<string, string>;
}

/** What a component wraps (its `__eui` property): read by scripts/component-types.mjs and tooling. */
export interface EuiComponentMeta {
  tag: string;
  defs: Record<string, PropDef>;
  models: ModelConfig[];
  events: string[];
  /** the element's `static events`: event name -> TypeScript type of its detail */
  eventTypes: Record<string, string>;
  /** element methods exposed on the template ref: name -> TypeScript type */
  methods: Record<string, string>;
}

/** What a template ref on any component gives: the <eui-*> element, focus() and blur(). */
export interface EuiExposed {
  readonly el: HTMLElement | null;
  focus(options?: FocusOptions): void;
  blur(): void;
}

/**
 * A component made by euiComponent(): any prop or listener, the element exposed, and its metadata.
 * (The components of this package have precise per-component types in lib/index.d.ts.)
 */
export type EuiComponent = DefineComponent<Record<string, unknown>, EuiExposed> & { readonly __eui: EuiComponentMeta };

/** True for a value that JSON keeps as it is: plain data, no functions, nodes, dates or class instances. */
function jsonSafe(value: unknown): boolean {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (Array.isArray(value)) return value.every(jsonSafe);
  if (typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return (proto === Object.prototype || proto === null) && Object.values(value as object).every((v) => v === undefined || jsonSafe(v));
}

/** Children of a named slot, each marked with slot="name". */
function slotted(name: string, nodes: VNode[]): VNode[] {
  const out: VNode[] = [];
  for (const node of nodes) {
    if (node.type === Comment) continue;
    if (node.type === Fragment && Array.isArray(node.children)) {
      // a fragment rendered from a slot holds normalised vnodes
      out.push(...slotted(name, node.children as VNode[]));
    } else if (node.type === Text || typeof node.children === 'string' && typeof node.type === 'symbol') {
      out.push(h('span', { slot: name }, [node]));
    } else {
      out.push(cloneVNode(node, { slot: name }));
    }
  }
  return out;
}

/**
 * @param name   Vue component name, e.g. 'EuiButton'
 * @param tag    custom element name, e.g. 'eui-button'
 * @param Element  the element class
 */
export function euiComponent(name: string, tag: string, Element: ElementClass, config: ComponentConfig = {}): EuiComponent {
  const defs: Record<string, PropDef> = { ...BASE_PROPS, ...(Element.props ?? {}) };
  const models = config.models ?? [];
  const events = config.events ?? Object.keys(Element.events ?? {});
  const modelProps = new Set(models.map((m) => m.prop));

  const props: Record<string, Prop<unknown>> = {};
  for (const [prop, def] of Object.entries(defs)) {
    if (modelProps.has(prop)) continue;
    // default undefined keeps "not given" apart from false, so presets from configure() still apply
    props[prop] = { type: VUE_TYPES[def.type] ?? null, default: undefined };
  }
  for (const m of models) {
    props[m.prop] = { type: null, default: undefined };
    if (m.prop === 'modelValue') props.modelModifiers = { type: Object, default: () => ({}) };
  }

  const emits = [...new Set([...events, ...models.map((m) => `update:${m.prop}`)])];

  const component = defineComponent({
    name,
    props,
    emits,
    setup(p, { slots, emit, expose }) {
      const host = ref<HTMLElement | null>(null);
      const vm = getCurrentInstance();
      // server rendering (renderToString provides an SSR context): properties are not written there
      const ssr = inject(ssrContextKey, null) != null;
      /** True when the parent listens to `name` (incl. v-model's update:x). */
      // Vue keeps listeners on the vnode as onOk / onOpenChange, and v-model:open as onUpdate:open
      const bound = (eventName: string): boolean => {
        const key = eventName.startsWith('update:') ? `onUpdate:${eventName.slice(7)}` : onName(eventName);
        return (vm?.vnode.props ?? {})[key] != null;
      };
      const exposed: EuiExposed = {
        /** the <eui-*> element */
        get el() {
          return host.value;
        },
        focus: (...a: Parameters<HTMLElement['focus']>) => host.value?.focus?.(...a),
        blur: (...a: Parameters<HTMLElement['blur']>) => host.value?.blur?.(...a),
      };
      // the element's own methods (a form's validate(), resetFields(), ...), called on the element
      for (const method of Object.keys(config.methods ?? {})) {
        Object.defineProperty(exposed, method, {
          enumerable: true,
          value: (...a: unknown[]) => (host.value as unknown as Record<string, ((...args: unknown[]) => unknown) | undefined> | null)?.[method]?.(...a),
        });
      }
      expose(exposed);

      const isLazy = (m: ModelConfig): boolean => Boolean(m.prop === 'modelValue' && (p.modelModifiers as { lazy?: boolean } | undefined)?.lazy && m.lazyEvent);
      /** v-model of a held model: its value is a property, put back when the app does not take a change */
      const holding = (m: ModelConfig): boolean => Boolean(m.hold) && !ssr && !isLazy(m) && p[m.prop] !== undefined && bound(`update:${m.prop}`);

      const listener = (eventName: string) => (event: Event): void => {
        // the element's own CustomEvent only: native events of inner parts and events bubbling up from
        // nested <eui-*> elements are not this component's
        if (!(event instanceof CustomEvent) || event.target !== host.value) return;
        const detail = event.detail as EventDetail;
        for (const m of models) {
          const trigger = isLazy(m) ? m.lazyEvent : m.event;
          if (trigger !== eventName) continue;
          const listening = bound(`update:${m.prop}`);
          if (m.controlled && listening && event.cancelable) event.preventDefault();
          const held = holding(m);
          emit(`update:${m.prop}`, m.read ? m.read(detail) : detail?.value);
          if (held) {
            // after Vue's update: a value the app kept (rejected or unchanged) replaces the typed text
            void nextTick(() => {
              const el = host.value as (HTMLElement & { value?: unknown }) | null;
              const want = p[m.prop];
              if (el && want !== undefined && el.value !== (want == null ? '' : String(want))) el.value = want;
            });
          }
        }
        config.handle?.({ event, name: eventName, emit, bound, props: p });
        if (events.includes(eventName)) emit(eventName, detail, event);
      };
      const listeners: Record<string, (event: Event) => void> = {};
      const wanted = new Set([...events, ...models.flatMap((m) => [m.event, m.lazyEvent].filter((e): e is string => Boolean(e)))]);
      for (const e of wanted) listeners[onName(e)] = listener(e);

      return () => {
        let values: Record<string, unknown> = {};
        for (const prop of Object.keys(defs)) if (!modelProps.has(prop) && p[prop] !== undefined) values[prop] = p[prop];
        const asProperty = new Set<string>();
        for (const m of models) {
          if (p[m.prop] === undefined) continue;
          values[m.element] = p[m.prop];
          if (holding(m)) asProperty.add(m.element);
        }
        if (config.mapProps) values = config.mapProps(values, bound);

        const data: Record<string, unknown> = { ref: host, ...listeners };
        for (const [prop, value] of Object.entries(values)) {
          const def = defs[prop];
          const attr = def && def.attribute !== false ? def.attribute || kebab(prop) : null;
          const plain = value === null || ['string', 'number', 'boolean'].includes(typeof value);
          if (attr && plain && !asProperty.has(prop)) {
            // ^ forces the attribute; "false" is the element's spelling of an explicit false
            data[`^${attr}`] = value === true ? '' : value === false ? 'false' : value === null ? null : String(value);
          } else if (ssr && attr && def?.type === 'json' && jsonSafe(value)) {
            data[`^${attr}`] = JSON.stringify(value);
          } else {
            data[`.${prop}`] = value;
          }
        }

        const children: VNode[] = [];
        for (const [slot, fn] of Object.entries(slots)) {
          if (!fn) continue;
          const nodes = fn();
          if (slot === 'default') children.push(...nodes);
          else children.push(...slotted(slot, nodes));
        }
        return h(tag, data, children);
      };
    },
  });
  // what the component wraps, for scripts/component-types.mjs (types) and tooling
  const meta: EuiComponentMeta = { tag, defs, models, events, eventTypes: { ...(Element.events ?? {}) }, methods: { ...(config.methods ?? {}) } };
  Object.defineProperty(component, '__eui', { value: meta });
  return component as EuiComponent;
}
