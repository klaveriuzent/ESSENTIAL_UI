// CommandPalette: hotkey, filtering, keyboard, choosing, server search.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import CommandPalette from '@/components/CommandPalette/CommandPalette.tsx';

const items = [
  { key: 'pr', label: 'Purchase Request baru', group: 'Buat', keywords: ['pr'] },
  { key: 'po', label: 'Purchase Order baru', group: 'Buat', keywords: ['po'] },
  { key: 'dash', label: 'Dashboard', group: 'Halaman' },
  { key: 'off', label: 'Pengaturan', group: 'Halaman', disabled: true },
];

describe('CommandPalette', () => {
  it('opens with Ctrl+K, filters, moves with arrows and runs the chosen command', () => {
    const onSelect = vi.fn();
    const own = vi.fn();
    render(<CommandPalette items={[...items, { key: 'run', label: 'Run report', onSelect: own }]} onSelect={onSelect} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    expect(screen.getByRole('dialog')).toBeTruthy();
    const input = screen.getByRole('combobox');
    expect(screen.getAllByRole('option')).toHaveLength(5);
    expect(screen.getByRole('group', { name: 'Buat' })).toBeTruthy();
    fireEvent.change(input, { target: { value: 'purchase' } });
    const opts = screen.getAllByRole('option');
    expect(opts).toHaveLength(2);
    expect(opts[0].getAttribute('aria-selected')).toBe('true');
    expect(input.getAttribute('aria-activedescendant')).toBe(opts[0].id);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(screen.getAllByRole('option')[1].getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ key: 'po' }));
    // closes after choosing (stays mounted during the exit animation)
    expect(screen.getByRole('dialog', { hidden: true }).className).toMatch(/(^| )opacity-0/);
  });

  it('skips disabled commands, shows the empty text, closes on Esc', () => {
    const onOpenChange = vi.fn();
    render(<CommandPalette items={items} defaultOpen onOpenChange={onOpenChange} locale={{ emptyText: 'Kosong' }} />);
    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'peng' } });
    expect(screen.getByRole('option').getAttribute('aria-disabled')).toBe('true');
    expect(input.getAttribute('aria-activedescendant')).toBeNull();
    fireEvent.change(input, { target: { value: 'qqq' } });
    expect(screen.getByText('Kosong')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('search adds server results after a pause; hotkey false turns the shortcut off', async () => {
    vi.useFakeTimers();
    try {
      const search = vi.fn(async (q) => [{ key: 'PO-1', label: `PO ${q}`, group: 'Dokumen' }]);
      render(<CommandPalette items={items} defaultOpen search={search} hotkey={false} />);
      fireEvent.change(screen.getByRole('combobox'), { target: { value: '00105' } });
      expect(search).not.toHaveBeenCalled();
      await act(async () => {
        vi.advanceTimersByTime(250);
      });
      expect(search).toHaveBeenCalledWith('00105');
      expect(screen.getByRole('option', { name: /PO 00105/ })).toBeTruthy();
      fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
      expect(screen.getByRole('dialog').className).not.toMatch(/(^| )opacity-0/);
    } finally {
      vi.useRealTimers();
    }
  });

  it('an inline search with a parent that re-renders often still runs after the pause', async () => {
    vi.useFakeTimers();
    try {
      const calls = [];
      const view = (tick) => (
        <CommandPalette items={items} defaultOpen hotkey={false} data-tick={tick} search={(q) => (calls.push(q), [{ key: 'PO-7', label: `PO ${q}` }])} />
      );
      const { rerender } = render(view(0));
      fireEvent.change(screen.getByRole('combobox'), { target: { value: '777' } });
      // the parent re-renders every 100 ms, faster than the 200 ms wait
      for (let i = 1; i <= 4; i++) {
        await act(async () => {
          vi.advanceTimersByTime(100);
        });
        rerender(view(i));
      }
      expect(calls).toEqual(['777']);
      expect(screen.getByRole('option', { name: /PO 777/ })).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('results of an older query are dropped while a newer one loads', async () => {
    vi.useFakeTimers();
    try {
      const onSelect = vi.fn();
      const search = vi.fn(async (q) => [{ key: `doc-${q}`, label: `Dokumen ${q}` }]);
      render(<CommandPalette items={[]} defaultOpen hotkey={false} search={search} onSelect={onSelect} />);
      const input = screen.getByRole('combobox');
      fireEvent.change(input, { target: { value: 'aa' } });
      await act(async () => {
        vi.advanceTimersByTime(250);
      });
      expect(screen.getByRole('option', { name: /Dokumen aa/ })).toBeTruthy();
      fireEvent.change(input, { target: { value: 'bb' } });
      expect(screen.queryByRole('option', { name: /Dokumen aa/ })).toBeNull();
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(onSelect).not.toHaveBeenCalled();
      await act(async () => {
        vi.advanceTimersByTime(250);
      });
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ key: 'doc-bb' }));
    } finally {
      vi.useRealTimers();
    }
  });
});
