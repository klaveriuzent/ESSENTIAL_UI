// BudgetMeter: full value text, own names per bar, small size readable without color, no budget,
// segment looks that are not status colors.
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import BudgetMeter from '@/components/BudgetMeter/BudgetMeter.tsx';

const fmt = (v) => `Rp ${v}`;
const meters = (root) => [...root.querySelectorAll('[role="meter"]')];

describe('BudgetMeter', () => {
  it('reads the budget, the remaining amount and this request in the value text', () => {
    const { container } = render(<BudgetMeter budget={1000} actual={500} committed={200} request={20} formatter={fmt} />);
    const [m] = meters(container);
    expect(m.getAttribute('aria-valuetext')).toBe('72% used of Rp 1000, remaining Rp 280, including this request Rp 20');
    expect(m.getAttribute('aria-label')).toBe('Budget');
  });

  it('gives every small bar its own name: the title, aria-label or aria-labelledby', () => {
    const { container } = render(
      <>
        <BudgetMeter size="small" budget={100} actual={10} title="CC-101-20" />
        <BudgetMeter size="small" budget={100} actual={10} title="CC-102-40" />
        <BudgetMeter size="small" budget={100} actual={10} aria-label="Budget IT" />
        <span id="cc">CC-9</span>
        <BudgetMeter budget={100} actual={10} title="Ignored" aria-labelledby="cc" />
      </>
    );
    const [a, b, c, d] = meters(container);
    const name = (m) => container.querySelector(`#${CSS.escape(m.getAttribute('aria-labelledby'))}`)?.textContent;
    expect(name(a)).toBe('Budget CC-101-20');
    expect(name(b)).toBe('Budget CC-102-40');
    expect(c.getAttribute('aria-label')).toBe('Budget IT');
    expect(d.getAttribute('aria-labelledby')).toBe('cc');
    expect(d.getAttribute('aria-label')).toBeNull();
  });

  it('small: over and nearly used up show an icon and a word, not only a color', () => {
    const { container } = render(
      <>
        <BudgetMeter size="small" budget={100} actual={120} />
        <BudgetMeter size="small" budget={100} actual={95} />
        <BudgetMeter size="small" budget={100} actual={10} />
      </>
    );
    const [over, near, ok] = container.querySelectorAll('[data-slot="budget-meter-alert"]');
    expect(over.textContent).toContain('Over');
    expect(over.querySelector('svg')).toBeTruthy();
    expect(near.textContent).toContain('Nearly used up');
    expect(near.querySelector('svg')).toBeTruthy();
    expect(ok.querySelector('svg')).toBeNull();
    expect(ok.textContent.trim()).toBe('10%');
  });

  it('never shows 100% before the budget is reached', () => {
    const { container } = render(<BudgetMeter size="small" budget={1000} actual={996} />);
    expect(container.textContent).toContain('99.6%');
  });

  it('without a budget shows a note instead of a meter', () => {
    const { container } = render(
      <>
        <BudgetMeter title="CC-1" actual={50} />
        <BudgetMeter size="small" budget={0} actual={50} />
      </>
    );
    expect(meters(container)).toHaveLength(0);
    expect(container.textContent.match(/No budget set/g)).toHaveLength(2);
    expect(container.textContent).not.toContain('Over budget');
  });

  it('this request uses a data color, not the warning color; neighbours are separated', () => {
    const { container } = render(<BudgetMeter budget={1000} actual={300} committed={200} request={100} />);
    const segs = container.querySelectorAll('[data-slot="budget-meter-segment"]');
    expect(segs[2].className).not.toContain('bg-warning');
    expect(segs[0].className).not.toContain('border-l-2');
    expect(segs[1].className).toContain('border-l-2');
    expect(segs[2].className).toContain('border-l-2');
  });

  it('over budget: the legend shows the amount once negative in words, without a minus sign', () => {
    const { container } = render(<BudgetMeter budget={1000} actual={1200} formatter={fmt} />);
    const values = [...container.querySelectorAll('[data-slot="budget-meter-value"]')].map((v) => v.textContent);
    expect(values.at(-1)).toBe('Rp 200');
    expect(container.textContent).not.toContain('−');
  });
});
