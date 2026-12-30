// IT helpdesk ticket list page template: close with a resolution note and Undo, assign with Undo, selection hidden by
// filters, list -> detail -> back keeps the view (also in the URL), the new ticket form, and the IT & GA menu data.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-itga-tickets/01-tickets.jsx';
import { ITGA_MENU, ITGA_NOTIFICATIONS } from '../../../src/docs/demos/templates-itga-shared/_menu.jsx';
import { NEW_TICKETS, NOW, OVERDUE_TICKET, TICKETS, dayOf } from '../../../src/docs/demos/templates-itga-shared/_data.js';

afterEach(() => {
  act(() => message.destroy());
  window.history.replaceState(null, '', window.location.pathname);
});

// hidden: true, so the rows can be checked while a dialog hides the page from screen readers
const table = () => screen.getByRole('table', { name: 'Daftar tiket', hidden: true });
const rowOf = (number) => within(table()).getByRole('link', { name: number, hidden: true }).closest('tr');
const statusOf = (number) => within(rowOf(number)).getByText(/^(Baru|Dikerjakan|Menunggu pengguna|Selesai|Ditutup)$/).textContent;

describe('IT helpdesk ticket list template', () => {
  it('closes a ticket only after a resolution note, and Undo brings back the status and technician', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    // TK-2612-0508: new, no technician yet; searched, so it stays in view once closed tickets sort to the end
    await user.type(screen.getByPlaceholderText('Cari nomor, judul, pemohon'), 'TK-2612-0508');
    await waitFor(() => expect(within(table()).getAllByRole('link')).toHaveLength(1));
    expect(statusOf('TK-2612-0508')).toBe('Baru');
    await user.click(within(table()).getByRole('button', { name: 'Aksi untuk TK-2612-0508' }));
    await user.click(await screen.findByRole('menuitem', { name: /Tutup tiket/ }));
    const dialog = await screen.findByRole('dialog', { name: /Tutup TK-2612-0508/ });
    expect(statusOf('TK-2612-0508')).toBe('Baru');
    await user.click(within(dialog).getByRole('button', { name: /Masalah sudah teratasi/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Tutup tiket' }));
    await waitFor(() => expect(statusOf('TK-2612-0508')).toBe('Selesai'));
    expect(within(rowOf('TK-2612-0508')).getByText('Dimas Prakoso')).toBeTruthy();
    await user.click(await screen.findByRole('button', { name: 'Urungkan' }));
    await waitFor(() => expect(statusOf('TK-2612-0508')).toBe('Baru'));
    expect(within(rowOf('TK-2612-0508')).getByRole('button', { name: 'Tugaskan TK-2612-0508' })).toBeTruthy();
  }, 30000);

  it('assigns a ticket with Undo back to Baru and no technician', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(within(rowOf('TK-2612-0496')).getByRole('button', { name: 'Tugaskan TK-2612-0496' }));
    await user.click(await screen.findByRole('menuitem', { name: /Lina Marlina/ }));
    await waitFor(() => expect(statusOf('TK-2612-0496')).toBe('Dikerjakan'));
    await user.click(await screen.findByRole('button', { name: 'Urungkan' }));
    await waitFor(() => expect(statusOf('TK-2612-0496')).toBe('Baru'));
  }, 30000);

  it('names selected tickets hidden by a quick filter and leaves them out of the bulk actions', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    // 0481 is past its SLA, 0498 and 0496 are not (the first page is sorted by time left)
    for (const n of ['TK-2612-0481', 'TK-2612-0498', 'TK-2612-0496']) await user.click(within(table()).getByRole('checkbox', { name: new RegExp(n) }));
    expect(await screen.findByRole('button', { name: /Tutup 3 tiket/ })).toBeTruthy();
    await user.click(screen.getByRole('checkbox', { name: 'Lewat SLA' }));
    expect(await screen.findByText('2 tersembunyi oleh filter', {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Tutup 1 tiket/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Tugaskan 1 tiket ke/ })).toBeTruthy();
  }, 30000);

  it('opens the detail from the ticket number, keeps the view in the URL, and goes back to it', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('tab', { name: /^Baru/ }));
    await user.click(screen.getByRole('checkbox', { name: 'Kritis & tinggi' }));
    await waitFor(() => expect(window.location.hash).toBe('#tiket?tab=Baru&cepat=urgent'));
    await user.click(within(table()).getByRole('link', { name: 'TK-2612-0508' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'TK-2612-0508' })).toBeTruthy();
    expect(window.location.hash).toBe('#tiket/TK-2612-0508');
    await user.click(screen.getByRole('button', { name: 'Kembali ke daftar' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Semua tiket' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /^Baru/ }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('checkbox', { name: 'Kritis & tinggi' }).getAttribute('aria-checked')).toBe('true');
  }, 30000);

  it('reads the view from the URL when it starts', async () => {
    window.history.replaceState(null, '', `${window.location.pathname}#tiket?tab=Selesai&cari=printer`);
    render(<Demo />);
    await waitFor(() => expect(screen.getByRole('tab', { name: /^Selesai/ }).getAttribute('aria-selected')).toBe('true'));
    expect(screen.getByPlaceholderText('Cari nomor, judul, pemohon').value).toBe('printer');
  }, 30000);

  it('"Hapus semua filter" also turns off the quick filters and the tab', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('tab', { name: /^Selesai/ }));
    await user.click(screen.getByRole('checkbox', { name: 'Lewat SLA' }));
    await user.click(screen.getByRole('button', { name: 'Hapus semua filter' }));
    expect(screen.getByRole('tab', { name: /^Semua/ }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('checkbox', { name: 'Lewat SLA' }).getAttribute('aria-checked')).toBe('false');
  }, 30000);

  it('shows the tickets of a summary card, counted with the other filters', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const card = (name) => screen.getByRole('button', { name: `Tampilkan tiket: ${name}` });
    const countOf = (name) => Number(card(name).closest('li').querySelector('.tabular-nums').textContent);
    expect(countOf('Selesai hari ini')).toBe(TICKETS.filter((t) => t.doneAt && dayOf(t.doneAt) === dayOf(NOW)).length);
    const before = countOf('Tiket terbuka');
    await user.click(screen.getByRole('checkbox', { name: 'Kritis & tinggi' }));
    expect(countOf('Tiket terbuka')).toBeLessThan(before);

    const n = countOf('Belum ditugaskan');
    await user.click(card('Belum ditugaskan'));
    expect(card('Belum ditugaskan').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('tab', { name: /^Semua/ }).textContent).toBe(`Semua${n}`);
    // one card at a time: the numbers of the cards stay the same, the list follows
    const open = countOf('Tiket terbuka');
    await user.click(card('Tiket terbuka'));
    expect(card('Belum ditugaskan').getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('tab', { name: /^Semua/ }).textContent).toBe(`Semua${open}`);
    await waitFor(() => expect(window.location.hash).toBe('#tiket?cepat=urgent%2Copen'));
  }, 30000);

  it('opens the new ticket form with category, priority meanings, description and photos', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getAllByRole('button', { name: 'Tiket baru' })[0]);
    const drawer = await screen.findByRole('dialog', { name: 'Tiket baru' });
    expect(within(drawer).getByText('Kategori')).toBeTruthy();
    expect(within(drawer).getByRole('radio', { name: /Kritis · selesai dalam 4 jam/ })).toBeTruthy();
    expect(within(drawer).getByText(/Pekerjaan banyak orang berhenti/)).toBeTruthy();
    expect(within(drawer).getByText('Uraian')).toBeTruthy();
    expect(within(drawer).getByRole('button', { name: /Tambah foto/ })).toBeTruthy();
  }, 30000);
});

describe('IT & GA menu data', () => {
  it('counts the badge from the data and names it', () => {
    const list = ITGA_MENU[0].children[1].children;
    expect(NEW_TICKETS).toBe(TICKETS.filter((t) => t.status === 'Baru').length);
    expect(list[0].extra.props.count).toBe(NEW_TICKETS);
    expect(list[0].extra.props.label).toBe(`${NEW_TICKETS} tiket baru`);
    expect(list[1].label).toBe('Ditugaskan ke saya');
  });

  it('notifications match the tickets', () => {
    expect(OVERDUE_TICKET.status).not.toBe('Selesai');
    expect(OVERDUE_TICKET.deadline).toBeLessThan(NOW);
    expect(ITGA_NOTIFICATIONS[0].title).toContain(`${OVERDUE_TICKET.number} (${OVERDUE_TICKET.priority})`);
    const replied = TICKETS.find((t) => t.number === 'TK-2612-0507');
    expect(replied.requester).toBe('Sari Dewi');
    expect(ITGA_NOTIFICATIONS[1].href).toBe('#tiket/TK-2612-0507');
  });
});
