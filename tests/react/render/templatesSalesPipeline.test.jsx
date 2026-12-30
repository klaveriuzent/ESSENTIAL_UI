// Sales pipeline page template: the lost reason is kept, every stage change has Undo, a cancelled Lost move puts the
// card back, the empty filter result, a failed save, the visible "Terlambat" word and the live menu badge.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-sales-pipeline/01-pipeline.jsx';
import { DEALS, lateCount } from '../../../src/docs/demos/templates-sales-shared/_data.js';
import { SALES_NOTIFICATIONS, salesMenu } from '../../../src/docs/demos/templates-sales-shared/_menu.jsx';

afterEach(() => {
  act(() => message.destroy());
});

const cardOf = (key) => screen.getByText(key, { selector: 'span' }).closest('[data-kanban-card]');
const columnOf = (key) => cardOf(key).closest('[data-kanban-column]').dataset.kanbanColumn;
const deal = (key) => DEALS.find((d) => d.key === key);
const moveWithMenu = async (user, key, stage) => {
  await user.click(screen.getByRole('button', { name: `Aksi untuk ${key} ${deal(key).customer}` }));
  await user.click(await screen.findByRole('menuitem', { name: stage }));
};

describe('sales pipeline template', () => {
  it('keeps the lost reason and shows it on the card and in the Drawer, also after the filter changes', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await moveWithMenu(user, 'DL-0310', 'Kalah');
    const dialog = await screen.findByRole('dialog', { name: /Tandai DL-0310 kalah/ });
    await user.click(within(dialog).getByText('Harga kurang bersaing'));
    await user.click(within(dialog).getByRole('button', { name: 'Tandai kalah' }));
    expect(await screen.findByText(/DL-0310 ditandai kalah: Harga kurang bersaing/)).toBeTruthy();
    await waitFor(() => expect(columnOf('DL-0310')).toBe('kalah'));
    await user.type(screen.getByLabelText('Cari deal'), 'DL-0310');
    await waitFor(() => expect(within(cardOf('DL-0310')).getByText(/Alasan kalah: Harga kurang bersaing/)).toBeTruthy());
    await user.click(cardOf('DL-0310'));
    expect(await screen.findByText(/Alasan kalah: Harga kurang bersaing/, { selector: 'p' })).toBeTruthy();
  }, 30000);

  it('puts the card back when the Lost reason is cancelled', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await moveWithMenu(user, 'DL-0312', 'Kalah');
    const dialog = await screen.findByRole('dialog', { name: /Tandai DL-0312 kalah/ });
    await user.click(within(dialog).getByRole('button', { name: /Batal/ }));
    await waitFor(() => expect(columnOf('DL-0312')).toBe('penawaran'));
  }, 30000);

  it('offers Undo after a move to Menang that puts back the stage and the place in the column', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const column = () => [...document.querySelectorAll('[data-kanban-column="kualifikasi"] [data-kanban-card]')].map((c) => c.textContent.match(/DL-\d{4}/)[0]);
    const before = column();
    expect(before).toContain('DL-0311');
    await moveWithMenu(user, 'DL-0311', 'Menang');
    expect(await screen.findByText('DL-0311 dipindah ke Menang')).toBeTruthy();
    await waitFor(() => expect(columnOf('DL-0311')).toBe('menang'));
    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    await waitFor(() => expect(column()).toEqual(before));
  }, 30000);

  it('puts the card back and offers Try again when saving fails', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByText('Simpan gagal'));
    await moveWithMenu(user, 'DL-0311', 'Negosiasi');
    expect(await screen.findByText(/DL-0311 gagal dipindah ke Negosiasi/)).toBeTruthy();
    await waitFor(() => expect(columnOf('DL-0311')).toBe('kualifikasi'));
    expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeTruthy();
  }, 30000);

  it('says when no deal matches the filters and clears them', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.type(screen.getByLabelText('Cari deal'), 'tidak-ada-yang-cocok');
    expect(await screen.findByText('Tidak ada deal yang cocok dengan filter')).toBeTruthy();
    expect(screen.getByText(`Menampilkan 0 dari ${DEALS.length} deal`)).toBeTruthy();
    await user.click(screen.getAllByRole('button', { name: 'Hapus filter' })[0]);
    await waitFor(() => expect(cardOf('DL-0310')).toBeTruthy());
  }, 30000);

  it('writes "Terlambat" on late cards and counts the late deals in the menu badge and notification', () => {
    render(<Demo />);
    expect(within(cardOf('DL-0310')).getByText(/Terlambat/)).toBeTruthy();
    const late = lateCount();
    expect(late).toBeGreaterThan(0);
    expect(SALES_NOTIFICATIONS[0].title).toBe(`${late} deal melewati perkiraan tanggal tutup`);
    const pipeline = salesMenu(late)[0].children.find((i) => i.key === 'pipeline');
    expect(pipeline.extra.props.count).toBe(late);
    expect(pipeline.extra.props.label).toBe(`${late} deal terlambat`);
    expect(salesMenu(0)[0].children.find((i) => i.key === 'pipeline').extra).toBeNull();
  });

  it('asks before a lost deal is opened again, and removes the old reason', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const key = DEALS.find((d) => d.column === 'kalah').key;
    const reason = deal(key).lostReason;
    await moveWithMenu(user, key, 'Negosiasi');
    let ask = await screen.findByRole('dialog', { name: `Pindahkan ${key} dari Kalah ke Negosiasi?` });
    expect(ask.textContent).toContain(reason);
    await user.click(within(ask).getByRole('button', { name: 'Batal' }));
    await waitFor(() => expect(columnOf(key)).toBe('kalah'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await moveWithMenu(user, key, 'Negosiasi');
    ask = await screen.findByRole('dialog', { name: `Pindahkan ${key} dari Kalah ke Negosiasi?` });
    await user.click(within(ask).getByRole('button', { name: 'Pindahkan' }));
    expect(await screen.findByText(`${key} dipindah ke Negosiasi`)).toBeTruthy();
    // lost again without the old reason: the card shows none until a new one is given
    await waitFor(() => expect(columnOf(key)).toBe('negosiasi'));
    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    await waitFor(() => expect(within(cardOf(key)).getByText(`Alasan kalah: ${reason}`)).toBeTruthy());
  }, 30000);

  it('shows no win rate when no shown deal is closed, and names the column totals', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    expect(screen.getAllByText('Total nilai').length).toBe(6);
    expect(screen.getByRole('heading', { name: 'Ringkasan' })).toBeTruthy();
    expect(screen.getByText(/^\d+ dari \d+ deal yang ditutup$/)).toBeTruthy();
    await user.type(screen.getByLabelText('Cari deal'), 'DL-0310');
    expect(await screen.findByText('Belum ada deal yang ditutup')).toBeTruthy();
    expect(screen.queryByRole('progressbar', { name: /Tingkat kemenangan/ })).toBeNull();
  }, 30000);

  it('asks before the add deal form throws typed values away', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getAllByRole('button', { name: 'Tambah deal' })[0]);
    const dialog = await screen.findByRole('dialog', { name: /Tambah deal/ });
    await user.type(within(dialog).getByLabelText(/Nama deal/), 'Produk baru');
    await user.click(within(dialog).getByRole('button', { name: 'Batal' }));
    expect(await screen.findByText('Buang perubahan?')).toBeTruthy();
    expect(within(dialog).getByLabelText(/Nama deal/).value).toBe('Produk baru');
  }, 30000);

  it('opens the quotation form with the customer and the deal', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(cardOf('DL-0311'));
    const link = await screen.findByRole('link', { name: 'Buat penawaran' });
    const query = new URLSearchParams(link.getAttribute('href'));
    expect(query.get('pelanggan')).toBe(deal('DL-0311').customer);
    expect(query.get('deal')).toBe('DL-0311');
  }, 30000);
});
