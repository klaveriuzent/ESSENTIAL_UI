import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MARKER_SHAPES, SERIES_DASHES, markerPath, markerShape, overlapCount, seriesDash } from '@klaveriuzent/essential-ui-core/Chart/chartMarks.js';
import { fillTimeGaps, formatTimeKey, timeKey } from '@klaveriuzent/essential-ui-core/Chart/chartTime.js';

describe('series marks', () => {
  it('gives 8 different dashes and shapes, the first solid / circle, then repeats', () => {
    assert.equal(new Set(SERIES_DASHES).size, 8);
    assert.equal(new Set(MARKER_SHAPES).size, 8);
    assert.equal(seriesDash(0), undefined);
    assert.equal(seriesDash(1), '8 5');
    assert.equal(seriesDash(9), seriesDash(1));
    assert.equal(markerShape(0), 'circle');
    assert.equal(markerShape(2), 'triangle');
    assert.equal(markerShape(8), 'circle');
    assert.equal(markerShape(-1), 'star');
  });
  it('draws every shape as a closed path around the centre', () => {
    for (const s of MARKER_SHAPES) {
      const d = markerPath(s, 10, 10, 4);
      assert.match(d, /^M.*Z$/);
      const nums = d.match(/-?\d+(\.\d+)?/g).map(Number);
      assert.ok(nums.every(Number.isFinite), s);
    }
    assert.equal(markerPath('circle', 0, 0, 0), 'M0 0a0 0 0 1 0 0 0a0 0 0 1 0 0 0Z');
  });
  it('counts points drawn on top of each other', () => {
    const pts = [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 2 }, { x: 50, y: 50 }];
    assert.equal(overlapCount(pts, 0), 2);
    assert.equal(overlapCount(pts, 3), 0);
    assert.equal(overlapCount(pts, 9), 0);
  });
});

describe('time axis', () => {
  it('reads dates as period keys', () => {
    assert.equal(timeKey('2026-03-15', 'month'), '2026-03');
    assert.equal(timeKey('2026-3', 'month'), '2026-03');
    assert.equal(timeKey('2026-03-15T08:00', 'day'), '2026-03-15');
    assert.equal(timeKey('2026', 'year'), '2026');
    assert.equal(timeKey('2026', 'month'), null);
    assert.equal(timeKey('2026-13', 'month'), null);
    assert.equal(timeKey('Jan', 'month'), null);
    assert.equal(timeKey('12345', 'month'), null);
    assert.equal(timeKey(new Date(2026, 1, 3), 'day'), '2026-02-03');
    assert.equal(timeKey(null, 'day'), null);
  });
  it('sorts the periods and adds the missing ones as gaps', () => {
    const r = fillTimeGaps(['2026-03', '2026-01', '2025-12'], [[3, 1, 12], [null, 2, 5]], 'month');
    assert.deepEqual(r.categories, ['2025-12', '2026-01', '2026-02', '2026-03']);
    assert.deepEqual(r.values, [[12, 1, null, 3], [5, 2, null, null]]);
  });
  it('sums rows of one period and crosses month ends by day', () => {
    const r = fillTimeGaps(['2026-02-27', '2026-03-01', '2026-02-27T10:00'], [[1, 2, 3]], 'day');
    assert.deepEqual(r.categories, ['2026-02-27', '2026-02-28', '2026-03-01']);
    assert.deepEqual(r.values, [[4, null, 2]]);
  });
  it('keeps the categories when they are not dates or the run is too long', () => {
    assert.equal(fillTimeGaps(['Jan', 'Feb'], [[1, 2]], 'month'), null);
    assert.equal(fillTimeGaps([], [], 'month'), null);
    assert.equal(fillTimeGaps(['2000', '2026'], [[1, 2]], 'year', 10), null);
  });
  it('writes periods as dates', () => {
    assert.match(formatTimeKey('2026-03', 'month', 'id-ID'), /Mar.*2026/);
    assert.match(formatTimeKey('2026-08-15', 'day', 'id-ID'), /15 Agu.*2026/);
    assert.equal(formatTimeKey('2026', 'year'), '2026');
  });
});
