// PullToRefresh: visible Refresh button, error with Try again, time limit, last updated time, busy state,
// focus kept while loading, and sideways swipes not taken as a pull.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import PullToRefresh from '@/components/PullToRefresh/PullToRefresh.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe('PullToRefresh', () => {
  it('shows a Refresh button without focus, at least 44 px, and one click refreshes (mouse off)', async () => {
    const onRefresh = vi.fn(() => Promise.resolve());
    const { container } = render(
      <PullToRefresh onRefresh={onRefresh}>
        <p>list</p>
      </PullToRefresh>
    );
    const button = screen.getByRole('button', { name: 'Refresh' });
    expect(button.className).not.toContain('sr-only');
    expect(button.className).toContain('min-h-11');
    expect(button.className).toContain('min-w-11');
    expect(part(container, 'pull-to-refresh-bar')).not.toBeNull();
    fireEvent.click(button);
    expect(onRefresh).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(container.textContent).toContain('Updated'));
  });

  it('showButton={false} keeps the old focus-only button', () => {
    const { container } = render(<PullToRefresh showButton={false} />);
    expect(screen.getByRole('button', { name: 'Refresh' }).className).toContain('sr-only');
    expect(part(container, 'pull-to-refresh-bar')).toBeNull();
  });

  it('a failed refresh says so in Indonesian, keeps the content, announces once, and Try again calls onRefresh again', async () => {
    const onError = vi.fn();
    const onRefresh = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(undefined);
    const { container } = render(
      <ConfigProvider locale={idID}>
        <PullToRefresh onRefresh={onRefresh} onError={onError} lastUpdated={new Date(2026, 11, 28, 9, 0)}>
          <p>daftar</p>
        </PullToRefresh>
      </ConfigProvider>
    );
    expect(container.textContent).toMatch(/Terakhir diperbarui pukul 09.00/);
    fireEvent.click(screen.getByRole('button', { name: 'Muat ulang' }));
    const retry = await screen.findByRole('button', { name: 'Coba lagi' });
    expect(onError).toHaveBeenCalledTimes(1);
    const live = container.querySelector('[aria-live="polite"]');
    expect(live.textContent).toMatch(/^Gagal memuat ulang\. Data yang tampil dari pukul 09.00\.$/);
    expect(part(container, 'pull-to-refresh-status').textContent).toContain('Gagal memuat ulang');
    expect(part(container, 'pull-to-refresh-content').textContent).toBe('daftar');
    expect(container.textContent).not.toMatch(/Diperbarui$/);
    fireEvent.click(retry);
    expect(onRefresh).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(live.textContent).toBe('Diperbarui'));
    expect(screen.queryByRole('button', { name: 'Coba lagi' })).toBeNull();
  });

  it('a failed refresh shows Try again even with showButton={false}', async () => {
    render(<PullToRefresh showButton={false} onRefresh={() => Promise.reject(new Error('x'))} />);
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    const retry = await screen.findByRole('button', { name: 'Try again' });
    expect(retry.className).not.toContain('sr-only');
  });

  it('a refresh past the time limit counts as failed; a late answer is ignored', async () => {
    const late = deferred();
    const { container } = render(<PullToRefresh timeout={30} onRefresh={() => late.promise} />);
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await screen.findByRole('button', { name: 'Try again' }, { timeout: 3000 });
    await act(async () => late.resolve());
    expect(container.textContent).toContain('Could not refresh');
    expect(container.textContent).not.toContain('Updated');
  });

  it('keeps focus on the button while loading (aria-disabled), ignores repeat clicks, and marks the content busy', async () => {
    const run = deferred();
    const onRefresh = vi.fn(() => run.promise);
    const { container } = render(<PullToRefresh onRefresh={onRefresh} />);
    const button = screen.getByRole('button', { name: 'Refresh' });
    button.focus();
    fireEvent.click(button);
    fireEvent.click(button);
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(button.disabled).toBe(false);
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement).toBe(button);
    expect(part(container, 'pull-to-refresh-content').getAttribute('aria-busy')).toBe('true');
    await act(async () => run.resolve());
    expect(part(container, 'pull-to-refresh-content').hasAttribute('aria-busy')).toBe(false);
  });

  it('does not refresh or set state after it unmounts mid-refresh', async () => {
    const run = deferred();
    const onError = vi.fn();
    const { unmount } = render(<PullToRefresh onRefresh={() => run.promise} onError={onError} />);
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    unmount();
    await act(async () => run.reject(new Error('gone')));
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('a mostly sideways touch move is not a pull', () => {
    const onRefresh = vi.fn();
    const { container } = render(<PullToRefresh onRefresh={onRefresh} />);
    const root = part(container, 'pull-to-refresh');
    const touch = (type, x, y) => {
      const e = new Event(type, { bubbles: true, cancelable: true });
      e.touches = type === 'touchend' ? [] : [{ clientX: x, clientY: y }];
      act(() => root.dispatchEvent(e));
    };
    touch('touchstart', 0, 0);
    touch('touchmove', 30, 8);
    touch('touchmove', 200, 200);
    touch('touchend');
    expect(onRefresh).not.toHaveBeenCalled();
    expect(part(container, 'pull-to-refresh-indicator').style.height).toBe('0px');
    touch('touchstart', 0, 0);
    touch('touchmove', 2, 20);
    touch('touchmove', 2, 400);
    touch('touchend');
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('a mouse pull the browser interrupts goes back without a refresh, and a new pull works', () => {
    const onRefresh = vi.fn(() => new Promise(() => {}));
    const { container } = render(
      <PullToRefresh mouse onRefresh={onRefresh} threshold={40}>
        <p>list</p>
      </PullToRefresh>
    );
    const target = screen.getByText('list');
    const mouse = (type, y) => fireEvent(target, new PointerEvent(type, { bubbles: true, cancelable: true, pointerType: 'mouse', button: 0, clientX: 0, clientY: y }));
    for (const lost of ['pointercancel', 'lostpointercapture']) {
      mouse('pointerdown', 0);
      mouse('pointermove', 20);
      mouse('pointermove', 400);
      expect(container.textContent).toContain('Release to refresh');
      mouse(lost, 400);
      expect(container.textContent).not.toContain('Release to refresh');
      mouse('pointermove', 500); // no button held any more: nothing moves
      expect(container.textContent).not.toContain('Release to refresh');
    }
    expect(onRefresh).not.toHaveBeenCalled();
    mouse('pointerdown', 0);
    mouse('pointermove', 20);
    mouse('pointermove', 400);
    mouse('pointerup', 400);
    mouse('lostpointercapture', 400);
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('a touch inside a nested area that is scrolled down is not a pull; at its top it is', () => {
    const onRefresh = vi.fn();
    render(
      <PullToRefresh onRefresh={onRefresh}>
        <div data-testid="inner">
          <p>row</p>
        </div>
      </PullToRefresh>
    );
    const inner = screen.getByTestId('inner');
    const drag = () => {
      for (const [type, y] of [['touchstart', 0], ['touchmove', 20], ['touchmove', 400], ['touchend', 400]]) {
        const e = new Event(type, { bubbles: true, cancelable: true });
        e.touches = type === 'touchend' ? [] : [{ clientX: 0, clientY: y }];
        act(() => screen.getByText('row').dispatchEvent(e));
      }
    };
    Object.defineProperty(inner, 'scrollTop', { value: 50, configurable: true });
    drag();
    expect(onRefresh).not.toHaveBeenCalled();
    Object.defineProperty(inner, 'scrollTop', { value: 0, configurable: true });
    drag();
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });
});
