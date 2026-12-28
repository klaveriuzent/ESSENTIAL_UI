// Press-and-hold core: settings from a hold value, the fill style, the text, and the engine
// (rising while held, reset / pause / drain when let go early, completion).
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { createHold, holdFillStyle, holdSettings, holdState, holdText } from '@klaveriuzent/essential-ui-core/Button/hold.js';

// frames driven by hand: step(ms) moves the clock and runs the frame that is waiting
let queue = [];
let clock = 0;
const step = (ms) => {
  clock += ms;
  const run = queue;
  queue = [];
  for (const f of run) f(clock);
};

beforeEach(() => {
  queue = [];
  clock = 0;
  globalThis.requestAnimationFrame = (f) => queue.push(f);
  globalThis.cancelAnimationFrame = () => {
    queue = [];
  };
});
afterEach(() => {
  delete globalThis.requestAnimationFrame;
  delete globalThis.cancelAnimationFrame;
});

function engine(settings) {
  const calls = { change: [], start: 0, cancel: [], progress: [], complete: 0 };
  const hold = createHold(() => holdSettings(settings), {
    onChange: (p, h) => calls.change.push([Math.round(p * 100), h]),
    onStart: () => calls.start++,
    onCancel: (pct) => calls.cancel.push(pct),
    onProgress: (pct) => calls.progress.push(pct),
    onComplete: () => calls.complete++,
  });
  return { hold, calls };
}

describe('Button hold core', () => {
  it('holdSettings reads a number, true, strings and objects; anything else is no hold', () => {
    assert.deepEqual(holdSettings(1500), { duration: 1500, direction: 'right', color: undefined, release: 'reset', vibrate: true });
    assert.equal(holdSettings(true).duration, 1000);
    assert.equal(holdSettings('').duration, 1000); // bare attribute
    assert.equal(holdSettings('800').duration, 800);
    const s = holdSettings({ duration: 2000, direction: 'center', color: 'red', release: 'drain', vibrate: false });
    assert.deepEqual(s, { duration: 2000, direction: 'center', color: 'red', release: 'drain', vibrate: false });
    assert.equal(holdSettings({ direction: 'diagonal', release: 'later' }).direction, 'right');
    assert.equal(holdSettings({ release: 'later' }).release, 'reset');
    for (const none of [0, -5, false, null, undefined, 'abc']) assert.equal(holdSettings(none), null);
  });

  it('holdFillStyle clips toward the chosen side, in the chosen color', () => {
    assert.equal(holdFillStyle(0.25, 'right').clipPath, 'inset(0 75% 0 0)');
    assert.equal(holdFillStyle(0.25, 'left').clipPath, 'inset(0 0 0 75%)');
    assert.equal(holdFillStyle(0.25, 'up').clipPath, 'inset(75% 0 0 0)');
    assert.equal(holdFillStyle(0.25, 'down').clipPath, 'inset(0 0 75% 0)');
    assert.equal(holdFillStyle(1, 'center').clipPath, 'circle(71% at 50% 50%)');
    assert.equal(holdFillStyle(0, 'right').clipPath, 'inset(0 100% 0 0)');
    assert.match(holdFillStyle(0.5).background, /currentColor 25%/);
    assert.equal(holdFillStyle(0.5, 'right', '#fff').background, '#fff');
  });

  it('holdState / holdText fill in the percent and the seconds left', () => {
    assert.deepEqual(holdState(0.25, 2000), { percent: 25, remaining: 1.5 });
    assert.equal(holdText('Tahan… {seconds} dtk ({percent}%)', holdState(0.5, 1000)), 'Tahan… 0.5 dtk (50%)');
  });

  it('rises while held and completes at the end', () => {
    const { hold, calls } = engine({ duration: 1000, vibrate: false });
    hold.press();
    assert.equal(calls.start, 1);
    assert.equal(hold.holding, true);
    step(16); // the first frame starts the clock
    step(500);
    assert.equal(Math.round(hold.progress * 100), 50);
    assert.ok(calls.progress.includes(50));
    step(500);
    assert.equal(calls.complete, 1);
    assert.equal(hold.holding, false);
    assert.equal(hold.progress, 0);
    assert.deepEqual(calls.cancel, []);
  });

  it('reset runs back quickly, pause stays and goes on, drain runs back at the holding speed', () => {
    const reset = engine({ duration: 1000 });
    reset.hold.press();
    step(16);
    step(400);
    reset.hold.release();
    assert.deepEqual(reset.calls.cancel, [40]);
    step(16);
    step(100); // 200 ms from full to empty: 40% is gone in 80 ms
    assert.equal(reset.hold.progress, 0);

    const pause = engine({ duration: 1000, release: 'pause', vibrate: false });
    pause.hold.press();
    step(16);
    step(600);
    pause.hold.release();
    step(16);
    step(1000);
    assert.equal(Math.round(pause.hold.progress * 100), 60);
    pause.hold.press(); // goes on from 60%
    step(16);
    step(400);
    assert.equal(pause.calls.complete, 1);

    const drain = engine({ duration: 1000, release: 'drain' });
    drain.hold.press();
    step(16);
    step(600);
    drain.hold.release();
    step(16);
    step(300);
    assert.equal(Math.round(drain.hold.progress * 100), 30);
    step(300);
    assert.equal(drain.hold.progress, 0);
    assert.equal(drain.calls.complete, 0);
  });

  it('reset() empties at once; a second press while holding is ignored', () => {
    const { hold, calls } = engine(1000);
    hold.press();
    hold.press();
    assert.equal(calls.start, 1);
    step(16);
    step(300);
    hold.reset();
    assert.equal(hold.progress, 0);
    assert.equal(hold.holding, false);
    step(1000);
    assert.equal(calls.complete, 0);
  });
});

describe('holdState and holdFillStyle limits', () => {
  it('reports 100 only when complete', () => {
    assert.equal(holdState(0.999, 1000).percent, 99);
    assert.equal(holdState(0.29, 1000).percent, 29);
    assert.equal(holdState(1, 1000).percent, 100);
    assert.equal(holdState(1.5, 1000).percent, 100);
    assert.equal(holdState(-0.2, 1000).percent, 0);
  });
  it('keeps the fill within 0..1', () => {
    assert.equal(holdFillStyle(1.5, 'center').clipPath, 'circle(71% at 50% 50%)');
    assert.equal(holdFillStyle(-1, 'center').clipPath, 'circle(0% at 50% 50%)');
    assert.equal(holdFillStyle(2).clipPath, 'inset(0 0% 0 0)');
  });
});

describe('button screen reader helpers without a document (server render)', () => {
  it('announce does nothing and describe gives no id', async () => {
    const { announce, describe: describeText, HOLD_CONFIRM_MS, POINTER_CLICK_MS } = await import('@klaveriuzent/essential-ui-core/Button/a11y.js');
    assert.doesNotThrow(() => announce('Memuat'));
    assert.equal(describeText('Tahan'), undefined);
    assert.ok(HOLD_CONFIRM_MS > POINTER_CLICK_MS);
  });
});
