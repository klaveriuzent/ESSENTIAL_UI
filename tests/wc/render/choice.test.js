// <eui-checkbox> (+ group), <eui-radio> (+ button, group), <eui-switch> and <eui-input-number>.
import { afterEach, describe, expect, it } from 'vitest';
import '@klaveriuzent/essential-ui-wc/checkbox.js';
import '@klaveriuzent/essential-ui-wc/radio.js';
import '@klaveriuzent/essential-ui-wc/switch.js';
import '@klaveriuzent/essential-ui-wc/input-number.js';

const settle = async (el) => {
  for (let i = 0; i < 3; i++) {
    await el.updateComplete;
    await new Promise((r) => setTimeout(r, 0)); // mutation observers, members of a group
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
/** clicks a native checkbox / radio the way a browser does: new state, then a change event */
function click(input) {
  if (input.type === 'radio') input.checked = true;
  else input.checked = !input.checked;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}
const key = (el, k) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
function type(field, value) {
  field.value = value;
  field.dispatchEvent(new Event('input', { bubbles: true }));
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<eui-checkbox>', () => {
  it('renders a label with a native checkbox, its mark and the label text; id, name, value reach the input', async () => {
    const el = await mount('<eui-checkbox id="agree" name="agree" value="yes" required class="mb-2">I agree</eui-checkbox>');
    const root = el.firstElementChild;
    expect(root.localName).toBe('label');
    expect(root.getAttribute('data-slot')).toBe('checkbox');
    expect(root.className).toContain('inline-flex');
    expect(root.className).toContain('mb-2');
    const input = slot(el, 'checkbox-control');
    expect(input.type).toBe('checkbox');
    expect(input.name).toBe('agree');
    expect(input.value).toBe('yes');
    expect(input.required).toBe(true);
    expect(document.getElementById('agree')).toBe(input);
    expect(el.querySelectorAll('[data-slot="checkbox-indicator"]').length).toBe(2);
    expect(slot(el, 'checkbox-label').textContent).toBe('I agree');
  });

  it('toggles on change and fires change { checked, value }; a cancelled change keeps the state', async () => {
    const el = await mount('<eui-checkbox value="a">A</eui-checkbox>');
    const input = el.querySelector('input');
    const seen = [];
    el.addEventListener('change', (e) => seen.push(e.detail));
    click(input);
    await settle(el);
    expect(seen).toEqual([{ checked: true, value: 'a' }]);
    expect(el.checked).toBe(true);
    expect(input.checked).toBe(true);
    el.addEventListener('change', (e) => e.preventDefault());
    click(input);
    await settle(el);
    expect(el.checked).toBe(true);
    expect(input.checked).toBe(true);
  });

  it('checked / indeterminate / disabled / status props', async () => {
    const el = await mount('<eui-checkbox checked indeterminate disabled status="error">All</eui-checkbox>');
    const input = el.querySelector('input');
    expect(input.checked).toBe(true);
    expect(input.indeterminate).toBe(true);
    expect(input.disabled).toBe(true);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(el.firstElementChild.className).toContain('cursor-not-allowed');
    el.checked = false;
    el.indeterminate = false;
    await settle(el);
    expect(input.checked).toBe(false);
    expect(input.indeterminate).toBe(false);
  });

  it('a group renders its options, gives them its name and fires the values in the options order', async () => {
    const el = await mount(`<eui-checkbox-group name="items" options='["Chairs",{"label":"Toner","value":"toner"},{"label":"Paper","value":3,"disabled":true}]' value='["toner"]' aria-label="Items"></eui-checkbox-group>`);
    const root = el.firstElementChild;
    expect(root.getAttribute('role')).toBe('group');
    expect(root.getAttribute('data-slot')).toBe('checkbox-group');
    expect(root.getAttribute('aria-label')).toBe('Items');
    const inputs = [...el.querySelectorAll('input')];
    expect(inputs.map((i) => i.name)).toEqual(['items', 'items', 'items']);
    expect(inputs.map((i) => i.checked)).toEqual([false, true, false]);
    expect(inputs[2].disabled).toBe(true);
    const seen = [];
    el.addEventListener('change', (e) => seen.push(e.detail.value));
    click(inputs[0]);
    await settle(el);
    expect(seen).toEqual([['Chairs', 'toner']]);
    expect(inputs[0].checked).toBe(true);
    click(inputs[1]);
    await settle(el);
    expect(seen[1]).toEqual(['Chairs']);
  });

  it('a group takes slotted checkboxes and its item class; a cancelled change keeps the values', async () => {
    const el = await mount(`<eui-checkbox-group value='["b"]' class-names='{"item":"py-1"}'><eui-checkbox value="a">A</eui-checkbox><eui-checkbox value="b">B</eui-checkbox></eui-checkbox-group>`);
    const [a, b] = el.querySelectorAll('eui-checkbox');
    expect(a.querySelector('input').checked).toBe(false);
    expect(b.querySelector('input').checked).toBe(true);
    expect(a.firstElementChild.className).toContain('py-1');
    el.addEventListener('change', (e) => e.preventDefault());
    click(a.querySelector('input'));
    await settle(el);
    expect(a.querySelector('input').checked).toBe(false);
    expect(el.value).toEqual(['b']);
  });
});

describe('<eui-radio>', () => {
  it('a group: role radiogroup, one shared name, the chosen value, change { value } with the option value', async () => {
    const el = await mount(`<eui-radio-group options='[{"label":"Pickup","value":"pickup"},{"label":"Courier","value":2}]' value="pickup"></eui-radio-group>`);
    const root = el.firstElementChild;
    expect(root.getAttribute('role')).toBe('radiogroup');
    const inputs = [...el.querySelectorAll('input')];
    expect(inputs.every((i) => i.type === 'radio')).toBe(true);
    expect(new Set(inputs.map((i) => i.name)).size).toBe(1);
    expect(inputs[0].name).toMatch(/^eui-radio-/);
    expect(inputs.map((i) => i.checked)).toEqual([true, false]);
    expect(slot(el, 'radio-indicator')).not.toBeNull();
    const seen = [];
    el.addEventListener('change', (e) => seen.push(e.detail.value));
    click(inputs[1]);
    await settle(el);
    expect(seen).toEqual([2]);
    expect(inputs.map((i) => i.checked)).toEqual([false, true]);
  });

  it('button look: a track with segments, hidden inputs, solid chosen segment, size', async () => {
    const el = await mount(`<eui-radio-group option-type="button" button-style="solid" size="small" name="period" options='["Daily","Weekly"]' default-value="Weekly"></eui-radio-group>`);
    expect(el.firstElementChild.className).toContain('bg-page');
    const [daily, weekly] = el.querySelectorAll('eui-radio');
    expect(daily.querySelector('input').className).toContain('sr-only');
    expect(daily.querySelector('input').name).toBe('period');
    expect(weekly.firstElementChild.className).toContain('bg-primary');
    expect(weekly.firstElementChild.className).toContain('min-h-6');
    expect(daily.firstElementChild.className).not.toContain('bg-primary');
    expect(weekly.firstElementChild.textContent).toBe('Weekly');
  });

  it('lone radios: checked / default-checked, change { checked, value }, the others of the name uncheck', async () => {
    const wrap = document.createElement('div');
    const a = document.createElement('eui-radio');
    a.setAttribute('name', 'pay');
    a.setAttribute('value', 'cash');
    a.setAttribute('default-checked', '');
    const b = document.createElement('eui-radio');
    b.setAttribute('name', 'pay');
    b.setAttribute('value', 'card');
    wrap.append(a, b);
    document.body.append(wrap);
    await settle(a);
    await settle(b);
    expect(a.checked).toBe(true);
    const seen = [];
    b.addEventListener('change', (e) => seen.push(e.detail));
    click(b.querySelector('input'));
    await settle(b);
    await settle(a);
    expect(seen).toEqual([{ checked: true, value: 'card' }]);
    expect(b.checked).toBe(true);
    expect(a.checked).toBe(false);
  });

  it('a cancelled group change keeps the chosen radio; <eui-radio-button> inside a group works the same', async () => {
    const el = await mount(`<eui-radio-group value="a" option-type="button"><eui-radio-button value="a">A</eui-radio-button><eui-radio-button value="b">B</eui-radio-button></eui-radio-group>`);
    el.addEventListener('change', (e) => e.preventDefault());
    const [, b] = el.querySelectorAll('input');
    click(b);
    await settle(el);
    expect([...el.querySelectorAll('input')].map((i) => i.checked)).toEqual([true, false]);
    expect(el.value).toBe('a');
  });
});

describe('<eui-switch>', () => {
  it('a button with role switch; click toggles, change { checked }, aria-checked follows', async () => {
    const el = await mount('<eui-switch aria-label="Email notifications" id="notify"></eui-switch>');
    const btn = el.firstElementChild;
    expect(btn.localName).toBe('button');
    expect(btn.getAttribute('role')).toBe('switch');
    expect(btn.getAttribute('aria-checked')).toBe('false');
    expect(btn.getAttribute('aria-label')).toBe('Email notifications');
    expect(document.getElementById('notify')).toBe(btn);
    expect(btn.className).toContain('h-6');
    const seen = [];
    el.addEventListener('change', (e) => seen.push(e.detail.checked));
    btn.click();
    await settle(el);
    expect(seen).toEqual([true]);
    expect(btn.getAttribute('aria-checked')).toBe('true');
    expect(btn.className).toContain('bg-primary');
    expect(slot(el, 'switch-thumb').querySelector('svg')).not.toBeNull();
  });

  it('cancelled change keeps the state; loading disables it; small size; texts inside', async () => {
    const el = await mount('<eui-switch checked size="small" checked-children="On" un-checked-children="Off"></eui-switch>');
    const btn = el.firstElementChild;
    expect(btn.className).toContain('h-4');
    expect(slot(el, 'switch-label').textContent).toBe('On');
    el.addEventListener('change', (e) => e.preventDefault());
    btn.click();
    await settle(el);
    expect(el.checked).toBe(true);
    el.loading = true;
    await settle(el);
    // loading keeps focus: aria-disabled, not the native disabled
    expect(btn.disabled).toBe(false);
    expect(btn.getAttribute('aria-disabled')).toBe('true');
    expect(btn.getAttribute('aria-busy')).toBe('true');
  });

  it('segmented: both sides with the locale texts, the current one filled', async () => {
    const el = await mount(`<eui-switch variant="segmented" locale='{"on":"Aktif","off":"Mati"}'></eui-switch>`);
    const sides = el.querySelectorAll('[data-slot="switch-option"]');
    expect([...sides].map((s) => s.textContent)).toEqual(['Mati', 'Aktif']);
    expect(sides[0].className).toContain('bg-primary');
    el.checked = true;
    await settle(el);
    expect(sides[1].className).toContain('bg-primary');
  });

  it('segmented: once the sides are laid out, a primary fill slides to the current side', async () => {
    // the test DOM does not lay out: give each side a width and a place
    const w = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
    const l = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetLeft');
    const box = (el) => (el.getAttribute('data-slot') === 'switch-option' ? [...el.parentNode.querySelectorAll('[data-slot="switch-option"]')].indexOf(el) : -1);
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get() { return box(this) >= 0 ? 30 : 0; } });
    Object.defineProperty(HTMLElement.prototype, 'offsetLeft', { configurable: true, get() { return box(this) >= 0 ? 2 + box(this) * 30 : 0; } });
    try {
      const el = await mount('<eui-switch variant="segmented" checked-children="EN" un-checked-children="ID"></eui-switch>');
      const thumb = slot(el, 'switch-thumb');
      expect(thumb.className).toContain('transition-[left,width]');
      expect(thumb.style.left).toBe('2px');
      const sides = el.querySelectorAll('[data-slot="switch-option"]');
      // the fill is the thumb's, not the side's
      // the side takes the fill over once the thumb has arrived (its background waits 200 ms)
      expect(sides[0].className).toContain('background-color_0s_200ms');
      el.firstElementChild.click();
      await settle(el);
      expect(slot(el, 'switch-thumb')).toBe(thumb);
      expect(thumb.style.left).toBe('32px');
      expect(thumb.style.width).toBe('30px');
    } finally {
      Object.defineProperty(HTMLElement.prototype, 'offsetWidth', w);
      Object.defineProperty(HTMLElement.prototype, 'offsetLeft', l);
    }
  });

  it('radio group, button look: the chosen background slides between segments once laid out', async () => {
    const w = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
    const l = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetLeft');
    const index = (el) => (el.getAttribute('data-slot') === 'radio' ? [...el.closest('[role="radiogroup"]').querySelectorAll('[data-slot="radio"]')].indexOf(el) : -1);
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get() { return index(this) >= 0 ? 50 : 0; } });
    Object.defineProperty(HTMLElement.prototype, 'offsetLeft', { configurable: true, get() { return index(this) >= 0 ? 2 + index(this) * 52 : 0; } });
    try {
      const el = await mount(`<eui-radio-group option-type="button" button-style="solid" options='["small","middle","large"]' value="small"></eui-radio-group>`);
      const thumb = slot(el, 'radio-group-thumb');
      expect(thumb.className).toContain('bg-primary');
      expect(thumb.style.left).toBe('2px');
      expect(el.querySelectorAll('[data-slot="radio"]')[0].className).toContain('background-color_0s_200ms');
      el.querySelectorAll('input[type="radio"]')[2].click();
      await settle(el);
      expect(slot(el, 'radio-group-thumb')).toBe(thumb);
      expect(thumb.style.left).toBe('106px');
    } finally {
      Object.defineProperty(HTMLElement.prototype, 'offsetWidth', w);
      Object.defineProperty(HTMLElement.prototype, 'offsetLeft', l);
    }
  });

  it('with name, a hidden input posts the value while on', async () => {
    const form = document.createElement('form');
    form.innerHTML = '<eui-switch name="notify" default-checked></eui-switch>';
    document.body.append(form);
    const el = form.firstElementChild;
    await settle(el);
    expect(new FormData(form).get('notify')).toBe('true');
    el.firstElementChild.click();
    await settle(el);
    expect(new FormData(form).get('notify')).toBe(null);
  });
});

