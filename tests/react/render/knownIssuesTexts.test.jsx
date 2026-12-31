// Default texts that say what a field is for, why a button is off and which tolerance applies.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import AmountInWords from '@/components/AmountInWords/AmountInWords.tsx';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import ReasonModal from '@/components/ReasonModal/ReasonModal.tsx';
import SmartFilter from '@/components/SmartFilter/SmartFilter.tsx';
import ThreeWayMatch from '@/components/ThreeWayMatch/ThreeWayMatch.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

afterEach(() => cleanup());

const line = { key: 'a', item: 'Helm', uom: 'pcs', po: { qty: 10, price: 100 }, gr: { qty: 10 }, invoice: { qty: 10, price: 100 } };

describe('default texts', () => {
  it('ReasonModal names its field "Reason" alone and "Note" next to quick reasons', async () => {
    const { rerender } = render(<ReasonModal open title="Tolak?" />);
    expect(await screen.findByRole('textbox', { name: 'Reason' })).toBeInTheDocument();
    rerender(<ReasonModal open title="Tolak?" reasons={['Harga terlalu tinggi']} />);
    expect(screen.getByRole('textbox', { name: 'Note' })).toBeInTheDocument();
  });

  it('SmartFilter says why Apply is off while the box is empty, and not when it is disabled as a whole', () => {
    const fields = [{ key: 'status', label: 'Status', type: 'select', options: ['Pending'] }];
    const { rerender } = render(<SmartFilter fields={fields} />);
    const apply = () => screen.getByRole('button', { name: /Apply/ });
    expect(apply()).toHaveAccessibleDescription('Type what you are looking for first');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'pending' } });
    expect(apply()).not.toHaveAccessibleDescription('Type what you are looking for first');
    rerender(<SmartFilter fields={fields} disabled />);
    expect(apply()).toBeDisabled();
  });

  it.each([
    [{ qtyPercent: 1, pricePercent: 2 }, 'Toleransi: qty 1%, harga 2%'],
    [{ priceAbsolute: 5000 }, 'Toleransi: qty 0%, harga Rp 5000'],
    [{ pricePercent: 2, priceAbsolute: 5000 }, 'Toleransi: qty 0%, harga 2% atau Rp 5000'],
  ])('ThreeWayMatch names every tolerance: %j', (tolerance, text) => {
    const { container } = render(
      <ConfigProvider locale={idID}>
        <ThreeWayMatch lines={[line]} tolerance={tolerance} formatter={(v) => `Rp ${v}`} />
      </ConfigProvider>
    );
    expect(container.textContent).toContain(text);
  });

  it('AmountInWords takes a block element as label', () => {
    const { container } = render(<AmountInWords value={1000} lang="id" label={<div>Terbilang</div>} />);
    expect(container.querySelector('[data-slot="amount-in-words"]').tagName).toBe('DIV');
    expect(container.querySelector('p')).toBeNull();
  });
});
