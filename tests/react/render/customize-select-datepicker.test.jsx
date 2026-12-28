// Customization contract for Select and DatePicker (+ RangePicker): data-slot on every part (the portal popup
// too), classNames / styles per part, ConfigProvider `components` presets, and the render props.
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Select from '@/components/Select/Select.tsx';
import DatePicker from '@/components/DatePicker/DatePicker.tsx';
import Form from '@/components/Form/Form.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const parts = (root, name) => [...root.querySelectorAll(`[data-slot="${name}"]`)];

const VENDORS = [
  { value: 'alfa', label: 'PT Alfa Jaya' },
  { value: 'beta', label: 'CV Beta Makmur' },
  { value: 'gama', label: 'UD Gama Sentosa' },
];

describe('Select', () => {
  it('marks its parts, the popup in the portal included, and takes classNames / styles per part', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Select
        options={VENDORS}
        defaultValue="beta"
        allowClear
        aria-label="Vendor"
        data-testid="sel"
        className="w-48 rounded-none"
        style={{ marginTop: 4 }}
        classNames={{ value: 'font-bold', arrow: 'text-danger', popup: 'rounded-xl', option: 'py-3', list: 'p-0' }}
        styles={{ popup: { minWidth: 300 }, option: { letterSpacing: '1px' } }}
      />
    );
    const root = part(container, 'select');
    expect(root).toBe(screen.getByTestId('sel'));
    expect(root.style.marginTop).toBe('4px');
    expect(root.className).toContain('w-48');
    expect(root.className).not.toMatch(/\bw-full\b/);
    expect(root.className).toContain('rounded-none');
    expect(root.className).not.toContain('rounded-md');
    expect(part(container, 'select-value').className).toContain('font-bold');
    expect(part(container, 'select-value').textContent).toBe('CV Beta Makmur');
    expect(part(container, 'select-arrow').className).toContain('text-danger');
    expect(part(container, 'select-clear')).not.toBeNull();

    await user.click(screen.getByRole('combobox'));
    const popup = part(document.body, 'select-popup');
    expect(popup).toHaveAttribute('data-popup');
    expect(popup.className).toContain('rounded-xl');
    expect(popup.className).not.toContain('rounded-md');
    expect(popup.style.minWidth).toBe('300px');
    expect(popup.style.position).toBe('fixed'); // own placement stays
    expect(part(popup, 'select-list').className).not.toMatch(/\bp-1\b/);
    const opts = parts(popup, 'select-option');
    expect(opts).toHaveLength(3);
    expect(opts[0].className).toContain('py-3');
    expect(opts[0].className).not.toContain('py-1.5');
    expect(opts[0].style.letterSpacing).toBe('1px');
  });

  it('shows the placeholder part, tags and the search part in multiple mode', () => {
    const { container, rerender } = render(<Select options={VENDORS} placeholder="Pilih" classNames={{ placeholder: 'italic' }} aria-label="V" />);
    expect(part(container, 'select-placeholder').className).toContain('italic');
    rerender(<Select mode="multiple" options={VENDORS} value={['alfa', 'gama']} classNames={{ tag: 'bg-primary/10', search: 'text-xs' }} aria-label="V" />);
    expect(parts(container, 'select-tag').map((t) => t.textContent)).toEqual(['PT Alfa Jaya', 'UD Gama Sentosa']);
    expect(part(container, 'select-tag').className).toContain('bg-primary/10');
    expect(part(container, 'select-search').className).toContain('text-xs');
  });

  it('popupClassName / popupStyle are aliases of the popup part', async () => {
    const user = userEvent.setup();
    render(<Select options={VENDORS} aria-label="V" popupClassName="shadow-none" popupStyle={{ zIndex: 5 }} classNames={{ popup: 'border-0' }} />);
    await user.click(screen.getByRole('combobox'));
    const popup = part(document.body, 'select-popup');
    expect(popup.className).toContain('shadow-none');
    expect(popup.className).toContain('border-0');
    expect(popup.style.zIndex).toBe('5');
  });

  it('takes defaults from ConfigProvider components; own props win; Form-like size still works', () => {
    const { container } = render(
      <ConfigProvider components={{ Select: { size: 'small', placeholder: 'Default', className: 'w-40', classNames: { placeholder: 'italic' } } }}>
        <Select options={VENDORS} aria-label="A" />
        <Select options={VENDORS} aria-label="B" size="large" placeholder="Own" className="w-60" classNames={{ placeholder: 'not-italic' }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'select');
    expect(a.className).toContain('h-6');
    expect(a.className).toContain('w-40');
    expect(part(a, 'select-placeholder').textContent).toBe('Default');
    expect(part(a, 'select-placeholder').className).toContain('italic');
    expect(b.className).toContain('h-10');
    expect(b.className).toContain('w-60');
    expect(b.className).not.toContain('w-40');
    expect(part(b, 'select-placeholder').textContent).toBe('Own');
    expect(part(b, 'select-placeholder').className).toContain('not-italic');
  });

  it('optionRender, popupRender, notFoundContent and the empty part', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    const { rerender } = render(
      <Select
        options={VENDORS}
        defaultValue="alfa"
        aria-label="V"
        optionRender={(o, { selected, index }) => `${index}:${o.label}${selected ? ' *' : ''}`}
        popupRender={(menu) => (
          <>
            {menu}
            <button type="button" onClick={onAdd}>
              Tambah vendor
            </button>
          </>
        )}
      />
    );
    await user.click(screen.getByRole('combobox'));
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['0:PT Alfa Jaya *', '1:CV Beta Makmur', '2:UD Gama Sentosa']);
    await user.click(screen.getByRole('button', { name: 'Tambah vendor' }));
    expect(onAdd).toHaveBeenCalled();
    expect(screen.getByRole('listbox')).toBeInTheDocument(); // a click inside the popup keeps it open

    rerender(<Select options={[]} aria-label="V" notFoundContent="Belum ada vendor" classNames={{ empty: 'text-danger' }} />);
    const empty = part(document.body, 'select-empty');
    expect(empty.textContent).toBe('Belum ada vendor');
    expect(empty.className).toContain('text-danger');
  });

  it('groups options under a title (group part); choosing still reports the option itself', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const groups = [
      { label: 'Lokal', options: VENDORS.slice(0, 2) },
      { label: 'Impor', options: [VENDORS[2]] },
    ];
    render(<Select options={groups} onChange={onChange} aria-label="V" classNames={{ group: 'uppercase' }} />);
    await user.click(screen.getByRole('combobox'));
    const titles = parts(document.body, 'select-group');
    expect(titles.map((t) => t.textContent)).toEqual(['Lokal', 'Impor']);
    expect(titles[0].className).toContain('uppercase');
    expect(screen.getAllByRole('option')).toHaveLength(3);
    await user.click(screen.getByRole('option', { name: 'UD Gama Sentosa' }));
    expect(onChange).toHaveBeenCalledWith('gama', VENDORS[2]);
    expect(screen.getByRole('combobox')).toHaveTextContent('UD Gama Sentosa');
  });

  it('tagRender draws the chosen tags and can remove them', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Select
        mode="multiple"
        options={VENDORS}
        defaultValue={['alfa', 'beta']}
        onChange={onChange}
        aria-label="V"
        tagRender={({ label, value, onClose }) => (
          <button type="button" data-testid={`tag-${value}`} onClick={onClose}>
            {label}!
          </button>
        )}
      />
    );
    expect(screen.getByTestId('tag-alfa')).toHaveTextContent('PT Alfa Jaya!');
    await user.click(screen.getByTestId('tag-alfa'));
    expect(onChange).toHaveBeenCalledWith(['beta'], [VENDORS[1]]);
    expect(screen.queryByTestId('tag-alfa')).toBeNull();
  });
});

