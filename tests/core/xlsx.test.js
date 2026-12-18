import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import zlib from 'node:zlib';
import { crc32, unzip, zip } from '@klaveriuzent/essential-ui-core/xlsx/zip.js';
import { colIndex, colName, escapeXml, fromSerial, isDateFormat, readCsv, readXlsx, toSerial, writeXlsx } from '@klaveriuzent/essential-ui-core/xlsx/xlsx.js';

/** Independent ZIP walk with node:zlib, to check our writer against another inflater and CRC. */
function nodeUnzip(bytes) {
  const buf = Buffer.from(bytes);
  const out = new Map();
  let p = 0;
  while (buf.readUInt32LE(p) === 0x04034b50) {
    const method = buf.readUInt16LE(p + 8);
    const crc = buf.readUInt32LE(p + 14);
    const size = buf.readUInt32LE(p + 18);
    const nameLen = buf.readUInt16LE(p + 26);
    const extra = buf.readUInt16LE(p + 28);
    const name = buf.subarray(p + 30, p + 30 + nameLen).toString('utf8');
    const body = buf.subarray(p + 30 + nameLen + extra, p + 30 + nameLen + extra + size);
    const data = method === 8 ? zlib.inflateRawSync(body) : body;
    assert.equal(zlib.crc32(data), crc, `crc of ${name}`);
    out.set(name, data.toString('utf8'));
    p += 30 + nameLen + extra + size;
  }
  return out;
}

