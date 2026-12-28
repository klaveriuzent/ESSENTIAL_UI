// Column, Bar and the shared chart frame: live readout, locale numbers and names, loading / error / empty
// states, hidden series, visible table, patterns, Bar arrow keys, touch and narrow tick labels.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';
import Bar from '@/components/Chart/Bar.tsx';
import Column from '@/components/Chart/Column.tsx';
import Line from '@/components/Chart/Line.tsx';

let width = 400;
beforeEach(() => {
  width = 400;
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => ({ width, height: 300, top: 0, left: 0, right: width, bottom: 300, x: 0, y: 0 }));
});
afterEach(() => vi.restoreAllMocks());

const rows = [
  { m: 'Jan', v: 12500, s: 'Permintaan' },
  { m: 'Feb', v: 8000, s: 'Permintaan' },
  { m: 'Mar', v: 55, s: 'Permintaan' },
];
const live = (container) => container.querySelector('[aria-live="polite"]');
const id = (ui) => render(<ConfigProvider locale={idID}>{ui}</ConfigProvider>);

describe('Column / Bar: keyboard readout', () => {
  it('arrow keys read category, series and value through a polite live region; focus stays', () => {
    const { container } = id(<Column data={rows} xField="m" yField="v" colorField="s" />);
    const chart = screen.getByRole('group', { name: 'Grafik kolom' });
    expect(live(container)).not.toBeNull();
    act(() => chart.focus());
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    expect(live(container).textContent).toBe('Feb: 8.000 Permintaan');
    fireEvent.keyDown(chart, { key: 'End' });
    expect(live(container).textContent).toBe('Mar: 55 Permintaan');
    expect(document.activeElement).toBe(chart);
  });

  it('hovering without focus stays quiet', () => {
    const { container } = render(<Column data={rows} xField="m" yField="v" />);
    fireEvent.pointerEnter(container.querySelectorAll('svg rect[fill="transparent"]')[1]);
    expect(live(container).textContent).toBe('');
  });

  it('a Line chart (shared tooltip) is read out too', () => {
    const { container } = render(<Line data={rows} xField="m" yField="v" aria-label="Tren" />);
    const chart = screen.getByRole('group', { name: 'Tren' });
    act(() => chart.focus());
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    expect(live(container).textContent).toContain('Feb');
  });

  it('Bar moves with Up / Down (categories run top to bottom)', () => {
    const { container } = id(<Bar data={rows} xField="v" yField="m" />);
    const chart = screen.getByRole('group', { name: 'Grafik batang' });
    act(() => chart.focus());
    fireEvent.keyDown(chart, { key: 'ArrowDown' });
    expect(live(container).textContent).toMatch(/^Feb: 8\.000/);
    fireEvent.keyDown(chart, { key: 'ArrowUp' });
    expect(live(container).textContent).toMatch(/^Jan: 12\.500/);
  });
});

describe('numbers follow the locale', () => {
  it('id-ID: grouped with a dot, compact axis as "rb", table values too', () => {
    const { container } = id(<Column data={[{ m: 'A', v: 12500.5 }, { m: 'B', v: 30000 }]} xField="m" yField="v" />);
    const axis = container.querySelector('[data-slot="chart-axis"]').textContent;
    expect(axis).toContain('rb');
    expect(axis).not.toMatch(/\dK/);
    expect(container.querySelector('table').textContent).toContain('12.500,5');
  });

  it('English stays the default without a provider', () => {
    const { container } = render(<Column data={[{ m: 'A', v: 12500 }]} xField="m" yField="v" />);
    expect(container.querySelector('table').textContent).toContain('12,500');
    expect(screen.getByRole('group', { name: 'Column chart' })).toBeTruthy();
  });
});

