// Audit log page template: filters live in the address, summaries name the rights that changed, search also looks in
// notes and IP addresses, and an empty log reads differently from a filter that matches nothing.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-audit-log/01-audit-log.jsx';

afterEach(() => {
  act(() => message.destroy());
  window.history.replaceState(null, '', '/');
});

const search = () => screen.getByLabelText('Cari nomor, nama, catatan, atau IP');

describe('audit log template', () => {
  it('names the rights that were added and shows the note of a decision', () => {
    render(<Demo />);
    expect(screen.getByText('Hak ditambah: Penerimaan barang (hapus), Master data (lihat)')).toBeTruthy();
    expect(screen.getByText('Status: Diajukan → Disetujui, dengan catatan “Silakan lanjut ke PO”')).toBeTruthy();
    expect(screen.getByText('Data per 04 Des 2026, 09.00 WIB')).toBeTruthy();
  });

  it('searches notes too and keeps the search in the address', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.type(search(), 'kemasan 5 liter');
    expect(screen.getByText('BRG-1014')).toBeTruthy();
    expect(screen.queryByText('BRG-1017')).toBeNull();
    expect(new URLSearchParams(window.location.search).get('cari')).toBe('kemasan 5 liter');
  }, 20000);

  it('opens a shared filter and clears it again', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/?aksi=delete&tanggal=semua');
    render(<Demo />);
    expect(screen.getByText('BRG-0998')).toBeTruthy();
    expect(screen.queryByText('BRG-1023')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Hapus filter' }));
    expect(screen.getAllByText('BRG-1023').length).toBeGreaterThan(0);
    expect(window.location.search).toBe('');
  }, 20000);

  it('tells an empty log apart from a filter that matches nothing', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('radio', { name: 'Kosong' }));
    expect(screen.getByText('Belum ada aktivitas dalam 7 hari terakhir')).toBeTruthy();
    await user.type(search(), 'zzz');
    expect(screen.getByText('Tidak ada aktivitas yang cocok dengan filter')).toBeTruthy();
  }, 20000);
});
