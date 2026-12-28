import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  activeFilterList,
  columnKey,
  defaultCompare,
  defaultOperator,
  getValue,
  hasActiveFilters,
  matchesRowFilter,
  pageRange,
  rowLabel,
  shownOnScreens,
  skeletonRowCount,
  skeletonWidth,
  tableBodyState,
  tableText,
} from '@klaveriuzent/essential-ui-core/Table/tableUtils.js';

describe('getValue', () => {
  const record = { po: 'PO-1', vendor: { name: 'PT Alfa Jaya' } };
  it('reads a field or a nested path', () => {
    assert.equal(getValue(record, 'po'), 'PO-1');
    assert.equal(getValue(record, ['vendor', 'name']), 'PT Alfa Jaya');
  });
  it('returns undefined for missing paths and no dataIndex', () => {
    assert.equal(getValue(record, ['buyer', 'name']), undefined);
    assert.equal(getValue(record, undefined), undefined);
  });
});

describe('columnKey', () => {
  it('prefers key, then dataIndex (joined), then the position', () => {
    assert.equal(columnKey({ key: 'k', dataIndex: 'd' }, 0), 'k');
    assert.equal(columnKey({ dataIndex: ['vendor', 'name'] }, 0), 'vendor.name');
    assert.equal(columnKey({ title: 'Action' }, 3), 'col-3');
  });
});

describe('defaultCompare', () => {
  const sort = (arr) => [...arr].sort(defaultCompare);
  it('sorts numbers numerically', () => assert.deepEqual(sort([10, 2, 33]), [2, 10, 33]));
  it('sorts text naturally and case-insensitively', () => {
    assert.deepEqual(sort(['PO-10', 'po-2', 'PO-1']), ['PO-1', 'po-2', 'PO-10']);
  });
  it('puts empty values last', () => assert.deepEqual(sort([null, 'b', '', 'a', undefined]).slice(0, 2), ['a', 'b']));
  it('orders booleans false before true', () => assert.deepEqual(sort([true, false]), [false, true]));
});

describe('matchesRowFilter', () => {
  it('passes everything without a filter or with an empty value', () => {
    assert.equal(matchesRowFilter('x', undefined, 'text'), true);
    assert.equal(matchesRowFilter('x', { operator: 'eq', value: '' }, 'text'), true);
  });

  it('text operators are case-insensitive', () => {
    const v = 'PT Alfa Jaya';
    assert.equal(matchesRowFilter(v, { value: 'alfa' }, 'text'), true); // default: contains
    assert.equal(matchesRowFilter(v, { operator: 'doesnotcontain', value: 'alfa' }, 'text'), false);
    assert.equal(matchesRowFilter(v, { operator: 'startswith', value: 'pt' }, 'text'), true);
    assert.equal(matchesRowFilter(v, { operator: 'endswith', value: 'jaya' }, 'text'), true);
    assert.equal(matchesRowFilter(v, { operator: 'eq', value: 'pt alfa jaya' }, 'text'), true);
    assert.equal(matchesRowFilter(v, { operator: 'neq', value: 'pt alfa jaya' }, 'text'), false);
  });

  it('isempty / isnotempty ignore the value', () => {
    assert.equal(matchesRowFilter('', { operator: 'isempty' }, 'text'), true);
    assert.equal(matchesRowFilter(null, { operator: 'isnotempty' }, 'number'), false);
  });

  it('number comparisons', () => {
    assert.equal(matchesRowFilter(10, { operator: 'gt', value: '5' }, 'number'), true);
    assert.equal(matchesRowFilter(5, { operator: 'gte', value: '5' }, 'number'), true);
    assert.equal(matchesRowFilter(5, { operator: 'lt', value: '5' }, 'number'), false);
    assert.equal(matchesRowFilter(5, { value: '5' }, 'number'), true); // default: eq
    assert.equal(matchesRowFilter(null, { operator: 'lt', value: '5' }, 'number'), false);
  });

  it('dates compare by day, ignoring the time', () => {
    assert.equal(matchesRowFilter('2026-02-10T15:30:00', { value: '2026-02-10' }, 'date'), true);
    assert.equal(matchesRowFilter('2026-02-11', { operator: 'gt', value: '2026-02-10' }, 'date'), true);
  });

  // Node on Windows ignores TZ, so this only checks a negative offset on Linux / macOS (e.g. CI).
  // East of UTC (like UTC+7) the old parsing happened to work, so it passes there either way.
  it('plain dates and local datetimes match the same day west of UTC too', () => {
    const tz = process.env.TZ;
    process.env.TZ = 'America/New_York';
    try {
      assert.equal(matchesRowFilter('2026-02-10T09:00:00', { value: '2026-02-10' }, 'date'), true);
      assert.equal(matchesRowFilter(new Date(2026, 1, 10, 18), { value: '2026-02-10' }, 'date'), true);
    } finally {
      if (tz === undefined) delete process.env.TZ;
      else process.env.TZ = tz;
    }
  });

  it('booleans match the "true" / "false" strings', () => {
    assert.equal(matchesRowFilter(true, { value: 'true' }, 'boolean'), true);
    assert.equal(matchesRowFilter(0, { value: 'false' }, 'boolean'), true);
  });

  it('default operator: contains for text, eq otherwise', () => {
    assert.equal(defaultOperator('text'), 'contains');
    assert.equal(defaultOperator('number'), 'eq');
  });
});

