// Radar: shapes per series, grid rings, labels, legend toggling, arrow keys and tooltip, data table.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import Radar from '@/components/Chart/Radar.tsx';

const data = [
  { v: 'A', c: 'Price', s: 8 },
  { v: 'A', c: 'Quality', s: 6 },
  { v: 'A', c: 'Delivery', s: 9 },
  { v: 'B', c: 'Price', s: 5 },
  { v: 'B', c: 'Quality', s: 9 },
  { v: 'B', c: 'Delivery', s: null },
];

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 500, height: 360, top: 0, left: 0, right: 500, bottom: 360, x: 0, y: 0 });
});
afterEach(() => vi.restoreAllMocks());

const shapes = (container) => [...container.querySelectorAll('svg g[data-series] > path')];

describe('Radar', () => {
  it('one shape per series, rings, spokes and labels; a table for screen readers', () => {
    const { container } = render(<Radar data={data} xField="c" yField="s" colorField="v" yAxis={{ max: 10 }} aria-label="Vendor scores" />);
    expect(screen.getByRole('group', { name: 'Vendor scores' }).getAttribute('aria-roledescription')).toBe('chart');
    expect(shapes(container)).toHaveLength(2);
    expect(shapes(container)[0].getAttribute('d')).toMatch(/^M.*L.*Z$/);
    expect(shapes(container)[0].getAttribute('fill-opacity')).toBe('0.25');
    const labels = [...container.querySelectorAll('svg text')].map((t) => t.textContent);
    expect(labels).toEqual(expect.arrayContaining(['Price', 'Quality', 'Delivery', '10']));
    expect(container.querySelectorAll('[data-slot="chart-plot"] svg line')).toHaveLength(3);
    const table = container.querySelector('table');
    expect(table.querySelector('caption').textContent).toBe('Vendor scores');
    expect([...table.querySelectorAll('tbody tr')].map((r) => r.textContent)).toEqual(['Price85', 'Quality69', 'Delivery9No data']);
  });

  it('smooth curves, circle rings, no fill, points', () => {
    const { container } = render(<Radar data={data} xField="c" yField="s" colorField="v" smooth gridShape="circle" area={false} point />);
    expect(shapes(container)[0].getAttribute('d')).toContain('C');
    expect(shapes(container)[0].style.fill).toBe('none');
    expect([...container.querySelectorAll('svg g[aria-hidden] path')].every((p) => p.getAttribute('d').includes('A'))).toBe(true);
    expect(container.querySelectorAll('svg g[data-series] > circle')).toHaveLength(5);
  });

  it('legend hides a series; arrow keys show a spoke in the tooltip', async () => {
    const { container } = render(<Radar data={data} xField="c" yField="s" colorField="v" />);
    fireEvent.click(screen.getByRole('button', { name: 'B' }));
    expect(screen.getByRole('button', { name: 'B' }).getAttribute('aria-pressed')).toBe('false');
    expect(shapes(container)).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'B' }));
    const chart = screen.getByRole('group');
    await act(async () => chart.focus());
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    const tip = container.querySelector('[data-slot="chart-tooltip"]');
    expect(tip.textContent).toContain('Quality');
    expect(tip.textContent).toContain('6');
    expect(tip.textContent).toContain('9');
    fireEvent.keyDown(chart, { key: 'Escape' });
    expect(container.querySelector('[data-slot="chart-tooltip"]')).toBeNull();
  });

  it('a missing value is not drawn at the center: the outline breaks, tooltip and table say "No data"', async () => {
    const { container } = render(<Radar data={data} xField="c" yField="s" colorField="v" yAxis={{ max: 10 }} />);
    const b = container.querySelector('g[data-series="B"]');
    // fill through the values that exist (2 points: no area), one open line between them, no closed outline
    expect(b.querySelectorAll('g[data-gaps] path')).toHaveLength(1);
    expect(b.querySelector('g[data-gaps] path').getAttribute('d')).not.toContain('Z');
    // no point at the center (250, 180)
    const centers = [...b.querySelectorAll('circle')].map((c) => `${c.getAttribute('cx')},${c.getAttribute('cy')}`);
    expect(centers).not.toContain('250,180');
    expect(centers).toHaveLength(2);
    // series differ by dash pattern too
    expect(container.querySelector('g[data-series="A"] > path').style.strokeDasharray).toBe('');
    expect(b.querySelector('g[data-gaps] path').style.strokeDasharray).toBe('6 3');
    const chart = screen.getByRole('group');
    await act(async () => chart.focus());
    fireEvent.keyDown(chart, { key: 'End' });
    const tip = container.querySelector('[data-slot="chart-tooltip"]');
    expect(tip.textContent).toContain('Delivery');
    expect(tip.textContent).toContain('No data');
  });

  it('one series: no legend; empty data: the empty state', () => {
    const { container, rerender } = render(<Radar data={data.filter((d) => d.v === 'A')} xField="c" yField="s" />);
    expect(container.querySelector('[data-slot="chart-legend"]')).toBeNull();
    rerender(<Radar data={[]} xField="c" yField="s" />);
    expect(shapes(container)).toHaveLength(0);
  });
});
