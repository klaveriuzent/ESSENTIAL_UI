// Conversations: the "more" button beside each row (never inside it), delete with Undo and where focus goes,
// one Tab stop for the list, the open row marked by more than a tint, search without matches, loading and
// load errors, and the online dot read out.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Conversations from '@/components/Conversations/Conversations.tsx';

const parts = (root, name) => [...root.querySelectorAll(`[data-slot="${name}"]`)];

const items = [
  { key: 'a', title: 'Rina Wati', description: 'Quotation attached', online: true },
  { key: 'b', title: 'Warehouse', description: 'Stock count done' },
  { key: 'c', title: 'Budi', description: 'Ok' },
  { key: 'd', title: 'Old vendor', disabled: true },
];

describe('Conversations row actions', () => {
  it('puts a labelled "more" button beside each enabled row, not inside it', () => {
    const { container } = render(<Conversations items={items} actions={[{ key: 'pin', label: 'Pin' }]} />);
    const more = parts(container, 'conversations-more');
    expect(more.map((b) => b.getAttribute('aria-label'))).toEqual(['More for Rina Wati', 'More for Warehouse', 'More for Budi']);
    expect(container.querySelector('button button')).toBeNull();
    expect(more[0].closest('li').querySelector('[data-slot="conversations-item"]')).not.toBeNull();
  });

  it('reports the picked action', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    const { container } = render(<Conversations items={items} actions={(it) => [{ key: 'pin', label: `Pin ${it.title}` }]} onAction={onAction} />);
    await user.click(parts(container, 'conversations-more')[1]);
    await user.click(await screen.findByRole('menuitem', { name: 'Pin Warehouse' }));
    expect(onAction).toHaveBeenCalledWith('pin', items[1]);
  });

  it('deletes with Undo, moves focus to the next row, and calls onDelete when the time is up', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const onDelete = vi.fn();
      const { container } = render(<Conversations items={items} onDelete={onDelete} undoDuration={6000} />);
      await user.click(parts(container, 'conversations-more')[0]);
      await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
      expect(parts(container, 'conversations-title').map((t) => t.textContent)).toEqual(['Warehouse', 'Budi', 'Old vendor']);
      await waitFor(() => expect(document.activeElement?.dataset.key).toBe('b'));
      expect(screen.getByText('"Rina Wati" deleted')).toBeTruthy();
      // Undo brings the row back and focuses it
      await user.click(screen.getByRole('button', { name: 'Undo' }));
      expect(parts(container, 'conversations-title')[0].textContent).toBe('Rina Wati');
      await waitFor(() => expect(document.activeElement?.dataset.key).toBe('a'));
      // delete the last enabled row: focus goes to the one before
      await user.click(parts(container, 'conversations-more')[2]);
      await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
      await waitFor(() => expect(document.activeElement?.dataset.key).toBe('b'));
      act(() => vi.advanceTimersByTime(4000));
      expect(onDelete).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(2500));
      expect(onDelete).toHaveBeenCalledWith(items[2]);
      expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  }, 15000);

  it('deletes a waiting row when the list unmounts', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    const { container, unmount } = render(<Conversations items={items} onDelete={onDelete} />);
    await user.click(parts(container, 'conversations-more')[0]);
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    unmount();
    expect(onDelete).toHaveBeenCalledWith(items[0]);
  });
});

describe('Conversations keyboard and states', () => {
  it('has one Tab stop: the open row and its "more" button', () => {
    const { container } = render(<Conversations items={items} activeKey="b" onDelete={() => {}} />);
    const rows = parts(container, 'conversations-item');
    expect(rows.map((r) => r.tabIndex)).toEqual([-1, 0, -1, -1]);
    expect(parts(container, 'conversations-more').map((b) => b.tabIndex)).toEqual([-1, 0, -1]);
    fireEvent.focus(rows[2]);
    expect(parts(container, 'conversations-item').map((r) => r.tabIndex)).toEqual([-1, -1, 0, -1]);
  });

  it('marks the open row with a bar and a bold title, and reads out the online dot', () => {
    const { container } = render(<Conversations items={items} activeKey="b" />);
    const row = parts(container, 'conversations-item')[1];
    expect(row.className).toContain('before:bg-primary');
    expect(row.className).toContain('focus-visible:ring-primary ');
    expect(parts(container, 'conversations-title')[1].className).toContain('font-semibold');
    expect(parts(container, 'conversations-item')[0].textContent).toContain('Online');
  });

  it('says what found nothing, clears the search and announces the count', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    const { container } = render(<Conversations items={items} showSearch onSearch={onSearch} />);
    const box = screen.getByRole('searchbox');
    await user.type(box, 'stock');
    expect(screen.getAllByRole('status')[0].textContent).toBe('1 conversation');
    await user.type(box, 'zzz');
    expect(parts(container, 'conversations-empty')[0].textContent).toContain('No conversations found for "stockzzz"');
    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(onSearch).toHaveBeenLastCalledWith('');
    expect(document.activeElement).toBe(box);
    expect(parts(container, 'conversations-item')).toHaveLength(4);
  });

  it('shows placeholder rows while loading and an error with Reload', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { container, rerender } = render(<Conversations items={[]} loading />);
    expect(parts(container, 'conversations-loading')[0].getAttribute('role')).toBe('status');
    expect(parts(container, 'conversations-empty')).toHaveLength(0);
    rerender(<Conversations items={[]} error onRetry={onRetry} />);
    expect(screen.getByRole('alert').textContent).toContain('Conversations could not be loaded');
    expect(parts(container, 'conversations-empty')).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: 'Reload' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('the title names the list; the muted and pinned icons are named images', () => {
    render(<Conversations title="Pesan" items={[{ key: 'a', title: 'Rina', muted: true, pinned: true }]} />);
    expect(screen.getByRole('list', { name: 'Pesan' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Muted' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Pinned' })).toBeInTheDocument();
  });
});
