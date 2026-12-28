// Stock count page template: a blind count that hides the system quantity until review, filling the blanks asks
// first and can be undone, scanning a code finds the line, and submitting asks first and survives a failure.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-wh-opname/01-opname.jsx';

afterEach(() => {
  act(() => message.destroy());
});

// a closed Modal stays in the page with the hidden class (no stylesheet in the test page)
const shown = (els) => els.filter((el) => !el.closest('.hidden'));
const dialog = () => shown(screen.getAllByRole('dialog'))[0];
const grid = () => screen.getByRole('grid', { name: 'Lembar hitung SO-2026-0012' });
const columnTitles = () => within(grid()).getAllByRole('columnheader').map((h) => h.textContent);
// the phone cards: one list item per line
const card = (name) => screen.getAllByRole('listitem').find((li) => li.querySelector('.font-medium')?.textContent === name);

async function fillBlanks(user) {
  await user.click(screen.getByRole('button', { name: /Isi yang kosong = qty sistem/ }));
  await screen.findByText(/4 barang akan dianggap cocok tanpa dihitung/);
  await user.click(within(dialog()).getByRole('button', { name: 'Ya, anggap cocok' }));
}

async function pick(user, field, option) {
  await user.click(field);
  await user.click(await screen.findByRole('option', { name: option }));
}

/** Count everything, go to review, and settle the reason and recount that are still missing. */
async function toReady(user) {
  await fillBlanks(user);
  await user.click(screen.getByRole('button', { name: /Selesai hitung/ }));
  expect(await screen.findByText('Belum bisa diajukan: 2 isian perlu diperbaiki')).toBeTruthy();
  await pick(user, within(card('Kertas A-17')).getByRole('combobox', { name: 'Alasan selisih' }), 'Salah catat');
  await pick(user, within(card('Barang A-25')).getByRole('combobox', { name: 'Dihitung ulang oleh' }), 'Yusuf Hidayat');
  await waitFor(() => expect(screen.queryByText(/Belum bisa diajukan/)).toBeNull());
}

describe('stock count template', () => {
  it('hides the system quantity, difference and value while counting', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    expect(columnTitles().some((t) => /Qty sistem|Selisih|Nilai/.test(t))).toBe(false);
    expect(columnTitles().some((t) => /Qty fisik/.test(t))).toBe(true);
    expect(screen.queryByText('Barang berselisih')).toBeNull();
    await fillBlanks(user);
    await user.click(screen.getByRole('button', { name: /Selesai hitung/ }));
    await waitFor(() => expect(columnTitles().some((t) => /Qty sistem/.test(t))).toBe(true));
    expect(screen.getByText('Barang berselisih')).toBeTruthy();
  }, 30000);

  it('asks before filling the blanks with Batal focused, and Urungkan empties them again', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('button', { name: /Isi yang kosong = qty sistem/ }));
    await screen.findByText(/4 barang akan dianggap cocok tanpa dihitung/);
    await waitFor(() => expect(document.activeElement?.textContent).toBe('Batal'));
    await user.click(within(dialog()).getByRole('button', { name: 'Ya, anggap cocok' }));
    // the grid has its own Urungkan; the message's button is the one meant here
    await waitFor(() => expect(document.querySelector('[data-slot="message-action"]')?.textContent).toBe('Urungkan'));
    const undo = document.querySelector('[data-slot="message-action"]');
    expect(screen.getByText('4 barang dianggap cocok tanpa dihitung')).toBeTruthy();
    expect(screen.getAllByText('Semua barang sudah dihitung').length).toBeGreaterThan(0);
    await user.click(undo);
    expect((await screen.findAllByText('4 barang belum dihitung')).length).toBeGreaterThan(0);
  }, 30000);

  it('finds a scanned code and names a code that is not on the sheet', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const scan = screen.getByLabelText('Pindai / ketik kode barang');
    await user.type(scan, 'BRG-9999{Enter}');
    expect(await screen.findByText('Kode BRG-9999 tidak ada di lembar SO-2026-0012')).toBeTruthy();
    await user.clear(scan);
    await user.type(scan, 'brg-1036{Enter}');
    await waitFor(() => expect(document.activeElement).toBe(grid()));
    expect(scan.value).toBe('');
    expect(screen.queryByText(/tidak ada di lembar/)).toBeNull();
  }, 30000);

  it('submits from a summary with Batal focused, then locks the sheet and focuses the result', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await toReady(user);
    await user.click(screen.getByRole('button', { name: /Ajukan approval/ }));
    expect(await screen.findByText('Ajukan SO-2026-0012 untuk approval?')).toBeTruthy();
    expect(within(dialog()).getByText('Lembar akan dikunci dan tidak bisa diubah lagi selama menunggu approval.')).toBeTruthy();
    await waitFor(() => expect(document.activeElement?.textContent).toBe('Batal'));
    await user.click(within(dialog()).getByRole('button', { name: 'Ajukan' }));
    await waitFor(() => expect(document.activeElement?.textContent).toContain('Lembar hitung dikunci'), { timeout: 5000 });
    expect(screen.getByText(/Status posting: belum diposting/)).toBeTruthy();
  }, 40000);

  it('keeps the sheet open with Coba lagi when submitting fails', async () => {
    const user = userEvent.setup();
    render(<Demo keadaan="gagal kirim" />);
    await toReady(user);
    await user.click(screen.getByRole('button', { name: /Ajukan approval/ }));
    await screen.findByText('Ajukan SO-2026-0012 untuk approval?');
    await user.click(within(dialog()).getByRole('button', { name: 'Ajukan' }));
    expect(await screen.findByText('Pengajuan gagal', {}, { timeout: 5000 })).toBeTruthy();
    expect(within(dialog()).getByRole('button', { name: 'Coba lagi' })).toBeTruthy();
    expect(screen.queryByText('Lembar hitung dikunci')).toBeNull();
  }, 40000);

  it('asks before leaving with unsaved changes and saves by itself after a moment', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const crumb = () => screen.getAllByRole('link', { name: 'Gudang' })[0];
    await user.click(crumb());
    expect(screen.queryByText('Simpan perubahan sebelum pindah?')).toBeNull();
    const qty = within(card('Label D-36')).getByLabelText(/Qty fisik/);
    await user.type(qty, '280');
    expect(screen.getByText('Ada perubahan, disimpan otomatis sebentar lagi')).toBeTruthy();
    await user.click(crumb());
    expect(await screen.findByText('Simpan perubahan sebelum pindah?')).toBeTruthy();
    await user.click(within(dialog()).getByRole('button', { name: 'Kembali' }));
    expect(await screen.findByText(/^Draf disimpan pukul \d{2}[.:]\d{2}$/, {}, { timeout: 5000 })).toBeTruthy();
  }, 30000);

  it('shows the posting with its journal number', () => {
    render(<Demo keadaan="sudah diposting" />);
    expect(screen.getByText('Penyesuaian stok diposting · jurnal JP-2026-0347')).toBeTruthy();
  });
});
