// Purchase order form page template: one h1, Undo after unticking a request, the error summary, the summary
// dialog with a failed send and Try again, and the lock after issuing until "Ubah PO".
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-po-form/01-po-form.jsx';

afterEach(() => {
  act(() => message.destroy());
});

const prBox = (number) => screen.getByRole('checkbox', { name: new RegExp(number) });

describe('purchase order form template', () => {
  it('has one h1 and names the browser tab', () => {
    render(<Demo />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(document.title).toBe('Buat PO · E-Procurement');
  });

  it('unticking a request says how many items went and Undo brings them and the tick back', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(prBox('PR-2026-0158'));
    const note = await screen.findByText(/barang dari PR-2026-0158 dihapus/);
    expect(prBox('PR-2026-0158').checked).toBe(false);
    await user.click(within(note.closest('[role="status"]')).getByRole('button', { name: 'Urungkan' }));
    await waitFor(() => expect(prBox('PR-2026-0158').checked).toBe(true));
    expect(screen.queryByText(/barang dari PR-2026-0158 dihapus/)).toBeNull();
  }, 20000);

  it('the breadcrumb and the side menu ask before leaving with unsaved changes', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const before = window.location.hash;
    await user.click(prBox('PR-2026-0158'));
    await user.click(screen.getByRole('link', { name: 'Daftar PO' }));
    await user.click(await screen.findByRole('button', { name: 'Lanjut mengisi' }));
    expect(window.location.hash).toBe(before);
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Buang perubahan' })).toBeNull());
    await user.click(screen.getAllByRole('button', { name: /Penerimaan barang/ })[0]);
    expect(await screen.findByRole('button', { name: 'Buang perubahan' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Lanjut mengisi' }));
    expect(prBox('PR-2026-0158').checked).toBe(false);
  }, 20000);

  it('says in words that a request is outside what the vendor supplies', () => {
    render(<Demo />);
    const row = prBox('PR-2026-0158').closest('tr');
    const other = screen.getAllByText('di luar pasokan vendor')[0].closest('tr');
    expect(other).toBeTruthy();
    expect(row).toBeTruthy();
  });

  it('a submit with an error shows a linked summary with the focus and opens no dialog', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(prBox('PR-2026-0133'));
    await user.click(prBox('PR-2026-0158'));
    await user.click(screen.getByRole('button', { name: /Terbitkan PO|Ajukan persetujuan/ }));
    const link = await screen.findByRole('link', { name: 'Pilih minimal satu PR atau tambah barang' });
    await waitFor(() => expect(link.closest('[data-slot="form-error-summary"]')).toBe(document.activeElement));
    expect(screen.queryByRole('dialog')).toBeNull();
  }, 20000);

  it('confirms first, offers Try again after a failure, then locks the order until it is reopened', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('button', { name: /Terbitkan PO|Ajukan persetujuan/ }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Total PO')).toBeTruthy();
    await user.click(within(dialog).getByRole('checkbox', { name: /server tidak menjawab/ }));
    await user.click(within(dialog).getByRole('button', { name: /^(Terbitkan|Ajukan)$/ }));
    expect(await within(dialog).findByText(/belum terkirim/, {}, { timeout: 5000 })).toBeTruthy();
    await user.click(within(dialog).getByRole('checkbox', { name: /server tidak menjawab/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Coba lagi' }));
    await screen.findAllByRole('button', { name: 'Ubah PO' }, { timeout: 5000 });
    // locked: no submit button, request ticks disabled, Ubah PO reopens it as a draft
    expect(screen.queryByRole('button', { name: /Terbitkan PO|Ajukan persetujuan/ })).toBeNull();
    expect(prBox('PR-2026-0133').disabled).toBe(true);
    await user.click(screen.getAllByRole('button', { name: 'Ubah PO' })[0]);
    const ask = await screen.findByRole('alertdialog');
    await user.click(within(ask).getByRole('button', { name: 'Ubah PO' }));
    expect(await screen.findByRole('button', { name: /Terbitkan PO|Ajukan persetujuan/ })).toBeTruthy();
    expect(prBox('PR-2026-0133').disabled).toBe(false);
  }, 30000);
});
