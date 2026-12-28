import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isComposing } from '@klaveriuzent/essential-ui-core/overlay.js';

test('isComposing: Esc during IME composition is not an overlay Esc', () => {
  assert.equal(isComposing({ isComposing: true, keyCode: 27 }), true);
  assert.equal(isComposing({ isComposing: false, keyCode: 229 }), true);
  assert.equal(isComposing({ isComposing: false, keyCode: 27 }), false);
});
