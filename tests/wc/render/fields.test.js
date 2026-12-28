// <eui-input> (+ password, search), <eui-textarea> and <eui-select>.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { configure } from '@klaveriuzent/essential-ui-wc';
import '@klaveriuzent/essential-ui-wc/input.js';
import '@klaveriuzent/essential-ui-wc/textarea.js';
import '@klaveriuzent/essential-ui-wc/select.js';
import '@klaveriuzent/essential-ui-wc/config-provider.js';

const settle = async (el) => {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0)); // mutation observers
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

/** types into a native field the way a browser does: new value, then an input event */
function type(field, value) {
  field.value = value;
  field.dispatchEvent(new Event('input', { bubbles: true }));
}

const key = (el, k) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

const VENDORS = [
  { value: 'alfa', label: 'PT Alfa Jaya' },
  { value: 'beta', label: 'CV Beta Mandiri' },
  { value: 'gama', label: 'PT Gama Sentosa', disabled: true },
  { value: 'delta', label: 'UD Delta Makmur' },
];
const json = (v) => JSON.stringify(v).replace(/'/g, '&#39;');

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<eui-input>', () => {
  it('renders the box as the root with a native input inside, like React without addons', async () => {
    const el = await mount('<eui-input name="vendor" placeholder="Vendor name" maxlength="40" required></eui-input>');
    const box = el.firstElementChild;
    expect(box.getAttribute('data-slot')).toBe('input');
    expect(box.className).toContain('h-8');
    expect(box.className).toContain('rounded-md');
    const input = box.querySelector('input');
    expect(input.getAttribute('data-slot')).toBe('input-input');
    expect(input.name).toBe('vendor');
    expect(input.placeholder).toBe('Vendor name');
    expect(input.maxLength).toBe(40);
    expect(input.required).toBe(true);
    expect(input.type).toBe('text');
  });

  it('mirrors the host class, takes size / status / variant, and id moves to the inner input', async () => {
    const el = await mount('<eui-input id="po" class="mb-2" size="large" status="error" variant="filled"></eui-input>');
    const box = slot(el, 'input');
    expect(box.className).toContain('mb-2');
    expect(box.className).toContain('h-10');
    expect(box.className).toContain('bg-danger/10');
    expect(el.hasAttribute('id')).toBe(false);
    expect(document.getElementById('po')).toBe(el.querySelector('input'));
    expect(el.querySelector('input').getAttribute('aria-invalid')).toBe('true');
    el.classList.add('mt-1');
    await settle(el);
    expect(box.className).toContain('mt-1');
  });

  it('addons as attributes wrap the box in a group; slotted elements win over the text', async () => {
    const el = await mount('<eui-input addon-before="https://" addon-after=".co.id" prefix="Rp"></eui-input>');
    const root = el.firstElementChild;
    expect(root.localName).toBe('div');
    expect(root.getAttribute('data-slot')).toBe('input');
    expect(slot(el, 'input-box').className).toContain('rounded-none');
    expect(slot(el, 'input-addon-before').textContent).toBe('https://');
    expect(slot(el, 'input-addon-after').textContent).toBe('.co.id');
    expect(slot(el, 'input-prefix').textContent).toBe('Rp');
    const el2 = await mount('<eui-input prefix="x"><b slot="prefix" id="mine">$</b><i slot="suffix">kg</i></eui-input>');
    expect(slot(el2, 'input-prefix').textContent).toBe('$');
    expect(slot(el2, 'input-suffix').textContent).toBe('kg');
    expect(slot(el2, 'input').localName).toBe('span');
  });

  it('framework-style insertBefore with a slotted anchor keeps the order inside the slot', async () => {
    const el = await mount('<eui-input><span slot="suffix">A</span><!--a--></eui-input>');
    const anchor = [...el.childNodes, ...el.querySelectorAll('*')].flatMap((n) => [...n.childNodes]).find((n) => n.nodeType === 8);
    const b = document.createElement('span');
    b.setAttribute('slot', 'suffix');
    b.textContent = 'B';
    el.insertBefore(b, anchor ?? null);
    await settle(el);
    expect(slot(el, 'input-suffix').textContent).toBe('AB');
  });

  it('typing fires input with the value; commit fires change; native events stay inside', async () => {
    const el = await mount('<eui-input></eui-input>');
    const onInput = vi.fn();
    const onChange = vi.fn();
    el.addEventListener('input', onInput);
    el.addEventListener('change', onChange);
    const input = el.querySelector('input');
    type(input, 'toner');
    expect(onInput).toHaveBeenCalledTimes(1);
    expect(onInput.mock.calls[0][0]).toBeInstanceOf(CustomEvent);
    expect(onInput.mock.calls[0][0].detail).toEqual({ value: 'toner' });
    expect(el.value).toBe('toner');
    input.dispatchEvent(new Event('change', { bubbles: true }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].detail).toEqual({ value: 'toner' });
  });

  it('value attribute and property, default-value, and press-enter', async () => {
    const el = await mount('<eui-input default-value="A"></eui-input>');
    const input = el.querySelector('input');
    expect(input.value).toBe('A');
    el.value = 'B';
    await settle(el);
    expect(input.value).toBe('B');
    el.setAttribute('value', 'C');
    await settle(el);
    expect(el.value).toBe('B'); // a property wins over the attribute
    const el2 = await mount('<eui-input value="X"></eui-input>');
    type(el2.querySelector('input'), 'XY');
    await settle(el2);
    expect(el2.value).toBe('XY');
    el2.setAttribute('value', 'Z');
    await settle(el2);
    expect(el2.querySelector('input').value).toBe('Z');
    const onEnter = vi.fn();
    el2.addEventListener('press-enter', onEnter);
    key(el2.querySelector('input'), 'Enter');
    expect(onEnter.mock.calls[0][0].detail).toEqual({ value: 'Z' });
  });

  it('allow-clear and show-count follow the text', async () => {
    const el = await mount('<eui-input allow-clear show-count maxlength="10" value="abc"></eui-input>');
    expect(slot(el, 'input-count').textContent).toBe('3 / 10');
    const clear = slot(el, 'input-clear');
    expect(clear.getAttribute('aria-label')).toBe('Clear');
    const onInput = vi.fn();
    const onChange = vi.fn();
    el.addEventListener('input', onInput);
    el.addEventListener('change', onChange);
    clear.click();
    await settle(el);
    expect(el.querySelector('input').value).toBe('');
    expect(onInput.mock.calls[0][0].detail).toEqual({ value: '' });
    expect(onChange.mock.calls[0][0].detail).toEqual({ value: '' });
    expect(slot(el, 'input-clear')).toBeNull();
    expect(slot(el, 'input-count').textContent).toBe('0 / 10');
  });

  it('posts natively with a form and native validation sees required', async () => {
    const form = document.createElement('form');
    form.innerHTML = '<eui-input name="vendor" value="PT Alfa Jaya"></eui-input><eui-input name="note" required></eui-input>';
    document.body.append(form);
    const [a, b] = form.querySelectorAll('eui-input');
    await settle(a);
    await settle(b);
    expect(new FormData(form).get('vendor')).toBe('PT Alfa Jaya');
    expect(form.checkValidity()).toBe(false);
    b.value = 'ok';
    await settle(b);
    expect(form.checkValidity()).toBe(true);
    type(a.querySelector('input'), 'CV Beta Mandiri');
    expect(new FormData(form).get('vendor')).toBe('CV Beta Mandiri');
  });

  it('classNames / styles per part from a JSON attribute and presets from configure()', async () => {
    configure({ components: { Input: { size: 'small', classNames: { input: 'font-mono' } } } });
    const el = await mount(`<eui-input class-names='{"input":"tracking-wide"}'></eui-input>`);
    const input = el.querySelector('input');
    expect(input.className).toContain('tracking-wide');
    expect(input.className).toContain('font-mono');
    expect(slot(el, 'input').className).toContain('h-6');
    configure({ components: { Input: { size: 'middle', classNames: {} } } });
  });

  it('<eui-config-provider> presets apply inside it', async () => {
    const wrap = document.createElement('div');
    wrap.innerHTML = `<eui-config-provider components='{"Input":{"variant":"underlined"}}'><eui-input></eui-input></eui-config-provider>`;
    document.body.append(wrap);
    const el = wrap.querySelector('eui-input');
    await settle(el);
    expect(slot(el, 'input').className).toContain('rounded-none');
  });
});

