// Waterfall: the text summary in the label, and up / down told apart without color when values do not fit.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import Waterfall from '@/components/Chart/Waterfall.tsx';

let width = 600;
beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => ({ width, height: 300, top: 0, left: 0, right: width, bottom: 300, x: 0, y: 0 }));
});
afterEach(() => {
  vi.restoreAllMocks();
  width = 600;
});

const data = [
  { step: 'Budget', value: 2500, type: 'total' },
  { step: 'Price', value: 180 },
  { step: 'Savings', value: -210 },
  { step: 'Actual', type: 'total' },
];

describe('Waterfall', () => {
  it('reads where it starts and ends in its label', () => {
    render(<Waterfall data={data} xField="step" yField="value" aria-label="Budget" />);
    expect(screen.getByRole('group', { name: 'Budget: From 2,500 to 2,470 (−30)' })).toBeTruthy();
  });

  it('marks up and down with a triangle when the value has no room, and in the legend', () => {
    width = 120; // too narrow for the values
    const { container } = render(<Waterfall data={data} xField="step" yField="value" />);
    const marks = [...container.querySelectorAll('svg path[data-mark]')].map((p) => p.getAttribute('data-mark'));
    expect(marks).toEqual(['rise', 'fall']);
    const legend = container.querySelector('[data-slot="chart-legend"]').textContent;
    expect(legend).toContain('▲');
    expect(legend).toContain('▼');
  });
});
