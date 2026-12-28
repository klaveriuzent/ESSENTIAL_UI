// CurrencyInput: min / max messages instead of silent cutting, Enter does not submit an out-of-range
// value, pasted amounts in any common format, refused input with a message, and keyboard details.
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CurrencyInput from '@/components/CurrencyInput/CurrencyInput.tsx';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Form from '@/components/Form/Form.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const paste = (el, text) => fireEvent.paste(el, { clipboardData: { getData: () => text } });
const id = (ui) => render(<ConfigProvider locale={idID}>{ui}</ConfigProvider>);

describe('CurrencyInput min / max', () => {
  it('keeps a value above max on blur and says what is allowed', async () => {
    const onChange = vi.fn();
    id(<CurrencyInput aria-label="Anggaran" max={50000000} onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Anggaran' });
    fireEvent.change(input, { target: { value: '60000000' } });
    fireEvent.blur(input);
    expect(input).toHaveValue('60.000.000');
    expect(onChange).toHaveBeenLastCalledWith(60000000);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(expect.stringContaining('Maksimal Rp 50.000.000'));
    expect(screen.getByText('Maksimal Rp 50.000.000')).toBeInTheDocument();
    // fixing the value takes the message away
    fireEvent.change(input, { target: { value: '40000000' } });
    expect(screen.queryByText('Maksimal Rp 50.000.000')).toBeNull();
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  it('says the minimum for a value below min', () => {
    id(<CurrencyInput aria-label="Nilai" min={10000} />);
    const input = screen.getByRole('textbox', { name: 'Nilai' });
    fireEvent.change(input, { target: { value: '5000' } });
    fireEvent.blur(input);
    expect(screen.getByText('Minimal Rp 10.000')).toBeInTheDocument();
    expect(input).toHaveValue('5.000');
  });

  it('Enter with an out-of-range value does not submit the form', async () => {
    const onFinish = vi.fn();
    const user = userEvent.setup();
    id(
      <Form onFinish={onFinish}>
        <Form.Item name="budget" label="Anggaran">
          <CurrencyInput max={50000000} />
        </Form.Item>
        <button type="submit">Kirim</button>
      </Form>,
    );
    const input = screen.getByRole('textbox', { name: 'Anggaran' });
    await user.type(input, '60000000{Enter}');
    expect(await screen.findByText('Maksimal Rp 50.000.000')).toBeInTheDocument();
    expect(onFinish).not.toHaveBeenCalled();
    await user.clear(input);
    await user.type(input, '40000000{Enter}');
    await waitFor(() => expect(onFinish).toHaveBeenCalledWith({ budget: 40000000 }));
  }, 20000);

  it('Enter inside the range still calls onPressEnter', () => {
    const onPressEnter = vi.fn();
    render(<CurrencyInput aria-label="Nilai" max={100} defaultValue={50} onPressEnter={onPressEnter} />);
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Nilai' }), { key: 'Enter' });
    expect(onPressEnter).toHaveBeenCalledTimes(1);
  });
});

describe('CurrencyInput paste', () => {
  it('reads "1,250,000.50" without decimals as 1250000', () => {
    const onChange = vi.fn();
    render(<CurrencyInput aria-label="Nilai" onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Nilai' });
    paste(input, '1,250,000.50');
    expect(input).toHaveValue('1.250.000');
    expect(onChange).toHaveBeenLastCalledWith(1250000);
  });

  it('reads "1,250,000.50" with precision 2 as 1250000.5', () => {
    const onChange = vi.fn();
    render(<CurrencyInput aria-label="Nilai" precision={2} onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Nilai' });
    paste(input, '1,250,000.50');
    expect(input).toHaveValue('1.250.000,50');
    expect(onChange).toHaveBeenLastCalledWith(1250000.5);
  });

  it('reads "Rp 1.250.000" as 1250000', () => {
    const onChange = vi.fn();
    render(<CurrencyInput aria-label="Nilai" onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Nilai' });
    paste(input, 'Rp 1.250.000');
    expect(input).toHaveValue('1.250.000');
    expect(onChange).toHaveBeenLastCalledWith(1250000);
  });

  it('leaves the text as it was for an unclear paste and shows an example', () => {
    const onChange = vi.fn();
    id(<CurrencyInput aria-label="Nilai" precision={2} defaultValue={500} onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Nilai' });
    paste(input, '1.2.3,4,5');
    expect(input).toHaveValue('500,00');
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('Format angka tidak dikenali. Contoh: 1.250.000,50')).toBeInTheDocument();
    expect(input).toHaveAccessibleDescription(expect.stringContaining('Contoh: 1.250.000,50'));
  });

  it('does not paste into a read-only field', () => {
    const onChange = vi.fn();
    render(<CurrencyInput aria-label="Nilai" readOnly defaultValue={500} onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Nilai' });
    expect(paste(input, '1.000')).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('CurrencyInput refused input', () => {
  it('a minus without allowNegative is not turned into a positive number', () => {
    const onChange = vi.fn();
    id(<CurrencyInput aria-label="Nilai" defaultValue={1000} onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Nilai' });
    fireEvent.change(input, { target: { value: '-1.000' } });
    expect(input).toHaveValue('1.000');
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('Nilai minus tidak diizinkan')).toBeInTheDocument();
    paste(input, '(2.000)');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('more than 15 digits are refused instead of rounded', () => {
    const onChange = vi.fn();
    id(<CurrencyInput aria-label="Nilai" onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Nilai' });
    fireEvent.change(input, { target: { value: '1234567890123456' } });
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('Maksimal 15 digit')).toBeInTheDocument();
    fireEvent.change(input, { target: { value: '123456789012345' } });
    expect(onChange).toHaveBeenLastCalledWith(123456789012345);
    expect(screen.queryByText('Maksimal 15 digit')).toBeNull();
  });
});

describe('CurrencyInput keyboard and screen readers', () => {
  it('reads the currency symbol with the number', () => {
    render(<CurrencyInput aria-label="Harga" defaultValue={1250000} />);
    expect(screen.getByRole('textbox', { name: 'Harga' })).toHaveAccessibleDescription('Rp');
  });

  it('keeps the status icon of a status set on the field', () => {
    const { container } = render(<CurrencyInput aria-label="Harga" status="error" />);
    expect(container.querySelector('[data-slot="input-status"]')).not.toBeNull();
  });

  it('offers the full keyboard when negatives are allowed (number pads have no minus)', () => {
    render(<CurrencyInput aria-label="A" allowNegative />);
    render(<CurrencyInput aria-label="B" precision={2} />);
    expect(screen.getByRole('textbox', { name: 'A' })).toHaveAttribute('inputmode', 'text');
    expect(screen.getByRole('textbox', { name: 'B' })).toHaveAttribute('inputmode', 'decimal');
  });

  it('Delete just before a thousands dot removes the next digit', () => {
    const onChange = vi.fn();
    render(<CurrencyInput aria-label="Nilai" defaultValue={1250000} onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Nilai' });
    input.focus();
    input.setSelectionRange(1, 1);
    fireEvent.keyDown(input, { key: 'Delete' });
    expect(onChange).toHaveBeenLastCalledWith(150000);
    expect(input).toHaveValue('150.000');
  });

  it('a "." typed where decimals fit becomes the decimal comma', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<CurrencyInput aria-label="Nilai" precision={2} onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Nilai' });
    await user.type(input, '1250.5');
    expect(input).toHaveValue('1.250,5');
    expect(onChange).toHaveBeenLastCalledWith(1250.5);
  }, 20000);

  it('thousands dots typed by hand still group thousands with decimals on', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<CurrencyInput aria-label="Nilai" precision={2} onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Nilai' });
    await user.type(input, '1.250');
    expect(input).toHaveValue('1.250');
    expect(onChange).toHaveBeenLastCalledWith(1250);
  }, 20000);
});
