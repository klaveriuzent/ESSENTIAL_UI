// Purchase request list page template: delete and bulk approve with Undo, selection hidden by filters,
// list -> detail -> back keeps the tab, and the browser tab title from the shared frame.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-pr-list/01-pr-list.jsx';

afterEach(() => {
  act(() => message.destroy());
  window.history.replaceState(null, '', window.location.pathname);
});

const rowOf = (number) => screen.getByRole('link', { name: number }).closest('tr');
const statusOf = (number) => within(rowOf(number)).getByText(/^(Draft|Diajukan|Disetujui|Ditolak|Revisi)$/).textContent;

describe('purchase request list template', () => {
  it('names the browser tab after the page and puts the old title back on unmount', () => {
    document.title = 'Sebelumnya';
    const { unmount } = render(<Demo />);
    expect(document.title).toBe('Daftar PR · E-Procurement');
    unmount();
    expect(document.title).toBe('Sebelumnya');
  });

  it('deletes a draft with Undo that brings the row back', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('button', { name: 'Aksi untuk PR-2026-0157' }));
    await user.click(await screen.findByRole('menuitem', { name: /Hapus/ }));
    await waitFor(() => expect(screen.queryByRole('link', { name: 'PR-2026-0157' })).toBeNull());
    expect(await screen.findByText('PR-2026-0157 dihapus')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    expect(await screen.findByRole('link', { name: 'PR-2026-0157' })).toBeTruthy();
  }, 20000);

  it('asks before a bulk approve, names the requests, and Undo puts them back to Diajukan', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('checkbox', { name: /PR-2026-0160/ }));
    await user.click(screen.getByRole('checkbox', { name: /PR-2026-0155/ }));
    await user.click(await screen.findByRole('button', { name: /Setujui \(2\)/ }));
    expect(await screen.findByText('Setujui 2 PR?')).toBeTruthy();
    expect(screen.getByText('PR-2026-0160, PR-2026-0155')).toBeTruthy();
    const confirmBox = screen.getByText('Setujui 2 PR?').closest('[role="dialog"], [role="alertdialog"], [role="tooltip"]') ?? document.body;
    await user.click(within(confirmBox).getByRole('button', { name: /^Setujui$/ }));
    await waitFor(() => expect(statusOf('PR-2026-0160')).toBe('Disetujui'));
    expect(statusOf('PR-2026-0155')).toBe('Disetujui');
    await user.click(await screen.findByRole('button', { name: 'Urungkan' }));
    await waitFor(() => expect(statusOf('PR-2026-0160')).toBe('Diajukan'));
    expect(statusOf('PR-2026-0155')).toBe('Diajukan');
  }, 20000);

  it('says how many selected requests the search hides and leaves them out of the actions', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('checkbox', { name: /PR-2026-0160/ }));
    await user.click(screen.getByRole('checkbox', { name: /PR-2026-0155/ }));
    await user.type(screen.getByPlaceholderText('Cari nomor, judul, pemohon'), 'tidak-ada-yang-cocok');
    expect(await screen.findByText('2 tersembunyi oleh filter', {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Setujui \(0\)/ }).disabled).toBe(true);
    expect(screen.getByText(/Tidak ada PR yang cocok/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Hapus filter' }));
    expect(await screen.findByRole('button', { name: /Setujui \(2\)/ })).toBeTruthy();
  }, 20000);

  it('shows the data time, counts the waiting requests in the menu and offers to export every filtered row', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    expect(screen.getByText('Data per 4 Des 2026, 09.00 WIB').className).not.toMatch(/sr-only/);
    const waiting = Number(screen.getByRole('tab', { name: /^Diajukan/ }).textContent.replace(/\D/g, ''));
    expect(screen.getAllByText(`${waiting} PR menunggu persetujuan`).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Ekspor semua hasil (36)' })).toBeTruthy();
    await user.click(screen.getByRole('tab', { name: /^Diajukan/ }));
    expect(screen.getByRole('button', { name: `Ekspor semua hasil (${waiting})` })).toBeTruthy();
  }, 20000);

  it('opens the detail from the request number and goes back to the same tab', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('tab', { name: /^Diajukan/ }));
    await user.click(screen.getByRole('link', { name: 'PR-2026-0160' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'PR-2026-0160' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Kembali ke daftar' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Daftar PR' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /^Diajukan/ }).getAttribute('aria-selected')).toBe('true');
  }, 20000);
});
