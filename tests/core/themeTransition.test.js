import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { THEME_SWITCHING_CLASS, setDarkMode, transitionTheme } from '@klaveriuzent/essential-ui-core/themeTransition.js';

/** A minimal page: <html> with classList, style and animate(), window size and matchMedia. */
function fakePage({ viewTransitions = true, reduceMotion = false } = {}) {
  const classes = new Set();
  const animations = [];
  const root = {
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      contains: (c) => classes.has(c),
      toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)),
    },
    style: {},
    animate: (keyframes, options) => animations.push({ keyframes, options }),
  };
  const page = { classes, animations, transitions: 0, classDuringSwitch: null };
  globalThis.window = { innerWidth: 1000, innerHeight: 600, matchMedia: (q) => ({ matches: reduceMotion && q.includes('reduce') }) };
  globalThis.document = {
    documentElement: root,
    startViewTransition: viewTransitions
      ? (update) => {
          page.transitions++;
          page.classDuringSwitch = classes.has(THEME_SWITCHING_CLASS);
          update();
          return { ready: Promise.resolve(), finished: Promise.resolve() };
        }
      : undefined,
  };
  return page;
}

afterEach(() => {
  delete globalThis.window;
  delete globalThis.document;
});

describe('transitionTheme', () => {
  it('runs the update in a view transition and grows a circle from the element', async () => {
    const page = fakePage();
    let updated = false;
    const button = { getBoundingClientRect: () => ({ left: 900, top: 10, width: 40, height: 20 }) };
    await transitionTheme(() => (updated = true), { from: button, duration: 300 });
    assert.equal(updated, true);
    assert.equal(page.transitions, 1);
    assert.equal(page.classDuringSwitch, true);
    assert.equal(page.classes.has(THEME_SWITCHING_CLASS), false, 'class removed afterwards');
    const [{ keyframes, options }] = page.animations;
    const r = Math.hypot(920, 580);
    assert.deepEqual(keyframes.clipPath, ['circle(0px at 920px 20px)', `circle(${r}px at 920px 20px)`]);
    assert.equal(options.duration, 300);
    assert.equal(options.pseudoElement, '::view-transition-new(root)');
  });

  it('starts from a point, or the middle of the window', async () => {
    const page = fakePage();
    await transitionTheme(() => {}, { from: { x: 10, y: 20 } });
    await transitionTheme(() => {});
    assert.match(page.animations[0].keyframes.clipPath[0], /at 10px 20px/);
    assert.match(page.animations[1].keyframes.clipPath[0], /at 500px 300px/);
  });

  it('switches at once without view transitions or with reduced motion', async () => {
    for (const options of [{ viewTransitions: false }, { reduceMotion: true }]) {
      const page = fakePage(options);
      let updated = false;
      await transitionTheme(() => (updated = true), { from: { x: 0, y: 0 } });
      assert.equal(updated, true);
      assert.equal(page.transitions, 0);
      assert.equal(page.animations.length, 0);
    }
  });

  it('only updates when there is no document (server rendering)', async () => {
    let updated = false;
    await transitionTheme(() => (updated = true));
    assert.equal(updated, true);
  });
});

describe('setDarkMode', () => {
  it('sets the dark class and color scheme on <html>, animated, and skips a mode already on', async () => {
    const page = fakePage();
    await setDarkMode(true);
    assert.equal(page.classes.has('dark'), true);
    assert.equal(document.documentElement.style.colorScheme, 'dark');
    await setDarkMode(true);
    assert.equal(page.transitions, 1);
    await setDarkMode(false);
    assert.equal(page.classes.has('dark'), false);
    assert.equal(document.documentElement.style.colorScheme, 'light');
    assert.equal(page.transitions, 2);
  });
});
