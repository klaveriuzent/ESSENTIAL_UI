import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  TABS_PARTS,
  tabsClosable,
  tabsFadeClass,
  tabsIndicatorClass,
  tabsNeighbour,
  tabsOverflow,
  tabsOverflowSame,
  tabsScrollBy,
  tabsScrollIntoList,
  tabsStatusClass,
} from '@klaveriuzent/essential-ui-core/recipes/tabs.js';

const box = (o) => ({ scrollLeft: 0, scrollTop: 0, clientWidth: 0, clientHeight: 0, scrollWidth: 0, scrollHeight: 0, ...o });

describe('tabs recipe', () => {
  it('tabsClosable: editable-card only, closable false keeps the tab', () => {
    assert.equal(tabsClosable('editable-card', { key: 'a' }), true);
    assert.equal(tabsClosable('editable-card', { key: 'a', closable: false }), false);
    assert.equal(tabsClosable('card', { key: 'a' }), false);
    assert.equal(tabsClosable('editable-card', undefined), false);
  });

  it('tabsOverflow: which ends have tabs out of view', () => {
    assert.deepEqual(tabsOverflow(null, false), { start: false, end: false });
    assert.deepEqual(tabsOverflow(box({ clientWidth: 300, scrollWidth: 300 }), false), { start: false, end: false });
    assert.deepEqual(tabsOverflow(box({ clientWidth: 0, scrollWidth: 0 }), false), { start: false, end: false }); // hidden strip
    // squeezed to nothing by its neighbours: still out of view, or the arrows would come and go without end
    assert.deepEqual(tabsOverflow(box({ clientWidth: 0, scrollWidth: 300 }), false), { start: false, end: true });
    assert.deepEqual(tabsOverflow(box({ clientWidth: 300, scrollWidth: 900 }), false), { start: false, end: true });
    assert.deepEqual(tabsOverflow(box({ clientWidth: 300, scrollWidth: 900, scrollLeft: 300 }), false), { start: true, end: true });
    assert.deepEqual(tabsOverflow(box({ clientWidth: 300, scrollWidth: 900, scrollLeft: 600 }), false), { start: true, end: false });
    assert.deepEqual(tabsOverflow(box({ clientWidth: 300, scrollWidth: 900, scrollLeft: -600 }), false), { start: true, end: false }); // right to left
    assert.deepEqual(tabsOverflow(box({ clientHeight: 100, scrollHeight: 400, scrollTop: 50 }), true), { start: true, end: true });
    assert.equal(tabsOverflowSame({ start: true, end: false }, { start: true, end: false }), true);
    assert.equal(tabsOverflowSame({ start: true, end: false }, { start: false, end: false }), false);
  });

  it('tabsScrollBy: one step of 80 % toward the start or end', () => {
    const list = box({ clientWidth: 300, scrollWidth: 900 });
    tabsScrollBy(list, 1, false);
    assert.equal(list.scrollLeft, 240);
    tabsScrollBy(list, -1, false);
    assert.equal(list.scrollLeft, 0);
    const v = box({ clientHeight: 20 });
    tabsScrollBy(v, 1, true);
    assert.equal(v.scrollTop, 40); // at least 40 px
    tabsScrollBy(null, 1, false); // no throw
  });

  it('tabsScrollIntoList: brings the tab into the strip', () => {
    const rect = (left, right, top = 0, bottom = 0) => ({ getBoundingClientRect: () => ({ left, right, top, bottom }) });
    const list = { ...rect(0, 300), scrollLeft: 100, scrollTop: 0 };
    tabsScrollIntoList(list, rect(350, 420), false);
    assert.equal(list.scrollLeft, 220);
    tabsScrollIntoList(list, rect(-50, 20), false);
    assert.equal(list.scrollLeft, 170);
    tabsScrollIntoList(list, rect(10, 20), false);
    assert.equal(list.scrollLeft, 170);
    tabsScrollIntoList(list, null, false); // no throw
  });

  it('fade, status, sizes and reduced motion', () => {
    assert.equal(tabsFadeClass({ start: false, end: false }, false), '');
    assert.match(tabsFadeClass({ start: true, end: false }, false), /to_right/);
    assert.match(tabsFadeClass({ start: false, end: true }, false), /to_left/);
    assert.match(tabsFadeClass({ start: true, end: true }, true), /to_bottom.*calc/);
    assert.match(tabsStatusClass('error'), /bg-danger/);
    assert.match(tabsStatusClass('dirty'), /bg-warning/);
    assert.match(TABS_PARTS.remove, /\bsize-6\b/); // 24 px target
    assert.match(tabsIndicatorClass('top'), /motion-reduce:transition-none/);
  });

  it('tabsNeighbour: next enabled, else previous', () => {
    const items = [{ key: 'a' }, { key: 'b', disabled: true }, { key: 'c' }];
    assert.equal(tabsNeighbour(items, 'a')?.key, 'c');
    assert.equal(tabsNeighbour(items, 'c')?.key, 'a');
    assert.equal(tabsNeighbour([{ key: 'a' }], 'a'), undefined);
  });
});
