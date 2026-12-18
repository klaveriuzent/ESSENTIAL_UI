// Edge cases found in a bug hunt: form reset, attributes after user changes, late upgrade, re-connect.
import { afterEach, describe, expect, it } from 'vitest';
import { EuiConfigProvider } from '@klaveriuzent/essential-ui-wc/config-provider.js';
import '@klaveriuzent/essential-ui-wc/date-picker.js';
import '@klaveriuzent/essential-ui-wc/range-picker.js';
import '@klaveriuzent/essential-ui-wc/tag.js';
import '@klaveriuzent/essential-ui-wc/button.js';
import '@klaveriuzent/essential-ui-wc/input.js';
import '@klaveriuzent/essential-ui-wc/select.js';

const settle = async (el) => {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0)); // mutation observers, the reset follow-up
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

afterEach(() => {
  document.body.innerHTML = '';
});

describe('form reset', () => {
  it('<eui-date-picker> goes back to its starting value, field and posted value alike', async () => {
    const form = document.createElement('form');
    form.innerHTML = '<eui-date-picker name="due" default-value="2026-03-15"></eui-date-picker>';
    document.body.append(form);
    const el = form.firstElementChild;
    await settle(el);
    el.value = '2026-04-01';
    await settle(el);
    expect(new FormData(form).get('due')).toBe('2026-04-01');
    form.reset();
    await settle(el);
    expect(el.value).toBeUndefined(); // back to default-value
    expect(el.querySelector('input[role="combobox"]').value).toBe('2026-03-15');
    expect(new FormData(form).get('due')).toBe('2026-03-15');
  });

  it('<eui-date-picker> picked by the user, then reset: empty again', async () => {
    const form = document.createElement('form');
    form.innerHTML = '<eui-date-picker name="due"></eui-date-picker>';
    document.body.append(form);
    const el = form.firstElementChild;
    await settle(el);
    el._change('2026-04-01');
    await settle(el);
    form.reset();
    await settle(el);
    expect(el.value ?? null).toBe(null);
    expect(new FormData(form).get('due')).toBe('');
  });

  it('<eui-range-picker> goes back to its starting value', async () => {
    const form = document.createElement('form');
    form.innerHTML = `<eui-range-picker name="period" default-value='["2026-01-01","2026-01-31"]'></eui-range-picker>`;
    document.body.append(form);
    const el = form.firstElementChild;
    await settle(el);
    el._change(['2026-02-01', '2026-02-28']);
    await settle(el);
    expect(new FormData(form).getAll('period')).toEqual(['2026-02-01', '2026-02-28']);
    form.reset();
    await settle(el);
    expect(new FormData(form).getAll('period')).toEqual(['2026-01-01', '2026-01-31']);
    expect([...el.querySelectorAll('input[role="combobox"]')].map((i) => i.value)).toEqual(['2026-01-01', '2026-01-31']);
  });
});

describe('<eui-checkable-tag>', () => {
  it('follows the checked attribute again after a click (Blazor / server-driven state)', async () => {
    const el = await mount('<eui-checkable-tag>Urgent</eui-checkable-tag>');
    const root = el.querySelector('[data-slot="tag-checkable"]');
    root.click();
    await settle(el);
    expect(root.getAttribute('aria-checked')).toBe('true');
    // the app takes the change over, then clears it
    el.setAttribute('checked', '');
    await settle(el);
    el.removeAttribute('checked');
    await settle(el);
    expect(root.getAttribute('aria-checked')).toBe('false');
  });
});

describe('<eui-config-provider>', () => {
  it('keeps the app inline style when it sets its theme variables', async () => {
    const el = await mount('<eui-config-provider style="display: block; margin-top: 4px" theme=\'{"primary":"#7c3aed"}\'><span>x</span></eui-config-provider>');
    expect(el.style.getPropertyValue('--color-primary')).toBe('#7c3aed');
    expect(el.style.display).toBe('block');
    el.removeAttribute('theme');
    await settle(el);
    expect(el.style.getPropertyValue('--color-primary')).toBe('');
    expect(el.style.marginTop).toBe('4px');
  });

  it('a theme property set before the element was defined still applies', async () => {
    class LateProvider extends EuiConfigProvider {}
    const el = document.createElement('eui-late-provider');
    el.theme = { primary: '#16a34a' };
    document.body.append(el);
    customElements.define('eui-late-provider', LateProvider);
    expect(el.style.getPropertyValue('--color-primary')).toBe('#16a34a');
    expect(el.theme).toEqual({ primary: '#16a34a' });
  });
});

describe('input method (IME) composition', () => {
  const composingEnter = () => new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true });

  it('<eui-input-search>: the Enter that confirms a composed word fires neither press-enter nor search', async () => {
    const el = await mount('<eui-input-search></eui-input-search>');
    const fired = [];
    el.addEventListener('press-enter', () => fired.push('press-enter'));
    el.addEventListener('search', () => fired.push('search'));
    el.querySelector('input').dispatchEvent(composingEnter());
    expect(fired).toEqual([]);
    el.querySelector('input').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(fired).toEqual(['press-enter', 'search']);
  });

  it('<eui-select show-search>: the composing Enter does not pick the active option', async () => {
    const el = await mount(`<eui-select show-search options='[{"value":"a","label":"Alfa"},{"value":"b","label":"Beta"}]'></eui-select>`);
    const input = el.querySelector('input');
    input.focus();
    await settle(el);
    const changes = [];
    el.addEventListener('change', (e) => changes.push(e.detail.value));
    input.dispatchEvent(composingEnter());
    await settle(el);
    expect(changes).toEqual([]);
    expect(el.value).toBeUndefined();
  });
});
