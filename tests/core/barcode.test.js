import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CODE_B, CODE_C, PATTERNS, START_B, START_C, STOP, bars, checksum, code128, encodeValues, invalidChar, widthsOf } from '@klaveriuzent/essential-ui-core/Barcode/barcodeUtils.js';

describe('Code 128', () => {
  it('has 107 distinct symbols of 11 modules (stop: 13)', () => {
    assert.equal(PATTERNS.length, 107);
    assert.equal(new Set(PATTERNS).size, 107);
    PATTERNS.forEach((p, i) => assert.equal([...p].reduce((s, d) => s + Number(d), 0), i === STOP ? 13 : 11, `symbol ${i}`));
  });

  it('encodes text in code set B', () => {
    assert.deepEqual(encodeValues('PO-1'), [START_B, 48, 47, 13, 17]);
  });

  it('packs an all-digit text in code set C', () => {
    assert.deepEqual(encodeValues('12345678'), [START_C, 12, 34, 56, 78]);
    // odd length: the first digit goes in B, the rest pairs up in C
    assert.deepEqual(encodeValues('12345'), [START_B, 17, CODE_C, 23, 45]);
  });

  it('switches to C for a long run of digits, putting an odd digit in B first', () => {
    assert.deepEqual(encodeValues('GR-2026-00157'), [START_B, 39, 50, 13, 18, 16, 18, 22, 13, 16, CODE_C, 1, 57]);
    assert.deepEqual(encodeValues('MAT123456X'), [START_B, 45, 33, 52, CODE_C, 12, 34, 56, CODE_B, 56]);
    // a short run in the middle stays in B
    assert.deepEqual(encodeValues('A1234B'), [START_B, 33, 17, 18, 19, 20, 34]);
  });

  it('computes the modulo 103 checksum', () => {
    assert.equal(checksum([START_C, 12, 34, 56, 78]), 47); // 105 + 12 + 68 + 168 + 312 = 665
    assert.equal(checksum([START_B, 48, 74, 74, 17, 18, 19, 35]), (104 + 48 + 148 + 222 + 68 + 90 + 114 + 245) % 103);
    const full = code128('12345678');
    assert.deepEqual(full, [START_C, 12, 34, 56, 78, 47, STOP]);
  });

  it('turns symbols into bars with a quiet zone', () => {
    const { bars: list, width } = bars('12', 10);
    // start C, "12", checksum, stop = 11 * 3 + 13 modules + 2 * 10 quiet zone
    assert.equal(width, 11 * 3 + 13 + 20);
    assert.equal(list[0][0], 10);
    assert.equal(widthsOf([START_C])[0], 2);
  });

  it('rejects characters outside printable ASCII', () => {
    assert.throws(() => encodeValues('Gudang ✓'), RangeError);
    assert.throws(() => encodeValues('a\nb'), RangeError);
  });

  it('names the first character it cannot encode', () => {
    assert.equal(invalidChar('PO-1'), null);
    assert.equal(invalidChar(''), null);
    assert.equal(invalidChar('Helm ✓ x'), '✓');
    assert.equal(invalidChar('a\tb'), 'U+0009');
    assert.equal(invalidChar('a\u00a0b'), 'U+00A0');
    assert.equal(invalidChar('Ä'), 'Ä');
  });
});
