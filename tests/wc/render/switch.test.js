// <eui-switch>: focus kept while loading, waitUntil() save with roll back, disabled reason, names, small check.
import { describe, expect, it } from 'vitest';
import '@klaveriuzent/essential-ui-wc/switch.js';

const settle = async (el) => {
  for (let i = 0; i < 3; i++) {
    await el.updateComplete;
    await new Promise((r) => setTimeout(r, 0));
  }
  await el.updateComplete;
};

async function mount(html) {
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  document.body.append(wrap);
  const el = wrap.querySelector('eui-switch');
  await settle(el);
  return el;
}

const slot = (root, name) => root.querySelector(`[data-slot="${name}"]`);

describe('<eui-switch> a11y', () => {
  it('loading keeps focus: aria-disabled, clicks do nothing', async () => {
    const el = await mount('<eui-switch aria-label="Sinkron"></eui-switch>');
    const btn = el.firstElementChild;
    btn.focus();
    el.loading = true;
    await settle(el);
    expect(document.activeElement).toBe(btn);
    expect(btn.disabled).toBe(false);
    expect(btn.getAttribute('aria-disabled')).toBe('true');
    const seen = [];
    el.addEventListener('change', () => seen.push(1));
    btn.click();
    await settle(el);
    expect(seen).toEqual([]);
    expect(btn.getAttribute('aria-checked')).toBe('false');
  });

  it('waitUntil: busy until it settles, back to the old state when it rejects', async () => {
    const el = await mount('<eui-switch aria-label="Notifikasi"></eui-switch>');
    const btn = el.firstElementChild;
    let reject;
    el.addEventListener('change', (e) => e.detail.waitUntil(new Promise((_, r) => (reject = r))));
    btn.click();
    await settle(el);
    expect(btn.getAttribute('aria-checked')).toBe('true');
    expect(btn.getAttribute('aria-busy')).toBe('true');
    reject(new Error('offline'));
    await settle(el);
    expect(btn.getAttribute('aria-checked')).toBe('false');
    expect(btn.getAttribute('aria-busy')).toBeNull();
    const ids = (btn.getAttribute('aria-describedby') ?? '').split(' ');
    expect(ids.map((id) => document.getElementById(id)?.textContent)).toContain('Could not save, the switch is back to its previous state');
  });

  it('disabled-reason: focusable, aria-disabled, the reason is its description', async () => {
    const el = await mount('<eui-switch aria-label="Arsip" disabled disabled-reason="Hanya admin"></eui-switch>');
    const btn = el.firstElementChild;
    expect(btn.disabled).toBe(false);
    expect(btn.getAttribute('aria-disabled')).toBe('true');
    expect(document.getElementById(btn.getAttribute('aria-describedby')).textContent).toBe('Hanya admin');
    btn.click();
    await settle(el);
    expect(btn.getAttribute('aria-checked')).toBe('false');
  });

  it('with a name the text inside is hidden; small shows a check when on', async () => {
    const el = await mount('<eui-switch aria-label="Otomatis" checked size="small" checked-children="ON"></eui-switch>');
    expect(slot(el, 'switch-label').getAttribute('aria-hidden')).toBe('true');
    expect(slot(el, 'switch-thumb').querySelector('svg')).not.toBeNull();
    expect(el.firstElementChild.className).toContain('before:-inset-y-1');
    const plain = await mount('<eui-switch checked checked-children="ON"></eui-switch>');
    expect(slot(plain, 'switch-label').getAttribute('aria-hidden')).toBeNull();
  });
});
