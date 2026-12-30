// Item master page template: the Drawer asks before throwing input away, a failed save keeps the Drawer open,
// two empty states (nothing matches / master still empty), and bulk deactivation of selected rows.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-master-data/01-master-data.jsx';

afterEach(() => {
  act(() => message.destroy());
  window.history.replaceState(null, '', '/');
});

const drawer = () => screen.queryByRole('dialog', { name: /Tambah barang|Ubah BRG/ });
const confirmBox = () => screen.findByRole('alertdialog');

describe('item master template', () => {
  it('closes an untouched Drawer at once, but asks after a change, with Lanjut mengisi focused', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getAllByRole('button', { name: 'Tambah barang' })[0]);
    await waitFor(() => expect(drawer()).toBeTruthy());
    await user.click(within(drawer()).getByRole('button', { name: 'Batal' }));
    await waitFor(() => expect(drawer()).toBeNull());

    await user.click(screen.getAllByRole('button', { name: 'Tambah barang' })[0]);
    await waitFor(() => expect(drawer()).toBeTruthy());
    await user.type(within(drawer()).getByLabelText(/Nama barang/), 'Spidol papan');
    await user.click(within(drawer()).getByRole('button', { name: 'Batal' }));
    const ask = await confirmBox();
    expect(within(ask).getByText('Buang perubahan?')).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(within(ask).getByRole('button', { name: 'Lanjut mengisi' })));
    await user.click(within(ask).getByRole('button', { name: 'Lanjut mengisi' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(drawer()).toBeTruthy();
    expect(within(drawer()).getByLabelText(/Nama barang/).value).toBe('Spidol papan');

    await user.keyboard('{Escape}');
    await user.click(within(await confirmBox()).getByRole('button', { name: 'Buang perubahan' }));
    await waitFor(() => expect(drawer()).toBeNull());
  }, 30000);

  it('does not close the Drawer on a click on the dark backdrop', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getAllByRole('button', { name: 'Tambah barang' })[0]);
    await waitFor(() => expect(drawer()).toBeTruthy());
    const mask = document.querySelector('[data-slot="drawer-mask"]');
    expect(mask).toBeTruthy();
    await user.click(mask);
    expect(drawer()).toBeTruthy();
  }, 20000);

  it('keeps the Drawer open with a message and the input when saving fails', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('checkbox', { name: /Simulasi: server gagal/ }));
    await user.click(screen.getByRole('button', { name: 'Ubah BRG-1001 Kertas HVS A4 80 g' }));
    await waitFor(() => expect(drawer()).toBeTruthy());
    const name = within(drawer()).getByLabelText(/Nama barang/);
    await user.clear(name);
    await user.type(name, 'Kertas HVS A4 75 g');
    await user.click(within(drawer()).getByRole('button', { name: /Simpan perubahan/ }));
    expect(await within(drawer()).findByText('Barang belum tersimpan', {}, { timeout: 5000 })).toBeTruthy();
    expect(within(drawer()).getByLabelText(/Nama barang/).value).toBe('Kertas HVS A4 75 g');
  }, 20000);

  it('names the search word and offers Hapus filter when nothing matches', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.type(screen.getByLabelText('Cari kode atau nama barang'), 'zzz');
    expect(await screen.findByText('Tidak ada barang aktif untuk «zzz»')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Hapus filter' }));
    expect(await screen.findByRole('button', { name: 'Ubah BRG-1001 Kertas HVS A4 80 g' })).toBeTruthy();
    expect(screen.getByLabelText('Cari kode atau nama barang').value).toBe('');
  }, 20000);

  it('shows Belum ada barang with Tambah barang and Impor Excel when the master is empty', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByText('Master kosong'));
    const empty = await screen.findByText(/^Belum ada barang/);
    const box = empty.closest('[role="status"]');
    expect(within(box).getByRole('button', { name: 'Tambah barang' })).toBeTruthy();
    expect(within(box).getByRole('button', { name: 'Impor Excel' })).toBeTruthy();
  }, 20000);

  it('offers Lihat when a saved item is hidden by the filters, and Lihat shows it', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('button', { name: 'Ubah BRG-1001 Kertas HVS A4 80 g' }));
    await waitFor(() => expect(drawer()).toBeTruthy());
    await user.click(within(drawer()).getByRole('switch'));
    await user.click(within(drawer()).getByRole('button', { name: /Simpan perubahan/ }));
    expect(await screen.findByText('BRG-1001 disimpan, tetapi tersembunyi oleh filter', {}, { timeout: 5000 })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Lihat' }));
    expect(await screen.findByRole('button', { name: 'Ubah BRG-1001 Kertas HVS A4 80 g' })).toBeTruthy();
    expect(screen.getByLabelText('Cari kode atau nama barang').value).toBe('BRG-1001');
  }, 20000);

  it('moves focus to the next row after deactivating a row that leaves the list', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('button', { name: 'Aksi untuk BRG-1001' }));
    await user.click(await screen.findByRole('menuitem', { name: /Nonaktifkan/ }));
    await user.click(within(await confirmBox()).getByRole('button', { name: 'Nonaktifkan' }));
    await waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toBe('Aksi untuk BRG-1002'), { timeout: 5000 });
  }, 20000);

  it('deactivates selected rows in one go after a confirmation', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('checkbox', { name: /BRG-1001/ }));
    await user.click(screen.getByRole('checkbox', { name: /BRG-1002/ }));
    await user.click(await screen.findByRole('button', { name: /Nonaktifkan \(2\)/ }));
    const title = await screen.findByText('Nonaktifkan 2 barang?');
    const box = title.closest('[role="dialog"], [role="alertdialog"], [role="tooltip"]') ?? document.body;
    await user.click(within(box).getByRole('button', { name: /^Nonaktifkan$/ }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Ubah BRG-1001 Kertas HVS A4 80 g' })).toBeNull());
    expect(screen.queryByRole('button', { name: /Ubah BRG-1002/ })).toBeNull();
    expect(await screen.findByText('2 barang dinonaktifkan')).toBeTruthy();
  }, 20000);

  it('undoes a deactivation', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('button', { name: 'Aksi untuk BRG-1001' }));
    await user.click(await screen.findByRole('menuitem', { name: /Nonaktifkan/ }));
    await user.click(within(await confirmBox()).getByRole('button', { name: 'Nonaktifkan' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: /^Ubah BRG-1001/ })).toBeNull());
    await user.click(await screen.findByRole('button', { name: 'Urungkan' }));
    expect(await screen.findByRole('button', { name: /^Ubah BRG-1001/ })).toBeTruthy();
  }, 20000);

  it('names who uses a taken code and the next free one, and writes the code in capitals', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getAllByRole('button', { name: 'Tambah barang' })[0]);
    await waitFor(() => expect(drawer()).toBeTruthy());
    const code = within(drawer()).getByLabelText(/Kode barang/);
    await user.clear(code);
    await user.type(code, 'brg-1001');
    expect(code.value).toBe('BRG-1001');
    await user.click(within(drawer()).getByRole('button', { name: 'Simpan barang' }));
    expect((await within(drawer()).findAllByText('Kode ini sudah dipakai Kertas HVS A4 80 g. Kode berikutnya yang kosong: BRG-1027')).length).toBeGreaterThan(0);
  }, 20000);

  it('deletes only an item no document uses, with Undo; the address opens the filtered list', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/?cari=stop&status=semua&kategori=tidakada');
    render(<Demo />);
    expect(screen.getByLabelText('Cari kode atau nama barang').value).toBe('stop');
    await user.click(screen.getByRole('button', { name: 'Aksi untuk BRG-1026' }));
    await user.click(await screen.findByRole('menuitem', { name: /Hapus/ }));
    await user.click(within(await confirmBox()).getByRole('button', { name: 'Hapus' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: /^Ubah BRG-1026/ })).toBeNull());
    await user.click(await screen.findByRole('button', { name: 'Urungkan' }));
    expect(await screen.findByRole('button', { name: /^Ubah BRG-1026/ })).toBeTruthy();
    await user.clear(screen.getByLabelText('Cari kode atau nama barang'));
    await user.click(screen.getByRole('button', { name: 'Aksi untuk BRG-1001' }));
    expect(await screen.findByText('Sudah dipakai di dokumen, hanya bisa dinonaktifkan')).toBeTruthy();
  }, 30000);
});