describe('DatePicker', () => {
  it('marks its parts, the popup in the portal included, and takes classNames / styles per part', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <DatePicker
        defaultValue="2026-03-10"
        aria-label="Tanggal"
        data-testid="dp-input"
        className="w-52 rounded-none"
        style={{ marginTop: 2 }}
        classNames={{ input: 'font-mono', suffix: 'text-primary', popup: 'rounded-xl', header: 'bg-page', cell: 'rounded-md', footer: 'justify-end' }}
        styles={{ popup: { width: 320 }, weekday: { color: 'red' } }}
      />
    );
    const root = part(container, 'date-picker');
    expect(root.className).toContain('w-52');
    expect(root.className).not.toMatch(/\bw-full\b/);
    expect(root.className).not.toContain('rounded-md');
    expect(root.style.marginTop).toBe('2px');
    // aria-* / data-* still reach the input
    const input = screen.getByTestId('dp-input');
    expect(input).toBe(part(container, 'date-picker-input'));
    expect(input.className).toContain('font-mono');
    expect(part(container, 'date-picker-suffix').getAttribute('class')).toContain('text-primary');
    expect(part(container, 'date-picker-clear')).not.toBeNull();

    await user.click(input);
    const popup = part(document.body, 'date-picker-popup');
    expect(popup).toHaveAttribute('data-popup');
    expect(popup.className).toContain('rounded-xl');
    expect(popup.style.width).toBe('320px');
    expect(popup.style.position).toBe('fixed');
    expect(part(popup, 'date-picker-header').className).toContain('bg-page');
    expect(part(popup, 'date-picker-body')).not.toBeNull();
    expect(part(popup, 'date-picker-weekday').style.color).toBe('red');
    const cells = parts(popup, 'date-picker-cell');
    expect(cells).toHaveLength(42);
    expect(cells[0].className).toContain('rounded-md');
    expect(cells[0].className).not.toContain('rounded-full');
    expect(part(popup, 'date-picker-footer').className).toContain('justify-end');
  });

  it('cellRender marks days; renderExtraFooter adds content; popupClassName is an alias', async () => {
    const user = userEvent.setup();
    const cellRender = vi.fn((iso, { date, selected }) => (iso === '2026-03-17' ? <span data-testid="holiday">{date.getDate()}L</span> : selected ? `${date.getDate()}*` : date.getDate()));
    render(<DatePicker defaultValue="2026-03-10" aria-label="T" cellRender={cellRender} renderExtraFooter={() => 'Libur ditandai L'} popupClassName="shadow-none" />);
    await user.click(screen.getByRole('combobox'));
    expect(screen.getByTestId('holiday')).toHaveTextContent('17L');
    expect(screen.getByRole('gridcell', { selected: true })).toHaveTextContent('10*');
    const info = cellRender.mock.calls.find(([iso]) => iso === '2026-03-10')[1];
    expect(info).toMatchObject({ type: 'date', selected: true, disabled: false, outside: false });
    expect(info.date).toBeInstanceOf(Date);
    expect(part(document.body, 'date-picker-extra')).toHaveTextContent('Libur ditandai L');
    expect(part(document.body, 'date-picker-popup').className).toContain('shadow-none');
  });

  it('takes defaults from ConfigProvider components; own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ DatePicker: { size: 'small', placeholder: 'Pilih', classNames: { input: 'italic' } } }}>
        <DatePicker aria-label="A" />
        <DatePicker aria-label="B" size="large" placeholder="Tanggal PO" classNames={{ input: 'not-italic' }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'date-picker');
    expect(a.className).toContain('h-6');
    expect(part(a, 'date-picker-input')).toHaveAttribute('placeholder', 'Pilih');
    expect(part(a, 'date-picker-input').className).toContain('italic');
    expect(b.className).toContain('h-10');
    expect(part(b, 'date-picker-input')).toHaveAttribute('placeholder', 'Tanggal PO');
    expect(part(b, 'date-picker-input').className).toContain('not-italic');
  });

  it('the browser-input pickers (week) take root / input parts', () => {
    const { container } = render(<DatePicker picker="week" defaultValue="2026-W10" aria-label="Minggu" className="w-40" classNames={{ input: 'text-xs' }} />);
    expect(part(container, 'date-picker').className).toContain('w-40');
    expect(part(container, 'date-picker-input')).toHaveAttribute('type', 'week');
    expect(part(container, 'date-picker-input').className).toContain('text-xs');
  });

  it('picker="month" has its own month panel and takes root / input parts', () => {
    const { container } = render(<DatePicker picker="month" defaultValue="2026-03" aria-label="Bulan" className="w-40" classNames={{ input: 'text-xs' }} />);
    expect(part(container, 'date-picker').className).toContain('w-40');
    expect(part(container, 'date-picker-input')).toHaveValue('2026-03');
    expect(part(container, 'date-picker-input').className).toContain('text-xs');
  });
});