describe('<eui-input-number>', () => {
  it('renders the box with − / + around a spinbutton input; name, value and aria reach the input', async () => {
    const el = await mount('<eui-input-number id="qty" name="qty" value="5" min="1" max="10" placeholder="Qty"></eui-input-number>');
    const root = el.firstElementChild;
    expect(root.getAttribute('data-slot')).toBe('input-number');
    const box = slot(el, 'input-number-box');
    expect(box.className).toContain('h-8');
    const input = slot(el, 'input-number-input');
    expect(input.getAttribute('role')).toBe('spinbutton');
    expect(input.name).toBe('qty');
    expect(input.value).toBe('5');
    expect(input.getAttribute('aria-valuemin')).toBe('1');
    expect(input.getAttribute('aria-valuemax')).toBe('10');
    expect(input.getAttribute('aria-valuenow')).toBe('5');
    expect(document.getElementById('qty')).toBe(input);
    expect(slot(el, 'input-number-decrease').getAttribute('aria-label')).toBe('Decrease');
    expect(slot(el, 'input-number-increase').getAttribute('aria-label')).toBe('Increase');
    expect(box.firstElementChild).toBe(slot(el, 'input-number-decrease'));
  });

  it('ArrowUp / ArrowDown and the buttons step, clamped to min / max, with precision', async () => {
    const el = await mount('<eui-input-number value="9.5" max="10" step="0.25" precision="2"></eui-input-number>');
    const input = el.querySelector('input');
    expect(input.value).toBe('9.50');
    const seen = [];
    el.addEventListener('change', (e) => seen.push(e.detail.value));
    key(input, 'ArrowUp');
    await settle(el);
    expect(input.value).toBe('9.75');
    slot(el, 'input-number-increase').click();
    slot(el, 'input-number-increase').click();
    await settle(el);
    expect(input.value).toBe('10.00');
    expect(seen).toEqual([9.75, 10]);
    expect(slot(el, 'input-number-increase').disabled).toBe(true);
    key(input, 'ArrowDown');
    await settle(el);
    expect(el.value).toBe(9.75);
  });

  it('typing: numbers in range are taken, other characters are refused, blur clamps; empty gives null', async () => {
    const el = await mount('<eui-input-number min="0" max="100"></eui-input-number>');
    const input = el.querySelector('input');
    const seen = [];
    el.addEventListener('change', (e) => seen.push(e.detail.value));
    type(input, '12');
    type(input, '12a');
    expect(input.value).toBe('12');
    type(input, '2,5');
    type(input, '250');
    input.dispatchEvent(new Event('blur'));
    await settle(el);
    expect(input.value).toBe('100');
    type(input, '');
    await settle(el);
    expect(seen).toEqual([12, 2.5, 100, null]);
  });

  it('stacked controls, addons, prefix, controls off, disabled', async () => {
    const el = await mount('<eui-input-number controls-layout="stacked" addon-before="Rp" addon-after=",00" prefix="$" size="large" status="error"></eui-input-number>');
    expect(el.firstElementChild.localName).toBe('div');
    expect(slot(el, 'input-number-addon-before').textContent).toBe('Rp');
    expect(slot(el, 'input-number-addon-after').textContent).toBe(',00');
    expect(slot(el, 'input-number-prefix').textContent).toBe('$');
    expect(slot(el, 'input-number-controls').querySelectorAll('button').length).toBe(2);
    expect(slot(el, 'input-number-box').className).toContain('h-10');
    expect(el.querySelector('input').getAttribute('aria-invalid')).toBe('true');
    el.controls = false;
    await settle(el);
    expect(slot(el, 'input-number-controls')).toBeNull();
    el.controls = true;
    el.disabled = true;
    await settle(el);
    expect(el.querySelector('input').disabled).toBe(true);
    expect(slot(el, 'input-number-controls')).toBeNull();
  });

  it('a new value from outside replaces the number', async () => {
    const el = await mount('<eui-input-number value="3"></eui-input-number>');
    el.setAttribute('value', '7');
    await settle(el);
    expect(el.querySelector('input').value).toBe('7');
    el.value = null;
    await settle(el);
    expect(el.querySelector('input').value).toBe('');
    expect(el.value).toBe(null);
  });
});
