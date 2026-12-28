import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { changeStarts, countChanges, diffFields, formatDiffValue, diffRows, diffSeq, foldRows, pairLines, splitLines, tokenize, wordDiff } from '@klaveriuzent/essential-ui-core/DiffViewer/diffUtils.js';

const types = (ops) => ops.map((o) => o.type[0]).join('');

describe('diff', () => {
  it('finds the edit script of two sequences', () => {
    assert.equal(types(diffSeq([], [])), '');
    assert.equal(types(diffSeq(['a', 'b', 'c'], ['a', 'b', 'c'])), 'eee');
    assert.equal(types(diffSeq(['a', 'b', 'c'], ['a', 'x', 'c'])), 'erae');
    assert.equal(types(diffSeq(['a'], ['a', 'b'])), 'ea');
    assert.equal(types(diffSeq(['a', 'b'], ['b'])), 're');
  });

  it('splits lines without a trailing empty line', () => {
    assert.deepEqual(splitLines('a\r\nb\n'), ['a', 'b']);
    assert.deepEqual(splitLines(''), []);
    assert.deepEqual(splitLines(null), []);
  });

  it('tokenizes words, spaces and punctuation', () => {
    assert.deepEqual(tokenize('Qty: 10 unit'), ['Qty', ':', ' ', '10', ' ', 'unit']);
  });

  it('highlights only the changed words', () => {
    const d = wordDiff('Qty 10 unit', 'Qty 12 unit');
    assert.deepEqual(d.old, [{ text: 'Qty ', changed: false }, { text: '10', changed: true }, { text: ' unit', changed: false }]);
    assert.deepEqual(d.new, [{ text: 'Qty ', changed: false }, { text: '12', changed: true }, { text: ' unit', changed: false }]);
  });

  it('pairs changed lines and counts additions / removals', () => {
    const rows = diffRows('a\nb\nc', 'a\nB\nc\nd');
    assert.deepEqual(rows.map((r) => r.type), ['equal', 'change', 'equal', 'add']);
    assert.equal(rows[1].old.num, 2);
    assert.equal(rows[3].new.num, 4);
    assert.deepEqual(countChanges(rows), { added: 2, removed: 1 });
  });

  it('pairs a changed line with its most alike new line, not the next one', () => {
    const rows = diffRows('9. Denda\n11. PO ini sah tanpa tanda tangan', '9. Denda\n11. Perselisihan dibawa ke pengadilan\n12. PO ini sah tanpa tanda tangan');
    assert.deepEqual(rows.map((r) => r.type), ['equal', 'add', 'change']);
    assert.equal(rows[2].old.num, 2);
    assert.equal(rows[2].new.num, 3);
    assert.ok(rows[2].old.parts.some((p) => p.changed && p.text === '11'));
  });

  it('can ignore whitespace differences', () => {
    const rows = diffRows('a  b', 'a b', { ignoreWhitespace: true });
    assert.deepEqual(rows.map((r) => r.type), ['equal']);
  });

  it('folds long unchanged runs around the changes', () => {
    const old = Array.from({ length: 20 }, (_, i) => `l${i}`).join('\n');
    const rows = diffRows(old, old.replace('l10', 'X'));
    const parts = foldRows(rows, 2);
    assert.deepEqual(parts.map((p) => (p.fold ? `fold${p.rows.length}` : p.rows.length)), ['fold8', 5, 'fold7']);
    assert.equal(parts[0].start, 0);
    // a short run is not folded
    assert.equal(foldRows(diffRows('a\nb\nc', 'a\nX\nc'), 3).length, 1);
    assert.equal(foldRows(rows, Infinity).length, 1);
  });

  it('compares records field by field', () => {
    const d = diffFields({ qty: 10, price: 5, items: [1] }, { qty: 12, price: 5, items: [1] }, [{ key: 'qty', label: 'Qty' }, { key: 'price' }, { key: 'items' }]);
    assert.deepEqual(d.map((f) => [f.label, f.changed]), [['Qty', true], ['price', false], ['items', false]]);
    assert.deepEqual(diffFields({ a: 1 }, { b: 2 }).map((f) => f.key), ['a', 'b']);
  });
});

describe('diff size limits', () => {
  it('falls back to remove-all / add-all without a table when the middle is too large', () => {
    const a = ['same', 'x1', 'x2', 'x3', 'end'];
    const b = ['same', 'y1', 'x2', 'end'];
    const ops = diffSeq(a, b, undefined, { maxCells: 10 }); // middle 3 x 2 -> 12 cells
    assert.equal(ops.tooLarge, true);
    assert.equal(types(ops), 'errraae');
    assert.equal(diffSeq(a, b).tooLarge, undefined);
  });

  it('a 3,000 x 3,000 line diff with nothing in common finishes fast and is flagged', () => {
    const oldText = Array.from({ length: 3000 }, (_, i) => `old line ${i} alpha`).join('\n');
    const newText = Array.from({ length: 3000 }, (_, i) => `new row ${i} beta`).join('\n');
    const t = performance.now();
    const rows = diffRows(oldText, newText);
    assert.ok(performance.now() - t < 1000, 'took too long');
    assert.equal(rows.tooLarge, true);
    assert.deepEqual(countChanges(rows), { added: 3000, removed: 3000 });
  });

  it('keeps the shared start and end equal in the fallback', () => {
    const rows = diffRows('a\nb\nc\nz', 'a\nB\nC\nz', { maxCells: 4 });
    assert.equal(rows.tooLarge, true);
    assert.equal(rows[0].type, 'equal');
    assert.equal(rows[rows.length - 1].type, 'equal');
    assert.equal(diffRows('a\nb', 'a\nc').tooLarge, undefined);
  });

  it('pairLines skips word pairing for large blocks', () => {
    const lines = Array.from({ length: 200 }, (_, i) => `item ${i} qty 5`);
    const changed = lines.map((l) => `${l} pcs`);
    assert.deepEqual(pairLines(lines, changed), []);
    assert.deepEqual(pairLines(lines.slice(0, 2), changed.slice(0, 2)), [
      [0, 0],
      [1, 1],
    ]);
  });

  it('finds the first row of every change block', () => {
    const t = (str) => [...str].map((c) => ({ type: c === 'e' ? 'equal' : c === 'a' ? 'add' : 'remove' }));
    assert.deepEqual(changeStarts(t('')), []);
    assert.deepEqual(changeStarts(t('eee')), []);
    assert.deepEqual(changeStarts(t('raeearra')), [0, 4]);
    assert.deepEqual(changeStarts(t('erea')), [1, 3]);
  });

  it('formats record values: numbers grouped, dates local, empty as nothing', () => {
    assert.equal(formatDiffValue(12450000), '12.450.000');
    assert.equal(formatDiffValue(1234.5, 'en-US'), '1,234.5');
    assert.equal(formatDiffValue(Infinity), 'Infinity');
    assert.equal(formatDiffValue(new Date(2026, 11, 23)), '23 Desember 2026');
    assert.match(formatDiffValue(new Date(2026, 11, 23, 14, 30)), /23 Desember 2026.*14.30/);
    assert.equal(formatDiffValue(new Date('x')), 'Invalid Date');
    assert.equal(formatDiffValue({ a: 1 }), '{"a":1}');
    assert.equal(formatDiffValue('Pcs'), 'Pcs');
    assert.equal(formatDiffValue(null), '');
    assert.equal(formatDiffValue(''), '');
    assert.equal(formatDiffValue(5, 'not a locale!'), '5');
  });
});
