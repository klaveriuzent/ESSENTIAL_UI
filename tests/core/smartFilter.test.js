import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { matches } from '@klaveriuzent/essential-ui-core/FilterBar/filters.js';
import { mergeFilters, numberAt, parseQuery, readNumber, tokenize } from '@klaveriuzent/essential-ui-core/SmartFilter/smartFilterUtils.js';

const NOW = new Date(2026, 11, 4); // Friday 4 December 2026
const opt = (label, value = label) => ({ label, value });
const FIELDS = [
  { key: 'poNumber', label: 'Nomor PO', type: 'text', synonyms: ['no po'] },
  { key: 'vendor', label: 'Vendor', type: 'select', options: [opt('PT Alfa Komputer'), opt('CV Foxtrot Safety'), opt('PT Charlie Stationery')] },
  { key: 'status', label: 'Status', type: 'select', options: [opt('Draft'), opt('Pending'), opt('Approved'), opt('Rejected')] },
  { key: 'amount', label: 'Nilai', type: 'number' },
  { key: 'date', label: 'Tanggal', type: 'date' },
  { key: 'dueDate', label: 'Jatuh tempo', type: 'date' },
];
const parse = (text, o) => parseQuery(text, FIELDS, { now: NOW, ...o });

describe('smart filter parsing', () => {
  it('reads numbers with Indonesian and English separators and scales', () => {
    assert.equal(readNumber('100.000'), 100000);
    assert.equal(readNumber('2.500.000'), 2500000);
    assert.equal(readNumber('1,5'), 1.5);
    assert.equal(readNumber('1.5'), 1.5);
    assert.equal(readNumber('1,000,000'), 1000000);
    assert.equal(readNumber('Rp12.000'), 12000);
    const tk = tokenize('100jt 2 juta 1,5M 3m');
    assert.equal(numberAt(tk, 0).value, 100e6);
    assert.equal(numberAt(tk, 1).value, 2e6);
    assert.equal(numberAt(tk, 3, 'id').value, 1.5e9);
    assert.equal(numberAt(tk, 4, 'en').value, 3e6);
  });

  it('reads the example sentence into three filters', () => {
    const r = parse('PO di atas 100 juta bulan ini status menunggu', { stopWords: ['po'] });
    assert.deepEqual(r.filters, [
      { field: 'amount', op: 'gt', value: 100e6 },
      { field: 'date', op: 'between', value: ['2026-12-01', '2026-12-31'] },
      { field: 'status', op: 'in', value: ['Pending'] },
    ]);
    assert.equal(r.search, '');
    assert.equal(r.parts.map((p) => p.text).join(''), 'PO di atas 100 juta bulan ini status menunggu');
    assert.deepEqual(r.parts.filter((p) => p.filter !== undefined).map((p) => p.text), ['di atas 100 juta', 'bulan ini', 'status menunggu']);
  });

  it('understands English too', () => {
    const r = parse('approved or pending orders over 50m last month');
    assert.deepEqual(r.filters, [
      { field: 'status', op: 'in', value: ['Approved', 'Pending'] },
      { field: 'amount', op: 'gt', value: 50e6 },
      { field: 'date', op: 'between', value: ['2026-11-01', '2026-11-30'] },
    ]);
    assert.equal(r.search, 'orders');
  });

  it('handles between, at least / at most and equal amounts', () => {
    assert.deepEqual(parse('antara 10 dan 20 juta').filters, [{ field: 'amount', op: 'between', value: [10e6, 20e6] }]);
    assert.deepEqual(parse('minimal 5 jt').filters, [{ field: 'amount', op: 'gte', value: 5e6 }]);
    assert.deepEqual(parse('nilai 250 ribu').filters, [{ field: 'amount', op: 'eq', value: 250000 }]);
    assert.deepEqual(parse('di bawah Rp1.500.000').filters, [{ field: 'amount', op: 'lt', value: 1500000 }]);
  });

  it('uses the named date field and relative dates', () => {
    assert.deepEqual(parse('jatuh tempo minggu ini').filters, [{ field: 'dueDate', op: 'between', value: ['2026-11-30', '2026-12-06'] }]);
    assert.deepEqual(parse('hari ini').filters, [{ field: 'date', op: 'on', value: '2026-12-04' }]);
    assert.deepEqual(parse('sebelum 1 november 2026').filters, [{ field: 'date', op: 'before', value: '2026-11-01' }]);
    assert.deepEqual(parse('bulan oktober').filters, [{ field: 'date', op: 'between', value: ['2026-10-01', '2026-10-31'] }]);
    const both = parse('hari ini atau kemarin');
    assert.deepEqual(both.filters, [{ field: 'date', op: 'between', value: ['2026-12-03', '2026-12-04'] }]);
    assert.deepEqual(both.parts, [{ text: 'hari ini atau kemarin', filter: 0 }]);
  });

  it('reads counted periods and quarters', () => {
    // today is Friday 4 December 2026
    const range = (text) => parse(text).filters.map((f) => f.value)[0];
    assert.deepEqual(range('3 hari terakhir'), ['2026-12-02', '2026-12-04']);
    assert.deepEqual(range('last 14 days'), ['2026-11-21', '2026-12-04']);
    assert.deepEqual(range('2 bulan terakhir'), ['2026-10-05', '2026-12-04']);
    assert.equal(range('7 hari lalu'), '2026-11-27');
    assert.equal(range('3 days ago'), '2026-12-01');
    assert.deepEqual(range('2 minggu yang lalu'), ['2026-11-16', '2026-11-22']);
    assert.deepEqual(range('1 bulan lalu'), ['2026-11-01', '2026-11-30']);
    assert.deepEqual(range('kuartal ini'), ['2026-10-01', '2026-12-31']);
    assert.deepEqual(range('last quarter'), ['2026-07-01', '2026-09-30']);
    assert.deepEqual(range('minggu lalu'), ['2026-11-23', '2026-11-29']);
    // the length of a shorter month
    const feb = parseQuery('1 bulan terakhir', [{ key: 'date', label: 'Tanggal', type: 'date' }], { now: new Date(2026, 2, 31) });
    assert.deepEqual(feb.filters[0].value, ['2026-03-01', '2026-03-31']);
  });

  it('keeps the named period in for "sejak" / "sampai" and leaves it out for "setelah" / "sebelum"', () => {
    const now = new Date(2026, 10, 20); // 20 November 2026
    const fields = [{ key: 'date', label: 'Tanggal', type: 'date' }];
    const one = (text) => parseQuery(text, fields, { now }).filters[0];
    const pass = (text, day) => matches({ date: day }, one(text), fields[0]);
    assert.deepEqual(one('sejak bulan lalu'), { field: 'date', op: 'after', value: '2026-09-30' });
    assert.deepEqual(one('sampai bulan lalu'), { field: 'date', op: 'before', value: '2026-11-01' });
    assert.equal(pass('sejak bulan lalu', '2026-10-01'), true);
    assert.equal(pass('sejak bulan lalu', '2026-09-30'), false);
    assert.equal(pass('mulai bulan lalu', '2026-11-20'), true);
    assert.equal(pass('since last month', '2026-10-01'), true);
    assert.equal(pass('sampai bulan lalu', '2026-10-31'), true);
    assert.equal(pass('sampai bulan lalu', '2026-11-01'), false);
    assert.equal(pass('hingga bulan lalu', '2026-10-01'), true);
    assert.equal(pass('until last month', '2026-10-31'), true);
    assert.equal(pass('setelah bulan lalu', '2026-10-31'), false);
    assert.equal(pass('setelah bulan lalu', '2026-11-01'), true);
    assert.equal(pass('sebelum bulan lalu', '2026-10-01'), false);
    assert.equal(pass('sebelum bulan lalu', '2026-09-30'), true);
  });

  it('negates options and matches vendor names by a distinctive word', () => {
    assert.deepEqual(parse('bukan draft').filters, [{ field: 'status', op: 'notIn', value: ['Draft'] }]);
    assert.deepEqual(parse('vendor alfa').filters, [{ field: 'vendor', op: 'in', value: ['PT Alfa Komputer'] }]);
    assert.deepEqual(parse('pt charlie stationery ditolak').filters, [
      { field: 'vendor', op: 'in', value: ['PT Charlie Stationery'] },
      { field: 'status', op: 'in', value: ['Rejected'] },
    ]);
  });

  it('takes a text field value after its name and leaves the rest as search', () => {
    const r = parse('no po 2026-0012 laptop');
    assert.deepEqual(r.filters, [{ field: 'poNumber', op: 'contains', value: '2026-0012' }]);
    assert.equal(r.search, 'laptop');
    assert.deepEqual(parse('laptop kerja').filters, []);
    assert.equal(parse('laptop kerja').search, 'laptop kerja');
  });

  it('merges new filters with the current ones by field', () => {
    const current = [{ field: 'status', op: 'in', value: ['Draft'] }, { field: 'vendor', op: 'in', value: ['X'] }];
    const next = [{ field: 'status', op: 'in', value: ['Pending'] }];
    assert.deepEqual(mergeFilters(current, next), [current[1], next[0]]);
    assert.deepEqual(mergeFilters(current, next, 'replace'), next);
  });
});

describe('parseQuery with a select field whose options are not loaded yet', () => {
  it('does not throw when the query names that field', () => {
    const fields = [{ key: 'status', label: 'Status', type: 'select' }, ...FIELDS.filter((f) => f.key !== 'status')];
    assert.doesNotThrow(() => parseQuery('status menunggu', fields, { now: NOW }));
    assert.doesNotThrow(() => parseQuery('status pending atau draft', fields, { now: NOW }));
  });
});
