// Goods receipt page template: posting asks first and survives a failure, a list names what blocks posting,
// leaving with unsaved changes asks, a rejected delivery adds nothing, and the fill-in columns come first.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-goods-receipt/01-goods-receipt.jsx';

// most tests start in the order that is being received, as a link to it would
beforeEach(() => window.history.replaceState(null, '', '/?po=PO-2026-0224'));
afterEach(() => {
  act(() => message.destroy());
  window.history.replaceState(null, '', '/');
});

const header = () => document.querySelector('[data-slot="document-header"]');
const postButton = () => within(header()).getAllByRole('button', { name: /Posting penerimaan/ })[0];
// a closed Modal stays in the page with the hidden class (no stylesheet in the test page)
const shown = (els) => els.filter((el) => !el.closest('.hidden'));
const dialog = () => shown(screen.getAllByRole('dialog'))[0];
const noteInput = () => document.getElementById('gr_deliveryNote');

describe('goods receipt template', () => {
  it('asks in a summary dialog with Kembali focused, then posts and focuses the result', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(postButton());
    expect(await screen.findByText('Posting GR-2026-0418?')).toBeTruthy();
    expect(within(dialog()).getByText('Gudang Pusat')).toBeTruthy();
    expect(within(dialog()).getByText('3 baris barang')).toBeTruthy();
    await waitFor(() => expect(document.activeElement?.textContent).toBe('Kembali'));
    await user.click(within(dialog()).getByRole('button', { name: 'Posting' }));
    expect(await screen.findByText(/GR-2026-0418 diposting · stok Gudang Pusat bertambah/, {}, { timeout: 5000 })).toBeTruthy();
    await waitFor(() => expect(document.activeElement?.textContent).toContain('GR-2026-0418 diposting'));
    expect(within(header()).getByText('Diposting')).toBeTruthy();
  }, 20000);

  it('keeps the dialog and every input when posting fails, with Coba lagi', async () => {
    const user = userEvent.setup();
    render(<Demo keadaan="gagal posting" />);
    await user.click(postButton());
    await screen.findByText('Posting GR-2026-0418?');
    await user.click(within(dialog()).getByRole('button', { name: 'Posting' }));
    expect(await screen.findByText('Posting gagal', {}, { timeout: 5000 })).toBeTruthy();
    expect(within(dialog()).getByRole('button', { name: 'Coba lagi' })).toBeTruthy();
    expect(within(header()).getByText('Draf')).toBeTruthy();
    expect(noteInput().value).toBe('SJ/LT/1213');
  }, 20000);

  it('lists what blocks posting and takes you to the field', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    expect(screen.queryByText(/Belum bisa diposting/)).toBeNull();
    await user.clear(noteInput());
    const item = await screen.findByRole('button', { name: 'No. surat jalan belum diisi' });
    expect(screen.getByText('Belum bisa diposting: 1 hal perlu dibereskan')).toBeTruthy();
    expect(postButton().getAttribute('aria-disabled') === 'true' || postButton().disabled).toBe(true);
    await user.click(item);
    expect(document.activeElement).toBe(noteInput());
  }, 20000);

  it('asks before leaving through the breadcrumb only when something changed', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const crumb = () => screen.getAllByRole('link', { name: 'Daftar PO' })[0];
    await user.click(crumb());
    expect(screen.queryByText('Simpan perubahan sebelum pindah?')).toBeNull();
    await user.type(noteInput(), 'A');
    expect(screen.getByText('Ada perubahan yang belum disimpan')).toBeTruthy();
    await user.click(crumb());
    expect(await screen.findByText('Simpan perubahan sebelum pindah?')).toBeTruthy();
    await user.click(within(dialog()).getByRole('button', { name: 'Buang perubahan' }));
    await waitFor(() => expect(noteInput().value).toBe('SJ/LT/1213'));
    expect(screen.getByText('Belum ada perubahan')).toBeTruthy();
  }, 20000);

  it('shows Rp 0 received after the whole delivery is rejected', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(within(header()).getByRole('button', { name: /lain|More|Aksi/i }));
    await user.click(await screen.findByRole('menuitem', { name: /Tolak seluruh kiriman/ }));
    await user.click(await screen.findByRole('button', { name: 'Kemasan rusak semua' }));
    await user.click(within(dialog()).getByRole('button', { name: 'Tolak kiriman' }));
    expect(await screen.findByText('Seluruh kiriman ditolak')).toBeTruthy();
    const tile = screen.getByText('Nilai diterima kali ini').closest('[data-slot]')?.parentElement ?? document.body;
    expect(within(tile).getByText('Rp 0')).toBeTruthy();
  }, 20000);

  it('ties photos to items: a rejected item without its own photo blocks posting', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('combobox', { name: 'Barang di foto kabel-tray-penyok.jpg' }));
    await user.click(await screen.findByRole('option', { name: 'Seluruh kiriman' }));
    expect(await screen.findByRole('button', { name: 'ELK-011 Kabel tray 2 m: belum ada foto bukti barang yang ditolak' })).toBeTruthy();
  }, 20000);

  it('shows the reminder before sending it and works out how late the delivery is', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    expect(within(header()).getByText(/\(lewat 1 hari\)/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Ingatkan vendor' }));
    const text = await screen.findByRole('textbox', { name: 'Isi pesan' });
    expect(text.value).toContain('PO-2026-0224');
    expect(screen.queryByText(/^Pengingat dikirim/)).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Kirim pengingat' }));
    expect(await screen.findByText(/^Pengingat dikirim ke Taufik Hidayat/)).toBeTruthy();
  }, 20000);

  it('puts Barang and Terima sekarang first and spells out what is left', () => {
    render(<Demo />);
    const heads = screen.getAllByRole('columnheader').map((h) => h.textContent);
    expect(heads.slice(0, 2)).toEqual(['Barang', 'Terima sekarang']);
    expect(screen.getAllByText('Kurang 2').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Lengkap').length).toBeGreaterThan(0);
  });

  it('starts with picking an order, and a scanned delivery note opens its order with the note filled in', async () => {
    window.history.replaceState(null, '', '/');
    const user = userEvent.setup();
    render(<Demo />);
    const scan = screen.getByLabelText('Pindai / ketik no. PO atau surat jalan');
    await user.type(scan, 'SJ/LT/1199{Enter}');
    expect(screen.getByText(/Surat jalan SJ\/LT\/1199 sudah diterima .* di GR-2026-0402/)).toBeTruthy();
    await user.clear(scan);
    await user.type(scan, 'sj/lt/1220{Enter}');
    expect(window.location.search).toBe('?po=PO-2026-0211');
    expect(noteInput().value).toBe('SJ/LT/1220');
    expect(within(header()).getByText('GR-2026-0419')).toBeTruthy();
    expect(document.activeElement?.contains(header())).toBe(true);
    expect(document.activeElement).not.toBe(document.body);
  }, 20000);

  it('keeps a saved draft and drops discarded changes when going back to the list', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const toList = () => user.click(screen.getAllByRole('link', { name: 'Penerimaan barang' })[0]);
    await user.type(noteInput(), 'A');
    await toList();
    await user.click(within(dialog()).getByRole('button', { name: 'Simpan draf' }));
    await user.click(await screen.findByRole('button', { name: 'Lanjutkan draf PO-2026-0224' }));
    expect(noteInput().value).toBe('SJ/LT/1213A');
    await user.type(noteInput(), 'B');
    await toList();
    await user.click(within(dialog()).getByRole('button', { name: 'Buang perubahan' }));
    await user.click(await screen.findByRole('button', { name: 'Lanjutkan draf PO-2026-0224' }));
    expect(noteInput().value).toBe('SJ/LT/1213A');
  }, 20000);
});
