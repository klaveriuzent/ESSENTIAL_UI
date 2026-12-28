import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addTags, duplicateIndex, hasSeparator, insertTag, isEmail, leftoverText, rejectionMessage, splitTokens } from '@klaveriuzent/essential-ui-core/TagInput/tagInputUtils.js';

describe('tag input helpers', () => {
  it('splits pasted text at the separators and new lines', () => {
    assert.deepEqual(splitTokens('a, b;c\n d ,', [',', ';']), ['a', 'b', 'c', 'd']);
    assert.deepEqual(splitTokens('a.b|c', ['|']), ['a.b', 'c']);
    assert.deepEqual(splitTokens('', [',']), []);
    assert.equal(hasSeparator('a,b', [',']), true);
    assert.equal(hasSeparator('ab', [',']), false);
  });

  it('adds tags, rejecting duplicates, invalid values and overflow', () => {
    const r = addTags(['a@x.co'], ['A@X.co', 'bad', 'b@x.co', 'c@x.co'], { validate: isEmail, maxCount: 2 });
    assert.deepEqual(r.tags, ['a@x.co', 'b@x.co']);
    assert.deepEqual(r.added, ['b@x.co']);
    assert.deepEqual(r.rejected.map((x) => x.reason), ['duplicate', 'invalid', 'max']);
  });

  it('keeps a validation message and can compare case-sensitively', () => {
    const r = addTags([], ['x'], { validate: () => 'Too short' });
    assert.equal(r.rejected[0].message, 'Too short');
    assert.deepEqual(addTags(['A'], ['a'], { caseSensitive: true }).tags, ['A', 'a']);
  });

  it('checks e-mail addresses', () => {
    assert.equal(isEmail('budi@contoh.co.id'), true);
    assert.equal(isEmail('budi@contoh'), false);
    assert.equal(isEmail('budi contoh@x.id'), false);
  });

  it('sums up every rejection by reason in one message; only invalid entries are urgent', () => {
    const texts = {
      duplicate: (t) => `dup ${t}`,
      invalid: (t) => `bad ${t}`,
      max: (n) => `max ${n}.`,
      duplicates: (n) => `${n} dups`,
      invalids: (n) => `${n} bad`,
      overflow: (n, m) => `${n} over ${m}`,
    };
    assert.equal(rejectionMessage([], 3, texts), null);
    assert.deepEqual(rejectionMessage([{ value: 'a', reason: 'duplicate' }], 3, texts), { text: 'dup a', alert: false });
    assert.deepEqual(rejectionMessage([{ value: 'a', reason: 'max' }], 3, texts), { text: 'max 3.', alert: false });
    const r = rejectionMessage(
      [
        { value: 'x', reason: 'invalid', message: 'Not an email' },
        { value: 'a', reason: 'duplicate' },
        { value: 'b', reason: 'duplicate' },
        { value: 'c', reason: 'max' },
        { value: 'd', reason: 'max' },
      ],
      3,
      texts
    );
    assert.deepEqual(r, { text: 'Not an email. 2 dups. 2 over 3', alert: true });
    assert.equal(rejectionMessage([{ value: 'x', reason: 'invalid', message: 'E' }, { value: 'y', reason: 'invalid', message: 'E' }], 3, texts).text, '2 bad: E');
    assert.equal(rejectionMessage([{ value: 'x', reason: 'invalid' }, { value: 'y', reason: 'invalid', message: 'E' }], 3, texts).text, '2 bad');
  });

  it('keeps invalid and overflow entries in the field, drops duplicates', () => {
    assert.equal(leftoverText([{ value: 'x', reason: 'invalid' }, { value: 'a', reason: 'duplicate' }, { value: 'c', reason: 'max' }]), 'x, c');
    assert.equal(leftoverText([]), '');
  });

  it('finds the duplicated tag and puts a removed tag back at its place', () => {
    assert.equal(duplicateIndex(['a', 'B'], 'b'), 1);
    assert.equal(duplicateIndex(['a', 'B'], 'b', true), -1);
    assert.deepEqual(insertTag(['a', 'c'], 'b', 1), ['a', 'b', 'c']);
    assert.deepEqual(insertTag(['a'], 'z', 9), ['a', 'z']);
    assert.deepEqual(insertTag([], 'z', -2), ['z']);
  });
});
