/*
 * App-wide settings for the elements, the counterpart of React's <ConfigProvider>:
 *   configure({ components: { Button: { shape: 'round' } }, locale: idID, theme: { primary: '#7c3aed' } })
 * or, for one part of the page, <eui-config-provider> (see config-provider.js). The settings of the
 * nearest provider sit on top of the global ones; the props given on an element still win.
 */
import { mergeLocale } from '@klaveriuzent/essential-ui-core/locale/merge.js';
import { mergeProps } from '@klaveriuzent/essential-ui-core/slots.js';
import { themeVars } from '@klaveriuzent/essential-ui-core/theme.js';
import type { Theme } from '@klaveriuzent/essential-ui-core/theme.js';

export type { Theme };

/** Default props of one component, e.g. { shape: 'round' } for 'Button'. */
export type ComponentPreset = Record<string, unknown>;
/** Texts of one component, e.g. { close: 'Tutup' } for 'Alert'. */
export type ComponentTexts = Record<string, unknown>;

export interface EuiConfig {
  /** default props per component name ('Button', 'Card', ...) */
  components?: Record<string, ComponentPreset>;
  /** texts per component, e.g. idID / enUS from the core package */
  locale?: Record<string, ComponentTexts>;
  /** theme tokens (primary, borderRadius, spacing, ...) */
  theme?: Theme;
  /** default size of fields and buttons */
  componentSize?: 'small' | 'middle' | 'large';
}

/** The settings that apply to one element: components and locale are always there. */
export type ResolvedConfig = EuiConfig & { components: Record<string, ComponentPreset>; locale: Record<string, ComponentTexts> };

/** An element that follows the settings (re-rendered by configure() and by its providers). */
export type LiveElement = Element & { requestUpdate?(): void };

/**
 * An element that can name the element it belongs to: a popup root in <body> sets `euiOwner`
 * (see configFor), e.g. `(root as EuiOwned).euiOwner = this`.
 */
export type EuiOwned = Element & { euiOwner?: Element | null };

/**
 * An element that gives the elements inside it settings like a provider does (an <eui-form> hands its
 * size / disabled / variant to the fields inside as component presets): see configFor.
 */
export type EuiScope = Element & { euiScope?(): EuiConfig | undefined };

const globalConfig: ResolvedConfig = { components: {}, locale: {} };

/** Connected elements, so a configure() call updates the page. */
export const live = new Set<LiveElement>();

/**
 * Merges settings into the global configuration and re-renders every element on the page.
 */
export function configure(config: EuiConfig): void {
  if (config.components) {
    for (const [name, preset] of Object.entries(config.components)) {
      globalConfig.components[name] = mergeProps(globalConfig.components[name], preset);
    }
  }
  if (config.locale) {
    for (const [name, texts] of Object.entries(config.locale)) globalConfig.locale[name] = mergeLocale(globalConfig.locale[name], texts);
  }
  if (config.componentSize !== undefined) globalConfig.componentSize = config.componentSize;
  if (config.theme) globalConfig.theme = { ...globalConfig.theme, ...config.theme };
  if (config.theme && typeof document !== 'undefined') {
    for (const [name, value] of Object.entries(themeVars(config.theme))) document.documentElement.style.setProperty(name, value);
  }
  for (const el of live) el.requestUpdate?.();
}

/** The current global settings (read-only view). */
export const getConfig = (): ResolvedConfig => globalConfig;

/**
 * Settings for one element: the global ones with every <eui-config-provider> around it on top
 * (inner providers win). `theme` holds the merged theme tokens, for popups that render outside the
 * provider (in <body>) and copy themeVars(theme) onto themselves.
 * A popup root in <body> may set the JS property `euiOwner` to the element it belongs to: elements
 * inside the popup (slotted content, inner buttons) then read the owner's providers.
 * An element with an `euiScope()` method (see EuiScope) counts as a provider too.
 */
export function configFor(el: Element): ResolvedConfig {
  const chain: Element[] = [];
  for (let n: Element | null = el.parentElement; n; n = (n as EuiOwned).euiOwner ?? n.parentElement) if (n.localName === 'eui-config-provider' || typeof (n as EuiScope).euiScope === 'function') chain.unshift(n);
  let out = globalConfig;
  for (const provider of chain) {
    // undefined while the provider is not defined yet (its script has not run)
    const own = provider.localName === 'eui-config-provider' ? (provider as Element & { config?: EuiConfig }).config : (provider as EuiScope).euiScope?.();
    if (!own) continue;
    out = { ...out, components: { ...out.components }, locale: { ...out.locale }, theme: own.theme ? { ...out.theme, ...own.theme } : out.theme };
    for (const [name, preset] of Object.entries(own.components ?? {})) out.components[name] = mergeProps(out.components[name], preset);
    for (const [name, texts] of Object.entries(own.locale ?? {})) out.locale[name] = mergeLocale(out.locale[name], texts);
    if (own.componentSize !== undefined) out.componentSize = own.componentSize;
  }
  return out;
}
