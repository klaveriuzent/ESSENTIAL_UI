/*
 * Animated light / dark switch (from the core package): the new look spreads in a circle from the button.
 *   import { setDarkMode } from '@klaveriuzent/essential-ui-wc/theme-transition.js';
 *   button.addEventListener('click', () => setDarkMode(!document.documentElement.classList.contains('dark'), { from: button }));
 */
export { THEME_TRANSITION_MS, setDarkMode, transitionTheme } from '@klaveriuzent/essential-ui-core/themeTransition.js';
export type { ThemeTransitionOptions, ThemeTransitionPoint } from '@klaveriuzent/essential-ui-core/themeTransition.js';