describe('defaultCompare with dates', () => {
  it('sorts Dates by time, not by their text', () => {
    const list = [new Date(2026, 0, 3), new Date(2026, 0, 1), new Date(2026, 0, 2)]; // Sat, Thu, Fri
    assert.deepEqual([...list].sort(defaultCompare).map((d) => d.getDate()), [1, 2, 3]);
  });
  it('NaN and invalid Dates count as blank and stay last', () => {
    const sorted = [new Date(NaN), new Date(2026, 0, 2), null, new Date(2026, 0, 1)].sort(defaultCompare);
    assert.deepEqual(sorted.slice(0, 2).map((d) => d.getDate()), [1, 2]);
    assert.deepEqual([NaN, 3, 1].sort(defaultCompare).slice(0, 2), [1, 3]);
    assert.equal(defaultCompare(NaN, null), 0);
  });
});

describe('hasActiveFilters', () => {
  it('is false with no filters, empty menus or empty filter-row cells', () => {
    assert.equal(hasActiveFilters(), false);
    assert.equal(hasActiveFilters({ status: [] }, { po: undefined, vendor: { operator: 'contains', value: '' } }), false);
  });
  it('counts a chosen menu value, a filter-row value and a valueless operator', () => {
    assert.equal(hasActiveFilters({ status: ['open'] }), true);
    assert.equal(hasActiveFilters({}, { po: { operator: 'contains', value: 'PO-1' } }), true);
    assert.equal(hasActiveFilters({}, { note: { operator: 'isempty', value: '' } }), true);
    assert.equal(hasActiveFilters({}, { amount: { operator: 'eq', value: 0 } }), true);
  });
});

describe('tableBodyState', () => {
  it('shows placeholders while the first data loads, rows under the overlay afterwards', () => {
    assert.equal(tableBodyState({ loading: true, dataCount: 0, shownCount: 0 }), 'skeleton');
    assert.equal(tableBodyState({ loading: true, dataCount: 3, shownCount: 3 }), 'rows');
  });
  it('shows the error once loading stopped, before any rows', () => {
    assert.equal(tableBodyState({ error: true, dataCount: 3, shownCount: 3 }), 'error');
    assert.equal(tableBodyState({ error: 'Server down', dataCount: 0, shownCount: 0 }), 'error');
    assert.equal(tableBodyState({ error: true, loading: true, dataCount: 0, shownCount: 0 }), 'skeleton');
  });
  it('tells "nothing matches the filters" from "no data"', () => {
    assert.equal(tableBodyState({ dataCount: 4, shownCount: 0, filtered: true }), 'noResults');
    assert.equal(tableBodyState({ dataCount: 0, shownCount: 0, filtered: true }), 'empty');
    assert.equal(tableBodyState({ dataCount: 0, shownCount: 0 }), 'empty');
  });
});

