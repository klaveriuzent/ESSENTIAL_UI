import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { activeAnchor, anchorId, flatAnchors, hashAnchor, revealInRow, rowEdgeMask, scrollToAnchor } from '@klaveriuzent/essential-ui-core/Anchor/anchor.js';
import { anchorIndent, anchorLinkClass, anchorListClass, anchorRootClass, anchorRootStyle } from '@klaveriuzent/essential-ui-core/recipes/anchor.js';

/** A scroll area element and a document whose sections sit at the given tops (relative to the area). */
function page(tops, { scrollTop = 0, scrollHeight = 5000, clientHeight = 600 } = {}) {
  const box = (top) => ({ getBoundingClientRect: () => ({ top }) });
  const calls = [];
  const container = {
    scrollTop,
    scrollHeight,
    clientHeight,
    getBoundingClientRect: () => ({ top: 100 }),
    scrollTo: (o) => calls.push(o),
  };
  const doc = { getElementById: (id) => (id in tops ? box(100 + tops[id]) : null) };
  return { container, doc, calls };
}

describe('anchorId', () => {
  it('same-page hashes only', () => {
    assert.equal(anchorId('#vendor'), 'vendor');
    assert.equal(anchorId('#bagian%201'), 'bagian 1');
    assert.equal(anchorId('#%E0%A4%A'), '%E0%A4%A');
    for (const href of ['#', '#/orders', '#!/x', '/page#x', 'https://x.test/#a', 'javascript:alert(1)', '', null, 5]) assert.equal(anchorId(href), null, String(href));
  });
});

describe('flatAnchors', () => {
  it('reading order with depth; bad entries skipped', () => {
    const flat = flatAnchors([{ href: '#a', children: [{ href: '#a1' }, null, { title: 'no href' }] }, { href: '#b' }]);
    assert.deepEqual(
      flat.map((x) => [x.item.href, x.depth]),
      [
        ['#a', 0],
        ['#a1', 1],
        ['#b', 0],
      ]
    );
    assert.deepEqual(flatAnchors(undefined), []);
    assert.equal(flatAnchors(Array.from({ length: 2000 }, (_, i) => ({ href: `#s${i}` }))).length, 1000);
  });
});

describe('activeAnchor', () => {
  const hrefs = ['#a', '#b', '#c', '#gone'];

  it('the last section that reached the top (offset + bounds)', () => {
    let p = page({ a: 0, b: 400, c: 900 });
    assert.equal(activeAnchor(hrefs, { ...p, offset: 0 }), '#a');
    p = page({ a: -500, b: 3, c: 400 });
    assert.equal(activeAnchor(hrefs, { ...p, offset: 0 }), '#b');
    p = page({ a: -500, b: 66, c: 400 });
    assert.equal(activeAnchor(hrefs, { ...p, offset: 64 }), '#b');
    assert.equal(activeAnchor(hrefs, { ...p, offset: 64, bounds: 0 }), '#a');
  });

  it('nothing reached yet: none', () => {
    const p = page({ a: 50, b: 400 });
    assert.equal(activeAnchor(hrefs, { ...p }), '');
  });

  it('at the end of the scroll area the last section in view wins', () => {
    const p = page({ a: -900, b: -100, c: 300 }, { scrollTop: 4400 });
    assert.equal(activeAnchor(hrefs, { ...p }), '#c');
  });
});

describe('scrollToAnchor', () => {
  it('scrolls the area so the target sits offset px below its top', () => {
    const p = page({ b: 400 }, { scrollTop: 200 });
    scrollToAnchor(p.container, p.doc.getElementById('b'), 64);
    assert.equal(p.calls[0].top, 200 + 400 - 64);
    assert.ok(['smooth', 'auto'].includes(p.calls[0].behavior));
  });

  it('a forced behavior (the hash on page load: instant)', () => {
    const p = page({ b: 400 });
    scrollToAnchor(p.container, p.doc.getElementById('b'), 0, 'auto');
    assert.equal(p.calls[0].behavior, 'auto');
  });
});

