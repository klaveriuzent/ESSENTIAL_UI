// Chat: a failed send says so above the composer, a failed load of older messages offers Retry, the first
// load shows placeholder bubbles, a streamed answer keeps the log busy and turns Send into Stop, picked
// files show their size and why they cannot be sent, the read tick has its own icon, focus after Retry.
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Chat from '@/components/Chat/Chat.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const t = new Date(2026, 11, 9, 10, 0).getTime();
const messages = [
  { key: 1, author: 'Rina', content: 'Hello', time: t },
  { key: 2, author: 'Me', content: 'Thanks', time: t + 6e4, status: 'read' },
  { key: 3, author: 'Me', content: 'Oops', time: t + 2 * 6e4, status: 'failed' },
];

describe('Chat states', () => {
  it('shows "Message not sent" once when onSend rejects, keeps the text, clears on success', async () => {
    const user = userEvent.setup();
    let fail = true;
    const onSend = vi.fn(() => (fail ? Promise.reject(new Error('offline')) : Promise.resolve()));
    const { container } = render(<Chat messages={messages} currentUser="Me" onSend={onSend} />);
    const box = screen.getByRole('textbox', { name: 'Type a message…' });
    await user.type(box, 'hi{Enter}');
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Message not sent');
    expect(box.value).toBe('hi');
    expect(box.getAttribute('aria-describedby')).toContain(alert.id);
    expect(part(container, 'chat-send-error')).not.toBeNull();
    fail = false;
    await user.keyboard('{Enter}');
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(box.value).toBe('');
  });

  it('describes the composer with the Enter / Shift + Enter hint', () => {
    render(<Chat messages={messages} currentUser="Me" onSend={() => {}} />);
    const box = screen.getByRole('textbox');
    const hint = document.getElementById(box.getAttribute('aria-describedby'));
    expect(hint.textContent).toContain('Shift + Enter');
  });

  it('shows Reply on every message without hover', () => {
    render(<Chat messages={messages} currentUser="Me" onSend={() => {}} />);
    const replies = screen.getAllByRole('button', { name: 'Reply' });
    expect(replies).toHaveLength(3);
    expect(replies.every((b) => !b.className.includes('opacity-0'))).toBe(true);
  });

  it('marks a failed bubble with an outline, not a faded bubble, and moves focus after Retry', () => {
    const onRetry = vi.fn();
    const { container } = render(<Chat messages={messages} currentUser="Me" onSend={() => {}} onRetry={onRetry} />);
    const bubbles = container.querySelectorAll('[data-slot="chat-bubble"]');
    const failed = bubbles[bubbles.length - 1];
    expect(failed.className).not.toContain('opacity-');
    expect(failed.className).toContain('ring-danger');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalled();
    expect(document.activeElement).toBe(screen.getByRole('textbox'));
  });

  it('labels read and delivered with different icons', () => {
    const { container } = render(<Chat messages={[...messages, { key: 4, author: 'Me', content: 'x', time: t + 3e5, status: 'delivered' }]} currentUser="Me" />);
    const read = container.querySelector('[title="Read"] svg');
    const delivered = container.querySelector('[title="Delivered"] svg');
    expect(read.innerHTML).not.toBe(delivered.innerHTML);
  });

  it('offers Retry when loading older messages fails, and keeps the log busy while loading', async () => {
    let fail = true;
    let resolve;
    const onLoadMore = vi.fn(() => (fail ? Promise.reject(new Error('x')) : new Promise((r) => (resolve = r))));
    const { container } = render(<Chat messages={messages} currentUser="Me" hasMore onLoadMore={onLoadMore} />);
    fireEvent.click(screen.getByRole('button', { name: 'Load earlier messages' }));
    expect(await screen.findByText('Earlier messages could not be loaded.')).toBeTruthy();
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(container.querySelector('[role="log"]').getAttribute('aria-busy')).toBe('true'));
    resolve();
    await waitFor(() => expect(container.querySelector('[role="log"]').hasAttribute('aria-busy')).toBe(false));
    expect(screen.queryByText('Earlier messages could not be loaded.')).toBeNull();
  });

  it('shows placeholder bubbles instead of the empty text while loading', () => {
    const { container, rerender } = render(<Chat messages={[]} loading />);
    expect(part(container, 'chat-skeleton')).not.toBeNull();
    expect(part(container, 'chat-empty')).toBeNull();
    expect(container.querySelector('[role="log"]').getAttribute('aria-busy')).toBe('true');
    expect(screen.getByRole('status').textContent).toBe('Loading messages…');
    rerender(<Chat messages={[]} />);
    expect(part(container, 'chat-empty')).not.toBeNull();
  });

  it('keeps the log busy while a message streams and turns Send into Stop', () => {
    const onStop = vi.fn();
    const streaming = [...messages, { key: 9, author: 'Bot', content: 'Thinking', time: t + 3e5, streaming: true }];
    const { container, rerender } = render(<Chat messages={streaming} currentUser="Me" onSend={() => {}} onStop={onStop} />);
    expect(container.querySelector('[role="log"]').getAttribute('aria-busy')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Stop generating' }));
    expect(onStop).toHaveBeenCalledTimes(1);
    rerender(<Chat messages={messages} currentUser="Me" onSend={() => {}} onStop={onStop} />);
    expect(screen.queryByRole('button', { name: 'Stop generating' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Send' })).toBeTruthy();
  });

  it('shows file size and why a file cannot be sent; blocks sending until it is removed', async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    const { container } = render(<Chat messages={messages} currentUser="Me" onSend={onSend} attachment={{ maxSize: 1024 }} />);
    const input = container.querySelector('input[type="file"]');
    const big = new File(['x'.repeat(4096)], 'big.pdf', { type: 'application/pdf' });
    await user.upload(input, big);
    expect(screen.getByText('4 KB')).toBeTruthy();
    expect(screen.getByText('Too large (max. 1 KB)')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Send' }).disabled).toBe(true);
    const remove = screen.getByRole('button', { name: 'Remove file: big.pdf' });
    expect(remove.className).toContain('size-6');
    fireEvent.click(remove);
    expect(screen.queryByText('big.pdf')).toBeNull();
  });

  it('"is typing" sits in the log but is not announced', () => {
    const { container } = render(<Chat messages={messages} currentUser="Me" typing={['Rina']} />);
    const typing = part(container, 'chat-typing');
    expect(typing.closest('[role="log"]')).not.toBeNull();
    expect(typing.getAttribute('aria-live')).toBe('off');
  });
});
