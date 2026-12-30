// Pie (Other slice, label contrast, total text), Treemap (drill-down, legend, label contrast) and Funnel (conversion words, locale).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Funnel from '@/components/Chart/Funnel.tsx';
import Pie from '@/components/Chart/Pie.tsx';
import Treemap from '@/components/Chart/Treemap.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 600, height: 360, top: 0, left: 0, right: 600, bottom: 360, x: 0, y: 0 });
});
afterEach(() => vi.restoreAllMocks());

const nine = Array.from({ length: 9 }, (_, i) => ({ k: `K${i + 1}`, v: 90 - i * 10 }));
const slices = (container) => [...container.querySelectorAll('svg path')];

describe('Pie', () => {
  it('folds the smallest categories into "Other" (6 slices, no repeated color); the table keeps every category', () => {
    const { container } = render(<Pie data={nine} angleField="v" colorField="k" />);
    expect(slices(container)).toHaveLength(6);
    const fills = slices(container).map((p) => p.style.fill);
    expect(new Set(fills).size).toBe(6);
    expect(screen.getByRole('button', { name: /Other/ })).toBeTruthy();
    expect(container.querySelectorAll('tbody tr')).toHaveLength(9);
  });

  it('maxSlices={false} draws every category and warns when colors repeat', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = render(<Pie data={nine} angleField="v" colorField="k" maxSlices={false} />);
    expect(slices(container)).toHaveLength(9);
    expect(warn).toHaveBeenCalled();
  });

  it('labels use a color with 4.5:1 on the slice; a custom color that cannot be measured gets no label', () => {
    const { container, rerender } = render(<Pie data={nine.slice(0, 2)} angleField="v" colorField="k" />);
    const labels = [...container.querySelectorAll('svg text')];
    expect(labels).toHaveLength(2);
    expect(labels.every((t) => /fill-\[#0b0b0b\]|fill-white/.test(t.getAttribute('class')))).toBe(true);
    rerender(<Pie data={nine.slice(0, 2)} angleField="v" colorField="k" color={['var(--brand)', '#000000']} />);
    const left = [...container.querySelectorAll('svg text')];
    expect(left).toHaveLength(1);
    expect(left[0].style.fill).toMatch(/#ffffff|rgb\(255, 255, 255\)/);
  });

  it('donut says "Total (shown)" after a slice is hidden; Indonesian texts and numbers', () => {
    render(
      <ConfigProvider locale={idID}>
        <Pie data={[{ k: 'A', v: 1500 }, { k: 'B', v: 500 }]} angleField="v" colorField="k" innerRadius={0.6} />
      </ConfigProvider>
    );
    expect(screen.getByRole('group', { name: 'Grafik lingkaran' })).toBeTruthy();
    expect(screen.getByText('2.000')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^B/ }));
    expect(screen.getByText('Total (yang tampil)')).toBeTruthy();
  });
});

describe('Treemap', () => {
  const data = [
    { name: 'ATK', children: [{ name: 'Kertas', value: 30 }, { name: 'Tinta', children: [{ name: 'Hitam', value: 6 }, { name: 'Warna', value: 4 }] }] },
    { name: 'IT', value: 60 },
  ];

  it('group legend, Enter opens a group (deeper levels show), Backspace and the breadcrumb go back', async () => {
    const { container } = render(<Treemap data={data} aria-label="Belanja" />);
    expect(screen.getByRole('button', { name: /ATK/ }).getAttribute('aria-pressed')).toBe('true');
    const chart = screen.getByRole('group', { name: 'Belanja' });
    await act(async () => chart.focus());
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    fireEvent.keyDown(chart, { key: 'Enter' });
    const nav = screen.getByRole('navigation');
    expect(nav.textContent).toContain('ATK');
    // Tinta now is a group with its own tiles
    expect(container.querySelector('[data-slot="chart-plot"]').textContent).toContain('Hitam');
    fireEvent.keyDown(chart, { key: 'Backspace' });
    expect(screen.queryByRole('navigation')).toBeNull();
    fireEvent.keyDown(chart, { key: 'Home' });
    fireEvent.keyDown(chart, { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('table holds subtotals and every level; labels never dimmed', () => {
    const { container } = render(<Treemap data={data} />);
    const rows = [...container.querySelectorAll('tbody tr')].map((r) => r.textContent);
    expect(rows).toEqual(['ATK (subtotal)4040%', 'ATK / Kertas3030%', 'ATK / Tinta (subtotal)1010%', 'ATK / Tinta / Hitam66%', 'ATK / Tinta / Warna44%', 'IT6060%']);
    const chart = screen.getByRole('group');
    fireEvent.focus(chart);
    expect([...container.querySelectorAll('svg rect')].some((r) => r.getAttribute('fill-opacity') === '0.75')).toBe(false);
  });
});

describe('Funnel', () => {
  const data = [
    { s: 'PR', n: 100 },
    { s: 'PO', n: 89 },
  ];
  it('conversion in words, Indonesian locale', () => {
    const { container } = render(
      <ConfigProvider locale={idID}>
        <Funnel data={data} xField="s" yField="n" />
      </ConfigProvider>
    );
    expect(screen.getByRole('group', { name: 'Grafik corong' })).toBeTruthy();
    expect(container.querySelector('svg').textContent).toContain('89% lanjut');
  });

  it('takes one color per stage, or one for all', () => {
    const fills = (c) => [...c.querySelectorAll('svg rect')].map((r) => r.style.fill).filter(Boolean);
    const { container, rerender } = render(<Funnel data={data} xField="s" yField="n" color={['red', 'blue']} />);
    expect(fills(container)).toEqual(['red', 'blue']);
    rerender(<Funnel data={data} xField="s" yField="n" color="green" />);
    expect(fills(container)).toEqual(['green', 'green']);
    rerender(<Funnel data={data} xField="s" yField="n" color={[]} />);
    expect(fills(container)).toEqual([]);
  });

  it('a narrow horizontal funnel is drawn top to bottom', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 200, height: 300, top: 0, left: 0, right: 200, bottom: 300, x: 0, y: 0 });
    const many = ['A', 'B', 'C', 'D'].map((s, i) => ({ s, n: 100 - i * 20 }));
    const { container } = render(<Funnel data={many} xField="s" yField="n" layout="horizontal" />);
    // vertical layout: stage labels end-anchored at the left
    expect(container.querySelectorAll('svg text[text-anchor="end"]').length).toBeGreaterThan(0);
  });
});
