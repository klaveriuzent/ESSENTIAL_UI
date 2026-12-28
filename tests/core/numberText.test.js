import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  cleanNumberText,
  formatNumberText,
  groupNumberText,
  isNumberTyping,
  numberSeparators,
  parseNumberText,
  rangeIssue,
} from '@klaveriuzent/essential-ui-core/InputNumber/numberText.js';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const id = numberSeparators({ global: idID.global });
const en = numberSeparators({ global: { groupSeparator: ',', decimalSeparator: '.' } });
const plain = numberSeparators();

describe('numberSeparators', () => {
  it('own props win over the locale; a plain field keeps "." without a locale', () => {
    assert.deepEqual(id, { group: '.', decimal: ',' });
    assert.deepEqual(plain, { group: null, decimal: '.' });
    assert.deepEqual(numberSeparators({ format: 'thousands' }), { group: '.', decimal: ',' });
    assert.deepEqual(numberSeparators({ format: 'thousands', groupSeparator: ',', decimalSeparator: '.', global: idID.global }), { group: ',', decimal: '.' });
    // a group equal to the decimal separator is dropped
    assert.deepEqual(numberSeparators({ groupSeparator: ',', decimalSeparator: ',' }), { group: null, decimal: ',' });
  });
});

describe('parseNumberText', () => {
  it('id_ID: "1.000" is 1000, "1.250.000,5" is 1250000.5, "2,5" and "2.5" are 2.5', () => {
    assert.equal(parseNumberText('1.000', id), 1000);
    assert.equal(parseNumberText('1.250.000,5', id), 1250000.5);
    assert.equal(parseNumberText('2,5', id), 2.5);
    assert.equal(parseNumberText('2.5', id), 2.5);
    assert.equal(parseNumberText('0.125', id), 0.125);
    assert.equal(parseNumberText('-1.000', id), -1000);
  });

  it('en_US: "1.000" is 1, "1,000" is 1000, "1.250.000,5" still reads, "2,5" and "2.5" are 2.5', () => {
    assert.equal(parseNumberText('1.000', en), 1);
    assert.equal(parseNumberText('1,000', en), 1000);
    assert.equal(parseNumberText('1,250,000.5', en), 1250000.5);
    assert.equal(parseNumberText('1.250.000,5', en), 1250000.5);
    assert.equal(parseNumberText('2,5', en), 2.5);
    assert.equal(parseNumberText('2.5', en), 2.5);
  });

  it('without a locale a lone separator is the decimal one (as before)', () => {
    assert.equal(parseNumberText('1.000', plain), 1);
    assert.equal(parseNumberText('2,5', plain), 2.5);
    assert.equal(parseNumberText('1.250.000', plain), 1250000);
  });

  it('empty is null, unreadable is NaN, a space group separator is dropped', () => {
    assert.equal(parseNumberText('', id), null);
    assert.equal(parseNumberText('-', id), null);
    assert.ok(Number.isNaN(parseNumberText('1.2.3', id)));
    assert.ok(Number.isNaN(parseNumberText('1,5,5', id)));
    assert.ok(Number.isNaN(parseNumberText('abc', id)));
    assert.ok(Number.isNaN(parseNumberText('.', id)));
    assert.equal(parseNumberText('-45 000', { group: ' ', decimal: ',' }), -45000);
    assert.equal(parseNumberText('−7', id), -7);
    assert.equal(parseNumberText('-0', id), 0);
    // half typed
    assert.equal(parseNumberText('5,', id), 5);
    assert.equal(parseNumberText(',5', id), 0.5);
  });
});

describe('typing and pasting', () => {
  it('isNumberTyping allows digits, separators and a leading minus only', () => {
    assert.ok(isNumberTyping('-1.250,5', id));
    assert.ok(isNumberTyping('', id));
    assert.ok(!isNumberTyping('12a', id));
    assert.ok(!isNumberTyping('1-2', id));
    assert.ok(isNumberTyping('45 000', { group: ' ', decimal: ',' }));
  });

  it('cleanNumberText drops currency, letters and spaces', () => {
    assert.equal(cleanNumberText('Rp 1.250.000'), '1.250.000');
    assert.equal(cleanNumberText(' 1.000 '), '1.000');
    assert.equal(cleanNumberText('-Rp 5.000,-'), '-5.000');
    assert.equal(cleanNumberText('USD 12.50.'), '12.50');
    assert.equal(cleanNumberText('ABC'), '');
    assert.equal(cleanNumberText('Rp 1.250.000,5 (lunas)'), '1.250.000,5');
  });
});

describe('formatting and range', () => {
  it('formatNumberText uses the decimal separator and precision', () => {
    assert.equal(formatNumberText(2.5, undefined, ','), '2,5');
    assert.equal(formatNumberText(1000, 2, ','), '1000,00');
    assert.equal(formatNumberText(2.5, undefined), '2.5');
    assert.equal(formatNumberText(null, 2), '');
    assert.equal(formatNumberText(NaN, 2), '');
  });

  it('groupNumberText groups the digits', () => {
    assert.equal(groupNumberText('1000', '.', ','), '1.000');
    assert.equal(groupNumberText('2,5', '.', ','), '2,5');
    assert.equal(groupNumberText('-1250000.5', '.', ','), '-1.250.000,5');
    assert.equal(groupNumberText('12 pcs', '.', ','), '12 pcs');
  });

  it('rangeIssue names the broken bound', () => {
    assert.equal(rangeIssue(150, 0, 100), 'max');
    assert.equal(rangeIssue(-1, 0, 100), 'min');
    assert.equal(rangeIssue(50, 0, 100), null);
    assert.equal(rangeIssue(null, 0, 100), null);
    assert.equal(rangeIssue(5, -Infinity, Infinity), null);
  });
});
