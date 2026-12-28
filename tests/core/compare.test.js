// Compare core: percent, clip, pointer position, keys, label fading.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { compareClip, compareIsTap, compareKey, compareName, comparePercent, compareTapIgnored, compareValueText, pointerPercent } from '@klaveriuzent/essential-ui-core/Compare/compare.js';
import { compareDividerClass, compareHandleClass, compareMotion, compareLabelClass, compareLabelHidden } from '@klaveriuzent/essential-ui-core/recipes/compare.js';

describe('Compare core', () => {
  it('comparePercent clamps, reads strings, falls back', () => {
    assert.equal(comparePercent(30), 30);
    assert.equal(comparePercent(-5), 0);
    assert.equal(comparePercent(140), 100);
    assert.equal(comparePercent('25.5'), 25.5);
    assert.equal(comparePercent(33.33333), 33.33);
    assert.equal(comparePercent(''), 50);
    assert.equal(comparePercent('abc', 20), 20);
    assert.equal(comparePercent(NaN), 50);
    assert.equal(comparePercent(undefined), 50);
  });

  it('compareClip cuts the before layer at the divider', () => {
    assert.equal(compareClip(30), 'inset(0 70% 0 0)');
    assert.equal(compareClip(30, 'vertical'), 'inset(0 0 70% 0)');
    assert.equal(compareClip(100), 'inset(0 0% 0 0)');
  });

  it('pointerPercent reads the pointer inside the box', () => {
    const box = { left: 100, top: 50, width: 400, height: 200 };
    assert.equal(pointerPercent(200, 0, box), 25);
    assert.equal(pointerPercent(50, 0, box), 0);
    assert.equal(pointerPercent(900, 0, box), 100);
    assert.equal(pointerPercent(0, 100, box, 'vertical'), 25);
    assert.equal(pointerPercent(0, 0, { left: 0, top: 0, width: 0, height: 0 }), 50);
  });

  it('compareKey: arrows, pages, ends, other keys', () => {
    assert.equal(compareKey('ArrowRight', 50), 51);
    assert.equal(compareKey('ArrowLeft', 50, 5), 45);
    assert.equal(compareKey('ArrowUp', 50), 51);
    assert.equal(compareKey('ArrowDown', 50), 49);
    assert.equal(compareKey('ArrowUp', 50, 1, 'vertical'), 49);
    assert.equal(compareKey('ArrowDown', 50, 1, 'vertical'), 51);
    assert.equal(compareKey('PageUp', 50, 1, 'vertical'), 40);
    assert.equal(compareKey('PageDown', 50, 1, 'vertical'), 60);
    assert.equal(compareKey('PageUp', 50), 60);
    assert.equal(compareKey('PageDown', 5), 0);
    assert.equal(compareKey('ArrowRight', 100), 100);
    assert.equal(compareKey('Home', 40), 0);
    assert.equal(compareKey('End', 40), 100);
    assert.equal(compareKey('Enter', 40), null);
    assert.equal(compareKey('ArrowRight', 50, 0), 51);
  });

  it('recipes follow the layout; labels fade near the divider', () => {
    assert.ok(compareDividerClass('horizontal').includes('w-0.5'));
    assert.ok(compareDividerClass('vertical').includes('h-0.5'));
    assert.ok(compareHandleClass('horizontal', false).includes('cursor-ew-resize'));
    assert.ok(compareHandleClass('vertical', true).includes('cursor-ns-resize'));
    assert.ok(compareHandleClass('vertical', true, true).includes('scale-110'));
    assert.ok(compareHandleClass('horizontal', false).includes('inset-y-0'));
    assert.ok(!compareHandleClass('horizontal', false).includes('rounded-full'));
    assert.ok(compareHandleClass('horizontal', false, true).includes('rounded-full'));
    assert.ok(compareMotion(true).includes('duration-300'));
    assert.equal(compareMotion(false), '');
    assert.ok(compareLabelClass('after', 'horizontal', false).includes('right-2'));
    assert.ok(compareLabelClass('after', 'vertical', true).includes('bottom-2'));
    assert.ok(compareLabelClass('after', 'vertical', true).includes('opacity-0'));
    assert.equal(compareLabelHidden('before', 10), true);
    assert.equal(compareLabelHidden('before', 50), false);
    assert.equal(compareLabelHidden('after', 90), true);
    assert.equal(compareLabelHidden('after', 50), false);
  });

  it('taps, ignored targets, screen reader name and value', () => {
    assert.equal(compareIsTap(10, 10, 14, 12), true);
    assert.equal(compareIsTap(10, 10, 30, 10), false);
    assert.equal(compareTapIgnored(null, null), true);
    const el = (hit) => ({ closest: () => hit });
    const root = { contains: () => true };
    assert.equal(compareTapIgnored(el(null), root), false);
    assert.equal(compareTapIgnored(el({}), root), true);
    assert.equal(compareTapIgnored(el(root), root), false);
    assert.equal(compareTapIgnored(el({}), { contains: () => false }), false);
    assert.equal(compareValueText(30.4, '2024', '2026'), '2024 30%, 2026 70%');
    assert.equal(compareValueText(30, null, '', { before: 'Sebelum', after: 'Sesudah' }), 'Sebelum 30%, Sesudah 70%');
    assert.equal(compareValueText(30, { type: 'b' }, 2026), 'Before 30%, 2026 70%');
    assert.equal(compareName('Posisi', '2024', '2026'), 'Posisi: 2024 / 2026');
    assert.equal(compareName('Posisi', '2024', undefined), 'Posisi');
  });
});
