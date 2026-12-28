import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { fitColumns, isEmptyValue, toRows } from '@klaveriuzent/essential-ui-core/Descriptions/descriptions.js';

describe('Descriptions toRows', () => {
  it('fills rows and stretches the last item', () => {
    const rows = toRows([{}, {}, {}, { span: 'filled' }], 3);
    assert.deepEqual(
      rows.map((r) => r.map((i) => i.span)),
      [[1, 1, 1], [3]]
    );
  });
  it('caps spans to the columns and never goes below 1', () => {
    assert.deepEqual(toRows([{ span: 5 }, { span: 0 }], 2).map((r) => r.map((i) => i.span)), [[2], [2]]);
  });
  it('empty items give no rows', () => {
    assert.deepEqual(toRows([], 3), []);
  });
});

describe('Descriptions fitColumns', () => {
  it('keeps the asked columns without a width', () => {
    assert.equal(fitColumns(3, null, 160), 3);
    assert.equal(fitColumns(3, 0, 160), 3);
  });
  it('cuts columns to the box width, at least 1', () => {
    assert.equal(fitColumns(3, 375, 160), 2);
    assert.equal(fitColumns(3, 100, 160), 1);
    assert.equal(fitColumns(3, 1200, 160), 3);
  });
});

describe('Descriptions isEmptyValue', () => {
  it('treats null, undefined, false and blank strings as empty, not 0', () => {
    for (const v of [null, undefined, false, '', '  ']) assert.equal(isEmptyValue(v), true);
    for (const v of [0, 'x', true]) assert.equal(isEmptyValue(v), false);
  });
});
