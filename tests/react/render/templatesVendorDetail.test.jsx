// Vendor profile page template: a replacement document waits for its dates (the warning stays until then), the
// expiry shown is the date typed, unblocking asks first, the tab lives in the address, and the loading / failed /
// not found / new vendor states.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-vendor-detail/01-vendor-detail.jsx';

afterEach(() => {
  act(() => message.destroy());
  window.history.replaceState(null, '', '/');
});

// a closed Modal stays in the page with the hidden class (no stylesheet in the test page)
const shown = (els) => els.filter((el) => !el.closest('.hidden'));
const dialog = () => shown(screen.getAllByRole('dialog'))[0];
const docRow = (name) => screen.getByText(name, { selector: 'span.font-medium' }).closest('tr');
const pdf = (name) => new File(['%PDF-1.4'], name, { type: 'application/pdf' });

async function uploadDomisili(user, fileName = 'domisili-2026.pdf') {
  await user.click(screen.getByRole('tab', { name: /Dokumen legal/ }));
  const input = docRow('Surat keterangan domisili').querySelector('input[type="file"]');
  await user.upload(input, pdf(fileName));
  return within(await waitFor(dialog));
}

describe('vendor profile template', () => {
  it('a replacement without dates awaits a check and the warning stays', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const d = await uploadDomisili(user);
    expect(d.getByText(/domisili-2026\.pdf/)).toBeTruthy();
    await user.click(d.getByRole('button', { name: 'Isi nanti' }));
    await waitFor(() => expect(shown(screen.queryAllByRole('dialog'))).toHaveLength(0));
    const row = docRow('Surat keterangan domisili');
    expect(within(row).getByText('Menunggu dicek')).toBeTruthy();
    expect(within(row).getByText(/Kedaluwarsa 15 hari lalu/)).toBeTruthy();
    expect(within(row).getByText(/File sebelumnya: domisili-lima-teknik\.pdf/)).toBeTruthy();
    expect(screen.getByText(/1 dokumen kedaluwarsa/)).toBeTruthy();
    expect(screen.getByText(/file baru menunggu dicek/)).toBeTruthy();
  }, 30000);

  it('shows exactly the expiry date typed from the document', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const d = await uploadDomisili(user);
    await user.type(d.getByRole('combobox', { name: 'Berlaku sampai' }), '15/03/2028');
    await user.keyboard('{Tab}');
    await user.click(d.getByRole('button', { name: 'Simpan' }));
    await waitFor(() => expect(shown(screen.queryAllByRole('dialog'))).toHaveLength(0));
    const row = docRow('Surat keterangan domisili');
    expect(within(row).getByText(/15 Mar 2028/)).toBeTruthy();
    expect(within(row).queryByText('Menunggu dicek')).toBeNull();
    expect(screen.queryByText(/dokumen kedaluwarsa/)).toBeNull();
  }, 30000);

  it('refuses a file of the wrong type', async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(<Demo />);
    await user.click(screen.getByRole('tab', { name: /Dokumen legal/ }));
    const input = docRow('Surat keterangan domisili').querySelector('input[type="file"]');
    await user.upload(input, new File(['x'], 'catatan.txt', { type: 'text/plain' }));
    expect((await screen.findAllByText(/catatan\.txt tidak bisa ditambahkan/)).length).toBeGreaterThan(0);
    expect(shown(screen.queryAllByRole('dialog'))).toHaveLength(0);
  }, 20000);

  it('keeps the tab in the address', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('tab', { name: /Riwayat PO/ }));
    expect(new URLSearchParams(window.location.search).get('tab')).toBe('po');
    await user.click(screen.getByRole('button', { name: 'Lihat dokumen' }));
    expect(new URLSearchParams(window.location.search).get('tab')).toBe('dokumen');
    expect(screen.getByRole('tab', { name: /Dokumen legal/ })).toHaveAttribute('aria-selected', 'true');
  }, 20000);

  it('asks before unblocking and records it in the notes', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('button', { name: 'Aksi lain' }));
    await user.click(await screen.findByRole('menuitem', { name: /Blokir vendor/ }));
    await user.click(await screen.findByRole('button', { name: 'Sering terlambat kirim' }));
    await user.click(within(dialog()).getByRole('button', { name: 'Blokir vendor' }));
    expect(await screen.findByText('PO baru tidak bisa dibuat selama vendor diblokir.')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Aksi lain' }));
    await user.click(await screen.findByRole('menuitem', { name: /Buka blokir/ }));
    expect(await screen.findByText(/Buka blokir CV Lima Teknik\?/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Batal' }));
    expect(screen.getByText('PO baru tidak bisa dibuat selama vendor diblokir.')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Aksi lain' }));
    await user.click(await screen.findByRole('menuitem', { name: /Buka blokir/ }));
    await user.click(await screen.findByRole('button', { name: 'Buka blokir' }));
    await waitFor(() => expect(screen.queryByText('PO baru tidak bisa dibuat selama vendor diblokir.')).toBeNull());
    await user.click(screen.getByRole('tab', { name: /Catatan evaluasi/ }));
    expect(screen.getByText(/membuka blokir vendor/)).toBeTruthy();
  }, 30000);

  it('warns before creating an order while a document has expired', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const header = screen.getByRole('heading', { name: 'CV Lima Teknik', level: 2 }).closest('div.items-start');
    await user.click(within(header).getByRole('button', { name: /^Buat PO$/ }));
    expect(await screen.findByText('Ada dokumen yang kedaluwarsa')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tetap buat PO' })).toBeTruthy();
  }, 20000);

  it('changes the contact details and Undo brings the old ones back', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('button', { name: 'Ubah data' }));
    const phone = await screen.findByRole('textbox', { name: /Telepon/ });
    await user.clear(phone);
    await user.type(phone, '(021) 555 0999');
    await user.click(screen.getByRole('button', { name: 'Simpan perubahan' }));
    expect(await screen.findByText('(021) 555 0999')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    expect(await screen.findByText('(021) 555 0227')).toBeTruthy();
  }, 20000);

  it('explains why the order count and the order history differ', () => {
    render(<Demo />);
    expect(screen.getByText(/1 PO dibatalkan tidak dihitung/)).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Riwayat PO (16)' })).toBeTruthy();
  });

  it('announces loading and shows placeholders', () => {
    render(<Demo keadaan="memuat" />);
    expect(screen.getByText('Memuat data vendor').getAttribute('role')).toBe('status');
    expect(screen.queryByRole('tab')).toBeNull();
  });

  it('a failed load offers retry and the way back; retry loads the page', async () => {
    const user = userEvent.setup();
    render(<Demo keadaan="gagal memuat" />);
    expect(screen.getByText('Data vendor gagal dimuat')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Kembali ke daftar vendor' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Coba lagi' }));
    expect(await screen.findByText('Memuat data vendor')).toBeTruthy();
    expect(await screen.findByRole('tab', { name: /Ringkasan/ }, { timeout: 5000 })).toBeTruthy();
  }, 20000);

  it('not found names the cause with retry and the way back', () => {
    render(<Demo keadaan="tidak ditemukan" />);
    expect(screen.getAllByText('Vendor tidak ditemukan').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Kembali ke daftar vendor' })).toBeTruthy();
  });

  it('a new vendor shows an empty state with one action per card', async () => {
    const user = userEvent.setup();
    render(<Demo keadaan="vendor baru" />);
    expect(screen.getByText('Belum ada PO yang selesai')).toBeTruthy();
    await user.click(screen.getByRole('tab', { name: /Riwayat PO/ }));
    expect(screen.getByText('Belum ada PO untuk vendor ini.')).toBeTruthy();
    await user.click(screen.getByRole('tab', { name: /Dokumen legal/ }));
    expect(screen.getByText(/Belum ada dokumen legal/)).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Unggah dokumen' }).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('tab', { name: /Catatan evaluasi/ }));
    expect(screen.getByText(/Belum ada catatan evaluasi/)).toBeTruthy();
  }, 20000);
});
