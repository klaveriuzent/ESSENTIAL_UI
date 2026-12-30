// Purchasing dashboard template: trends follow the chart data, the approval queue comes right after the KPIs,
// queue links open the filtered list / the request, the period filter changes the KPIs, and one card can fail alone.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-dashboard/01-dashboard.jsx';

afterEach(() => {
  act(() => message.destroy());
});

const tileOf = (title) => screen.getByText(title).closest('[data-slot="statistic"]');

describe('purchasing dashboard template', () => {
  it('shows falling approval time and order value as falling, with the chart numbers', () => {
    render(<Demo />);
    const hours = tileOf('Rata-rata lama persetujuan');
    expect(within(hours).getByText('turun 12,5%, lebih baik')).toBeTruthy();
    const po = tileOf('Nilai PO terbit');
    expect(within(po).getByText(/^turun 8,1%/)).toBeTruthy();
    expect(within(po).getByText('vs 1–4 Nov')).toBeTruthy();
    expect(screen.getByText(/turun 8,1% dari 1–4 Nov/)).toBeTruthy();
  });

  it('puts the approval queue right after the KPIs, before any chart', () => {
    render(<Demo />);
    const queue = screen.getByRole('heading', { name: 'Antrean persetujuan' });
    const firstChart = screen.getByRole('heading', { name: /Nilai PR dan PO per bulan/ });
    const lastTile = tileOf('Nilai PO terbit');
    expect(lastTile.compareDocumentPosition(queue) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(queue.compareDocumentPosition(firstChart) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('links "Lihat semua" to the filtered list and each request number to its detail', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const all = screen.getByRole('link', { name: 'Lihat semua' });
    expect(all.getAttribute('href')).toBe('#/pr?status=Diajukan&urut=sisa-sla');
    const card = all.closest('[data-slot="card"]');
    const numbers = within(card).getAllByRole('link', { name: /^PR-2026-/ });
    expect(numbers.length).toBeGreaterThan(0);
    expect(numbers[0].getAttribute('href')).toBe(`#/pr/${numbers[0].textContent}`);
    numbers[0].focus();
    await user.keyboard('{Enter}');
    expect(await screen.findByText(new RegExp(`membuka detail ${numbers[0].textContent}`))).toBeTruthy();
  }, 20000);

  it('says who has to decide in the queue and compares approval time per department', () => {
    render(<Demo />);
    const card = screen.getByRole('link', { name: 'Lihat semua' }).closest('[data-slot="card"]');
    expect(within(card).getByRole('columnheader', { name: 'Menunggu' })).toBeTruthy();
    expect(within(card).getAllByText(/^(Kepala departemen|Manajer purchasing)$/)).toHaveLength(5);
    expect(screen.getByRole('heading', { name: 'Lama persetujuan per departemen (jam), 1–4 Des 2026' })).toBeTruthy();
    expect(screen.getByText(/Paling lama Pemeliharaan \(30 jam\), paling cepat IT \(14 jam\)\. Rata-rata 21 jam/)).toBeTruthy();
  });

  it('changes the KPIs with the period filter', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('radio', { name: '3 bulan' }));
    expect(within(tileOf('PR masuk')).getByText('vs Jun–Agu')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Status PR, Sep–Nov 2026' })).toBeTruthy();
  }, 20000);

  it('lets one card fail while the others still show, and reloads it', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('radio', { name: 'Gagal sebagian' }));
    expect(screen.getByText('Status PR tidak bisa dimuat.')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Antrean persetujuan' })).toBeTruthy();
    const card = screen.getByText('Status PR tidak bisa dimuat.').closest('[data-slot="card"]');
    await user.click(within(card).getByRole('button', { name: 'Muat ulang' }));
    await waitFor(() => expect(screen.queryByText('Status PR tidak bisa dimuat.')).toBeNull());
  }, 20000);

  it('says so when no request waits for approval', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('radio', { name: 'Kosong' }));
    expect(screen.getByText('Tidak ada PR yang menunggu persetujuan')).toBeTruthy();
  }, 20000);
});
