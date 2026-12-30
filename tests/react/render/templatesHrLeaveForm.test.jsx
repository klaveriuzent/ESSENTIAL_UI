// Leave request form page template: the error summary takes focus, Batal asks before throwing input away,
// submitting waits and ignores a second click, failure keeps the values with "Coba lagi", half a day counts 0.5.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Modal, message } from '@/components';
import Demo from '../../../src/docs/demos/templates-hr-leave-form/01-leave-form.jsx';

afterEach(() => {
  act(() => {
    message.destroy();
    Modal.destroyAll?.();
  });
  window.localStorage.clear();
});

const reasonField = () => screen.getByRole('textbox', { name: /Alasan/ });
const setDates = async (user, start, end) => {
  const [from, to] = screen.getAllByRole('combobox', { name: /Tanggal cuti/ });
  await user.clear(from);
  await user.type(from, `${start}{Enter}`);
  await user.clear(to);
  await user.type(to, `${end}{Enter}`);
};
const pickType = async (user, name) => {
  await user.click(screen.getByRole('combobox', { name: /Jenis cuti/ }));
  await user.click(await screen.findByRole('option', { name }));
};
const summaryBox = () =>
  waitFor(() => {
    const el = document.querySelector('[data-slot="form-error-summary"]');
    expect(el).toBeTruthy();
    return el;
  });

