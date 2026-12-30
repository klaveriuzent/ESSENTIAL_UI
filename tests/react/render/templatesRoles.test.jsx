// Users & permissions page template: saving sums up the change and can be undone or retried, risky rights are marked,
// leaving with changes asks first, making someone Administrator warns, and disabled row actions say why.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-roles/01-roles.jsx';

afterEach(() => {
  act(() => message.destroy());
  window.history.replaceState(null, '', '/');
});

// a closed Modal stays in the page with the hidden class (no stylesheet in the test page)
const shown = (els) => els.filter((el) => !el.closest('.hidden'));
const dialog = () => shown(screen.getAllByRole('dialog'))[0];
const openRoles = async (user) => user.click(screen.getByRole('tab', { name: /Peran & hak akses/ }));
const approvePr = () => screen.getByRole('checkbox', { name: 'Permintaan pembelian: Setujui (berisiko)' });

describe('roles template', () => {
  it('marks risky rights for screen readers too', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await openRoles(user);
    expect(screen.getByRole('checkbox', { name: 'Permintaan pembelian: Hapus (berisiko)' })).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Pengguna & hak akses: Lihat (berisiko)' })).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Permintaan pembelian: Lihat' })).toBeTruthy();
  }, 20000);

  it('sums up the change before saving and undoes it afterwards', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await openRoles(user);
    await user.click(approvePr());
    expect(screen.getByText('1 perubahan belum disimpan')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByText('Simpan hak akses Staf Pembelian?')).toBeTruthy();
    expect(within(dialog()).getByText('+1 hak, −0 hak, berlaku untuk 4 pengguna')).toBeTruthy();
    await user.click(within(dialog()).getByRole('button', { name: 'Simpan' }));
    const undo = await screen.findByRole('button', { name: 'Urungkan' }, { timeout: 5000 });
    expect(approvePr().checked).toBe(true);
    await user.click(undo);
    await waitFor(() => expect(approvePr().checked).toBe(false));
    expect(screen.queryByText('1 perubahan belum disimpan')).toBeNull();
  }, 20000);

  it('keeps the changes when saving fails and saves on Coba lagi', async () => {
    const user = userEvent.setup();
    render(<Demo keadaan="gagal simpan" />);
    await openRoles(user);
    await user.click(approvePr());
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await screen.findByText('Simpan hak akses Staf Pembelian?');
    await user.click(within(dialog()).getByRole('button', { name: 'Simpan' }));
    const retry = await within(dialog()).findByRole('button', { name: 'Coba lagi' }, { timeout: 5000 });
    expect(within(dialog()).getByText(/Gagal menyimpan/)).toBeTruthy();
    expect(approvePr().checked).toBe(true);
    await user.click(retry);
    expect(await screen.findByRole('button', { name: 'Urungkan' }, { timeout: 5000 })).toBeTruthy();
  }, 20000);

  it('asks before leaving through the breadcrumb, and Tetap di sini stays', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await openRoles(user);
    await user.click(approvePr());
    await user.click(screen.getAllByRole('link', { name: 'Beranda' })[0]);
    expect(await screen.findByText('Simpan perubahan hak akses sebelum pindah?')).toBeTruthy();
    expect(within(dialog()).getByRole('button', { name: 'Buang perubahan' })).toBeTruthy();
    await user.click(within(dialog()).getByRole('button', { name: 'Tetap di sini' }));
    await waitFor(() => expect(screen.queryAllByRole('dialog').filter((el) => !el.closest('.hidden')).length).toBe(0));
    expect(approvePr().checked).toBe(true);
    expect(screen.getByText('1 perubahan belum disimpan')).toBeTruthy();
  }, 20000);

  it('warns with the rights gained when someone becomes Administrator, then offers Urungkan', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('button', { name: 'Aksi untuk Galih Saputro' }));
    await user.click(await screen.findByRole('menuitem', { name: /Ganti peran/ }));
    await screen.findByText('Ganti peran Galih Saputro');
    await user.click(within(dialog()).getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: 'Administrator' }));
    expect(await within(dialog()).findByText(/akan bisa mengatur semua pengguna dan hak akses/)).toBeTruthy();
    expect(within(dialog()).getAllByText('Pengguna & hak akses:').length).toBeGreaterThan(0);
    await user.click(within(dialog()).getByRole('button', { name: 'Jadikan Administrator' }));
    expect(await screen.findByText('Galih Saputro sekarang Administrator')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    expect(await screen.findByText('Galih Saputro kembali menjadi Staf Pembelian')).toBeTruthy();
  }, 20000);

  it('says why your own row actions are disabled', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('button', { name: 'Aksi untuk Hana Puspita' }));
    expect(await screen.findByText('Anda tidak bisa mengubah peran sendiri')).toBeTruthy();
    expect(screen.getByText('Anda tidak bisa menonaktifkan akun sendiri')).toBeTruthy();
  }, 20000);

  it('opens the Users tab filtered from the member link', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await openRoles(user);
    await user.click(screen.getByRole('button', { name: 'Lihat 4 pengguna' }));
    await waitFor(() => expect(screen.getByRole('tab', { name: /Pengguna/, selected: true }).textContent).toBe('Pengguna'));
    const table = screen.getByRole('table', { name: 'Daftar pengguna' });
    expect(within(table).getAllByRole('row').length).toBe(5);
    expect(within(table).getByText('Galih Saputro')).toBeTruthy();
  }, 20000);

  it('says which rights go along when Lihat is unticked, and opens the role in the address', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/?tab=peran&peran=finance');
    render(<Demo />);
    expect(screen.getByRole('heading', { name: 'Staf Keuangan' })).toBeTruthy();
    await user.click(screen.getByRole('checkbox', { name: 'Hutang usaha: Lihat' }));
    const note = screen.getByText('Hutang usaha: buat, ubah, setujui ikut dilepas, karena butuh hak lihat.');
    expect(note.closest('[role="status"]')).toBeTruthy();
  }, 20000);
});
