import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, it } from 'node:test';
import { NAMED_SOLID_COLORS, SOLID_COLORS } from '@klaveriuzent/essential-ui-core/colors.js';
import { badgeIndicatorLook } from '@klaveriuzent/essential-ui-core/recipes/badge.js';
import { TAG_COLORS, tagLook } from '@klaveriuzent/essential-ui-core/recipes/tag.js';
import { AVATAR_GRADIENTS } from '@klaveriuzent/essential-ui-core/recipes/avatar.js';
import { spokenDuration } from '@klaveriuzent/essential-ui-core/SlaBadge/sla.js';

// colors: the theme tokens (theme.css) and the palette shades (oklch) as linear sRGB luminance
const require = createRequire(import.meta.url);
const themeCss = readFileSync(new URL('../../packages/core/src/theme.css', import.meta.url), 'utf8');
const paletteCss = readFileSync(require.resolve('tailwindcss/theme.css'), 'utf8');
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const hexLum = (hex) => lum([1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255)));
function oklchLum(L, C, H) {
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return lum(rgb.map((v) => Math.min(1, Math.max(0, v))));
}
function colorLum(name) {
  if (name === 'white') return 1;
  const token = new RegExp(`--color-${name}:\\s*(#[\\da-f]{6})`, 'i').exec(themeCss);
  if (token) return hexLum(token[1]);
  const shade = new RegExp(`--color-${name}:\\s*oklch\\(([\\d.]+)%\\s+([\\d.]+)\\s+([\\d.]+)\\)`).exec(paletteCss);
  assert.ok(shade, `unknown color ${name}`);
  return oklchLum(shade[1] / 100, Number(shade[2]), Number(shade[3]));
}
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
/** Contrast of the text on the fill of classes like 'bg-blue-600 text-white'. */
function contrastOf(classes) {
  const bg = /(?:^|\s)bg-([\w-]+)/.exec(classes)?.[1];
  const fg = /(?:^|\s)text-([\w-]+)/.exec(classes)?.[1];
  assert.ok(bg && fg, classes);
  return ratio(colorLum(bg), colorLum(fg));
}

describe('solid fills (Badge, solid Tag)', () => {
  it('every theme and preset color keeps text at 4.5:1 or more, in light and dark mode alike', () => {
    for (const [name, classes] of Object.entries({ ...SOLID_COLORS, ...NAMED_SOLID_COLORS })) {
      assert.ok(!classes.includes('dark:'), `${name}: the fill is the same in dark mode`);
      const c = contrastOf(classes);
      assert.ok(c >= 4.5, `${name} (${classes}): ${c.toFixed(2)}:1`);
    }
  });

  it('the badge count uses these fills', () => {
    for (const name of Object.keys(NAMED_SOLID_COLORS)) assert.ok(badgeIndicatorLook({ color: name }).className.includes(NAMED_SOLID_COLORS[name]), name);
  });

  it('a solid tag of every preset color keeps text at 4.5:1 or more', () => {
    for (const name of Object.keys(TAG_COLORS)) {
      const { className, style } = tagLook({ color: name, variant: 'solid' });
      assert.equal(style, undefined, name);
      const fill = className.split(' ').filter((c) => /^(bg|text)-/.test(c) && !c.startsWith('text-xs')).join(' ');
      const c = contrastOf(fill);
      assert.ok(c >= 4.5, `${name} (${fill}): ${c.toFixed(2)}:1`);
    }
  });
});

describe('Avatar gradients', () => {
  it('white initials keep 4.5:1 or more on both ends of every gradient', () => {
    for (const [name, pair] of Object.entries(AVATAR_GRADIENTS))
      for (const hex of pair) {
        const c = ratio(1, hexLum(hex));
        assert.ok(c >= 4.5, `${name} ${hex}: ${c.toFixed(2)}:1`);
      }
  });
});

describe('spokenDuration', () => {
  it('reads the two largest units in full words', () => {
    assert.equal(spokenDuration(2 * 864e5 + 5 * 36e5 + 60e3), '2 days 5 hours');
    assert.equal(spokenDuration(36e5 + 15 * 6e4), '1 hour 15 minutes');
    assert.equal(spokenDuration(-45e3), '45 seconds');
    assert.equal(spokenDuration(0), '0 seconds');
    assert.equal(spokenDuration(864e5 + 30e3), '1 day');
  });

  it('takes the words of a locale', () => {
    const words = { d: ['hari', 'hari'], h: ['jam', 'jam'], m: ['menit', 'menit'], s: ['detik', 'detik'] };
    assert.equal(spokenDuration(2 * 864e5 + 5 * 36e5, words), '2 hari 5 jam');
    assert.equal(spokenDuration(60e3, { m: ['minute'] }), '1 minute');
  });
});
