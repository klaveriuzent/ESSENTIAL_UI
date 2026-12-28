import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  cellStatusOf,
  clearRange,
  displayCell,
  fillDown,
  formatNumber,
  isBlankRow,
  isDirty,
  nextProblemCell,
  normalizeRange,
  parseCell,
  parseDate,
  parseNumber,
  parseTsv,
  pasteMatrix,
  problemCells,
  rangeToTsv,
  requiredProblem,
  summarize,
  validateCell,
  validateRows,
} from '@klaveriuzent/essential-ui-core/EditableGrid/editableGridUtils.js';

const cols = [
  { key: 'item', type: 'text', required: true },
  { key: 'qty', type: 'number', min: 1 },
  { key: 'price', type: 'currency' },
  { key: 'uom', type: 'select', options: ['PCS', 'BOX', { value: 'L', label: 'Liter' }] },
  { key: 'date', type: 'date' },
  { key: 'total', type: 'currency', readOnly: true },
];

describe('editable grid: reading values', () => {
  it('reads numbers in both styles', () => {
    assert.equal(parseNumber('1.250.000,5'), 1250000.5);
    assert.equal(parseNumber('1,250,000.5'), 1250000.5);
    assert.equal(parseNumber('2.500'), 2500);
    assert.equal(parseNumber('12,5'), 12.5);
    assert.equal(parseNumber('Rp 2.500'), 2500);
    assert.equal(parseNumber('-3'), -3);
    assert.equal(parseNumber('(40)'), -40);
    assert.equal(parseNumber('1.5'), 1.5);
    assert.equal(parseNumber('2.500', { decimal: '.' }), 2.5);
    assert.equal(parseNumber(''), null);
    assert.ok(Number.isNaN(parseNumber('abc')));
    assert.ok(Number.isNaN(parseNumber('1.25.000')));
  });

  it('reads negative amounts as a spreadsheet copies them (sign or brackets around the currency)', () => {
    assert.equal(parseNumber('-Rp2.500,00'), -2500);
    assert.equal(parseNumber('-Rp 1.250.000,50'), -1250000.5);
    assert.equal(parseNumber('(Rp2.500)'), -2500);
    assert.equal(parseNumber('Rp-2.500'), -2500);
    assert.equal(parseNumber('−2.500'), -2500); // the minus sign character
  });

  it('formats numbers rupiah style', () => {
    assert.equal(formatNumber(1250000.5), '1.250.000,5');
    assert.equal(formatNumber(-1250, { precision: 2 }), '-1.250,00');
    assert.equal(formatNumber(1234.5, { group: ',', decimal: '.' }), '1,234.5');
  });

  it('reads dates', () => {
    assert.equal(parseDate('2026-12-04'), '2026-12-04');
    assert.equal(parseDate('04/12/2026'), '2026-12-04');
    assert.equal(parseDate('4-1-2027'), '2027-01-04');
    assert.equal(parseDate(46023), '2026-01-01');
    assert.equal(parseDate('31/02/2026'), undefined);
    assert.equal(parseDate(''), null);
  });

  it('parses cells per column type', () => {
    assert.deepEqual(parseCell(cols[1], ' 1.200 '), { value: 1200 });
    assert.deepEqual(parseCell(cols[1], 'dua'), { value: 'dua', error: 'number' });
    assert.deepEqual(parseCell(cols[3], 'liter'), { value: 'L' });
    assert.deepEqual(parseCell(cols[3], 'pcs'), { value: 'PCS' });
    assert.deepEqual(parseCell(cols[3], 'KG'), { value: 'KG', error: 'option' });
    assert.deepEqual(parseCell(cols[4], '01/02/2026'), { value: '2026-02-01' });
    assert.deepEqual(parseCell(cols[0], ''), { value: null });
  });

  it('shows cells per column type', () => {
    assert.equal(displayCell(cols[2], 12450000), 'Rp 12.450.000');
    assert.equal(displayCell(cols[3], 'L'), 'Liter');
    assert.equal(displayCell(cols[4], '2026-12-04'), '04/12/2026');
    assert.equal(displayCell(cols[1], null), '');
  });
});

