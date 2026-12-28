import { describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Select from '@/components/Select/Select.tsx';
import Form from '@/components/Form/Form.tsx';

const VENDORS = [
  { value: 'alfa', label: 'PT Alfa Komputer' },
  { value: 'beta', label: 'CV Juliet Sentosa' },
  { value: 'gama', label: 'PT November Niaga', disabled: true },
  { value: 'delta', label: 'UD Delta Jaya' },
];

const options = () => screen.getAllByRole('option');

describe('Select (single)', () => {
  it('opens on click, lists the options and marks the combobox expanded', async () => {
    const user = userEvent.setup();
    render(<Select options={VENDORS} aria-label="Vendor" />);
    const combo = screen.getByRole('combobox', { name: 'Vendor' });
    expect(combo).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('listbox')).toBeNull();

    await user.click(combo);
    expect(combo).toHaveAttribute('aria-expanded', 'true');
    const list = screen.getByRole('listbox');
    expect(combo).toHaveAttribute('aria-controls', list.id);
    expect(options().map((o) => o.textContent)).toEqual(VENDORS.map((v) => v.label));
  });

  it('chooses an option with the mouse and reports (value, option)', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select options={VENDORS} onChange={onChange} aria-label="Vendor" />);
    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByRole('option', { name: 'CV Juliet Sentosa' }));
    expect(onChange).toHaveBeenCalledWith('beta', VENDORS[1]);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.getByRole('combobox')).toHaveTextContent('CV Juliet Sentosa');
  });

  it('opens with ArrowDown, moves with the arrows (skipping disabled), picks with Enter', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select options={VENDORS} onChange={onChange} aria-label="Vendor" />);
    const combo = screen.getByRole('combobox');
    combo.focus();
    await user.keyboard('{ArrowDown}');
    expect(combo).toHaveAttribute('aria-expanded', 'true');
    // the first option is active
    expect(combo.getAttribute('aria-activedescendant')).toBe(options()[0].id);

    await user.keyboard('{ArrowDown}{ArrowDown}'); // beta, then gama is disabled -> delta
    expect(combo.getAttribute('aria-activedescendant')).toBe(options()[3].id);
    await user.keyboard('{ArrowUp}'); // back over the disabled one to beta
    expect(combo.getAttribute('aria-activedescendant')).toBe(options()[1].id);

    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith('beta', VENDORS[1]);
    expect(combo).toHaveAttribute('aria-expanded', 'false');
    expect(combo).toHaveFocus();
  });

  it('ArrowUp from the first option wraps to the last one', async () => {
    const user = userEvent.setup();
    render(<Select options={VENDORS} aria-label="Vendor" />);
    const combo = screen.getByRole('combobox');
    combo.focus();
    await user.keyboard('{Enter}{ArrowUp}');
    expect(combo.getAttribute('aria-activedescendant')).toBe(options()[3].id);
  });

  it('Escape closes the list without changing the value', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select options={VENDORS} defaultValue="alfa" onChange={onChange} aria-label="Vendor" />);
    const combo = screen.getByRole('combobox');
    combo.focus();
    await user.keyboard('{ArrowDown}{ArrowDown}{Escape}');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(combo).toHaveAttribute('aria-expanded', 'false');
    expect(combo).not.toHaveAttribute('aria-activedescendant');
    expect(onChange).not.toHaveBeenCalled();
    expect(combo).toHaveTextContent('PT Alfa Komputer');
  });

  it('opening starts at the selected option, which is marked aria-selected', async () => {
    const user = userEvent.setup();
    render(<Select options={VENDORS} defaultValue="delta" aria-label="Vendor" />);
    const combo = screen.getByRole('combobox');
    await user.click(combo);
    expect(screen.getByRole('option', { name: 'UD Delta Jaya' })).toHaveAttribute('aria-selected', 'true');
    expect(combo.getAttribute('aria-activedescendant')).toBe(options()[3].id);
  });

  it('a click on a disabled option does nothing', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select options={VENDORS} onChange={onChange} aria-label="Vendor" />);
    await user.click(screen.getByRole('combobox'));
    const gama = screen.getByRole('option', { name: 'PT November Niaga' });
    expect(gama).toHaveAttribute('aria-disabled', 'true');
    await user.click(gama);
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('closes on a click outside', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Select options={VENDORS} aria-label="Vendor" />
        <button type="button">elsewhere</button>
      </>
    );
    await user.click(screen.getByRole('combobox'));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'elsewhere' }));
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('disabled: does not open', async () => {
    const user = userEvent.setup();
    render(<Select options={VENDORS} disabled aria-label="Vendor" />);
    const combo = screen.getByRole('combobox');
    expect(combo).toHaveAttribute('aria-disabled', 'true');
    await user.click(combo);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('allowClear empties the value', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select options={VENDORS} defaultValue="alfa" allowClear onChange={onChange} aria-label="Vendor" />);
    await user.click(screen.getByRole('button', { name: 'Clear selection' }));
    expect(onChange).toHaveBeenCalledWith(undefined, undefined);
    expect(screen.getByRole('combobox')).not.toHaveTextContent('PT Alfa Komputer');
  });

  it('controlled: shows the value prop and follows it', async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [v, setV] = useState('alfa');
      return (
        <>
          <Select options={VENDORS} value={v} onChange={setV} aria-label="Vendor" />
          <span data-testid="out">{v}</span>
        </>
      );
    }
    render(<Controlled />);
    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByRole('option', { name: 'UD Delta Jaya' }));
    expect(screen.getByTestId('out')).toHaveTextContent('delta');
    expect(screen.getByRole('combobox')).toHaveTextContent('UD Delta Jaya');
  });
});

