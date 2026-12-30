// Accounts payable page template: selection hidden by the search stays out of bulk actions, a schedule can be
// cancelled with Undo, and the payment status shows as text (at the bank, failed with Retry, paid).
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-fin-payables/01-payables.jsx';

afterEach(() => {
  act(() => message.destroy());
});

const rowOf = (number) => screen.getByRole('button', { name: number }).closest('tr');
const openReadyTab = async (user) => {
  render(<Demo />);
  await user.click(await screen.findByRole('tab', { name: /Siap bayar/ }));
  await screen.findByRole('button', { name: 'INV-2026-0611' }, { timeout: 5000 });
};

describe('accounts payable template', () => {
  it('leaves selected invoices hidden by the search out of the schedule', async () => {
    const user = userEvent.setup();
    await openReadyTab(user);
    await user.click(screen.getByRole('checkbox', { name: /INV-2026-0611/ }));
    await user.click(screen.getByRole('checkbox', { name: /INV-2026-0590/ }));
    await user.click(screen.getByRole('checkbox', { name: /INV-2026-0587/ }));
    await user.type(screen.getByPlaceholderText('Cari invoice, vendor, PO'), 'INV-2026-0611');
    expect(await screen.findByText(/2 terpilih tidak tampil karena filter/, {}, { timeout: 5000 })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Jadwalkan pembayaran/ }));
    expect(await screen.findByText('Jadwalkan 1 pembayaran')).toBeTruthy();
  }, 20000);

  it('cancels a schedule and Undo brings it back', async () => {
    const user = userEvent.setup();
    await openReadyTab(user);
    expect(within(rowOf('INV-2026-0597')).getByText(/^Terjadwal/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Aksi untuk INV-2026-0597' }));
    await user.click(await screen.findByRole('menuitem', { name: /Batalkan jadwal/ }));
    expect(await screen.findByText('Jadwal bayar INV-2026-0597 dibatalkan')).toBeTruthy();
    await waitFor(() => expect(within(rowOf('INV-2026-0597')).queryByText(/^Terjadwal/)).toBeNull());
    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    await waitFor(() => expect(within(rowOf('INV-2026-0597')).getByText(/^Terjadwal/)).toBeTruthy());
  }, 20000);

  it('shows the bank status as text and Retry sends a failed transfer again until it is paid', async () => {
    const user = userEvent.setup();
    await openReadyTab(user);
    expect(within(rowOf('INV-2026-0608')).getByText(/^Diproses bank/)).toBeTruthy();
    const failed = rowOf('INV-2026-0604');
    expect(within(failed).getByText(/Gagal: Rekening tujuan ditolak bank/)).toBeTruthy();
    await user.click(within(failed).getByRole('button', { name: 'Coba lagi' }));
    await waitFor(() => expect(within(rowOf('INV-2026-0604')).getByText(/^Diproses bank/)).toBeTruthy());
    await waitFor(() => expect(screen.queryByRole('button', { name: 'INV-2026-0604' })).toBeNull(), { timeout: 8000 });
    expect(await screen.findByText(/INV-2026-0604 dibayar/)).toBeTruthy();
  }, 20000);

  it('after holding an invoice from its Drawer, focus goes to the next row and the menu count follows', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(await screen.findByRole('button', { name: 'INV-2026-0612' }, { timeout: 5000 }));
    expect(screen.getByRole('heading', { name: 'Daftar invoice' })).toBeTruthy();
    const drawer = await screen.findByRole('dialog', { name: /INV-2026-0612/ });
    await user.click(within(drawer).getByRole('button', { name: 'Tahan' }));
    const ask = await screen.findByRole('dialog', { name: /Tahan 1 invoice/ });
    await user.click(within(ask).getByText('Faktur pajak belum diterima'));
    await user.click(within(ask).getByRole('button', { name: 'Tahan' }));
    await waitFor(() => expect(document.activeElement?.dataset.invoice).toBe('INV-2026-0610'), { timeout: 5000 });
    expect(screen.getAllByText('7 invoice perlu verifikasi').length).toBeGreaterThan(0);
  }, 20000);
});
