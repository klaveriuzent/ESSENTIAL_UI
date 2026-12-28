// Scatter, Treemap and Sankey: marks drawn, keyboard readout, data tables for screen readers.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import Sankey from '@/components/Chart/Sankey.tsx';
import Scatter from '@/components/Chart/Scatter.tsx';
import Treemap from '@/components/Chart/Treemap.tsx';

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 600, height: 360, top: 0, left: 0, right: 600, bottom: 360, x: 0, y: 0 });
});
afterEach(() => vi.restoreAllMocks());

describe('Scatter', () => {
  const data = [
    { n: 'A', g: 'x', p: 90, d: 3, s: 10 },
    { n: 'B', g: 'y', p: 110, d: 9, s: 40 },
    { n: 'C', g: 'x', p: 100, d: null, s: 5 },
  ];
  it('one marker per complete row, legend for series, readout with the arrows', () => {
    const { container } = render(<Scatter data={data} xField="p" yField="d" colorField="g" labelField="n" aria-label="Vendors" />);
    expect(container.querySelectorAll('svg path[data-shape]')).toHaveLength(2);
    expect(screen.getAllByRole('button', { pressed: true })).toHaveLength(2);
    const chart = screen.getByRole('group', { name: 'Vendors' });
    fireEvent.focus(chart);
    expect(document.querySelector('[data-slot="chart-tooltip"]').textContent).toContain('A');
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    expect(document.querySelector('[data-slot="chart-tooltip"]').textContent).toContain('B');
    const rows = [...container.querySelectorAll('tbody tr')].map((r) => r.textContent);
    expect(rows).toEqual(['Ax903', 'By1109']);
  });
  it('bubbles grow with the size field and hiding a series removes its points', () => {
    const { container } = render(<Scatter data={data} xField="p" yField="d" sizeField="s" colorField="g" size={[4, 20]} />);
    const r = [...container.querySelectorAll('svg path[data-shape]')].map((c) => Number(c.getAttribute('data-r'))).sort((a, b) => a - b);
    // the area grows from 0: 10 of 40 gets a quarter of the extra area
    expect(r[1]).toBe(20);
    expect(r[0]).toBeCloseTo(Math.sqrt(16 + 0.25 * (400 - 16)), 6);
    fireEvent.click(screen.getByRole('button', { name: 'y' }));
    expect(container.querySelectorAll('svg path[data-shape]')).toHaveLength(1);
  });
});

describe('Treemap', () => {
  const data = [
    { name: 'ATK', children: [{ name: 'Kertas', value: 30 }, { name: 'Tinta', value: 10 }] },
    { name: 'IT', value: 60 },
  ];
  it('draws a tile per group and item, with a table of the items', () => {
    const { container } = render(<Treemap data={data} aria-label="Spend" />);
    expect(container.querySelectorAll('svg rect')).toHaveLength(4);
    const rows = [...container.querySelectorAll('tbody tr')].map((r) => r.textContent);
    expect(rows).toEqual(['ATK (subtotal)4040%', 'ATK / Kertas3030%', 'ATK / Tinta1010%', 'IT6060%']);
    const chart = screen.getByRole('group', { name: 'Spend' });
    fireEvent.focus(chart);
    expect(container.querySelector('[data-slot="chart-tooltip"]').textContent).toContain('ATK / Kertas');
    fireEvent.keyDown(chart, { key: 'End' });
    expect(container.querySelector('[data-slot="chart-tooltip"]').textContent).toContain('IT');
  });
  it('shows the empty state without values', () => {
    const { container } = render(<Treemap data={[{ name: 'x', value: 0 }]} />);
    expect(container.querySelector('svg rect')).toBeNull();
  });
});

describe('Sankey', () => {
  const data = [
    { a: 'PR', b: 'PO', v: 80 },
    { a: 'PR', b: 'Ditolak', v: 20 },
    { a: 'PO', b: 'PR', v: 5 },
  ];
  it('nodes and bands, cycles left out, readout per flow', () => {
    const { container } = render(<Sankey data={data} sourceField="a" targetField="b" weightField="v" aria-label="Flow" />);
    expect(container.querySelectorAll('svg rect')).toHaveLength(3);
    expect(container.querySelectorAll('svg path')).toHaveLength(2);
    // first table: the flows (a second one holds the node totals)
    const rows = [...container.querySelector('table').querySelectorAll('tbody tr')].map((r) => r.textContent);
    expect(rows).toEqual(['PRPO80', 'PRDitolak20']);
    const chart = screen.getByRole('group', { name: 'Flow' });
    const sankeyTip = () => container.querySelector('[data-slot="chart-tooltip"]');
    fireEvent.focus(chart); // the arrows pass each node (its total), then the flows leaving it
    expect(sankeyTip().textContent).toContain('PR');
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    expect(sankeyTip().textContent).toContain('PR → PO');
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    expect(sankeyTip().textContent).toContain('PR → Ditolak');
  });
});