describe('<eui-input-password>', () => {
  it('toggles visibility with the same labels as React, keeping the app suffix', async () => {
    const el = await mount('<eui-input-password name="pw" suffix="!"></eui-input-password>');
    const input = el.querySelector('input');
    expect(input.type).toBe('password');
    const toggle = slot(el, 'input-toggle');
    expect(toggle.getAttribute('aria-label')).toBe('Show password');
    expect(slot(el, 'input-suffix').textContent).toBe('!');
    toggle.click();
    await settle(el);
    expect(input.type).toBe('text');
    expect(toggle.getAttribute('aria-label')).toBe('Hide password');
    const el2 = await mount('<eui-input-password visibility-toggle="false"></eui-input-password>');
    expect(slot(el2, 'input-toggle')).toBeNull();
  });

  it('its preset sits on top of the Input preset', async () => {
    configure({ components: { Input: { size: 'large' }, 'Input.Password': { variant: 'filled' } } });
    const el = await mount('<eui-input-password></eui-input-password>');
    expect(slot(el, 'input').className).toContain('h-10');
    expect(slot(el, 'input').className).toContain('bg-black/[0.04]');
    configure({ components: { Input: { size: 'middle' }, 'Input.Password': { variant: 'outlined' } } });
  });
});

describe('<eui-input-search>', () => {
  it('search icon button fires search; Enter too', async () => {
    const el = await mount('<eui-input-search value="PO-1"></eui-input-search>');
    const onSearch = vi.fn();
    el.addEventListener('search', onSearch);
    const btn = slot(el, 'input-search');
    expect(btn.getAttribute('aria-label')).toBe('Search');
    expect(btn.parentElement.getAttribute('data-slot')).toBe('input-suffix');
    btn.click();
    key(el.querySelector('input'), 'Enter');
    expect(onSearch).toHaveBeenCalledTimes(2);
    expect(onSearch.mock.calls[0][0].detail).toEqual({ value: 'PO-1' });
  });

  it('enter-button text becomes a primary addon button; loading shows the spinner', async () => {
    const el = await mount('<eui-input-search enter-button="Find" loading></eui-input-search>');
    const btn = slot(el, 'input-search');
    expect(btn.parentElement.getAttribute('data-slot')).toBe('input-addon-after');
    expect(btn.className).toContain('bg-primary');
    expect(btn.textContent).toBe('Find');
    expect(btn.querySelector('svg.animate-spin')).not.toBeNull();
    const el2 = await mount('<eui-input-search enter-button></eui-input-search>');
    const b2 = slot(el2, 'input-search');
    expect(b2.querySelector('svg')).not.toBeNull();
    expect(b2.textContent).toBe('');
  });
});

