import { useContext, useEffect, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import message from '../Message/Message.tsx';
import notification from '../Notification/Notification.tsx';
import { ConfigContext, ThemeVarsContext, mergeLocale } from './context.ts';
import type { ComponentSize, ComponentsConfig, ConfigValue, FieldVariant, IconsConfig, Locale, ThemeConfig, ThemeVars } from './context.ts';
import { setDetachedIcons } from './icons.ts';
import { setDetachedModalLocale } from '../Modal/detached.ts';
import { themeVars } from '@klaveriuzent/essential-ui-core/theme.js';
import { setDarkMode, transitionTheme } from '@klaveriuzent/essential-ui-core/themeTransition.js';
import { mergeProps } from './componentProps.ts';

export { setDarkMode, themeVars, transitionTheme };
export type { ThemeTransitionOptions, ThemeTransitionPoint } from '@klaveriuzent/essential-ui-core/themeTransition.js';
export type {
  ComponentLocale,
  ComponentLocaleProp,
  ComponentPresetName,
  ComponentSize,
  ComponentsConfig,
  ConfigValue,
  FieldStatus,
  FieldVariant,
  IconsConfig,
  Locale,
  LocaleComponentName,
  LocaleGlobal,
  ThemeConfig,
  ThemeVars,
} from './context.ts';

export interface ConfigProviderProps {
  /**
   * Texts of every component, e.g. idID or enUS. A partial object works too: { Table: { emptyText } } changes
   * only that text. global sets the number and money format (currencySymbol, groupSeparator, decimalSeparator)
   */
  locale?: Locale;
  /**
   * Default size of every field; a Form's or field's own size still wins
   * @default 'middle'
   */
  componentSize?: ComponentSize;
  /**
   * Disable every field inside
   * @default false
   */
  componentDisabled?: boolean;
  /**
   * Default look of every field
   * @default 'outlined'
   */
  variant?: FieldVariant;
  /**
   * Theme colors as CSS values: primary, success, warning, danger, info, secondary, *Light shades for dark mode
   * and *Strong shades for text on a tint of the same color (worked out when left out), page, surface, line,
   * ink (+ *Dark), fontFamily. Shape and density: borderRadius, radiusSm / radiusMd / radiusLg / radiusXl,
   * spacing. Badge count size: badgeSize, badgeFontSize. Numbers are pixels. Popups opened from inside follow
   * them too
   */
  theme?: ThemeConfig;
  /**
   * Replacements for the icons drawn inside the components, per built-in icon name: { ChevronDown: MyChevron,
   * X: MyClose, ... }. Each is a component that takes the same props as a built-in icon (className, size,
   * strokeWidth, aria-hidden, other SVG attributes); define them once, outside components. Nested providers
   * merge per name, a component's own icon props (suffixIcon, expandIcon, closeIcon, ...) still win. Also
   * applies to popups, message, notification and Modal.confirm
   */
  icons?: IconsConfig;
  /**
   * Default props per component, keyed by component name: { Button: { shape: 'round' }, Card: { variant:
   * 'outlined', classNames: { header: 'bg-page' } } }. The props given where a component is used still win;
   * className, style, classNames and styles merge (your class wins for the same property). Nested providers
   * merge per component
   */
  components?: ComponentsConfig;
  /** Content */
  children?: ReactNode;
}

/**
 * Settings for every component inside: texts (locale), default size / disabled / variant of fields,
 * and theme colors. Providers nest; the inner one wins per setting, locales merge per component.
 *
 * @param {object} locale              e.g. idID / enUS from the locale packs:
 *                                     { global?: { lang, numberLocale, currency }, [ComponentName]: texts }
 * @param {'small'|'middle'|'large'} componentSize
 * @param {boolean} componentDisabled
 * @param {'outlined'|'filled'|'underlined'|'borderless'} variant
 * @param {object} theme               { primary, success, danger, ..., fontFamily } colors as CSS values;
 *                                     applied as CSS variables on a wrapper (display: contents) and on
 *                                     popups opened from inside (they render in a portal)
 * @param {object} icons               replacements for the icons drawn inside the components, keyed by
 *                                     built-in name: { ChevronDown: MyChevron, X: MyClose, ... }. Each is a
 *                                     component that gets the same props as a built-in icon (className,
 *                                     size, strokeWidth, aria-hidden, other SVG attributes). Define them
 *                                     once (module level), not inline. Nested providers merge per name;
 *                                     a component's own icon props (suffixIcon, expandIcon, ...) still win.
 * @param {object} components          default props per component, keyed by component name:
 *                                     { Button: { shape: 'round' }, Card: { classNames: { header: '...' } } }.
 *                                     The props given where a component is used still win; className,
 *                                     style, classNames and styles merge. Nested providers merge per
 *                                     component name.
 */
export default function ConfigProvider({ locale, componentSize, componentDisabled, variant, theme, icons: iconsProp, components: componentsProp, children }: ConfigProviderProps) {
  const parent = useContext(ConfigContext);
  const icons = useStableMap(iconsProp);
  const components = useStableMap(componentsProp, 2);
  const value = useMemo(() => {
    const next: ConfigValue = { ...parent };
    if (locale) {
      next.locale = { ...parent.locale };
      // read and written by name: the built-in components and an app's own
      const texts = next.locale as Partial<Record<string, Record<string, unknown>>>;
      const parentTexts = parent.locale as Partial<Record<string, Record<string, unknown>>> | undefined;
      for (const [k, v] of Object.entries(locale)) texts[k] = mergeLocale(parentTexts?.[k], v as Record<string, unknown> | undefined);
    }
    if (componentSize !== undefined) next.componentSize = componentSize;
    if (componentDisabled !== undefined) next.componentDisabled = componentDisabled;
    if (variant !== undefined) next.variant = variant;
    if (theme) next.theme = { ...parent.theme, ...theme };
    if (icons) next.icons = { ...parent.icons, ...icons };
    if (components) {
      next.components = { ...parent.components };
      // presets by component name
      const presets = next.components as Partial<Record<string, object>>;
      const parentPresets: Partial<Record<string, object>> | undefined = parent.components;
      for (const [k, v] of Object.entries(components)) presets[k] = mergeProps(parentPresets?.[k], v as object);
    }
    return next;
  }, [parent, locale, componentSize, componentDisabled, variant, theme, icons, components]);

  // notifications, messages and Modal.confirm render in their own roots, outside this tree: hand them their texts directly
  const notificationLocale = value.locale?.Notification;
  useEffect(() => {
    if (notificationLocale) notification.config({ locale: notificationLocale });
  }, [notificationLocale]);
  const messageLocale = value.locale?.Message;
  useEffect(() => {
    if (messageLocale) message.config({ locale: messageLocale });
  }, [messageLocale]);
  const modalLocale = value.locale?.Modal;
  useEffect(() => {
    if (modalLocale) setDetachedModalLocale(modalLocale);
  }, [modalLocale]);
  // message, notification and Modal.confirm also render in their own roots
  const ownIcons = icons ? value.icons : null;
  useEffect(() => {
    if (ownIcons) setDetachedIcons(ownIcons);
  }, [ownIcons]);

  const vars = useMemo(() => (theme ? (themeVars(value.theme) as ThemeVars) : null), [theme, value.theme]);
  const lang = locale?.global?.lang;

  const content = (
    <ConfigContext.Provider value={value}>
      {vars ? <ThemeVarsContext.Provider value={vars}>{children}</ThemeVarsContext.Provider> : children}
    </ConfigContext.Provider>
  );
  if (!vars && !lang) return content;
  return (
    <div className="contents" style={vars ?? undefined} lang={lang}>
      {content}
    </div>
  );
}

/**
 * The same object while its entries stay the same, so an inline `icons={{ X: MyClose }}` does not
 * re-render every consumer. depth 2 also compares one level further down (components={{ Button: {...} }}).
 */
function useStableMap<T>(map: T, depth = 1): T {
  const ref = useRef(map);
  const prev = ref.current;
  if (prev !== map && !shallowEqual(prev, map, depth)) ref.current = map;
  return ref.current;
}

function shallowEqual(a: unknown, b: unknown, depth = 1): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const ka = Object.keys(a);
  const ra = a as Record<string, unknown>;
  const rb = b as Record<string, unknown>;
  return ka.length === Object.keys(b).length && ka.every((k) => ra[k] === rb[k] || (depth > 1 && shallowEqual(ra[k], rb[k], depth - 1)));
}

ConfigProvider.useConfig = (): ConfigValue => useContext(ConfigContext);
