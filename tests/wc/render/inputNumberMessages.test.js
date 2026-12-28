// <eui-input-number>: out-of-range message, locale separators, paste, keyboard and stacked buttons
// (the same behaviour as the React InputNumber).
import { afterEach, describe, expect, it } from 'vitest';
import { configure } from '@klaveriuzent/essential-ui-wc';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';
import '@klaveriuzent/essential-ui-wc/input-number.js';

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
  const el = wrap.firstElementChild;
  await settle(el);
  return el;
}

const slot = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const key = (el, k) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
function type(field, value) {
  field.value = value;
  field.dispatchEvent(new Event('input', { bubbles: true }));
}
function paste(field, text) {
  const e = new Event('paste', { bubbles: true, cancelable: true });
  e.clipboardData = { getData: () => text };
  field.dispatchEvent(e);
  return e;
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<eui-input-number> messages', () => {
  it('over max: aria-invalid and "Maximum 100" at once; blur changes it to 100 with a notice', async () => {
    const el = await mount('<eui-input-number min="0" max="100" value="5" aria-describedby="hint"></eui-input-number>');
    const input = el.querySelector('input');
    const seen = [];
    el.addEventListener('change', (e) => seen.push(e.detail.value));
    input.dispatchEvent(new Event('focus'));
    type(input, '150');
    await settle(el);
    const msg = slot(el, 'input-number-message');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(msg.getAttribute('role')).toBe('status');
    expect(msg.textContent).toBe('Maximum 100');
    expect(input.getAttribute('aria-describedby')).toBe(`hint ${msg.id}`);
    expect(seen).toEqual([]);
    input.dispatchEvent(new Event('blur'));
    await settle(el);
    expect(seen).toEqual([100]);
    expect(input.value).toBe('100');
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(msg.textContent).toBe('Changed to 100 (the maximum)');
    input.dispatchEvent(new Event('focus'));
    await settle(el);
    expect(msg.textContent).toBe('');
    expect(input.getAttribute('aria-describedby')).toBe('hint');
  });

  it('paste: "Rp 1.250.000" is cleaned; text without a number shows a message', async () => {
    const el = await mount('<eui-input-number format="thousands"></eui-input-number>');
    const input = el.querySelector('input');
    input.dispatchEvent(new Event('focus'));
    const e = paste(input, 'Rp 1.250.000');
    expect(e.defaultPrevented).toBe(true);
    expect(el.value).toBe(1250000);
    paste(input, 'kosong');
    await settle(el);
    expect(slot(el, 'input-number-message').textContent).toBe('The pasted text has no number');
    expect(el.value).toBe(1250000);
  });

  it('unreadable text keeps the last number on blur, with a message', async () => {
    const el = await mount('<eui-input-number value="7"></eui-input-number>');
    const input = el.querySelector('input');
    input.dispatchEvent(new Event('focus'));
    type(input, '1.2.3');
    input.dispatchEvent(new Event('blur'));
    await settle(el);
    expect(el.value).toBe(7);
    expect(input.value).toBe('7');
    expect(slot(el, 'input-number-message').textContent).toBe('Not a valid number; the last value is kept');
  });

  it('keyboard: PageUp / PageDown, Home / End, Escape undoes the typing', async () => {
    const el = await mount('<eui-input-number min="0" max="100" value="50"></eui-input-number>');
    const input = el.querySelector('input');
    input.dispatchEvent(new Event('focus'));
    key(input, 'PageUp');
    await settle(el);
    expect(el.value).toBe(60);
    key(input, 'PageDown');
    key(input, 'End');
    await settle(el);
    expect(el.value).toBe(100);
    key(input, 'Home');
    await settle(el);
    expect(el.value).toBe(0);
    type(input, '42');
    type(input, '420');
    await settle(el);
    const outer = [];
    const onKey = (e) => outer.push(e.key);
    document.addEventListener('keydown', onKey);
    key(input, 'Escape');
    await settle(el);
    expect(input.value).toBe('42');
    expect(outer).toEqual([]);
    key(input, 'Escape');
    expect(outer).toEqual(['Escape']);
    document.removeEventListener('keydown', onKey);
  });

  it('stacked buttons: always shown and disabled at the bounds', async () => {
    const el = await mount('<eui-input-number controls-layout="stacked" min="0" max="2" value="2"></eui-input-number>');
    expect(slot(el, 'input-number-controls').className).not.toContain('opacity-0');
    expect(slot(el, 'input-number-increase').disabled).toBe(true);
    expect(slot(el, 'input-number-decrease').disabled).toBe(false);
    el.readOnly = true;
    await settle(el);
    expect(slot(el, 'input-number-decrease').disabled).toBe(true);
  });

  it('id_ID: "1.000" is 1000, "2,5" shows with a comma, the message speaks Indonesian; a form posts "2.5"', async () => {
    // configure() cannot be undone, so this test runs last in the file
    configure({ locale: idID });
    const form = document.createElement('form');
    document.body.append(form);
    const wrap = document.createElement('div');
    wrap.innerHTML = '<eui-input-number name="n" max="5000"></eui-input-number>';
    form.append(wrap);
    const el = wrap.firstElementChild;
    await settle(el);
    const input = el.querySelector('input:not([type="hidden"])');
    input.dispatchEvent(new Event('focus'));
    type(input, '1.000');
    expect(el.value).toBe(1000);
    type(input, '6.000');
    await settle(el);
    expect(slot(el, 'input-number-message').textContent).toBe('Maksimal 5000');
    type(input, '2,5');
    input.dispatchEvent(new Event('blur'));
    await settle(el);
    expect(el.value).toBe(2.5);
    expect(input.value).toBe('2,5');
    expect(input.getAttribute('aria-valuetext')).toBe('2,5');
    expect(new FormData(form).get('n')).toBe('2.5');
  });
});
