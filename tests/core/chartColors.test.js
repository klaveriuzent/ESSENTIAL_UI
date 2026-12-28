import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// Chart series colors (theme.css): each must stand out from the surface it is drawn on (3:1, non-text contrast).
const css = readFileSync(new URL('../../packages/core/src/theme.css', import.meta.url), 'utf8');

const channel = (c) => {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel(n >> 16) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
};
const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

/** The eight --color-chart-N values of the first block after `selector`. */
function palette(selector) {
  const at = css.indexOf(selector, css.indexOf('--color-chart-1') - 200);
  const block = css.slice(at, css.indexOf('}', at));
  return Array.from({ length: 8 }, (_, i) => block.match(new RegExp(`--color-chart-${i + 1}:\\s*(#[0-9a-fA-F]{6})`))[1]);
}

describe('chart palette', () => {
  it('every light color reaches 3:1 against white', () => {
    for (const c of palette(':root,')) assert.ok(contrast(c, '#ffffff') >= 3, `${c} = ${contrast(c, '#ffffff').toFixed(2)}`);
  });

  it('every dark color reaches 3:1 against the dark surface', () => {
    for (const c of palette('.dark {')) assert.ok(contrast(c, '#212529') >= 3, `${c} = ${contrast(c, '#212529').toFixed(2)}`);
  });
});
