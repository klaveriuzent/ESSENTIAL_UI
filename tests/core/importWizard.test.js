import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  acceptsFile,
  autoMap,
  buildRows,
  decodeText,
  duplicatesOf,
  fileProblem,
  findHeaderRow,
  gridColumns,
  keepFixes,
  normalizeHeader,
  problemSheet,
  readCsvRows,
  rowProblems,
  rowsChanged,
  sameMapping,
  templateSheet,
} from '@klaveriuzent/essential-ui-core/ImportWizard/importUtils.js';
import { readXlsx, writeXlsx } from '@klaveriuzent/essential-ui-core/xlsx/xlsx.js';

const fields = [
  { key: 'code', title: 'Kode vendor', required: true, unique: true, synonyms: ['vendor code', 'no vendor'] },
  { key: 'name', title: 'Nama vendor', required: true, synonyms: ['vendor name', 'perusahaan'] },
  { key: 'npwp', title: 'NPWP', validate: (v) => (/^\d{15,16}$/.test(String(v)) ? null : 'NPWP 15–16 digit') },
  { key: 'category', title: 'Kategori', type: 'select', options: ['IT', 'Safety', 'ATK'] },
  { key: 'limit', title: 'Limit kredit', type: 'currency', synonyms: ['credit limit'] },
  { key: 'since', title: 'Terdaftar sejak', type: 'date' },
];

describe('import: headers and mapping', () => {
  it('normalizes headers', () => {
    assert.equal(normalizeHeader('No. Vendor '), 'novendor');
    assert.equal(normalizeHeader('Kategori Barang/Jasa'), 'kategoribarangjasa');
    assert.equal(normalizeHeader('Énergie'), 'energie');
  });

  it('skips title rows above the header', () => {
    assert.equal(findHeaderRow([['Daftar vendor 2026'], [], ['Kode', 'Nama', 'NPWP', 'Kategori']]), 2);
    assert.equal(findHeaderRow([['a', 'b'], ['1', '2']]), 0);
    assert.equal(findHeaderRow([]), 0);
  });

  it('maps by title, key, synonyms and partial names, each column once', () => {
    const headers = ['Vendor Code', 'Nama Perusahaan', 'NPWP (16 digit)', 'Kategori', 'Credit Limit (Rp)', 'Catatan'];
    assert.deepEqual(autoMap(headers, fields), { code: 0, name: 1, npwp: 2, category: 3, limit: 4, since: null });
    assert.deepEqual(autoMap(['nama vendor', 'nama vendor'], fields.slice(0, 2)), { code: null, name: 0 });
  });
});

describe('import: rows', () => {
  const data = [
    ['V-001', 'PT Alfa Komputer', '012345678901234', 'it', '250.000.000', '04/01/2025'],
    [null, null, null, null, null, null],
    ['v-001', 'PT Duplikat', '12', 'Logistik', 'banyak', new Date(2025, 5, 1)],
    ['V-003', '', '0987654321098765', 'Safety', 75000000, 45658],
  ];
  const mapping = { code: 0, name: 1, npwp: 2, category: 3, limit: 4, since: 5 };

  it('builds typed rows, dropping blank ones and keeping file row numbers', () => {
    const rows = buildRows(data, mapping, fields);
    assert.equal(rows.length, 3);
    assert.deepEqual(rows[0], { __row: 2, code: 'V-001', name: 'PT Alfa Komputer', npwp: '012345678901234', category: 'IT', limit: 250000000, since: '2025-01-04' });
    assert.equal(rows[1].__row, 4);
    assert.equal(rows[1].since, '2025-06-01');
    assert.equal(rows[2].limit, 75000000);
    assert.equal(rows[2].since, '2025-01-01');
  });

  it('finds duplicates and problems per row', () => {
    const rows = buildRows(data, mapping, fields);
    assert.deepEqual([...duplicatesOf(rows, 'code')], ['v-001']);
    const cols = gridColumns(fields, rows, (v) => `Duplikat: ${v}`);
    const problems = rowProblems(rows, cols);
    assert.deepEqual(problems.get(0).map((p) => p.key), ['code']);
    assert.deepEqual(problems.get(1).map((p) => `${p.key}:${p.problem.code}`), ['code:custom', 'npwp:custom', 'category:option', 'limit:number']);
    assert.deepEqual(problems.get(2).map((p) => `${p.key}:${p.problem.code}`), ['name:required']);
  });
});

describe('import: template and text', () => {
  it('writes a template that reads back with the same headers', async () => {
    const sheet = templateSheet(fields, [{ code: 'V-001', name: 'PT Contoh', limit: 1000000, since: '2026-01-05' }]);
    assert.deepEqual(sheet.rows[0], ['Kode vendor *', 'Nama vendor *', 'NPWP', 'Kategori', 'Limit kredit', 'Terdaftar sejak']);
    const back = await readXlsx(await writeXlsx([sheet]));
    assert.deepEqual(back.rows[0], sheet.rows[0]);
    assert.equal(back.rows[1][4], 1000000);
    assert.equal(back.rows[1][5].getDate(), 5);
    assert.deepEqual(autoMap(back.rows[0], fields), { code: 0, name: 1, npwp: 2, category: 3, limit: 4, since: 5 });
  });

  it('decodes UTF-8 and falls back to Windows-1252', () => {
    assert.equal(decodeText(new TextEncoder().encode('Café')), 'Café');
    assert.equal(decodeText(new Uint8Array([0x43, 0x61, 0x66, 0xe9])), 'Café');
  });
});

