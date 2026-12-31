// icon="name": names the elements draw anyway are there at once; any other name loads the full icon set
// (dynamic import) and fills the <svg> handed out meanwhile, or removes it for a name that does not exist.
import { describe, expect, it, vi } from 'vitest';
import { icon, iconNames, iconShapes, loadIcons } from '@klaveriuzent/essential-ui-wc/icons.js';
import '@klaveriuzent/essential-ui-wc/button.js';

describe('built-in icons by name', () => {
  it('fills a placeholder once the full set has loaded; unknown names are removed', async () => {
    const plus = icon('plus');
    expect(plus.childNodes.length).toBeGreaterThan(0);

    const wrap = document.createElement('div');
    document.body.append(wrap);
    const trash = icon('trash-2', { className: 'size-4' });
    const nope = icon('no-such-icon');
    wrap.append(trash, nope);
    expect(trash.getAttribute('class')).toBe('size-4');
    await loadIcons();
    expect(trash.childNodes.length).toBeGreaterThan(0);
    expect(nope.isConnected).toBe(false);
    expect(iconShapes('Wheat')).not.toBeNull();
    expect(icon('no-such-icon')).toBeNull();
    expect(iconNames).toContain('Warehouse');
    expect(iconNames.length).toBeGreaterThan(200);
    wrap.remove();
  });

  it('<eui-button icon> with a name from the full set shows the icon', async () => {
    document.body.innerHTML = '<eui-button icon="star" aria-label="Star"></eui-button>';
    const el = document.body.firstElementChild;
    await el.updateComplete;
    await loadIcons();
    expect(el.querySelector('[data-slot="button-icon"] svg').childNodes.length).toBeGreaterThan(0);
    document.body.innerHTML = '';
  });

  it('warns once per name that does not exist', async () => {
    await loadIcons();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    icon('trsah');
    icon('trsah');
    icon('trash-2');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('"trsah"');
    warn.mockRestore();
  });
});
