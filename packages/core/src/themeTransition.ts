// Animated light / dark switch: the new look spreads in a growing circle from a point (the switch button)
// over a still picture of the old one, with the browser's View Transitions API. Framework-free:
//   setDarkMode(true, { from: button })                       // the "dark" class on <html>, animated
//   transitionTheme(() => flushSync(() => setTheme('dark')), { from: event.currentTarget })
// Browsers without view transitions, and the system "reduce motion" setting, switch at once.
// theme.css holds the matching CSS (.eui-theme-switching).

/** A point on the screen (viewport pixels). */
export interface ThemeTransitionPoint {
  x: number;
  y: number;
}

export interface ThemeTransitionOptions {
  /**
   * Where the circle starts: an element (its middle, e.g. the switch button) or a point. Left out: the
   * middle of the window.
   */
  from?: Element | ThemeTransitionPoint | null;
  /** Length of the animation in ms. @default 700 */
  duration?: number;
  /** CSS easing of the animation. @default 'ease-in-out' */
  easing?: string;
}

/** The class on <html> while a switch runs; theme.css turns off the default cross-fade under it. */
export const THEME_SWITCHING_CLASS = 'eui-theme-switching';

/** Length of the switch animation (ms) when no duration is given. */
export const THEME_TRANSITION_MS = 700;

type ViewTransitionLike = { ready: Promise<unknown>; finished: Promise<unknown> };
type DocumentWithTransitions = Document & { startViewTransition?: (update: () => void) => ViewTransitionLike };

/** The start point of the circle, in viewport pixels. */
function originOf(from: ThemeTransitionOptions['from']): ThemeTransitionPoint {
  if (from && typeof (from as Element).getBoundingClientRect === 'function') {
    const box = (from as Element).getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  }
  if (from && Number.isFinite((from as ThemeTransitionPoint).x) && Number.isFinite((from as ThemeTransitionPoint).y)) return from as ThemeTransitionPoint;
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

/**
 * Runs `update` (the change of theme: a class, CSS variables, a state update rendered synchronously) as
 * an animated switch. `update` must change the page before it returns; with React, wrap the state update
 * in flushSync. Resolves when the animation has ended (at once when it does not run).
 */
export function transitionTheme(update: () => void, options: ThemeTransitionOptions = {}): Promise<void> {
  if (typeof document === 'undefined') {
    update();
    return Promise.resolve();
  }
  const doc = document as DocumentWithTransitions;
  const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || typeof doc.startViewTransition !== 'function') {
    update();
    return Promise.resolve();
  }
  const { x, y } = originOf(options.from);
  // radius that reaches the farthest corner of the window
  const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const root = document.documentElement;
  root.classList.add(THEME_SWITCHING_CLASS);
  const transition = doc.startViewTransition.call(doc, update);
  transition.ready
    .then(() =>
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: options.duration ?? THEME_TRANSITION_MS, easing: options.easing ?? 'ease-in-out', pseudoElement: '::view-transition-new(root)' }
      )
    )
    .catch(() => {});
  return transition.finished.then(
    () => root.classList.remove(THEME_SWITCHING_CLASS),
    () => root.classList.remove(THEME_SWITCHING_CLASS)
  );
}

/**
 * Turns dark mode on or off for the whole page (the "dark" class and color-scheme on <html>), animated
 * from `options.from`. Does nothing when the page already is in that mode.
 */
export function setDarkMode(dark: boolean, options: ThemeTransitionOptions = {}): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();
  const root = document.documentElement;
  if (root.classList.contains('dark') === dark) return Promise.resolve();
  return transitionTheme(() => {
    root.classList.toggle('dark', dark);
    root.style.colorScheme = dark ? 'dark' : 'light';
  }, options);
}
