import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { conductCheck, indexTree, lockedKeys, parentKeys, searchTree, summarizeChecked, textOfTitle, toggleCheck, visibleRows } from '@klaveriuzent/essential-ui-core/Tree/treeUtils.js';

const data = [
  {
    key: 'hq',
    title: 'Kantor Pusat',
    children: [
      { key: 'fin', title: 'Keuangan', children: [{ key: 'ap', title: 'Hutang' }, { key: 'ar', title: 'Piutang' }] },
      { key: 'proc', title: 'Purchasing' },
      { key: 'it', title: 'IT', disabled: true },
    ],
  },
  { key: 'site', title: 'Cabang' },
];
const index = indexTree(data);
const sorted = (s) => [...s].sort();

describe('tree', () => {
  it('indexes keys, parents and depth', () => {
    assert.deepEqual(index.order, ['hq', 'fin', 'ap', 'ar', 'proc', 'it', 'site']);
    assert.equal(index.byKey.get('ap').parent, 'fin');
    assert.deepEqual(index.byKey.get('ap').path, ['hq', 'fin']);
    assert.deepEqual(parentKeys(index), ['hq', 'fin']);
  });

  it('cascades checks down and up, skipping disabled nodes', () => {
    const { checked, half } = conductCheck(index, ['hq']);
    assert.deepEqual(sorted(checked), ['ap', 'ar', 'fin', 'hq', 'proc']);
    assert.equal(half.size, 0);
    const partial = conductCheck(index, ['ap']);
    assert.deepEqual(sorted(partial.checked), ['ap']);
    assert.deepEqual(sorted(partial.half), ['fin', 'hq']);
    // all children checked -> parent checked
    assert.ok(conductCheck(index, ['ap', 'ar']).checked.has('fin'));
  });

  it('toggles a subtree and its ancestors', () => {
    let s = toggleCheck(index, [], 'fin', true);
    assert.deepEqual(sorted(s.checked), ['ap', 'ar', 'fin']);
    assert.deepEqual(sorted(s.half), ['hq']);
    s = toggleCheck(index, ['hq'], 'ar', false);
    assert.ok(!s.checked.has('hq') && !s.checked.has('fin'));
    assert.deepEqual(sorted(s.half), ['fin', 'hq']);
    // strict: no cascading
    assert.deepEqual(sorted(toggleCheck(index, ['ap'], 'hq', true, true).checked), ['ap', 'hq']);
  });

  it('summarizes checked keys', () => {
    const { checked } = conductCheck(index, ['fin']);
    assert.deepEqual(summarizeChecked(index, checked, 'parent'), ['fin']);
    assert.deepEqual(summarizeChecked(index, checked, 'child'), ['ap', 'ar']);
    assert.deepEqual(summarizeChecked(index, checked, 'all'), ['fin', 'ap', 'ar']);
  });

  it('searches and keeps the path to each match', () => {
    const r = searchTree(index, (n) => n.title.toLowerCase().includes('hutang'));
    assert.deepEqual(sorted(r.matched), ['ap']);
    assert.deepEqual(sorted(r.ancestors), ['fin', 'hq']);
    assert.deepEqual(sorted(r.visible), ['ap', 'fin', 'hq']);
  });

  it('lists the rows on screen', () => {
    assert.deepEqual(visibleRows(data, new Set()).map((r) => r.key), ['hq', 'site']);
    const rows = visibleRows(data, new Set(['hq', 'fin']));
    assert.deepEqual(rows.map((r) => r.key), ['hq', 'fin', 'ap', 'ar', 'proc', 'it', 'site']);
    const ap = rows.find((r) => r.key === 'ap');
    assert.equal(ap.depth, 2);
    assert.deepEqual(ap.lines, [true, true]); // hq has a sibling below, fin too
    assert.equal(rows.find((r) => r.key === 'ar').last, true);
    assert.deepEqual(visibleRows(data, new Set(['hq']), new Set(['hq', 'proc'])).map((r) => r.key), ['hq', 'proc']);
  });

  it('reads plain text from titles', () => {
    assert.equal(textOfTitle(['A', { props: { children: 'B' } }, 3]), 'AB3');
  });
});

