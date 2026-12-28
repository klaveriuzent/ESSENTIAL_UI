// Input, Input.Search, Input.TextArea: names, loading, read-only clear, count and status for screen readers.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Input from '@/components/Input/Input.tsx';
import Form from '@/components/Form/Form.tsx';

afterEach(() => vi.useRealTimers());

describe('Input.Search', () => {
  it('names an icon-only enter button "Search"; a button with text keeps its text', () => {
    const { rerender } = render(<Input.Search enterButton aria-label="Cari PO" />);
    expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument();
    rerender(<Input.Search enterButton="Cari dokumen" aria-label="Cari PO" />);
    expect(screen.getByRole('button', { name: 'Cari dokumen' })).not.toHaveAttribute('aria-label');
  });

  it('is a search field with the search key on touch keyboards; type can still be set', () => {
    const { rerender } = render(<Input.Search aria-label="Cari" />);
    const box = screen.getByRole('searchbox', { name: 'Cari' });
    expect(box).toHaveAttribute('enterkeyhint', 'search');
    rerender(<Input.Search aria-label="Cari" type="text" />);
    expect(screen.getByRole('textbox', { name: 'Cari' })).toBeInTheDocument();
  });

  it('while loading: busy, named "Searching…", and Enter / clicks do not search again', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    const { rerender } = render(<Input.Search aria-label="Cari" defaultValue="PO-1" onSearch={onSearch} loading />);
    const btn = screen.getByRole('button', { name: 'Searching…' });
    expect(btn).toHaveAttribute('aria-busy', 'true');
    await user.click(btn);
    await user.dblClick(btn);
    await user.type(screen.getByRole('searchbox'), '{Enter}');
    expect(onSearch).not.toHaveBeenCalled();
    rerender(<Input.Search aria-label="Cari" defaultValue="PO-1" onSearch={onSearch} loading={false} />);
    const idle = screen.getByRole('button', { name: 'Search' });
    expect(idle).not.toHaveAttribute('aria-busy');
    await user.click(idle);
    expect(onSearch).toHaveBeenCalledTimes(1);
  });

  it('enter button while loading keeps its name and is busy', () => {
    render(<Input.Search aria-label="Cari" enterButton loading />);
    expect(screen.getByRole('button', { name: 'Searching…' })).toHaveAttribute('aria-busy', 'true');
  });
});

describe('Input', () => {
  it('no clear button on a read-only field', () => {
    const { rerender } = render(<Input aria-label="Kode" allowClear defaultValue="ABC" readOnly />);
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
    rerender(<Input aria-label="Kode" allowClear defaultValue="ABC" />);
    expect(screen.getByRole('button', { name: 'Clear' })).toBeInTheDocument();
  });

  it('the count is described in words and joins the app description', () => {
    render(
      <>
        <p id="hint">Nama sesuai KTP</p>
        <Input aria-label="Nama" aria-describedby="hint" showCount maxLength={40} defaultValue="Budi" />
      </>
    );
    const input = screen.getByRole('textbox', { name: 'Nama' });
    expect(input).toHaveAccessibleDescription('Nama sesuai KTP 4 of 40 characters');
    // the visible "4 / 40" is not read twice
    expect(document.querySelector('[data-slot="input-count"]')).toHaveAttribute('aria-hidden', 'true');
  });

  it('announces the characters left once typing pauses near the limit, not before', () => {
    vi.useFakeTimers();
    render(<Input aria-label="Kode" showCount maxLength={10} defaultValue="abc" />);
    const input = screen.getByRole('textbox');
    const live = screen.getByRole('status');
    expect(live).toHaveTextContent('');
    fireEvent.change(input, { target: { value: 'abcd' } });
    act(() => vi.advanceTimersByTime(2000));
    expect(live).toHaveTextContent('');
    fireEvent.change(input, { target: { value: 'abcdefg' } });
    act(() => vi.advanceTimersByTime(200));
    expect(live).toHaveTextContent('');
    act(() => vi.advanceTimersByTime(1000));
    expect(live).toHaveTextContent('3 characters left');
    fireEvent.change(input, { target: { value: 'abcdefghij' } });
    act(() => vi.advanceTimersByTime(1000));
    expect(live).toHaveTextContent('Character limit reached');
  });

  it('a prefilled field near its limit stays quiet; unmount drops a pending announcement', () => {
    vi.useFakeTimers();
    const { unmount } = render(<Input aria-label="Kode" showCount maxLength={5} defaultValue="abcd" />);
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByRole('status')).toHaveTextContent('');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'abcde' } });
    unmount();
    expect(() => act(() => vi.advanceTimersByTime(2000))).not.toThrow();
  });

  it('counts an emoji once without a limit', () => {
    render(<Input aria-label="Catatan" showCount defaultValue="ok 👍🏽" />);
    expect(document.querySelector('[data-slot="input-count"]')).toHaveTextContent('4');
  });

  it('a status of its own shows an icon and a word; a linked message or a Form.Item does not', async () => {
    const { rerender, container } = render(<Input aria-label="Email" status="error" />);
    expect(container.querySelector('[data-slot="input-status"]')).not.toBeNull();
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('Error');
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
    rerender(<Input aria-label="Email" status="warning" />);
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('Warning');
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
    rerender(
      <>
        <span id="err">Format email salah</span>
        <Input aria-label="Email" status="error" aria-describedby="err" />
      </>
    );
    expect(container.querySelector('[data-slot="input-status"]')).toBeNull();
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('Format email salah');
    rerender(<Input aria-label="Email" status="error" classNames={{ status: 'hidden' }} />);
    expect(container.querySelector('[data-slot="input-status"]')).toHaveClass('hidden');
  });

  it('inside a Form.Item with an error, the item tells the status (no extra icon)', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Form>
        <Form.Item name="email" label="Email" rules={[{ required: true, message: 'Isi email' }]}>
          <Input />
        </Form.Item>
        <button type="submit">Kirim</button>
      </Form>
    );
    await user.click(screen.getByRole('button', { name: 'Kirim' }));
    expect((await screen.findAllByText('Isi email')).length).toBeGreaterThan(0);
    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAttribute('aria-invalid', 'true');
    expect(container.querySelector('[data-slot="input-status"]')).toBeNull();
  });

  it('the clear button still puts focus back and the Password toggle keeps its name', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Input aria-label="Kode" allowClear defaultValue="X" />
        <Input.Password aria-label="Sandi" />
      </>
    );
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByRole('textbox', { name: 'Kode' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(screen.getByRole('button', { name: 'Hide password' })).toBeInTheDocument();
  });
});

describe('Input.TextArea', () => {
  it('count in words, status icon, live region', () => {
    vi.useFakeTimers();
    const { container } = render(<Input.TextArea aria-label="Catatan" showCount maxLength={20} status="warning" />);
    const area = screen.getByRole('textbox');
    expect(area).toHaveAccessibleDescription('0 of 20 characters Warning');
    expect(container.querySelector('[data-slot="textarea-status"]')).not.toBeNull();
    expect(area.className).toContain('pr-10');
    fireEvent.change(area, { target: { value: 'x'.repeat(18) } });
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole('status')).toHaveTextContent('2 characters left');
  });

  it('takes the Indonesian texts from its locale prop', () => {
    render(<Input.TextArea aria-label="Catatan" showCount maxLength={5} locale={{ count: (n, max) => `${n} dari ${max} karakter` }} />);
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('0 dari 5 karakter');
  });
});
