// Affix: how much of the area stuck content may cover, and the scroll room kept for focus.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AFFIX_MAX_COVERAGE, affixFits, affixState, reserveScrollRoom } from '@klaveriuzent/essential-ui-core/Affix/affix.js';

describe('affix coverage and scroll room', () => {
  it('content larger than the share does not stick; unknown sizes do', () => {
    const area = { top: 0, bottom: 400, width: 1000 };
    assert.equal(AFFIX_MAX_COVERAGE, 0.25);
    assert.equal(affixFits({ top: 0, bottom: 100, width: 1000 }, area), true);
    assert.equal(affixFits({ top: 0, bottom: 101, width: 1000 }, area), false);
    assert.equal(affixFits({ top: 0, bottom: 400, width: 200 }, area), true); // a narrow side panel covers 20 %
    assert.equal(affixFits({ top: 0, bottom: 300 }, { top: 0, bottom: 400 }), false);
    assert.equal(affixFits({ top: 0, bottom: 300 }, { top: 0, bottom: 400 }, 1), true);
    assert.equal(affixFits({ top: 0, bottom: 300 }, { top: 0, bottom: 0 }), true);
    assert.deepEqual(affixState({ top: -10, bottom: 290 }, { top: 0, bottom: 400 }, 800, 0, undefined, { maxCoverage: 0.25 }), { affixed: false });
    assert.deepEqual(affixState({ top: -10, bottom: 290 }, { top: 0, bottom: 400 }, 800, 0), { affixed: true, top: 0 });
  });
  it('the largest room of several owners; the inline value comes back', () => {
    const el = { style: { scrollPaddingTop: '', scrollPaddingBottom: '8px' } };
    const one = {};
    const two = {};
    reserveScrollRoom(el, one, { bottom: 40 });
    reserveScrollRoom(el, two, { bottom: 60.2, top: 20 });
    assert.deepEqual(el.style, { scrollPaddingTop: '20px', scrollPaddingBottom: '61px' });
    reserveScrollRoom(el, two, null);
    assert.deepEqual(el.style, { scrollPaddingTop: '', scrollPaddingBottom: '40px' });
    reserveScrollRoom(el, one, null);
    reserveScrollRoom(el, one, null);
    assert.deepEqual(el.style, { scrollPaddingTop: '', scrollPaddingBottom: '8px' });
  });
});
