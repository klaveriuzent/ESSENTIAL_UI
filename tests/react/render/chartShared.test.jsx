// What the charts share: number locale, names, the all-hidden message, and the small fixes per chart.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Area, Bar, Column, ConfigProvider, DualAxes, Funnel, Gantt, Heatmap, Line, Pie, Radar, Sankey, Scatter, SCurve, Tiny, Treemap, Waterfall, idID } from '@/components';

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 600, height: 360, top: 0, left: 0, right: 600, bottom: 360, x: 0, y: 0 });
});
afterEach(() => vi.restoreAllMocks());
const tooltip = () => document.querySelector('[data-slot="chart-tooltip"]');
const id = (node) => render(<ConfigProvider locale={idID}>{node}</ConfigProvider>);

const rows = [
  { m: 'Jan', s: 'A', v: 1200.5, w: 3 },
  { m: 'Jan', s: 'B', v: 300, w: 5 },
  { m: 'Feb', s: 'A', v: 1500, w: 4 },
  { m: 'Feb', s: 'B', v: 200, w: 2 },
];
const flows = [{ source: 'Anggaran', target: 'Produksi', value: 1200.5 }];

describe('locale', () => {
  it.each([
    ['Line', <Line data={rows} xField="m" yField="v" colorField="s" />],
    ['Scatter', <Scatter data={rows} xField="v" yField="w" />],
    ['Sankey', <Sankey data={flows} />],
    ['Tiny', <Tiny.Line data={[1, 1200.5]} />],
  ])('%s writes numbers in the number locale', (_, node) => {
    const { container } = id(node);
    expect(container.querySelector('table').textContent).toContain('1.200,5');
  });

  it.each([
    ['Grafik garis', <Line data={rows} xField="m" yField="v" />],
    ['Grafik area', <Area data={rows} xField="m" yField="v" />],
    ['Grafik sebar', <Scatter data={rows} xField="v" yField="w" />],
    ['Grafik dua sumbu', <DualAxes data={rows} xField="m" yField={['v', 'w']} />],
    ['Kurva S', <SCurve data={[{ period: 'M1', plan: 1 }]} />],
    ['Grafik air terjun', <Waterfall data={rows} xField="m" yField="v" />],
    ['Diagram Gantt', <Gantt tasks={[{ name: 'T', start: '2026-12-01' }]} />],
  ])('the default name is %s', (name, node) => {
    id(node);
    expect(screen.getByRole('group', { name: new RegExp(`^${name}`) })).toBeInTheDocument();
  });
});

describe('every series hidden', () => {
  it.each([
    ['Line', <Line data={rows} xField="m" yField="v" colorField="s" />],
    ['Scatter', <Scatter data={rows} xField="v" yField="w" colorField="s" />],
    ['DualAxes', <DualAxes data={rows} xField="m" yField={['v', 'w']} />],
    ['SCurve', <SCurve data={[{ period: 'M1', plan: 1, actual: 1 }]} />],
    ['Pie', <Pie data={rows} angleField="v" colorField="s" />],
    ['Radar', <Radar data={rows} xField="m" yField="v" colorField="s" />],
    ['Treemap', <Treemap data={[{ name: 'A', children: [{ name: 'a', value: 1 }] }, { name: 'B', children: [{ name: 'b', value: 2 }] }]} />],
  ])('%s shows a message and brings the series back', (_, node) => {
    const { container } = render(node);
    const items = () => [...container.querySelectorAll('[data-slot="chart-legend"] button')];
    items().forEach((b) => fireEvent.click(b));
    expect(screen.getByText('All series are hidden.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show all series' }));
    expect(screen.queryByText('All series are hidden.')).toBeNull();
    expect(items().every((b) => b.getAttribute('aria-pressed') === 'true')).toBe(true);
  });
});

describe('Pie onSliceClick', () => {
  const data = [{ s: 'A', v: 50 }, { s: 'B', v: 30 }, { s: 'C', v: 15 }, { s: 'D', v: 5 }];
  it('click and Enter give the slice; Other carries its categories', () => {
    const onSliceClick = vi.fn();
    const { container } = render(<Pie data={data} angleField="v" colorField="s" maxSlices={3} onSliceClick={onSliceClick} aria-label="G" />);
    fireEvent.click(container.querySelector('g.cursor-pointer'));
    expect(onSliceClick.mock.calls[0][0]).toEqual({ name: 'A', names: ['A'], value: 50, percent: 0.5, other: false });
    const chart = screen.getByRole('group', { name: 'G' });
    expect(chart).toHaveAccessibleDescription(/Enter opens it/);
    fireEvent.keyDown(chart, { key: 'Enter' });
    expect(onSliceClick).toHaveBeenCalledTimes(1); // nothing picked yet
    fireEvent.keyDown(chart, { key: 'End' });
    fireEvent.keyDown(chart, { key: 'Enter' });
    expect(onSliceClick.mock.calls[1][0]).toEqual({ name: 'Other', names: ['C', 'D'], value: 20, percent: 0.2, other: true });
  });
  it('without it nothing looks clickable', () => {
    const { container } = render(<Pie data={data} angleField="v" colorField="s" aria-label="G" />);
    expect(container.querySelector('.cursor-pointer')).toBeNull();
    expect(screen.getByRole('group', { name: 'G' })).not.toHaveAttribute('aria-describedby');
  });
});

