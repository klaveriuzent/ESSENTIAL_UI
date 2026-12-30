import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { drawerLook } from '@klaveriuzent/essential-ui-core/recipes/drawer.js';

describe('drawer recipe', () => {
  it('the preset height of a top / bottom drawer leaves a strip of a short screen free; an own height may fill it', () => {
    assert.deepEqual(drawerLook({ placement: 'bottom' }).rootStyle, { height: 378, maxHeight: 'calc(100dvh - 3rem)', pointerEvents: 'auto' });
    assert.equal(drawerLook({ placement: 'top', height: '100%' }).rootStyle.maxHeight, '100dvh');
    assert.equal(drawerLook().rootStyle.maxWidth, '100vw');
  });

  it('the footer keeps clear of the home bar, except at the top', () => {
    assert.match(drawerLook({ placement: 'bottom' }).footer, /safe-area-inset-bottom/);
    assert.doesNotMatch(drawerLook({ placement: 'top' }).footer, /safe-area/);
  });
});
