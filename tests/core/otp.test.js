import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { cleanChars, codeFromText, fillFrom, toCells, toValue } from '@klaveriuzent/essential-ui-core/InputOTP/otpUtils.js';

describe('otp', () => {
  it('keeps only the allowed characters', () => {
    assert.deepEqual(cleanChars('12 3-4a', 'numeric'), ['1', '2', '3', '4']);
    assert.deepEqual(cleanChars('ab-12', 'alphanumeric', (c) => c.toUpperCase()), ['A', 'B', '1', '2']);
    assert.deepEqual(cleanChars('a1b', 'alphabetic'), ['a', 'b']);
    assert.deepEqual(cleanChars(null), []);
  });

  it('splits a value into boxes and back', () => {
    assert.deepEqual(toCells('123', 6), ['1', '2', '3', '', '', '']);
    assert.deepEqual(toCells('12345678', 4), ['1', '2', '3', '4']);
    assert.equal(toValue(['1', '2', '', '4']), '12');
    assert.equal(toValue(['1', '2', '3']), '123');
  });

  it('fills from a box and says where to go next', () => {
    const empty = toCells('', 6);
    assert.deepEqual(fillFrom(empty, 0, ['4', '8']), { cells: ['4', '8', '', '', '', ''], focus: 2 });
    // a paste longer than the boxes stops at the last box
    const full = fillFrom(empty, 2, [...'98765']);
    assert.deepEqual(full.cells, ['', '', '9', '8', '7', '6']);
    assert.equal(full.focus, 5);
  });
});

describe('otp codeFromText', () => {
  it('takes the whole code when the text holds exactly length characters', () => {
    assert.deepEqual(codeFromText('987654', 'numeric', 6), [...'987654']);
    assert.deepEqual(codeFromText('482 913', 'numeric', 6), [...'482913']);
    assert.deepEqual(codeFromText('48-29-13', 'numeric', 6), [...'482913']);
  });

  it('finds the code among other numbers instead of joining them', () => {
    assert.deepEqual(codeFromText('Berlaku 10 menit, kode 482913', 'numeric', 6), [...'482913']);
    assert.deepEqual(codeFromText('Kode 482 913 berlaku 10 menit', 'numeric', 6), [...'482913']);
    assert.deepEqual(codeFromText('Your code: ab12cd (valid 5 minutes)', 'alphanumeric', 6, (c) => c.toUpperCase()), [...'AB12CD']);
  });

  it('gives null for a short text or no run of the right length', () => {
    assert.equal(codeFromText('12', 'numeric', 6), null);
    assert.equal(codeFromText('', 'numeric', 6), null);
    assert.equal(codeFromText(null, 'numeric', 6), null);
    assert.equal(codeFromText('1234567 89', 'numeric', 6), null);
    assert.equal(codeFromText('123456', 'numeric', 0), null);
  });
});
