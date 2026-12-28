// Theme colors -> CSS variables (plain .js so tests can import it).

// theme keys -> CSS variables of src/theme.css
export const THEME_VARS = {
  primary: '--color-primary',
  secondary: '--color-secondary',
  success: '--color-success',
  info: '--color-info',
  warning: '--color-warning',
  danger: '--color-danger',
  primaryLight: '--color-primary-light',
  secondaryLight: '--color-secondary-light',
  successLight: '--color-success-light',
  infoLight: '--color-info-light',
  dangerLight: '--color-danger-light',
  primaryStrong: '--color-primary-strong',
  secondaryStrong: '--color-secondary-strong',
  successStrong: '--color-success-strong',
  dangerStrong: '--color-danger-strong',
  page: '--color-page',
  pageDark: '--color-page-dark',
  surface: '--color-surface',
  surfaceDark: '--color-surface-dark',
  sidebar: '--color-sidebar',
  sidebarDark: '--color-sidebar-dark',
  line: '--color-line',
  lineDark: '--color-line-dark',
  lineField: '--color-line-field',
  lineFieldDark: '--color-line-field-dark',
  ink: '--color-ink',
  inkDark: '--color-ink-dark',
  fontFamily: '--font-sans',
  // shape and density
  radiusSm: '--radius-sm',
  radiusMd: '--radius-md',
  radiusLg: '--radius-lg',
  radiusXl: '--radius-xl',
  // the Tailwind spacing step (default 0.25rem): heights, paddings and gaps are multiples of it, so a
  // smaller value makes everything inside denser, a larger one roomier
  spacing: '--spacing',
  // badge count size, tuned for the default font; adjust both for another font (see theme.css)
  badgeSize: '--badge-size',
  badgeFontSize: '--badge-font-size',
};

// borderRadius: one value (the medium radius, default 0.375rem) that scales the others with it;
// radiusSm / radiusLg / ... given next to it still win
const RADIUS_SCALE = { radiusSm: 2 / 3, radiusMd: 1, radiusLg: 4 / 3, radiusXl: 2 } satisfies Partial<Record<ThemeKey, number>>;

// a brand color given without its dark-mode text shade gets a lighter mix of itself
// and a darker one for text on its own tint
const STRONG_OF = { primary: 'primaryStrong', secondary: 'secondaryStrong', success: 'successStrong', danger: 'dangerStrong' } satisfies Partial<Record<ThemeKey, ThemeKey>>;
const LIGHT_OF = { primary: 'primaryLight', secondary: 'secondaryLight', success: 'successLight', info: 'infoLight', danger: 'dangerLight' } satisfies Partial<Record<ThemeKey, ThemeKey>>;

export type ThemeKey = keyof typeof THEME_VARS;

/**
 * A theme: colors, font and shape. Numbers are pixels ({ radiusMd: 8, spacing: 3 }).
 * `borderRadius` sets the medium radius and scales the others with it.
 */
export type Theme = { [K in ThemeKey]?: string | number | null } & { borderRadius?: string | number | null };

/** A text color that is the base color in light mode and its -light shade in dark mode. */
const fgVar = (key: 'primary' | 'secondary' | 'success' | 'danger'): string =>
  `color-mix(in oklab, var(--color-${key}) calc(100% - var(--eui-dark, 0) * 100%), var(--color-${key}-light))`;

// THEME_VARS looked up by any key of a theme object (a key it does not know gives undefined)
const VAR_OF: Record<string, string | undefined> = THEME_VARS;

/**
 * CSS variables for a theme object ({ primary: '#7c3aed', ... }).
 * @returns e.g. { '--color-primary': '#7c3aed', ... }
 */
export function themeVars(theme: Theme | null | undefined): Record<string, string> {
  const vars: Record<string, string> = {};
  if (!theme) return vars;
  if (theme.borderRadius != null && theme.borderRadius !== '') {
    const r = typeof theme.borderRadius === 'number' ? `${theme.borderRadius}px` : theme.borderRadius;
    for (const [key, f] of Object.entries(RADIUS_SCALE) as [ThemeKey, number][]) vars[THEME_VARS[key]] = f === 1 ? r : `calc(${r} * ${+f.toFixed(4)})`;
  }
  for (const [key, value] of Object.entries(theme)) {
    // numbers are pixels: { radiusMd: 8, spacing: 3 }
    if (value != null && value !== '' && VAR_OF[key]) vars[VAR_OF[key]] = typeof value === 'number' ? `${value}px` : value;
  }
  // the bare `rounded` class follows the small radius
  if (vars['--radius-sm']) vars['--radius'] = vars['--radius-sm'];
  for (const [base, light] of Object.entries(LIGHT_OF) as [ThemeKey, ThemeKey][]) {
    if (theme[base] && !theme[light]) vars[THEME_VARS[light]] = `color-mix(in oklab, ${theme[base]} 55%, white)`;
  }
  for (const [base, strong] of Object.entries(STRONG_OF) as [ThemeKey, ThemeKey][]) {
    if (theme[base] && !theme[strong]) vars[THEME_VARS[strong]] = `color-mix(in oklab, ${theme[base]} 78%, black)`;
  }
  // Inline text colors (--fg-*) resolve at :root, so they are set again here, next to the overrides. They
  // must still switch with the mode like theme.css does (base color in light mode, the -light shade in
  // dark mode): --eui-dark (0 / 1, set by theme.css on :root / .eui-light / .dark) picks one of the two.
  for (const key of ['primary', 'secondary', 'success', 'danger'] as const) {
    if (vars[THEME_VARS[key]]) vars[`--fg-${key}`] = fgVar(key);
  }
  return vars;
}
