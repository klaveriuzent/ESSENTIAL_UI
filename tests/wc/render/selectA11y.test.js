// <eui-select>: keys on the inner buttons, focus after remove / clear, value read in search mode,
// loading / load-error, live region, undo, groups, type-ahead, max-tag-count, aria-describedby.
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@klaveriuzent/essential-ui-wc/select.js';

const settle = async (el) => {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await el.updateComplete;
};

async function mount(html) {
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  document.body.append(wrap);
  const el = wrap.firstElementChild;
  await settle(el);
  return el;
}

const json = (v) => JSON.stringify(v);
const key = (el, k, extra = {}) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...extra }));
const type = (field, value) => {
  field.value = value;
  field.dispatchEvent(new Event('input', { bubbles: true }));
};
const live = (el) => el.querySelector('[role="status"]').textContent;

const VENDORS = [
  { value: 'alfa', label: 'PT Alfa Jaya' },
  { value: 'beta', label: 'CV Beta Mandiri' },
  { value: 'gama', label: 'PT Gama Sentosa', disabled: true },
  { value: 'delta', label: 'UD Delta Makmur' },
];

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<eui-select> accessibility', () => {
  it('Enter on a tag × does not open the list; focus goes to the input; Ctrl+Z restores', async () => {
    const el = await mount(`<eui-select mode="multiple" value='["alfa","beta"]' options='${json(VENDORS)}'></eui-select>`);
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    const x = el.querySelector('[data-slot="select-tag"] button');
    x.focus();
    key(x, 'Enter');
    key(x, 'Backspace');
    await settle(el);
    expect(onChange).not.toHaveBeenCalled(); // keys on the × are the button's own
    expect(document.querySelector('[data-popup]')).toBeNull();
    x.click();
    await settle(el);
    expect(el.value).toEqual(['beta']);
    const input = el.querySelector('[data-slot="select-search"]');
    expect(document.activeElement).toBe(input);
    expect(document.querySelector('[data-popup]')).toBeNull(); // the quiet focus did not open the list
    expect(live(el)).toContain('PT Alfa Jaya removed');
    key(input, 'z', { ctrlKey: true });
    await settle(el);
    expect(el.value).toEqual(['alfa', 'beta']);
  });

  it('clear is outside the combobox, focus back on the combobox', async () => {
    const el = await mount(`<eui-select allow-clear value="beta" aria-label="Vendor" options='${json(VENDORS)}'></eui-select>`);
    const combo = el.querySelector('[role="combobox"]');
    const clear = el.querySelector('[data-slot="select-clear"]');
    expect(combo.contains(clear)).toBe(false);
    clear.click();
    await settle(el);
    expect(el.value).toBeUndefined();
    expect(document.activeElement).toBe(combo);
    expect(live(el)).toContain('Selection cleared');
  });

  it('single + show-search reads the chosen label through aria-describedby; own aria-describedby kept', async () => {
    const el = await mount(`<eui-select show-search value="beta" aria-describedby="hint" options='${json(VENDORS)}'></eui-select>`);
    const input = el.querySelector('[role="combobox"]');
    const ids = input.getAttribute('aria-describedby').split(' ');
    expect(ids).toContain('hint');
    expect(document.getElementById(ids[0]).textContent).toBe('CV Beta Mandiri');
    expect(document.getElementById(ids[0]).getAttribute('aria-hidden')).toBe('true');
  });

  it('loading and load-error rows; retry event; results announced', async () => {
    const el = await mount(`<eui-select show-search loading options='[]'></eui-select>`);
    const input = el.querySelector('[role="combobox"]');
    input.dispatchEvent(new FocusEvent('focus'));
    await settle(el);
    expect(document.querySelector('[role="listbox"]').getAttribute('aria-busy')).toBe('true');
    expect(document.querySelector('[data-slot="select-loading"]').textContent).toBe('Loading…');
    expect(live(el)).toBe('Loading…');
    el.loading = false;
    el.loadError = true;
    await settle(el);
    expect(document.querySelector('[data-slot="select-error"]').textContent).toContain('Could not load the options.');
    const onRetry = vi.fn();
    el.addEventListener('retry', onRetry);
    document.querySelector('[data-slot="select-error"] button').click();
    key(input, 'Enter');
    expect(onRetry).toHaveBeenCalledTimes(2);
    el.loadError = undefined;
    el.options = VENDORS;
    type(input, 'pt');
    await settle(el);
    expect(live(el)).toBe('2 results');
  });

  it('groups are role="group" named by their title', async () => {
    const groups = [
      { label: 'Lokal', options: VENDORS.slice(0, 2) },
      { label: 'Impor', options: [VENDORS[3]] },
    ];
    const el = await mount(`<eui-select options='${json(groups)}'></eui-select>`);
    el.querySelector('[data-slot="select"]').click();
    await settle(el);
    const g = [...document.querySelectorAll('[role="group"]')];
    expect(g.map((x) => document.getElementById(x.getAttribute('aria-labelledby')).textContent)).toEqual(['Lokal', 'Impor']);
    expect(g[0].querySelectorAll('[role="option"]').length).toBe(2);
    expect([...document.querySelectorAll('[role="option"]')].map((o) => o.id.split('-').at(-1))).toEqual(['0', '1', '2']);
  });

  it('Home / End and type-ahead without search', async () => {
    const el = await mount(`<eui-select options='${json(VENDORS)}'></eui-select>`);
    const combo = el.querySelector('[role="combobox"]');
    const at = () => document.getElementById(combo.getAttribute('aria-activedescendant'))?.textContent;
    key(combo, 'End');
    await settle(el);
    expect(at()).toBe('UD Delta Makmur');
    key(combo, 'Home');
    await settle(el);
    expect(at()).toBe('PT Alfa Jaya');
    key(combo, 'c');
    await settle(el);
    expect(at()).toBe('CV Beta Mandiri');
  });

  it('max-tag-count shows "+n" naming the rest', async () => {
    const el = await mount(`<eui-select mode="multiple" max-tag-count="1" value='["alfa","beta","delta"]' options='${json(VENDORS)}'></eui-select>`);
    expect(el.querySelectorAll('[data-slot="select-tag"]').length).toBe(1);
    const more = el.querySelector('[data-slot="select-more"]');
    expect(more.textContent).toContain('+2');
    expect(more.textContent).toContain('2 more: CV Beta Mandiri, UD Delta Makmur');
  });
});
