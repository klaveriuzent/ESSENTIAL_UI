import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { applyFilters, describeValue, isComplete, matches, parseFilters, serializeFilters } from '@klaveriuzent/essential-ui-core/FilterBar/filters.js';

const fields = [
  { key: 'title', type: 'text' },
  { key: 'amount', type: 'number' },
  { key: 'status', type: 'select', options: [{ label: 'Pending', value: 'P' }, { label: 'Approved', value: 'A' }, { label: 'Rejected', value: 'R' }] },
  { key: 'date', type: 'date' },
  { key: 'secret', type: 'text', searchable: false },
];
const rows = [
  { id: 1, title: 'Safety helmets', amount: 4000000, status: 'P', date: '2026-12-01', secret: 'x' },
  { id: 2, title: 'Office chairs', amount: 18000000, status: 'A', date: '2026-11-20', secret: 'helmet' },
  { id: 3, title: 'Steel pipe', amount: 9500000, status: 'R', date: '2026-12-03', secret: '' },
];
const ids = (list) => list.map((r) => r.id);

describe('matches', () => {
  it('handles text operators without case', () => {
    assert.equal(matches(rows[0], { op: 'contains', value: 'HELM' }, fields[0]), true);
    assert.equal(matches(rows[0], { op: 'notContains', value: 'helm' }, fields[0]), false);
    assert.equal(matches(rows[0], { op: 'startsWith', value: 'saf' }, fields[0]), true);
    assert.equal(matches(rows[0], { op: 'eq', value: 'safety helmets' }, fields[0]), true);
  });
  it('handles numbers and ranges in any order', () => {
    assert.equal(matches(rows[1], { op: 'gt', value: 10000000 }, fields[1]), true);
    assert.equal(matches(rows[1], { op: 'lte', value: 10000000 }, fields[1]), false);
    assert.equal(matches(rows[2], { op: 'between', value: [10000000, 5000000] }, fields[1]), true);
  });
  it('handles dates', () => {
    assert.equal(matches(rows[0], { op: 'between', value: ['2026-12-01', '2026-12-31'] }, fields[3]), true);
    assert.equal(matches(rows[1], { op: 'before', value: '2026-12-01' }, fields[3]), true);
    assert.equal(matches({ date: new Date(2026, 11, 3, 15) }, { op: 'on', value: '2026-12-03' }, fields[3]), true);
  });
  it('handles option lists, also multi-valued rows', () => {
    assert.equal(matches(rows[0], { op: 'in', value: ['P', 'A'] }, fields[2]), true);
    assert.equal(matches(rows[0], { op: 'notIn', value: ['P'] }, fields[2]), false);
    assert.equal(matches({ status: ['A', 'R'] }, { op: 'in', value: ['R'] }, fields[2]), true);
  });
});

describe('applyFilters', () => {
  it('ands complete filters and skips incomplete ones', () => {
    const filters = [
      { field: 'status', op: 'in', value: ['P', 'R'] },
      { field: 'amount', op: 'gte', value: 5000000 },
      { field: 'title', op: 'contains', value: '' },
      { field: 'unknown', op: 'eq', value: 1 },
    ];
    assert.deepEqual(ids(applyFilters(rows, filters, fields)), [3]);
  });
  it('searches searchable fields, option labels included', () => {
    assert.deepEqual(ids(applyFilters(rows, [], fields, 'helmet')), [1]);
    assert.deepEqual(ids(applyFilters(rows, [], fields, 'approved')), [2]);
  });
});

describe('chips', () => {
  it('knows a complete filter', () => {
    assert.equal(isComplete({ op: 'between', value: [1, ''] }), false);
    assert.equal(isComplete({ op: 'in', value: [] }), false);
    assert.equal(isComplete({ op: 'eq', value: 0 }), true);
  });
  it('describes values', () => {
    assert.equal(describeValue({ op: 'in', value: ['P', 'A', 'R'] }, fields[2]), 'Pending, Approved +1');
    assert.equal(describeValue({ op: 'between', value: ['2026-12-01', '2026-12-31'] }, fields[3]), '2026-12-01 – 2026-12-31');
  });
});

describe('serializeFilters / parseFilters', () => {
  const list = [
    { field: 'status', op: 'in', value: ['P', 'A'] },
    { field: 'amount', op: 'between', value: [10, 20] },
    { field: 'title', op: 'contains', value: 'a&b=c' },
  ];

  it('round-trips filters through a URL parameter', () => {
    const params = new URLSearchParams();
    params.set('f', serializeFilters(list));
    assert.deepEqual(parseFilters(new URLSearchParams(params.toString()).get('f')), list);
  });

  it('gives empty results for empty or broken input', () => {
    assert.equal(serializeFilters([]), '');
    assert.equal(serializeFilters(null), '');
    assert.deepEqual(parseFilters(null), []);
    assert.deepEqual(parseFilters(''), []);
    assert.deepEqual(parseFilters('{not json'), []);
    assert.deepEqual(parseFilters('{"a":1}'), []);
    assert.deepEqual(parseFilters('[[1,"eq"],["x"],"y",["", "eq"],["title","eq","z"]]'), [{ field: 'title', op: 'eq', value: 'z' }]);
  });

  it('keeps a filter without value and drops unknown fields when fields are given', () => {
    assert.deepEqual(parseFilters(serializeFilters([{ field: 'title', op: 'contains' }])), [{ field: 'title', op: 'contains' }]);
    assert.deepEqual(parseFilters(serializeFilters(list), fields), list);
    assert.deepEqual(parseFilters(serializeFilters([{ field: 'nope', op: 'eq', value: 1 }]), fields), []);
  });
});