describe('referenceLine', () => {
  const data = [{ m: 'Jan', v: 40 }, { m: 'Feb', v: 60 }];
  it.each([
    ['Column', (p) => <Column data={data} xField="m" yField="v" aria-label="G" {...p} />],
    ['Bar', (p) => <Bar data={data} xField="v" yField="m" aria-label="G" {...p} />],
  ])('%s: line, label, tooltip and caption; the axis reaches it', (_, chart) => {
    const { container, rerender } = render(chart({ referenceLine: { value: 150 } }));
    const mark = () => container.querySelectorAll('[data-reference]');
    expect(mark()).toHaveLength(1);
    expect(mark()[0].textContent).toBe('Target 150');
    expect(container.querySelector('caption').textContent).toBe('G (Target 150)');
    fireEvent.keyDown(screen.getByRole('group', { name: 'G' }), { key: 'Home' });
    expect(tooltip().textContent).toContain('150Target');
    rerender(chart({ referenceLine: [{ value: 50, label: 'Min' }, { value: 90, label: 'Max', color: 'red' }, { value: NaN }] }));
    expect([...mark()].map((g) => g.textContent)).toEqual(['Min 50', 'Max 90']);
    rerender(chart({}));
    expect(mark()).toHaveLength(0);
    expect(container.querySelector('caption').textContent).toBe('G');
  });
});

describe('Scatter trend', () => {
  const data = [{ x: 1, y: 2, s: 'A' }, { x: 2, y: 4, s: 'A' }, { x: 1, y: 9, s: 'B' }, { x: 2, y: 6, s: 'B' }];
  const chart = (p) => <Scatter data={data} xField="x" yField="y" colorField="s" aria-label="G" {...p} />;
  it('one line through all points, or one per series, told to screen readers', () => {
    const { container, rerender } = render(chart({}));
    const lines = () => container.querySelectorAll('[data-trend]');
    expect(lines()).toHaveLength(0);
    rerender(chart({ trend: true }));
    expect(lines()).toHaveLength(1);
    expect(screen.getByRole('group', { name: 'G' })).toHaveAccessibleDescription(/No clear trend between x and y/);
    rerender(chart({ trend: 'series' }));
    expect(lines()).toHaveLength(2);
    expect(screen.getByRole('group', { name: 'G' })).toHaveAccessibleDescription('A: y tends to rise as x rises (R² 1). B: y tends to fall as x rises (R² 1).');
    fireEvent.click(screen.getByRole('button', { name: 'B' }));
    expect(lines()).toHaveLength(1);
  });
});

describe('per chart', () => {
  it('stacked Area ends its tooltip with the total; unstacked has none', () => {
    const { rerender } = render(<Area data={rows} xField="m" yField="v" colorField="s" stack aria-label="G" />);
    const chart = screen.getByRole('group', { name: 'G' });
    fireEvent.keyDown(chart, { key: 'End' });
    expect([...tooltip().querySelectorAll('li')].at(-1).textContent).toBe('1,700Total');
    rerender(<Area data={rows} xField="m" yField="v" colorField="s" aria-label="G" />);
    expect(tooltip().textContent).not.toContain('Total');
  });

  it('DualAxes formats x with meta', () => {
    const { container } = render(<DualAxes data={rows} xField="m" yField={['v', 'w']} meta={{ m: { formatter: (m) => `${m} 26` } }} aria-label="G" />);
    fireEvent.keyDown(screen.getByRole('group', { name: 'G' }), { key: 'Home' });
    expect(tooltip().textContent).toContain('Jan 26');
    expect(container.querySelector('[data-slot="chart-axis"]').textContent).toContain('Feb 26');
    expect(container.querySelector('tbody th').textContent).toBe('Jan 26');
  });

  it('Funnel with only zeros is empty', () => {
    render(<Funnel data={[{ m: 'PR', v: 0 }, { m: 'PO', v: 0 }]} xField="m" yField="v" />);
    expect(screen.getByText('No data')).toBeInTheDocument();
  });

  it('Pie: Home / End, and a warning for negative values', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<Pie data={[{ s: 'A', v: 5 }, { s: 'B', v: 3 }, { s: 'C', v: -2 }]} angleField="v" colorField="s" aria-label="G" />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('negative'));
    const chart = screen.getByRole('group', { name: 'G' });
    fireEvent.keyDown(chart, { key: 'End' });
    expect(tooltip().textContent).toContain('B');
    fireEvent.keyDown(chart, { key: 'Home' });
    expect(tooltip().textContent).toContain('A');
  });

  it('Heatmap: focus marks the first cell; tableToggle shows its table', () => {
    render(<Heatmap data={rows} xField="m" yField="s" valueField="v" tableToggle aria-label="G" />);
    act(() => screen.getByRole('group', { name: 'G' }).focus());
    expect(tooltip().textContent).toContain('A · Jan');
    expect(screen.getByRole('button', { name: 'Show table' })).toBeInTheDocument();
  });

  it('Tiny decorative: no name, no Tab stop, no table', () => {
    const { container } = render(<Tiny.Line data={[1, 2]} decorative />);
    const root = container.querySelector('[data-slot="chart"]');
    expect(root).toHaveAttribute('aria-hidden', 'true');
    expect(root).not.toHaveAttribute('tabindex');
    expect(root).not.toHaveAttribute('role');
    expect(container.querySelector('table')).toBeNull();
  });

  it('Tiny: after a tap the value stays until a tap outside', () => {
    const { container } = render(<Tiny.Line data={[1, 2]} />);
    const root = container.querySelector('[data-slot="chart"]');
    fireEvent.pointerMove(root, { clientX: 590, pointerType: 'touch' });
    fireEvent.pointerLeave(root, { pointerType: 'touch' });
    expect(tooltip()).not.toBeNull();
    fireEvent.pointerDown(document.body);
    expect(tooltip()).toBeNull();
    fireEvent.pointerMove(root, { clientX: 590, pointerType: 'mouse' });
    fireEvent.pointerLeave(root, { pointerType: 'mouse' });
    expect(tooltip()).toBeNull();
  });
});
