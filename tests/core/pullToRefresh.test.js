import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PullTimeoutError, pullIntent, withTimeout } from '@klaveriuzent/essential-ui-core/PullToRefresh/pullUtils.js';

describe('pull to refresh gesture and time limit', () => {
  it('starts a pull only when the finger goes mostly down', () => {
    assert.equal(pullIntent(0, 2), 'wait');
    assert.equal(pullIntent(1, 10), 'pull');
    assert.equal(pullIntent(0, -3), 'cancel');
    assert.equal(pullIntent(12, 5), 'cancel'); // a sideways row swipe
    assert.equal(pullIntent(-12, 5), 'cancel');
    assert.equal(pullIntent(3, 2), 'wait'); // too small to tell
  });

  it('settles like the task when it is in time', async () => {
    assert.equal(await withTimeout(Promise.resolve(5), 1000), 5);
    assert.equal(await withTimeout(7, 0), 7);
    await assert.rejects(withTimeout(Promise.reject(new Error('offline')), 1000), /offline/);
  });

  it('rejects with PullTimeoutError when the task runs too long', async () => {
    const never = new Promise(() => {});
    await assert.rejects(withTimeout(never, 10), (e) => e instanceof PullTimeoutError);
  });
});
