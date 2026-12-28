import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { collapse, expand, fit, initialSizes, limitsOf, moveDivider, parseSize, rescale, roomyMin } from '@klaveriuzent/essential-ui-core/Splitter/splitterUtils.js';

const round = (list) => list.map((n) => Math.round(n));

describe('splitter sizes', () => {
  it('reads px and % sizes', () => {
    assert.equal(parseSize(240, 1000), 240);
    assert.equal(parseSize('240px', 1000), 240);
    assert.equal(parseSize('30%', 1000), 300);
    assert.equal(parseSize(undefined, 1000), null);
    assert.equal(parseSize('abc', 1000), null);
  });

  it('shares the space left between panels with no size', () => {
    assert.deepEqual(round(initialSizes([{}, {}], 1000)), [500, 500]);
    assert.deepEqual(round(initialSizes([{ defaultSize: '30%' }, {}, {}], 1000)), [300, 350, 350]);
    assert.deepEqual(round(initialSizes([{ defaultSize: 200 }, {}], 1000)), [200, 800]);
  });

  it('keeps panels within min / max when fitting', () => {
    const panels = [{ defaultSize: 100, min: 200 }, { max: 500 }];
    const sizes = initialSizes(panels, 1000);
    assert.deepEqual(round(sizes), [500, 500]);
    const { min, max } = limitsOf(panels, 1000);
    assert.deepEqual(min, [200, 0]);
    assert.deepEqual(max, [Infinity, 500]);
    // 900 / 900 -> clamped to 900 / 500, then the 400 extra comes off both evenly
    assert.deepEqual(round(fit([900, 900], 1000, min, max)), [700, 300]);
  });

  it('moves a divider, never past either panel limit', () => {
    const min = [100, 100, 0];
    const max = [600, Infinity, Infinity];
    assert.deepEqual(moveDivider([300, 300, 400], 0, 50, min, max), [350, 250, 400]);
    assert.deepEqual(moveDivider([300, 300, 400], 0, 400, min, max), [500, 100, 400]);
    assert.deepEqual(moveDivider([300, 300, 400], 0, -400, min, max), [100, 500, 400]);
  });

  it('rescales with the container, leaving locked panels alone', () => {
    assert.deepEqual(round(rescale([250, 750], 2000, [0, 0], [Infinity, Infinity])), [500, 1500]);
    assert.deepEqual(round(rescale([0, 1000], 500, [0, 0], [Infinity, Infinity], [true, false])), [0, 500]);
  });

  it('collapses a panel into its neighbour and restores it', () => {
    const c = collapse([300, 700], 0, 1);
    assert.deepEqual(c, [0, 1000]);
    assert.deepEqual(expand(c, 0, 300, 1, [0, 200]), [300, 700]);
    // the neighbour keeps its minimum
    assert.deepEqual(expand([0, 400], 0, 300, 1, [0, 200]), [200, 200]);
  });

  it('loosens minimums that add up to more than the space (narrow screen)', () => {
    // the list & detail demo at 375 px: 200 + 260 do not fit in 343
    const panels = [{ defaultSize: '38%', min: 200, max: '60%' }, { min: 260 }];
    const sizes = initialSizes(panels, 343);
    assert.equal(Math.round(sizes.reduce((a, b) => a + b, 0)), 343);
    sizes.forEach((s) => assert.ok(s > 0));
    const { min } = limitsOf(panels, 343);
    assert.equal(Math.round(min[0] + min[1]), 343);
    assert.ok(Math.abs(min[0] / min[1] - 200 / 260) < 1e-9);
    // wide enough: minimums stay as given
    assert.deepEqual(limitsOf(panels, 1000).min, [200, 260]);
    assert.deepEqual(roomyMin([100, 100], 0), [100, 100]);
  });

  it('fit fills the space even when the minimums do not fit', () => {
    assert.equal(Math.round(fit([300, 300], 343, [200, 260], [Infinity, Infinity]).reduce((a, b) => a + b, 0)), 343);
    // a collapsed (locked) panel keeps 0 and does not count against the room
    const out = fit([0, 500], 343, [200, 260], [Infinity, Infinity], [true, false]);
    assert.deepEqual(round(out), [0, 343]);
    assert.equal(Math.round(rescale([200, 260], 343, [200, 260], [Infinity, Infinity]).reduce((a, b) => a + b, 0)), 343);
  });
});
