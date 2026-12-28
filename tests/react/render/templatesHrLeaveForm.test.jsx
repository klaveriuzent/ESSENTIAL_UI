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
    await user.click(screen.getByRole('combobox', { name: /Delegasi tugas/ }));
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
});
