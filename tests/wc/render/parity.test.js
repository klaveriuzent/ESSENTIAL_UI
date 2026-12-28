// Options that bring the elements level with the React components: the number format of
// <eui-input-number>, slot content of <eui-switch>, status of <eui-checkbox-group>, and the texts and
// item count template of <eui-pagination>.
import { afterEach, describe, expect, it } from 'vitest';
import { configure } from '@klaveriuzent/essential-ui-wc';
import '@klaveriuzent/essential-ui-wc/checkbox.js';
import '@klaveriuzent/essential-ui-wc/switch.js';
import '@klaveriuzent/essential-ui-wc/input-number.js';
import '@klaveriuzent/essential-ui-wc/pagination.js';

const settle = async (el) => {
  for (let i = 0; i < 3; i++) {
    await el.updateComplete;
    await new Promise((r) => setTimeout(r, 0));
  }
  await el.updateComplete;
};

async function mount(html, parent = document.body) {
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  parent.append(wrap);
  const el = wrap.firstElementChild;
  await settle(el);
  return el;
}

const slot = (root, name) => root.querySelector(`[data-slot="${name}"]`);
function type(field, value) {
  field.value = value;
  field.dispatchEvent(new Event('input', { bubbles: true }));
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<eui-input-number> format', () => {
  it('format="thousands": grouped while not focused, the plain number while typing', async () => {
    const el = await mount('<eui-input-number format="thousands" value="1250000.5"></eui-input-number>');
    const input = el.querySelector('input');
    expect(input.value).toBe('1.250.000,5');
    input.dispatchEvent(new Event('focus'));
    expect(input.value).toBe('1250000,5');
    const seen = [];
    el.addEventListener('change', (e) => seen.push(e.detail.value));
    type(input, '9876543.2');
    // the typed text stays as typed ("1.000" may be digit groups); a lone "." with 1 decimal is read as the decimal
    expect(input.value).toBe('9876543.2');
    input.dispatchEvent(new Event('blur'));
    await settle(el);
    expect(input.value).toBe('9.876.543,2');
    expect(seen).toEqual([9876543.2]);
    expect(el.value).toBe(9876543.2);
  });

  it('separators from attributes and from the locale; precision pads the decimals', async () => {
    const el = await mount('<eui-input-number format="thousands" group-separator="," decimal-separator="." precision="2" value="1234567"></eui-input-number>');
    expect(el.querySelector('input').value).toBe('1,234,567.00');
    configure({ locale: { global: { groupSeparator: ' ', decimalSeparator: ',' } } });
    try {
      const el2 = await mount('<eui-input-number format="thousands" value="-45000"></eui-input-number>');
      expect(el2.querySelector('input').value).toBe('-45 000');
    } finally {
      configure({ locale: { global: { groupSeparator: '.', decimalSeparator: ',' } } });
    }
  });

  it('formatter / parser properties: any text typed, read back by the parser', async () => {
    const el = await mount('<eui-input-number value="12"></eui-input-number>');
    el.formatter = (t) => (t ? `${t} pcs` : '');
    el.parser = (t) => t.replace(/[^\d]/g, '');
    await settle(el);
    const input = el.querySelector('input');
    expect(input.value).toBe('12 pcs');
    input.dispatchEvent(new Event('focus'));
    expect(input.value).toBe('12');
    type(input, '30 pcs');
    expect(el.value).toBe(30);
    input.dispatchEvent(new Event('blur'));
    await settle(el);
    expect(input.value).toBe('30 pcs');
  });

  it('with a format and name, a form post sends the plain number', async () => {
    const form = document.createElement('form');
    document.body.append(form);
    const el = await mount('<eui-input-number name="amount" format="thousands" value="1500000"></eui-input-number>', form);
    expect(el.querySelector('input:not([type="hidden"])').name).toBe('');
    expect(new FormData(form).get('amount')).toBe('1500000');
  });
});

describe('<eui-switch> slots', () => {
  it('slot="checked" / slot="unchecked" content replaces the texts (pill and segmented)', async () => {
    const el = await mount('<eui-switch checked-children="On" un-checked-children="Off"><b slot="checked">Y</b><i slot="unchecked">N</i></eui-switch>');
    const label = slot(el, 'switch-label');
    expect(label.textContent).toBe('N');
    expect(label.querySelector('i')).not.toBeNull();
    el.checked = true;
    await settle(el);
    expect(label.textContent).toBe('Y');
    expect(label.querySelector('i')).toBeNull();
    el.checked = false;
    await settle(el);
    expect(label.querySelector('i')).not.toBeNull();
    expect(label.querySelector('b')).toBeNull();
    el.variant = 'segmented';
    await settle(el);
    const sides = el.querySelectorAll('[data-slot="switch-option"]');
    expect(sides[0].querySelector('i')).not.toBeNull();
    expect(sides[1].querySelector('b')).not.toBeNull();
  });

  it('without slot content the texts stay', async () => {
    const el = await mount('<eui-switch checked checked-children="On"></eui-switch>');
    expect(slot(el, 'switch-label').textContent).toBe('On');
  });
});

describe('<eui-checkbox-group> status', () => {
  it('status="error" marks every checkbox aria-invalid', async () => {
    const el = await mount(`<eui-checkbox-group status="error" options='["A","B"]'><eui-checkbox value="C">C</eui-checkbox></eui-checkbox-group>`);
    const inputs = [...el.querySelectorAll('input')];
    expect(inputs.length).toBe(3);
    expect(inputs.every((i) => i.getAttribute('aria-invalid') === 'true')).toBe(true);
    el.status = '';
    await settle(el);
    await settle(el.querySelector('eui-checkbox'));
    expect(inputs.some((i) => i.hasAttribute('aria-invalid'))).toBe(false);
  });
});

describe('<eui-pagination> texts', () => {
  it('the nav name comes from the locale', async () => {
    const el = await mount(`<eui-pagination total="50"></eui-pagination>`);
    expect(el.querySelector('nav').getAttribute('aria-label')).toBe('Pagination');
    el.locale = { ariaLabel: 'Navigasi halaman' };
    await settle(el);
    expect(el.querySelector('nav').getAttribute('aria-label')).toBe('Navigasi halaman');
  });

  it('show-total template: {from}, {to} and {total} filled in, following the page', async () => {
    const el = await mount('<eui-pagination total="45" show-total="{from}-{to} of {total} items"></eui-pagination>');
    expect(slot(el, 'pagination-total').textContent).toBe('1-10 of 45 items');
    el.current = 5;
    await settle(el);
    expect(slot(el, 'pagination-total').textContent).toBe('41-45 of 45 items');
  });
});
