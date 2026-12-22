// Docs light / dark switch: the choice lives in localStorage and is applied as the "dark" class on
// <html>, the same class the components react to. The demo iframe (preview.html) follows it too.
import { transitionTheme } from '@klaveriuzent/essential-ui-core/themeTransition.js';

const KEY = 'essential-docs-theme';

export function readTheme() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // storage blocked: fall back to the system setting
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyTheme(theme) {
  for (const root of themedRoots()) {
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
  }
}

/**
 * <html> of this page and of the demo iframes on it (same origin). The iframes also follow through the
 * storage event, but only after a moment: switching them here as well puts them in the same frame, so the
 * switch animation shows them already changed.
 */
function themedRoots() {
  const roots = [document.documentElement];
  for (const frame of document.querySelectorAll('iframe')) {
    try {
      const root = frame.contentDocument?.documentElement;
      if (root) roots.push(root);
    } catch {
      // another origin: it follows through the storage event
    }
  }
  return roots;
}

/**
 * Saves and applies the theme. With `from` (the switch button) the new theme spreads from there in a
 * growing circle (the library's transitionTheme); `update` runs in the same step, for the UI that shows
 * the choice (e.g. flushSync(() => setTheme(next))).
 */
export function saveTheme(theme, { from, update } = {}) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // not saved, still applied for this visit
  }
  const swap = () => {
    applyTheme(theme);
    update?.();
  };
  if (from) transitionTheme(swap, { from });
  else swap();
}

/** Keeps a page (e.g. the demo iframe) in step when another tab or the docs change the theme. */
export function followTheme() {
  applyTheme(readTheme());
  window.addEventListener('storage', (e) => e.key === KEY && applyTheme(readTheme()));
}
