import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { allowedOffset, gestureAxis, isFullSwipe, resist, resolveFullSwipe, settle, velocityOf } from '@klaveriuzent/essential-ui-core/SwipeAction/swipeUtils.js';
import { dragHeight, keyboardInset, settleSnap, snapHeights, stepSnap } from '@klaveriuzent/essential-ui-core/BottomSheet/sheetUtils.js';
import { pullDistance, pullProgress, pullState } from '@klaveriuzent/essential-ui-core/PullToRefresh/pullUtils.js';

describe('swipe action math', () => {
  it('moves 1:1 inside the limit and slower past it', () => {
    assert.equal(resist(50, 100), 50);
    assert.equal(resist(-50, 100), -50);
    const past = resist(200, 100);
    assert.ok(past > 100 && past < 200);
    assert.ok(resist(-200, 100) < -100);
  });

  it('only nudges towards a side without actions', () => {
    assert.equal(allowedOffset(40, { left: 80, right: 0 }), 40);
    assert.ok(Math.abs(allowedOffset(-40, { left: 80, right: 0 })) < 15);
  });

  it('settles open, closed or as a full swipe', () => {
    const g = { left: 80, right: 160, width: 360, fullSwipe: { left: true, right: true } };
    assert.deepEqual(settle(50, 0, g), { type: 'open', side: 'left' });
    assert.deepEqual(settle(30, 0, g), { type: 'close' });
    assert.deepEqual(settle(-100, 0, g), { type: 'open', side: 'right' });
    assert.deepEqual(settle(-230, 0, g), { type: 'trigger', side: 'right' });
    // a quick flick opens even when short, a flick back closes
    assert.deepEqual(settle(20, 1, g), { type: 'open', side: 'left' });
    assert.deepEqual(settle(70, -1, g), { type: 'close' });
    // no full swipe on a side where it is turned off
    assert.deepEqual(settle(300, 0, { ...g, fullSwipe: { right: true } }), { type: 'open', side: 'left' });
    assert.equal(isFullSwipe(-230, g), true);
    assert.equal(isFullSwipe(-100, g), false);
  });

  it('leaves a danger outer action out of the long swipe unless fullSwipe is set', () => {
    assert.deepEqual(resolveFullSwipe(undefined, { left: 'success', right: 'danger' }), { left: true, right: false });
    assert.deepEqual(resolveFullSwipe(undefined), { left: true, right: true });
    assert.deepEqual(resolveFullSwipe(true, { right: 'danger' }), { left: true, right: true });
    assert.deepEqual(resolveFullSwipe('right', { right: 'danger' }), { right: true });
    assert.deepEqual(resolveFullSwipe(false), {});
  });

  it('tells a swipe from a scroll', () => {
    assert.equal(gestureAxis(3, 2), null);
    assert.equal(gestureAxis(20, 5), 'horizontal');
    assert.equal(gestureAxis(4, 15), 'vertical');
    // a slant waits for a clear direction instead of starting a swipe
    assert.equal(gestureAxis(12, 10), null);
    assert.equal(gestureAxis(30, 20), 'horizontal');
    assert.equal(gestureAxis(10, 10), 'vertical');
  });

  it('measures the release speed over the last ~100 ms', () => {
    assert.equal(velocityOf([{ x: 0, t: 0 }]), 0);
    assert.equal(velocityOf([{ x: 0, t: 0 }, { x: 50, t: 100 }]), 0.5);
    assert.equal(velocityOf([{ h: 100, t: 0 }, { h: 60, t: 40 }], 'h'), -1);
  });
});

describe('bottom sheet math', () => {
  it('reads snap points as shares, percentages or pixels', () => {
    assert.deepEqual(snapHeights([0.5, '90%', 200, '200px'], 800), [200, 400, 720]);
    assert.deepEqual(snapHeights(undefined, 1000), [500, 1000]);
    assert.deepEqual(snapHeights([2000], 800), [800]);
  });

  it('follows the finger with a rubber band above the top', () => {
    assert.equal(dragHeight(300, 600), 300);
    assert.equal(dragHeight(-20, 600), 0);
    const over = dragHeight(700, 600);
    assert.ok(over > 600 && over < 700);
  });

  it('settles on the nearest snap, thrown by the release speed', () => {
    const snaps = [300, 600, 900];
    assert.equal(settleSnap(420, 0, snaps), 0);
    assert.equal(settleSnap(500, 0, snaps), 1);
    assert.equal(settleSnap(500, 2, snaps), 2); // flung up
    assert.equal(settleSnap(200, 0, snaps), 0);
    assert.equal(settleSnap(140, 0, snaps), -1); // dragged well below the lowest: close
    assert.equal(settleSnap(280, -1.5, snaps), -1); // flung down from below the lowest
    assert.equal(settleSnap(140, 0, snaps, { dismissible: false }), 0);
  });

  it('steps between snaps with the keyboard', () => {
    assert.equal(stepSnap(0, 1, 3), 1);
    assert.equal(stepSnap(2, 1, 3), 2);
    assert.equal(stepSnap(0, -1, 3), -1);
    assert.equal(stepSnap(0, -1, 3, { dismissible: false }), 0);
  });

  it('measures the space an on-screen keyboard covers', () => {
    assert.equal(keyboardInset(800, 800), 0);
    assert.equal(keyboardInset(800, 500), 300);
    assert.equal(keyboardInset(800, 500, 120), 180); // visual viewport panned down
    assert.equal(keyboardInset(800, 400, 0, 2), 0); // pinch zoom, no keyboard
    assert.equal(keyboardInset(800, 900), 0);
    assert.equal(keyboardInset(0, 0), 0);
  });
});

describe('pull to refresh math', () => {
  it('pulls at half speed at first and never past the max', () => {
    assert.equal(pullDistance(0), 0);
    assert.equal(pullDistance(-30), 0);
    const small = pullDistance(20, 120);
    assert.ok(small > 9 && small < 10.1);
    assert.ok(pullDistance(10000, 120) <= 120);
    assert.ok(pullDistance(200, 120) > pullDistance(100, 120));
  });

  it('names the indicator state', () => {
    assert.equal(pullState({ distance: 0 }), 'idle');
    assert.equal(pullState({ distance: 30, threshold: 64 }), 'pull');
    assert.equal(pullState({ distance: 70, threshold: 64 }), 'release');
    assert.equal(pullState({ distance: 70, refreshing: true }), 'refreshing');
    assert.equal(pullState({ distance: 0, done: true }), 'done');
    assert.equal(pullProgress(32, 64), 0.5);
    assert.equal(pullProgress(200, 64), 1);
  });
});
