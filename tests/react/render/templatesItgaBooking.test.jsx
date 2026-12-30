// Room booking page template: saving waits and checks for clashes again, a slot taken by someone else or a network
// failure keeps the Drawer open with the input, a changed form asks before closing, and a cancel can be undone.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-itga-booking/01-booking.jsx';

afterEach(() => {
  act(() => message.destroy());
});

const drawer = () => screen.queryByRole('dialog', { name: /Pemesanan baru|Ubah pemesanan/ });

/** Opens a new booking for today 09:00–10:00, moves it to a free room and fills in the purpose. */
async function openFilledForm(user) {
  await user.click(screen.getByRole('button', { name: 'Pesan ruang' }));
  await waitFor(() => expect(drawer()).toBeTruthy());
  // the first room is taken at 09:00 today: take a free one from the suggestions
  await user.click(within(drawer()).getByRole('button', { name: /^Ruang Rapat B ·/ }));
  await user.type(within(drawer()).getByLabelText(/Keperluan/), 'Rapat kecil');
}

describe('room booking template', () => {
  it('keeps the form when someone else just took the slot, and moves focus to the message', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByText('Slot direbut orang lain'));
    await openFilledForm(user);
    await user.click(within(drawer()).getByRole('button', { name: 'Pesan' }));
    expect(within(drawer()).getByRole('button', { name: /Menyimpan/ })).toBeTruthy();
    const title = await within(drawer()).findByText('Slot ini baru saja dipesan orang lain', {}, { timeout: 5000 });
    expect(drawer()).toBeTruthy();
    expect(within(drawer()).getByLabelText(/Keperluan/).value).toBe('Rapat kecil');
    await waitFor(() => expect(document.activeElement?.contains(title)).toBe(true));
  }, 30000);

  it('offers Coba lagi after a network failure, then saves and marks GA approval', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByText('Jaringan putus'));
    await openFilledForm(user);
    await user.click(within(drawer()).getByRole('checkbox', { name: 'Konsumsi' }));
    await user.click(within(drawer()).getByRole('button', { name: 'Pesan' }));
    expect(await within(drawer()).findByText('Pemesanan belum tersimpan', {}, { timeout: 5000 })).toBeTruthy();
    expect(within(drawer()).getByLabelText(/Keperluan/).value).toBe('Rapat kecil');
    await user.click(within(drawer()).getByRole('button', { name: 'Coba lagi' }));
    await waitFor(() => expect(drawer()).toBeNull(), { timeout: 5000 });
    expect(screen.getAllByText('Menunggu persetujuan Bagian Umum').length).toBeGreaterThan(0);
  }, 30000);

  it('asks before throwing away a changed form', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await openFilledForm(user);
    await user.click(within(drawer()).getByRole('button', { name: 'Batal' }));
    const ask = await screen.findByRole('alertdialog');
    expect(within(ask).getByText('Buang perubahan?')).toBeTruthy();
    await user.click(within(ask).getByRole('button', { name: 'Buang perubahan' }));
    await waitFor(() => expect(drawer()).toBeNull());
  }, 30000);

  it('cancels a booking with an undo, and offers Coba lagi when the cancel fails', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByText('Jaringan putus'));
    await user.click(screen.getByRole('button', { name: 'Batalkan Evaluasi helpdesk' }));
    await user.click(await screen.findByRole('button', { name: 'Batalkan pemesanan' }));
    expect(await screen.findByText(/belum dibatalkan: koneksi ke server terputus/, {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Batalkan Evaluasi helpdesk' })).toBeTruthy();

    await user.click(await screen.findByRole('button', { name: 'Coba lagi' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Batalkan Evaluasi helpdesk' })).toBeNull(), { timeout: 5000 });
    await user.click(await screen.findByRole('button', { name: 'Urungkan' }));
    expect(await screen.findByRole('button', { name: 'Batalkan Evaluasi helpdesk' })).toBeTruthy();
  }, 30000);

  it('keeps the button active with a clash and moves the focus to the clash message', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('button', { name: 'Pesan ruang' }));
    await waitFor(() => expect(drawer()).toBeTruthy());
    await user.type(within(drawer()).getByLabelText(/Keperluan/), 'Rapat kecil');
    const button = within(drawer()).getByRole('button', { name: 'Pesan' });
    expect(button.disabled).toBe(false);
    await user.click(button);
    const title = within(drawer()).getByText('Bentrok dengan 1 pemesanan');
    await waitFor(() => expect(document.activeElement?.contains(title)).toBe(true));
    expect(document.activeElement).not.toBe(document.body);
    expect(within(drawer()).getAllByText(/09\.00–10\.00 WIB/).length).toBeGreaterThan(0);
  }, 30000);

  it('repeats a booking every week, names the dates that clash and can skip them', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    // Ruang Rapat A, Friday 4 Dec 09.00: taken on the first date only
    await user.click(screen.getByRole('button', { name: 'Pesan ruang' }));
    await waitFor(() => expect(drawer()).toBeTruthy());
    await user.type(within(drawer()).getByLabelText(/Keperluan/), 'Rapat mingguan');
    await user.click(within(drawer()).getByRole('radio', { name: 'Setiap minggu' }));
    const until = await within(drawer()).findByLabelText(/Ulangi sampai tanggal/);
    await user.type(until, '18/12/2026{Enter}');
    expect(await within(drawer()).findByText('Bentrok di 1 dari 3 tanggal')).toBeTruthy();
    await user.click(within(drawer()).getByRole('button', { name: 'Lewati 1 tanggal yang bentrok' }));
    expect(within(drawer()).getByText('1 tanggal yang bentrok dilewati')).toBeTruthy();
    await user.click(within(drawer()).getByRole('button', { name: 'Pesan' }));
    await waitFor(() => expect(drawer()).toBeNull(), { timeout: 5000 });
    expect(screen.getByText('Ruang Rapat A dipesan untuk 2 tanggal')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Ubah Rapat mingguan' })).toHaveLength(2);
  }, 30000);

  it('offers larger free rooms when the room is too small', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await openFilledForm(user);
    await user.type(within(drawer()).getByLabelText(/Peserta/), Array.from({ length: 13 }, (_, i) => `p${i},`).join(''));
    expect(await within(drawer()).findByText('Ruang Rapat B hanya untuk 12 orang')).toBeTruthy();
    await user.click(within(drawer()).getByRole('button', { name: /^Ruang Rapat Besar/ }));
    expect(within(drawer()).queryByText(/hanya untuk/)).toBeNull();
  }, 30000);

  it('offers to book when there is nothing in my list', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    for (;;) {
      const [next] = screen.queryAllByRole('button', { name: /^Batalkan (?!pemesanan)/ });
      if (!next) break;
      await user.click(next);
      await user.click(await screen.findByRole('button', { name: 'Batalkan pemesanan' }));
      await waitFor(() => expect(next.isConnected).toBe(false), { timeout: 5000 });
    }
    expect(screen.getByText('Belum ada pemesanan yang akan datang')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Pesan ruang' })).toHaveLength(2);
  }, 30000);
});
