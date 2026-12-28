// NotificationCenter keyboard and screen reader behaviour: focus into the panel and back, Tab kept inside,
// the bell's name with the count, a polite announcement of new notifications, "Unread" as text, tabs,
// undo for "Mark all as read", loading and error states.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NotificationCenter from '@/components/NotificationCenter/NotificationCenter.tsx';

const now = Date.now();
const items = [
  { key: 1, type: 'warning', title: 'PR-0138 SLA', time: now - 60000 },
  { key: 2, title: 'PO-0057 disetujui', time: now - 120000 },
  { key: 3, title: 'Laporan bulanan', time: now - 180000, read: true },
];
const part = (name) => document.body.querySelector(`[data-slot="notification-center-${name}"]`);
const rows = () => [...document.body.querySelectorAll('[data-slot="notification-center-item"]')];

describe('NotificationCenter accessibility', () => {
  it('names the bell with the unread count, without a count when nothing is unread', () => {
    const { rerender } = render(<NotificationCenter items={items} />);
    const bell = screen.getByRole('button', { name: 'Notifications, 2 unread' });
    expect(bell.getAttribute('aria-haspopup')).toBe('dialog');
    expect(bell.getAttribute('aria-expanded')).toBe('false');
    rerender(<NotificationCenter items={items.map((it) => ({ ...it, read: true }))} />);
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeTruthy();
  });

  it('opening moves focus to the title of a named dialog; Escape gives focus back to the bell', async () => {
    const user = userEvent.setup();
    render(<NotificationCenter items={items} />);
    const bell = screen.getByRole('button', { name: /Notifications/ });
    await user.click(bell);
    const dialog = screen.getByRole('dialog', { name: 'Notifications' });
    expect(bell.getAttribute('aria-expanded')).toBe('true');
    expect(bell.getAttribute('aria-controls')).toBe(dialog.id);
    await waitFor(() => expect(document.activeElement).toBe(part('title')));
    expect(part('title').getAttribute('role')).toBe('heading');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(bell));
  });

  it('Tab and Shift+Tab stay inside the panel', async () => {
    const user = userEvent.setup();
    render(<NotificationCenter items={items} onViewAll={() => {}} />);
    await user.click(screen.getByRole('button', { name: /Notifications/ }));
    await waitFor(() => expect(document.activeElement).toBe(part('title')));
    const footer = part('footer');
    footer.focus();
    fireEvent.keyDown(footer, { key: 'Tab' });
    expect(document.activeElement).toBe(part('read-all'));
    fireEvent.keyDown(part('read-all'), { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(footer);
    part('title').focus();
    fireEvent.keyDown(part('title'), { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(footer);
  });

  it('after an item or "View all" focus goes back to the bell, not the page', async () => {
    const user = userEvent.setup();
    const onItemClick = vi.fn();
    const onViewAll = vi.fn();
    render(<NotificationCenter items={items} onItemClick={onItemClick} onViewAll={onViewAll} />);
    const bell = screen.getByRole('button', { name: /Notifications/ });
    await user.click(bell);
    await user.click(rows()[0]);
    expect(onItemClick).toHaveBeenCalledWith(items[0]);
    await waitFor(() => expect(document.activeElement).toBe(bell));
    await user.click(bell);
    await user.click(part('footer'));
    expect(onViewAll).toHaveBeenCalled();
    await waitFor(() => expect(document.activeElement).toBe(bell));
  });

  it('does not pull focus when the panel is open from the first render', () => {
    render(<NotificationCenter items={items} open />);
    expect(document.activeElement).toBe(document.body);
  });

  it('unread rows say "Unread" as text; the dot is hidden', () => {
    render(<NotificationCenter items={items} open groupByDay={false} />);
    const [a, , c] = rows();
    expect(a.textContent.startsWith('Unread: ')).toBe(true);
    expect(c.textContent).not.toContain('Unread');
    expect(part('item-dot').getAttribute('aria-hidden')).toBe('true');
    expect(part('item-dot').hasAttribute('aria-label')).toBe(false);
  });

  it('announces a rise in the unread count once, politely', async () => {
    vi.useFakeTimers();
    try {
      const { rerender, container } = render(<NotificationCenter items={items} />);
      const live = container.querySelector('[aria-live="polite"]');
      expect(live.textContent).toBe('');
      rerender(<NotificationCenter items={[{ key: 9, title: 'Baru', time: now }, ...items]} />);
      await act(async () => vi.advanceTimersByTime(150));
      expect(live.textContent).toBe('1 new notification');
      // fewer unread: nothing new to say
      rerender(<NotificationCenter items={items.map((it) => ({ ...it, read: true }))} />);
      await act(async () => vi.advanceTimersByTime(7000));
      expect(live.textContent).toBe('');
      rerender(<NotificationCenter items={items} />);
      await act(async () => vi.advanceTimersByTime(150));
      expect(live.textContent).toBe('2 new notifications');
      expect(document.activeElement).toBe(document.body);
    } finally {
      vi.useRealTimers();
    }
  });

  it('an own trigger gets aria-expanded, aria-haspopup and the count as description', async () => {
    const user = userEvent.setup();
    render(
      <NotificationCenter items={items}>
        <button type="button" aria-describedby="x">
          Kotak masuk
        </button>
      </NotificationCenter>
    );
    const btn = screen.getByRole('button', { name: 'Kotak masuk' });
    expect(btn.getAttribute('aria-haspopup')).toBe('dialog');
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    const [own, count] = btn.getAttribute('aria-describedby').split(' ');
    expect(own).toBe('x');
    expect(document.getElementById(count).textContent).toBe('2 unread');
    await user.click(btn);
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(document.activeElement).toBe(btn));
  });

  it('tabs: tabpanel linked to the selected tab, arrow keys switch, roving tabindex', () => {
    render(<NotificationCenter items={items} open />);
    const [all, unread] = screen.getAllByRole('tab');
    const panel = screen.getByRole('tabpanel');
    expect(all.getAttribute('aria-controls')).toBe(panel.id);
    expect(panel.getAttribute('aria-labelledby')).toBe(all.id);
    expect(all.tabIndex).toBe(0);
    expect(unread.tabIndex).toBe(-1);
    all.focus();
    fireEvent.keyDown(all, { key: 'ArrowRight' });
    expect(unread.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(unread);
    expect(panel.getAttribute('aria-labelledby')).toBe(unread.id);
    expect(rows()).toHaveLength(2);
    fireEvent.keyDown(unread, { key: 'Home' });
    expect(all.getAttribute('aria-selected')).toBe('true');
  });

  it('"Mark all as read" can be undone; focus moves to Undo and back', async () => {
    const user = userEvent.setup();
    const onReadAll = vi.fn();
    render(<NotificationCenter items={items} open onReadAll={onReadAll} />);
    await user.click(part('read-all'));
    expect(onReadAll).toHaveBeenCalled();
    expect(part('read-all').disabled).toBe(true);
    const undo = screen.getByRole('button', { name: 'Undo' });
    expect(part('undo').getAttribute('role')).toBe('status');
    await waitFor(() => expect(document.activeElement).toBe(undo));
    await user.click(undo);
    expect(part('undo')).toBeNull();
    expect(rows().filter((r) => !r.dataset.read)).toHaveLength(2);
    await waitFor(() => expect(document.activeElement).toBe(part('read-all')));
  });

  it('with onRead the undo needs onUnread, which gets the keys back', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<NotificationCenter items={items} open onRead={() => {}} />);
    await user.click(part('read-all'));
    expect(part('undo')).toBeNull();
    const onUnread = vi.fn();
    rerender(<NotificationCenter items={items} open onRead={() => {}} onUnread={onUnread} />);
    await user.click(part('read-all'));
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onUnread).toHaveBeenCalledWith([1, 2]);
  });

  it('opening an item in the Unread tab keeps focus in the list', async () => {
    const user = userEvent.setup();
    render(<NotificationCenter items={items} open groupByDay={false} />);
    await user.click(screen.getAllByRole('tab')[1]);
    await user.click(rows()[0]);
    expect(rows()).toHaveLength(1);
    await waitFor(() => expect(document.activeElement).toBe(rows()[0]));
  });

  it('loading shows skeleton rows, not the empty text; error shows a message and Try again', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { rerender } = render(<NotificationCenter items={[]} open loading />);
    expect(part('loading').getAttribute('aria-busy')).toBe('true');
    expect(part('empty')).toBeNull();
    expect(document.body.textContent).toContain('Loading notifications');
    rerender(<NotificationCenter items={[]} open error onRetry={onRetry} />);
    expect(screen.getByRole('alert').textContent).toContain("Couldn't load notifications");
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
    rerender(<NotificationCenter items={[]} open error="Server sibuk" />);
    expect(screen.getByRole('alert').textContent).toContain('Server sibuk');
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    rerender(<NotificationCenter items={[]} open />);
    expect(part('empty').textContent).toContain('No notifications yet');
  });
});
