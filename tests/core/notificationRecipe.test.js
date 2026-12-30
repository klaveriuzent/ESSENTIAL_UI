import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { NOTIFICATION_DEFAULTS, NOTIFICATION_TYPES, notificationDuration, notificationLive, notificationProgressClass, notificationStackClass } from '@klaveriuzent/essential-ui-core/recipes/notification.js';

describe('notification recipe', () => {
  it('info and success use the default (10 s); errors, warnings and cards with buttons stay; an own duration wins', () => {
    const fallback = NOTIFICATION_DEFAULTS.duration;
    assert.equal(fallback, 10);
    assert.equal(NOTIFICATION_DEFAULTS.maxCount, 5);
    assert.equal(notificationDuration({ type: 'info', fallback }), 10);
    assert.equal(notificationDuration({ type: 'success', duration: null, fallback }), 10);
    assert.equal(notificationDuration({ fallback }), 10);
    assert.equal(notificationDuration({ type: 'error', fallback }), 0);
    assert.equal(notificationDuration({ type: 'warning', fallback }), 0);
    assert.equal(notificationDuration({ type: 'success', actions: true, fallback }), 0);
    assert.equal(notificationDuration({ type: 'error', duration: 5, fallback }), 5);
    assert.equal(notificationDuration({ type: 'info', duration: 0, fallback }), 0);
  });

  it('the warning icon uses the darker warning text color; stacks keep clear of the safe areas', () => {
    assert.match(NOTIFICATION_TYPES.warning.tile, /var\(--fg-warning\)/);
    assert.match(notificationStackClass('topRight'), /safe-area-inset-top/);
    assert.match(notificationStackClass('bottom'), /safe-area-inset-bottom/);
  });

  it('only an error interrupts; the bar of a warning uses the darker yellow', () => {
    assert.equal(notificationLive('error'), 'assertive');
    assert.equal(notificationLive('warning'), undefined);
    assert.match(notificationProgressClass('bg-warning'), /var\(--fg-warning\)/);
    assert.match(notificationProgressClass(null), /bg-primary/);
  });
});
