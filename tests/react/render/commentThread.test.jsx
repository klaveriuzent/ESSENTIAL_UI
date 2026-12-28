// CommentThread: failed send with retry, focus after send / cancel, the @mention combobox, named comments,
// drafts, filter buttons, new-comment announcements, edit / delete with undo / resolve, length limit and files.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import CommentThread from '@/components/CommentThread/CommentThread.tsx';

const items = [
  { key: 'c1', author: 'Rina Wati', content: 'Please check the price', time: '2026-12-01T09:00:00', replies: [{ key: 'c2', author: 'Budi Santoso', content: 'Done' }] },
  { key: 'a1', type: 'activity', author: 'Budi Santoso', content: 'approved this request', time: '2026-12-01T10:00:00' },
];

const box = (c, label = 'Your comment') => [...c.querySelectorAll('textarea')].find((t) => c.querySelector(`label[for="${t.id}"]`)?.textContent === label);

describe('CommentThread', () => {
  it('shows a failed send under the field with Try again, keeps the text', async () => {
    const onSubmit = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce(undefined);
    const { container, findByText, getByText } = render(<CommentThread items={[]} onSubmit={onSubmit} />);
    const ta = box(container);
    fireEvent.change(ta, { target: { value: 'Hello' } });
    fireEvent.click(getByText('Send'));
    const msg = await findByText('Comment not sent. Your text is still here.');
    expect(msg.closest('[role="status"]')).toBeTruthy();
    expect(ta.value).toBe('Hello');
    expect(ta.getAttribute('aria-describedby')).toContain(msg.id);
    expect(document.activeElement).toBe(ta);
    fireEvent.click(getByText('Try again'));
    await waitFor(() => expect(ta.value).toBe(''));
    expect(onSubmit).toHaveBeenCalledTimes(2);
    expect(container.textContent).not.toContain('Comment not sent');
    expect(document.activeElement).toBe(ta);
  });

  it('is read-only while sending', async () => {
    let done;
    const onSubmit = () => new Promise((r) => (done = r));
    const { container, getByText } = render(<CommentThread items={[]} onSubmit={onSubmit} />);
    const ta = box(container);
    fireEvent.change(ta, { target: { value: 'Hi' } });
    fireEvent.click(getByText('Send'));
    expect(ta.readOnly).toBe(true);
    await act(async () => done());
    expect(ta.readOnly).toBe(false);
  });

  it('names comments and Reply buttons; focus returns to Reply after send and cancel; drafts stay', async () => {
    const onSubmit = vi.fn();
    const { container, getByRole, getAllByRole } = render(<CommentThread items={items} onSubmit={onSubmit} />);
    const articles = getAllByRole('article');
    expect(articles).toHaveLength(2);
    expect(articles[0].getAttribute('aria-label')).toMatch(/^Comment by Rina Wati, /);
    expect(articles[0].contains(articles[1])).toBe(true); // the reply sits inside its comment
    const reply = getByRole('button', { name: 'Reply to Rina Wati, 1 reply' });
    expect(reply.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(reply);
    expect(reply.getAttribute('aria-expanded')).toBe('true');
    let ta = box(container, 'Your reply');
    expect(ta.value).toBe('@Rina Wati ');
    fireEvent.change(ta, { target: { value: '@Rina Wati draft text' } });
    fireEvent.keyDown(ta, { key: 'Escape' });
    await waitFor(() => expect(document.activeElement).toBe(reply));
    fireEvent.click(reply);
    ta = box(container, 'Your reply');
    expect(ta.value).toBe('@Rina Wati draft text');
    fireEvent.keyDown(ta, { key: 'Enter', ctrlKey: true });
    await waitFor(() => expect(box(container, 'Your reply')).toBeUndefined());
    expect(onSubmit).toHaveBeenCalledWith('@Rina Wati draft text', { mentions: ['Rina Wati'], replyTo: 'c1' });
    await waitFor(() => expect(document.activeElement).toBe(reply));
    fireEvent.click(reply);
    expect(box(container, 'Your reply').value).toBe('@Rina Wati '); // the sent draft is gone
  });

  it('runs the @mention list as a combobox', () => {
    const { container, getByRole } = render(<CommentThread items={items} users={['Rika Sari']} onSubmit={() => {}} />);
    const ta = box(container);
    expect(ta.getAttribute('role')).toBe('combobox');
    expect(ta.getAttribute('placeholder')).toBeTruthy();
    fireEvent.change(ta, { target: { value: '@Ri', selectionStart: 3 } });
    expect(ta.getAttribute('aria-expanded')).toBe('true');
    const list = getByRole('listbox');
    expect(ta.getAttribute('aria-controls')).toBe(list.id);
    const options = list.querySelectorAll('[role="option"]');
    expect(options.length).toBe(2);
    expect(options[0].tagName).toBe('LI');
    expect(list.querySelector('button')).toBeNull();
    expect(ta.getAttribute('aria-activedescendant')).toBe(options[0].id);
    expect(container.textContent).toContain('2 suggestions');
    fireEvent.keyDown(ta, { key: 'ArrowDown' });
    expect(ta.getAttribute('aria-activedescendant')).toBe(options[1].id);
    fireEvent.keyDown(ta, { key: 'Escape' });
    expect(ta.getAttribute('aria-expanded')).toBe('false');
    expect(box(container)).toBe(ta); // the composer stays
  });

  it('hides avatars from screen readers, fills dateTime, uses pressed filter buttons', () => {
    const { container, getByRole } = render(<CommentThread items={items} />);
    expect(container.querySelector('[data-slot="comment-thread-avatar"]').getAttribute('aria-hidden')).toBe('true');
    const t = container.querySelector('time');
    expect(t.getAttribute('dateTime')).toBe(new Date('2026-12-01T09:00:00').toISOString());
    expect(t.tabIndex).toBe(0);
    expect(t.getAttribute('title')).toBeNull();
    expect(container.querySelector('[role="tab"]')).toBeNull();
    const group = getByRole('group', { name: 'Show' });
    const all = group.querySelector('button');
    expect(all.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(group.querySelectorAll('button')[2]);
    expect(group.querySelectorAll('button')[2].getAttribute('aria-pressed')).toBe('true');
  });

  it("announces other people's new comments", () => {
    const { container, rerender } = render(<CommentThread items={items} currentUser="Admin" />);
    const live = () => container.querySelector('[data-slot="comment-thread"] > [role="status"]');
    expect(live().textContent).toBe('');
    rerender(<CommentThread items={[...items, { key: 'c3', author: 'Admin', content: 'mine' }]} currentUser="Admin" />);
    expect(live().textContent).toBe('');
    rerender(<CommentThread items={[...items, { key: 'c3', author: 'Admin', content: 'mine' }, { key: 'c4', author: 'Sari Dewi', content: 'hi' }]} currentUser="Admin" />);
    expect(live().textContent).toBe('New comment from Sari Dewi');
  });

  it('edits own comments, deletes with Undo, resolves', async () => {
    vi.useFakeTimers();
    try {
      const own = [{ key: 'm1', author: 'Admin', content: 'first' }, { key: 'm2', author: 'Rina', content: 'other' }];
      const onEdit = vi.fn();
      const onDelete = vi.fn();
      const onResolve = vi.fn();
      const { container, getByRole, getAllByRole, queryByRole, getByText } = render(
        <CommentThread items={own} currentUser="Admin" onEdit={onEdit} onDelete={onDelete} onResolve={onResolve} undoDelay={1000} />
      );
      expect(queryByRole('button', { name: 'Edit' })).toBeTruthy(); // only one: own comment
      fireEvent.click(getByRole('button', { name: 'Edit' }));
      const ta = box(container, 'Edit comment');
      expect(ta.value).toBe('first');
      fireEvent.change(ta, { target: { value: 'first, fixed' } });
      await act(async () => fireEvent.click(getByText('Save')));
      expect(onEdit).toHaveBeenCalledWith(own[0], 'first, fixed', { mentions: [] });

      fireEvent.click(getByRole('button', { name: 'Delete' }));
      expect(container.textContent).toContain('Comment deleted.');
      const undoBtn = getByRole('button', { name: 'Undo' });
      fireEvent.click(undoBtn);
      expect(container.textContent).toContain('first');
      act(() => vi.advanceTimersByTime(2000));
      expect(onDelete).not.toHaveBeenCalled();
      fireEvent.click(getByRole('button', { name: 'Delete' }));
      await act(async () => vi.advanceTimersByTime(1000));
      expect(onDelete).toHaveBeenCalledWith(own[0]);
      expect(queryByRole('button', { name: 'Undo' })).toBeNull();

      fireEvent.click(getAllByRole('button', { name: 'Resolve' }).at(-1));
      expect(onResolve).toHaveBeenCalledWith(own[1], true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('runs a pending delete when it unmounts', () => {
    const onDelete = vi.fn();
    const own = [{ key: 'm1', author: 'Admin', content: 'first' }];
    const { getByRole, unmount } = render(<CommentThread items={own} currentUser="Admin" onDelete={onDelete} />);
    fireEvent.click(getByRole('button', { name: 'Delete' }));
    unmount();
    return waitFor(() => expect(onDelete).toHaveBeenCalledWith(own[0]));
  });

  it('counts characters and blocks Send over maxLength; sends picked files', async () => {
    const onSubmit = vi.fn();
    const { container, getByText, getByRole } = render(<CommentThread items={[]} onSubmit={onSubmit} maxLength={5} attachment />);
    const ta = box(container);
    fireEvent.change(ta, { target: { value: 'abc' } });
    expect(container.textContent).toContain('3/5');
    fireEvent.change(ta, { target: { value: 'abcdefg' } });
    expect(container.textContent).toContain('2 characters too many');
    expect(ta.getAttribute('aria-invalid')).toBe('true');
    expect(getByText('Send').closest('button').disabled).toBe(true);
    fireEvent.change(ta, { target: { value: '' } });
    const file = new File(['x'], 'note.pdf', { type: 'application/pdf' });
    fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [file] } });
    expect(getByRole('button', { name: 'Remove note.pdf' })).toBeTruthy();
    await act(async () => fireEvent.click(getByText('Send')));
    expect(onSubmit).toHaveBeenCalledWith('', { mentions: [], files: [file] });
    expect(container.textContent).not.toContain('note.pdf');
  });
});