describe('decodeText byte order marks', () => {
  it('reads UTF-16 LE and BE and UTF-8 with a BOM', () => {
    const le = new Uint8Array([0xff, 0xfe, 0x41, 0x00, 0xe9, 0x00]);
    const be = new Uint8Array([0xfe, 0xff, 0x00, 0x41, 0x00, 0xe9]);
    assert.equal(decodeText(le), 'Aé');
    assert.equal(decodeText(be), 'Aé');
    assert.equal(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, 0x43, 0x61, 0x66, 0xc3, 0xa9])), 'Café');
    assert.equal(decodeText(le.buffer), 'Aé');
  });
});

describe('import: file limits and reasons', () => {
  it('reads CSV rows within the limits and refuses larger files', () => {
    const csv = new TextEncoder().encode('a,b\n1,2\n3,4\n');
    assert.deepEqual(readCsvRows(csv), [['a', 'b'], ['1', '2'], ['3', '4']]);
    assert.throws(() => readCsvRows(csv, { maxRows: 2 }), /^Error: Too many rows/);
    assert.throws(() => readCsvRows(csv, { maxBytes: 4 }), /File too large/);
  });

  it('names the reason of a read error', () => {
    assert.equal(fileProblem(new Error('Too many rows: row 3 is past the limit of 2 rows')), 'tooManyRows');
    assert.equal(fileProblem(new Error('Too many cells: the sheet is past the limit')), 'tooLarge');
    assert.equal(fileProblem(new Error('ZIP file is too large when unpacked (the limit is 200 MB)')), 'tooLarge');
    assert.equal(fileProblem(new Error('File too large: 9 bytes')), 'tooLarge');
    assert.equal(fileProblem(new Error('No sheets in this workbook')), 'noSheets');
    assert.equal(fileProblem(new Error('Not a ZIP file'), new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1])), 'locked');
    assert.equal(fileProblem(new Error('Not a ZIP file'), new Uint8Array([1, 2, 3])), 'unreadable');
    assert.equal(fileProblem(undefined), 'unreadable');
  });

  it('checks a file against accept', () => {
    assert.equal(acceptsFile('Data.XLSX', '', '.xlsx,.csv'), true);
    assert.equal(acceptsFile('data.csv', 'text/csv', '.xlsx, .csv'), true);
    assert.equal(acceptsFile('photo.png', 'image/png', '.xlsx,.csv'), false);
    assert.equal(acceptsFile('photo.png', 'image/png', 'image/*'), true);
    assert.equal(acceptsFile('data.csv', 'text/csv', 'text/csv'), true);
    assert.equal(acceptsFile('any.bin', '', ''), true);
    assert.equal(acceptsFile('any.bin', '', undefined), true);
  });
});

describe('import: keeping fixes', () => {
  const f2 = [{ key: 'code' }, { key: 'name' }, { key: 'qty', type: 'number' }];
  const data = [['A', 'Satu', '1'], ['B', 'Dua', 'x'], ['C', 'Tiga', '3']];

  it('compares mappings and rows', () => {
    assert.equal(sameMapping({ code: 0, name: 1 }, { code: 0, name: 1, qty: null }, f2), true);
    assert.equal(sameMapping({ code: 0, name: 1 }, { code: 0, name: 2 }, f2), false);
    const built = buildRows(data, { code: 0, name: 1, qty: 2 }, f2);
    assert.equal(rowsChanged(built, built), false);
    assert.equal(rowsChanged(built, built.map((r) => ({ ...r }))), false);
    assert.equal(rowsChanged(built, built.map((r, i) => (i === 1 ? { ...r, qty: 2 } : r))), true);
    assert.equal(rowsChanged(built, built.slice(1)), true);
  });

  it('keeps fixes of columns whose mapping did not change, and deleted rows stay deleted', () => {
    const before = { code: 0, name: 1, qty: 2 };
    const built = buildRows(data, before, f2);
    const fixed = built.filter((r) => r.__row !== 4).map((r) => (r.__row === 3 ? { ...r, qty: 2, name: 'Dua!' } : r));
    const after = { code: 0, name: null, qty: 2 };
    const fresh = buildRows(data, after, f2);
    const kept = keepFixes(fresh, built, fixed, before, after, f2);
    assert.deepEqual(kept.map((r) => r.__row), [2, 3]);
    assert.equal(kept[1].qty, 2); // the fix stays: qty still reads column 2
    assert.equal(kept[1].name, null); // name is no longer mapped
  });
});

describe('import: report of rows with problems', () => {
  it('lists rows with problems, their values and reasons', () => {
    const f2 = [{ key: 'code', title: 'Kode', required: true }, { key: 'qty', title: 'Jumlah', type: 'number' }];
    const rows = buildRows([['A', '1'], ['', 'x']], { code: 0, qty: 1 }, f2);
    const problems = rowProblems(rows, f2);
    const sheet = problemSheet(rows, problems, f2, { rowTitle: 'Baris', problemTitle: 'Masalah', text: (_k, p) => p.code });
    assert.deepEqual(sheet.rows[0], ['Baris', 'Kode', 'Jumlah', 'Masalah']);
    assert.equal(sheet.rows.length, 2);
    assert.equal(sheet.rows[1][0], 3);
    assert.equal(sheet.rows[1][3], 'Kode: required; Jumlah: number');
  });
});
