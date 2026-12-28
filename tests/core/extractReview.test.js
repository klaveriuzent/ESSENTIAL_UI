import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  acceptAbove,
  blockingFields,
  boxStyle,
  checkEdited,
  confidenceLevel,
  countDecisions,
  editText,
  formatDateInput,
  parseDateInput,
  parseEdited,
  pendingAbove,
  resultValues,
} from '@klaveriuzent/essential-ui-core/ExtractReview/extractReviewUtils.js';

const FIELDS = [
  { key: 'vendor', value: 'PT Alfa', confidence: 0.97 },
  { key: 'total', value: 166000000, confidence: 0.9 },
  { key: 'date', value: '2026-12-01', confidence: 0.7 },
  { key: 'npwp', value: '01.234', confidence: 0.4 },
];

describe('extract review', () => {
  it('grades confidence', () => {
    assert.equal(confidenceLevel(0.9), 'high');
    assert.equal(confidenceLevel(0.7), 'medium');
    assert.equal(confidenceLevel(0.3), 'low');
    assert.equal(confidenceLevel(undefined), 'low');
  });

  it('accepts pending fields above a threshold and keeps earlier decisions', () => {
    const d = acceptAbove(FIELDS, { total: { status: 'rejected' } }, 0.85);
    assert.deepEqual(d, { total: { status: 'rejected' }, vendor: { status: 'accepted' } });
    assert.equal(pendingAbove(FIELDS, {}, 0.85), 2);
    assert.equal(pendingAbove(FIELDS, d, 0.85), 0);
  });

  it('counts decisions and builds the result values', () => {
    const d = { vendor: { status: 'accepted' }, date: { status: 'edited', value: '2026-12-02' }, npwp: { status: 'rejected' } };
    assert.deepEqual(countDecisions(FIELDS, d), { total: 4, pending: 1, accepted: 1, edited: 1, rejected: 1, reviewed: 3 });
    assert.deepEqual(resultValues(FIELDS, d), { vendor: 'PT Alfa', date: '2026-12-02' });
  });

  it('positions boxes in percent, clamped to the page', () => {
    assert.deepEqual(boxStyle({ x: 10, y: 20, w: 30, h: 5 }), { left: '10%', top: '20%', width: '30%', height: '5%' });
    assert.deepEqual(boxStyle({ x: 90, y: -5, w: 30, h: 10 }), { left: '90%', top: '0%', width: '10%', height: '10%' });
    assert.equal(boxStyle(null), null);
  });

  it('reads edited numbers in both separator styles', () => {
    assert.equal(parseEdited('Rp 1.250.000', 'money'), 1250000);
    assert.equal(parseEdited('1,250,000', 'number'), 1250000);
    assert.equal(parseEdited('12,5', 'number'), 12.5);
    assert.equal(parseEdited(' PT X ', 'text'), 'PT X');
  });

  it('checks corrected money, number and NPWP values', () => {
    assert.deepEqual(checkEdited('Rp 1.250.000,50', 'money'), { value: 1250000.5 });
    assert.deepEqual(checkEdited('IDR 2,500', 'money'), { value: 2500 });
    assert.deepEqual(checkEdited('dua juta', 'money'), { error: { code: 'number' } });
    assert.deepEqual(checkEdited('12abc', 'number'), { error: { code: 'number' } });
    assert.deepEqual(checkEdited('12.34', 'npwp'), { error: { code: 'npwp' } });
    assert.deepEqual(checkEdited('01.234.567.8-071.000', 'npwp'), { value: '01.234.567.8-071.000' });
    assert.deepEqual(checkEdited('1234567890123456', 'npwp'), { value: '1234567890123456' });
    assert.deepEqual(checkEdited('  ', 'money'), { value: '' });
    assert.deepEqual(checkEdited(' PT X ', 'text'), { value: 'PT X' });
  });

  it('edits dates as dd/mm/yyyy with loose typing and saves yyyy-mm-dd', () => {
    assert.equal(formatDateInput('2026-12-03'), '03/12/2026');
    assert.equal(formatDateInput(new Date(2026, 11, 3)), '03/12/2026');
    assert.equal(formatDateInput('3 Des'), '3 Des');
    assert.equal(editText('2026-12-03', 'date'), '03/12/2026');
    assert.equal(editText(null, 'text'), '');
    assert.deepEqual(parseDateInput('03/12/2026'), { value: '2026-12-03' });
    assert.deepEqual(parseDateInput('3-12-26'), { value: '2026-12-03' });
    assert.deepEqual(parseDateInput('3.12.2026'), { value: '2026-12-03' });
    assert.deepEqual(parseDateInput('03122026'), { value: '2026-12-03' });
    assert.deepEqual(parseDateInput('2026-12-03'), { value: '2026-12-03' });
    assert.deepEqual(parseDateInput('31/02/2026'), { error: { code: 'date', suggestion: '28/02/2026' } });
    assert.deepEqual(parseDateInput('29/02/2028'), { value: '2028-02-29' });
    assert.deepEqual(parseDateInput('12/13/2026'), { error: { code: 'date' } });
    assert.deepEqual(checkEdited('besok', 'date'), { error: { code: 'date' } });
  });

  it('lists the pending fields that block submitting', () => {
    assert.deepEqual(blockingFields(FIELDS, {}).map((f) => f.key), ['npwp']);
    assert.deepEqual(blockingFields(FIELDS, { npwp: { status: 'rejected' } }), []);
    assert.deepEqual(blockingFields(FIELDS, { vendor: { status: 'accepted' } }, 'all').map((f) => f.key), ['total', 'date', 'npwp']);
    assert.deepEqual(blockingFields(FIELDS, {}, 'none'), []);
    assert.deepEqual(blockingFields([{ key: 'x', confidence: null }], null).map((f) => f.key), ['x']);
  });
});
