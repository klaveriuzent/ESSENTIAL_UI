// Purchasing report template: a running period counts up to today and compares with an equally long range,
// the data time shows above the KPIs, the Pie draws at most five slices, and the failed / empty states offer a way out.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-report/01-report.jsx';

afterEach(() => {
  act(() => message.destroy());
  window.history.replaceState(null, '', '/');
});

const tileOf = (title) => screen.getAllByText(title).map((el) => el.closest('[data-slot="statistic"]')).find(Boolean);

describe('purchasing report template', () => {
  it('labels the running quarter up to today and compares it with the same days of the previous quarter', () => {
    render(<Demo />);
    expect(screen.getAllByText('Kuartal 4 2026 (s.d. 4 Des)').length).toBeGreaterThan(0);
    const total = tileOf('Total pembelian');
    expect(within(total).getByText('dibanding 1 Jul–4 Sep 2026')).toBeTruthy();
  });

  it('shows the data time above the KPIs', () => {
    render(<Demo />);
    const asOf = screen.getByText('Data per 4 Des 2026, 09.00 WIB');
    const tile = tileOf('Total pembelian');
    expect(asOf.compareDocumentPosition(tile) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('keeps a finished period whole and compares it with the whole previous period', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('combobox', { name: 'Periode' }));
    await user.click(await screen.findByRole('option', { name: 'Kuartal 3 2026' }));
    expect(within(tileOf('Total pembelian')).getByText('dibanding Kuartal 2 2026')).toBeTruthy();
    expect(screen.queryByText(/\(s\.d\. 4 Des\)/)).toBeNull();
  }, 20000);

  it('shows the failure with a reload button, and the empty state with a way out', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('radio', { name: 'Gagal' }));
    const reload = screen.getAllByRole('button', { name: /Muat ulang/ });
    expect(reload.length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /Ekspor Excel/ }).getAttribute('aria-disabled')).toBe('true');
    await user.click(screen.getByRole('radio', { name: 'Kosong' }));
    await user.click(screen.getByRole('button', { name: 'Lihat Kuartal 3 2026' }));
    expect(within(tileOf('Total pembelian')).getByText('dibanding Kuartal 2 2026')).toBeTruthy();
  }, 20000);

  it('opens the period from the address and says why there is no comparison', () => {
    window.history.replaceState(null, '', '/?periode=q2&per=vendor&departemen=IT,TidakAda');
    render(<Demo />);
    expect(screen.getByText('Tanpa perbandingan: belum ada data untuk periode sebelum Kuartal 2 2026')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Vendor' }).checked).toBe(true);
    expect(screen.getAllByText('IT').length).toBeGreaterThan(0);
    expect(screen.queryByText(/TidakAda/)).toBeNull();
  });
});
