import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Switch from '@/components/Switch/Switch.tsx';
import Checkbox from '@/components/Checkbox/Checkbox.tsx';
import DatePicker from '@/components/DatePicker/DatePicker.tsx';
import Form from '@/components/Form/Form.tsx';

describe('Switch', () => {
  it('toggles with click and Space, reporting (checked, event)', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Switch aria-label="Mendesak" onChange={onChange} />);
    const sw = screen.getByRole('switch', { name: 'Mendesak' });
    expect(sw).toHaveAttribute('aria-checked', 'false');
    await user.click(sw);
    expect(sw).toHaveAttribute('aria-checked', 'true');
    expect(onChange).toHaveBeenLastCalledWith(true, expect.anything());
    await user.keyboard(' ');
    expect(sw).toHaveAttribute('aria-checked', 'false');
    expect(onChange).toHaveBeenLastCalledWith(false, expect.anything());
  });

  it('controlled: stays as the checked prop says', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Switch aria-label="Aktif" checked onChange={onChange} />);
    await user.click(screen.getByRole('switch'));
    expect(onChange).toHaveBeenCalledWith(false, expect.anything());
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
  });

  it('disabled and loading block changes', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <>
        <Switch aria-label="A" disabled onChange={onChange} />
        <Switch aria-label="B" loading onChange={onChange} />
      </>
    );
    await user.click(screen.getByRole('switch', { name: 'A' }));
    await user.click(screen.getByRole('switch', { name: 'B' }));
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('Checkbox', () => {
  it('toggles via its label text and reports the native event', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Checkbox onChange={onChange}>Setuju syarat</Checkbox>);
    await user.click(screen.getByText('Setuju syarat'));
    expect(screen.getByRole('checkbox', { name: 'Setuju syarat' })).toBeChecked();
    expect(onChange.mock.calls[0][0].target.checked).toBe(true);
  });

  it('indeterminate sets the DOM property', () => {
    render(<Checkbox indeterminate>Semua</Checkbox>);
    expect(screen.getByRole('checkbox').indeterminate).toBe(true);
  });

  it('Group reports checked values in the options order', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Checkbox.Group options={['ATK', 'IT', { label: 'Jasa', value: 'jasa', disabled: true }]} onChange={onChange} />);
    await user.click(screen.getByRole('checkbox', { name: 'IT' }));
    await user.click(screen.getByRole('checkbox', { name: 'ATK' }));
    expect(onChange).toHaveBeenLastCalledWith(['ATK', 'IT']);
    expect(screen.getByRole('checkbox', { name: 'Jasa' })).toBeDisabled();
    await user.click(screen.getByRole('checkbox', { name: 'ATK' }));
    expect(onChange).toHaveBeenLastCalledWith(['IT']);
  });
});

describe('DatePicker', () => {
  it('typing a valid date and pressing Enter commits it', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DatePicker aria-label="Tanggal kirim" onChange={onChange} />);
    const input = screen.getByRole('combobox', { name: 'Tanggal kirim' });
    await user.type(input, '2026-03-15');
    expect(input).toHaveAttribute('aria-expanded', 'true');
    // the panel follows the typed month
    expect(screen.getByRole('dialog', { name: 'Mar 2026' })).toBeInTheDocument();
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith('2026-03-15', '2026-03-15');
    expect(input).toHaveValue('2026-03-15');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('an invalid typed date stays with a message and a suggestion on blur', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <>
        <DatePicker aria-label="Tanggal" defaultValue="2026-01-10" onChange={onChange} />
        <button type="button">lain</button>
      </>
    );
    const input = screen.getByRole('combobox', { name: 'Tanggal' });
    await user.clear(input);
    await user.type(input, '2026-02-31');
    await user.click(screen.getByRole('button', { name: 'lain' }));
    expect(onChange).not.toHaveBeenCalled();
    expect(input).toHaveValue('2026-02-31');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('2026-02-31 does not exist. Did you mean 2026-02-28?');
    expect(input.getAttribute('aria-describedby')).toContain(alert.id);
  });

  it('a date outside min / max is not accepted', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DatePicker aria-label="Tanggal" min="2026-01-01" max="2026-12-31" onChange={onChange} />);
    const input = screen.getByRole('combobox');
    await user.type(input, '2027-05-01');
    await user.keyboard('{Tab}');
    expect(onChange).not.toHaveBeenCalled();
    expect(input).toHaveValue('2027-05-01');
    expect(screen.getByRole('alert')).toHaveTextContent('Latest date: 2026-12-31.');
  });

  it('opens with ArrowDown, arrows move the highlighted day, Enter picks it', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DatePicker aria-label="Tanggal" defaultValue="2026-03-15" onChange={onChange} />);
    const input = screen.getByRole('combobox');
    input.focus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('gridcell', { name: 'Sunday, 15 March 2026, selected', selected: true })).toBeInTheDocument();
    await user.keyboard('{ArrowRight}{ArrowDown}'); // +1 day, +7 days
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith('2026-03-23', '2026-03-23');
  });

  it('clicking a day in the panel chooses it; Escape closes without change', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DatePicker aria-label="Tanggal" defaultValue="2026-03-15" onChange={onChange} />);
    const input = screen.getByRole('combobox');
    await user.click(input);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onChange).not.toHaveBeenCalled();

    await user.click(input);
    await user.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByRole('dialog', { name: 'Apr 2026' })).toBeInTheDocument();
    await user.click(screen.getByRole('gridcell', { name: 'Thursday, 2 April 2026' }));
    expect(onChange).toHaveBeenCalledWith('2026-04-02', '2026-04-02');
  });

  it('typed date reaches the Form values', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(
      <Form onFinish={onFinish}>
        <Form.Item name="deliveryDate" label="Tanggal kirim" rules={[{ required: true }]}>
          <DatePicker />
        </Form.Item>
        <button type="submit">Simpan</button>
      </Form>
    );
    const input = screen.getByRole('combobox', { name: 'Tanggal kirim' });
    await user.type(input, '2026-06-01{Enter}');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await vi.waitFor(() => expect(onFinish).toHaveBeenCalledWith({ deliveryDate: '2026-06-01' }));
  });
});
