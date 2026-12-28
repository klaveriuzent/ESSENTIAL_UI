import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { columnsOf, findByPrefix, findPath, flattenPaths, hasChildren, pathKey, pathText, samePath, searchPaths } from '@klaveriuzent/essential-ui-core/Cascader/cascaderUtils.js';

const options = [
  {
    value: 'sim',
    label: 'PT Alfa',
    children: [
      { value: 'mdn', label: 'Plant Medan', children: [{ value: 'g1', label: 'Gudang 1' }, { value: 'g2', label: 'Gudang 2', disabled: true }] },
      { value: 'jkt', label: 'Plant Jakarta' },
    ],
  },
  { value: 'aman', label: 'CV Foxtrot', isLeaf: false },
];

describe('cascader helpers', () => {
  it('finds the options along a path', () => {
    assert.deepEqual(findPath(options, ['sim', 'mdn', 'g1']).map((o) => o.label), ['PT Alfa', 'Plant Medan', 'Gudang 1']);
    assert.deepEqual(findPath(options, ['sim', 'nope']).map((o) => o.value), ['sim']);
    assert.deepEqual(findPath(options, undefined), []);
  });

  it('builds the visible columns from the expanded path', () => {
    assert.equal(columnsOf(options, []).length, 1);
    assert.equal(columnsOf(options, ['sim']).length, 2);
    assert.equal(columnsOf(options, ['sim', 'mdn']).length, 3);
    assert.equal(columnsOf(options, ['sim', 'jkt']).length, 2);
  });

  it('knows which options have a level below', () => {
    assert.equal(hasChildren(options[0]), true);
    assert.equal(hasChildren(options[1]), true);
    assert.equal(hasChildren({ value: 'x' }), false);
  });

  it('lists the pickable paths', () => {
    assert.deepEqual(flattenPaths(options).map((p) => pathText(p)), ['PT Alfa / Plant Medan / Gudang 1', 'PT Alfa / Plant Medan / Gudang 2', 'PT Alfa / Plant Jakarta', 'CV Foxtrot']);
    assert.equal(flattenPaths(options, { changeOnSelect: true }).length, 6);
  });

  it('searches the full path text', () => {
    const r = searchPaths(options, 'medan');
    assert.deepEqual(r.map((x) => [x.text, x.disabled]), [
      ['PT Alfa / Plant Medan / Gudang 1', false],
      ['PT Alfa / Plant Medan / Gudang 2', true],
    ]);
    assert.equal(searchPaths(options, '  ').length, 0);
    assert.equal(searchPaths(options, 'gudang', { limit: 1 }).length, 1);
  });
});

describe('cascader keyboard and load helpers', () => {
  const list = [
    { value: 'a', label: 'Alfa' },
    { value: 'b', label: 'Bravo', disabled: true },
    { value: 'c', label: 'Beta' },
    { value: 'd', label: 'Anggrek' },
  ];

  it('finds the next enabled option by its first letters and cycles on the same letter', () => {
    assert.equal(findByPrefix(list, 'a', -1), 0);
    assert.equal(findByPrefix(list, 'a', 0), 3);
    assert.equal(findByPrefix(list, 'a', 3), 0);
    assert.equal(findByPrefix(list, 'b', -1), 2); // Bravo is disabled
    assert.equal(findByPrefix(list, 'ang', 0), 3);
    assert.equal(findByPrefix(list, 'z', 0), -1);
    assert.equal(findByPrefix([], 'a'), -1);
    assert.equal(findByPrefix(list, ''), -1);
  });

  it('keys and compares value paths', () => {
    assert.equal(pathKey(['sim', 1]), pathKey(['sim', 1]));
    assert.notEqual(pathKey(['1']), pathKey([1]));
    assert.equal(pathKey(undefined), '[]');
    assert.equal(samePath(['a', 'b'], ['a', 'b']), true);
    assert.equal(samePath(['a'], ['a', 'b']), false);
    assert.equal(samePath([], []), true);
  });
});
