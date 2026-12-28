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

const drawer = () => screen.queryByRole('dialog', { name: /Booking baru|Ubah booking/ });

/** Opens a new booking for today 09:00–10:00, moves it to a free room and fills in the purpose. */
async function openFilledForm(user) {
  await user.click(screen.getByRole('button', { name: 'Pesan ruang' }));
  await waitFor(() => expect(drawer()).toBeTruthy());
  // the first room is taken at 09:00 today: take a free one from the suggestions
  await user.click(within(drawer()).getByRole('button', { name: 'Ruang Rapat B' }));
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
    expect(await within(drawer()).findByText('Booking belum tersimpan', {}, { timeout: 5000 })).toBeTruthy();
    expect(within(drawer()).getByLabelText(/Keperluan/).value).toBe('Rapat kecil');
    await user.click(within(drawer()).getByRole('button', { name: 'Coba lagi' }));
    await waitFor(() => expect(drawer()).toBeNull(), { timeout: 5000 });
    expect(screen.getAllByText('Menunggu persetujuan GA').length).toBeGreaterThan(0);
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
    await user.click(await screen.findByRole('button', { name: 'Batalkan booking' }));
    expect(await screen.findByText(/belum dibatalkan: koneksi ke server terputus/, {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Batalkan Evaluasi helpdesk' })).toBeTruthy();

    await user.click(await screen.findByRole('button', { name: 'Coba lagi' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Batalkan Evaluasi helpdesk' })).toBeNull(), { timeout: 5000 });
    await user.click(await screen.findByRole('button', { name: 'Urungkan' }));
    expect(await screen.findByRole('button', { name: 'Batalkan Evaluasi helpdesk' })).toBeTruthy();
  }, 30000);
});