describe('editable grid: validation', () => {
  it('reports required, type and range problems', () => {
    assert.deepEqual(validateCell(cols[0], ''), { code: 'required' });
    assert.deepEqual(validateCell(cols[1], 'x'), { code: 'number' });
    assert.deepEqual(validateCell(cols[1], 0), { code: 'min', limit: 1 });
    assert.deepEqual(validateCell(cols[3], 'KG'), { code: 'option' });
    assert.equal(validateCell(cols[1], 5), null);
    const custom = { key: 'code', validate: (v) => (/^MAT-/.test(v) ? null : 'Harus diawali MAT-') };
    assert.deepEqual(validateCell(custom, 'X1'), { code: 'custom', message: 'Harus diawali MAT-' });
  });

  it('required as a function of the row: true, a message, or nothing', () => {
    const reason = { key: 'reason', required: (row) => (row.diff ? 'Isi alasan' : false) };
    assert.deepEqual(validateCell(reason, null, { diff: -2 }), { code: 'custom', message: 'Isi alasan' });
    assert.equal(validateCell(reason, null, { diff: 0 }), null);
    assert.equal(validateCell(reason, 'Rusak', { diff: -2 }), null);
    const flag = { key: 'note', required: (row) => row.qty > 5 };
    assert.deepEqual(requiredProblem(flag, { qty: 6 }), { code: 'required' });
    assert.equal(requiredProblem(flag, { qty: 1 }), null);
    assert.equal(requiredProblem({ key: 'x' }, {}), null);
    // validateRows hands the row in: the empty reason cell carries the problem
    const errors = validateRows([{ diff: 3, reason: null }, { diff: 0, reason: null }], [{ key: 'diff' }, reason]);
    assert.deepEqual([...errors.entries()], [['0:reason', { code: 'custom', message: 'Isi alasan' }]]);
  });

  it('skips blank rows', () => {
    const errors = validateRows([{ item: '', qty: null }, { item: 'Kertas', qty: 0 }], cols);
    assert.deepEqual([...errors.keys()], ['1:qty']);
    assert.equal(isBlankRow({}, cols), true);
  });
});

describe('editable grid: ranges and clipboard', () => {
  const rows = [
    { item: 'Kertas A4', qty: 10, price: 52000, uom: 'BOX' },
    { item: 'Toner', qty: 2, price: 850000, uom: 'PCS' },
  ];

  it('normalizes ranges from any two corners', () => {
    assert.deepEqual(normalizeRange({ r: 3, c: 1 }, { r: 1, c: 4 }), { top: 1, bottom: 3, left: 1, right: 4 });
  });

  it('copies a range as TSV and reads TSV back', () => {
    const tsv = rangeToTsv(rows, cols, { top: 0, bottom: 1, left: 0, right: 2 }, (c, v) => displayCell(c, v));
    assert.equal(tsv, 'Kertas A4\t10\tRp 52.000\nToner\t2\tRp 850.000');
    assert.deepEqual(parseTsv(tsv + '\n'), [
      ['Kertas A4', '10', 'Rp 52.000'],
      ['Toner', '2', 'Rp 850.000'],
    ]);
    assert.deepEqual(parseTsv('"a\tb"\t"line\nbreak"\t"say ""hi"""'), [['a\tb', 'line\nbreak', 'say "hi"']]);
  });

  it('pastes a block, adding rows and skipping read-only columns', () => {
    const { rows: next, range } = pasteMatrix(rows, cols, { r: 1, c: 1 }, [
      ['5', '1.000.000'],
      ['3', '25.000,50'],
    ], { createRow: () => ({ item: '' }) });
    assert.equal(next.length, 3);
    assert.deepEqual(next[1], { item: 'Toner', qty: 5, price: 1000000, uom: 'PCS' });
    assert.deepEqual(next[2], { item: '', qty: 3, price: 25000.5 });
    assert.deepEqual(range, { top: 1, left: 1, bottom: 2, right: 2 });
    assert.equal(rows[1].qty, 2, 'original rows untouched');
    const skip = pasteMatrix(rows, cols, { r: 0, c: 5 }, [['99', 'extra']]);
    assert.equal(skip.rows[0].total, undefined);
  });

  it('fills a single pasted value over the whole selection', () => {
    const { rows: next } = pasteMatrix(rows, cols, { r: 0, c: 3 }, [['PCS']], { selection: { top: 0, bottom: 1, left: 3, right: 3 } });
    assert.deepEqual(next.map((r) => r.uom), ['PCS', 'PCS']);
  });

  it('fills down and clears ranges', () => {
    const three = [...rows, { item: 'Pulpen' }];
    const filled = fillDown(three, cols, { top: 0, bottom: 2, left: 3, right: 3 });
    assert.deepEqual(filled.map((r) => r.uom), ['BOX', 'BOX', 'BOX']);
    const cleared = clearRange(rows, cols, { top: 0, bottom: 0, left: 0, right: 5 });
    assert.deepEqual(cleared[0], { item: null, qty: null, price: null, uom: null, date: null });
  });

  it('sums columns and marks dirty cells', () => {
    assert.equal(summarize({ key: 'qty', summary: 'sum' }, rows), 12);
    assert.equal(summarize({ key: 'qty', summary: 'avg' }, rows), 6);
    assert.equal(summarize({ key: 'item', summary: 'count' }, rows), 2);
    assert.equal(summarize({ key: 'qty' }, rows), undefined);
    assert.equal(isDirty({ qty: 2 }, { qty: 2 }, 'qty'), false);
    assert.equal(isDirty({ qty: 2 }, { qty: 3 }, 'qty'), true);
    assert.equal(isDirty({}, { qty: null }, 'qty'), false);
    assert.equal(isDirty(undefined, { qty: 1 }, 'qty'), true);
  });
});