describe('Select (search)', () => {
  it('typing filters the options, Enter picks the first match', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select showSearch options={VENDORS} onChange={onChange} aria-label="Vendor" />);
    const input = screen.getByRole('combobox', { name: 'Vendor' });
    expect(input.tagName).toBe('INPUT');
    await user.type(input, 'pt');
    expect(options().map((o) => o.textContent)).toEqual(['PT Alfa Komputer', 'PT November Niaga']);
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith('alfa', VENDORS[0]);
    expect(input).toHaveValue('');
  });

  it('shows the not-found text when nothing matches', async () => {
    const user = userEvent.setup();
    render(<Select showSearch options={VENDORS} notFoundContent="Tidak ada vendor" aria-label="Vendor" />);
    await user.type(screen.getByRole('combobox'), 'zzz');
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    expect(screen.getByRole('listbox')).toHaveTextContent('Tidak ada vendor');
  });

  it('with columns, the search covers every column', async () => {
    const user = userEvent.setup();
    const items = [
      { value: 'm1', label: 'Kertas A4', code: 'ATK-001' },
      { value: 'm2', label: 'Tinta Printer', code: 'ATK-002' },
    ];
    render(<Select showSearch options={items} columns={[{ title: 'Kode', dataIndex: 'code' }, { title: 'Nama', dataIndex: 'label' }]} aria-label="Barang" />);
    await user.type(screen.getByRole('combobox'), '002');
    expect(options()).toHaveLength(1);
    expect(options()[0]).toHaveTextContent('Tinta Printer');
  });
});

describe('Select (multiple)', () => {
  it('toggles options as tags, keeps the list open, and removes a tag with its button', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select mode="multiple" options={VENDORS} onChange={onChange} aria-label="Vendor" />);
    const input = screen.getByRole('combobox');
    await user.click(input);
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
    await user.click(screen.getByRole('option', { name: 'PT Alfa Komputer' }));
    await user.click(screen.getByRole('option', { name: 'UD Delta Jaya' }));
    expect(onChange).toHaveBeenLastCalledWith(['alfa', 'delta'], [VENDORS[0], VENDORS[3]]);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'PT Alfa Komputer' })).toHaveAttribute('aria-selected', 'true');

    await user.click(screen.getByRole('button', { name: 'Remove PT Alfa Komputer' }));
    expect(onChange).toHaveBeenLastCalledWith(['delta'], [VENDORS[3]]);
    expect(screen.queryByRole('button', { name: 'Remove PT Alfa Komputer' })).toBeNull();
  });

  it('clicking a chosen option again deselects it', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select mode="multiple" options={VENDORS} defaultValue={['beta']} onChange={onChange} aria-label="Vendor" />);
    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByRole('option', { name: 'CV Juliet Sentosa' }));
    expect(onChange).toHaveBeenLastCalledWith([], []);
  });

  it('Backspace in an empty search removes the last tag', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select mode="multiple" options={VENDORS} defaultValue={['alfa', 'beta']} onChange={onChange} aria-label="Vendor" />);
    await user.click(screen.getByRole('combobox'));
    await user.keyboard('{Backspace}');
    expect(onChange).toHaveBeenLastCalledWith(['alfa'], [VENDORS[0]]);
  });
});

describe('Select inside Form.Item', () => {
  it('the Form.Item label names the combobox (no search: aria-labelledby)', () => {
    render(
      <Form>
        <Form.Item name="vendor" label="Vendor">
          <Select options={VENDORS} />
        </Form.Item>
      </Form>
    );
    const combo = screen.getByRole('combobox', { name: 'Vendor' });
    expect(combo.getAttribute('aria-labelledby')).toBeTruthy();
  });

  it('the Form.Item label names the search input (label htmlFor)', () => {
    render(
      <Form>
        <Form.Item name="vendor" label="Vendor">
          <Select showSearch options={VENDORS} />
        </Form.Item>
      </Form>
    );
    expect(screen.getByRole('combobox', { name: 'Vendor' }).tagName).toBe('INPUT');
  });

  it('the chosen value lands in the form values', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(
      <Form onFinish={onFinish}>
        <Form.Item name="vendor" label="Vendor">
          <Select options={VENDORS} />
        </Form.Item>
        <button type="submit">Kirim</button>
      </Form>
    );
    await user.click(screen.getByRole('combobox', { name: 'Vendor' }));
    await user.click(within(screen.getByRole('listbox')).getByText('CV Juliet Sentosa'));
    await user.click(screen.getByRole('button', { name: 'Kirim' }));
    expect(onFinish).toHaveBeenCalledWith({ vendor: 'beta' });
  });
});
