// Line, Area, DualAxes and Scatter: series apart without color, honest gaps, axis titles and notes.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import Area from '@/components/Chart/Area.tsx';
import DualAxes from '@/components/Chart/DualAxes.tsx';
import Line from '@/components/Chart/Line.tsx';
import Scatter from '@/components/Chart/Scatter.tsx';

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 600, height: 360, top: 0, left: 0, right: 600, bottom: 360, x: 0, y: 0 });
});
afterEach(() => vi.restoreAllMocks());
const tooltip = () => document.querySelector('[data-slot="chart-tooltip"]');

const rows = [
  { m: 'Jan', s: 'A', v: 2 },
  { m: 'Jan', s: 'B', v: 3 },
  { m: 'Jan', s: 'C', v: 1 },
  { m: 'Feb', s: 'A', v: 4 },
  { m: 'Feb', s: 'C', v: 2 },
];

describe('Line / Area', () => {
  it('each series gets its own dash pattern, the legend repeats it', () => {
    const { container } = render(<Line data={rows} xField="m" yField="v" colorField="s" point aria-label="Trend" />);
    const dashes = [...container.querySelectorAll('[data-slot="chart-plot"] svg path[fill="none"]')].map((p) => p.getAttribute('stroke-dasharray'));
    expect(new Set(dashes).size).toBe(3);
    const legend = container.querySelector('[data-slot="chart-legend"]');
    const legendDashes = [...legend.querySelectorAll('line')].map((l) => l.getAttribute('stroke-dasharray'));
    expect(legendDashes).toEqual(dashes);
    // markers too: the legend swatches carry a shape each
    expect(legend.querySelectorAll('path')).toHaveLength(3);
  });
  it('patterns={false} keeps solid lines; one series stays solid', () => {
    const { container } = render(<Line data={rows} xField="m" yField="v" colorField="s" patterns={false} />);
    expect(container.querySelector('svg path[stroke-dasharray]')).toBeNull();
    const one = render(<Line data={rows.filter((r) => r.s === 'A')} xField="m" yField="v" />);
    expect(one.container.querySelector('svg path[stroke-dasharray]')).toBeNull();
  });
  it('stacked: a missing value gets a hollow marker and "No data" in the tooltip', () => {
    const { container } = render(<Area data={rows} xField="m" yField="v" colorField="s" stack aria-label="Stack" />);
    expect(container.querySelectorAll('[data-missing]')).toHaveLength(1);
    const chart = screen.getByRole('group', { name: 'Stack' });
    fireEvent.keyDown(chart, { key: 'End' });
    expect(tooltip().textContent).toContain('No data');
  });
  it('Area ignores zero: false and draws no fill when min leaves 0 out', () => {
    const data = [{ m: 'Jan', v: 50 }, { m: 'Feb', v: 60 }];
    const fit = render(<Area data={data} xField="m" yField="v" yAxis={{ zero: false }} />);
    expect(fit.container.querySelector('path[fill-opacity]')).not.toBeNull();
    expect([...fit.container.querySelectorAll('[data-slot="chart-axis"] text')].some((t) => t.textContent === '0')).toBe(true);
    const cut = render(<Area data={data} xField="m" yField="v" yAxis={{ min: 40 }} />);
    expect(cut.container.querySelector('path[fill-opacity]')).toBeNull();
  });
  it('timeUnit sorts dates, breaks the line at a missing month and labels it as a date', () => {
    const data = [
      { m: '2026-03', v: 3 },
      { m: '2026-01', v: 1 },
    ];
    const { container } = render(<Line data={data} xField="m" yField="v" timeUnit="month" />);
    const cells = [...container.querySelectorAll('tbody tr')].map((r) => r.firstChild.textContent);
    expect(cells).toHaveLength(3);
    expect(cells[0]).toMatch(/Jan.*2026/);
    expect(container.querySelectorAll('tbody tr')[1].lastChild.textContent).toBe('');
  });
});

describe('Scatter', () => {
  const data = [
    { n: 'A', g: 'x', p: 90, d: 3 },
    { n: 'B', g: 'y', p: 110, d: 9 },
    { n: 'C', g: 'y', p: 110, d: 9 },
  ];
  it('shows both axis titles from meta alias', () => {
    const { container } = render(<Scatter data={data} xField="p" yField="d" meta={{ p: { alias: 'Harga (Rp)' } }} />);
    expect(container.querySelector('[data-axis-title="x"]').textContent).toBe('Harga (Rp)');
    expect(container.querySelector('[data-axis-title="y"]').textContent).toBe('d');
    const off = render(<Scatter data={data} xField="p" yField="d" axisTitle={false} />);
    expect(off.container.querySelector('[data-axis-title]')).toBeNull();
  });
  it('each series gets its own marker shape, in the legend too', () => {
    const { container } = render(<Scatter data={data} xField="p" yField="d" colorField="g" />);
    const shapes = new Set([...container.querySelectorAll('svg path[data-shape]')].map((p) => p.getAttribute('data-shape')));
    expect([...shapes].sort()).toEqual(['circle', 'square']);
    expect(container.querySelectorAll('[data-slot="chart-legend"] svg path')).toHaveLength(2);
  });
  it('the tooltip counts points drawn on top of each other', () => {
    render(<Scatter data={data} xField="p" yField="d" labelField="n" aria-label="Vendors" />);
    const chart = screen.getByRole('group', { name: 'Vendors' });
    fireEvent.focus(chart);
    fireEvent.keyDown(chart, { key: 'End' });
    expect(tooltip().textContent).toContain('+1 more point here');
  });
});

describe('DualAxes', () => {
  const data = [
    { m: 'Jan', a: 10, b: 95 },
    { m: 'Feb', a: 20, b: 99 },
  ];
  it('axis lines in the series colors, captions in two fixed columns', () => {
    const { container } = render(<DualAxes data={data} xField="m" yField={['a', 'b']} />);
    expect(container.querySelector('[data-axis="left"]')).not.toBeNull();
    expect(container.querySelector('[data-axis="right"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="chart-legend"]').className).toContain('grid-cols-2');
  });
  it('a right axis that does not start at 0 gets a break mark and a note', () => {
    const { container } = render(<DualAxes data={data} xField="m" yField={['a', 'b']} yAxis={[null, { zero: false }]} />);
    expect(container.querySelector('[data-axis-break]')).not.toBeNull();
    expect(container.querySelector('[data-axis-note]').textContent).toBe('Axis does not start at 0');
    const zero = render(<DualAxes data={data} xField="m" yField={['a', 'b']} />);
    expect(zero.container.querySelector('[data-axis-break]')).toBeNull();
  });
});
