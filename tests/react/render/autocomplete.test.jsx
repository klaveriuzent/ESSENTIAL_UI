// AutoComplete: list states (searching, results, nothing found, error + retry), the live region, Enter on free text,
// Esc to clear, openOnFocus, and the combobox / listbox attributes.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import AutoComplete from '@/components/AutoComplete/AutoComplete.tsx';
import Form from '@/components/Form/Form.tsx';
import Modal from '@/components/Modal/Modal.tsx';

const ITEMS = ['Kursi kantor', 'Kursi lipat', 'Meja kerja'];
const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const status = () => document.querySelector('[role="status"]');

describe('AutoComplete', () => {
  it('sets aria-controls only while the listbox exists and names the listbox', () => {
    render(<AutoComplete aria-label="Barang" options={ITEMS} />);
    const input = screen.getByRole('combobox', { name: 'Barang' });
    expect(input).not.toHaveAttribute('aria-controls');
    expect(input).toHaveAttribute('aria-expanded', 'false');
    fireEvent.focus(input);
    const list = screen.getByRole('listbox', { name: 'Barang' });
    expect(input).toHaveAttribute('aria-controls', list.id);
    expect(input).toHaveAttribute('aria-expanded', 'true');
  });

  it('names the listbox after the Form.Item label', () => {
    render(
      <Form>
        <Form.Item label="Nama barang" name="item">
          <AutoComplete options={ITEMS} />
        </Form.Item>
      </Form>
    );
    fireEvent.focus(screen.getByRole('combobox'));
    expect(screen.getByRole('listbox', { name: 'Nama barang' })).toBeInTheDocument();
  });

  it('keeps status rows out of the listbox and announces the state once it settles', async () => {
    const { rerender } = render(<AutoComplete aria-label="Barang" options={ITEMS} loading />);
    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'zz' } });
    // searching without results: a row outside any listbox, the field spinner hidden from screen readers
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(part(document.body, 'auto-complete-empty')).toHaveTextContent('Searching…');
    expect(part(document.body, 'auto-complete-loading')).toHaveAttribute('aria-hidden', 'true');
    await waitFor(() => expect(status()).toHaveTextContent('Searching…'));

    rerender(<AutoComplete aria-label="Barang" options={ITEMS} />);
    await waitFor(() => expect(status()).toHaveTextContent('No suggestions'));
    expect(part(document.body, 'auto-complete-empty')).toHaveTextContent('No suggestions. You can still use what you typed');

    fireEvent.change(input, { target: { value: 'kursi' } });
    await waitFor(() => expect(status()).toHaveTextContent('2 suggestions'));
  });

  it('dims old results under a searching row while loading', () => {
    render(<AutoComplete aria-label="Barang" options={ITEMS} filterOption={false} loading />);
    fireEvent.focus(screen.getByRole('combobox'));
    const list = screen.getByRole('listbox');
    expect(list).toHaveAttribute('aria-busy', 'true');
    expect(list.className).toContain('opacity-60');
    expect(part(document.body, 'auto-complete-empty')).toHaveTextContent('Searching…');
  });

  it('shows the error with a retry instead of "no suggestions"; Enter and the button search again with the same text', async () => {
    const onSearch = vi.fn();
    render(<AutoComplete aria-label="Barang" options={[]} onSearch={onSearch} error />);
    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'meja' } });
    expect(part(document.body, 'auto-complete-error')).toHaveTextContent('Suggestions could not be loaded. Your text is kept.');
    expect(part(document.body, 'auto-complete-empty')).toBeNull();
    expect(input).toHaveValue('meja');
    await waitFor(() => expect(status()).toHaveTextContent('Suggestions could not be loaded'));

    onSearch.mockClear();
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSearch).toHaveBeenCalledWith('meja');

    // Tab reaches the button; the button keeps the text and puts focus back in the field
    fireEvent.keyDown(input, { key: 'Tab' });
    const retry = screen.getByRole('button', { name: 'Try again' });
    expect(retry).toHaveFocus();
    fireEvent.click(retry);
    expect(onSearch).toHaveBeenLastCalledWith('meja');
    expect(input).toHaveFocus();
    expect(input).toHaveValue('meja');
  });

  it('error hides old results and onRetry wins over onSearch', () => {
    const onSearch = vi.fn();
    const onRetry = vi.fn();
    render(<AutoComplete aria-label="Barang" options={ITEMS} onSearch={onSearch} onRetry={onRetry} error="Server sibuk" defaultValue="ku" />);
    fireEvent.focus(screen.getByRole('combobox'));
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(part(document.body, 'auto-complete-error')).toHaveTextContent('Server sibuk');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledWith('ku');
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('Enter keeps free text unless the typed text starts a word of a suggestion', () => {
    const onSelect = vi.fn();
    render(<AutoComplete aria-label="Barang" options={ITEMS} onSelect={onSelect} />);
    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'ntor' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSelect).not.toHaveBeenCalled();
    expect(input).toHaveValue('ntor');

    fireEvent.change(input, { target: { value: 'ker' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith('Meja kerja', expect.objectContaining({ value: 'Meja kerja' }));
    expect(input).toHaveValue('Meja kerja');
  });

  it('marks the active row with more than a grey', () => {
    render(<AutoComplete aria-label="Barang" options={ITEMS} />);
    const input = screen.getByRole('combobox');
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    const active = screen.getAllByRole('option').find((o) => o.getAttribute('aria-selected') === 'true');
    expect(active.className).toContain('shadow-[inset_2px_0_0_var(--color-primary)]');
    expect(input).toHaveAttribute('aria-activedescendant', active.id);
  });

  it('clearOnEscape: the second Esc empties the field without closing a Modal', () => {
    const onClose = vi.fn();
    function Demo() {
      const [v, setV] = useState('meja');
      return (
        <Modal open onCancel={onClose} title="Cari">
          <AutoComplete aria-label="Barang" options={ITEMS} value={v} onChange={setV} clearOnEscape />
        </Modal>
      );
    }
    render(<Demo />);
    const input = screen.getByRole('combobox');
    act(() => input.focus());
    fireEvent.click(input);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(input).toHaveValue('meja');
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input).toHaveValue('');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('openOnFocus={false} opens the list only on typing, click or arrow down', () => {
    render(<AutoComplete aria-label="Barang" options={ITEMS} openOnFocus={false} />);
    const input = screen.getByRole('combobox');
    fireEvent.focus(input);
    expect(screen.queryByRole('listbox')).toBeNull();
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('the clear button is named for its text and is at least 24 px', () => {
    render(<AutoComplete aria-label="Barang" options={ITEMS} allowClear defaultValue="meja" />);
    const btn = screen.getByRole('button', { name: 'Clear text' });
    expect(btn.className).toContain('size-6');
  });
});
