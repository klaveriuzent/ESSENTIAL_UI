import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { filterItems, focusIndexAfterMove, hiddenTicked, moveKeys, pageOf, rowKeyStep, selectionState, splitLists, undoMove } from '@klaveriuzent/essential-ui-core/Transfer/transferUtils.js';

const data = [
  { key: 'a', title: 'Andi', description: 'Purchasing' },
  { key: 'b', title: 'Budi', description: 'Keuangan' },
  { key: 'c', title: 'Citra', description: 'Gudang', disabled: true },
  { key: 'd', title: 'Dewi', description: 'Purchasing' },
];

describe('transfer', () => {
  it('splits source and target lists', () => {
    const { left, right } = splitLists(data, ['d', 'a']);
    assert.deepEqual(left.map((d) => d.key), ['b', 'c']);
    assert.deepEqual(right.map((d) => d.key), ['d', 'a']);
  });

  it('moves keys right in data order and left by removing', () => {
    assert.deepEqual(moveKeys(['b'], ['d', 'a'], 'right', data), ['b', 'a', 'd']);
    assert.deepEqual(moveKeys(['b', 'a', 'd'], ['a'], 'left', data), ['b', 'd']);
    assert.deepEqual(moveKeys(['a'], ['a'], 'right', data), ['a']);
  });

  it('filters by title or description', () => {
    assert.deepEqual(filterItems(data, 'purch').map((d) => d.key), ['a', 'd']);
    assert.deepEqual(filterItems(data, '  ').length, 4);
    assert.deepEqual(filterItems(data, 'x', (q, item) => item.key === 'b').map((d) => d.key), ['b']);
  });

  it('reports the select-all state, ignoring disabled items', () => {
    assert.equal(selectionState(data, []), 'none');
    assert.equal(selectionState(data, ['a']), 'some');
    assert.equal(selectionState(data, ['a', 'b', 'd']), 'all');
  });

  it('pages a list and clamps the page', () => {
    const list = Array.from({ length: 7 }, (_, i) => i);
    assert.deepEqual(pageOf(list, 0), { items: list, page: 0, pages: 1, from: 1, to: 7 });
    assert.deepEqual(pageOf(list, 1, 3), { items: [3, 4, 5], page: 1, pages: 3, from: 4, to: 6 });
    assert.deepEqual(pageOf(list, 9, 3), { items: [6], page: 2, pages: 3, from: 7, to: 7 });
    assert.deepEqual(pageOf([], 2, 3), { items: [], page: 0, pages: 1, from: 0, to: 0 });
    assert.equal(pageOf(list, 0, 0).items.length, 7);
  });

  it('counts ticked items the search hides, without disabled ones', () => {
    const shown = filterItems(data, 'purch');
    assert.equal(hiddenTicked(data, shown, ['a', 'b', 'c']), 1);
    assert.equal(hiddenTicked(data, data, ['a', 'b']), 0);
  });

  it('picks the neighbour row after a move', () => {
    assert.equal(focusIndexAfterMove(['a', 'b', 'c'], ['b']), 1);
    assert.equal(focusIndexAfterMove(['a', 'b', 'c'], ['c']), 1);
    assert.equal(focusIndexAfterMove(['a', 'b', 'c'], ['a', 'b', 'c']), -1);
    assert.equal(focusIndexAfterMove(['a', 'b'], ['x']), 0);
    assert.equal(focusIndexAfterMove([], ['x']), -1);
  });

  it('steps rows with the arrow keys, Home and End', () => {
    assert.equal(rowKeyStep('ArrowDown', 0, 3), 1);
    assert.equal(rowKeyStep('ArrowDown', 2, 3), 2);
    assert.equal(rowKeyStep('ArrowUp', 0, 3), 0);
    assert.equal(rowKeyStep('End', 0, 3), 2);
    assert.equal(rowKeyStep('Home', 2, 3), 0);
    assert.equal(rowKeyStep('Enter', 0, 3), null);
    assert.equal(rowKeyStep('ArrowDown', 0, 0), null);
  });

  it('undoes a move: old order when nothing changed since, else sends the keys back', () => {
    const last = { before: ['d', 'b'], after: ['d', 'b', 'a'], keys: ['a'], direction: 'right' };
    assert.deepEqual(undoMove(['d', 'b', 'a'], last, data), ['d', 'b']);
    assert.deepEqual(undoMove(['b', 'a'], last, data), ['b']);
    const back = { before: ['d', 'b', 'a'], after: ['b', 'a'], keys: ['d'], direction: 'left' };
    assert.deepEqual(undoMove(['b', 'a'], back, data), ['d', 'b', 'a']);
    assert.deepEqual(undoMove(['b'], back, data), ['b', 'd']);
  });
});
