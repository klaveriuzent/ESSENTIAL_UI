import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  edgeIndex,
  flattenOptions,
  isTypeAheadKey,
  optionRuns,
  selectStatusText,
  splitTags,
  stepIndex,
  TYPE_AHEAD_PAUSE,
  typeAhead,
} from '@klaveriuzent/essential-ui-core/Select/select.js';
import { selectOption, selectRoot, SELECT_PARTS } from '@klaveriuzent/essential-ui-core/recipes/select.js';

const LIST = [
  { value: 'a', label: 'Alfa', disabled: true },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Bravo' },
  { value: 'd', label: 'Delta' },
  { value: 'e', label: 'Echo', disabled: true },
];

describe('Select keyboard helpers', () => {
  it('edgeIndex skips disabled options; -1 when none can be chosen', () => {
    assert.equal(edgeIndex(LIST, 1), 1);
    assert.equal(edgeIndex(LIST, -1), 3);
    assert.equal(edgeIndex([], 1), -1);
    assert.equal(edgeIndex([{ disabled: true }], -1), -1);
  });

  it('stepIndex wraps and skips disabled options', () => {
    assert.equal(stepIndex(LIST, 3, 1), 1);
    assert.equal(stepIndex(LIST, 1, -1), 3);
    assert.equal(stepIndex([], 0, 1), 0);
    assert.equal(stepIndex([{ disabled: true }, { label: 'x' }], 1, 1), 1);
  });

  it('typeAhead finds by label start, cycles on a repeated letter, restarts after a pause', () => {
    let r = typeAhead(LIST, { text: '', at: 0 }, 'b', -1, 10_000);
    assert.equal(r.index, 1);
    r = typeAhead(LIST, r.state, 'b', r.index, 10_100);
    assert.equal(r.index, 2); // "bb" -> the next one starting with b
    r = typeAhead(LIST, { text: 'b', at: 10_000 }, 'r', 1, 10_100);
    assert.equal(r.index, 2); // "br"
    r = typeAhead(LIST, { text: 'b', at: 0 }, 'd', 1, TYPE_AHEAD_PAUSE + 1);
    assert.deepEqual(r, { state: { text: 'd', at: TYPE_AHEAD_PAUSE + 1 }, index: 3 });
    assert.equal(typeAhead(LIST, { text: '', at: 0 }, 'a', -1, 10_000).index, -1); // disabled
    assert.equal(typeAhead(LIST, { text: '', at: 0 }, 'z', -1, 10_000).index, -1);
  });

  it('isTypeAheadKey: one character without modifiers', () => {
    assert.equal(isTypeAheadKey({ key: 'a' }), true);
    assert.equal(isTypeAheadKey({ key: 'a', ctrlKey: true }), false);
    assert.equal(isTypeAheadKey({ key: 'Enter' }), false);
  });
});

describe('Select list helpers', () => {
  it('splitTags keeps all without a count', () => {
    assert.deepEqual(splitTags([1, 2, 3], undefined), { shown: [1, 2, 3], rest: [] });
    assert.deepEqual(splitTags([1, 2, 3], 1), { shown: [1], rest: [2, 3] });
    assert.deepEqual(splitTags([1, 2, 3], 0), { shown: [], rest: [1, 2, 3] });
    assert.deepEqual(splitTags([1], -1), { shown: [1], rest: [] });
  });

  it('optionRuns groups neighbours with the same group', () => {
    const { flat, groupOf } = flattenOptions([{ value: 'x', label: 'X' }, { label: 'G', options: [{ value: 'y' }, { value: 'z' }] }, { value: 'w' }]);
    const runs = optionRuns(flat, groupOf);
    assert.deepEqual(
      runs.map((r) => [r.grouped, r.group, r.start, r.options.length]),
      [
        [false, undefined, 0, 1],
        [true, 'G', 1, 2],
        [false, undefined, 3, 1],
      ]
    );
  });

  it('selectStatusText: loading, error, results, no match, closed', () => {
    const t = { loading: 'L', results: (n) => `${n} r`, noMatch: (s) => `no ${s}` };
    assert.equal(selectStatusText({ open: false, loading: true, search: 'x', count: 0 }, t), '');
    assert.equal(selectStatusText({ open: true, loading: true, search: 'x', count: 0 }, t), 'L');
    assert.equal(selectStatusText({ open: true, error: 'E', search: '', count: 0 }, t), 'E');
    assert.equal(selectStatusText({ open: true, search: 'x', count: 2 }, t), '2 r');
    assert.equal(selectStatusText({ open: true, search: 'x', count: 0 }, t), 'no x');
    assert.equal(selectStatusText({ open: true, search: '', count: 4 }, t), '');
  });
});

describe('Select recipe', () => {
  it('the clear button is visible, 24 px and leaves room next to the arrow', () => {
    assert.match(SELECT_PARTS.clear, /\bsize-6\b/);
    assert.doesNotMatch(SELECT_PARTS.clear, /opacity-0/);
    assert.match(SELECT_PARTS.tagRemove, /\bsize-6\b/);
    assert.match(selectRoot({ clearable: true }), /\bpr-14\b/);
    assert.match(selectRoot(), /\bpr-8\b/);
  });

  it('the active option has a bar besides the grey; labels wrap', () => {
    assert.match(selectOption({ active: true }), /shadow-\[inset_3px/);
    assert.doesNotMatch(SELECT_PARTS.optionLabel, /truncate/);
  });
});
