// <eui-date-picker> and <eui-range-picker>: calendar popup, typing, keys, form posting, events.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { configure } from '@klaveriuzent/essential-ui-wc';
import '@klaveriuzent/essential-ui-wc/date-picker.js';
import '@klaveriuzent/essential-ui-wc/range-picker.js';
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

const key = (target, k, extra = {}) => target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...extra }));
const type = (input, text) => {
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
};
const popup = (name = 'date-picker') => document.body.querySelector(`[data-slot="${name}-popup"]`);
const cell = (pop, day) => [...pop.querySelectorAll('[role="gridcell"]')].find((c) => c.textContent === String(day) && !c.className.includes('text-ink/65'));

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<eui-date-picker>', () => {
  it('renders the field parts with the React look; host class goes to the root', async () => {
    const el = await mount('<eui-date-picker class="w-48" default-value="2026-03-15" aria-label="Delivery date"></eui-date-picker>');
    const root = el.querySelector('[data-slot="date-picker"]');
    expect(root.className).toContain('w-48');
    expect(root.className).toContain('h-8');
    const input = el.querySelector('[data-slot="date-picker-input"]');
    expect(input.value).toBe('2026-03-15');
    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(input.getAttribute('aria-haspopup')).toBe('dialog');
    expect(input.getAttribute('aria-label')).toBe('Delivery date');
    expect(input.getAttribute('placeholder')).toBe('Select date');
    expect(el.querySelector('[data-slot="date-picker-suffix"]')).not.toBeNull();
    expect(el.querySelector('[data-slot="date-picker-clear"]').getAttribute('aria-label')).toBe('Clear');
    el.classList.add('mt-2');
    await settle(el);
    expect(root.className).toContain('mt-2');
  });

  it('attributes and properties: size, status, disabled, allow-clear="false", value', async () => {
    const el = await mount('<eui-date-picker size="large" status="error" value="2026-01-10" allow-clear="false"></eui-date-picker>');
    const input = el.querySelector('input[role="combobox"]');
    expect(el.querySelector('[data-slot="date-picker"]').className).toContain('h-10');
    expect(el.querySelector('[data-slot="date-picker"]').className).toContain('border-danger');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(el.querySelector('[data-slot="date-picker-clear"]')).toBeNull();
    el.value = '2026-02-20';
    el.disabled = true;
    await settle(el);
    expect(input.value).toBe('2026-02-20');
    expect(input.disabled).toBe(true);
    el.setAttribute('value', '2026-04-01');
    await settle(el);
    expect(el.value).toBe('2026-04-01');
  });

  it('opens a popup in body with data-popup, grid roles and aria; picking a day fires change', async () => {
    const el = await mount('<eui-date-picker default-value="2026-03-15"></eui-date-picker>');
    const onChange = vi.fn();
    const onOpen = vi.fn();
    el.addEventListener('change', onChange);
    el.addEventListener('open-change', onOpen);
    const input = el.querySelector('input[role="combobox"]');
    el.querySelector('[data-slot="date-picker"]').click();
    await settle(el);
    const pop = popup();
    expect(pop.parentElement).toBe(document.body);
    expect(pop.hasAttribute('data-popup')).toBe(true);
    expect(pop.getAttribute('role')).toBe('dialog');
    expect(pop.getAttribute('aria-label')).toBe('Mar 2026');
    expect(pop.style.position).toBe('fixed');
    expect(onOpen).toHaveBeenLastCalledWith(expect.objectContaining({ detail: { open: true } }));
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(pop.querySelector('[role="grid"]').getAttribute('data-slot')).toBe('date-picker-body');
    expect(pop.querySelectorAll('[role="columnheader"]')).toHaveLength(7);
    expect(pop.querySelectorAll('[role="gridcell"]')).toHaveLength(42);
    const selected = pop.querySelector('[aria-selected="true"]');
    expect(selected.textContent).toBe('15');
    expect(selected.className).toContain('bg-primary');
    expect(pop.querySelector('[aria-label="Previous year"]')).not.toBeNull();
    expect(pop.querySelector('[data-slot="date-picker-footer"] button').textContent).toBe('Today');

    cell(pop, 20).click();
    await settle(el);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].detail).toEqual({ value: '2026-03-20', dateString: '2026-03-20' });
    expect(el.value).toBe('2026-03-20');
    expect(input.value).toBe('2026-03-20');
    expect(popup()).toBeNull();
    expect(onOpen).toHaveBeenLastCalledWith(expect.objectContaining({ detail: { open: false } }));
  });

  it('keyboard like React: arrows, PageUp/PageDown (+Shift), Enter picks, Esc closes and undoes typing', async () => {
    const el = await mount('<eui-date-picker default-value="2026-03-15"></eui-date-picker>');
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    const input = el.querySelector('input[role="combobox"]');
    key(input, 'ArrowDown');
    await settle(el);
    expect(popup()).not.toBeNull();
    key(input, 'ArrowRight');
    key(input, 'ArrowDown');
    await settle(el);
    // the highlighted day: 15 + 1 + 7 = 23
    expect(cell(popup(), 23).className).toContain('bg-black/5');
    key(input, 'PageDown');
    await settle(el);
    expect(popup().getAttribute('aria-label')).toBe('Apr 2026');
    key(input, 'PageUp', { shiftKey: true });
    await settle(el);
    expect(popup().getAttribute('aria-label')).toBe('Apr 2025');
    key(input, 'Enter');
    await settle(el);
    expect(onChange.mock.calls[0][0].detail.value).toBe('2025-04-23');
    expect(popup()).toBeNull();

    type(input, '2025-05-0');
    await settle(el);
    expect(popup()).not.toBeNull();
    key(input, 'Escape');
    await settle(el);
    expect(popup()).toBeNull();
    expect(input.value).toBe('2025-04-23');
  });

  it('typed input: a valid date moves the calendar and Enter keeps it; min / max block days', async () => {
    const el = await mount('<eui-date-picker min="2026-01-05" max="2026-12-31"></eui-date-picker>');
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    const input = el.querySelector('input[role="combobox"]');
    key(input, 'ArrowDown');
    type(input, '2026-07-04');
    await settle(el);
    expect(popup().getAttribute('aria-label')).toBe('Jul 2026');
    key(input, 'Enter');
    await settle(el);
    expect(onChange.mock.calls[0][0].detail.value).toBe('2026-07-04');

    // an out-of-range typed date stays in the field with a message that names the limit
    type(input, '2025-01-01');
    key(input, 'Escape');
    await settle(el);
    expect(input.value).toBe('2026-07-04');
    type(input, '2025-01-01');
    key(input, 'Tab');
    await settle(el);
    expect(input.value).toBe('2025-01-01');
    expect(onChange).toHaveBeenCalledTimes(1);
    const msg = el.querySelector('[data-slot="date-picker-message"]');
    expect(msg.textContent).toBe('Earliest date: 2026-01-05.');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toContain(msg.id);

    el.value = '2026-01-10';
    await settle(el);
    key(input, 'ArrowDown');
    await settle(el);
    const day4 = cell(popup(), 4);
    expect(day4.getAttribute('aria-disabled')).toBe('true');
    day4.click();
    await settle(el);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('loose typing in the locale format: 25/12/2026, 25-12-26, 25.12.2026 give the ISO value; the field shows DD/MM/YYYY', async () => {
    const el = await mount(`<eui-date-picker default-value="2026-03-15" locale='{"format":"DD/MM/YYYY","weekStart":1}'></eui-date-picker>`);
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    const input = el.querySelector('input[role="combobox"]');
    expect(input.value).toBe('15/03/2026');
    for (const [text, iso] of [
      ['25/12/2026', '2026-12-25'],
      ['24-12-26', '2026-12-24'],
      ['23.12.2026', '2026-12-23'],
      ['2026-12-22', '2026-12-22'],
    ]) {
      type(input, text);
      key(input, 'Tab');
      await settle(el);
      expect(onChange.mock.lastCall[0].detail.value).toBe(iso);
      expect(input.value).toBe(`${iso.slice(8)}/12/2026`);
    }
  });

  it('a date that does not exist keeps the text, says why with a suggestion, and clears on typing', async () => {
    const el = await mount(`<eui-date-picker locale='{"format":"DD/MM/YYYY"}'></eui-date-picker>`);
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    const input = el.querySelector('input[role="combobox"]');
    type(input, '31/02/2026');
    key(input, 'Tab');
    await settle(el);
    expect(input.value).toBe('31/02/2026');
    expect(onChange).not.toHaveBeenCalled();
    const msg = el.querySelector('[data-slot="date-picker-message"]');
    expect(msg.getAttribute('role')).toBe('alert');
    expect(msg.textContent).toBe('31/02/2026 does not exist. Did you mean 28/02/2026?');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby').split(' ')).toContain(msg.id);
    expect(el.querySelector('[data-slot="date-picker"]').className).toContain('border-danger');
    type(input, '28/02/2026');
    await settle(el);
    expect(el.querySelector('[data-slot="date-picker-message"]')).toBeNull();
    expect(input.hasAttribute('aria-invalid')).toBe(false);
  });

  it('grid rows, full day names, ids that follow the arrow keys (aria-controls / aria-activedescendant), Home / End', async () => {
    const el = await mount(`<eui-date-picker default-value="2026-12-03" locale='{"weekStart":1}'></eui-date-picker>`);
    const input = el.querySelector('input[role="combobox"]');
    key(input, 'ArrowDown');
    await settle(el);
    const pop = popup();
    expect(input.getAttribute('aria-controls')).toBe(pop.id);
    const rows = pop.querySelectorAll('[role="grid"] > [role="row"]');
    expect(rows).toHaveLength(7);
    expect(rows[0].querySelectorAll('[role="columnheader"]')).toHaveLength(7);
    expect(rows[0].firstElementChild.textContent).toBe('Mo');
    expect(rows[0].firstElementChild.getAttribute('aria-label')).toBe('Monday');
    let active = document.getElementById(input.getAttribute('aria-activedescendant'));
    expect(active.getAttribute('aria-label')).toBe('Thursday, 3 December 2026, selected');
    key(input, 'ArrowRight');
    await settle(el);
    active = document.getElementById(input.getAttribute('aria-activedescendant'));
    expect(active.getAttribute('aria-label')).toBe('Friday, 4 December 2026');
    key(input, 'Home');
    await settle(el);
    expect(document.getElementById(input.getAttribute('aria-activedescendant')).textContent).toBe('30');
    key(input, 'End');
    await settle(el);
    expect(document.getElementById(input.getAttribute('aria-activedescendant')).textContent).toBe('6');
    const ids = [...pop.querySelectorAll('[role="gridcell"]')].map((c) => c.id);
    expect(new Set(ids).size).toBe(42);
    key(input, 'Escape');
    await settle(el);
    expect(input.hasAttribute('aria-activedescendant')).toBe(false);
    expect(input.hasAttribute('aria-controls')).toBe(false);
  });

  it('disabledDate: a blocked day says why in the popup footer; the title opens month and year views', async () => {
    const el = await mount('<eui-date-picker default-value="2026-12-03"></eui-date-picker>');
    el.disabledDate = (iso) => (iso === '2026-12-25' ? 'Holiday' : false);
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    const input = el.querySelector('input[role="combobox"]');
    key(input, 'ArrowDown');
    await settle(el);
    const day = cell(popup(), 25);
    expect(day.getAttribute('aria-disabled')).toBe('true');
    expect(day.getAttribute('aria-label')).toBe('Friday, 25 December 2026, Holiday');
    day.click();
    await settle(el);
    expect(onChange).not.toHaveBeenCalled();
    expect(popup().querySelector('[data-slot="date-picker-footer"] [aria-live]').textContent).toBe('Holiday');

    popup().querySelector('[data-slot="date-picker-header"] [aria-label*="Choose month and year"]').click();
    await settle(el);
    expect(popup().getAttribute('aria-label')).toBe('2026');
    expect(document.getElementById(input.getAttribute('aria-activedescendant')).textContent).toBe('Dec');
    key(input, 'ArrowLeft');
    key(input, 'Enter');
    await settle(el);
    expect(popup().getAttribute('aria-label')).toBe('Nov 2026');
    popup().querySelector('[data-slot="date-picker-header"] [aria-label*="Choose month and year"]').click();
    await settle(el);
    popup().querySelector('[data-slot="date-picker-header"] [aria-label*="Choose month and year"]').click();
    await settle(el);
    expect(popup().getAttribute('aria-label')).toBe('2016 – 2027');
    [...popup().querySelectorAll('[role="gridcell"]')].find((b) => b.textContent === '2020').click();
    await settle(el);
    expect(popup().getAttribute('aria-label')).toBe('2020');
    key(input, 'Escape');
    await settle(el);
    expect(popup().getAttribute('aria-label')).toBe('Nov 2020');
  });

  it('outside press closes; Esc layer registered; popup removed on disconnect; theme vars copied', async () => {
    const wrap = document.createElement('div');
    wrap.innerHTML = '<eui-config-provider theme=\'{"primary":"#7c3aed"}\'><eui-date-picker default-value="2026-03-15"></eui-date-picker></eui-config-provider>';
    document.body.append(wrap);
    const el = wrap.querySelector('eui-date-picker');
    await settle(el);
    el.querySelector('[data-slot="date-picker"]').click();
    await settle(el);
    expect(popup().style.getPropertyValue('--color-primary')).toBe('#7c3aed');
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await settle(el);
    expect(popup()).toBeNull();
    el.querySelector('[data-slot="date-picker"]').click();
    await settle(el);
    expect(popup()).not.toBeNull();
    wrap.remove();
    expect(popup()).toBeNull();
  });

  it('native form post: name, value, required, disabled; native change events stay inside', async () => {
    const form = document.createElement('form');
    form.innerHTML = '<eui-date-picker name="deliveryDate" default-value="2026-03-15" required></eui-date-picker>';
    document.body.append(form);
    const el = form.firstElementChild;
    await settle(el);
    expect(new FormData(form).get('deliveryDate')).toBe('2026-03-15');
    const outer = vi.fn();
    form.addEventListener('change', outer);
    el.querySelector('[data-slot="date-picker-clear"]').click();
    await settle(el);
    expect(new FormData(form).get('deliveryDate')).toBe('');
    expect(outer).toHaveBeenCalledTimes(1); // our change event only
    expect(outer.mock.calls[0][0].detail).toEqual({ value: null, dateString: '' });
    const proxy = el.querySelector('input[name="deliveryDate"]');
    expect(proxy.required).toBe(true);
    expect(proxy.getAttribute('tabindex')).toBe('-1');
    expect(form.checkValidity()).toBe(false);
    el.disabled = true;
    await settle(el);
    expect(new FormData(form).has('deliveryDate')).toBe(false);
  });

  it('picker="month" and show-time use the browser input, which carries the name', async () => {
    const form = document.createElement('form');
    form.innerHTML = '<eui-date-picker picker="month" name="period" value="2026-05"></eui-date-picker>';
    document.body.append(form);
    const el = form.firstElementChild;
    await settle(el);
    const input = el.querySelector('[data-slot="date-picker-input"]');
    expect(input.type).toBe('month');
    expect(new FormData(form).get('period')).toBe('2026-05');
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    type(input, '2026-06');
    expect(onChange.mock.calls[0][0].detail).toEqual({ value: '2026-06', dateString: '2026-06' });
    el.showTime = true;
    el.picker = 'date';
    await settle(el);
    expect(el.querySelector('[data-slot="date-picker-input"]').type).toBe('datetime-local');
  });

  it('cellRender and slot="footer" / renderExtraFooter; classNames JSON and popup-class-name', async () => {
    const el = await mount(
      `<eui-date-picker default-value="2026-03-15" popup-class-name="shadow-none" class-names='{"cell":"text-xs","popup":"border-0"}'><span slot="footer" id="note">Holidays in red</span></eui-date-picker>`
    );
    el.cellRender = (iso, info) => {
      const b = document.createElement('b');
      b.textContent = info.outside ? '' : iso.slice(8);
      return b;
    };
    el.querySelector('[data-slot="date-picker"]').click();
    await settle(el);
    const pop = popup();
    expect(pop.className).toContain('shadow-none');
    expect(pop.className).toContain('border-0');
    expect(pop.querySelector('[data-slot="date-picker-cell"]').className).toContain('text-xs');
    expect(pop.querySelector('[aria-selected="true"] b').textContent).toBe('15');
    expect(pop.querySelector('[data-slot="date-picker-extra"] #note')).not.toBeNull();
    el.renderExtraFooter = () => 'Cut-off 25th';
    await settle(el);
    expect(pop.querySelector('[data-slot="date-picker-extra"]').textContent).toBe('Cut-off 25thHolidays in red');
  });

  it('slot content added framework-style with insertBefore before a slotted anchor', async () => {
    const el = document.createElement('eui-date-picker');
    el.setAttribute('default-value', '2026-03-15');
    const anchor = document.createComment('anchor');
    el.append(anchor);
    document.body.append(el);
    await settle(el);
    const note = document.createElement('span');
    note.setAttribute('slot', 'footer');
    note.textContent = 'Note';
    el.insertBefore(note, anchor);
    await settle(el);
    el.querySelector('[data-slot="date-picker"]').click();
    await settle(el);
    expect(popup().querySelector('[data-slot="date-picker-extra"]').textContent).toBe('Note');
  });

  it('presets and locale from configure() / <eui-config-provider>', async () => {
    configure({ components: { DatePicker: { size: 'small' } }, locale: { DatePicker: { placeholder: 'Pilih tanggal', months: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'] } } });
    const el = await mount('<eui-date-picker default-value="2026-05-02"></eui-date-picker>');
    expect(el.querySelector('[data-slot="date-picker"]').className).toContain('h-6');
    expect(el.querySelector('input[role="combobox"]').placeholder).toBe('Pilih tanggal');
    el.querySelector('[data-slot="date-picker"]').click();
    await settle(el);
    expect(popup().getAttribute('aria-label')).toBe('Mei 2026');
    configure({ components: { DatePicker: { size: 'middle' } }, locale: { DatePicker: { placeholder: 'Select date', months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] } } });
    const wrap = await mount('<eui-config-provider components=\'{"DatePicker":{"variant":"filled"}}\'><eui-date-picker></eui-date-picker></eui-config-provider>');
    const inner = wrap.querySelector('eui-date-picker');
    await settle(inner);
    expect(inner.querySelector('[data-slot="date-picker"]').className).toContain('bg-black/[0.04]');
  });
});

describe('<eui-range-picker>', () => {
  it('renders two inputs, separator and suffix; value from a JSON attribute', async () => {
    const el = await mount(`<eui-range-picker class="w-80" value='["2026-01-05","2026-01-20"]' placeholder='["From","To"]'></eui-range-picker>`);
    const root = el.querySelector('[data-slot="range-picker"]');
    expect(root.className).toContain('w-80');
    const inputs = el.querySelectorAll('[data-slot="range-picker-input"]');
    expect([...inputs].map((i) => i.value)).toEqual(['2026-01-05', '2026-01-20']);
    expect(inputs[0].getAttribute('placeholder')).toBe('From');
    expect(inputs[1].getAttribute('role')).toBe('combobox');
    expect(el.querySelector('[data-slot="range-picker-separator"]').textContent).toBe('→');
    expect(el.value).toEqual(['2026-01-05', '2026-01-20']);
  });

  it('a form proxy sends focus to its own field: the end date for the second one', async () => {
    const el = await mount('<eui-range-picker name="period" required></eui-range-picker>');
    const [start, end] = el.querySelectorAll('input[role="combobox"]');
    const [first, second] = el.querySelectorAll('input[name="period"]');
    second.dispatchEvent(new FocusEvent('focus'));
    expect(document.activeElement).toBe(end);
    first.dispatchEvent(new FocusEvent('focus'));
    expect(document.activeElement).toBe(start);
  });

  it('two picks make a range: change detail, two-month popup, footer days, form fields', async () => {
    const form = document.createElement('form');
    form.innerHTML = '<eui-range-picker name="period" default-value=\'["2026-03-02","2026-03-04"]\'></eui-range-picker>';
    document.body.append(form);
    const el = form.firstElementChild;
    await settle(el);
    expect(new FormData(form).getAll('period')).toEqual(['2026-03-02', '2026-03-04']);
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    const [start] = el.querySelectorAll('input[role="combobox"]');
    start.click();
    await settle(el);
    const pop = popup('range-picker');
    expect(pop.hasAttribute('data-popup')).toBe(true);
    expect(pop.querySelectorAll('[data-slot="range-picker-panel"]')).toHaveLength(2);
    const grids = pop.querySelectorAll('[role="grid"]');
    expect(grids[0].getAttribute('aria-label')).toBe('Mar 2026');
    expect(grids[1].getAttribute('aria-label')).toBe('Apr 2026');
    expect(pop.querySelector('[data-slot="range-picker-footer"]').textContent).toContain('3 days');
    const day = (n) => [...grids[0].querySelectorAll('[role="gridcell"]')].find((c) => c.textContent === String(n));
    day(10).click();
    await settle(el);
    expect(pop.querySelector('[data-slot="range-picker-footer"]').textContent).toBe('Now pick the end date');
    day(6).click();
    await settle(el);
    expect(onChange.mock.calls[0][0].detail).toEqual({ value: ['2026-03-06', '2026-03-10'], dateStrings: ['2026-03-06', '2026-03-10'] });
    expect(popup('range-picker')).toBeNull();
    expect(new FormData(form).getAll('period')).toEqual(['2026-03-06', '2026-03-10']);
  });

  it('presets: the attribute alone shows the common ranges; a click commits one', async () => {
    const el = await mount('<eui-range-picker presets></eui-range-picker>');
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    el.querySelector('input[role="combobox"]').click();
    await settle(el);
    const buttons = popup('range-picker').querySelectorAll('[data-slot="range-picker-preset"]');
    expect([...buttons].map((b) => b.textContent)).toContain('Last 7 days');
    buttons[0].click(); // today
    await settle(el);
    const today = onChange.mock.calls[0][0].detail.value;
    expect(today[0]).toBe(today[1]);
  });

  it('keyboard: Enter picks the start and moves to the end input, Esc closes', async () => {
    const el = await mount(`<eui-range-picker default-value='["2026-03-02","2026-03-04"]'></eui-range-picker>`);
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    const [start, end] = el.querySelectorAll('input[role="combobox"]');
    start.focus();
    key(start, 'ArrowDown');
    await settle(el);
    key(start, 'ArrowRight');
    key(start, 'Enter');
    await settle(el);
    expect(document.activeElement).toBe(end);
    expect(start.value).toBe('2026-03-03');
    key(end, 'ArrowDown');
    key(end, 'Enter');
    await settle(el);
    expect(onChange.mock.calls[0][0].detail.value).toEqual(['2026-03-03', '2026-03-10']);
    key(end, 'ArrowDown');
    await settle(el);
    expect(popup('range-picker')).not.toBeNull();
    key(end, 'Escape');
    await settle(el);
    expect(popup('range-picker')).toBeNull();
  });

  it('clear empties both fields and posts two empty values; presets from configure()', async () => {
    configure({ components: { 'DatePicker.RangePicker': { size: 'large' } } });
    const form = document.createElement('form');
    form.innerHTML = `<eui-range-picker name="period" value='["2026-03-02","2026-03-04"]'></eui-range-picker>`;
    document.body.append(form);
    const el = form.firstElementChild;
    await settle(el);
    expect(el.querySelector('[data-slot="range-picker"]').className).toContain('h-10');
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    el.querySelector('[data-slot="range-picker-clear"]').click();
    await settle(el);
    expect(onChange.mock.calls[0][0].detail).toEqual({ value: null, dateStrings: ['', ''] });
    expect(new FormData(form).getAll('period')).toEqual(['', '']);
    configure({ components: { 'DatePicker.RangePicker': { size: 'middle' } } });
  });

  it('a named group with named inputs and dialog; loose typing in the locale format; a wrong date keeps its text with a message', async () => {
    const el = await mount(`<eui-range-picker locale='{"format":"DD/MM/YYYY","weekStart":1}' value='["2026-03-02","2026-03-04"]'></eui-range-picker>`);
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    const root = el.querySelector('[data-slot="range-picker"]');
    expect(root.getAttribute('role')).toBe('group');
    expect(root.getAttribute('aria-label')).toBe('Date range');
    const [start, end] = el.querySelectorAll('input[role="combobox"]');
    expect(start.getAttribute('aria-label')).toBe('Start date');
    expect(end.getAttribute('aria-label')).toBe('End date');
    expect([start.value, end.value]).toEqual(['02/03/2026', '04/03/2026']);
    start.focus();
    type(start, '25-12-26');
    type(end, '5.1.2027');
    key(end, 'Tab');
    await settle(el);
    expect(onChange.mock.calls[0][0].detail.value).toEqual(['2026-12-25', '2027-01-05']);
    expect([start.value, end.value]).toEqual(['25/12/2026', '05/01/2027']);

    type(end, '31/02/2027');
    key(end, 'Tab');
    await settle(el);
    expect(end.value).toBe('31/02/2027');
    const msg = el.querySelector('[data-slot="range-picker-message"]');
    expect(msg.textContent).toBe('31/02/2027 does not exist. Did you mean 28/02/2027?');
    expect(end.getAttribute('aria-invalid')).toBe('true');
    expect(end.getAttribute('aria-describedby')).toContain(msg.id);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('grid rows with full names, aria-controls / aria-activedescendant follow the keys, Home / End, disabledDate reason', async () => {
    const el = await mount(`<eui-range-picker default-value='["2026-12-03","2026-12-04"]'></eui-range-picker>`);
    el.disabledDate = (iso) => (iso === '2026-12-25' ? 'Holiday' : false);
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    const [start] = el.querySelectorAll('input[role="combobox"]');
    start.focus();
    key(start, 'ArrowDown');
    await settle(el);
    const pop = popup('range-picker');
    expect(pop.getAttribute('aria-label')).toBe('Date range');
    expect(start.getAttribute('aria-controls')).toBe(pop.id);
    const grid = pop.querySelector('[role="grid"]');
    const rows = grid.querySelectorAll(':scope > [role="row"]');
    expect(rows).toHaveLength(7);
    expect(rows[0].firstElementChild.getAttribute('aria-label')).toBe('Sunday');
    let active = document.getElementById(start.getAttribute('aria-activedescendant'));
    expect(active.getAttribute('aria-label')).toBe('Thursday, 3 December 2026, selected');
    key(start, 'End');
    await settle(el);
    active = document.getElementById(start.getAttribute('aria-activedescendant'));
    expect(active.getAttribute('aria-label')).toBe('Saturday, 5 December 2026');
    key(start, 'Home');
    await settle(el);
    expect(document.getElementById(start.getAttribute('aria-activedescendant')).textContent).toBe('29');
    // Home went back to Sunday 29 November: November and December show now
    const holiday = [...pop.querySelectorAll('[role="gridcell"]')].find((c) => c.getAttribute('aria-label').startsWith('Friday, 25 December'));
    expect(holiday.getAttribute('aria-label')).toBe('Friday, 25 December 2026, Holiday');
    holiday.click();
    await settle(el);
    expect(pop.querySelector('[data-slot="range-picker-footer"]').textContent).toBe('Holiday');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('outside press closes; popup removed on disconnect', async () => {
    const el = await mount('<eui-range-picker></eui-range-picker>');
    el.querySelector('input[role="combobox"]').click();
    await settle(el);
    expect(popup('range-picker')).not.toBeNull();
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await settle(el);
    expect(popup('range-picker')).toBeNull();
    el.querySelector('input[role="combobox"]').click();
    await settle(el);
    el.remove();
    expect(popup('range-picker')).toBeNull();
  });
});
