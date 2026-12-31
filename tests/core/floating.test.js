import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import { arrowStyle, computePosition } from '@klaveriuzent/essential-ui-core/floating.js';

// computePosition only reads the viewport size.
before(() => {
  globalThis.window = { innerWidth: 1000, innerHeight: 800 };
});

/** A 100 x 30 trigger with its top-left corner at (x, y). */
const rect = (x, y) => ({ left: x, top: y, right: x + 100, bottom: y + 30, width: 100, height: 30 });

describe('computePosition', () => {
  it('top: centered above the trigger', () => {
    const p = computePosition(rect(400, 400), 120, 40, 'top');
    assert.equal(p.side, 'top');
    assert.equal(p.top, 400 - 8 - 40);
    assert.equal(p.left, 400 + 50 - 60);
    assert.equal(p.arrowX, 60);
  });

  it('bottomLeft / bottomRight align the popup edge with the trigger edge', () => {
    assert.equal(computePosition(rect(400, 400), 120, 40, 'bottomLeft').left, 400);
    assert.equal(computePosition(rect(400, 400), 120, 40, 'bottomRight').left, 500 - 120);
  });

  it('right / leftTop', () => {
    const r = computePosition(rect(400, 400), 120, 40, 'right');
    assert.equal(r.left, 500 + 8);
    const lt = computePosition(rect(400, 400), 120, 40, 'leftTop');
    assert.equal(lt.top, 400);
    assert.equal(lt.placement, 'leftTop');
  });

  it('flips to the opposite side when there is no room', () => {
    const p = computePosition(rect(400, 10), 120, 40, 'top');
    assert.equal(p.side, 'bottom');
    assert.equal(p.placement, 'bottom');
    assert.equal(p.top, 40 + 8);
  });

  it('flips when only the opposite side leaves the trigger free, though the popup then has to shift', () => {
    const p = computePosition(rect(0, 10), 300, 40, 'top');
    assert.equal(p.side, 'bottom');
    assert.equal(p.top, 48);
    assert.equal(p.left, 8);
  });

  it('turn: no room above or below, so it goes beside the trigger; without turn it stays', () => {
    const p = computePosition(rect(400, 400), 200, 500, 'topLeft', 8, true);
    assert.equal(p.placement, 'right');
    assert.equal(p.left, 508);
    assert.equal(p.arrowX, undefined);
    assert.ok(p.arrowY > 0);
    assert.equal(computePosition(rect(880, 400), 200, 500, 'top', 8, true).side, 'left');
    assert.equal(computePosition(rect(400, 400), 700, 40, 'left', 8, true).side, 'top');
    assert.equal(computePosition(rect(400, 400), 200, 500, 'top').side, 'top');
    assert.equal(computePosition(rect(400, 400), 900, 500, 'top', 8, true).side, 'top'); // no side has room
  });

  it('keeps the popup inside the viewport and still points the arrow at the trigger', () => {
    const p = computePosition(rect(0, 400), 200, 40, 'top');
    assert.equal(p.left, 8); // clamped to the margin
    assert.equal(p.arrowX, 50 - 8); // trigger center relative to the popup
  });
});

describe('arrowStyle', () => {
  it('hides the arrow without a position', () => {
    assert.deepEqual(arrowStyle(null), { style: { display: 'none' } });
  });
  it('sits on the edge facing the trigger', () => {
    const { style } = arrowStyle({ side: 'top', arrowX: 60 }, 8);
    assert.deepEqual(style, { width: 8, height: 8, bottom: -4, left: 56 });
  });
});
