import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { clampDate, inRange, monthKey, monthMatrix, moveDate, moveMonth, parseColor, readableTextOn, splitItems, toISO, weekdayOrder } from '@klaveriuzent/essential-ui-core/Calendar/calendarUtils.js';

const d = (s) => new Date(`${s}T00:00:00`);

describe('calendar math', () => {
  it('builds 6 weeks starting on the chosen weekday', () => {
    // 1 December 2026 is a Tuesday
    const sun = monthMatrix(d('2026-12-15'), 0);
    assert.equal(sun.length, 42);
    assert.equal(toISO(sun[0]), '2026-11-29');
    const mon = monthMatrix(d('2026-12-15'), 1);
    assert.equal(toISO(mon[0]), '2026-11-30');
    assert.equal(mon[0].getDay(), 1);
    assert.deepEqual(weekdayOrder(1), [1, 2, 3, 4, 5, 6, 0]);
  });

  it('checks and clamps a valid range', () => {
    const range = ['2026-12-05', '2027-01-10'];
    assert.equal(inRange('2026-12-04', range), false);
    assert.equal(inRange('2026-12-05', range), true);
    assert.equal(inRange('2027-01', range), true);
    assert.equal(inRange('2027-02', range), false);
    assert.equal(inRange('2020-01-01', undefined), true);
    assert.equal(toISO(clampDate(d('2026-11-01'), range)), '2026-12-05');
    assert.equal(toISO(clampDate(d('2027-03-01'), range)), '2027-01-10');
  });

  it('moves with the keyboard', () => {
    const wed = d('2026-12-16');
    assert.equal(toISO(moveDate(wed, 'ArrowRight')), '2026-12-17');
    assert.equal(toISO(moveDate(wed, 'ArrowUp')), '2026-12-09');
    assert.equal(toISO(moveDate(wed, 'Home', { firstDay: 1 })), '2026-12-14');
    assert.equal(toISO(moveDate(wed, 'End', { firstDay: 1 })), '2026-12-20');
    assert.equal(toISO(moveDate(d('2027-01-31'), 'PageDown')), '2027-02-28');
    assert.equal(toISO(moveDate(wed, 'PageUp', { shift: true })), '2025-12-16');
    assert.equal(moveDate(wed, 'Enter'), null);
    assert.equal(monthKey(moveMonth(d('2026-12-16'), 'ArrowRight')), '2027-01');
    assert.equal(monthKey(moveMonth(d('2026-05-16'), 'ArrowUp')), '2026-02');
    assert.equal(monthKey(moveMonth(d('2026-05-16'), 'End')), '2026-12');
  });

  it('keeps room for "+n more"', () => {
    assert.deepEqual(splitItems([1, 2, 3], 3), { shown: [1, 2, 3], more: 0 });
    assert.deepEqual(splitItems([1, 2, 3, 4, 5], 3), { shown: [1, 2], more: 3 });
  });
});

describe('event text color', () => {
  it('reads hex and rgb colors', () => {
    assert.deepEqual(parseColor('#fa0'), [255, 170, 0]);
    assert.deepEqual(parseColor('#1E3A8A80'), [30, 58, 138]);
    assert.deepEqual(parseColor('rgb(10, 20, 30)'), [10, 20, 30]);
    assert.deepEqual(parseColor('rgba(10 20 30 / 0.5)'), [10, 20, 30]);
    assert.equal(parseColor('teal'), null);
  });

  it('picks the text color with the higher contrast', () => {
    assert.equal(readableTextOn('#fde68a'), '#000');
    assert.equal(readableTextOn('#ffff00'), '#000');
    assert.equal(readableTextOn('#1e3a8a'), '#fff');
    assert.equal(readableTextOn('rgb(220, 38, 38)'), '#fff');
    assert.equal(readableTextOn('var(--brand)'), '#fff');
  });
});
