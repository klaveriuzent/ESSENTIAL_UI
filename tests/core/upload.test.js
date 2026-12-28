import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { checkFiles, describeAccept, formatBytes, matchesAccept } from '@klaveriuzent/essential-ui-core/Upload/uploadUtils.js';

const f = (name, type = '', size = 1) => ({ name, type, size });

describe('upload checks', () => {
  it('matches accept by extension, exact type and type/*', () => {
    assert.equal(matchesAccept(f('Laporan.PDF'), '.pdf'), true);
    assert.equal(matchesAccept(f('a.png', 'image/png'), 'image/*'), true);
    assert.equal(matchesAccept(f('a.png', 'IMAGE/PNG'), 'image/png'), true);
    assert.equal(matchesAccept(f('a.docx', 'application/msword'), '.pdf, image/*'), false);
    assert.equal(matchesAccept(f('a.docx'), ''), true);
    assert.equal(matchesAccept(f('a.docx'), undefined), true);
    assert.equal(matchesAccept(f('a.docx'), ' , '), true);
  });

  it('tells why each refused file was refused, in picking order', () => {
    const files = [f('a.pdf', 'application/pdf', 10), f('b.docx', '', 10), f('c.pdf', 'application/pdf', 5000), f('d.pdf', 'application/pdf', 10)];
    const { accepted, rejected } = checkFiles(files, { accept: '.pdf', multiple: true, maxSize: 1000 });
    assert.deepEqual(accepted.map((x) => x.name), ['a.pdf', 'd.pdf']);
    assert.deepEqual(rejected.map((r) => [r.file.name, r.reason]), [
      ['b.docx', 'type'],
      ['c.pdf', 'size'],
    ]);
  });

  it('takes only the first file without multiple', () => {
    const { accepted, rejected } = checkFiles([f('a.pdf'), f('b.pdf')]);
    assert.deepEqual(accepted.map((x) => x.name), ['a.pdf']);
    assert.deepEqual(rejected.map((r) => r.reason), ['multiple']);
  });

  it('refuses files beyond maxCount (> 1) instead of pushing old ones out', () => {
    const { accepted, rejected } = checkFiles([f('a'), f('b'), f('c')], { multiple: true, maxCount: 3, current: 1 });
    assert.deepEqual(accepted.map((x) => x.name), ['a', 'b']);
    assert.deepEqual(rejected.map((r) => [r.file.name, r.reason]), [['c', 'count']]);
    // a list already over the limit takes nothing
    assert.equal(checkFiles([f('a')], { maxCount: 2, current: 5 }).accepted.length, 0);
  });

  it('keeps replacing with maxCount 1', () => {
    const { accepted, rejected } = checkFiles([f('a')], { maxCount: 1, current: 1 });
    assert.equal(accepted.length, 1);
    assert.equal(rejected.length, 0);
  });

  it('a refused type does not use up a free place', () => {
    const { accepted } = checkFiles([f('x.doc'), f('a.pdf')], { multiple: true, accept: '.pdf', maxCount: 2, current: 1 });
    assert.deepEqual(accepted.map((x) => x.name), ['a.pdf']);
  });

  it('formats sizes for people', () => {
    assert.equal(formatBytes(512), '512 B');
    assert.equal(formatBytes(1536), '1.5 KB');
    assert.equal(formatBytes(2 * 1024 * 1024), '2 MB');
    assert.equal(formatBytes(1.25 * 1024 * 1024, ','), '1,3 MB');
    assert.equal(formatBytes(-1), '');
    assert.equal(formatBytes(Number.NaN), '');
  });

  it('describes accept rules in plain words', () => {
    assert.equal(describeAccept('.pdf,.xlsx,.xls'), 'PDF, XLSX, XLS');
    assert.equal(describeAccept('image/*,image/svg+xml', (k) => (k === 'image' ? 'gambar' : k)), 'gambar, SVG');
    assert.equal(describeAccept('.pdf,application/pdf'), 'PDF');
    assert.equal(describeAccept(undefined), '');
  });
});
