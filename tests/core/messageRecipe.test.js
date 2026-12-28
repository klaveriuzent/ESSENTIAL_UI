import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MESSAGE_DEFAULTS, MESSAGE_TYPES, messageDuration, messageLive, messageRole } from '@klaveriuzent/essential-ui-core/recipes/message.js';

describe('message recipe', () => {
  it('messageDuration: reading time by default, errors and actions stay, own duration wins', () => {
    assert.equal(messageDuration({ type: 'success', content: 'Tersimpan' }), 10);
    assert.equal(messageDuration({ type: 'info', content: 'x'.repeat(240) }), 20);
    assert.equal(messageDuration({ type: 'info', content: 'x'.repeat(2000) }), 30);
    assert.equal(messageDuration({ type: 'error', content: 'Gagal' }), 0);
    assert.equal(messageDuration({ type: 'error', duration: 5 }), 5);
    assert.equal(messageDuration({ type: 'success', duration: 2, action: true }), 0);
    assert.equal(messageDuration({ type: 'success', fallback: 4 }), 4);
    assert.equal(messageDuration({ type: 'error', fallback: 4 }), 0);
    assert.equal(messageDuration({ type: 'success', duration: -1 }), 0);
    assert.equal(messageDuration(), 10);
  });

  it('only errors without an action interrupt screen readers', () => {
    assert.equal(messageLive('error'), 'assertive');
    assert.equal(messageLive('error', true), 'polite');
    assert.equal(messageLive('warning'), 'polite');
    assert.equal(messageRole('warning'), 'status');
    assert.equal(messageRole('error'), 'alert');
  });

  it('defaults: at most 3 at once; warning uses the darker light-mode yellow', () => {
    assert.equal(MESSAGE_DEFAULTS.maxCount, 3);
    assert.match(MESSAGE_TYPES.warning.stripe, /--fg-warning/);
  });
});
