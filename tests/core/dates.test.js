import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isPreset, monthGrid, orderRange, parseISO, presetRange, toISO } from '@klaveriuzent/essential-ui-core/DatePicker/dates.js';

const today = new Date(2026, 11, 3); // Thursday 3 Dec 2026

describe('presetRange', () => {
  it('computes the built-in ranges', () => {
    assert.deepEqual(presetRange('today', today), ['2026-12-03', '2026-12-03']);
    assert.deepEqual(presetRange('yesterday', today), ['2026-12-02', '2026-12-02']);
    assert.deepEqual(presetRange('last7Days', today), ['2026-11-27', '2026-12-03']);
    assert.deepEqual(presetRange('last30Days', today), ['2026-11-04', '2026-12-03']);
    assert.deepEqual(presetRange('thisWeek', today), ['2026-11-30', '2026-12-06']);
    assert.deepEqual(presetRange('lastWeek', today), ['2026-11-23', '2026-11-29']);
    assert.deepEqual(presetRange('thisMonth', today), ['2026-12-01', '2026-12-31']);
    assert.deepEqual(presetRange('lastMonth', today), ['2026-11-01', '2026-11-30']);
    assert.deepEqual(presetRange('thisQuarter', today), ['2026-10-01', '2026-12-31']);
    assert.deepEqual(presetRange('lastQuarter', today), ['2026-07-01', '2026-09-30']);
    assert.deepEqual(presetRange('thisYear', today), ['2026-01-01', '2026-12-31']);
    assert.deepEqual(presetRange('lastYear', today), ['2025-01-01', '2025-12-31']);
  });
  it('crosses a year at the start of January', () => {
    const jan = new Date(2027, 0, 10);
    assert.deepEqual(presetRange('lastMonth', jan), ['2026-12-01', '2026-12-31']);
    assert.deepEqual(presetRange('lastQuarter', jan), ['2026-10-01', '2026-12-31']);
  });
  it('accepts own presets and orders them', () => {
    assert.deepEqual(presetRange({ label: 'X', value: ['2026-12-09', '2026-12-01'] }, today), ['2026-12-01', '2026-12-09']);
    assert.deepEqual(presetRange({ label: 'Next 3 days', value: (t) => [t, new Date(t.getFullYear(), t.getMonth(), t.getDate() + 3)] }, today), ['2026-12-03', '2026-12-06']);
    assert.equal(presetRange('nope', today), null);
  });
  it('tells the active preset', () => {
    assert.equal(isPreset(['2026-12-01', '2026-12-31'], 'thisMonth', today), true);
    assert.equal(isPreset(['2026-12-01', '2026-12-30'], 'thisMonth', today), false);
    assert.equal(isPreset(null, 'thisMonth', today), false);
  });
});

describe('date helpers', () => {
  it('parses and orders', () => {
    assert.equal(parseISO('2026-02-31'), null);
    assert.equal(toISO(parseISO('2026-02-28')), '2026-02-28');
    assert.deepEqual(orderRange('2026-12-09', '2026-12-01'), ['2026-12-01', '2026-12-09']);
  });
  it('builds a 6-week grid from Sunday', () => {
    const grid = monthGrid(today);
    assert.equal(grid.length, 42);
    assert.equal(toISO(grid[0]), '2026-11-29');
  });
});

describe('parseISO small years', () => {
  it('keeps years below 100 as they are', () => {
    assert.equal(parseISO('0050-01-01').getFullYear(), 50);
    assert.equal(toISO(parseISO('0099-12-31')), '0099-12-31');
    assert.equal(parseISO('0050-02-30'), null);
  });
});