describe('field settings order: own prop > Form > components preset > componentSize', () => {
  it('Select, DatePicker and RangePicker follow the same order as Input', () => {
    const { container } = render(
      <ConfigProvider
        componentSize="large"
        components={{
          Select: { size: 'small', variant: 'filled' },
          DatePicker: { size: 'small', disabled: true },
          'DatePicker.RangePicker': { size: 'small' },
        }}
      >
        {/* outside a Form: the preset beats componentSize */}
        <Select options={VENDORS} aria-label="S0" />
        <DatePicker aria-label="D0" />
        <DatePicker.RangePicker aria-label="R0" />
        <Form size="middle">
          {/* inside a Form: the Form size beats the preset */}
          <Select options={VENDORS} aria-label="S1" />
          <DatePicker aria-label="D1" />
          <DatePicker.RangePicker aria-label="R1" />
          {/* own prop beats both */}
          <Select options={VENDORS} aria-label="S2" size="large" variant="outlined" />
          <DatePicker aria-label="D2" size="large" disabled={false} />
          <DatePicker.RangePicker aria-label="R2" size="large" />
        </Form>
      </ConfigProvider>
    );
    const heights = (slot) => parts(container, slot).map((el) => el.className.match(/\bh-(6|8|10)\b/)?.[0]);
    expect(heights('select')).toEqual(['h-6', 'h-8', 'h-10']);
    expect(heights('date-picker')).toEqual(['h-6', 'h-8', 'h-10']);
    expect(heights('range-picker')).toEqual(['h-6', 'h-8', 'h-10']);
    // preset variant / disabled still apply under a Form that does not set them; own props win
    const [s0, s1, s2] = parts(container, 'select');
    expect(s0.className).toContain('border-transparent'); // filled from the preset
    expect(s1.className).toContain('border-transparent'); // the Form sets no variant, the preset still applies
    expect(s2.className).not.toContain('border-transparent'); // own variant="outlined"
    const [d0, d1, d2] = parts(container, 'date-picker-input');
    expect(d0).toBeDisabled();
    expect(d1).toBeDisabled();
    expect(d2).not.toBeDisabled();
  });
});

