// Form `draft`: saves after changes, offers the draft back, clears after submit.
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import Form from '@/components/Form/Form.tsx';
import Input from '@/components/Input/Input.tsx';
import InputOTP from '@/components/InputOTP/InputOTP.tsx';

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
    const line = () => document.querySelector('[data-slot="form-draft-status"]');
    expect(line().textContent).toBe('Saving draft...');
    // "Saving draft..." is not announced
    expect(screen.getByRole('status').textContent).toBe('');
    expect(localStorage.getItem(KEY)).toBeNull();
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(JSON.parse(localStorage.getItem(KEY)).values).toEqual({ item: 'Pompa' });
    expect(line().textContent).toMatch(/^Draft saved /);
    expect(screen.getByRole('status').textContent).toBe('Draft saved');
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
    expect(screen.getByRole('status')).toHaveTextContent('You have an unsent draft of this form.');
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(screen.getByLabelText('Item').value).toBe('');
    // Discard can be taken back
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(JSON.parse(localStorage.getItem(KEY)).values).toEqual({ item: 'Kertas' });
    expect(screen.getByRole('button', { name: 'Continue draft' })).toHaveFocus();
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

  it('the draft is cleared only after an onFinish Promise resolves; a rejection keeps it', async () => {
    vi.useFakeTimers();
    let settle;
    const onFinish = vi.fn(() => new Promise((res, rej) => (settle = { res, rej })));
    render(<PR onFinish={onFinish} />);
    fireEvent.change(screen.getByLabelText('Item'), { target: { value: 'Pompa' } });
    act(() => {
      vi.advanceTimersByTime(150);
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    });
    expect(onFinish).toHaveBeenCalled();
    expect(localStorage.getItem(KEY)).not.toBeNull();
    await act(async () => {
      settle.rej(new Error('Server sibuk'));
    });
    expect(localStorage.getItem(KEY)).not.toBeNull();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    });
    await act(async () => {
      settle.res();
    });
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('password fields are never saved', () => {
    vi.useFakeTimers();
    render(
      <Form draft={{ key: 'test-pr', debounce: 100 }}>
        <Form.Item label="Item" name="item">
          <Input />
        </Form.Item>
        <Form.Item label="Sandi" name="pin">
          <Input.Password />
        </Form.Item>
      </Form>
    );
    fireEvent.change(screen.getByLabelText('Item'), { target: { value: 'Pompa' } });
    fireEvent.change(screen.getByLabelText('Sandi'), { target: { value: 'rahasia' } });
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(JSON.parse(localStorage.getItem(KEY)).values).toEqual({ item: 'Pompa' });
  });

  it('one-time code fields are never saved', () => {
    vi.useFakeTimers();
    const { container } = render(
      <Form draft={{ key: 'test-pr', debounce: 100 }}>
        <Form.Item label="Item" name="item">
          <Input />
        </Form.Item>
        <Form.Item label="Kode" name="otp">
          <InputOTP length={4} />
        </Form.Item>
      </Form>
    );
    fireEvent.change(screen.getByLabelText('Item'), { target: { value: 'Pompa' } });
    const box = container.querySelector('input[autocomplete="one-time-code"]');
    fireEvent.input(box, { target: { value: '1234' } });
    fireEvent.change(box, { target: { value: '1234' } });
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(JSON.parse(localStorage.getItem(KEY)).values).toEqual({ item: 'Pompa' });
  });

  it('a storage that refuses the draft says so', () => {
    vi.useFakeTimers();
    const storage = { getItem: () => null, setItem: () => { throw new Error('full'); }, removeItem: () => {} };
    render(<PR draft={{ key: 'test-pr', debounce: 100, storage }} />);
    fireEvent.change(screen.getByLabelText('Item'), { target: { value: 'Pompa' } });
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(screen.getByRole('status')).toHaveTextContent('The draft cannot be saved in this browser');
  });

  it('dirtyGuard: DraftStatus without a draft shows unsaved changes', () => {
    render(
      <Form dirtyGuard>
        <Form.Item label="Item" name="item">
          <Input />
        </Form.Item>
        <Form.DraftStatus />
      </Form>
    );
    expect(document.querySelector('[data-slot="form-draft-status"]')).toBeNull();
    fireEvent.change(screen.getByLabelText('Item'), { target: { value: 'Pompa' } });
    expect(document.querySelector('[data-slot="form-draft-status"]').textContent).toBe('Unsaved changes');
    const e = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
  });
});
