// Settings page template: notification switches save at once with Undo, a tab with unsaved changes gets a dot,
// approval rules check the reminder against the deadline and confirm a summary before saving, the password form clears.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Modal, message } from '@/components';
import Demo from '../../../src/docs/demos/templates-settings/01-settings.jsx';

afterEach(() => {
  act(() => {
    message.destroy();
    Modal.destroyAll?.();
  });
  window.history.replaceState(null, '', '/');
});

const openTab = async (user, name) => user.click(screen.getByRole('tab', { name: new RegExp(name) }));

describe('settings template', () => {
  it('a notification switch saves at once and offers Undo; the tab has no Save button', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await openTab(user, 'Notifikasi');
    const panel = screen.getByRole('tabpanel', { name: /Notifikasi/ });
    expect(within(panel).queryByRole('button', { name: 'Simpan' })).toBeNull();
    expect(panel.textContent).toMatch(/langsung berlaku/);
    const weekly = within(panel).getByRole('switch', { name: /Ringkasan mingguan/ });
    expect(weekly.getAttribute('aria-checked')).toBe('false');
    await user.click(weekly);
    await waitFor(() => expect(weekly.getAttribute('aria-checked')).toBe('true'), { timeout: 5000 });
    expect(await screen.findByText(/Notifikasi diperbarui/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    await waitFor(() => expect(weekly.getAttribute('aria-checked')).toBe('false'));
  }, 20000);

  it('a changed profile marks its tab as unsaved until saved', async () => {
    const user = userEvent.setup();
    const { container } = render(<Demo />);
    const name = screen.getByRole('textbox', { name: /Nama lengkap/ });
    expect(container.querySelector('[data-slot="tabs-status"]')).toBeNull();
    await user.type(name, ' S');
    await waitFor(() => expect(container.querySelector('[data-slot="tabs-status"]')).toBeTruthy());
    await user.click(screen.getAllByRole('button', { name: 'Simpan' })[0]);
    await waitFor(() => expect(container.querySelector('[data-slot="tabs-status"]')).toBeNull(), { timeout: 5000 });
  }, 20000);

  it('a reminder not earlier than the deadline is refused; a valid change shows a summary first', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await openTab(user, 'Aturan persetujuan');
    const panel = screen.getByRole('tabpanel', { name: /Aturan persetujuan/ });
    expect(panel.textContent).toMatch(/Berlaku untuk semua pengguna/);
    const sla = within(panel).getByRole('spinbutton', { name: /Batas waktu persetujuan/ });
    await user.clear(sla);
    await user.type(sla, '12');
    await user.click(within(panel).getByRole('button', { name: 'Simpan' }));
    expect(await within(panel).findAllByText(/Pengingat harus lebih cepat dari batas waktu \(12 jam\)/)).toBeTruthy();

    await user.clear(sla);
    await user.type(sla, '72');
    await waitFor(() => expect(within(panel).queryByText(/Pengingat harus lebih cepat/)).toBeNull());
    await user.click(within(panel).getByRole('button', { name: 'Simpan' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(dialog.textContent).toMatch(/48 jam → 72 jam/);
    await user.click(within(dialog).getByRole('button', { name: 'Periksa lagi' }));
    await waitFor(() => expect(sla.value).toBe('72'));
  }, 20000);

  it('the password form clears after a change and names what happened', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await openTab(user, 'Keamanan');
    const panel = screen.getByRole('tabpanel', { name: /Keamanan/ });
    const current = panel.querySelector('input[autocomplete="current-password"]');
    const next = panel.querySelector('input[autocomplete="new-password"]');
    expect(panel.textContent).toMatch(/Minimal 12 karakter/);
    await user.type(current, 'lama12345');
    await user.type(next, 'empat kata baru saya');
    await user.click(within(panel).getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByText(/Kata sandi diganti/, {}, { timeout: 5000 })).toBeTruthy();
    expect(current.value).toBe('');
    expect(next.value).toBe('');
  }, 20000);

  it('Save goes off again when the saved value is typed back; a new email mentions the confirmation link', async () => {
    const user = userEvent.setup();
    const { container } = render(<Demo />);
    const email = screen.getByRole('textbox', { name: /Email/ });
    await user.type(email, 'x');
    expect(container.querySelector('[data-slot="tabs-status"]')).toBeTruthy();
    expect(screen.getByText(/tautan konfirmasi ke alamat baru/)).toBeTruthy();
    await user.type(email, '{Backspace}');
    expect(container.querySelector('[data-slot="tabs-status"]')).toBeNull();
    expect(screen.queryByText(/tautan konfirmasi/)).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Simpan' })[0].disabled).toBe(true);
  }, 20000);

  it('fills in the default rules, with Undo, and leaves saving to the user', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/?tab=persetujuan');
    render(<Demo />);
    const panel = screen.getByRole('tabpanel', { name: /Aturan persetujuan/ });
    expect(within(panel).getByRole('heading', { name: 'Aturan persetujuan' })).toBeTruthy();
    const sla = within(panel).getByRole('spinbutton', { name: /Batas waktu persetujuan/ });
    await user.clear(sla);
    await user.type(sla, '72');
    await user.click(within(panel).getByRole('button', { name: 'Kembalikan ke bawaan' }));
    await waitFor(() => expect(sla.value).toBe('48'));
    await user.click(await screen.findByRole('button', { name: 'Urungkan' }));
    await waitFor(() => expect(sla.value).toBe('72'));
  }, 20000);

  it('keeps the open tab in the address', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await openTab(user, 'Keamanan');
    expect(window.location.search).toBe('?tab=keamanan');
    act(() => {
      window.history.replaceState(null, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(screen.getByRole('tab', { name: /Profil/ }).getAttribute('aria-selected')).toBe('true');
  }, 20000);
});
