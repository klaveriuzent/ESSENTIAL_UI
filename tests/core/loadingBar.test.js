import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CEILING, CREEP, CREEP_AHEAD, DELAY_MS, ERROR_MS, LOAD_IDLE, MIN_SHOWN_MS, PACE, START, TIMEOUT_MS, approach, countDone, countError, countStart, finishMs, holdMs, trickle } from '@klaveriuzent/essential-ui-core/LoadingBar/loadingBar.js';

describe('LoadingBar trickle', () => {
  it('moves fast at first, then slower', () => {
    assert.equal(trickle(START), START + 10);
    assert.equal(trickle(30), 34);
    assert.equal(trickle(60), 62);
    assert.equal(trickle(85), 85.5);
  });

  it('never reaches the end while still loading', () => {
    let p = START;
    for (let i = 0; i < 1000; i++) p = trickle(p);
    assert.equal(p, CEILING);
    assert.ok(CEILING < 100);
  });
});

describe('LoadingBar approach (real progress)', () => {
  it('moves toward the real progress at one steady pace, never past it', () => {
    const step = 0.1; // s
    assert.equal(approach(START, 50, step), START + PACE * step); // same step at the start...
    assert.equal(approach(40, 80, step), 40 + PACE * step); // ...and in the middle
    assert.equal(approach(49, 50, step), 50); // stops at the real value
  });

  it('creeps slowly while it waits, at most a little ahead', () => {
    assert.equal(approach(50, 50, 1), 50 + CREEP);
    let p = 50;
    for (let i = 0; i < 100; i++) p = approach(p, 50, 1);
    assert.equal(p, 50 + CREEP_AHEAD);
  });

  it('stays between START and CEILING while loading', () => {
    assert.ok(approach(START, 0, 0.1) >= START); // never back below the start
    let p = START;
    for (let i = 0; i < 1000; i++) p = approach(p, 100, 0.1);
    assert.equal(p, CEILING);
  });

  it('fills the rest at about the same pace, but within half a second', () => {
    assert.equal(finishMs(94), Math.round((6 / PACE) * 1000));
    assert.equal(finishMs(99.9), 150);
    assert.equal(finishMs(10), 500);
  });
});

describe('LoadingBar timing and counting', () => {
  it('holds a shown bar until it has been up long enough', () => {
    assert.equal(holdMs(100), MIN_SHOWN_MS - 100);
    assert.equal(holdMs(MIN_SHOWN_MS + 50), 0);
    assert.equal(holdMs(0, 500), 500);
    assert.ok(DELAY_MS > 0 && ERROR_MS >= 2000 && TIMEOUT_MS > 0);
  });

  it('counts several loads; a failure marks the batch; a new batch starts clean', () => {
    let s = countStart(countStart(LOAD_IDLE));
    assert.deepEqual(s, { active: 2, failed: false });
    s = countError(s);
    assert.deepEqual(s, { active: 1, failed: true });
    s = countDone(s);
    assert.deepEqual(s, { active: 0, failed: true });
    assert.deepEqual(countStart(s), { active: 1, failed: false });
    assert.equal(countDone(LOAD_IDLE), LOAD_IDLE);
    assert.deepEqual(countError(LOAD_IDLE), { active: 0, failed: true });
  });
});
