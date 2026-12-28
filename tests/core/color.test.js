import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { colorNameKey, formatColor, hsvToRgb, isHexText, isLightColor, parseColor, rgbToHex, rgbToHsv, sameColor, withChannel } from '@klaveriuzent/essential-ui-core/ColorPicker/colorUtils.js';

describe('color math', () => {
  it('converts between rgb and hsv', () => {
    assert.deepEqual(rgbToHsv({ r: 255, g: 0, b: 0 }), { h: 0, s: 100, v: 100 });
    assert.deepEqual(hsvToRgb({ h: 120, s: 100, v: 100 }), { r: 0, g: 255, b: 0 });
    assert.deepEqual(hsvToRgb(rgbToHsv({ r: 13, g: 110, b: 253 })), { r: 13, g: 110, b: 253 });
    assert.equal(rgbToHex({ r: 13, g: 110, b: 253 }), '#0d6efd');
    assert.equal(rgbToHex({ r: 0, g: 0, b: 0 }, 0.5), '#00000080');
  });

  it('reads hex, rgb, hsl, hsb and objects', () => {
    assert.equal(formatColor(parseColor('#0D6EFD')), '#0d6efd');
    assert.equal(formatColor(parseColor('0d6efd')), '#0d6efd');
    assert.equal(formatColor(parseColor('#f00')), '#ff0000');
    assert.equal(parseColor('#ff000080').a, 0.5);
    assert.equal(formatColor(parseColor('rgb(13, 110, 253)')), '#0d6efd');
    assert.equal(formatColor(parseColor('rgba(255 0 0 / 0.5)'), 'rgb'), 'rgba(255, 0, 0, 0.5)');
    assert.equal(formatColor(parseColor('hsl(120, 100%, 50%)')), '#00ff00');
    assert.equal(formatColor(parseColor('hsb(240, 100%, 100%)')), '#0000ff');
    assert.equal(formatColor(parseColor({ r: 255, g: 255, b: 255 })), '#ffffff');
    assert.equal(parseColor('not a color'), null);
    assert.equal(parseColor(''), null);
  });

  it('formats as hex, rgb and hsb', () => {
    const c = parseColor('#198754');
    assert.equal(formatColor(c, 'rgb'), 'rgb(25, 135, 84)');
    assert.match(formatColor(c, 'hsb'), /^hsb\(152, 81%, 53%\)$/);
    assert.equal(formatColor({ ...c, a: 0.25 }, 'hex'), '#19875440');
  });

  it('compares and edits channels', () => {
    assert.ok(sameColor(parseColor('#fff'), parseColor('rgb(255,255,255)')));
    assert.ok(sameColor(null, undefined));
    assert.equal(withChannel({ h: 0, s: 0, v: 0, a: 1 }, 'a', 2).a, 1);
    assert.equal(withChannel({ h: 0, s: 0, v: 0, a: 1 }, 's', -5).s, 0);
  });
});

describe('color names and hex text', () => {
  it('names colors plainly for screen readers', () => {
    const name = (c) => colorNameKey(parseColor(c));
    assert.equal(name('#0d6efd'), 'blue');
    assert.equal(name('#dc3545'), 'red');
    assert.equal(name('#198754'), 'green');
    assert.equal(name('#ffc107'), 'yellow');
    assert.equal(name('#fd7e14'), 'orange');
    assert.equal(name('#8b4513'), 'brown');
    assert.equal(name('#0dcaf0'), 'cyan');
    assert.equal(name('#6f42c1'), 'purple');
    assert.equal(name('#d63384'), 'pink');
    assert.equal(name('#ffffff'), 'white');
    assert.equal(name('#6c757d'), 'gray');
    assert.equal(name('#000000'), 'black');
    assert.equal(colorNameKey({ h: 720, s: 100, v: 100 }), 'red');
    assert.equal(colorNameKey({ h: -150, s: 100, v: 100 }), 'blue');
  });

  it('accepts only 3, 4, 6 or 8 hex digits, with or without #', () => {
    for (const ok of ['abc', '#abcd', '1677ff', '#1677FF80', ' fff ']) assert.ok(isHexText(ok), ok);
    for (const bad of ['', 'ab', '12345', '1677fg', '1234567', '#123456789']) assert.ok(!isHexText(bad), bad);
  });

  it('tells light colors from dark ones', () => {
    assert.ok(isLightColor(parseColor('#ffffff')));
    assert.ok(isLightColor(parseColor('#ffc107')));
    assert.ok(!isLightColor(parseColor('#0d6efd')));
    assert.ok(isLightColor(parseColor('#00000020')));
    assert.ok(isLightColor(null));
  });
});
