// Helpdesk ticket detail template: reply vs internal note, a warning before a reply @mentions a technician, sending
// waits and keeps the text on failure, Resolve stays open until it saved, and the focus lands on the new action.
import { afterEach, describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-itga-ticket-detail/01-ticket-detail.jsx';

afterEach(() => {
  act(() => message.destroy());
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
});