describe('hashAnchor', () => {
  it('the link the address names, decoded; else empty', () => {
    const hrefs = ['#a', '#bagian 1', '#c'];
    assert.equal(hashAnchor(hrefs, '#a'), '#a');
    assert.equal(hashAnchor(hrefs, '#bagian%201'), '#bagian 1');
    assert.equal(hashAnchor(hrefs, '#zzz'), '');
    assert.equal(hashAnchor(hrefs, ''), '');
    assert.equal(hashAnchor(hrefs, '#/route'), '');
  });
});

describe('row of links', () => {
  const row = (scrollLeft, scrollWidth = 600, clientWidth = 300) => ({ scrollLeft, scrollWidth, clientWidth, getBoundingClientRect: () => ({ left: 0, right: 300, width: 300 }) });
  it('edge fade only where links hide', () => {
    assert.equal(rowEdgeMask(row(0, 300)), '');
    assert.match(rowEdgeMask(row(0)), /^linear-gradient\(to right, #000, .*transparent\)$/);
    assert.match(rowEdgeMask(row(300)), /^linear-gradient\(to right, transparent, .*#000\)$/);
    assert.match(rowEdgeMask(row(100)), /transparent.*transparent/);
  });
  it('scrolls the row so a link shows', () => {
    const r = row(0);
    revealInRow(r, { getBoundingClientRect: () => ({ left: 350, right: 420 }) });
    assert.equal(r.scrollLeft, 420 - 300 + 24);
    const l = row(200);
    revealInRow(l, { getBoundingClientRect: () => ({ left: -50, right: 10 }) });
    assert.equal(l.scrollLeft, 200 - 50 - 24);
    const fits = row(0, 300);
    revealInRow(fits, { getBoundingClientRect: () => ({ left: 350, right: 420 }) });
    assert.equal(fits.scrollLeft, 0);
  });
});

describe('anchor recipe', () => {
  it('classes by direction and state', () => {
    assert.match(anchorRootClass({ affix: true }), /sticky/);
    assert.doesNotMatch(anchorRootClass({ affix: false }), /sticky/);
    assert.match(anchorListClass({ direction: 'vertical', nested: false }), /border-l/);
    assert.doesNotMatch(anchorListClass({ direction: 'vertical', nested: true }), /border-l/);
    assert.match(anchorListClass({ direction: 'horizontal', nested: false }), /overflow-x-auto/);
    assert.match(anchorLinkClass({ direction: 'vertical', active: true }), /border-primary/);
    assert.match(anchorLinkClass({ direction: 'horizontal', active: false }), /border-b-2/);
    assert.equal(anchorIndent(0), '12px');
    assert.equal(anchorIndent(2), '36px');
    assert.equal(anchorIndent(50), '84px');
    assert.doesNotMatch(anchorLinkClass({ direction: 'vertical', active: false }), /truncate/);
    assert.match(anchorLinkClass({ direction: 'horizontal', active: false }), /truncate/);
    assert.match(anchorLinkClass({ direction: 'vertical', active: false }), /pointer-coarse:py-2/);
  });

  it('sticky style: a vertical list fits the screen', () => {
    assert.equal(anchorRootStyle({ affix: false, direction: 'vertical', top: 0 }), undefined);
    assert.deepEqual(anchorRootStyle({ affix: true, direction: 'horizontal', top: 64 }), { top: '64px' });
    assert.deepEqual(anchorRootStyle({ affix: true, direction: 'vertical', top: 64 }), { top: '64px', maxHeight: 'calc(100vh - 64px)', overflowY: 'auto', overscrollBehavior: 'contain' });
    assert.equal(anchorRootStyle({ affix: true, direction: 'vertical', top: NaN }).top, '0px');
  });
});