describe('skeleton helpers', () => {
  it('draws as many rows as a page, at most 5', () => {
    assert.equal(skeletonRowCount(10), 5);
    assert.equal(skeletonRowCount(3), 3);
    assert.equal(skeletonRowCount(false), 5);
  });
  it('varies the bar width', () => {
    assert.notEqual(skeletonWidth(0, 0), skeletonWidth(0, 1));
    assert.match(skeletonWidth(2, 4), /^\d+%$/);
  });
});

describe('pageRange / tableText', () => {
  it('gives from / to of a page, [0, 0] without rows, and clamps', () => {
    assert.deepEqual(pageRange(1, 10, 125), [1, 10]);
    assert.deepEqual(pageRange(13, 10, 125), [121, 125]);
    assert.deepEqual(pageRange(1, 10, 0), [0, 0]);
    assert.deepEqual(pageRange(0, 0, 3), [1, 1]);
    assert.deepEqual(pageRange(99, 10, 5), [5, 5]);
  });

  it('reads plain or function texts', () => {
    assert.equal(tableText('OK'), 'OK');
    assert.equal(tableText((n) => `${n} results`, 3), '3 results');
    assert.equal(tableText(undefined), '');
  });
});

describe('activeFilterList', () => {
  const cols = [
    { _key: 'status', title: 'Status', dataIndex: 'status', filters: [{ text: 'Open', value: 'open' }, { text: 'Draft', value: 'draft' }] },
    { _key: 'no', title: 'Number', dataIndex: 'no' },
    { _key: 'paid', title: 'Paid', dataIndex: 'paid', filterType: 'boolean' },
    { _key: 'amount', title: 'Amount', dataIndex: 'amount', filterType: 'number' },
    { _key: 'off', title: 'Off', dataIndex: 'off', filterType: false },
  ];
  const texts = { filterOperators: { contains: 'Contains', gt: 'Is greater than', isempty: 'Is empty' }, yes: 'Yes', no: 'No' };

  it('lists menu filters with their option texts and filter-row cells in column order', () => {
    const list = activeFilterList(
      cols,
      { status: ['draft', 'open', 'gone'] },
      { no: { operator: 'contains', value: 'PO' }, paid: { operator: 'eq', value: 'false' }, amount: { operator: 'gt', value: '5' }, off: { value: 'x' } },
      texts
    );
    assert.deepEqual(
      list.map((f) => `${f.kind}:${f.title}: ${f.text}`),
      ['menu:Status: Draft, Open, gone', 'row:Number: Contains PO', 'row:Paid: No', 'row:Amount: Is greater than 5']
    );
  });

  it('skips empty values, keeps valueless operators, and leaves filter-row cells out when asked', () => {
    assert.deepEqual(activeFilterList(cols, { status: [] }, { no: { operator: 'contains', value: '' }, amount: { operator: 'isempty', value: '' } }, texts).map((f) => f.text), ['Is empty']);
    assert.deepEqual(activeFilterList(cols, {}, { no: { value: 'x' } }, texts, false), []);
    assert.deepEqual(activeFilterList([], { status: ['open'] }), []);
  });
});

describe('rowLabel / shownOnScreens', () => {
  it('names a row by its first text or number value', () => {
    const cols = [{ key: 'act' }, { dataIndex: 'obj' }, { dataIndex: 'no' }, { dataIndex: 'name' }];
    assert.equal(rowLabel({ obj: { a: 1 }, no: 'PO-1', name: 'x' }, cols), 'PO-1');
    assert.equal(rowLabel({ no: '  ', name: 7 }, cols), '7');
    assert.equal(rowLabel({}, cols), null);
  });

  it('shows a column from its breakpoints up', () => {
    const screens = { xs: true, sm: true, md: false, lg: false };
    assert.equal(shownOnScreens(undefined, screens), true);
    assert.equal(shownOnScreens([], screens), true);
    assert.equal(shownOnScreens(['md'], screens), false);
    assert.equal(shownOnScreens(['sm', 'lg'], screens), true);
  });
});
