import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { aggregate, csvSafe, exportCell, exportColumns, groupRows, toCsv } from '@klaveriuzent/essential-ui-core/Table/tableUtils.js';

const rows = [
  { po: 'PO-1', vendor: 'PT Alfa Jaya', amount: 100 },
  { po: 'PO-2', vendor: 'CV Echo', amount: 50 },
  { po: 'PO-3', vendor: 'PT Alfa Jaya', amount: 25 },
  { po: 'PO-4', vendor: 'CV Echo', amount: null },
];

describe('groupRows', () => {
  it('groups by a dataIndex in order of first appearance', () => {
    const groups = groupRows(rows, 'vendor');
    assert.deepEqual(groups.map((g) => g.key), ['PT Alfa Jaya', 'CV Echo']);
    assert.deepEqual(groups[0].rows.map((r) => r.po), ['PO-1', 'PO-3']);
  });
  it('accepts a function', () => {
    const groups = groupRows(rows, (r) => (r.amount >= 50 ? 'big' : 'small'));
    assert.deepEqual(groups.map((g) => [g.key, g.rows.length]), [['big', 2], ['small', 2]]);
  });
});

describe('aggregate', () => {
  const col = (how) => ({ dataIndex: 'amount', aggregate: how });
  it('sums, averages and finds min / max, skipping blanks', () => {
    assert.equal(aggregate(rows, col('sum')), 175);
    assert.equal(aggregate(rows, col('avg')), 175 / 3);
    assert.equal(aggregate(rows, col('min')), 25);
    assert.equal(aggregate(rows, col('max')), 100);
  });
  it('counts every row', () => assert.equal(aggregate(rows, col('count')), 4));
  it('takes a function and is undefined without an aggregate', () => {
    assert.equal(aggregate(rows, col((list) => list.length * 2)), 8);
    assert.equal(aggregate(rows, { dataIndex: 'amount' }), undefined);
    assert.equal(aggregate([], col('avg')), undefined);
  });
});

describe('export', () => {
  const columns = [
    { title: 'PO', dataIndex: 'po' },
    { title: 'Vendor', dataIndex: 'vendor' },
    { title: 'Amount', dataIndex: 'amount', exportValue: (v) => v ?? 0 },
    { title: 'Actions', key: 'actions', render: () => 'x' },
  ];
  it('skips columns without data', () => assert.deepEqual(exportColumns(columns).map((c) => c.title), ['PO', 'Vendor', 'Amount']));
  it('uses exportValue and blanks objects', () => {
    assert.equal(exportCell(rows[3], columns[2], 3), 0);
    assert.equal(exportCell({ po: { a: 1 } }, columns[0], 0), '');
  });
  it('writes CSV with quoting', () => {
    const csv = toCsv(columns, [{ po: 'PO-9', vendor: 'PT "Quote", Tbk', amount: 1.5 }]);
    assert.equal(csv, 'PO,Vendor,Amount\r\nPO-9,"PT ""Quote"", Tbk",1.5');
  });
  it('can use a semicolon', () => {
    assert.equal(toCsv(columns.slice(0, 2), rows.slice(0, 1), ';'), 'PO;Vendor\r\nPO-1;PT Alfa Jaya');
  });
});

describe('csvSafe / formula neutralising', () => {
  it('prefixes text that a spreadsheet would run as a formula', () => {
    assert.equal(csvSafe('=HYPERLINK("http://x","y")'), `'=HYPERLINK("http://x","y")`);
    assert.equal(csvSafe('+1+cmd'), "'+1+cmd");
    assert.equal(csvSafe('-2+3'), "'-2+3");
    assert.equal(csvSafe('@SUM(A1)'), "'@SUM(A1)");
    assert.equal(csvSafe('\t=1'), "'\t=1");
    assert.equal(csvSafe('\r=1'), "'\r=1");
  });

  it('keeps numbers and plain numeric text as they are', () => {
    assert.equal(csvSafe(-12.5), '-12.5');
    assert.equal(csvSafe(0), '0');
    assert.equal(csvSafe('-12,5'), '-12,5');
    assert.equal(csvSafe('+62'), '+62');
    assert.equal(csvSafe('-1.250.000'), '-1.250.000');
    assert.equal(csvSafe('PO-1'), 'PO-1');
    assert.equal(csvSafe(null), '');
  });

  it('toCsv neutralises cells and header titles', () => {
    const cols = [
      { title: '=Title', dataIndex: 'a' },
      { title: 'Amount', dataIndex: 'b' },
    ];
    const csv = toCsv(cols, [
      { a: '=cmd|"/c calc"!A1', b: -12.5 },
      { a: '@x', b: '-12,5' },
      { a: '\tlead', b: '+1' },
    ]);
    assert.deepEqual(csv.split('\r\n'), [`'=Title,Amount`, `"'=cmd|""/c calc""!A1",-12.5`, `'@x,"-12,5"`, `'\tlead,+1`]);
  });

  it('a carriage return at the start is quoted and neutralised', () => {
    const csv = toCsv([{ title: 'A', dataIndex: 'a' }], [{ a: '\r=1' }]);
    assert.equal(csv, `A\r\n"'\r=1"`);
  });
});

describe('export of dates and separators', () => {
  const col = { title: 'D', dataIndex: 'd' };
  it('writes a Date as local date, with the time only when it is not midnight', () => {
    assert.equal(exportCell({ d: new Date(2026, 0, 1) }, col, 0), '2026-01-01');
    assert.equal(exportCell({ d: new Date(2026, 0, 1, 9, 5) }, col, 0), '2026-01-01 09:05');
    assert.equal(exportCell({ d: new Date(2026, 0, 1, 9, 5, 7) }, col, 0), '2026-01-01 09:05:07');
  });
  it('an invalid Date is empty, not an error', () => {
    assert.equal(exportCell({ d: new Date('nope') }, col, 0), '');
    assert.equal(toCsv([col], [{ d: new Date('nope') }]), 'D\r\n');
  });
  it('quotes a value holding the separator in use', () => {
    assert.equal(toCsv([{ title: 'A', dataIndex: 'a' }, { title: 'B', dataIndex: 'b' }], [{ a: 'x\ty', b: 'z' }], '\t'), 'A\tB\r\n"x\ty"\tz');
    assert.equal(toCsv([{ title: 'A', dataIndex: 'a' }], [{ a: 'say "hi"\nbye' }], '\t'), 'A\r\n"say ""hi""\nbye"');
  });
});
