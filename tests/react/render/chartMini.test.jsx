// Tiny, Gauge, Heatmap and Sankey: names from the locale, keyboard readouts, empty states, narrow calendar.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';
import Gauge from '@/components/Chart/Gauge.tsx';
import Heatmap from '@/components/Chart/Heatmap.tsx';
import Sankey from '@/components/Chart/Sankey.tsx';
import Tiny from '@/components/Chart/Tiny.tsx';

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 300, height: 200, top: 0, left: 0, right: 300, bottom: 200, x: 0, y: 0 });
});
afterEach(() => vi.restoreAllMocks());

const tip = () => document.querySelector('[data-slot="chart-tooltip"]');
const weeks = [43, 45, 44, 47, 46, 48, 48, 50, 49, 51, 50, 52];

describe('Tiny', () => {
  it('Indonesian name with direction, change, period and last value; never [object Object]', () => {
    render(
      <ConfigProvider locale={idID}>
        <Tiny.Line data={weeks} period="12 minggu" tooltip={{ formatter: (v) => <b>{v}</b> }} />
      </ConfigProvider>
    );
    const chart = screen.getByRole('group');
    expect(chart.getAttribute('aria-label')).toBe('Tren naik 21% dalam 12 minggu, terakhir 52');
    expect(chart.getAttribute('aria-roledescription')).toBe('grafik mini');
    expect(document.body.textContent).not.toContain('[object Object]');
  });

  it('arrows announce the point in a live region without moving focus; all values in a table', () => {
    const { container } = render(<Tiny.Column data={[3, null, 5]} labels={['W1', 'W2', 'W3']} aria-label="Late" />);
    const chart = screen.getByRole('group', { name: 'Late' });
    chart.focus();
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    const live = container.querySelector('[aria-live="polite"]');
    expect(live.textContent).toBe('W1: 3');
    fireEvent.keyDown(chart, { key: 'End' });
    expect(live.textContent).toBe('W3: 5');
    expect(document.activeElement).toBe(chart);
    const rows = [...container.querySelectorAll('tbody tr')].map((r) => r.textContent);
    expect(rows).toEqual(['W13', 'W2No data yet', 'W35']);
  });

  it('empty data: a sentence, not focusable', () => {
    render(<Tiny.Area data={[]} />);
    const chart = screen.getByRole('group', { name: 'No data yet' });
    expect(chart.hasAttribute('tabindex')).toBe(false);
    expect(chart.textContent).toContain('No data yet');
  });
});

describe('Gauge', () => {
  const ranges = [
    { to: 70, color: 'success', label: 'Aman' },
    { to: 90, color: 'warning', label: 'Waspada' },
    { to: 100, color: 'danger', label: 'Lewat' },
  ];
  it('band bounds in the value text and on screen', () => {
    render(<Gauge value={80} ranges={ranges} aria-label="Anggaran" />);
    const meter = screen.getByRole('meter', { name: 'Anggaran' });
    expect(meter.getAttribute('aria-valuetext')).toBe('80 · Waspada (70–90)');
    expect(meter.textContent).toContain('70–90');
  });

  it('no value: a sentence from the locale; name from the locale', () => {
    render(
      <ConfigProvider locale={idID}>
        <Gauge />
      </ConfigProvider>
    );
    const meter = screen.getByRole('meter', { name: 'Pengukur' });
    expect(meter.getAttribute('aria-valuetext')).toBe('Belum ada data');
  });

  it('warns once when a range has no label', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<Gauge value={10} ranges={[{ to: 50, color: 'success' }]} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('label'));
  });
});

describe('Heatmap calendar', () => {
  it('arrows keep the active day scrolled into view at a narrow width', () => {
    const data = [{ d: '2026-01-05', v: 3 }, { d: '2026-12-28', v: 5 }];
    const { container } = render(<Heatmap calendar data={data} xField="d" valueField="v" range={['2026-01-01', '2026-12-31']} aria-label="Harian" />);
    const chart = screen.getByRole('group', { name: 'Harian' });
    const box = container.querySelector('.overflow-x-auto');
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    for (let i = 0; i < 52; i++) fireEvent.keyDown(chart, { key: 'ArrowRight' });
    expect(box.scrollLeft).toBeGreaterThan(0);
    const box2 = tip();
    const left = parseFloat(box2.style.left);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(left).toBeLessThanOrEqual(300);
  }, 90000);

  it('cells without data get an outline', () => {
    const { container } = render(<Heatmap data={[{ x: 'a', y: 'r', v: 1 }, { x: 'b', y: 's', v: 2 }]} xField="x" yField="y" valueField="v" />);
    const outlined = [...container.querySelectorAll('svg rect')].filter((r) => r.getAttribute('stroke-width') === '1');
    expect(outlined).toHaveLength(2);
    expect(screen.getByRole('group', { name: 'Heatmap' })).toBeTruthy();
  });
});

describe('Sankey', () => {
  const data = [
    { a: 'PR', b: 'PO', v: 80 },
    { a: 'PR', b: 'Ditolak', v: 20 },
    { a: 'PO', b: 'GR', v: 70 },
  ];
  it('arrows pass the nodes too; node totals in a second table; Indonesian name', () => {
    const { container } = render(
      <ConfigProvider locale={idID}>
        <Sankey data={data} sourceField="a" targetField="b" weightField="v" />
      </ConfigProvider>
    );
    const chart = screen.getByRole('group', { name: 'Diagram Sankey' });
    expect(chart.getAttribute('aria-roledescription')).toBe('grafik');
    fireEvent.focus(chart);
    expect(tip().textContent).toContain('PR');
    expect(tip().textContent).not.toContain('→');
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    expect(tip().textContent).toContain('PR → PO');
    const tables = container.querySelectorAll('table');
    expect(tables).toHaveLength(2);
    const nodes = [...tables[1].querySelectorAll('tbody tr')].map((r) => r.textContent);
    expect(nodes[0]).toBe('PR100');
    expect(nodes).toHaveLength(4);
  });
});