describe('zip', () => {
  it('computes CRC-32 like zlib', () => {
    const bytes = new TextEncoder().encode('Purchase Order 2026 — Rp 12.450.000');
    assert.equal(crc32(bytes), zlib.crc32(bytes));
  });

  it('writes archives another unzipper reads (stored and deflated)', async () => {
    const files = [
      { name: 'a.txt', data: 'short' },
      { name: 'dir/b.xml', data: '<x>'.repeat(500) },
    ];
    for (const compress of [false, true]) {
      const bytes = await zip(files, { compress });
      const seen = nodeUnzip(bytes);
      assert.equal(seen.get('a.txt'), 'short');
      assert.equal(seen.get('dir/b.xml'), '<x>'.repeat(500));
      const back = await unzip(bytes);
      assert.equal(new TextDecoder().decode(back.get('dir/b.xml')), '<x>'.repeat(500));
    }
  });

  it('reads archives deflated by zlib', async () => {
    // hand-built single-entry archive from node:zlib
    const data = Buffer.from('halo dunia '.repeat(50));
    const packed = zlib.deflateRawSync(data);
    const name = Buffer.from('t.txt');
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(zlib.crc32(data), 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(zlib.crc32(data), 16);
    central.writeUInt32LE(packed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(1, 8);
    end.writeUInt16LE(1, 10);
    end.writeUInt32LE(46 + name.length, 12);
    end.writeUInt32LE(30 + name.length + packed.length, 16);
    const archive = Buffer.concat([local, name, packed, central, name, end]);
    const files = await unzip(archive);
    assert.equal(new TextDecoder().decode(files.get('t.txt')), data.toString());
  });
});

describe('xlsx', () => {
  it('names and parses column letters', () => {
    assert.deepEqual([0, 25, 26, 27, 701, 702].map(colName), ['A', 'Z', 'AA', 'AB', 'ZZ', 'AAA']);
    assert.deepEqual(['A1', 'Z9', 'AA10', 'AAA1'].map(colIndex), [0, 25, 26, 702]);
  });

  it('converts dates to serials and back', () => {
    const d = new Date(2026, 11, 4, 13, 30, 0);
    assert.equal(toSerial(new Date(1900, 0, 1)), 2);
    assert.equal(fromSerial(toSerial(d)).getTime(), d.getTime());
    assert.equal(isDateFormat('yyyy-mm-dd'), true);
    assert.equal(isDateFormat('#,##0'), false);
    assert.equal(isDateFormat('"Qty" 0'), false);
  });

  it('escapes XML and drops forbidden control characters', () => {
    assert.equal(escapeXml('A & B <c> "d"\u0001'), 'A &amp; B &lt;c&gt; &quot;d&quot;');
  });

  it('round-trips a sheet: text, numbers, booleans, dates, blanks, special characters', async () => {
    const date = new Date(2026, 0, 15);
    const rows = [
      ['No. PO', 'Vendor', 'Qty', 'Harga', 'Tanggal', 'Lunas'],
      ['PO-001', 'PT Alfa & Co <Jkt>', 10, 12450000.5, date, true],
      ['PO-002', 'CV Foxtrot "Jaya"', 0, -5, null, false],
      ['PO-003', 'Baris\nbaru', 3, 1e-7, date, null],
    ];
    const bytes = await writeXlsx([{ name: 'PO', rows, header: true, columns: [{ width: 12 }, { width: 30 }, {}, { numFmt: '#,##0' }] }]);
    const files = nodeUnzip(bytes);
    assert.ok(files.get('xl/worksheets/sheet1.xml').includes('state="frozen"'));
    assert.ok(files.get('xl/styles.xml').includes('formatCode="#,##0"'));

    const back = await readXlsx(bytes);
    assert.deepEqual(back.sheetNames, ['PO']);
    assert.deepEqual(back.rows[0], rows[0]);
    assert.deepEqual(back.rows[1].slice(0, 4), rows[1].slice(0, 4));
    assert.equal(back.rows[1][4].getTime(), date.getTime());
    assert.equal(back.rows[1][5], true);
    assert.deepEqual(back.rows[2], ['PO-002', 'CV Foxtrot "Jaya"', 0, -5, null, false]);
    assert.equal(back.rows[3][1], 'Baris\nbaru');
    assert.equal(back.rows[3][3], 1e-7);
  });

  it('picks a sheet by name or index', async () => {
    const bytes = await writeXlsx([
      { name: 'Vendor', rows: [['a']] },
      { name: 'Material', rows: [['b'], [], ['c']] },
    ]);
    assert.deepEqual((await readXlsx(bytes, { sheet: 'Material' })).rows, [['b'], [], ['c']]);
    assert.equal((await readXlsx(bytes, { sheet: 1 })).sheet, 'Material');
    await assert.rejects(readXlsx(bytes, { sheet: 'Nope' }));
  });

  it('names a sheet without a name attribute by its position', async () => {
    const bytes = await writeXlsx([{ name: 'Vendor', rows: [['a']] }]);
    const files = await unzip(bytes);
    const entries = [...files].map(([name, data]) => {
      const text = new TextDecoder().decode(data);
      return { name, data: name === 'xl/workbook.xml' ? text.replace(/ name="Vendor"/, '') : text };
    });
    const back = await readXlsx(await zip(entries));
    assert.deepEqual(back.sheetNames, ['Sheet1']);
    assert.equal(back.sheet, 'Sheet1');
    assert.deepEqual(back.rows, [['a']]);
  });

  it('reads inline strings, rich text and gaps written by other tools', async () => {
    const sheet =
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' +
      '<row r="2"><c r="B2" t="inlineStr"><is><t>inline</t></is></c><c r="D2" t="s"><v>0</v></c><c r="E2"/></row>' +
      '</sheetData></worksheet>';
    const sst = '<sst><si><r><t>rich </t></r><r><rPr><b/></rPr><t>text</t></r><rPh><t>x</t></rPh></si></sst>';
    const wb = '<workbook><sheets><sheet name="S" sheetId="1" r:id="rId1"/></sheets></workbook>';
    const rels = '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>';
    const bytes = await zip([
      { name: 'xl/workbook.xml', data: wb },
      { name: 'xl/_rels/workbook.xml.rels', data: rels },
      { name: 'xl/sharedStrings.xml', data: sst },
      { name: 'xl/worksheets/sheet1.xml', data: sheet },
    ]);
    const { rows } = await readXlsx(bytes);
    assert.deepEqual(rows, [[], [null, 'inline', null, 'rich text', null]]);
  });
});

describe('csv', () => {
  it('guesses the separator and reads quoted fields', () => {
    assert.deepEqual(readCsv('﻿a;b;c\r\n1;"x;y";"say ""hi"""\n'), [
      ['a', 'b', 'c'],
      ['1', 'x;y', 'say "hi"'],
    ]);
    assert.deepEqual(readCsv('a,b\n"line\nbreak",2'), [
      ['a', 'b'],
      ['line\nbreak', '2'],
    ]);
    assert.deepEqual(readCsv('a\tb\n1\t2'), [
      ['a', 'b'],
      ['1', '2'],
    ]);
  });
});

describe('writeXlsx looks, formulas and page', () => {
  it('writes styled cells, formulas, merges, frozen panes and the page setup', async () => {
    const rows = [
      [{ value: 'Report', style: { bold: true, size: 14 } }],
      ['Item', 'A', 'B', 'Total'],
      ['x', { value: 1.5, style: { fill: '#dbeafe', border: true } }, 2, { formula: '=SUM(B3:C3)', value: 3.5, style: { bold: true } }],
      ['y', { value: 'late', style: { color: '#b91c1c', align: 'center', rotate: 90, wrap: true } }, null, { formula: 'B3&"!"', value: '1.5!' }],
      [{ style: { fill: '#fef3c7' } }],
    ];
    const bytes = await writeXlsx([
      {
        name: 'S',
        rows,
        columns: [null, { numFmt: '0.000' }],
        freeze: { rows: 2, cols: 1 },
        merges: ['A1:D1', 'bad'],
        rowHeights: [24],
        page: { paper: 'A3', orientation: 'landscape', fitToWidth: true },
      },
    ]);
    const files = nodeUnzip(bytes);
    const sheet = files.get('xl/worksheets/sheet1.xml');
    const styles = files.get('xl/styles.xml');
    assert.match(sheet, /<pane xSplit="1" ySplit="2" topLeftCell="B3" activePane="bottomRight" state="frozen"\/>/);
    assert.match(sheet, /<mergeCells count="1"><mergeCell ref="A1:D1"\/><\/mergeCells>/);
    assert.match(sheet, /<row r="1" ht="24" customHeight="1">/);
    assert.match(sheet, /<sheetPr><pageSetUpPr fitToPage="1"\/><\/sheetPr>/);
    assert.match(sheet, /<pageSetup paperSize="8" orientation="landscape" fitToWidth="1" fitToHeight="0"\/>/);
    assert.match(sheet, /<c r="D3" s="\d+"><f>SUM\(B3:C3\)<\/f><v>3.5<\/v><\/c>/);
    assert.match(sheet, /<c r="D4" t="str"><f>B3&amp;&quot;!&quot;<\/f><v>1.5!<\/v><\/c>/);
    assert.match(sheet, /<c r="A5" s="\d+"><\/c>/); // an empty cell that only has a fill
    assert.ok(styles.includes('<fgColor rgb="FFDBEAFE"/>'));
    assert.ok(styles.includes('<color rgb="FFB91C1C"/>'));
    assert.ok(styles.includes('<alignment horizontal="center" wrapText="1" textRotation="90"/>'));
    assert.ok(styles.includes('<left style="thin">'));
    assert.ok(styles.includes('formatCode="0.000"')); // the column format reaches the styled number
    assert.ok(styles.includes('<sz val="14"/>'));
    const back = await readXlsx(bytes);
    assert.equal(back.rows[2][1], 1.5);
    assert.equal(back.rows[2][3], 3.5);
    assert.equal(back.rows[3][3], '1.5!');
  });

  it('plain sheets keep their old styles', async () => {
    const files = nodeUnzip(await writeXlsx([{ rows: [['a', 1]], header: true }]));
    assert.ok(files.get('xl/styles.xml').includes('<fonts count="2">'));
    assert.ok(files.get('xl/styles.xml').includes('<fills count="2">'));
  });
});

describe('writeXlsx edge cases', () => {
  it('cleans sheet names: empty, apostrophes, History, duplicates in any case, 31 characters', async () => {
    const names = ['', "'Quoted'", 'history', 'Data', 'DATA', 'x'.repeat(40), 'X'.repeat(40), 'a/b', '[]', 'Sheet1'];
    const bytes = await writeXlsx(names.map((name) => ({ name, rows: [[1]] })));
    const { sheetNames } = await readXlsx(bytes);
    assert.deepEqual(sheetNames, ['Sheet1', 'Quoted', 'history (2)', 'Data', 'DATA (2)', 'x'.repeat(31), `${'X'.repeat(27)} (2)`, 'a b', 'Sheet9', 'Sheet1 (2)']);
    for (const n of sheetNames) assert.ok(n.length <= 31);
    assert.equal((await readXlsx(await writeXlsx([{ name: "''", rows: [] }]))).sheetNames[0], 'Sheet1');
  });

  it('writes NaN, Infinity and invalid dates as empty cells', async () => {
    const bad = new Date('nope');
    const bytes = await writeXlsx([{ rows: [[NaN, Infinity, -Infinity, bad, 1], [{ value: NaN, style: { bold: true } }, { value: bad }, { value: Infinity, formula: 'A1' }]] }]);
    const sheet = nodeUnzip(bytes).get('xl/worksheets/sheet1.xml');
    assert.ok(!/NaN|Infinity|Invalid/.test(sheet + nodeUnzip(bytes).get('xl/sharedStrings.xml')));
    const back = await readXlsx(bytes);
    assert.deepEqual(back.rows[0], [null, null, null, null, 1]);
    assert.deepEqual(back.rows[1].slice(0, 2), [null, null]);
  });

  it('keeps text that looks like an _xHHHH_ escape', async () => {
    const texts = ['_x0041_', 'a_x00e9_b', '_x005F_', 'x_x000D_'];
    const bytes = await writeXlsx([{ rows: [texts, [{ value: '_x0041_', formula: '"_x0041_"' }]] }]);
    assert.ok(nodeUnzip(bytes).get('xl/sharedStrings.xml').includes('_x005F_x0041_'));
    const back = await readXlsx(bytes);
    assert.deepEqual(back.rows[0], texts);
    assert.equal(back.rows[1][0], '_x0041_');
  });

  it('cuts text to the 32,767 characters a cell holds', async () => {
    const back = await readXlsx(await writeXlsx([{ rows: [['a'.repeat(40000), `${'b'.repeat(32766)}😀`]] }]));
    assert.equal(back.rows[0][0].length, 32767);
    assert.equal(back.rows[0][1], 'b'.repeat(32766)); // a character is not cut in half
  });

  it('reads ISO date cells and shared-string cells without a value', async () => {
    const files = await unzip(await writeXlsx([{ rows: [[1]] }]));
    const sheet = new TextDecoder()
      .decode(files.get('xl/worksheets/sheet1.xml'))
      .replace(/<sheetData>.*<\/sheetData>/, '<sheetData><row r="1"><c r="A1" t="d"><v>2026-03-05T08:30:00</v></c><c r="B1" t="d"><v>2026-03-05</v></c><c r="C1" t="s"/><c r="D1" t="d"><v>soon</v></c></row></sheetData>');
    const bytes = await zip([...files].map(([name, data]) => ({ name, data: name === 'xl/worksheets/sheet1.xml' ? sheet : data })));
    const [row] = (await readXlsx(bytes)).rows;
    assert.deepEqual(row[0], new Date(2026, 2, 5, 8, 30));
    assert.deepEqual(row[1], new Date(2026, 2, 5));
    assert.equal(row[2], null);
    assert.equal(row[3], 'soon');
  });
});