// a locked node (disabled / disableCheckbox) cannot be pressed; the app may still check it
describe('tree: locked nodes that are checked', () => {
  const n = (key, ...children) => ({ key, ...(children.length ? { children } : {}) });
  const off = (key, ...children) => ({ ...n(key, ...children), disabled: true });
  const noBox = (key, ...children) => ({ ...n(key, ...children), disableCheckbox: true });
  const at = (...tree) => indexTree(tree);
  const read = (s) => [sorted(s.checked), sorted(s.half)];
  const conduct = (i, keys) => read(conductCheck(i, keys));
  const press = (i, keys, key, on) => read(toggleCheck(i, keys, key, on));

  for (const [name, lock] of [['disabled', off], ['disableCheckbox', noBox]]) {
    it(`${name} child: stays checked, and its parent shows it`, () => {
      const i = at(n('p', n('a'), n('b'), lock('x')));
      assert.deepEqual(conduct(i, ['x']), [['x'], ['p']]);
      assert.deepEqual(conduct(i, ['x', 'a']), [['a', 'x'], ['p']]);
      assert.deepEqual(conduct(i, ['x', 'a', 'b']), [['a', 'b', 'p', 'x'], []]);
      // an unchecked locked child does not hold its parent back, and is not checked along with it
      assert.deepEqual(conduct(i, ['a', 'b']), [['a', 'b', 'p'], []]);
      assert.deepEqual(conduct(i, ['p']), [['a', 'b', 'p'], []]);
    });

    it(`${name} child: pressing the parent leaves it as it is`, () => {
      const i = at(n('p', n('a'), n('b'), lock('x')));
      assert.deepEqual(press(i, ['x'], 'p', true), [['a', 'b', 'p', 'x'], []]);
      assert.deepEqual(press(i, ['a', 'b', 'x'], 'p', false), [['x'], ['p']]);
      assert.deepEqual(press(i, ['p', 'x'], 'a', false), [['b', 'x'], ['p']]);
      assert.deepEqual(press(i, [], 'p', true), [['a', 'b', 'p'], []]);
      assert.deepEqual(press(i, ['p'], 'p', false), [[], []]);
    });

    it(`${name} parent: follows its children`, () => {
      const i = at(lock('p', n('a'), n('b')));
      assert.deepEqual(conduct(i, ['p']), [['a', 'b', 'p'], []]);
      assert.deepEqual(press(i, ['p'], 'a', false), [['b'], ['p']]);
      assert.deepEqual(press(i, ['b'], 'a', true), [['a', 'b', 'p'], []]);
      assert.deepEqual(press(i, ['b'], 'b', false), [[], []]);
    });
  }

  it('a parent with only locked children is checked on its own', () => {
    const i = at(n('p', off('x'), noBox('y')));
    assert.deepEqual(conduct(i, ['x']), [['x'], ['p']]);
    assert.deepEqual(conduct(i, ['x', 'y']), [['x', 'y'], ['p']]);
    assert.deepEqual(conduct(i, ['p']), [['p'], []]);
    assert.deepEqual(press(i, ['x'], 'p', true), [['p', 'x'], []]);
    assert.deepEqual(press(i, ['p', 'x'], 'p', false), [['x'], ['p']]);
    // all of it locked: exactly what the app gave
    const all = at(off('p', off('x'), off('y')));
    assert.deepEqual(conduct(all, ['p', 'x']), [['p', 'x'], []]);
    assert.deepEqual(conduct(all, ['x']), [['x'], ['p']]);
  });

  it('three levels: a locked leaf and a locked branch reach the top', () => {
    const i = at(n('g', n('p', off('x'), n('a')), n('c')));
    assert.deepEqual(conduct(i, ['x']), [['x'], ['g', 'p']]);
    assert.deepEqual(conduct(i, ['x', 'a']), [['a', 'p', 'x'], ['g']]);
    assert.deepEqual(press(i, ['x'], 'g', true), [['a', 'c', 'g', 'p', 'x'], []]);
    assert.deepEqual(press(i, ['g', 'x'], 'g', false), [['x'], ['g', 'p']]);
    const branch = at(n('g', off('p', n('a'), n('b')), n('c')));
    assert.deepEqual(press(branch, ['g'], 'a', false), [['b', 'c'], ['g', 'p']]);
    assert.deepEqual(press(branch, ['b', 'c'], 'a', true), [['a', 'b', 'c', 'g', 'p'], []]);
  });

  it('strict: every key stands alone, locked ones included', () => {
    const i = at(off('p', n('a'), off('x')));
    assert.deepEqual(read(toggleCheck(i, ['p', 'x'], 'a', true, true)), [['a', 'p', 'x'], []]);
    assert.deepEqual(read(toggleCheck(i, ['p', 'a', 'x'], 'a', false, true)), [['p', 'x'], []]);
  });

  it('a summarized value reads back as the same state', () => {
    const i = at(n('g', n('p', off('x'), n('a')), off('q', n('b'), n('c'))), n('o', off('y'), off('z')), off('r', off('w')));
    const keys = i.order;
    // every set of keys an app could pass
    for (let bits = 0; bits < 2 ** keys.length; bits++) {
      const given = keys.filter((_, k) => bits & (1 << k));
      const state = conductCheck(i, given);
      for (const k of given) if (i.byKey.get(k).children.length === 0) assert.ok(state.checked.has(k), `${k} of ${given}`);
      assert.deepEqual(read(conductCheck(i, state.checked)), read(state), `${given}`);
      for (const strategy of ['all', 'parent', 'child']) assert.deepEqual(conduct(i, summarizeChecked(i, state.checked, strategy)), read(state), `${strategy}: ${given}`);
    }
  });

  it('pressing any row never changes a locked leaf, and the row ends up as pressed', () => {
    const i = at(n('g', n('p', off('x'), n('a')), off('q', n('b'), n('c'))), n('o', off('y')));
    const locked = ['x', 'y'];
    for (let bits = 0; bits < 2 ** i.order.length; bits++) {
      const given = i.order.filter((_, k) => bits & (1 << k));
      const before = conductCheck(i, given);
      for (const key of ['g', 'p', 'a', 'b', 'c', 'o']) {
        const on = !before.checked.has(key);
        const after = toggleCheck(i, given, key, on);
        assert.equal(after.checked.has(key), on, `${key} of ${given}`);
        for (const k of locked) assert.equal(after.checked.has(k), before.checked.has(k), `${k} after ${key} of ${given}`);
      }
    }
  });

  it('lockedKeys: what no press can change', () => {
    const i = at(n('g', off('p', n('a')), off('x')), off('r', off('w')), n('o', off('y')));
    assert.deepEqual(sorted(lockedKeys(i)), ['r', 'w', 'x', 'y']);
  });
});
