// Warehouse transfer page template: an error summary with links before submitting, stock checked again after the
// source changes, approval by someone else, ship and receive ask first, a receipt difference needs a reason,
// cancelling asks why, and a failed step keeps everything with "Coba lagi".
import { afterEach, describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-wh-transfer/01-transfer.jsx';

afterEach(() => {
  act(() => message.destroy());
});

// a closed Modal stays in the page with the hidden class (no stylesheet in the test page)
const shown = (els) => els.filter((el) => !el.closest('.hidden'));
const dialog = () => shown([...screen.queryAllByRole('dialog'), ...screen.queryAllByRole('alertdialog')])[0];
const firstButton = (name) => screen.getAllByRole('button', { name })[0];
const tag = () => document.querySelector('h2').parentElement;

/** Submits, lets the simulated approver approve, and returns the user. */
const toApproved = async (user) => {
  await user.click(firstButton(/Ajukan transfer/));
  await screen.findByText(/Menunggu persetujuan Lina Marlina/, {}, { timeout: 5000 });
  await user.click(screen.getByRole('button', { name: /Simulasi: Lina Marlina menyetujui/ }));
  await screen.findByText('Disetujui, siap dikirim');
};

describe('warehouse transfer template', () => {
  it('shows an error summary with links, focuses it, and a link goes to the field', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const vehicle = document.getElementById('trf_vehicle');
    await user.clear(vehicle);
    await user.click(firstButton(/Ajukan transfer/));
    const title = await screen.findByText(/Transfer belum bisa diajukan: 1 isian perlu diperbaiki/);
    await waitFor(() => expect(document.activeElement?.contains(title)).toBe(true));
    await user.click(screen.getByRole('button', { name: 'Isi nomor kendaraan' }));
    expect(document.activeElement).toBe(vehicle);
    expect(within(tag()).getByText('Draf')).toBeTruthy();
  }, 20000);

  it('checks stock again after the source warehouse changes and names the rows', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    // pick another source warehouse: the items of the list have no stock there
    await user.click(screen.getByRole('combobox', { name: 'Gudang asal' }));
    await user.click(await screen.findByRole('option', { name: 'Gudang Cabang Surabaya' }));
    await user.click(firstButton(/Ajukan transfer/));
    expect(await screen.findByRole('button', { name: 'BRG-1002: tidak ada stok di Gudang Cabang Surabaya' })).toBeTruthy();
    expect(within(tag()).getByText('Draf')).toBeTruthy();
  }, 20000);

  it('checks the destination again when the source becomes the same warehouse', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('combobox', { name: 'Gudang asal' }));
    await user.click(await screen.findByRole('option', { name: 'Gudang Cabang Jakarta' }));
    await user.tab();
    expect(await screen.findByText('Gudang tujuan harus berbeda dari gudang asal')).toBeTruthy();
  }, 20000);

  it('runs submit, approval, ship and receive with confirmations and a required difference reason', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await toApproved(user);
    // the submitter has no approve button of their own: only the simulation stands in for the approver
    expect(screen.queryByRole('button', { name: /^Setujui/ })).toBeNull();

    await user.click(firstButton(/Kirim barang/));
    expect(await screen.findByText('Kirim barang TRF-2026-0087?')).toBeTruthy();
    expect(within(dialog()).getByText('102 unit')).toBeTruthy();
    expect(within(tag()).getByText('Disetujui')).toBeTruthy();
    await user.click(within(dialog()).getByRole('button', { name: 'Kirim barang' }));
    await waitFor(() => expect(within(tag()).getByText('Dalam perjalanan')).toBeTruthy(), { timeout: 5000 });

    // one line arrives short: confirming without a reason is refused
    const grid = screen.getByRole('grid', { name: /Barang TRF-2026-0087/ });
    // first row, Jumlah diterima (third column): paste a smaller number
    fireEvent.keyDown(grid, { key: 'ArrowRight' });
    fireEvent.keyDown(grid, { key: 'ArrowRight' });
    fireEvent.paste(grid, { clipboardData: { getData: () => '18' } });
    await user.click(firstButton(/Konfirmasi diterima/));
    expect(await screen.findByRole('button', { name: 'BRG-1002: alasan selisih belum dipilih' })).toBeTruthy();
    expect(within(tag()).getByText('Dalam perjalanan')).toBeTruthy();
  }, 30000);

  it('cancels with a reason and writes it to the status and history', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(firstButton(/Batalkan transfer/));
    await user.click(await screen.findByRole('button', { name: 'Kendaraan tidak tersedia' }));
    await user.click(within(dialog()).getByRole('button', { name: 'Batalkan transfer' }));
    await waitFor(() => expect(within(tag()).getByText('Dibatalkan')).toBeTruthy(), { timeout: 5000 });
    expect(screen.getByText(/Dibatalkan oleh Dimas Wicaksono: Kendaraan tidak tersedia/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Batalkan transfer/ })).toBeNull();
  }, 20000);

  it('keeps every input and offers Coba lagi when submitting fails', async () => {
    const user = userEvent.setup();
    render(<Demo keadaan="gagal simpan" />);
    await user.click(firstButton(/Ajukan transfer/));
    expect(await screen.findByText('Pengajuan gagal', {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeTruthy();
    expect(within(tag()).getByText('Draf')).toBeTruthy();
    expect(document.getElementById('trf_vehicle').value).toBe('B 9512 KQA');
  }, 20000);
});