describe('<eui-textarea>', () => {
  it('renders root / textarea / count, posts natively and fires input / change', async () => {
    const form = document.createElement('form');
    form.innerHTML = '<eui-textarea name="note" rows="3" show-count maxlength="100" default-value="Hi"></eui-textarea>';
    document.body.append(form);
    const el = form.firstElementChild;
    await settle(el);
    const ta = slot(el, 'textarea-textarea');
    expect(slot(el, 'textarea')).toBe(el.firstElementChild);
    expect(ta.getAttribute("rows")).toBe("3");
    expect(ta.className).toContain('resize-y');
    expect(slot(el, 'textarea-count').textContent).toBe('2 / 100');
    expect(new FormData(form).get('note')).toBe('Hi');
    const onInput = vi.fn();
    el.addEventListener('input', onInput);
    type(ta, 'Hello');
    await settle(el);
    expect(onInput.mock.calls[0][0].detail).toEqual({ value: 'Hello' });
    expect(el.value).toBe('Hello');
    expect(slot(el, 'textarea-count').textContent).toBe('5 / 100');
  });

  it('auto-size as presence or JSON', async () => {
    const el = await mount('<eui-textarea auto-size></eui-textarea>');
    expect(slot(el, 'textarea-textarea').className).toContain('resize-none');
    const el2 = await mount(`<eui-textarea auto-size='{"minRows":2,"maxRows":5}'></eui-textarea>`);
    expect(slot(el2, "textarea-textarea").getAttribute("rows")).toBe("2");
  });
});