describe('leave request form template', () => {
  it('a submit without dates and reason shows a linked summary with focus, without naming a color', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const clear = document.querySelector('[data-slot="range-picker-clear"]');
    expect(clear).toBeTruthy();
    await user.click(clear);
    await user.click(screen.getByRole('button', { name: 'Ajukan' }));
    const summary = await summaryBox();
    await waitFor(() => expect(document.activeElement).toBe(summary));
    const dateLink = screen.getByRole('link', { name: 'Pilih tanggal mulai dan selesai' });
    expect(screen.getByRole('link', { name: 'Tulis alasan cuti' })).toBeTruthy();
    expect(summary.textContent).not.toMatch(/merah/);
    await user.click(dateLink);
    await waitFor(() => expect(document.activeElement?.closest('[data-slot="range-picker"]')).toBeTruthy());
  }, 20000);

  it('Batal with input asks "Buang isian?"; "Tidak" keeps it, "Buang isian" empties it', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.type(reasonField(), 'Acara keluarga');
    await user.click(screen.getByRole('button', { name: 'Batal' }));
    expect(await screen.findByText('Buang isian?')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Tidak, lanjut mengisi/ }));
    await waitFor(() => expect(screen.queryByText('Buang isian?')).toBeNull());
    expect(reasonField().value).toBe('Acara keluarga');

    await user.click(screen.getByRole('button', { name: 'Batal' }));
    await user.click(await screen.findByRole('button', { name: 'Buang isian' }));
    await waitFor(() => expect(reasonField().value).toBe(''));
  }, 20000);

  it('Batal without changes goes back right away', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('button', { name: 'Batal' }));
    expect(await screen.findByText(/kembali ke daftar Pengajuan cuti/)).toBeTruthy();
    expect(screen.queryByText('Buang isian?')).toBeNull();
  }, 20000);

  it('a failed send waits, ignores a second click, keeps the values and offers "Coba lagi"', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('combobox', { name: /Pengganti selama cuti/ }));
    await user.click(await screen.findByRole('option', { name: /Bayu Saputra/ }));
    await user.type(reasonField(), 'Acara keluarga di luar kota');
    await user.click(screen.getByRole('checkbox', { name: /server gagal/ }));
    await user.click(screen.getByRole('button', { name: 'Ajukan' }));
    expect(await screen.findByRole('button', { name: /Mengirim/ })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Mengirim/ }));
    expect(await screen.findByRole('button', { name: 'Coba lagi' }, { timeout: 5000 })).toBeTruthy();
    expect(screen.getAllByText(/belum terkirim/)).toHaveLength(1);
    expect(reasonField().value).toBe('Acara keluarga di luar kota');

    await user.click(screen.getByRole('checkbox', { name: /server gagal/ }));
    await user.click(screen.getByRole('button', { name: 'Coba lagi' }));
    expect(await screen.findByText(/menunggu persetujuan Dimas Aditya/, {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Lihat pengajuan' })).toBeTruthy();
  }, 20000);

  it('one day can be half a day: 0.5 day counts in the balance help text (6 days left after taken, waiting and approved leave)', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const [from, to] = screen.getAllByRole('combobox', { name: /Tanggal cuti/ });
    await user.clear(from);
    await user.type(from, '2026-12-14{Enter}');
    await user.clear(to);
    await user.type(to, '2026-12-14{Enter}');
    await user.click(await screen.findByRole('radio', { name: 'Setengah hari (pagi)' }));
    expect(await screen.findByText(/0,5 hari kerja\..*Sisa saldo jadi 5,5 hari/)).toBeTruthy();
  }, 20000);

  it('a holiday cannot start the leave, and its name says why', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const [from] = screen.getAllByRole('combobox', { name: /Tanggal cuti/ });
    await user.clear(from);
    await user.type(from, '2026-12-25{Enter}');
    expect(await screen.findByText(/Hari Raya Natal: hari libur/)).toBeTruthy();
  }, 20000);

  it('shows the balance now next to the balance after, per year when the leave crosses New Year', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const card = screen.getByRole('region', { name: 'Saldo cuti 2026' });
    expect(card.textContent).toMatch(/Sisa sekarang6 hari/);
    expect(card.textContent).toMatch(/Pengajuan ini-3 hari/);
    // twice: a start typed after the old end is put in order with it first
    await setDates(user, '2026-12-30', '2027-01-05');
    await setDates(user, '2026-12-30', '2027-01-05');
    const next = await screen.findByRole('region', { name: 'Saldo cuti 2027' });
    expect(next.textContent).toMatch(/Jatah 2027/);
    expect(next.textContent).toMatch(/Sisa sekarang12 hari/);
    expect(screen.getByText(/Sisa saldo 2026 jadi 4 hari, 2027 jadi 10 hari/)).toBeTruthy();
  }, 20000);

  it('suggests shorter dates or unpaid leave when the balance is too low', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await setDates(user, '2026-12-08', '2026-12-18');
    expect(await screen.findByText('Saldo cuti tahunan tidak cukup')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Pendekkan jadi 8–15 Des 2026 (6 hari)' }));
    await waitFor(() => expect(screen.queryByText('Saldo cuti tahunan tidak cukup')).toBeNull());
    expect(screen.getByText(/6 hari kerja.*Sisa saldo jadi 0 hari/)).toBeTruthy();
    expect(screen.queryByText(/Melebihi saldo cuti/)).toBeNull();
  }, 20000);

  it('marks colleagues who are on leave in the same days', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await setDates(user, '2026-12-08', '2026-12-10');
    await user.click(screen.getByRole('combobox', { name: /Pengganti selama cuti/ }));
    await user.click(await screen.findByRole('option', { name: /Bayu Saputra · Operasional · mengajukan cuti 7–11 Des 2026/ }));
    expect(await screen.findByText(/Sebaiknya pilih rekan lain/)).toBeTruthy();
  }, 20000);

  it('sets the doctor\'s note aside on another leave type and brings it back with sick leave', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await pickType(user, 'Cuti sakit');
    await user.upload(document.querySelector('input[type="file"]'), new File(['x'], 'surat-dokter.pdf', { type: 'application/pdf' }));
    expect(await screen.findByText('surat-dokter.pdf')).toBeTruthy();
    await pickType(user, 'Cuti tahunan');
    expect(await screen.findByText('Surat dokter tidak ikut dikirim untuk cuti tahunan')).toBeTruthy();
    expect(screen.queryByText('surat-dokter.pdf')).toBeNull();
    await pickType(user, 'Cuti sakit');
    expect(await screen.findByText('surat-dokter.pdf')).toBeTruthy();
  }, 20000);
});
