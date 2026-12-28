import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  hiddenSelectedCount,
  orderSelectionActions,
  selectAllKeys,
  selectionBarLinkClass,
  selectionBarResult,
  selectionBarRootClass,
} from '@klaveriuzent/essential-ui-core/recipes/selection-bar.js';

describe('selection bar', () => {
  it('select all keeps earlier picks first and skips disabled keys', () => {
    assert.deepEqual(selectAllKeys([3], [1, 2, 3, 4], (k) => k === 2), [3, 1, 4]);
    assert.deepEqual(selectAllKeys([], ['a', 'a', 'b']), ['a', 'b']);
  });

  it('top is an inline band, bottom floats and fades when closed', () => {
    assert.match(selectionBarRootClass('top'), /border-s-primary/);
    assert.match(selectionBarRootClass('top', false), /hidden/);
    assert.match(selectionBarRootClass('bottom'), /fixed/);
    assert.match(selectionBarRootClass('bottom', false), /opacity-0/);
  });

  it('text buttons are always underlined and at least 24 px high', () => {
    for (const p of ['top', 'bottom']) {
      const c = selectionBarLinkClass(p).split(' ');
      assert.ok(c.includes('underline'));
      assert.ok(c.includes('min-h-6'));
      assert.ok(!c.includes('hover:underline'));
    }
  });

  it('counts selected keys hidden by filters', () => {
    assert.equal(hiddenSelectedCount([1, 2, 3], [1, 4]), 2);
    assert.equal(hiddenSelectedCount([1], new Set([1])), 0);
    assert.equal(hiddenSelectedCount([], []), 0);
  });

  it('reads { ok, failed } results only when something failed', () => {
    assert.deepEqual(selectionBarResult({ ok: 8, failed: 2 }), { ok: 8, failed: 2 });
    assert.deepEqual(selectionBarResult({ failed: 1 }), { ok: 0, failed: 1 });
    assert.equal(selectionBarResult({ ok: 3, failed: 0 }), null);
    assert.equal(selectionBarResult(undefined), null);
    assert.equal(selectionBarResult('done'), null);
    assert.equal(selectionBarResult({ failed: Number.NaN }), null);
  });

  it('danger actions go last, order kept', () => {
    const { normal, danger } = orderSelectionActions([{ key: 'del', danger: true }, { key: 'a' }, { key: 'b' }]);
    assert.deepEqual(normal.map((a) => a.key), ['a', 'b']);
    assert.deepEqual(danger.map((a) => a.key), ['del']);
    assert.deepEqual(orderSelectionActions(undefined), { normal: [], danger: [] });
  });
});
