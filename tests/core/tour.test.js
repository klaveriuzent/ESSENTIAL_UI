import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { centered, clampStep, placePanel, resolveTarget, spotlightRect } from '@klaveriuzent/essential-ui-core/Tour/tourUtils.js';

const vp = { width: 1000, height: 800 };

describe('tour geometry', () => {
  it('grows the target rect by the padding', () => {
    assert.deepEqual(spotlightRect({ left: 100, top: 100, right: 200, bottom: 140 }, 6, vp), { left: 94, top: 94, width: 112, height: 52, right: 206, bottom: 146 });
  });

  it('keeps the spotlight inside the viewport', () => {
    const r = spotlightRect({ left: -20, top: 780, right: 50, bottom: 900 }, 4, vp);
    assert.deepEqual(r, { left: 0, top: 776, width: 54, height: 24, right: 54, bottom: 800 });
    assert.equal(spotlightRect({ left: 1100, top: 0, right: 1200, bottom: 50 }, 4, vp), null);
    assert.equal(spotlightRect(null, 4, vp), null);
  });

  it('centers a step without a target', () => {
    assert.deepEqual(centered({ width: 400, height: 200 }, vp), { left: 300, top: 300 });
    assert.deepEqual(centered({ width: 1200, height: 200 }, vp), { left: 8, top: 300 });
  });

  it('resolves elements, refs and functions', () => {
    const el = { id: 'x' };
    assert.equal(resolveTarget(el), el);
    assert.equal(resolveTarget({ current: el }), el);
    assert.equal(resolveTarget(() => el), el);
    assert.equal(resolveTarget(() => ({ current: null })), null);
    assert.equal(resolveTarget(undefined), null);
  });

  it('clamps the step index', () => {
    assert.equal(clampStep(5, 3), 2);
    assert.equal(clampStep(-1, 3), 0);
    assert.equal(clampStep(undefined, 3), 0);
    assert.equal(clampStep(0, 0), 0);
  });
});

describe('tour panel placement', () => {
  const withWindow = (w, h, fn) => {
    const prev = globalThis.window;
    globalThis.window = { innerWidth: w, innerHeight: h };
    try {
      fn();
    } finally {
      globalThis.window = prev;
    }
  };
  const covers = (p, w, h, r) => p.left < r.right && p.left + w > r.left && p.top < r.bottom && p.top + h > r.top;

  it('keeps the asked side when it fits', () => {
    withWindow(1000, 800, () => {
      const r = { left: 600, top: 300, right: 700, bottom: 340, width: 100, height: 40 };
      assert.equal(placePanel(r, 300, 150, 'left', 12).side, 'left');
    });
  });

  it('falls back below or above when left / right would cover the target on a narrow screen', () => {
    withWindow(375, 700, () => {
      const r = { left: 250, top: 200, right: 340, bottom: 240, width: 90, height: 40 };
      const p = placePanel(r, 359, 180, 'left', 12);
      assert.equal(p.side, 'bottom');
      assert.equal(covers(p, 359, 180, r), false);
      const low = { left: 250, top: 600, right: 340, bottom: 640, width: 90, height: 40 };
      const q = placePanel(low, 359, 180, 'right', 12);
      assert.equal(q.side, 'top');
      assert.equal(covers(q, 359, 180, low), false);
    });
  });
});
