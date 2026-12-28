import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { backgroundColor, backgroundLook } from '@klaveriuzent/essential-ui-core/recipes/background.js';

describe('backgroundColor', () => {
  it('theme names become variables, presets hex, CSS colors pass', () => {
    assert.equal(backgroundColor('primary'), 'var(--color-primary)');
    assert.equal(backgroundColor('purple'), '#a855f7');
    for (const c of ['#7c3aed', 'rgb(1 2 3 / 50%)', 'hsl(210, 50%, 40%)', 'oklch(0.7 0.1 200)', 'var(--brand)', 'color-mix(in srgb, red 40%, blue)', 'transparent', 'teal'])
      assert.equal(backgroundColor(c), c, c);
  });

  it('refuses anything that could load a file or add CSS', () => {
    for (const c of [
      'url(https://evil.example/x.png)',
      'red), url(https://evil.example/x.png',
      'image-set("x.png" 1x)',
      'red; position: fixed',
      'red}body{display:none',
      '"red"',
      "'red'",
      'rgb(1,2,3',
      'red)',
      'attr(data-x)',
      'expression(alert(1))',
      'x'.repeat(81),
      '',
      '   ',
      null,
      42,
    ])
      assert.equal(backgroundColor(c), null, String(c));
  });
});

describe('backgroundLook', () => {
  it('dots by default: a faint ink pattern that follows dark mode, nothing faded', () => {
    const look = backgroundLook();
    assert.match(look.paint.style.backgroundImage, /^radial-gradient\(circle, currentColor 1px, transparent 1\.5px\)$/);
    assert.equal(look.paint.style.backgroundSize, '20px 20px');
    assert.match(look.paint.className, /text-ink\/30/);
    assert.match(look.paint.className, /dark:text-ink-dark\/30/);
    assert.equal(look.layer.style.opacity, '1');
    assert.equal(look.layer.style.maskImage, undefined);
    assert.equal(look.grain, null);
    assert.match(look.layer.className, /pointer-events-none/);
    assert.match(look.root, /isolate/);
  });

  it('a colored pattern uses the color and a lower strength', () => {
    const look = backgroundLook({ variant: 'grid', colors: ['primary'], size: 32 });
    assert.equal(look.paint.style.backgroundImage, 'linear-gradient(to right, var(--color-primary) 1px, transparent 1px), linear-gradient(to bottom, var(--color-primary) 1px, transparent 1px)');
    assert.equal(look.paint.style.backgroundSize, '32px 32px');
    assert.doesNotMatch(look.paint.className, /text-ink/);
    assert.equal(look.layer.style.opacity, '0.5');
  });

  it('lines take an angle; patterns never animate', () => {
    const look = backgroundLook({ variant: 'lines', angle: -30, animated: true });
    assert.equal(look.paint.style.backgroundImage, 'repeating-linear-gradient(-30deg, currentColor 0 1px, transparent 1px 12px)');
    assert.doesNotMatch(look.paint.className, /background-pan|background-aurora/);
    assert.equal(look.paint.style.animationDuration, undefined);
  });

  it('gradient: default colors, one color is doubled, animated with speed', () => {
    assert.equal(backgroundLook({ variant: 'gradient' }).paint.style.backgroundImage, 'linear-gradient(135deg, var(--color-primary), var(--color-info))');
    assert.equal(backgroundLook({ variant: 'gradient', colors: ['tomato'] }).paint.style.backgroundImage, 'linear-gradient(135deg, tomato, tomato)');
    const moving = backgroundLook({ variant: 'gradient', animated: true, speed: 2 });
    assert.match(moving.paint.className, /background-pan/);
    assert.equal(moving.paint.style.animationDuration, '8.00s');
  });

  it('mesh and aurora: one spot per color; aurora is oversized and blurred', () => {
    const mesh = backgroundLook({ variant: 'mesh', colors: ['tomato', 'teal', 'url(x)'] });
    assert.equal((mesh.paint.style.backgroundImage.match(/radial-gradient/g) ?? []).length, 2);
    assert.equal(mesh.layer.style.opacity, '0.6');
    const aurora = backgroundLook({ variant: 'aurora', animated: true });
    assert.match(aurora.paint.className, /-inset-1\/4/);
    assert.match(aurora.paint.className, /blur-2xl/);
    assert.match(aurora.paint.className, /background-aurora/);
    assert.equal(aurora.layer.style.opacity, '0.5');
  });

  it('plus and waves: the color fills the box, a fixed inline SVG shape is the mask', () => {
    const plus = backgroundLook({ variant: 'plus' });
    assert.equal(plus.paint.style.backgroundColor, 'currentColor');
    assert.match(plus.paint.style.maskImage, /^url\("data:image\/svg\+xml,/);
    assert.equal(plus.paint.style.WebkitMaskImage, plus.paint.style.maskImage);
    assert.equal(plus.paint.style.maskSize, '24px 24px');
    assert.equal(plus.paint.style.maskRepeat, 'repeat');
    assert.match(plus.paint.className, /text-ink\/30/);
    const waves = backgroundLook({ variant: 'waves', colors: ['info'], size: 30 });
    assert.equal(waves.paint.style.backgroundColor, 'var(--color-info)');
    assert.equal(waves.paint.style.maskSize, '60px 18px');
    assert.notEqual(waves.paint.style.maskImage, plus.paint.style.maskImage);
    assert.equal(waves.layer.style.opacity, '0.5');
    assert.equal(backgroundLook({ variant: 'waves', animated: true }).paint.style.animationDuration, undefined);
  });

  it('stars: two fixed star sets as variables; twinkle only when animated', () => {
    const still = backgroundLook({ variant: 'stars' });
    assert.match(still.paint.className, /background-stars/);
    assert.doesNotMatch(still.paint.className, /background-twinkle/);
    assert.match(still.paint.className, /dark:text-white\/80/);
    assert.equal((still.paint.style['--background-stars-a'].match(/radial-gradient/g) ?? []).length, 7);
    assert.notEqual(still.paint.style['--background-stars-a'], still.paint.style['--background-stars-b']);
    assert.equal(still.paint.style['--background-stars-size'], '240px 240px');
    assert.deepEqual(backgroundLook({ variant: 'stars' }), still);
    const moving = backgroundLook({ variant: 'stars', animated: true, speed: 2, colors: ['#fff'] });
    assert.match(moving.paint.className, /background-twinkle/);
    assert.equal(moving.paint.style['--background-twinkle'], '2.00s');
    assert.match(moving.paint.style['--background-stars-b'], /#fff 0 /);
    assert.doesNotMatch(moving.paint.className, /text-ink/);
  });

  it('spotlight: a glow from the top; a second color is a brighter core; breathes when animated', () => {
    const one = backgroundLook({ variant: 'spotlight' });
    assert.equal(one.paint.style.backgroundImage, 'radial-gradient(ellipse 70% 60% at 50% 0%, var(--color-primary), transparent 70%)');
    assert.equal(one.layer.style.opacity, '0.45');
    const two = backgroundLook({ variant: 'spotlight', colors: ['primary', 'info'], animated: true });
    assert.match(two.paint.style.backgroundImage, /^radial-gradient\(ellipse 35% 30% at 50% 0%, var\(--color-info\)/);
    assert.match(two.paint.className, /background-breathe/);
    assert.equal(two.paint.style.animationDuration, '8.00s');
  });

  it('only bad colors given: falls back to the defaults', () => {
    assert.equal(backgroundLook({ variant: 'gradient', colors: ['url(x)'] }).paint.style.backgroundImage, 'linear-gradient(135deg, var(--color-primary), var(--color-info))');
    assert.match(backgroundLook({ variant: 'dots', colors: ['url(x)'] }).paint.style.backgroundImage, /currentColor/);
  });

  it('fade masks the layer and the grain; grain true or a strength', () => {
    const look = backgroundLook({ fade: 'edges', grain: true });
    assert.match(look.layer.style.maskImage, /^radial-gradient\(ellipse at center, #000 30%/);
    assert.equal(look.layer.style.WebkitMaskImage, look.layer.style.maskImage);
    assert.equal(look.grain.style.opacity, '0.35');
    assert.equal(look.grain.style.maskImage, look.layer.style.maskImage);
    assert.match(look.grain.style.backgroundImage, /^url\("data:image\/svg\+xml,/);
    assert.equal(backgroundLook({ grain: 0.2 }).grain.style.opacity, '0.2');
    assert.equal(backgroundLook({ grain: 0 }).grain, null);
  });

  it('out-of-range and unknown values are kept sensible', () => {
    const look = backgroundLook({ variant: 'nope', fade: 'sideways', opacity: 7, size: 1, speed: 0, animated: true });
    assert.match(look.paint.style.backgroundImage, /^radial-gradient/);
    assert.equal(look.layer.style.maskImage, undefined);
    assert.equal(look.layer.style.opacity, '1');
    assert.equal(look.paint.style.backgroundSize, '4px 4px');
    assert.equal(backgroundLook({ variant: 'gradient', animated: true, speed: 0 }).paint.style.animationDuration, '160.00s');
    assert.equal(backgroundLook({ opacity: -1 }).layer.style.opacity, '0');
    assert.equal(backgroundLook({ grain: 5 }).grain.style.opacity, '1');
  });

  it('paused holds the movement of the paint and its star layers; only when animated', () => {
    for (const variant of ['stars', 'gradient', 'spotlight', 'mesh', 'aurora']) {
      const look = backgroundLook({ variant, animated: true, paused: true });
      assert.match(look.paint.className, /\bbackground-paused\b/, variant);
      assert.doesNotMatch(backgroundLook({ variant, animated: true }).paint.className, /background-paused/, variant);
    }
    assert.doesNotMatch(backgroundLook({ variant: 'aurora', paused: true }).paint.className, /background-paused/);
    assert.doesNotMatch(backgroundLook({ variant: 'dots', animated: true, paused: true }).paint.className, /background-paused/);
  });

  it('scrim: a dark veil, true or a strength, never faded', () => {
    assert.equal(backgroundLook().scrim, null);
    const look = backgroundLook({ variant: 'gradient', scrim: true, fade: 'edges' });
    assert.match(look.scrim.className, /bg-black/);
    assert.match(look.scrim.className, /pointer-events-none/);
    assert.equal(look.scrim.style.opacity, '0.4');
    assert.equal(look.scrim.style.maskImage, undefined);
    assert.equal(backgroundLook({ scrim: 0.6 }).scrim.style.opacity, '0.6');
    assert.equal(backgroundLook({ scrim: 3 }).scrim.style.opacity, '1');
    assert.equal(backgroundLook({ scrim: 0 }).scrim, null);
    assert.equal(backgroundLook({ scrim: Number.NaN }).scrim, null);
  });

  it('the root does not clip; the layers clip to its corners and hide in forced colors and print', () => {
    const look = backgroundLook({ grain: true, scrim: true });
    assert.doesNotMatch(look.root, /overflow-hidden/);
    assert.match(look.layer.className, /overflow-hidden/);
    for (const cls of [look.layer.className, look.grain.className, look.scrim.className]) {
      assert.match(cls, /rounded-\[inherit\]/);
      assert.match(cls, /forced-colors:hidden/);
      assert.match(cls, /print:hidden/);
    }
  });
});

describe('Background CSS (theme.css)', () => {
  const css = readFileSync(new URL('../../packages/core/src/theme.css', import.meta.url), 'utf8');

  it('paused stops the paint and both star layers without a jump (play state, not removal)', () => {
    assert.match(css, /\.background-paused,\s*\.background-paused::before,\s*\.background-paused::after\s*\{\s*animation-play-state: paused;/);
  });

  it('reduced motion stops every animation, the star pseudo layers included', () => {
    const rule = css.match(/@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*?)\n  \}/);
    assert.ok(rule, 'reduce-motion rule');
    assert.match(rule[1], /::before/);
    assert.match(rule[1], /::after/);
    assert.match(rule[1], /animation-duration: 0\.01ms !important/);
    assert.match(rule[1], /animation-iteration-count: 1 !important/);
  });

  it('aurora only shifts (no rotate or scale on the blurred layer)', () => {
    const frames = css.match(/@keyframes background-aurora\s*\{([\s\S]*?)\n  \}/);
    assert.ok(frames);
    assert.doesNotMatch(frames[1], /rotate|scale/);
  });
});
