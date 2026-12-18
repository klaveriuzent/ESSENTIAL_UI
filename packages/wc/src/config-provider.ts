/*
 * <eui-config-provider> settings for the elements inside it (the counterpart of React's ConfigProvider):
 *   <eui-config-provider theme='{"primary":"#7c3aed","borderRadius":8}' components='{"Button":{"shape":"round"}}'>
 *     ...
 *   </eui-config-provider>
 * theme sets CSS variables on the provider, so everything inside (popups included, as they read the
 * same variables) follows. Nested providers merge per setting; the props on an element still win.
 */
import { themeVars } from '@klaveriuzent/essential-ui-core/theme.js';
import type { Theme } from '@klaveriuzent/essential-ui-core/theme.js';
import { live } from './config.ts';
import type { EuiConfig } from './config.ts';

const HAS_DOM = typeof HTMLElement !== 'undefined';
// without a DOM the class is defined on a stand-in that is never registered (see base.ts)
const Base: typeof HTMLElement = HAS_DOM ? HTMLElement : (class {} as unknown as typeof HTMLElement);

/** A JSON attribute; the caller says what it holds. */
const parse = (v: string | null): unknown => {
  if (v === null || v.trim() === '') return undefined;
  try {
    return JSON.parse(v);
  } catch {
    return undefined;
  }
};

export class EuiConfigProvider extends Base {
  static observedAttributes = ['theme', 'components', 'locale', 'component-size'];

  /** settings given as properties */
  declare _own: EuiConfig;
  /** the theme variables last set on the provider */
  declare _vars: string[] | undefined;

  constructor() {
    super();
    this._own = {};
  }

  /** The provider's settings: { theme, components, locale, componentSize }. */
  get config(): EuiConfig {
    return {
      theme: this._own.theme ?? (parse(this.getAttribute('theme')) as EuiConfig['theme']),
      components: this._own.components ?? (parse(this.getAttribute('components')) as EuiConfig['components']),
      locale: this._own.locale ?? (parse(this.getAttribute('locale')) as EuiConfig['locale']),
      componentSize: this._own.componentSize ?? ((this.getAttribute('component-size') || undefined) as EuiConfig['componentSize']),
    };
  }

  set theme(v: Theme | undefined) {
    this._own.theme = v;
    this._update();
  }
  get theme(): Theme | undefined {
    return this.config.theme;
  }
  set components(v: EuiConfig['components']) {
    this._own.components = v;
    this._update();
  }
  get components(): EuiConfig['components'] {
    return this.config.components;
  }
  set locale(v: EuiConfig['locale']) {
    this._own.locale = v;
    this._update();
  }
  get locale(): EuiConfig['locale'] {
    return this.config.locale;
  }
  set componentSize(v: EuiConfig['componentSize']) {
    this._own.componentSize = v;
    this._update();
  }
  get componentSize(): EuiConfig['componentSize'] {
    return this.config.componentSize;
  }

  connectedCallback(): void {
    // settings set as properties before the element was defined hide the accessors: move them over
    for (const name of ['theme', 'components', 'locale', 'componentSize'] as const) {
      if (!Object.prototype.hasOwnProperty.call(this, name)) continue;
      const value = this[name];
      delete this[name];
      (this as Record<string, unknown>)[name] = value;
    }
    this.setAttribute('data-eui-host', '');
    this._update();
  }

  attributeChangedCallback(): void {
    this._update();
  }

  _update(): void {
    if (!this.isConnected) return;
    const lang = this.config.locale?.global?.lang as string | undefined;
    if (lang) this.setAttribute('lang', lang);
    // only the theme variables: the app's own inline style stays
    const vars = themeVars(this.config.theme);
    for (const name of this._vars ?? []) if (!(name in vars)) this.style.removeProperty(name);
    for (const [name, value] of Object.entries(vars)) if (this.style.getPropertyValue(name) !== value) this.style.setProperty(name, value);
    this._vars = Object.keys(vars);
    for (const el of live) if (this.contains(el)) el.requestUpdate?.();
  }
}

export function defineConfigProvider(): void {
  if (HAS_DOM && typeof customElements !== 'undefined' && !customElements.get('eui-config-provider')) customElements.define('eui-config-provider', EuiConfigProvider);
}

defineConfigProvider();
