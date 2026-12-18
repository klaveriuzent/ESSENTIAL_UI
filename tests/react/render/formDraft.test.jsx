// Form `draft`: saves after changes, offers the draft back, clears after submit.
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import Form from '@/components/Form/Form.tsx';
import Input from '@/components/Input/Input.tsx';

const KEY = 'eui-form-draft:test-pr';

function PR({ onFinish = () => {}, draft = { key: 'test-pr', debounce: 100 } }) {
  return (
    <Form draft={draft} onFinish={onFinish}>
      <Form.Item label="Item" name="item">
        <Input />
      </Form.Item>
      <Form.DraftStatus />
      <button type="submit">Send</button>
    </Form>
  );
}

afterEach(() => {
  localStorage.clear();
  vi.useRealTimers();
});

describe('Form draft', () => {
  it('saves a short while after typing and shows the status', () => {
    vi.useFakeTimers();
    render(<PR />);
    fireEvent.change(screen.getByLabelText('Item'), { target: { value: 'Pompa' } });
    expect(screen.getByRole('status').textContent).toBe('Saving draft...');
    expect(localStorage.getItem(KEY)).toBeNull();
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(JSON.parse(localStorage.getItem(KEY)).values).toEqual({ item: 'Pompa' });
    expect(screen.getByRole('status').textContent).toMatch(/^Draft saved /);
  });

  it('offers a saved draft back; continuing fills the form, discarding removes it', () => {
    localStorage.setItem(KEY, JSON.stringify({ v: 1, savedAt: Date.now() - 60000, values: { item: 'Kertas' } }));
    const { unmount } = render(<PR />);
    expect(screen.getByText('You have an unsent draft of this form.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Continue draft' }));
    expect(screen.getByLabelText('Item').value).toBe('Kertas');
    expect(screen.queryByText('You have an unsent draft of this form.')).toBeNull();
    unmount();
    render(<PR />);
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(screen.getByLabelText('Item').value).toBe('');
  });

  it('restore auto fills in right away; a successful submit clears the draft', async () => {
    localStorage.setItem(KEY, JSON.stringify({ v: 1, savedAt: Date.now(), values: { item: 'Laptop' } }));
    const onFinish = vi.fn();
    render(<PR draft={{ key: 'test-pr', restore: 'auto' }} onFinish={onFinish} />);
    expect(screen.getByLabelText('Item').value).toBe('Laptop');
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    });
    expect(onFinish).toHaveBeenCalledWith({ item: 'Laptop' });
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('saves the last typing on unmount and when the page is hidden', () => {
    vi.useFakeTimers();
    const { unmount } = render(<PR />);
    fireEvent.change(screen.getByLabelText('Item'), { target: { value: 'Pompa' } });
    act(() => {
      vi.advanceTimersByTime(50);
    });
    unmount();
    expect(JSON.parse(localStorage.getItem(KEY)).values).toEqual({ item: 'Pompa' });
    localStorage.clear();
    render(<PR />);
    fireEvent.change(screen.getByLabelText('Item'), { target: { value: 'Kabel' } });
    act(() => {
      window.dispatchEvent(new Event('pagehide'));
    });
    expect(JSON.parse(localStorage.getItem(KEY)).values).toEqual({ item: 'Kabel' });
  });

  it('a pending save stays under the old key when the key changes', () => {
    vi.useFakeTimers();
    const { rerender } = render(<PR draft={{ key: 'test-pr', debounce: 100 }} />);
    fireEvent.change(screen.getByLabelText('Item'), { target: { value: 'Pompa' } });
    rerender(<PR draft={{ key: 'test-pr-2', debounce: 100 }} />);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(JSON.parse(localStorage.getItem(KEY)).values).toEqual({ item: 'Pompa' });
    expect(localStorage.getItem('eui-form-draft:test-pr-2')).toBeNull();
  });

  it('restore auto under StrictMode calls onRestore once', () => {
    localStorage.setItem(KEY, JSON.stringify({ v: 1, savedAt: Date.now(), values: { item: 'Laptop' } }));
    const onRestore = vi.fn();
    render(
      <StrictMode>
        <PR draft={{ key: 'test-pr', restore: 'auto', onRestore }} />
      </StrictMode>
    );
    expect(screen.getByLabelText('Item').value).toBe('Laptop');
    expect(onRestore).toHaveBeenCalledTimes(1);
  });
});
