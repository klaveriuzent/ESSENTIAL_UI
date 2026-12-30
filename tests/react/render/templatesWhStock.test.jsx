// Warehouse stock page template: reorder from a low row with the suggested quantity, allocated and on-order stock,
// the stock card with a running balance, opening an item by its code (scanner), and the shared menu badge.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-wh-stock/01-stock.jsx';
import { BELOW_MIN_COUNT, STOCK_LINES, reorderQty, stockCard, stockLevel } from '../../../src/docs/demos/templates-wh-shared/_data.js';
import { WH_NOTIFICATIONS } from '../../../src/docs/demos/templates-wh-shared/_menu.jsx';

afterEach(() => {
  act(() => message.destroy());
  window.history.replaceState(null, '', '/');
});

// a closed Modal or Drawer can stay in the page with the hidden class (no stylesheet in the test page)
const visible = (els) => els.filter((el) => !el.closest('.hidden'));
const dialogTitled = (title) => visible(screen.getAllByRole('dialog')).find((d) => within(d).queryByText(title));
const line = (key) => STOCK_LINES.find((l) => l.key === key);

describe('warehouse stock data', () => {
  it('suggests minimum - available - on order, and nothing when the order already covers the gap', () => {
    const low = line('BRG-1003');
    expect(reorderQty(low)).toBe(low.min - low.available);
    const partly = line('BRG-1005');
    expect(reorderQty(partly)).toBe(partly.min - partly.available - partly.onOrder);
    expect(reorderQty(line('BRG-1010'))).toBe(0);
    expect(reorderQty(low, 2)).toBe(low.min - low.available - 2);
  });

  it('keeps some items in more than one location', () => {
    expect(STOCK_LINES.filter((l) => l.code === 'BRG-1002').length).toBeGreaterThan(1);
    expect(new Set(STOCK_LINES.map((l) => l.key)).size).toBe(STOCK_LINES.length);
  });

  it('has a stock card whose newest balance is the on-hand stock and whose balances run back correctly', () => {
    for (const l of STOCK_LINES) {
      const { rows, opening } = stockCard(l);
      expect(rows[0].balance).toBe(l.onHand);
      for (let i = 0; i < rows.length - 1; i++) {
        expect(rows[i].time).toBeGreaterThan(rows[i + 1].time);
        expect(rows[i + 1].balance).toBe(rows[i].balance - rows[i].in + rows[i].out);
      }
      expect(opening).toBeGreaterThanOrEqual(0);
    }
  });

  it('counts the menu badge and the notification from the data', () => {
    expect(BELOW_MIN_COUNT).toBe(STOCK_LINES.filter((l) => stockLevel(l) !== 'ok').length);
    expect(WH_NOTIFICATIONS[0].title).toContain(`${BELOW_MIN_COUNT} barang rendah atau habis`);
  });
});

