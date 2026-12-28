import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { fillOf, formatRateValue, samePoint, snapValue, stepValue, valueAt } from '@klaveriuzent/essential-ui-core/Rate/rateUtils.js';

describe('rate', () => {
  it('reads the value under the pointer', () => {
    assert.equal(valueAt(2, 0.3, false), 3);
    assert.equal(valueAt(2, 0.3, true), 2.5);
    assert.equal(valueAt(2, 0.7, true), 3);
  });

  it('fills stars fully, half, or not', () => {
    assert.deepEqual([0, 1, 2, 3].map((i) => fillOf(i, 2.5)), [1, 1, 0.5, 0]);
  });

  it('steps with the keyboard inside 0..count', () => {
    assert.equal(stepValue(3, 1), 4);
    assert.equal(stepValue(5, 1), 5);
    assert.equal(stepValue(0, -1), 0);
    assert.equal(stepValue(2, 1, { allowHalf: true }), 2.5);
    assert.equal(stepValue(null, 1), 1);
  });

  it('steps a fractional value from the star it shows, never to an in-between value', () => {
    assert.equal(stepValue(3.7, 1), 5);
    assert.equal(stepValue(3.7, -1), 3);
    assert.equal(stepValue(3.7, 1, { allowHalf: true }), 4);
    assert.equal(stepValue(3.3, -1, { allowHalf: true }), 3);
    assert.equal(stepValue(4.9, 1, { count: 5 }), 5);
  });

  it('snaps values to whole or half stars', () => {
    assert.equal(snapValue(3.3, false), 3);
    assert.equal(snapValue(3.3, true), 3.5);
    assert.equal(snapValue(undefined, true), 0);
  });

  it('writes the value with the locale decimal separator', () => {
    assert.equal(formatRateValue(3.5, ','), '3,5');
    assert.equal(formatRateValue(3.5), '3.5');
    assert.equal(formatRateValue(4, ','), '4');
  });

  it('treats a move within 2 px of the last click as the same spot', () => {
    assert.equal(samePoint({ x: 10, y: 10 }, 11, 9), true);
    assert.equal(samePoint({ x: 10, y: 10 }, 13, 10), false);
    assert.equal(samePoint(null, 10, 10), false);
  });
});
