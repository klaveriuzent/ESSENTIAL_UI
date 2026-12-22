import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { themeVars } from '@klaveriuzent/essential-ui-core/theme.js';
import { changedKeys, contrast, contrastChecks, darken, hexToRgb, lighten, providerCode, themeCss, withLightShades } from '../../src/docs/guides/themeBuilderUtils.js';

describe('theme builder', () => {
  it('reads hex colors', () => {
    assert.deepEqual(hexToRgb('#0df'), { r: 0, g: 221, b: 255 });
    assert.deepEqual(hexToRgb('0d6efd'), { r: 13, g: 110, b: 253 });
    assert.equal(hexToRgb('blue'), null);
  });

  it('computes WCAG contrast', () => {
    assert.equal(Math.round(contrast('#000000', '#ffffff')), 21);
    assert.equal(contrast('#777777', '#777777'), 1);
    // the built-in primary passes 4.5:1 with white text
    assert.ok(contrast('#ffffff', '#0d6efd') >= 4.5);
    // a light yellow does not
    assert.ok(contrast('#ffffff', '#ffd43b') < 4.5);
  });

  it('flags a primary color that is too light', () => {
    const checks = contrastChecks({ primary: '#ffd43b' });
    assert.equal(checks.find((c) => c.key === 'onPrimary').ok, false);
    assert.equal(contrastChecks({ primary: '#1d4ed8' }).find((c) => c.key === 'onPrimary').ok, true);
  });

  it('lightens towards white and fills in dark-mode shades', () => {
    assert.equal(lighten('#000000', 0.5), '#808080');
    const t = withLightShades({ primary: '#7c3aed' });
    assert.ok(t.primaryLight.startsWith('#'));
    assert.equal(withLightShades({ primary: '#7c3aed', primaryLight: '#abcdef' }).primaryLight, '#abcdef');
  });

  it('writes only the changed keys into the CSS and the provider code', () => {
    assert.deepEqual(changedKeys({ primary: '#0d6efd', danger: '#b91c1c' }), { danger: '#b91c1c' });
    const css = themeCss({ primary: '#7C3AED' });
    assert.match(css, /--color-primary: #7c3aed;/);
    assert.match(css, /--color-primary-light: #/);
    assert.match(css, /@theme \{/);
    assert.match(themeCss({}), /nothing to override/);
    assert.match(providerCode({ primary: '#7c3aed' }), /theme=\{\{ primary: '#7c3aed' \}\}/);
  });

  it('derives strong text shades that stay readable on their own tint', () => {
    for (const base of ['#0d6efd', '#198754', '#dc3545', '#6c757d', '#7c3aed']) {
      const strong = withLightShades({ primary: base }).primaryStrong;
      assert.equal(strong, darken(base, 0.22));
      assert.ok(contrast(strong, lighten(base, 0.85)) >= 4.5, `${base} -> ${strong}`);
    }
    assert.match(themeCss({ primary: '#7c3aed' }), /--color-primary-strong: #/);
  });

  it('ConfigProvider turns a theme into CSS variables with dark-mode shades', () => {
    const vars = themeVars({ primary: '#7c3aed', fontFamily: 'Georgia, serif', unknown: 'x' });
    assert.equal(vars['--color-primary'], '#7c3aed');
    // text color: the base color in light mode, the -light shade in dark mode (picked by --eui-dark)
    assert.equal(vars['--fg-primary'], 'color-mix(in oklab, var(--color-primary) calc(100% - var(--eui-dark, 0) * 100%), var(--color-primary-light))');
    assert.equal(vars['--fg-info'], undefined);
    assert.match(vars['--color-primary-light'], /color-mix/);
    assert.equal(vars['--color-primary-strong'], 'color-mix(in oklab, #7c3aed 78%, black)');
    assert.equal(themeVars({ primary: '#7c3aed', primaryStrong: '#4c1d95' })['--color-primary-strong'], '#4c1d95');
    assert.equal(vars['--font-sans'], 'Georgia, serif');
    assert.equal(Object.keys(vars).some((k) => k.includes('unknown')), false);
  });
});
