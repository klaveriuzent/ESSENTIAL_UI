import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { contrastRatio, foldSlices, labelInk, paletteSize, parseRgb, percentText } from '@klaveriuzent/essential-ui-core/Chart/chartPie.js';

describe('chartPie', () => {
  it('parseRgb / contrastRatio: hex and rgb(), null for what cannot be measured', () => {
    assert.deepEqual(parseRgb('#fff'), [255, 255, 255]);
    assert.deepEqual(parseRgb('rgb(0, 128, 255)'), [0, 128, 255]);
    assert.equal(parseRgb('var(--x)'), null);
    assert.equal(Math.round(contrastRatio('#000', '#fff')), 21);
    assert.equal(contrastRatio('red', '#fff'), null);
  });

  it('labelInk: palette slots get light/dark classes; custom colors the better of white or near-black (>= 4.5:1)', () => {
    assert.match(labelInk(0).className, /fill-\[#0b0b0b\]/);
    assert.match(labelInk(5).className, /fill-white dark:fill-\[#0b0b0b\]/);
    assert.equal(labelInk(0, ['#000000']).fill, '#ffffff');
    assert.equal(labelInk(0, '#ffff00').fill, '#0b0b0b');
    assert.ok(contrastRatio(labelInk(0, '#808080').fill, '#808080') >= 4.5);
    assert.equal(labelInk(0, 'var(--brand)'), null);
    assert.equal(labelInk(0, '#808080', 7), null);
  });

  it('foldSlices: keeps the largest max-1 in input order, sums the rest into Other', () => {
    const v = [5, 50, 1, 40, 2, 30, null, 0];
    assert.deepEqual(foldSlices(v, 4), { kept: [1, 3, 5], folded: [0, 2, 4], other: 8 });
    assert.deepEqual(foldSlices(v, 6).folded, []);
    assert.deepEqual(foldSlices(v, false).kept, [0, 1, 2, 3, 4, 5, 6, 7]);
    assert.deepEqual(foldSlices([], 6), { kept: [], folded: [], other: 0 });
    assert.equal(paletteSize(), 8);
    assert.equal(paletteSize(['#000', '#fff']), 2);
  });

  it('percentText: one decimal, in the number locale', () => {
    assert.equal(percentText(0.125), '12.5%');
    assert.equal(percentText(0.125, 'id-ID'), '12,5%');
    assert.equal(percentText(null), '');
  });
});
