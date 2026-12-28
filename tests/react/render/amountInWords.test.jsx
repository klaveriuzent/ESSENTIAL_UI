// AmountInWords: visible empty and invalid states, development warnings, Indonesian-format strings.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import AmountInWords from '@/components/AmountInWords/AmountInWords.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const root = (container) => container.querySelector('[data-slot="amount-in-words"]');
const text = (container) => container.querySelector('[data-slot="amount-in-words-text"]');

afterEach(() => vi.restoreAllMocks());

describe('AmountInWords invalid and empty values', () => {
  it.each([
    ['text that is not a number', '12a'],
    ['NaN', NaN],
    ['a 40-digit amount', '1'.padEnd(40, '0')],
  ])('%s shows a visible mark, data-invalid and one warning', (_, value) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = render(<AmountInWords value={value} lang="id" />);
    expect(root(container).getAttribute('data-invalid')).toBe('true');
    expect(text(container).textContent).toBe('— Invalid amount');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain(typeof value === 'string' ? JSON.stringify(value) : String(value));
  });

  it('takes the invalid text from the locale', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = render(
      <ConfigProvider locale={idID}>
        <AmountInWords value="abc" />
      </ConfigProvider>,
    );
    expect(text(container).textContent).toBe('— Nominal tidak valid');
    expect(container.textContent).toContain('Terbilang:');
  });

  it('an empty value shows a dash, not the label alone', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container, rerender } = render(<AmountInWords value={null} />);
    expect(root(container).getAttribute('data-empty')).toBe('true');
    expect(root(container).hasAttribute('data-invalid')).toBe(false);
    expect(text(container).textContent).toBe('—No amount yet');
    expect(text(container).querySelector('.sr-only').textContent).toBe('No amount yet');
    rerender(<AmountInWords value="  " />);
    expect(root(container).getAttribute('data-empty')).toBe('true');
    expect(warn).not.toHaveBeenCalled();
  });

  it('a valid value has neither flag', () => {
    const { container } = render(<AmountInWords value={1500} lang="id" />);
    expect(root(container).hasAttribute('data-invalid')).toBe(false);
    expect(root(container).hasAttribute('data-empty')).toBe(false);
    expect(text(container).textContent).toBe('Seribu lima ratus rupiah');
  });
});

describe('AmountInWords number precision and formats', () => {
  it('warns for a number above Number.MAX_SAFE_INTEGER but still writes it', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = render(<AmountInWords value={2 ** 60} lang="id" currency="" />);
    expect(text(container).textContent).not.toBe('');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('MAX_SAFE_INTEGER');
  });

  it('reads Indonesian-format strings', () => {
    const { container, rerender } = render(<AmountInWords value="1.000.000" lang="id" />);
    expect(text(container).textContent).toBe('Satu juta rupiah');
    rerender(<AmountInWords value="1.500" lang="id" decimalSeparator="," />);
    expect(text(container).textContent).toBe('Seribu lima ratus rupiah');
  });
});
