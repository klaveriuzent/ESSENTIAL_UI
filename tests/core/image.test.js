import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MAX_SCALE, MIN_SCALE, clampOffset, clampScale, panOffset, rotatedSize, stepIndex, stepScale, transformOf, zoomAt } from '@klaveriuzent/essential-ui-core/Image/imageUtils.js';

describe('image preview math', () => {
  it('limits the zoom', () => {
    assert.equal(clampScale(100), MAX_SCALE);
    assert.equal(clampScale(0.01), MIN_SCALE);
    assert.equal(clampScale(2), 2);
  });

  it('swaps the sides when turned a quarter', () => {
    assert.deepEqual(rotatedSize(400, 300, 90), { width: 300, height: 400 });
    assert.deepEqual(rotatedSize(400, 300, -270), { width: 300, height: 400 });
    assert.deepEqual(rotatedSize(400, 300, 180), { width: 400, height: 300 });
  });

  it('keeps a panned image on screen', () => {
    const vp = { width: 800, height: 600 };
    // 400 x 300 at 3x = 1200 x 900: may move 200 / 150 each way
    assert.deepEqual(clampOffset({ x: 500, y: -500 }, { width: 400, height: 300 }, 3, vp), { x: 200, y: -150 });
    // smaller than the viewport: stays centered
    assert.deepEqual(clampOffset({ x: 50, y: 50 }, { width: 400, height: 300 }, 1, vp), { x: 0, y: 0 });
  });

  it('zooms around the cursor', () => {
    // the point under the cursor (100, 0) stays put: it was image point 100 at 1x, 200 at 2x
    assert.deepEqual(zoomAt({ scale: 1, x: 0, y: 0 }, 2, { x: 100, y: 0 }), { scale: 2, x: -100, y: 0 });
    assert.deepEqual(zoomAt({ scale: 1, x: 0, y: 0 }, 2), { scale: 2, x: 0, y: 0 });
  });

  it('steps the zoom, snapping to 100%', () => {
    assert.equal(stepScale(1, 1), 1.5);
    assert.equal(stepScale(0.8, 1), 1);
    assert.equal(stepScale(1.2, -1), 1);
    assert.equal(stepScale(MAX_SCALE, 1), MAX_SCALE);
  });

  it('builds the transform with flips as negative scale', () => {
    assert.equal(transformOf({ x: 1, y: 2, scale: 2, rotate: 90, flipX: true, flipY: false }), 'translate3d(1px, 2px, 0) rotate(90deg) scale(-2, 2)');
  });

  it('steps through the images', () => {
    assert.equal(stepIndex(0, -1, 4), 0);
    assert.equal(stepIndex(3, 1, 4), 3);
    assert.equal(stepIndex(3, 1, 4, true), 0);
    assert.equal(stepIndex(0, -1, 4, true), 3);
  });

  it('pans one step of 10% of the viewport without dragging', () => {
    const vp = { width: 800, height: 600 };
    // right / down show more of that side, so the image moves left / up
    assert.deepEqual(panOffset({ x: 0, y: 0 }, 1, 0, vp), { x: -80, y: 0 });
    assert.deepEqual(panOffset({ x: 0, y: 0 }, 0, -1, vp), { x: 0, y: 60 });
    // with clampOffset a step never moves the image off screen
    const next = panOffset({ x: -190, y: 0 }, 1, 0, vp);
    assert.deepEqual(clampOffset(next, { width: 400, height: 300 }, 3, vp), { x: -200, y: 0 });
  });
});
