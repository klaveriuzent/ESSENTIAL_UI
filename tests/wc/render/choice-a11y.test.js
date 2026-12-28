// <eui-checkbox> / <eui-radio> and their groups: status on the radio group, aria-describedby / aria-invalid
// on both groups (also from an <eui-form-item>), description / disabled-reason, the look fixes.
import { afterEach, describe, expect, it } from 'vitest';
import '@klaveriuzent/essential-ui-wc/checkbox.js';
import '@klaveriuzent/essential-ui-wc/radio.js';
import '@klaveriuzent/essential-ui-wc/form.js';

const settle = async () => {
  for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 0));
};

async function mount(html) {
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  document.body.append(wrap);
  await settle();
  return wrap.firstElementChild;
}

const describedText = (el) =>
  (el.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent)
    .join(' ');

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<eui-radio-group> status', () => {
  it('status="error" marks the group and every radio; aria-describedby reaches the group', async () => {
    const el = await mount(`<eui-radio-group status="error" aria-describedby="err" options='["a","b"]'></eui-radio-group>`);
    const group = el.querySelector('[role=radiogroup]');
    expect(group.getAttribute('aria-invalid')).toBe('true');
    expect(group.getAttribute('aria-describedby')).toBe('err');
    for (const i of el.querySelectorAll('input')) expect(i.getAttribute('aria-invalid')).toBe('true');
    el.removeAttribute('status');
    await settle();
    expect(group.hasAttribute('aria-invalid')).toBe(false);
    for (const i of el.querySelectorAll('input')) expect(i.hasAttribute('aria-invalid')).toBe(false);
  });

  it('a lone radio takes its own status', async () => {
    const el = await mount(`<eui-radio status="error">Alone</eui-radio>`);
    expect(el.querySelector('input').getAttribute('aria-invalid')).toBe('true');
  });
});

describe('groups inside an <eui-form-item>', () => {
  it('after a failed check: aria-invalid, the error text linked, aria-required on the radio group', async () => {
    const form = await mount(`<eui-form>
      <eui-form-item name="ship" label="Shipping" rules='[{"required":true,"message":"Pick one"}]'>
        <eui-radio-group options='["Pickup","Courier"]'></eui-radio-group>
      </eui-form-item>
      <eui-form-item name="docs" label="Documents" rules='[{"required":true,"message":"Check one"}]'>
        <eui-checkbox-group options='["Invoice","Receipt"]'></eui-checkbox-group>
      </eui-form-item>
    </eui-form>`);
    await form.validate().catch(() => {});
    await settle();
    const radios = form.querySelector('[role=radiogroup]');
    const boxes = form.querySelector('[role=group]');
    expect(radios.getAttribute('aria-invalid')).toBe('true');
    expect(radios.getAttribute('aria-required')).toBe('true');
    expect(describedText(radios)).toContain('Pick one');
    expect(boxes.getAttribute('aria-invalid')).toBe('true');
    expect(describedText(boxes)).toContain('Check one');
    for (const i of form.querySelectorAll('eui-radio-group input')) expect(i.getAttribute('aria-invalid')).toBe('true');
  });
});

describe('description and disabled-reason', () => {
  it('checkbox: linked, hidden from the name, the reason only while disabled', async () => {
    const el = await mount(`<eui-checkbox description="Daily summary" disabled-reason="Not verified">Email</eui-checkbox>`);
    const input = el.querySelector('input');
    expect(describedText(input)).toBe('Daily summary');
    const desc = document.getElementById(input.getAttribute('aria-describedby'));
    expect(desc.getAttribute('aria-hidden')).toBe('true');
    el.disabled = true;
    await settle();
    expect(describedText(input)).toBe('Daily summaryNot verified');
    expect(el.firstElementChild.className).not.toContain('opacity-50');
    el.removeAttribute('description');
    el.disabled = false;
    await settle();
    expect(input.hasAttribute('aria-describedby')).toBe(false);
    expect(el.firstElementChild.className).toContain('items-center');
  });

  it('options of both groups pass them on; the button look shows a tooltip', async () => {
    const cb = await mount(`<eui-checkbox-group options='[{"label":"SMS","value":"sms","disabled":true,"disabledReason":"No phone"}]'></eui-checkbox-group>`);
    expect(describedText(cb.querySelector('input'))).toBe('No phone');
    const rg = await mount(`<eui-radio-group option-type="button" options='[{"label":"Seg","value":"s","description":"Tip"}]'></eui-radio-group>`);
    const input = rg.querySelector('input');
    expect(describedText(input)).toBe('Tip');
    expect(input.closest('label').getAttribute('title')).toBe('Tip');
  });
});
