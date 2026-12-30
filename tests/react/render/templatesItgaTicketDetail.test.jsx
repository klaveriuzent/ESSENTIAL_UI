// Helpdesk ticket detail template: reply vs internal note, a warning before a reply @mentions a technician, sending
// waits and keeps the text on failure, Resolve stays open until it saved, and the focus lands on the new action.
import { afterEach, describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-itga-ticket-detail/01-ticket-detail.jsx';

afterEach(() => {
  act(() => message.destroy());
  window.history.replaceState(null, '', window.location.pathname);
});

const composer = () => screen.getByRole('combobox', { name: /Balasan untuk Sari Dewi|Catatan internal/ });

describe('ticket detail template', () => {
  it('names where a message goes and saves an internal note with an "Internal" label', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    expect(screen.getByRole('button', { name: /Kirim ke Sari Dewi/ })).toBeTruthy();
    await user.click(screen.getByRole('radio', { name: 'Catatan internal' }));
    expect(screen.getByText('Hanya tim IT yang melihat catatan ini, pemohon tidak.')).toBeTruthy();
    await user.type(composer(), 'Cek stok kipas pengganti');
    await user.click(screen.getByRole('button', { name: /Simpan catatan/ }));
    await screen.findByText('Catatan internal disimpan', {}, { timeout: 5000 });
    const note = screen.getByText('Cek stok kipas pengganti', { selector: 'p' });
    expect(within(note.parentElement).getByText(/Internal/)).toBeTruthy();
  }, 30000);

  it('warns before a reply to the requester @mentions a technician', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.type(composer(), 'Tolong dibantu @Yusuf Hidayat ya');
    await user.click(screen.getByRole('button', { name: /Kirim ke Sari Dewi/ }));
    expect(await screen.findByText(/Anda menyebut Yusuf Hidayat di balasan untuk pemohon/)).toBeTruthy();
    expect(composer().value).toBe('Tolong dibantu @Yusuf Hidayat ya');
    await user.click(screen.getByRole('button', { name: 'Jadikan catatan internal' }));
    expect(screen.getByRole('button', { name: /Simpan catatan/ })).toBeTruthy();
  }, 30000);

  it('keeps the reply and offers Coba lagi when sending fails', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('checkbox', { name: 'Simulasi: server gagal' }));
    await user.type(composer(), 'Laptop bisa diambil sore ini');
    await user.click(screen.getByRole('button', { name: /Kirim ke Sari Dewi/ }));
    expect(await screen.findByText('Balasan belum terkirim. Teks Anda masih ada.', {}, { timeout: 5000 })).toBeTruthy();
    expect(composer().value).toBe('Laptop bisa diambil sore ini');
    expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeTruthy();
  }, 30000);

  it('keeps Resolve open on failure, then moves the focus to Buka kembali', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('checkbox', { name: 'Simulasi: server gagal' }));
    await user.click(screen.getByRole('button', { name: 'Selesaikan' }));
    const dialog = await screen.findByRole('dialog', { name: /Selesaikan TK-2612-0507/ });
    await user.click(within(dialog).getByRole('button', { name: 'Perangkat dibersihkan' }));
    await user.click(within(dialog).getByRole('button', { name: 'Selesaikan' }));
    expect(await within(dialog).findByText(/tiket belum diselesaikan/, {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.getByRole('dialog', { name: /Selesaikan TK-2612-0507/ })).toBeTruthy();
    // the page behind the dialog is inert: tick the box off directly
    fireEvent.click(screen.getByRole('checkbox', { name: 'Simulasi: server gagal', hidden: true }));
    await user.click(within(dialog).getByRole('button', { name: 'Selesaikan' }));
    await waitFor(() => expect(document.activeElement?.textContent).toBe('Buka kembali'), { timeout: 5000 });
    expect(screen.getAllByText(/Menunggu penilaian Sari Dewi/).length).toBeGreaterThan(0);
  }, 30000);

  it('undoes waiting for the user from its message, and says that the message was already sent', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('button', { name: 'Tunggu pengguna' }));
    const dialog = await screen.findByRole('dialog', { name: /Tunggu jawaban Sari Dewi/ });
    await user.click(within(dialog).getByRole('button', { name: 'Mohon kirim foto pesan galat' }));
    await user.click(within(dialog).getByRole('button', { name: 'Kirim dan tunggu' }));
    await screen.findByText(/SLA penyelesaian dijeda sejak/, {}, { timeout: 5000 });
    await user.click(await screen.findByRole('button', { name: 'Urungkan' }));
    expect(await screen.findByText(/Pesan ke Sari Dewi tetap terkirim/)).toBeTruthy();
    expect(screen.queryByText(/SLA penyelesaian dijeda sejak/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Selesaikan' })).toBeTruthy();
  }, 30000);

  it('hands the ticket over with a note; the old technician can only take it back', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('button', { name: 'Tugaskan ulang' }));
    const dialog = await screen.findByRole('dialog', { name: /Tugaskan ulang TK-2612-0507/ });
    await user.click(within(dialog).getByRole('combobox', { name: 'Teknisi baru' }));
    await user.click(await screen.findByRole('option', { name: 'Yusuf Hidayat' }));
    await user.type(within(dialog).getByLabelText(/Catatan untuk teknisi baru/), 'Kipas sudah dibersihkan');
    await user.click(within(dialog).getByRole('button', { name: 'Tugaskan' }));
    expect(await screen.findByText(/Tiket ini dipegang Yusuf Hidayat/, {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.getByText('@Yusuf Hidayat Kipas sudah dibersihkan')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Selesaikan' })).toBeNull();
    await waitFor(() => expect(document.activeElement?.textContent).toBe('Ambil tiket'));
    await user.click(screen.getByRole('button', { name: 'Ambil tiket' }));
    expect(await screen.findByRole('button', { name: 'Selesaikan' }, { timeout: 5000 })).toBeTruthy();
  }, 30000);

  it('escalates through a form', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('button', { name: 'Aksi lain' }));
    await user.click(await screen.findByRole('menuitem', { name: /Eskalasi ke vendor servis/ }));
    const dialog = await screen.findByRole('dialog', { name: /Eskalasi TK-2612-0507/ });
    await user.click(within(dialog).getByRole('button', { name: 'Kirim ke vendor' }));
    expect((await within(dialog).findAllByText('Pilih vendor servis')).length).toBeGreaterThan(0);
    await user.click(within(dialog).getByRole('combobox', { name: /Vendor servis/ }));
    await user.click(await screen.findByRole('option', { name: 'PT Contoh Servis Komputer' }));
    await user.type(within(dialog).getByRole('textbox', { name: /Yang perlu dikerjakan/ }), 'Periksa papan induk');
    await user.click(within(dialog).getByRole('button', { name: 'Kirim ke vendor' }));
    expect(await screen.findByText('Tiket dieskalasi ke PT Contoh Servis Komputer', {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.getByText('Eskalasi ke PT Contoh Servis Komputer: Periksa papan induk')).toBeTruthy();
  }, 30000);

  it('goes back to the list, writes the year and WIB, and works out the warranty', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    expect(screen.getAllByText(/04 Des 2026, 07\.10 WIB/).length).toBeGreaterThan(0);
    expect(screen.getByText('Garansi habis')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Kembali' }));
    expect(window.location.hash).toBe('#tiket');
  }, 30000);
});
