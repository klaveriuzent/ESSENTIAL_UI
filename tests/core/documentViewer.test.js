import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { documentKind, fileNameOf, formatFileSize, nextZoom, previewable } from '@klaveriuzent/essential-ui-core/DocumentViewer/viewer.js';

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