describe('states', () => {
  it('loading without data: a chart-shaped placeholder, no "no data" text; the empty text comes after loading', () => {
    const { container, rerender } = id(<Column data={[]} xField="m" yField="v" loading height={240} />);
    expect(container.querySelector('[data-chart-skeleton]')).not.toBeNull();
    expect(container.textContent).not.toContain('Tidak ada data');
    expect(container.querySelector('[data-slot="chart-plot"]').style.height).toBe('240px');
    rerender(
      <ConfigProvider locale={idID}>
        <Column data={[]} xField="m" yField="v" height={240} emptyText="Belum ada pesanan bulan ini" />
      </ConfigProvider>
    );
    expect(container.querySelector('[data-chart-skeleton]')).toBeNull();
    expect(container.textContent).toContain('Belum ada pesanan bulan ini');
  });

  it('error: message and reload button in place of the chart; no error attribute on the root', () => {
    const onRetry = vi.fn();
    const { container } = id(<Bar data={rows} xField="v" yField="m" error onRetry={onRetry} />);
    expect(screen.getByRole('alert').textContent).toContain('Grafik tidak bisa dimuat.');
    fireEvent.click(screen.getByRole('button', { name: 'Muat ulang' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[data-slot="chart"]').hasAttribute('error')).toBe(false);
    expect(container.querySelector('table')).toBeNull();
  });

  it('all series hidden through the legend: a message and a button that shows them again', () => {
    const data = [
      { m: 'Jan', v: 1, s: 'A' },
      { m: 'Jan', v: 2, s: 'B' },
    ];
    id(<Column data={data} xField="m" yField="v" colorField="s" />);
    fireEvent.click(screen.getByRole('button', { name: 'A' }));
    fireEvent.click(screen.getByRole('button', { name: 'B' }));
    expect(screen.getByText('Semua seri disembunyikan.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Tampilkan semua seri' }));
    expect(screen.queryByText('Semua seri disembunyikan.')).toBeNull();
    expect(screen.getByRole('button', { name: 'A' }).getAttribute('aria-pressed')).toBe('true');
  });
});

describe('summary and table', () => {
  it('a summary sentence describes the chart; tableToggle shows the table on screen', () => {
    const { container } = id(<Column data={rows} xField="m" yField="v" tableToggle />);
    const chart = screen.getByRole('group', { name: 'Grafik kolom' });
    const summary = document.getElementById(chart.getAttribute('aria-describedby'));
    expect(summary.textContent).toBe('Tertinggi: Jan (12.500). Terendah: Mar (55).');
    const btn = screen.getByRole('button', { name: 'Tampilkan tabel' });
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    expect(container.querySelector('table').parentElement.className).toContain('sr-only');
    fireEvent.click(btn);
    expect(screen.getByRole('button', { name: 'Sembunyikan tabel' }).getAttribute('aria-expanded')).toBe('true');
    expect(container.querySelector('table').parentElement.className).not.toContain('sr-only');
  });

  it('a given summary is shown on screen', () => {
    render(<Column data={rows} xField="m" yField="v" summary="Penjualan Januari paling tinggi." />);
    expect(screen.getByText('Penjualan Januari paling tinggi.').className).not.toContain('sr-only');
  });
});

describe('patterns, touch, narrow Bar', () => {
  it('pattern: each series filled with its own pattern, also in the legend', () => {
    const data = [
      { m: 'Jan', v: 1, s: 'A' },
      { m: 'Jan', v: 2, s: 'B' },
    ];
    const { container } = render(<Column data={data} xField="m" yField="v" colorField="s" pattern />);
    expect(container.querySelectorAll('svg pattern').length).toBeGreaterThanOrEqual(4); // 2 in the plot, 2 in the legend
    expect([...container.querySelectorAll('svg path')].some((p) => p.style.fill.startsWith('url('))).toBe(true);
  });

  it('touch: the tooltip stays after the finger lifts and closes on a tap outside', () => {
    const { container } = render(
      <div>
        <Column data={rows} xField="m" yField="v" />
        <p>luar</p>
      </div>
    );
    const plot = container.querySelector('[data-slot="chart-plot"]');
    fireEvent.pointerEnter(container.querySelectorAll('svg rect[fill="transparent"]')[0]);
    expect(container.querySelector('[data-slot="chart-tooltip"]')).not.toBeNull();
    fireEvent.pointerLeave(plot, { pointerType: 'touch' });
    expect(container.querySelector('[data-slot="chart-tooltip"]')).not.toBeNull();
    fireEvent.pointerDown(screen.getByText('luar'));
    expect(container.querySelector('[data-slot="chart-tooltip"]')).toBeNull();
  });

  it('Bar at 375 px labels only as many ticks as fit', () => {
    width = 220;
    const data = Array.from({ length: 4 }, (_, i) => ({ c: `K${i}`, v: 1234567 * (i + 1) }));
    const meta = { v: { formatter: (v) => `Rp ${v.toLocaleString('id-ID')},00` } };
    const { container } = render(<Bar data={data} xField="v" yField="c" meta={meta} />);
    const ticks = container.querySelectorAll('[data-slot="chart-axis"] line').length;
    const labels = [...container.querySelectorAll('[data-slot="chart-axis"] text')].filter((t) => t.getAttribute('text-anchor') === 'middle').length;
    expect(labels).toBeLessThan(ticks);
  });
});
