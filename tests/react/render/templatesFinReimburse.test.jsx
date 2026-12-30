// Reimbursement page template: claim list with statuses, revision and paid claims, submit that stays submitted,
// leave guard with three choices, removing a line with Undo, and one error summary for fields and lines.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Modal, message } from '@/components';
import Demo from '../../../src/docs/demos/templates-fin-reimburse/01-reimburse.jsx';

afterEach(() => {
  act(() => {
    message.destroy();
    Modal.destroyAll?.();
  });
});

const titleField = () => screen.getByRole('textbox', { name: /Judul klaim/ });
const lineCount = () => screen.getAllByRole('listitem', { name: /^Baris biaya \d$/ }).length;
const menuItem = (name) => screen.getAllByRole('button', { name }).find((el) => el.closest('[data-slot="app-sidebar-menu-item"]') || el.matches('[data-slot="app-sidebar-menu-item"]'));

describe('reimbursement template', () => {
  it('"Klaim saya" lists claims with word statuses; a revision claim offers a fix, a paid claim shows the transfer date', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(menuItem(/Klaim saya/));
    expect(await screen.findByText('Perlu revisi')).toBeTruthy();
    expect(screen.getAllByText('Dibayar').length).toBeGreaterThan(0);
    expect(screen.getByText('Ditolak')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'RB-2026-0311' }));
    await user.click(await screen.findByRole('button', { name: 'Perbaiki dan ajukan ulang' }));
    expect(await screen.findByText('Perbaiki klaim ini lalu ajukan ulang')).toBeTruthy();
    expect(titleField().value).toBe('Jamuan pelanggan Cabang Surabaya');

    await user.click(menuItem(/Klaim saya/));
    await user.click(await screen.findByRole('button', { name: 'RB-2026-0284' }));
    expect((await screen.findAllByText(/^Ditransfer \d/)).length).toBeGreaterThan(0);
  }, 30000);

  it('changes ask "Simpan draf / Buang perubahan / Lanjut mengisi" before leaving; without changes the menu switches at once', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.type(titleField(), 'Kunjungan pelanggan');
    await user.click(menuItem(/Klaim saya/));
    const keep = await screen.findByRole('button', { name: 'Lanjut mengisi' });
    expect(screen.getByRole('button', { name: 'Buang perubahan' })).toBeTruthy();
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: /Simpan draf/ })).toBeTruthy();
    await user.click(keep);
    expect(titleField().value).toBe('Kunjungan pelanggan');

    await user.click(menuItem(/Klaim saya/));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Simpan draf/ }));
    expect(await screen.findByText('Perlu revisi')).toBeTruthy();
    // the saved draft keeps the title; no changes now, so the menu goes straight back
    await user.click(menuItem(/Ajukan klaim/));
    await waitFor(() => expect(titleField().value).toBe('Kunjungan pelanggan'));
    await user.click(menuItem(/Klaim saya/));
    expect(await screen.findByText('Perlu revisi')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  }, 30000);

  it('removing a line says so with "Urungkan", which puts the line and its receipt back in place', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    expect(lineCount()).toBe(3);
    await user.click(screen.getByRole('button', { name: 'Hapus baris 2' }));
    expect(lineCount()).toBe(2);
    expect(await screen.findByText(/Baris 2 dihapus beserta foto struknya/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    await waitFor(() => expect(lineCount()).toBe(3));
    expect(screen.getByRole('textbox', { name: 'Keterangan baris 2' }).value).toBe('Hotel 1 malam, kunjungan pelanggan');
    expect(screen.getByText('invoice-hotel.jpg')).toBeTruthy();
  }, 30000);

  it('one submit lists the field and line problems together in the error summary', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('button', { name: 'Ajukan' }));
    const summary = await waitFor(() => {
      const el = document.querySelector('[data-slot="form-error-summary"]');
      expect(el).toBeTruthy();
      return el;
    });
    expect(within(summary).getByText('Judul wajib diisi')).toBeTruthy();
    expect(within(summary).getByText(/Baris 3 belum lengkap: foto struk/)).toBeTruthy();
    // the meal line is over its limit, so the note is asked for in the same pass
    expect(within(summary).getByText(/Jelaskan biaya/)).toBeTruthy();
  }, 30000);

  it('after submitting, closing the message keeps the claim submitted and locked, with "Tarik kembali"', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('button', { name: 'Hapus baris 3' }));
    await user.type(titleField(), 'Kunjungan pelanggan Bandung');
    await user.click(screen.getByRole('button', { name: 'Ajukan' }));
    expect(await screen.findByRole('button', { name: /Mengajukan/ })).toBeTruthy();
    const alert = await screen.findByText(/Klaim RB-2026-0324 "Kunjungan pelanggan Bandung" diajukan/, {}, { timeout: 5000 });
    const close = alert.closest('[role="alert"], [data-slot="alert"]')?.querySelector('[data-slot="alert-close"], button[aria-label]');
    await user.click(close);
    await waitFor(() => expect(screen.queryByText(/"Kunjungan pelanggan Bandung" diajukan/)).toBeNull());
    expect(screen.getAllByText('Menunggu persetujuan').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: 'Ajukan' })).toBeNull();
    expect(titleField().disabled).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Tarik kembali' }));
    await waitFor(() => expect(titleField().disabled).toBe(false));
    expect(screen.getByRole('button', { name: 'Ajukan' })).toBeTruthy();
  }, 30000);

  it('the visible label of a line field goes to that field', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const line = screen.getByRole('listitem', { name: 'Baris biaya 2' });
    for (const [label, name] of [
      ['Keterangan', 'Keterangan baris 2'],
      ['Jumlah', 'Jumlah baris 2'],
      ['Jumlah malam', 'Jumlah malam baris 2'],
      ['Kategori', 'Kategori baris 2'],
      ['Tanggal', 'Tanggal baris 2'],
    ]) {
      const el = within(line).getByText(label, { selector: 'label' });
      await user.click(el);
      expect(document.getElementById(el.htmlFor), name).toBe(within(line).getByLabelText(name));
    }
  }, 20000);

  it('a claim above Rp 5.000.000 names the finance director in the result', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('button', { name: 'Hapus baris 3' }));
    await user.type(titleField(), 'Kunjungan pelanggan Bandung');
    const amount = screen.getByRole('textbox', { name: 'Jumlah baris 1' });
    await user.clear(amount);
    await user.type(amount, '6000000');
    await user.click(screen.getByRole('button', { name: 'Ajukan' }));
    expect(await screen.findByText(/disetujui direktur keuangan Agus Salim/, {}, { timeout: 5000 })).toBeTruthy();
  }, 30000);
});
