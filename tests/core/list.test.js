// List: body state, grid columns per screen, placeholder count and locale texts in the core package.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { listBodyState, listGridColumns, listItemClass, listSkeletonCount, listText, LIST_ITEM_MAIN_HORIZONTAL } from '@klaveriuzent/essential-ui-core/recipes/list.js';

describe('listBodyState', () => {
  it('loading with no items shows placeholders, never the empty text', () => {
    assert.equal(listBodyState({ loading: true, count: 0 }), 'skeleton');
    assert.equal(listBodyState({ loading: true, count: 0, error: true, filtered: true }), 'skeleton');
    assert.equal(listBodyState({ loading: true, count: 3 }), 'items');
  });
  it('error wins over items unless a retry is loading; filtered empty is no results', () => {
    assert.equal(listBodyState({ error: true, count: 3 }), 'error');
    assert.equal(listBodyState({ error: true, count: 0 }), 'error');
    assert.equal(listBodyState({ count: 0 }), 'empty');
    assert.equal(listBodyState({ count: 0, filtered: true }), 'noResults');
    assert.equal(listBodyState({ count: 2, filtered: true }), 'items');
  });
});

describe('listGridColumns', () => {
  it('column alone: one column on a phone, column from sm up', () => {
    assert.deepEqual(listGridColumns({ column: 3 }), { xs: 1, sm: 3 });
    assert.deepEqual(listGridColumns({ column: 4, lg: 6 }), { xs: 1, sm: 4, lg: 6 });
  });
  it('explicit widths win; without column nothing is added', () => {
    assert.deepEqual(listGridColumns({ column: 3, xs: 2 }), { xs: 2, sm: 3 });
    assert.deepEqual(listGridColumns({ xs: 1, sm: 2, lg: 3 }), { xs: 1, sm: 2, lg: 3 });
    assert.deepEqual(listGridColumns({}), {});
  });
});

describe('list helpers', () => {
  it('placeholder count: a page, at most 3, at least 1', () => {
    assert.equal(listSkeletonCount(), 3);
    assert.equal(listSkeletonCount(2), 2);
    assert.equal(listSkeletonCount(50), 3);
    assert.equal(listSkeletonCount(0), 3);
  });
  it('texts: a function or a plain string', () => {
    assert.equal(listText((n) => `${n} baru`, 2), '2 baru');
    assert.equal(listText('Baru', 2), 'Baru');
    assert.equal(listText(undefined), '');
  });
  it('horizontal items wrap on a phone: the content takes the whole row', () => {
    assert.match(listItemClass({ layout: 'horizontal' }), /flex-wrap/);
    assert.match(listItemClass({ layout: 'horizontal' }), /sm:flex-nowrap/);
    assert.match(LIST_ITEM_MAIN_HORIZONTAL, /basis-full/);
    assert.match(LIST_ITEM_MAIN_HORIZONTAL, /sm:basis-0/);
  });
});
