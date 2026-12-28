// VendorScorecard.Compare: table name and column headers, a real button per vendor, star for the best
// value, partly scored vendors, ties, empty and loading states, and the trend label.
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import VendorScorecard from '@/components/VendorScorecard/VendorScorecard.tsx';

const criteria = [
  { key: 'q', label: 'Quality', weight: 2 },
  { key: 'd', label: 'Delivery', weight: 1 },
];
const vendors = [
  { key: 'a', name: 'PT Alfa Jaya', scores: { q: 4, d: 3 }, history: [70, 74.5] },
  { key: 'b', name: 'CV Beta Mandiri', scores: { q: 3, d: 5 } },
  { key: 'c', name: 'PT Gamma Baru', scores: { q: 5 } },
];

describe('VendorScorecard.Compare', () => {
  it('names the table and gives every column header scope="col"', () => {
    render(<VendorScorecard.Compare vendors={vendors} criteria={criteria} />);
    const table = screen.getByRole('table', { name: 'Vendor comparison' });
    const heads = table.querySelectorAll(':scope > thead th');
    expect(heads).toHaveLength(criteria.length + 5);
    for (const th of heads) expect(th.getAttribute('scope')).toBe('col');
    render(<VendorScorecard.Compare vendors={vendors} criteria={criteria} caption="Vendor ATK 2026" />);
    expect(screen.getByRole('table', { name: 'Vendor ATK 2026' })).toBeTruthy();
  });

  it('selects through a named button with the keyboard, once per press', async () => {
    const onSelect = vi.fn();
    render(<VendorScorecard.Compare vendors={vendors} criteria={criteria} onSelect={onSelect} />);
    const button = screen.getByRole('button', { name: 'Open scorecard of PT Alfa Jaya' });
    expect(button.className).toContain('focus-visible:outline-2');
    // rows are no longer tab stops themselves
    expect(button.closest('tr').hasAttribute('tabindex')).toBe(false);
    button.focus();
    await userEvent.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0][0].key).toBe('a');
    await userEvent.click(button);
    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  it('marks the best value with a star and explains it under the table', () => {
    const { container } = render(<VendorScorecard.Compare vendors={vendors} criteria={criteria} />);
    const best = container.querySelectorAll('[data-slot="vendor-scorecard-compare-best"]');
    expect(best.length).toBeGreaterThan(0);
    for (const b of best) expect(b.querySelector('svg')).toBeTruthy();
    const legend = container.querySelector('[data-slot="vendor-scorecard-compare-legend"]');
    expect(legend.textContent).toContain('Best in this criterion');
    expect(legend.textContent).toContain('A ≥ 85, B ≥ 70, C ≥ 55, D < 55');
    render(<VendorScorecard.Compare vendors={vendors} criteria={criteria} legend={false} data-testid="nolegend" />);
    expect(screen.getByTestId('nolegend').querySelector('[data-slot="vendor-scorecard-compare-legend"]')).toBeNull();
  });

  it('shows how many criteria a partly scored vendor has and can leave it unranked', () => {
    const { container, rerender } = render(<VendorScorecard.Compare vendors={vendors} criteria={criteria} />);
    const row = screen.getByRole('rowheader', { name: 'PT Gamma Baru' }).closest('tr');
    expect(row.textContent).toContain('scored 1 of 2');
    expect(row.cells[0].textContent).toBe('1');
    rerender(<VendorScorecard.Compare vendors={vendors} criteria={criteria} rankIncomplete={false} />);
    const rows = container.querySelectorAll('tbody tr');
    expect(rows[rows.length - 1].textContent).toContain('PT Gamma Baru');
    expect(rows[rows.length - 1].cells[0].textContent).toContain('Not ranked');
    // the missing score is read out, not just a dash
    expect(rows[rows.length - 1].textContent).toContain('Not scored');
  });

  it('says "tie" for a shared rank and marks nobody best when all are equal', () => {
    const same = [
      { key: 'x', name: 'PT Satu', scores: { q: 4, d: 4 } },
      { key: 'y', name: 'PT Dua', scores: { q: 4, d: 4 } },
    ];
    const { container } = render(<VendorScorecard.Compare vendors={same} criteria={criteria} />);
    for (const tr of container.querySelectorAll('tbody tr')) expect(tr.cells[0].textContent).toBe('1(tie)');
    expect(container.querySelector('[data-slot="vendor-scorecard-compare-best"]')).toBeNull();
  });

  it('has an empty text and a loading state', () => {
    const { container, rerender } = render(<VendorScorecard.Compare vendors={[]} criteria={criteria} />);
    expect(container.querySelector('[data-slot="vendor-scorecard-compare-empty"]').textContent).toBe('No vendors to compare yet.');
    rerender(<VendorScorecard.Compare vendors={[]} criteria={criteria} empty="Belum ada penawaran" />);
    expect(screen.getByText('Belum ada penawaran')).toBeTruthy();
    rerender(<VendorScorecard.Compare vendors={vendors} criteria={criteria} loading />);
    expect(screen.getByRole('table').getAttribute('aria-busy')).toBe('true');
    expect(screen.getByRole('status').textContent).toBe('Loading vendor data…');
    expect(screen.queryByText('PT Alfa Jaya')).toBeNull();
  });

  it('labels the small trend with its values and change in the number locale', () => {
    render(
      <ConfigProvider locale={{ global: { numberLocale: 'id-ID' } }}>
        <VendorScorecard.Compare vendors={vendors} criteria={criteria} />
      </ConfigProvider>
    );
    expect(screen.getByLabelText('Trend PT Alfa Jaya: 70, 74,5 (+4,5)')).toBeTruthy();
  });
});

describe('VendorScorecard', () => {
  it('reads out a missing score and says how many criteria were scored', () => {
    const { container } = render(<VendorScorecard vendor={{ name: 'PT Gamma Baru', scores: { q: 5 } }} criteria={criteria} />);
    const values = container.querySelectorAll('[data-slot="vendor-scorecard-value"]');
    expect(values[1].textContent).toContain('Not scored');
    expect(container.textContent).toContain('scored 1 of 2');
    expect(screen.getByRole('img', { name: /scored 1 of 2/ })).toBeTruthy();
  });

  it('an unchanged score has a neutral mark, not an up arrow', () => {
    const trend = (history) => {
      const { container, unmount } = render(<VendorScorecard vendor={{ name: 'PT Alfa', scores: { q: 4 }, history }} criteria={[{ key: 'q', label: 'Quality', weight: 1 }]} />);
      const el = container.querySelector('[data-slot="vendor-scorecard-trend"]');
      const out = { text: el.textContent, className: el.className };
      unmount();
      return out;
    };
    expect(trend([70, 70]).text).toBe('No change since last period');
    expect(trend([70, 70]).className).not.toMatch(/text-(success|danger)/);
    expect(trend([70, 72]).className).toContain('text-success');
    expect(trend([70, 68]).className).toContain('text-danger');
  });
});
