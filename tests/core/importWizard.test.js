import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  autoMap,
  buildRows,
  decodeText,
  duplicatesOf,
  findHeaderRow,
  gridColumns,
  normalizeHeader,
  rowProblems,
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
