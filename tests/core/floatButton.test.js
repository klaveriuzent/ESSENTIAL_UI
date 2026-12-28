import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GROUP_DIRECTION, GROUP_HIDDEN_SHIFT, easeInOut, floatButtonColors, floatButtonName, scrollAt } from '@klaveriuzent/essential-ui-core/FloatButton/floatButtonUtils.js';

describe('float button helpers', () => {
  it('eases from 0 to 1 through the middle', () => {
    assert.equal(easeInOut(0), 0);
    assert.equal(easeInOut(1), 1);
    assert.equal(easeInOut(0.5), 0.5);
    assert.ok(easeInOut(0.25) < 0.25);
  });

  it('scrolls back to the top over the duration', () => {
    assert.equal(scrollAt(1000, 0, 400), 1000);
    assert.equal(scrollAt(1000, 200, 400), 500);
    assert.equal(scrollAt(1000, 400, 400), 0);
    assert.equal(scrollAt(1000, 50, 0), 0);
  });

  it('opens group items away from the main button', () => {
    for (const side of ['top', 'bottom', 'left', 'right']) {
      assert.ok(GROUP_DIRECTION[side]);
      assert.ok(GROUP_HIDDEN_SHIFT[side]);
    }
  });
});

describe('float button colors and name', () => {
  it('keeps the icon readable: dark on info / warning and on light hex colors, white on the rest', () => {
    assert.deepEqual(floatButtonColors('warning'), { background: 'var(--color-warning)', color: 'var(--color-ink)' });
    assert.deepEqual(floatButtonColors('info'), { background: 'var(--color-info)', color: 'var(--color-ink)' });
    assert.equal(floatButtonColors('primary').color, '#fff');
    assert.equal(floatButtonColors('danger').background, 'var(--color-danger)');
    assert.equal(floatButtonColors('#ffe066').color, '#212529');
    assert.equal(floatButtonColors('#7c3aed').color, '#fff');
    assert.equal(floatButtonColors('rgb(0 0 0)').color, '#fff');
  });

  it('names the button from aria-label, a text tooltip or description, and tells about a new tab', () => {
    assert.equal(floatButtonName({ ariaLabel: 'Bantuan', tooltip: 'x' }), 'Bantuan');
    assert.equal(floatButtonName({ tooltip: 'Chat', description: 'y' }), 'Chat');
    assert.equal(floatButtonName({ tooltip: { type: 'b' }, description: 'Info' }), 'Info');
    assert.equal(floatButtonName({ tooltip: '  ' }), undefined);
    assert.equal(floatButtonName({}), undefined);
    assert.equal(floatButtonName({ tooltip: 'Panduan', newTab: true, newTabText: '(buka di tab baru)' }), 'Panduan (buka di tab baru)');
  });
});
