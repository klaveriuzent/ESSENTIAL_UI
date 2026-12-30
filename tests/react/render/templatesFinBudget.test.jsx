// Budget dashboard template: departments over budget show first in words, the meters count commitments, department
// names and document numbers link to real addresses, the location filter uses its own numbers, and a budget request
// can be sent from a row.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-fin-budget/01-budget.jsx';
import { DEPT_BUDGETS, MONTHLY_ACTUAL, SPEND_CATEGORIES } from '../../../src/docs/demos/templates-fin-shared/_data.js';
import { BUDGET_LOCATIONS, CATEGORY_BY_LOCATION, DEPT_BY_LOCATION, MONTHLY_BY_LOCATION } from '../../../src/docs/demos/templates-fin-budget/_data.js';

afterEach(() => {
  act(() => message.destroy());
});

const tileOf = (title) => screen.getAllByText(title).map((el) => el.closest('[data-slot="statistic"]')).find(Boolean);
const tableOf = (title) => screen.getByRole('heading', { name: new RegExp(`^${title}`) }).closest('[data-slot="card"]');

describe('budget dashboard template', () => {
  it('has per-location numbers that add up to the company totals', () => {
    for (const d of DEPT_BUDGETS) {
      const sum = (i) => BUDGET_LOCATIONS.reduce((s, l) => s + DEPT_BY_LOCATION[d.key][l][i], 0) * 1e6;
      expect([sum(0), sum(1), sum(2)].map(Math.round)).toEqual([d.budget, d.actual, d.committed].map(Math.round));
    }
    MONTHLY_ACTUAL.forEach((v, m) => expect(BUDGET_LOCATIONS.reduce((s, l) => s + MONTHLY_BY_LOCATION[l][m], 0)).toBe(v));
    for (const c of SPEND_CATEGORIES) expect(BUDGET_LOCATIONS.reduce((s, l) => s + CATEGORY_BY_LOCATION[c.category][l], 0)).toBe(c.value);
  });

  it('says on top which department is over budget, and the remaining tile is not green', () => {
    render(<Demo />);
    const alert = screen.getByText(/departemen lewat anggaran/, { selector: '[data-slot="alert"] *' }).closest('[data-slot="alert"]');
    expect(alert.textContent).toContain('Pemasaran lewat anggaran −Rp 170 jt');
    expect(alert.textContent).toContain('Penjualan hampir habis: 95% terpakai');
    expect(within(alert).getByRole('link', { name: 'Pemasaran' })).toBeTruthy();
    const left = tileOf('Sisa anggaran');
    expect(left.innerHTML).toContain('--fg-danger');
    expect(left.innerHTML).not.toContain('--fg-success');
  });

  it('shows actual + commitments per department, with Pemasaran over the budget line like the table', () => {
    render(<Demo />);
    const meter = screen.getByRole('meter', { name: 'Anggaran Pemasaran' });
    expect(meter.getAttribute('aria-valuetext')).toContain('Lewat anggaran Rp 170 jt');
    expect(meter.querySelector('[data-slot="budget-meter-marker"]')).toBeTruthy();
    const table = tableOf('Pemakaian per departemen');
    const row = within(table).getAllByRole('row').find((r) => within(r).queryByRole('link', { name: 'Pemasaran' }));
    expect(row.textContent).toContain('−Rp 170 jt');
    expect(row.textContent).toContain('Lewat anggaran');
    // the most urgent row comes first
    expect(within(table).getAllByRole('row')[1]).toBe(row);
    expect(table.querySelector('tfoot').textContent).toContain('Rp 14,2 miliar');
  });

  it('links department names and document numbers to real addresses', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    // the page content (the shared frame's breadcrumb is not part of this page)
    const links = [...document.querySelectorAll('[data-slot="card"] a, [data-slot="alert"] a')];
    expect(links.length).toBeGreaterThan(10);
    expect(links.filter((a) => !a.getAttribute('href') || a.getAttribute('href') === '#')).toEqual([]);
    const table = tableOf('Pemakaian per departemen');
    const dept = within(table).getByRole('link', { name: 'Pemasaran' });
    expect(dept.getAttribute('href')).toBe('#/keuangan/transaksi?pusat-biaya=CC-210&lokasi=Semua&periode=year');
    dept.focus();
    await user.keyboard('{Enter}');
    expect(await screen.findByText(/membuka transaksi Pemasaran \(CC-210\)/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Lihat semua' }).getAttribute('href')).toBe('#/keuangan/persetujuan?lokasi=Semua&urut=nilai');
    expect(screen.getByRole('link', { name: 'PR-2026-0161' }).getAttribute('href')).toBe('#/keuangan/persetujuan/PR-2026-0161');
  }, 20000);

  it('computes the actual trend from the monthly data', () => {
    render(<Demo />);
    expect(within(tileOf('Realisasi')).getByText(/naik 6,5%/)).toBeTruthy();
  });

  it('filters by location with its own numbers, approvals included, and follows the period', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('combobox', { name: 'Lokasi' }));
    await user.click(await screen.findByRole('option', { name: 'Kantor Pusat' }));
    const table = tableOf('Pemakaian per departemen');
    // head office has no warehouse; the finance department sits there only
    expect(within(table).queryByRole('link', { name: 'Gudang' })).toBeNull();
    expect(within(table).getByRole('link', { name: 'Keuangan' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'INV-2026-0607' })).toBeNull();
    expect(screen.getByRole('link', { name: 'PR-2026-0161' })).toBeTruthy();
    await user.click(screen.getByRole('radio', { name: 'Kuartal IV' }));
    expect(screen.getByRole('heading', { name: 'Pemakaian per departemen, Kuartal IV, Kantor Pusat' })).toBeTruthy();
  }, 20000);

  it('sends a budget transfer with a reason and shows it among the approvals', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('button', { name: 'Tambah anggaran Pemasaran' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('combobox', { name: 'Diambil dari' }));
    await user.click(await screen.findByRole('option', { name: /^IT · sisa/ }));
    await user.type(within(dialog).getByRole('textbox', { name: 'Jumlah' }), '200000000');
    await user.type(within(dialog).getByRole('textbox', { name: 'Alasan' }), 'Kampanye akhir tahun sudah berjalan');
    expect(dialog.textContent).toContain('Kepala IT → Kepala Keuangan → Direktur Keuangan');
    expect(dialog.textContent).toContain('−Rp 170 jt → Rp 30 jt');
    await user.click(within(dialog).getByRole('button', { name: 'Kirim pengajuan' }));
    expect(await screen.findByText(/BT-2026-0020 dikirim/)).toBeTruthy();
    await waitFor(() => expect(screen.getByRole('link', { name: 'BT-2026-0020' })).toBeTruthy());
  }, 30000);

  it('downloads the report as Excel or CSV, named after the period and location', async () => {
    const user = userEvent.setup();
    const names = [];
    const url = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x');
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      names.push(this.download);
    });
    try {
      render(<Demo />);
      await user.click(screen.getByRole('radio', { name: 'Kuartal IV' }));
      for (const format of ['Excel (.xlsx)', 'CSV (.csv)']) {
        await user.click(screen.getByRole('button', { name: /Unduh laporan/ }));
        await user.click(await screen.findByRole('menuitem', { name: format }));
        await waitFor(() => expect(names).toHaveLength(format.startsWith('Excel') ? 1 : 2));
      }
      expect(names).toEqual(['anggaran-2026-kuartal-iv-semua-lokasi.xlsx', 'anggaran-2026-kuartal-iv-semua-lokasi.csv']);
      expect(screen.getByText(/Penyetuju punya 48 jam/)).toBeTruthy();
    } finally {
      [url, revoke, click].forEach((s) => s.mockRestore());
    }
  }, 20000);
});
