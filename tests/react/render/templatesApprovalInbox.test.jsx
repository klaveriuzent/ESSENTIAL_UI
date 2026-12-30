// Approval inbox page template: one clock for tiles, tabs and SLA badges; approve shows the result with Undo and
// never opens the next document by itself; a failed save keeps the document; the load / empty states.
import { afterEach, describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-approval-inbox/01-approval-inbox.jsx';

afterEach(() => {
  act(() => message.destroy());
});

const inbox = () => document.querySelector('[data-slot="approval-inbox"]');
const rows = () => Array.from(inbox().querySelectorAll('[data-slot="approval-inbox-item"]'));
const tabCount = (name) => within(screen.getByRole('tab', { name: new RegExp(`^${name}`) })).getByText(/^\d+$/).textContent;
// the value of a summary tile, found from its title
const tile = (title) => {
  const card = screen.getByText(title, { selector: '[data-slot="statistic-title"], [data-slot="statistic-title"] *' }).closest('[data-slot="statistic"]');
  return card.querySelector('[data-slot="statistic-value"]').textContent.replace(/\D/g, '');
};
const pick = async (user, label) => {
  const seg = screen.getByRole('radiogroup', { name: 'Keadaan' });
  await user.click(within(seg).getByText(label));
};

describe('approval inbox template', () => {
  it('counts urgent and past-SLA documents with the same clock as the inbox tabs', () => {
    render(<Demo />);
    expect(tile('Menunggu Anda')).toBe(tabCount('Semua'));
    expect(tile('Mendesak')).toBe(tabCount('Mendesak'));
    // one sample document is 4 hours past its deadline, whatever today is
    expect(tile('Lewat SLA')).toBe('1');
    expect(within(rows()[0]).getAllByText(/terlambat/).length).toBeGreaterThan(0);
  });

  it('approving a row shows one message with Undo; Undo brings it back', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const first = rows()[0];
    const number = within(first).getByText(/^PO-2026-000781$/).textContent;
    await user.click(within(first).getByRole('button', { name: `Setujui ${number}` }));
    expect(await screen.findByText(`${number} disetujui`, {}, { timeout: 3000 })).toBeTruthy();
    // the page does not add a second message of its own
    expect(screen.getAllByText(`${number} disetujui`)).toHaveLength(1);
    expect(rows().some((r) => r.textContent.includes(number))).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    await waitFor(() => expect(rows().some((r) => r.textContent.includes(number))).toBe(true), { timeout: 3000 });
    expect(screen.queryByText('baru saja')).toBeNull();
  }, 20000);

  it('approving from the preview shows the result and Open next instead of the next document', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(within(rows()[0]).getByText('PO-2026-000781'));
    const drawer = await screen.findByRole('dialog');
    await user.click(within(drawer).getByRole('button', { name: /^Setujui$/ }));
    expect(await within(drawer).findByText('PO-2026-000781 disetujui', {}, { timeout: 3000 })).toBeTruthy();
    expect(within(drawer).getByRole('button', { name: 'Buka berikutnya' })).toBeTruthy();
    expect(within(drawer).queryByRole('button', { name: /^Setujui$/ })).toBeNull();
    await user.click(within(drawer).getByRole('button', { name: 'Urungkan' }));
    await waitFor(() => expect(rows().some((r) => r.textContent.includes('PO-2026-000781'))).toBe(true), { timeout: 3000 });
  }, 20000);

  it('a failed save keeps the document and offers Try again', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await pick(user, 'Simpan gagal');
    await user.click(within(rows()[0]).getByText('PO-2026-000781'));
    const drawer = await screen.findByRole('dialog');
    await user.click(within(drawer).getByRole('button', { name: /^Setujui$/ }));
    expect(await within(drawer).findByText(/belum tersimpan/, {}, { timeout: 3000 })).toBeTruthy();
    expect(within(drawer).getByRole('button', { name: 'Coba lagi' })).toBeTruthy();
    expect(rows().some((r) => r.textContent.includes('PO-2026-000781'))).toBe(true);
  }, 20000);

  it('shows the loading, load failed and all done states', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await pick(user, 'Memuat');
    expect(inbox().querySelector('[aria-busy="true"]')).toBeTruthy();
    await pick(user, 'Gagal memuat');
    expect(within(inbox()).getByText('Dokumen gagal dimuat.')).toBeTruthy();
    await user.click(within(inbox()).getByRole('button', { name: 'Coba lagi' }));
    expect(rows().length).toBeGreaterThan(0);
    await pick(user, 'Kosong');
    expect(screen.getAllByText(/Semua beres/).length).toBeGreaterThan(0);
  }, 20000);

  it('a summary tile filters the list and marks itself as pressed', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const all = rows().length;
    await user.click(screen.getByRole('button', { name: 'Saring: lewat SLA' }));
    expect(rows()).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Saring: lewat SLA' }).getAttribute('aria-pressed')).toBe('true');
    expect(tile('Menunggu Anda')).toBe(String(all));
    await user.click(screen.getByRole('button', { name: 'Tampilkan semua' }));
    expect(rows()).toHaveLength(all);
  }, 20000);

  it('names the document in the reject dialog, marks the open one, and shows older decisions on request', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(within(rows()[0]).getByText('PO-2026-000781'));
    expect(rows()[0].querySelector('[aria-current="true"]')).toBeTruthy();
    const drawer = await screen.findByRole('dialog');
    await user.click(within(drawer).getByRole('button', { name: /^Tolak$/ }));
    expect(await screen.findByText('Tolak PO-2026-000781')).toBeTruthy();
    expect(screen.queryByText(/PR-2026-0401/)).toBeNull();
    fireEvent.click(screen.getByText('Lihat semua keputusan (8)'));
    expect(screen.getByText(/PR-2026-0401/)).toBeTruthy();
  }, 20000);
});
