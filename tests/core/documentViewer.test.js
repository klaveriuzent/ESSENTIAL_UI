import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { checkPdfSource, documentKind, fileNameOf, formatFileSize, isDataUrl, looksLikePdf, nextZoom, pdfSourceKnown, previewable, readPdfSource } from '@klaveriuzent/essential-ui-core/DocumentViewer/viewer.js';

describe('document viewer', () => {
  it('tells the kind from the type, then the name, then the url', () => {
    assert.equal(documentKind({ type: 'application/pdf' }), 'pdf');
    assert.equal(documentKind({ type: 'image/jpeg', name: 'x.pdf' }), 'image');
    assert.equal(documentKind({ type: 'text/csv' }), 'text');
    assert.equal(documentKind({ type: 'application/zip', name: 'a.pdf' }), 'other');
    assert.equal(documentKind({ name: 'Scan.JPG' }), 'image');
    assert.equal(documentKind({ url: '/files/PO-1.pdf?v=2#page=3' }), 'pdf');
    assert.equal(documentKind({ url: 'blob:https://app/123' }), 'other');
    assert.equal(documentKind({ url: 'data:image/png;base64,AAAA' }), 'image');
  });

  it('never previews script urls, and data: only for pictures and PDFs', () => {
    assert.equal(previewable('javascript:alert(1)', 'pdf'), false);
    assert.equal(previewable(' java\tscript:alert(1)', 'image'), false);
    assert.equal(previewable('data:text/html,<b>x</b>', 'pdf'), false);
    assert.equal(previewable('data:image/svg+xml,<svg/>', 'image'), false);
    assert.equal(previewable('data:image/png;base64,AAAA', 'image'), true);
    assert.equal(previewable('data:application/pdf;base64,AAAA', 'pdf'), true);
    assert.equal(previewable('https://x/a.pdf', 'pdf'), true);
    assert.equal(previewable('', 'pdf'), false);
  });

  it('reads a data: scheme hidden by tabs or control characters as data:', () => {
    assert.equal(previewable('da\tta:text/html,<script>alert(1)</script>', 'text'), false);
    assert.equal(previewable('\u0001data:text/html,<script>alert(1)</script>', 'text'), false);
    assert.equal(previewable(' d\na\rta:image/svg+xml,<svg/>', 'image'), false);
    assert.equal(previewable('\u0001data:image/png;base64,AAAA', 'image'), true);
  });

  it('knows without reading whether a PDF source may be shown unsandboxed', () => {
    assert.equal(looksLikePdf('%PDF-1.7'), true);
    assert.equal(looksLikePdf('<html>%PDF-'), false);
    assert.equal(looksLikePdf('junk\n%PDF-1.4', true), true);
    // remote files cannot be read from another site: the server's Content-Type decides
    assert.equal(pdfSourceKnown('https://x/a.pdf'), true);
    assert.equal(pdfSourceKnown('/files/a.pdf'), true);
    assert.equal(pdfSourceKnown(''), false);
    assert.equal(pdfSourceKnown('blob:https://app/1'), null);
    assert.equal(pdfSourceKnown(' b\tlob:https://app/1'), null);
    assert.equal(pdfSourceKnown(`data:application/pdf;base64,${btoa('%PDF-1.7 ...')}`), true);
    assert.equal(pdfSourceKnown('data:application/pdf,%25PDF-1.4'), true);
    assert.equal(pdfSourceKnown(`data:application/pdf;base64,${btoa('<script>alert(1)</script>')}`), false);
    assert.equal(pdfSourceKnown('data:text/html,%25PDF-'), false);
    assert.equal(pdfSourceKnown('data:application/pdf;base64,***'), false);
  });

  it('reads a blob: PDF and refuses one that is really a page', async () => {
    const url = (blob) => URL.createObjectURL(blob);
    assert.equal(await checkPdfSource(url(new Blob(['%PDF-1.7\n...'], { type: 'application/pdf' }))), true);
    assert.equal(await checkPdfSource(url(new Blob(['%PDF-1.7\n...']))), true);
    assert.equal(await checkPdfSource(url(new Blob(['<script>parent.x=1</script>'], { type: 'text/html' }))), false);
    // named or typed PDF but HTML inside: the browser would sniff an untyped one as a page
    assert.equal(await checkPdfSource(url(new Blob(['<html><script>parent.x=1</script>']))), false);
    assert.equal(await checkPdfSource(url(new Blob(['<html>'], { type: 'application/pdf' }))), false);
    assert.equal(await checkPdfSource(url(new Blob(['x\n%PDF-1.4'], { type: 'application/pdf' }))), true);
    assert.equal(await checkPdfSource(url(new Blob(['x\n%PDF-1.4']))), false);
    assert.equal(await checkPdfSource('blob:nodedata:missing'), false);
    const failing = async () => {
      throw new Error('offline');
    };
    assert.equal(await checkPdfSource('blob:https://app/1', failing), false);
    assert.equal(await checkPdfSource('https://x/a.pdf', failing), true);
  });

  it('tells a file that could not be read from one that is not a PDF', async () => {
    const url = (blob) => URL.createObjectURL(blob);
    assert.equal(await readPdfSource(url(new Blob(['%PDF-1.7'], { type: 'application/pdf' }))), 'pdf');
    assert.equal(await readPdfSource(url(new Blob(['<html>'], { type: 'text/html' }))), 'other');
    assert.equal(await readPdfSource('blob:https://app/1', async () => Promise.reject(new Error('offline'))), 'failed');
    assert.equal(await readPdfSource('blob:https://app/1', async () => ({ ok: false, headers: new Headers() })), 'failed');
    assert.equal(await readPdfSource(`data:application/pdf;base64,${btoa('<b>x</b>')}`), 'other');
    assert.equal(await readPdfSource('https://x/a.pdf'), 'pdf');
    assert.equal(isDataUrl(' da\tta:image/png;base64,AAAA'), true);
    assert.equal(isDataUrl('https://x/a.png'), false);
    assert.equal(isDataUrl(undefined), false);
  });

  it('formats sizes and file names', () => {
    assert.equal(formatFileSize(512), '512 B');
    assert.equal(formatFileSize(48_300), '47.2 KB');
    assert.equal(formatFileSize(3 * 1024 * 1024, ','), '3,0 MB');
    assert.equal(formatFileSize(250 * 1024), '250 KB');
    assert.equal(formatFileSize(undefined), '');
    assert.equal(fileNameOf('https://x/files/Surat%20jalan.png?x=1'), 'Surat jalan.png');
    assert.equal(fileNameOf('blob:'), 'blob:');
  });

  it('steps the zoom', () => {
    assert.equal(nextZoom(1, 1), 1.25);
    assert.equal(nextZoom(1, -1), 0.75);
    assert.equal(nextZoom(0.62, 1), 0.75);
    assert.equal(nextZoom(0.62, -1), 0.5);
    assert.equal(nextZoom(4, 1), 4);
    assert.equal(nextZoom(0.25, -1), 0.25);
  });
});