describe('warehouse stock template', () => {
  it('creates a purchase request from a low row with the suggested quantity, then shows it on the row', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const low = line('BRG-1003');
    await user.type(screen.getByPlaceholderText('Cari kode, nama, atau bin'), 'BRG-1003');
    await user.click(screen.getByRole('button', { name: /^Buat PR untuk BRG-1003 / }));
    const dialog = await waitFor(() => dialogTitled('Buat permintaan pembelian'));
    const amount = within(dialog).getByRole('spinbutton', { name: `Jumlah BRG-1003 dalam ${low.unit}` });
    expect(amount.value).toBe(String(low.min - low.available));
    await user.click(within(dialog).getByRole('button', { name: /Buat PR \(1 barang\)/ }));
    expect(await screen.findByText(/PR-2026-0181 dibuat sebagai draf untuk 1 barang/, {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.getByText(`PR-2026-0181 dibuat (${low.min - low.available} ${low.unit})`)).toBeTruthy();
  }, 20000);

  it('turns the reorder button off when the shortage is already on a purchase order', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('radio', { name: 'Rendah atau habis' }));
    const button = screen.getByRole('button', { name: /^Buat PR untuk BRG-1010 / });
    expect(button.getAttribute('aria-disabled') === 'true' || button.disabled).toBe(true);
  }, 20000);

  it('opens an item by its exact code on Enter and shows allocated and on-order stock', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.type(screen.getByPlaceholderText('Cari kode, nama, atau bin'), 'brg-1005{Enter}');
    const drawer = await waitFor(() => dialogTitled('BRG-1005 · Kertas E-05'));
    expect(within(drawer).getByText('Dialokasikan')).toBeTruthy();
    expect(within(drawer).getByText('Dalam pemesanan')).toBeTruthy();
    expect(within(drawer).getByText('Stok di semua lokasi')).toBeTruthy();
  }, 20000);

  it('shows the stock card newest first with the last balance equal to the on-hand stock', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const l = line('BRG-1001');
    // comfortable stock comes last by default: search for it
    await user.type(screen.getByPlaceholderText('Cari kode, nama, atau bin'), 'BRG-1001');
    await user.click(screen.getByRole('button', { name: /^BRG-1001 .*lihat detail$/ }));
    const drawer = await waitFor(() => dialogTitled(`BRG-1001 · ${l.name}`));
    await user.click(within(drawer).getByRole('button', { name: /Lihat kartu stok/ }));
    const card = await waitFor(() => dialogTitled(`Kartu stok BRG-1001 · ${l.name}`));
    const table = within(card).getByRole('table', { name: 'Kartu stok BRG-1001' });
    const firstRow = within(table).getAllByRole('row')[1];
    const cells = within(firstRow).getAllByRole('cell');
    expect(cells[cells.length - 1].textContent).toBe(l.onHand.toLocaleString('id-ID'));
    expect(within(card).getByText('Saldo akhir')).toBeTruthy();
  }, 20000);

  it('names the filter and the tile the same and counts the same lines', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('radio', { name: 'Rendah atau habis' }));
    expect(await screen.findByText(`${BELOW_MIN_COUNT} baris stok`)).toBeTruthy();
  }, 20000);

  const codes = () => screen.getAllByRole('button', { name: /lihat detail$/ }).map((b) => b.textContent);

  it('lists what is out first, then what is low', () => {
    render(<Demo />);
    const outCount = STOCK_LINES.filter((l) => stockLevel(l) === 'out').length;
    const levels = codes().map((c) => STOCK_LINES.filter((l) => l.code === c).map(stockLevel));
    levels.forEach((l, i) => expect(l).toContain(i < outCount ? 'out' : 'low'));
  });

  it('filters with a tile, and keeps the filters in the address', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const tile = screen.getByRole('button', { name: 'Tampilkan hanya barang yang habis' });
    await user.click(tile);
    expect(tile.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('radio', { name: 'Habis' }).checked).toBe(true);
    expect(window.location.search).toBe('?stok=habis');
    await user.type(screen.getByPlaceholderText('Cari kode, nama, atau bin'), 'kertas');
    expect(window.location.search).toContain('cari=kertas');
    // a second click shows everything again
    await user.click(tile);
    expect(window.location.search).toBe('');
  }, 20000);

  it('opens the view of a shared link and ignores unknown values', () => {
    window.history.replaceState(null, '', '/?lokasi=SBY&stok=rendah');
    const { unmount } = render(<Demo />);
    expect(screen.getByRole('radio', { name: 'Rendah atau habis' }).checked).toBe(true);
    const n = STOCK_LINES.filter((l) => l.warehouse === 'SBY' && stockLevel(l) !== 'ok').length;
    expect(screen.getByText(`${n} baris stok`)).toBeTruthy();
    unmount();
    window.history.replaceState(null, '', '/?lokasi=XX&stok=apa');
    render(<Demo />);
    expect(screen.getByText(`${STOCK_LINES.length} baris stok`)).toBeTruthy();
  }, 20000);
});
