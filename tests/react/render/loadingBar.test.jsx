// LoadingBar: error state, timeout, screen reader messages, no flash on quick loads, and useLoadingBar counting.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, renderHook } from '@testing-library/react';
import LoadingBar, { useLoadingBar } from '@/components/LoadingBar/LoadingBar.tsx';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const bar = (c) => c.querySelector('[data-slot="loading-bar"]');
const line = (c) => c.querySelector('[data-slot="loading-bar-bar"]');
const said = (c) => c.querySelector('[role="status"]').textContent;
const tick = (ms) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('LoadingBar', () => {
  it('waits 200 ms by default, so a quick load never shows the bar', () => {
    const { container, rerender } = render(<LoadingBar loading />);
    expect(bar(container)).toBeNull();
    tick(150);
    rerender(<LoadingBar loading={false} />);
    tick(1000);
    expect(bar(container)).toBeNull();
  });

  it('once shown it stays at least 300 ms', () => {
    const { container, rerender } = render(<LoadingBar loading />);
    tick(200);
    expect(bar(container)).not.toBeNull();
    rerender(<LoadingBar loading={false} />);
    tick(100);
    expect(line(container).style.opacity).toBe('1'); // still running, not fading yet
    tick(250);
    expect(line(container).style.opacity).toBe('0'); // done: fills and fades
    tick(500);
    expect(bar(container)).toBeNull();
  });

  it('status error: red line that stays 2 s without fading, announced once from the locale', () => {
    const { container, rerender } = render(
      <ConfigProvider locale={idID}>
        <LoadingBar loading delay={0} />
      </ConfigProvider>
    );
    tick(400);
    rerender(
      <ConfigProvider locale={idID}>
        <LoadingBar loading={false} status="error" delay={0} />
      </ConfigProvider>
    );
    expect(bar(container).getAttribute('data-status')).toBe('error');
    expect(line(container).style.background).toBe('var(--color-danger)');
    expect(line(container).style.opacity).toBe('1');
    expect(said(container)).toBe('Gagal memuat');
    tick(1900);
    expect(bar(container)).not.toBeNull();
    tick(200);
    expect(bar(container)).toBeNull();
  });

  it('shows the error even when the load failed before the bar appeared', () => {
    const { container, rerender } = render(<LoadingBar loading />);
    tick(50);
    rerender(<LoadingBar loading={false} status="error" />);
    expect(bar(container).getAttribute('data-status')).toBe('error');
    expect(said(container)).toBe('Failed to load');
  });

  it('says "Loading…" only after a second, then "Loaded" once', () => {
    const { container, rerender } = render(<LoadingBar loading delay={0} />);
    tick(500);
    expect(said(container)).toBe('');
    tick(600);
    expect(said(container)).toBe('Loading…');
    rerender(<LoadingBar loading={false} delay={0} />);
    expect(said(container)).toBe('Loaded');
  });

  it('a short load is not announced; announce={false} renders no status line', () => {
    const { container, rerender } = render(<LoadingBar loading delay={0} />);
    tick(400);
    rerender(<LoadingBar loading={false} delay={0} />);
    tick(100);
    expect(said(container)).toBe('');
    const other = render(<LoadingBar loading delay={0} announce={false} />);
    expect(other.container.querySelector('[role="status"]')).toBeNull();
  });

  it('timeout: warning color, announced, onTimeout called once', () => {
    const onTimeout = vi.fn();
    const { container } = render(<LoadingBar loading delay={0} timeout={3000} onTimeout={onTimeout} />);
    tick(2900);
    expect(onTimeout).not.toHaveBeenCalled();
    tick(200);
    expect(onTimeout).toHaveBeenCalledTimes(1);
    expect(bar(container).getAttribute('data-status')).toBe('slow');
    expect(line(container).style.background).toContain('--fg-warning');
    expect(said(container)).toBe('Still loading. This is taking longer than usual.');
    tick(30000);
    expect(onTimeout).toHaveBeenCalledTimes(1);
  });

  it('the name comes from the locale; aria-label still wins', () => {
    const { container } = render(
      <ConfigProvider locale={idID}>
        <LoadingBar loading delay={0} />
      </ConfigProvider>
    );
    expect(bar(container).getAttribute('aria-label')).toBe('Memuat');
    const own = render(<LoadingBar loading delay={0} aria-label="Memuat laporan" />);
    expect(bar(own.container).getAttribute('aria-label')).toBe('Memuat laporan');
  });

  it('cleans up its timers on unmount', () => {
    const onTimeout = vi.fn();
    const { unmount } = render(<LoadingBar loading delay={0} timeout={1000} onTimeout={onTimeout} />);
    unmount();
    tick(5000);
    expect(onTimeout).not.toHaveBeenCalled();
  });
});

describe('useLoadingBar', () => {
  it('stays loading until the last load ends; a failed one turns the end into an error', () => {
    const { result } = renderHook(() => useLoadingBar());
    let stopA;
    act(() => {
      stopA = result.current.start();
      result.current.start();
    });
    expect(result.current.active).toBe(2);
    expect(result.current.props).toEqual({ loading: true, status: 'normal' });
    act(() => stopA());
    act(() => stopA()); // a second call does nothing
    expect(result.current.props.loading).toBe(true);
    act(() => result.current.error());
    expect(result.current.props).toEqual({ loading: false, status: 'error' });
    act(() => {
      result.current.start();
    });
    expect(result.current.props).toEqual({ loading: true, status: 'normal' }); // a new batch starts clean
    act(() => result.current.done());
    act(() => result.current.done()); // never below zero
    expect(result.current.active).toBe(0);
    expect(result.current.props.status).toBe('normal');
  });
});
