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

  it('a failed search keeps the local results, shows the error with "Try again" and announces it', async () => {
    vi.useFakeTimers();
    try {
      let fail = true;
      const search = vi.fn(async (q) => {
        if (fail) throw new Error('down');
        return [{ key: 'doc', label: `Dokumen ${q}` }];
      });
      render(<CommandPalette items={items} defaultOpen hotkey={false} search={search} />);
      const input = screen.getByRole('combobox');
      fireEvent.change(input, { target: { value: 'purchase' } });
      const live = document.querySelector('[aria-live="polite"]');
      // while the server is asked: "Searching...", never a count
      expect(live.textContent).toBe('Searching...');
      await act(async () => {
        vi.advanceTimersByTime(250);
      });
      expect(screen.getAllByRole('option')).toHaveLength(2);
      expect(screen.getByText('Could not load results from the server.')).toBeTruthy();
      expect(screen.queryByText('No results')).toBeNull();
      expect(live.textContent).toBe('Could not load results from the server. 2 results');
      fail = false;
      fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
      expect(live.textContent).toBe('Searching...');
      await act(async () => {
        vi.advanceTimersByTime(250);
      });
      expect(search).toHaveBeenCalledTimes(2);
      expect(screen.queryByText('Could not load results from the server.')).toBeNull();
      expect(screen.getByRole('option', { name: /Dokumen purchase/ })).toBeTruthy();
      expect(live.textContent).toBe('3 results');
    } finally {
      vi.useRealTimers();
    }
  });

  it('a search that throws right away also shows the error, not "No results"', async () => {
    vi.useFakeTimers();
    try {
      render(<CommandPalette items={[]} defaultOpen hotkey={false} search={() => { throw new Error('x'); }} />);
      fireEvent.change(screen.getByRole('combobox'), { target: { value: 'zz' } });
      expect(screen.getByText('Searching...', { selector: 'div:not([aria-live])' })).toBeTruthy();
      await act(async () => {
        vi.advanceTimersByTime(250);
      });
      expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
      expect(screen.queryByText('No results')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('the page-wide hotkey leaves handled events, typing and held keys alone', () => {
    const onOpenChange = vi.fn();
    const { unmount } = render(
      <>
        <input aria-label="editor" />
        <CommandPalette items={items} onOpenChange={onOpenChange} />
      </>
    );
    const editor = screen.getByRole('textbox', { name: 'editor' });
    const own = (e) => e.preventDefault();
    editor.addEventListener('keydown', own);
    fireEvent.keyDown(editor, { key: 'k', ctrlKey: true });
    editor.removeEventListener('keydown', own);
    expect(onOpenChange).not.toHaveBeenCalled();
    // held down: only the first press counts
    fireEvent.keyDown(document.body, { key: 'k', ctrlKey: true });
    fireEvent.keyDown(document.body, { key: 'k', ctrlKey: true, repeat: true });
    fireEvent.keyDown(document.body, { key: 'k', ctrlKey: true, repeat: true });
    expect(onOpenChange.mock.calls).toEqual([[true]]);
    unmount();

    const onSlash = vi.fn();
    render(
      <>
        <textarea aria-label="note" />
        <CommandPalette items={items} hotkey="/" onOpenChange={onSlash} />
      </>
    );
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'note' }), { key: '/' });
    expect(onSlash).not.toHaveBeenCalled();
    fireEvent.keyDown(document.body, { key: '/' });
    expect(onSlash).toHaveBeenCalledWith(true);
    // "/" typed in the palette's own box is text, it does not close it
    fireEvent.keyDown(screen.getByRole('combobox'), { key: '/' });
    expect(onSlash).toHaveBeenCalledTimes(1);
  });

  it('Ctrl+K on a non-Latin layout opens it through the physical key', () => {
    const onOpenChange = vi.fn();
    render(<CommandPalette items={items} onOpenChange={onOpenChange} />);
    fireEvent.keyDown(document.body, { key: 'л', code: 'KeyK', ctrlKey: true });
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it('group names with spaces label their group; the list and the box have their own names', () => {
    render(<CommandPalette items={[{ key: 'a', label: 'Satu', group: 'Buat baru' }]} defaultOpen hotkey={false} />);
    expect(screen.getByRole('group', { name: 'Buat baru' })).toBeTruthy();
    expect(screen.getByRole('listbox', { name: 'Results' })).toBeTruthy();
    expect(screen.getByRole('combobox', { name: 'Search commands' })).toBeTruthy();
  });

  it('no results names the typed text and offers to clear it', () => {
    render(<CommandPalette items={items} defaultOpen hotkey={false} />);
    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'xyz' } });
    expect(screen.getByText('Nothing matches "xyz". Try other words.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(input.value).toBe('');
    expect(screen.getAllByRole('option')).toHaveLength(4);
  });

  it('Esc while an IME is composing does not close it', () => {
    const onOpenChange = vi.fn();
    render(<CommandPalette items={items} defaultOpen hotkey={false} onOpenChange={onOpenChange} />);
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape', isComposing: true });
    expect(onOpenChange).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('recentKey lists the last chosen commands first while the box is empty', () => {
    localStorage.removeItem('cp-recent-test');
    const view = (open) => <CommandPalette items={items} open={open} hotkey={false} recentKey="cp-recent-test" />;
    const { rerender } = render(view(true));
    expect(screen.queryByRole('group', { name: 'Recently used' })).toBeNull();
    fireEvent.click(screen.getByRole('option', { name: /Dashboard/ }));
    expect(JSON.parse(localStorage.getItem('cp-recent-test'))).toEqual(['dash']);
    rerender(view(false));
    rerender(view(true));
    const recent = screen.getByRole('group', { name: 'Recently used' });
    expect(recent.querySelectorAll('[role="option"]')).toHaveLength(1);
    // listed once, not again in its own group
    expect(screen.getAllByRole('option', { name: /Dashboard/ })).toHaveLength(1);
    expect(screen.getAllByRole('option')).toHaveLength(4);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'dash' } });
    expect(screen.queryByRole('group', { name: 'Recently used' })).toBeNull();
    localStorage.removeItem('cp-recent-test');
  });

  it('a controlled recent list ignores unknown keys', () => {
    render(<CommandPalette items={items} defaultOpen hotkey={false} recent={['gone', 'po']} />);
    const recent = screen.getByRole('group', { name: 'Recently used' });
    expect(recent.textContent).toContain('Purchase Order baru');
    expect(recent.querySelectorAll('[role="option"]')).toHaveLength(1);
  });

  it('shows why a command is disabled', () => {
    render(<CommandPalette items={[{ key: 'x', label: 'Hapus', disabled: true, disabledReason: 'Butuh hak admin' }]} defaultOpen hotkey={false} />);
    expect(screen.getByRole('option', { name: /Butuh hak admin/ }).getAttribute('aria-disabled')).toBe('true');
  });

  it('server results get room even when local matches fill the limit', async () => {
    vi.useFakeTimers();
    try {
      const many = Array.from({ length: 6 }, (_, i) => ({ key: `p${i}`, label: `Purchase ${i}` }));
      render(<CommandPalette items={many} defaultOpen hotkey={false} limit={4} search={async () => [{ key: 'srv', label: 'Purchase dari server' }]} />);
      fireEvent.change(screen.getByRole('combobox'), { target: { value: 'purchase' } });
      await act(async () => {
        vi.advanceTimersByTime(250);
      });
      expect(screen.getAllByRole('option')).toHaveLength(4);
      expect(screen.getByRole('option', { name: /dari server/ })).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('CommandPalette.Trigger is a button that shows and names its shortcut', () => {
    const onClick = vi.fn();
    render(<CommandPalette.Trigger hotkey="mod+j" onClick={onClick} />);
    const btn = screen.getByRole('button', { name: 'Search commands' });
    expect(btn.getAttribute('aria-keyshortcuts')).toBe('Control+J');
    expect(btn.getAttribute('type')).toBe('button');
    expect(btn.textContent).toContain('Ctrl');
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalled();
  });
});
