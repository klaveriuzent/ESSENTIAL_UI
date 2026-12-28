import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MAX_DIGITS,
  deleteAcrossGroup,
  digitCount,
  formatAmount,
  formatTyping,
  positionAfter,
  rangeIssue,
  readPasted,
  significantBefore,
  typedDecimal,
} from '@klaveriuzent/essential-ui-core/CurrencyInput/currency.js';

describe('formatAmount', () => {
  it('groups thousands the Indonesian way', () => {
    assert.equal(formatAmount(1250000), '1.250.000');
    assert.equal(formatAmount(0), '0');
    assert.equal(formatAmount(-4500), '-4.500');
    assert.equal(formatAmount(null), '');
  });

  it('pads decimals to the precision, with other separators', () => {
    assert.equal(formatAmount(12.5, { precision: 2 }), '12,50');
    assert.equal(formatAmount(1234.5, { precision: 2, group: ',', decimal: '.' }), '1,234.50');
  });
});

describe('formatTyping', () => {
  it('formats digits while typing and ignores other characters', () => {
    assert.deepEqual(formatTyping('1250000'), { text: '1.250.000', value: 1250000 });
    assert.deepEqual(formatTyping('Rp 1.25a0'), { text: '1.250', value: 1250 });
    assert.deepEqual(formatTyping('007'), { text: '7', value: 7 });
  });

  it('empty text means no value', () => {
    assert.deepEqual(formatTyping(''), { text: '', value: null });
  });

  it('keeps a half-typed decimal part when decimals are allowed', () => {
    assert.deepEqual(formatTyping('12,', { precision: 2 }), { text: '12,', value: 12 });
    assert.deepEqual(formatTyping('1234,567', { precision: 2 }), { text: '1.234,56', value: 1234.56 });
    // without precision the comma is just dropped
    assert.deepEqual(formatTyping('12,5'), { text: '125', value: 125 });
  });

  it('negative only when allowed', () => {
    assert.equal(formatTyping('-500').value, 500);
    assert.deepEqual(formatTyping('-500', { allowNegative: true }), { text: '-500', value: -500 });
  });
});

describe('caret helpers', () => {
  it('keeps the caret after the same digit once dots are added', () => {
    // caret after "1250" in "1250000" -> after "1.250" in "1.250.000"
    const n = significantBefore('1250000', 4);
    assert.equal(n, 4);
    assert.equal(positionAfter('1.250.000', n), 5);
  });
});

describe('formatAmount with very large numbers', () => {
  it('writes the digits, not "1e+21"', () => {
    assert.equal(formatAmount(1e21), '1.000.000.000.000.000.000.000');
    assert.equal(formatAmount(-1e21, { precision: 2 }), '-1.000.000.000.000.000.000.000,00');
  });
});

describe('digitCount / rangeIssue', () => {
  it('counts the digits a number would have to hold', () => {
    assert.equal(digitCount('1.250.000,50'), 9);
    assert.equal(MAX_DIGITS, 15);
  });

  it('names the broken limit, nothing for an empty value', () => {
    assert.equal(rangeIssue(60000000, undefined, 50000000), 'max');
    assert.equal(rangeIssue(5000, 10000), 'min');
    assert.equal(rangeIssue(20000, 10000, 50000000), null);
    assert.equal(rangeIssue(null, 10000), null);
  });
});

describe('readPasted', () => {
  const read = (t, o) => readPasted(t, o);
  it('reads the usual rupiah and foreign formats', () => {
    assert.deepEqual(read('Rp 1.250.000'), { ok: true, raw: '1250000' });
    assert.deepEqual(read('1,250,000.50'), { ok: true, raw: '1250000' });
    assert.deepEqual(read('1,250,000.50', { precision: 2 }), { ok: true, raw: '1250000,50' });
    assert.deepEqual(read('Rp 1.250.000,50', { precision: 2 }), { ok: true, raw: '1250000,50' });
    assert.deepEqual(read('Rp 1.250.000,-'), { ok: true, raw: '1250000' });
    assert.deepEqual(read('1 250 000'), { ok: true, raw: '1250000' });
    assert.deepEqual(read('1.250'), { ok: true, raw: '1250' });
    assert.deepEqual(read('12.5', { precision: 2 }), { ok: true, raw: '12,5' });
  });

  it('refuses unclear text instead of guessing', () => {
    assert.deepEqual(read('1.2.3,4,5', { precision: 2 }), { ok: false, reason: 'unclear' });
    assert.deepEqual(read('12.3456'), { ok: false, reason: 'unclear' });
    assert.deepEqual(read('abc'), { ok: false, reason: 'unclear' });
  });

  it('a minus is kept when allowed and refused when not', () => {
    assert.deepEqual(read('-Rp 1.000', { allowNegative: true }), { ok: true, raw: '-1000' });
    assert.deepEqual(read('(1.000)', { allowNegative: true }), { ok: true, raw: '-1000' });
    assert.deepEqual(read('Rp -1.000'), { ok: false, reason: 'negative' });
    assert.deepEqual(read('(1.000)'), { ok: false, reason: 'negative' });
  });
});

describe('typedDecimal', () => {
  it('reads a "." typed where decimals fit as the decimal separator', () => {
    assert.equal(typedDecimal('1.250', '1.250.', 6, { precision: 2 }), '1.250,');
    assert.equal(typedDecimal('12', '12.5', 3, { precision: 2 }), null); // not one key more
    assert.equal(typedDecimal('125', '12.5', 3, { precision: 2 }), '12,5');
  });

  it('leaves it alone without decimals, with a decimal already there, or before too many digits', () => {
    assert.equal(typedDecimal('1.250', '1.250.', 6), null);
    assert.equal(typedDecimal('12,5', '12,5.', 5, { precision: 2 }), null);
    assert.equal(typedDecimal('1.250', '1..250', 2, { precision: 2 }), null);
  });
});

describe('deleteAcrossGroup', () => {
  it('Delete before a dot removes the digit after it', () => {
    assert.deepEqual(deleteAcrossGroup('1.250.000', 1, 1, 'Delete'), { raw: '1.50.000', pos: 1 });
  });

  it('Backspace after a dot removes the digit before it', () => {
    assert.deepEqual(deleteAcrossGroup('1.250.000', 2, 2, 'Backspace'), { raw: '.250.000', pos: 0 });
  });

  it('other places and selections work as usual', () => {
    assert.equal(deleteAcrossGroup('1.250.000', 3, 3, 'Delete'), null);
    assert.equal(deleteAcrossGroup('1.250.000', 1, 4, 'Delete'), null);
  });
});