describe('DatePicker.RangePicker', () => {
  it('marks its parts and takes classNames / styles, cellRender, renderExtraFooter', async () => {
    const user = userEvent.setup();
    const cellRender = vi.fn((iso, { date }) => (iso === '2026-03-17' ? <b data-testid="h">{date.getDate()}</b> : date.getDate()));
    const { container } = render(
      <DatePicker.RangePicker
        defaultValue={['2026-03-10', '2026-03-12']}
        presets={['today']}
        aria-label="Periode"
        className="w-80"
        classNames={{ separator: 'text-primary', popup: 'rounded-xl', presets: 'w-44', preset: 'font-bold', panel: 'p-3', cell: 'rounded-md', footer: 'text-sm' }}
        styles={{ popup: { maxWidth: 700 } }}
        cellRender={cellRender}
        renderExtraFooter={() => 'Catatan'}
      />
    );
    const root = part(container, 'range-picker');
    expect(root.className).toContain('w-80');
    expect(root.className).not.toMatch(/\bw-full\b/);
    expect(parts(container, 'range-picker-input')).toHaveLength(2);
    expect(part(container, 'range-picker-separator').className).toContain('text-primary');

    await user.click(screen.getByRole('combobox', { name: 'Periode' }));
    const popup = part(document.body, 'range-picker-popup');
    expect(popup).toHaveAttribute('data-popup');
    expect(popup.className).toContain('rounded-xl');
    expect(popup.style.maxWidth).toBe('700px');
    expect(part(popup, 'range-picker-presets').className).toContain('w-44');
    expect(part(popup, 'range-picker-presets').className).not.toContain('w-36');
    expect(part(popup, 'range-picker-preset').className).toContain('font-bold');
    expect(parts(popup, 'range-picker-panel')).toHaveLength(2);
    expect(part(popup, 'range-picker-panel').className).not.toMatch(/\bp-2\b/);
    expect(part(popup, 'range-picker-cell').className).toContain('rounded-md');
    expect(part(popup, 'range-picker-footer').className).toContain('text-sm');
    expect(part(popup, 'range-picker-extra')).toHaveTextContent('Catatan');
    expect(screen.getByTestId('h')).toHaveTextContent('17');
    const info = cellRender.mock.calls.find(([iso]) => iso === '2026-03-11')[1];
    expect(info).toMatchObject({ inRange: true, selected: false });
    expect(cellRender.mock.calls.find(([iso]) => iso === '2026-03-10')[1]).toMatchObject({ start: true, selected: true });
  });

  it('takes defaults from ConfigProvider components under the dotted key; own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ 'DatePicker.RangePicker': { size: 'small', classNames: { separator: 'text-danger' } } }}>
        <DatePicker.RangePicker aria-label="A" />
        <DatePicker.RangePicker aria-label="B" size="large" classNames={{ separator: 'text-primary' }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'range-picker');
    expect(a.className).toContain('h-6');
    expect(part(a, 'range-picker-separator').className).toContain('text-danger');
    expect(b.className).toContain('h-10');
    expect(part(b, 'range-picker-separator').className).toContain('text-primary');
    expect(part(b, 'range-picker-separator').className).not.toContain('text-danger');
  });
});
