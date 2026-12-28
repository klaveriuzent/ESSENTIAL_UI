// List in React: loading, error, no results, load more (focus and announcement), page change, names.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import List from '@/components/List/List.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const data = Array.from({ length: 5 }, (_, i) => ({ key: `k${i}`, name: `Item ${i + 1}` }));
const row = (d) => <List.Item>{d.name}</List.Item>;

describe('List states', () => {
  it('loading with no data: placeholders only, no "No data", content inert', () => {
    const { container } = render(<List loading dataSource={[]} renderItem={row} />);
    expect(screen.queryByText('No data')).toBeNull();
    const sk = part(container, 'list-skeleton');
    expect(sk.getAttribute('aria-hidden')).toBe('true');
    expect(sk.closest('[inert]')).toBeTruthy();
    expect(screen.getByRole('status', { name: /loading/i })).toBeTruthy();
  });

  it('loading with data keeps the items behind the spinner, inert', () => {
    const { container } = render(<List loading dataSource={data} renderItem={row} />);
    expect(container.querySelectorAll('[data-slot="list-item"]')).toHaveLength(5);
    expect(part(container, 'list-items').closest('[inert]')).toBeTruthy();
  });

  it('error: message, reason and a Reload button', () => {
    const onRetry = vi.fn();
    render(<List error="Server sibuk" onRetry={onRetry} dataSource={[]} renderItem={row} />);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('The items could not be loaded');
    expect(alert.textContent).toContain('Server sibuk');
    fireEvent.click(screen.getByRole('button', { name: /Reload/ }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('no results names the search term and offers Clear filters', () => {
    const onClear = vi.fn();
    const { rerender } = render(<List filtered="pompa" onClearFilters={onClear} dataSource={[]} renderItem={row} />);
    expect(screen.getByText('No items match “pompa”')).toBeTruthy();
    expect(screen.queryByText('No data')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Clear filters/ }));
    expect(onClear).toHaveBeenCalled();
    rerender(<List filtered dataSource={[]} renderItem={row} />);
    expect(screen.getByText('No items match the search or filters')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('the header names the list', () => {
    const { container } = render(<List header="Dokumen terbaru" dataSource={data} renderItem={row} />);
    expect(screen.getByRole('list', { name: 'Dokumen terbaru' })).toBe(part(container, 'list-items'));
  });

  it('paging shows the range by default and reads the new range out', () => {
    render(<List dataSource={data} pagination={{ pageSize: 2 }} renderItem={row} />);
    expect(screen.getByText('1–2 of 5')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /3/ }));
    expect(screen.getAllByRole('status').some((s) => s.textContent === 'Items 5–5 of 5')).toBe(true);
  });

  it('showTotal: false still hides the range', () => {
    render(<List dataSource={data} pagination={{ pageSize: 2, showTotal: false }} renderItem={row} />);
    expect(screen.queryByText('1–2 of 5')).toBeNull();
  });
});

function LoadMoreDemo({ async = false }) {
  const [n, setN] = useState(2);
  const onLoadMore = () => {
    if (!async) return setN((x) => x + 2);
    return new Promise((resolve) => setTimeout(resolve, 20)).then(() => setN((x) => x + 2));
  };
  return <List dataSource={data.slice(0, n)} renderItem={row} onLoadMore={onLoadMore} hasMore={n < data.length} />;
}

describe('List load more', () => {
  it('announces new items, keeps the focus, ends with a focusable "All items are shown"', async () => {
    render(<LoadMoreDemo />);
    const button = screen.getByRole('button', { name: 'Load more' });
    button.focus();
    fireEvent.click(button);
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('2 new items loaded'));
    expect(document.activeElement).toBe(button);
    fireEvent.click(button);
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('1 new item loaded'));
    expect(screen.getByRole('status').textContent).toContain('All items are shown');
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
    const done = screen.getByText('All items are shown', { selector: 'span' });
    expect(done.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(done);
  });

  it('a promise: the button shows loading and ignores a second click', async () => {
    const onLoadMore = vi.fn(() => new Promise((r) => setTimeout(r, 20)));
    render(<List dataSource={data.slice(0, 2)} renderItem={row} onLoadMore={onLoadMore} />);
    const button = screen.getByRole('button', { name: /Load more/ });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(button.getAttribute('aria-busy')).toBe('true'));
    await waitFor(() => expect(button.getAttribute('aria-busy')).toBeNull());
    fireEvent.click(button);
    expect(onLoadMore).toHaveBeenCalledTimes(2);
  });

  it('a rejected load ends the loading state; unmount while loading is safe', async () => {
    let reject;
    const onLoadMore = () => new Promise((_, r) => (reject = r));
    const { unmount } = render(<List dataSource={data} renderItem={row} onLoadMore={onLoadMore} />);
    const button = screen.getByRole('button', { name: /Load more/ });
    fireEvent.click(button);
    await act(async () => reject(new Error('x')));
    expect(button.getAttribute('aria-busy')).toBeNull();
    fireEvent.click(button);
    unmount();
    await act(async () => reject(new Error('y')));
  });

  it('a loadMore node of your own wins over onLoadMore', () => {
    render(<List dataSource={data} renderItem={row} onLoadMore={() => {}} loadMore={<span>Punyaku</span>} />);
    expect(screen.getByText('Punyaku')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
  });
});
