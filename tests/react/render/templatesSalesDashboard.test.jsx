// Sales dashboard template: the deal numbers agree with each other, "Needs action" comes right after the KPIs,
// numbers and stages open the filtered pipeline, the period filter changes the KPIs, and one card can fail alone.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-sales-dashboard/01-dashboard.jsx';
import { DEALS, LEADERBOARD, OPEN_STAGES, UNASSIGNED_TARGET, YEAR_REVENUE, YEAR_TARGET } from '../../../src/docs/demos/templates-sales-shared/_data.js';
import { shortRupiah } from '../../../src/docs/demos/templates-shared/_data.js';

afterEach(() => {
  act(() => message.destroy());
});

const tileOf = (title) => screen.getByText(title).closest('[data-slot="statistic"]');
const wonIn = (tile) => Number(within(tile).getByText(/^\d+$/).textContent);

describe('sales dashboard template', () => {
  it('counts won deals month <= quarter <= year, the year matching the leaderboard', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const month = wonIn(tileOf('Deal menang'));
    await user.click(screen.getByRole('radio', { name: 'Kuartal ini' }));
    const quarter = wonIn(tileOf('Deal menang'));
    expect(within(tileOf('Deal menang')).getByText('dibanding 1 Jul–3 Sep')).toBeTruthy();
    await user.click(screen.getByRole('radio', { name: 'Tahun ini' }));
    const year = wonIn(tileOf('Deal menang'));
    expect(month).toBeLessThanOrEqual(quarter);
    expect(quarter).toBeLessThanOrEqual(year);
    expect(year).toBe(LEADERBOARD.reduce((s, p) => s + p.won, 0));
  }, 20000);

  it('takes the December pipeline from the open deals and warns when it is short of the remaining target', () => {
    render(<Demo />);
    const dec = DEALS.filter((d) => OPEN_STAGES.includes(d.column) && d.close.startsWith('2026-12')).reduce((s, d) => s + d.value, 0);
    expect(screen.getAllByRole('link', { name: shortRupiah(dec) }).length).toBeGreaterThan(0);
    const left = YEAR_TARGET - YEAR_REVENUE;
    if (dec < left) expect(screen.getByText(new RegExp(`kurang ${shortRupiah(left - dec).replace(/[.]/g, '\\.')} dari sisa target`))).toBeTruthy();
  });

  it('puts "Perlu ditindak" right after the KPIs, before any chart, with the late deals', () => {
    render(<Demo />);
    const action = screen.getByRole('heading', { name: 'Perlu ditindak' });
    const firstChart = screen.getByRole('heading', { name: 'Pencapaian target' });
    expect(tileOf('Rata-rata nilai deal menang').compareDocumentPosition(action) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(action.compareDocumentPosition(firstChart) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const card = action.closest('[data-slot="card"]');
    expect(within(card).getAllByRole('link', { name: /^DL-/ }).length).toBeGreaterThan(0);
  });

  it('opens the filtered pipeline from a funnel stage and a sales person', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const stage = screen.getByRole('link', { name: 'Negosiasi' });
    expect(stage.getAttribute('href')).toBe('#/pipeline?tahap=negosiasi&periode=month');
    stage.focus();
    await user.keyboard('{Enter}');
    expect(await screen.findByText(/membuka Pipeline: tahap Negosiasi/)).toBeTruthy();
    expect(screen.getByRole('link', { name: LEADERBOARD[0].name }).getAttribute('href')).toBe(`#/pipeline?pemilik=${encodeURIComponent(LEADERBOARD[0].name)}`);
  }, 20000);

  it('says the leaderboard status in words', () => {
    render(<Demo />);
    expect(screen.getAllByText(/^(Sesuai jalur|Perlu dikejar|Tertinggal)$/).length).toBeGreaterThanOrEqual(LEADERBOARD.length);
  });

  it('lets one card fail while the others still show, and reloads it', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('radio', { name: 'Gagal sebagian' }));
    expect(screen.getByText('Konversi tahap tidak bisa dimuat.')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Perlu ditindak' })).toBeTruthy();
    const card = screen.getByText('Konversi tahap tidak bisa dimuat.').closest('[data-slot="card"]');
    await user.click(within(card).getByRole('button', { name: 'Muat ulang' }));
    await waitFor(() => expect(screen.queryByText('Konversi tahap tidak bisa dimuat.')).toBeNull());
  }, 20000);

  it('says so when the period has no deals', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('radio', { name: 'Kosong' }));
    expect(screen.getByText('Belum ada deal di periode ini')).toBeTruthy();
    expect(screen.getByText('Tidak ada deal yang lewat tanggal tutup')).toBeTruthy();
  }, 20000);

  it('accounts for the whole year target, and names the comparison', () => {
    render(<Demo />);
    expect(LEADERBOARD.reduce((s, p) => s + p.target, 0) + UNASSIGNED_TARGET).toBe(YEAR_TARGET);
    expect(screen.getByText('Target yang belum dibagi ke tenaga penjualan').parentElement.textContent).toContain(shortRupiah(UNASSIGNED_TARGET));
    expect(screen.getByRole('columnheader', { name: /Dibanding 1 Jan–4 Des 2025/ })).toBeTruthy();
  });
});