describe('<eui-select>', () => {
  it('renders a combobox with the placeholder; options from the JSON attribute open in <body>', async () => {
    const el = await mount(`<eui-select aria-label="Vendor" placeholder="Choose" options='${json(VENDORS)}'></eui-select>`);
    const root = slot(el, 'select');
    // the combobox is an inner span, so the clear button is not inside it
    expect(root.hasAttribute('role')).toBe(false);
    const combo = root.querySelector('[role="combobox"]');
    expect(combo.getAttribute('aria-expanded')).toBe('false');
    expect(combo.getAttribute('aria-label')).toBe('Vendor');
    expect(combo.getAttribute('tabindex')).toBe('0');
    expect(combo.hasAttribute('aria-controls')).toBe(false); // only while open
    expect(slot(el, 'select-placeholder').textContent).toBe('Choose');
    root.click();
    await settle(el);
    expect(combo.getAttribute('aria-expanded')).toBe('true');
    const popup = document.querySelector('[data-popup]');
    expect(popup.parentElement).toBe(document.body);
    expect(popup.getAttribute('data-slot')).toBe('select-popup');
    const list = popup.querySelector('[role="listbox"]');
    expect(combo.getAttribute('aria-controls')).toBe(list.id);
    expect([...list.querySelectorAll('[role="option"]')].map((o) => o.textContent)).toEqual(VENDORS.map((v) => v.label));
    expect(list.querySelector('[aria-disabled="true"]').textContent).toBe('PT Gama Sentosa');
  });

  it('keyboard: arrows skip disabled options, aria-activedescendant follows, Enter chooses', async () => {
    const el = await mount(`<eui-select options='${json(VENDORS)}'></eui-select>`);
    const onChange = vi.fn();
    const onOpen = vi.fn();
    el.addEventListener('change', onChange);
    el.addEventListener('open-change', onOpen);
    const root = el.querySelector('[role="combobox"]');
    key(root, 'ArrowDown');
    await settle(el);
    expect(onOpen.mock.calls[0][0].detail).toEqual({ open: true });
    expect(root.getAttribute('aria-activedescendant')).toMatch(/-0$/);
    key(root, 'ArrowDown');
    key(root, 'ArrowDown'); // past the disabled one
    await settle(el);
    const activeId = root.getAttribute('aria-activedescendant');
    expect(document.getElementById(activeId).textContent).toBe('UD Delta Makmur');
    expect(document.getElementById(activeId).className).toContain('bg-black/5');
    key(root, 'Enter');
    await settle(el);
    expect(onChange.mock.calls[0][0].detail.value).toBe('delta');
    expect(onChange.mock.calls[0][0].detail.option).toEqual(VENDORS[3]);
    expect(el.value).toBe('delta');
    expect(document.querySelector('[data-popup]')).toBeNull();
    expect(onOpen.mock.calls.at(-1)[0].detail).toEqual({ open: false });
    expect(slot(el, 'select-value').textContent).toBe('UD Delta Makmur');
  });

  it('Esc and an outside click close the list; the list goes on disconnect', async () => {
    const el = await mount(`<eui-select options='${json(VENDORS)}'></eui-select>`);
    const root = slot(el, 'select');
    root.click();
    await settle(el);
    expect(document.querySelector('[data-popup]')).not.toBeNull();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle(el);
    expect(document.querySelector('[data-popup]')).toBeNull();
    root.click();
    await settle(el);
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await settle(el);
    expect(document.querySelector('[data-popup]')).toBeNull();
    root.click();
    await settle(el);
    el.remove();
    expect(document.querySelector('[data-popup]')).toBeNull();
  });

  it('clicking an option chooses it; allow-clear clears with change(undefined)', async () => {
    const el = await mount(`<eui-select allow-clear value="beta" options='${json(VENDORS)}'></eui-select>`);
    expect(slot(el, 'select-value').textContent).toBe('CV Beta Mandiri');
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    slot(el, 'select').click();
    await settle(el);
    const opt = [...document.querySelectorAll('[role="option"]')];
    expect(opt[1].getAttribute('aria-selected')).toBe('true');
    expect(opt[1].querySelector('svg')).not.toBeNull();
    opt[0].click();
    await settle(el);
    expect(el.value).toBe('alfa');
    const clear = slot(el, 'select-clear');
    expect(clear.getAttribute('aria-label')).toBe('Clear selection');
    clear.click();
    await settle(el);
    expect(onChange.mock.calls.at(-1)[0].detail).toEqual({ value: undefined, option: undefined });
    expect(slot(el, 'select-placeholder')).not.toBeNull();
    expect(document.querySelector('[data-popup]')).toBeNull(); // the clear click did not open the list
  });

  it('show-search: the input is the combobox, typing filters and fires search', async () => {
    const el = await mount(`<eui-select show-search aria-label="Vendor" options='${json(VENDORS)}'></eui-select>`);
    const root = slot(el, 'select');
    expect(root.hasAttribute('role')).toBe(false);
    const input = slot(el, 'select-search');
    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-autocomplete')).toBe('list');
    expect(input.getAttribute('aria-label')).toBe('Vendor');
    const onSearch = vi.fn();
    const onChange = vi.fn();
    el.addEventListener('search', onSearch);
    el.addEventListener('change', onChange);
    type(input, 'beta');
    await settle(el);
    expect(onSearch.mock.calls[0][0].detail).toEqual({ value: 'beta' });
    expect(onChange).not.toHaveBeenCalled(); // the native input event did not leak as a change
    const options = [...document.querySelectorAll('[role="option"]')];
    expect(options.map((o) => o.textContent)).toEqual(['CV Beta Mandiri']);
    key(input, 'Enter');
    await settle(el);
    expect(el.value).toBe('beta');
    type(input, 'zzz');
    await settle(el);
    expect(document.querySelector('[data-slot="select-empty"]').textContent).toBe('Nothing matches "zzz"');
  });

  it('mode="multiple": tags with remove buttons, Backspace removes the last, aria-multiselectable', async () => {
    const el = await mount(`<eui-select mode="multiple" value='["alfa","beta"]' options='${json(VENDORS)}'></eui-select>`);
    const tags = el.querySelectorAll('[data-slot="select-tag"]');
    expect([...tags].map((t) => t.textContent)).toEqual(['PT Alfa Jaya', 'CV Beta Mandiri']);
    expect(tags[0].querySelector('button').getAttribute('aria-label')).toBe('Remove PT Alfa Jaya');
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    tags[0].querySelector('button').click();
    await settle(el);
    expect(onChange.mock.calls[0][0].detail.value).toEqual(['beta']);
    expect(onChange.mock.calls[0][0].detail.option).toEqual([VENDORS[1]]);
    const input = slot(el, 'select-search');
    key(input, 'Backspace');
    await settle(el);
    expect(el.value).toEqual([]);
    input.dispatchEvent(new FocusEvent('focus'));
    await settle(el);
    expect(document.querySelector('[role="listbox"]').getAttribute('aria-multiselectable')).toBe('true');
    document.querySelectorAll('[role="option"]')[3].click();
    await settle(el);
    expect(el.value).toEqual(['delta']);
    expect(document.querySelector('[data-popup]')).not.toBeNull(); // stays open in multiple mode
  });

  it('native <option> / <optgroup> children, selected as the starting value, posted by hidden inputs', async () => {
    const form = document.createElement('form');
    form.innerHTML = `<eui-select name="item" mode="multiple" required>
      <option value="chair">Office chairs</option>
      <optgroup label="Supplies"><option value="toner" selected>Printer toner</option><option value="paper" selected>Paper</option></optgroup>
    </eui-select>`;
    document.body.append(form);
    const el = form.firstElementChild;
    await settle(el);
    expect(new FormData(form).getAll('item')).toEqual(['toner', 'paper']);
    expect(form.checkValidity()).toBe(true);
    el.value = [];
    await settle(el);
    expect(new FormData(form).getAll('item')).toEqual([]);
    expect(form.checkValidity()).toBe(false); // required blocks the submit
    slot(el, 'select-search').dispatchEvent(new FocusEvent('focus'));
    await settle(el);
    expect(document.querySelector('[data-slot="select-group"]').textContent).toBe('Supplies');
    expect([...document.querySelectorAll('[role="option"]')].map((o) => o.textContent)).toEqual(['Office chairs', 'Printer toner', 'Paper']);
    // a framework adding an option later
    const extra = document.createElement('option');
    extra.value = 'pen';
    extra.textContent = 'Pens';
    el.appendChild(extra);
    await settle(el);
    expect([...document.querySelectorAll('[role="option"]')].map((o) => o.textContent)).toContain('Pens');
  });

  it('single select posts "" when empty, the value when chosen, nothing when disabled; form reset restores', async () => {
    const form = document.createElement('form');
    form.innerHTML = `<eui-select name="vendor" default-value="alfa" options='${json(VENDORS)}'></eui-select>`;
    document.body.append(form);
    const el = form.firstElementChild;
    await settle(el);
    expect(new FormData(form).get('vendor')).toBe('alfa');
    el.value = null;
    await settle(el);
    expect(new FormData(form).get('vendor')).toBe('');
    form.reset();
    await settle(el);
    expect(el.value).toBe('alfa');
    el.disabled = true;
    await settle(el);
    expect(new FormData(form).has('vendor')).toBe(false);
    expect(el.querySelector('[role="combobox"]').getAttribute('aria-disabled')).toBe('true');
    expect(el.querySelector('[role="combobox"]').getAttribute('tabindex')).toBe('-1');
  });

  it('numeric values from attributes match the options', async () => {
    const opts = [{ value: 1, label: 'One' }, { value: 2, label: 'Two' }];
    const el = await mount(`<eui-select value="2" options='${json(opts)}'></eui-select>`);
    expect(slot(el, 'select-value').textContent).toBe('Two');
    expect(el.value).toBe(2);
  });

  it('columns render a header and grid rows', async () => {
    const items = [{ value: 'A1', label: 'Office chairs', code: 'A1', unit: 'pcs' }];
    const cols = [{ title: 'Code', dataIndex: 'code', width: 80 }, { title: 'Unit', dataIndex: 'unit', align: 'right' }];
    const el = await mount(`<eui-select options='${json(items)}' columns='${json(cols)}'></eui-select>`);
    slot(el, 'select').click();
    await settle(el);
    const header = document.querySelector('[data-slot="select-header"]');
    expect(header.textContent).toBe('CodeUnit');
    expect(header.style.gridTemplateColumns).toBe('80px minmax(6rem, 1fr) 1rem');
    const row = document.querySelector('[role="option"]');
    expect(row.className).toContain('grid');
    expect(row.textContent).toBe('A1pcs');
  });

  it('popup takes provider theme vars, classNames.popup / popup-class-name and presets', async () => {
    const wrap = document.createElement('div');
    wrap.innerHTML = `<eui-config-provider theme='{"primary":"#7c3aed"}' components='{"Select":{"size":"small"}}'>
      <eui-select popup-class-name="shadow-xl" options='${json(VENDORS)}'></eui-select></eui-config-provider>`;
    document.body.append(wrap);
    const el = wrap.querySelector('eui-select');
    await settle(el);
    expect(slot(el, 'select').className).toContain('h-6');
    slot(el, 'select').click();
    await settle(el);
    const popup = document.querySelector('[data-popup]');
    expect(popup.style.getPropertyValue('--color-primary')).toBe('#7c3aed');
    expect(popup.style.position).toBe('fixed');
    expect(popup.className).toContain('shadow-xl');
  });

  it('optionRender as a property', async () => {
    const el = await mount(`<eui-select options='${json(VENDORS)}'></eui-select>`);
    el.optionRender = (o, { index }) => `${index}:${o.value}`;
    slot(el, 'select').click();
    await settle(el);
    expect(document.querySelector('[role="option"]').textContent).toBe('0:alfa');
  });
});
