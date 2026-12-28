// Divider, Flex, Segmented, List, Affix and Typography: the shared looks and math in the core package.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { dividerLook, dividerMargin, dividerPlacement } from '@klaveriuzent/essential-ui-core/recipes/divider.js';
import { flexGap, flexLook, flexWrap } from '@klaveriuzent/essential-ui-core/recipes/flex.js';
import {
  segmentedEdgeMask,
  segmentedEdgeValue,
  segmentedIconName,
  segmentedItemClass,
  segmentedLabelClass,
  segmentedOptions,
  segmentedRevealLeft,
  segmentedThumbClass,
  segmentedValue,
} from '@klaveriuzent/essential-ui-core/recipes/segmented.js';
import { listPageRange } from '@klaveriuzent/essential-ui-core/recipes/list.js';
import { affixState } from '@klaveriuzent/essential-ui-core/Affix/affix.js';
import { copyButtonLabel, copyLabelText, decorationTags, ellipsisLook, ellipsisRows, linkClass, titleLevel, typographyColor } from '@klaveriuzent/essential-ui-core/recipes/typography.js';

describe('divider', () => {
  it('placement: left / right are start / end, anything else center', () => {
    assert.equal(dividerPlacement('left'), 'start');
    assert.equal(dividerPlacement('start'), 'start');
    assert.equal(dividerPlacement('right'), 'end');
    assert.equal(dividerPlacement('end'), 'end');
    assert.equal(dividerPlacement('middle'), 'center');
    assert.equal(dividerPlacement(undefined), 'center');
  });

  it('margin: numbers and plain lengths, other values ignored', () => {
    assert.equal(dividerMargin(0), '0px');
    assert.equal(dividerMargin(24), '24px');
    assert.equal(dividerMargin('12'), '12px');
    assert.equal(dividerMargin('2rem'), '2rem');
    assert.equal(dividerMargin('10%'), '10%');
    assert.equal(dividerMargin('calc(1px)'), undefined);
    assert.equal(dividerMargin(-5), '0px');
  });

  it('a plain line, a vertical line, a titled line', () => {
    const plain = dividerLook();
    assert.match(plain.root, /border-t/);
    assert.match(plain.root, /my-6/);
    assert.match(dividerLook({ size: 'small' }).root, /my-2/);
    assert.match(dividerLook({ variant: 'dashed' }).root, /border-dashed/);
    const v = dividerLook({ type: 'vertical' });
    assert.match(v.root, /border-s/);
    assert.match(v.root, /inline-block/);
    const t = dividerLook({ hasTitle: true, titlePlacement: 'start' });
    assert.match(t.railStart, /w-\[5%\]/);
    assert.match(t.railEnd, /grow/);
    const fixed = dividerLook({ hasTitle: true, titlePlacement: 'end', margin: '0px' });
    assert.deepEqual(fixed.railEndStyle, { width: '0px' });
    assert.match(fixed.content, /ps-4/);
    assert.match(dividerLook({ hasTitle: true, plain: true }).root, /font-normal/);
  });
});

describe('flex', () => {
  it('gap: named sizes, pixels, CSS lengths', () => {
    assert.equal(flexGap('small'), '8px');
    assert.equal(flexGap('large'), '24px');
    assert.equal(flexGap(12), '12px');
    assert.equal(flexGap('1.5rem'), '1.5rem');
    assert.equal(flexGap(undefined), undefined);
  });

  it('wrap, justify and align: classes for the usual values, inline otherwise', () => {
    assert.equal(flexWrap(true), 'wrap');
    assert.equal(flexWrap(false), undefined);
    const look = flexLook({ vertical: true, wrap: true, justify: 'space-between', align: 'center', gap: 'middle' });
    assert.match(look.className, /flex-col/);
    assert.match(look.className, /flex-wrap/);
    assert.match(look.className, /justify-between/);
    assert.match(look.className, /items-center/);
    assert.deepEqual(look.style, { gap: '16px' });
    assert.deepEqual(flexLook({ justify: 'left', flex: 1 }).style, { justifyContent: 'left', flex: '1' });
    assert.equal(flexLook().style, undefined);
  });
});