describe('editable grid: cell status', () => {
  const diff = { key: 'diff', cellStatus: (v, row, i) => (i === 9 ? 'nope' : v > 0 ? 'success' : v < 0 ? 'error' : row.flag ? 'warning' : undefined) };
  it('passes the known statuses through, anything else is null', () => {
    assert.equal(cellStatusOf(diff, 3, {}, 0), 'success');
    assert.equal(cellStatusOf(diff, -1, {}, 0), 'error');
    assert.equal(cellStatusOf(diff, 0, { flag: true }, 0), 'warning');
    assert.equal(cellStatusOf(diff, 0, {}, 0), null);
    assert.equal(cellStatusOf(diff, 3, {}, 9), null);
    assert.equal(cellStatusOf({ key: 'plain' }, 3, {}, 0), null);
  });
});

describe('editable grid: paste result and problem order', () => {
  const rows = [
    { item: 'Kertas', qty: 2 },
    { item: 'Toner', qty: 1 },
  ];

  it('counts written, invalid and skipped cells of a paste', () => {
    // item, qty, price, uom, date, total (read-only), then two columns past the last
    const res = pasteMatrix(rows, cols, { r: 0, c: 0 }, [['Pulpen', 'x', '1.000', 'PCS', '01/02/2026', '5', 'a', 'b']]);
    assert.equal(res.written, 5);
    assert.equal(res.invalid, 1, 'qty "x" is not a number');
    assert.equal(res.skipped, 3);
    assert.equal(res.skippedColumns, 3);
    // a column skipped on one line but written on none counts once; empty required cells count as invalid
    const two = pasteMatrix(rows, cols, { r: 0, c: 5 }, [['1'], ['2']]);
    assert.equal(two.written, 0);
    assert.equal(two.skippedColumns, 1);
    const empty = pasteMatrix(rows, cols, { r: 0, c: 0 }, [['', '0']]);
    assert.equal(empty.invalid, 2, 'item required, qty below min');
  });

  it('lists problem cells row by row and finds the next / previous one, wrapping around', () => {
    const cells = problemCells(new Map([['1:qty', {}], ['0:uom', {}], ['0:item', {}], ['2:gone', {}]]), cols);
    assert.deepEqual(cells, [{ r: 0, c: 0 }, { r: 0, c: 3 }, { r: 1, c: 1 }]);
    assert.deepEqual(nextProblemCell(cells, { r: 0, c: 0 }), { r: 0, c: 3 });
    assert.deepEqual(nextProblemCell(cells, { r: 1, c: 1 }), { r: 0, c: 0 });
    assert.deepEqual(nextProblemCell(cells, { r: 0, c: 3 }, -1), { r: 0, c: 0 });
    assert.deepEqual(nextProblemCell(cells, { r: 0, c: 0 }, -1), { r: 1, c: 1 });
    assert.equal(nextProblemCell([], { r: 0, c: 0 }), null);
  });
});
