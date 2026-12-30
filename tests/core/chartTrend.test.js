import assert from 'node:assert/strict';
import { it } from 'node:test';
import { linearTrend } from '@klaveriuzent/essential-ui-core/Chart/chartMarks.js';

const pts = (...list) => list.map(([x, y]) => ({ x, y }));

it('linearTrend: slope, intercept and fit', () => {
  assert.deepEqual(linearTrend(pts([0, 1], [1, 3], [2, 5])), { slope: 2, intercept: 1, r2: 1 });
  const loose = linearTrend(pts([0, 0], [1, 2], [2, 1], [3, 3]));
  assert.ok(Math.abs(loose.slope - 0.8) < 1e-9 && Math.abs(loose.r2 - 0.64) < 1e-9);
  assert.deepEqual(linearTrend(pts([0, 4], [5, 4])), { slope: 0, intercept: 4, r2: 1 });
});

it('linearTrend: null when no line can be drawn', () => {
  assert.equal(linearTrend([]), null);
  assert.equal(linearTrend(pts([1, 1])), null);
  assert.equal(linearTrend(pts([1, 1], [1, 5])), null);
});