describe('segmented', () => {
  it('normalizes plain values and objects, drops duplicates', () => {
    const opts = segmentedOptions(['A', 2, { value: 'c', label: 'C', disabled: true }, { value: 'd', icon: 'i' }, 'A']);
    assert.deepEqual(
      opts.map((o) => [o.value, o.label, o.disabled]),
      [
        ['A', 'A', false],
        [2, 2, false],
        ['c', 'C', true],
        ['d', undefined, false],
      ]
    );
    assert.deepEqual(segmentedOptions(null), []);
  });

  it('value: the given one, else the first enabled option', () => {
    const opts = segmentedOptions([{ value: 'x', disabled: true }, 'y', 'z']);
    assert.equal(segmentedValue(opts, 'z'), 'z');
    assert.equal(segmentedValue(opts, 'nope'), 'y');
    assert.equal(segmentedValue([], 'a'), undefined);
  });

  it('the active option has its own background until the thumb is measured', () => {
    assert.match(segmentedItemClass({ active: true }), /bg-surface/);
    assert.doesNotMatch(segmentedItemClass({ active: true, thumbReady: true }), /bg-surface/);
    assert.match(segmentedItemClass({ size: 'large' }), /min-h-10/);
    assert.match(segmentedItemClass({ disabled: true }), /cursor-not-allowed/);
  });

  it('the chosen option shows by a ring (not only the fill) and by the system highlight in high contrast', () => {
    assert.match(segmentedThumbClass(), /ring-1 ring-black\/50/);
    assert.match(segmentedThumbClass(), /dark:ring-white\/50/);
    assert.match(segmentedThumbClass(), /forced-colors:bg-\[Highlight\]/);
    assert.match(segmentedThumbClass(), /motion-reduce:transition-none/);
    assert.match(segmentedItemClass({ active: true }), /ring-1/);
    assert.match(segmentedItemClass({ active: true, thumbReady: true }), /forced-colors:text-\[HighlightText\]/);
  });

  it('44px targets on touch screens; block labels wrap instead of being cut off', () => {
    assert.match(segmentedItemClass({ size: 'small' }), /pointer-coarse:min-h-11/);
    assert.match(segmentedItemClass(), /pointer-coarse:min-w-11/);
    assert.match(segmentedItemClass({ block: true }), /whitespace-normal/);
    assert.match(segmentedItemClass(), /whitespace-nowrap/);
    assert.doesNotMatch(segmentedLabelClass({ block: true }), /truncate/);
    assert.match(segmentedLabelClass(), /truncate/);
    assert.match(segmentedLabelClass({ block: true, vertical: true }), /truncate/);
  });

  it('disabledReason only on disabled options with text; icon-only names', () => {
    const opts = segmentedOptions([
      { value: 'a', disabled: true, disabledReason: 'Hanya admin' },
      { value: 'b', disabledReason: 'ignored' },
      { value: 'c', disabled: true, disabledReason: '  ' },
      { value: 'd', icon: 'i' },
      { value: 'e', icon: 'i', title: 'Papan' },
      { value: 'f', icon: 'i', label: 'Daftar' },
    ]);
    assert.deepEqual(
      opts.map((o) => o.disabledReason),
      ['Hanya admin', undefined, undefined, undefined, undefined, undefined]
    );
    assert.deepEqual(
      opts.slice(3).map((o) => segmentedIconName(o)),
      ['d', 'Papan', undefined]
    );
  });

  it('Home / End go to the first / last enabled option', () => {
    const opts = segmentedOptions([{ value: 'x', disabled: true }, 'y', 'z', { value: 'w', disabled: true }]);
    assert.equal(segmentedEdgeValue(opts, 'Home'), 'y');
    assert.equal(segmentedEdgeValue(opts, 'End'), 'z');
    assert.equal(segmentedEdgeValue(opts, 'ArrowLeft'), undefined);
    assert.equal(segmentedEdgeValue(segmentedOptions([{ value: 'x', disabled: true }]), 'Home'), undefined);
  });

  it('scrolling row: reveal the chosen option and fade the hidden edges', () => {
    assert.equal(segmentedRevealLeft(0, 200, 50, 60), 0);
    assert.equal(segmentedRevealLeft(0, 200, 300, 60), 184);
    assert.equal(segmentedRevealLeft(300, 200, 310, 60), 286);
    assert.equal(segmentedRevealLeft(100, 200, 10, 60), 0);
    assert.equal(segmentedEdgeMask(0, 200, 200), '');
    assert.match(segmentedEdgeMask(0, 400, 200), /^linear-gradient\(to right, #000, .*transparent\)$/);
    assert.match(segmentedEdgeMask(100, 400, 200), /^linear-gradient\(to right, transparent, .*transparent\)$/);
    assert.match(segmentedEdgeMask(200, 400, 200), /^linear-gradient\(to right, transparent, .*#000\)$/);
  });
});

describe('list paging', () => {
  it('slices one page and clamps the page number', () => {
    assert.deepEqual(listPageRange(25, 1, 10), [0, 10]);
    assert.deepEqual(listPageRange(25, 3, 10), [20, 25]);
    assert.deepEqual(listPageRange(25, 9, 10), [20, 25]);
    assert.deepEqual(listPageRange(25, 0, 10), [0, 10]);
    assert.deepEqual(listPageRange(0, 1, 10), [0, 0]);
  });
});

describe('affix', () => {
  const area = { top: 0, bottom: 800 };
  it('sticks to the top once the content would pass offsetTop', () => {
    assert.deepEqual(affixState({ top: 100, bottom: 140 }, area, 800, 10), { affixed: false });
    assert.deepEqual(affixState({ top: 5, bottom: 45 }, area, 800, 10), { affixed: true, top: 10 });
    // no offsets: offsetTop 0
    assert.deepEqual(affixState({ top: -20, bottom: 20 }, area, 800), { affixed: true, top: 0 });
  });

  it('sticks to the bottom with offsetBottom, relative to a scroll box', () => {
    const box = { top: 100, bottom: 500 };
    assert.deepEqual(affixState({ top: 300, bottom: 340 }, box, 800, undefined, 0), { affixed: false });
    assert.deepEqual(affixState({ top: 600, bottom: 640 }, box, 800, undefined, 0), { affixed: true, bottom: 300 });
    assert.deepEqual(affixState({ top: 50, bottom: 90 }, box, 800, 0), { affixed: true, top: 100 });
  });
});

describe('typography', () => {
  it('levels, rows and colors', () => {
    assert.equal(titleLevel(3), 3);
    assert.equal(titleLevel(9), 1);
    assert.equal(titleLevel('2'), 2);
    assert.equal(ellipsisRows(undefined), 1);
    assert.equal(ellipsisRows(3.7), 3);
    assert.match(typographyColor('danger'), /text-danger-strong/);
    assert.match(typographyColor('danger', true), /text-ink\/40/);
    assert.equal(typographyColor(undefined), '');
  });

  it('decorations in a fixed order, ellipsis looks', () => {
    assert.deepEqual(decorationTags({ italic: true, strong: true, code: true }), ['strong', 'code', 'i']);
    assert.deepEqual(decorationTags({}), []);
    assert.match(ellipsisLook(1, true).className, /truncate/);
    assert.deepEqual(ellipsisLook(3, false).style, { display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 3 });
  });

  it('copy labels name the text, cut when long; links use the stronger primary', () => {
    assert.equal(copyButtonLabel('Salin', 'PO-2026-00123'), 'Salin PO-2026-00123');
    assert.equal(copyButtonLabel('Salin', '  '), 'Salin');
    assert.equal(copyButtonLabel('Copy', undefined), 'Copy');
    assert.equal(copyLabelText('a\n  b'), 'a b');
    const long = copyLabelText('x'.repeat(100));
    assert.equal(long.length, 40);
    assert.ok(long.endsWith('…'));
    assert.match(linkClass(), /text-primary-strong/);
  });
});
