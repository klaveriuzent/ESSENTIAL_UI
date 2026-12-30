// HR dashboard template: the leave queue comes right after the KPIs, KPIs open their lists, the attendance KPI matches
// its sparkline, leave types stay hidden from non-HR viewers, unpaid leave is not grey, and one card can fail alone.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-hr-dashboard/01-dashboard.jsx';
import { LEAVES } from '../../../src/docs/demos/templates-hr-shared/_data.js';

const WAITING = LEAVES.filter((l) => l.status === 'Menunggu').length;

afterEach(() => {
  act(() => message.destroy());
});

const tileOf = (title) => screen.getByText(title).closest('[data-slot="statistic"]');
const queueCard = () => screen.getByRole('heading', { name: 'Pengajuan cuti menunggu keputusan' }).closest('[data-slot="card"]');

describe('HR dashboard template', () => {
  it('puts the leave queue right after the KPIs, before the calendar and charts', () => {
    render(<Demo />);
    const queue = screen.getByRole('heading', { name: 'Pengajuan cuti menunggu keputusan' });
    const calendar = screen.getByRole('heading', { name: 'Kalender cuti tim' });
    const lastTile = tileOf('Menunggu keputusan');
    expect(lastTile.compareDocumentPosition(queue) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(queue.compareDocumentPosition(calendar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(queueCard()).getByText(new RegExp(`^5 dari ${WAITING} pengajuan`))).toBeTruthy();
  });

  it('links the waiting KPI and "Lihat semua" to the list filtered on Menunggu, never to #', () => {
    render(<Demo />);
    expect(screen.getByRole('link', { name: 'Lihat pengajuan menunggu' }).getAttribute('href')).toBe('#/cuti?status=Menunggu&urut=sisa-sla');
    expect(screen.getByRole('link', { name: 'Lihat semua' }).getAttribute('href')).toBe('#/cuti?status=Menunggu&urut=sisa-sla');
    for (const el of [queueCard(), tileOf('Menunggu keputusan').closest('[data-slot="card"]')]) expect(el.querySelector('a[href="#"]')).toBeNull();
  });

  it('shows the attendance KPI as the last sparkline point and compares it with the stated average', () => {
    render(<Demo />);
    const tile = screen.getAllByText('Kehadiran hari ini').map((el) => el.closest('[data-slot="statistic"]')).find(Boolean);
    expect(tile.textContent).toMatch(/96,4\s*%/);
    // 11 working days before today average 95,98%: 96,4 - 95,98 = 0,4 points
    expect(within(tile).getByText(/dibanding rata-rata 11 hari kerja sebelumnya \(96%\)/)).toBeTruthy();
    expect(within(tile).getAllByText(/0,4 poin/).length).toBeGreaterThan(0);
    expect(screen.getByLabelText(/hari ini 96,4%/)).toBeTruthy();
  });

  it('hides sick and maternity leave from non-HR viewers, and shows them to HR', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    expect(screen.queryByText(/sakit/i)).toBeNull();
    expect(screen.queryByText(/melahirkan/i)).toBeNull();
    await user.click(screen.getByRole('radio', { name: 'Staf SDM' }));
    expect(screen.getAllByText(/melahirkan/i).length).toBeGreaterThan(0);
    expect(screen.getByText('2 pengajuan sakit untuk hari ini belum diputuskan')).toBeTruthy();
  }, 20000);

  it('gives unpaid leave its own color, not the grey of undecided requests', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('radio', { name: 'Staf SDM' }));
    const legend = screen.getByRole('list', { name: 'Keterangan warna' });
    const unpaid = within(legend).getByText('Cuti tanpa upah').closest('[data-slot="tag"]') ?? within(legend).getByText('Cuti tanpa upah');
    const waiting = within(legend).getByText('(Nama) menunggu keputusan').closest('[data-slot="tag"]') ?? within(legend).getByText('(Nama) menunggu keputusan');
    expect(unpaid.className + unpaid.getAttribute('style')).not.toBe(waiting.className + waiting.getAttribute('style'));
  }, 20000);

  it('approves a request from the queue and updates the waiting count', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    // sick leave does not use the annual balance, so it can always be approved
    const first = within(queueCard()).getByRole('button', { name: 'Setujui cuti Galih Ramadhan' });
    await user.click(first);
    await waitFor(() => expect(within(queueCard()).getByText(new RegExp(`^5 dari ${WAITING - 1} pengajuan`))).toBeTruthy());
  }, 20000);

  it('lets one card fail while the others still show, and retries it', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('radio', { name: 'Gagal sebagian' }));
    expect(screen.getByText('Daftar yang cuti hari ini tidak bisa dimuat.')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Pengajuan cuti menunggu keputusan' })).toBeTruthy();
    const card = screen.getByText('Daftar yang cuti hari ini tidak bisa dimuat.').closest('[data-slot="card"]');
    await user.click(within(card).getByRole('button', { name: 'Coba lagi' }));
    await waitFor(() => expect(screen.queryByText('Daftar yang cuti hari ini tidak bisa dimuat.')).toBeNull());
  }, 20000);

  it('says so when nobody is on leave and nothing waits', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('radio', { name: 'Kosong' }));
    expect(screen.getByText('Tidak ada yang cuti hari ini.')).toBeTruthy();
    expect(screen.getByText('Tidak ada pengajuan cuti yang menunggu keputusan')).toBeTruthy();
  }, 20000);

  it('names a holiday in the date panel with who is on leave, and marks the running week and the headcount change', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    expect(within(tileOf('Jumlah karyawan')).getAllByText(/3 orang/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Minggu 30 Nov–4 Des masih berjalan/)).toBeTruthy();
    const day = document.querySelector('[data-date="2026-12-25"]') ?? screen.getAllByText('25')[0];
    await user.click(day);
    expect(await screen.findByText(/25 Des 2026 · Hari libur \(Hari Raya Natal\) · \d+ orang cuti/)).toBeTruthy();
  }, 20000);
});
