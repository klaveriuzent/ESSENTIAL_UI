import { describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { useState } from 'react';
import TaxSummary from '@/components/TaxSummary/TaxSummary.tsx';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import { computeTax } from '@klaveriuzent/essential-ui-core/TaxSummary/tax.js';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const status = (c) => c.querySelector('[data-slot="tax-summary-status"]');

describe('TaxSummary deducted rows', () => {
  it('shows a real minus next to the currency and a hidden word for screen readers', () => {
    const { container } = render(
      <ConfigProvider locale={idID}>
        <TaxSummary subtotal={1_000_000} discount={0.05} discountType="percent" pph="23" />
      </ConfigProvider>
    );
    for (const type of ['discount', 'pph']) {
      const dd = container.querySelector(`[data-type="${type}"] dd`);
      expect(dd.textContent).toMatch(/^dikurangi \u2212Rp \d/);
      expect(dd.querySelector('.sr-only').textContent).toBe('dikurangi ');
      expect(dd.querySelector('[aria-hidden="true"]').textContent).toBe('\u2212');
    }
    expect(container.textContent).not.toContain('- Rp');
  });

  it('passes the minus amount to rowRender', () => {
    render(<TaxSummary subtotal={1000} pph="23" rowRender={(row, info) => <span data-testid={row.type}>{info.amount}</span>} />);
    expect(screen.getByTestId('pph').textContent).toBe('\u2212Rp 20');
  });
});

describe('TaxSummary abbreviations', () => {
  it('wraps DPP, PPN and PPh in abbr with the full name from the locale', () => {
    const { container } = render(
      <ConfigProvider locale={idID}>
        <TaxSummary subtotal={1_200_000} ppnRate={0.12} dpp={11 / 12} pph="23" />
      </ConfigProvider>
    );
    const titles = [...container.querySelectorAll('abbr')].map((a) => `${a.textContent}=${a.title}`);
    expect(titles).toEqual(['DPP=Dasar Pengenaan Pajak', 'PPN=Pajak Pertambahan Nilai', 'PPh=Pajak Penghasilan']);
    expect(container.querySelector('[data-type="pph"] dt').textContent).toBe('PPh 23 2% × Rp 1.200.000');
  });
});

describe('TaxSummary notes', () => {
  it('keeps the inclusive note with a ready value', () => {
    render(<TaxSummary value={computeTax(1_110_000, { inclusive: true })} />);
    expect(screen.getByText('Prices include VAT')).toBeInTheDocument();
  });

  it('says when the discount was limited to the subtotal', () => {
    render(<TaxSummary subtotal={50_000} discount={80_000} />);
    expect(screen.getByText('Discount limited to the subtotal')).toBeInTheDocument();
  });

  it('shows an unknown PPh type in place and skips it instead of breaking', () => {
    const { container } = render(<TaxSummary subtotal={1000} pph={[{ type: 'xx' }, '23']} />);
    expect(screen.getByText('Unknown withholding type "xx"; row skipped')).toBeInTheDocument();
    expect(container.querySelectorAll('[data-type="pph"]')).toHaveLength(1);
  });

  it('showMethod writes the rounding rule and the PPN formula', () => {
    render(
      <ConfigProvider locale={idID}>
        <TaxSummary subtotal={1_200_000} ppnRate={0.12} dpp={11 / 12} showMethod />
      </ConfigProvider>
    );
    expect(screen.getByText('Dibulatkan ke rupiah terdekat \u00b7 PPN 12% \u00d7 DPP 11/12')).toBeInTheDocument();
  });
});

describe('TaxSummary announcement', () => {
  function Host({ announce }) {
    const [qty, setQty] = useState(1);
    return (
      <>
        <input aria-label="qty" value={qty} onChange={(e) => setQty(Number(e.target.value) || 0)} />
        <TaxSummary lines={[{ qty, price: 1000 }]} pph="23" announce={announce} />
      </>
    );
  }

  it('announces the amount payable once after changes settle, not on first render', () => {
    vi.useFakeTimers();
    try {
      const { container, getByLabelText, rerender } = render(<Host />);
      const input = getByLabelText('qty');
      input.focus();
      act(() => vi.advanceTimersByTime(1000));
      expect(status(container).textContent).toBe('');
      expect(status(container).getAttribute('aria-live')).toBe('polite');
      // quick typing: only the last value is announced
      for (const v of ['2', '3', '4']) {
        act(() => {
          const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          set.call(input, v);
          input.dispatchEvent(new Event('input', { bubbles: true }));
        });
        act(() => vi.advanceTimersByTime(200));
      }
      expect(status(container).textContent).toBe('');
      act(() => vi.advanceTimersByTime(500));
      expect(status(container).textContent).toBe('Amount payable Rp 4.360');
      expect(document.activeElement).toBe(input);
      // back and forth to the same value within the delay: nothing new
      act(() => {
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        set.call(input, '5');
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
      act(() => {
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        set.call(input, '4');
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
      act(() => vi.advanceTimersByTime(1000));
      expect(status(container).textContent).toBe('Amount payable Rp 4.360');
      rerender(<Host announce={false} />);
    } finally {
      vi.useRealTimers();
    }
  });
});
