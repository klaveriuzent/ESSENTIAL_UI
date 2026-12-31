// Statistic: trend words for screen readers, locale numbers, period / asOf, empty / error / loading,
// and Countdown's finished state, onFinish for a past deadline and paused.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Statistic from '@/components/Statistic/Statistic.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const id = (ui) => render(<ConfigProvider locale={idID}>{ui}</ConfigProvider>);
const srText = (el) => [...el.querySelectorAll('.sr-only')].map((n) => n.textContent).join(' | ');

afterEach(() => vi.useRealTimers());

describe('Statistic trend', () => {
  it('reads direction and better / worse from the locale', () => {
    const { container, rerender } = id(<Statistic value={1} trend={{ value: 12 }} />);
    const trend = container.querySelector('[data-slot="statistic-trend"]');
    expect(srText(trend)).toBe('naik 12%, lebih baik');
    rerender(
      <ConfigProvider locale={idID}>
        <Statistic value={1} trend={{ value: -40, good: 'down' }} />
      </ConfigProvider>,
    );
    expect(srText(container.querySelector('[data-slot="statistic-trend"]'))).toBe('turun 40%, lebih baik');
    rerender(
      <ConfigProvider locale={idID}>
        <Statistic value={1} trend={{ value: 8, good: 'down' }} />
      </ConfigProvider>,
    );
    expect(srText(container.querySelector('[data-slot="statistic-trend"]'))).toBe('naik 8%, lebih buruk');
  });

  it('good and bad differ in shape, not only color', () => {
    const { container } = render(
      <>
        <Statistic value={1} trend={{ value: 3 }} />
        <Statistic value={1} trend={{ value: -3 }} />
      </>,
    );
    const [good, bad] = [...container.querySelectorAll('[data-slot="statistic-trend"] > span')];
    expect(good.className).toContain('bg-success/10');
    expect(bad.className).toContain('ring-1');
  });

  it('formats the trend number with the locale separators', () => {
    const { container } = id(<Statistic value={1} trend={{ value: 3.4 }} />);
    expect(container.querySelector('[data-slot="statistic-trend"]').textContent).toContain('+3,4%');
  });
});

describe('Statistic states', () => {
  it('shows period and asOf', () => {
    const { container } = id(<Statistic value={5} period="November 2026" asOf="9 Nov, 10.42" />);
    expect(container.querySelector('[data-slot="statistic-meta"]').textContent).toBe('November 2026 · Per 9 Nov, 10.42');
  });

  it('formats a Date asOf', () => {
    const { container } = render(<Statistic value={5} asOf={new Date(2026, 10, 9, 10, 42)} />);
    expect(container.querySelector('[data-slot="statistic-meta"]').textContent).toMatch(/^As of .*9/);
  });

  it('shows a dash and words for an empty value', () => {
    const { container } = id(<Statistic title="X" />);
    const value = container.querySelector('[data-slot="statistic-value"]');
    expect(value.textContent).toBe('–Belum ada data');
  });

  it('shows a dash and the error text; true uses the locale', () => {
    const { container } = id(<Statistic value={5} error trend={{ value: 2 }} />);
    expect(container.querySelector('[data-slot="statistic-error"]').textContent).toBe('Gagal memuat');
    expect(container.querySelector('[data-slot="statistic-trend"]')).toBeNull();
    const custom = render(<Statistic value={5} error="Server down" />);
    expect(custom.container.querySelector('[data-slot="statistic-error"]').textContent).toBe('Server down');
  });

  it('loading has screen reader text and keeps the trend room', () => {
    const { container, getByRole } = id(<Statistic value={5} loading trend={{ value: 2 }} />);
    expect(getByRole('status').textContent).toBe('Memuat');
    expect(container.querySelectorAll('.animate-pulse').length).toBe(2);
  });
});

describe('Statistic.Countdown', () => {
  it('a past deadline shows the finished text at once and calls onFinish once', () => {
    const onFinish = vi.fn();
    const { container, getByRole } = id(<Statistic.Countdown value={Date.now() - 1000} onFinish={onFinish} />);
    expect(container.querySelector('[data-slot="statistic-value"]').textContent).toBe('Waktu habis');
    expect(getByRole('status').textContent).toBe('Waktu habis');
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('finishedText null keeps the zero time', () => {
    const { container } = render(<Statistic.Countdown value={Date.now() - 1000} finishedText={null} />);
    expect(container.querySelector('[data-slot="statistic-value"]').textContent).toBe('00:00:000 seconds'); // the time, then in words for screen readers
  });

  it('does not announce the ticking time, then announces the end once', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const { getByRole, container } = render(<Statistic.Countdown value={Date.now() + 2000} onFinish={onFinish} />);
    expect(getByRole('status').textContent).toBe('');
    act(() => vi.advanceTimersByTime(3000));
    expect(container.querySelector('[data-slot="statistic-value"]').textContent).toBe('Time is up');
    expect(getByRole('status').textContent).toBe('Time is up');
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('paused freezes the display', () => {
    vi.useFakeTimers();
    const end = Date.now() + 60_000;
    const { container, rerender } = render(<Statistic.Countdown value={end} paused />);
    const before = container.querySelector('[data-slot="statistic-value"]').textContent;
    act(() => vi.advanceTimersByTime(5000));
    expect(container.querySelector('[data-slot="statistic-value"]').textContent).toBe(before);
    rerender(<Statistic.Countdown value={end} />);
    expect(container.querySelector('[data-slot="statistic-value"]').textContent).not.toBe(before);
  });
});
