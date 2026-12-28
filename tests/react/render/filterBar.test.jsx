// FilterBar keyboard and screen reader behavior: focus moves into panels and back, focus after removing chips,
// Clear all with Undo, names of the search box / dialogs / remove buttons, live result count, search debounce.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { useState } from 'react';
import FilterBar from '@/components/FilterBar/FilterBar.tsx';

const fields = [
  { key: 'status', label: 'Status', type: 'select', options: [{ value: 'p', label: 'Pending' }, { value: 'a', label: 'Approved' }] },
  { key: 'title', label: 'Title', type: 'text' },
  { key: 'amount', label: 'Amount', type: 'number' },
];
const three = [
  { field: 'status', op: 'in', value: ['p'] },
  { field: 'title', op: 'contains', value: 'chair' },
  { field: 'amount', op: 'gte', value: 5 },
];

describe('FilterBar', () => {
  it('is a named search region with a named search box', () => {
    const { getByRole } = render(<FilterBar fields={fields} />);
    expect(getByRole('search', { name: 'Filters' })).toBeTruthy();
    expect(getByRole('textbox', { name: 'Search' })).toBeTruthy();
  });

  it('moves focus into the "+ Filter" panel and back to the trigger on Escape', async () => {
    const { getByRole, findByRole } = render(<FilterBar fields={fields} />);
    const add = getByRole('button', { name: /^Filter/ });
    expect(add.getAttribute('aria-haspopup')).toBe('dialog');
    add.focus();
    fireEvent.click(add);
    const dialog = await findByRole('dialog', { name: 'Add filter' });
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    // picking a field keeps focus in the panel: on the first option of the editor
    fireEvent.click(document.activeElement);
    const group = await findByRole('group', { name: 'Status is' });
    await waitFor(() => expect(document.activeElement).toBe(group.querySelector('input[type="checkbox"]')));
    fireEvent.keyDown(document.activeElement, { key: 'Escape' });
    await waitFor(() => expect(document.activeElement).toBe(add));
  }, 15000);

  it('returns focus to "+ Filter" after Apply', async () => {
    const onChange = vi.fn();
    const { getByRole, findByRole } = render(<FilterBar fields={fields} onChange={onChange} />);
    const add = getByRole('button', { name: /^Filter/ });
    fireEvent.click(add);
    await findByRole('dialog');
    fireEvent.click(getByRole('button', { name: 'Title' }));
    const input = await findByRole('textbox', { name: 'Title contains' });
    fireEvent.change(input, { target: { value: 'desk' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith([{ field: 'title', op: 'contains', value: 'desk' }]);
    await waitFor(() => expect(document.activeElement).toBe(add));
  }, 15000);

  it('names the chip × with the filter and moves focus to the next, previous, then "+ Filter"', async () => {
    const { getByRole, queryAllByRole } = render(<FilterBar fields={fields} defaultValue={three} />);
    fireEvent.click(getByRole('button', { name: 'Remove filter Title: contains chair' }));
    // the next chip (Amount)
    await waitFor(() => expect(document.activeElement?.textContent).toContain('Amount'));
    fireEvent.click(getByRole('button', { name: 'Remove filter Amount: ≥ 5' }));
    // no next one: the previous chip (Status)
    await waitFor(() => expect(document.activeElement?.textContent).toContain('Status'));
    fireEvent.click(getByRole('button', { name: 'Remove filter Status: is Pending' }));
    await waitFor(() => expect(document.activeElement).toBe(getByRole('button', { name: /^Filter/ })));
    expect(queryAllByRole('button', { name: /^Remove filter/ })).toHaveLength(0);
  });

  it('Clear all moves focus to "+ Filter" and offers Undo that restores the filters', async () => {
    const onChange = vi.fn();
    const { getByRole, getAllByRole } = render(<FilterBar fields={fields} defaultValue={three} onChange={onChange} />);
    expect(getByRole('button', { name: /3 active filters/ })).toBeTruthy();
    fireEvent.click(getByRole('button', { name: 'Clear all' }));
    expect(onChange).toHaveBeenLastCalledWith([]);
    await waitFor(() => expect(document.activeElement).toBe(getByRole('button', { name: /^Filter/ })));
    expect(getAllByRole('status').some((s) => s.textContent === 'All filters cleared.')).toBe(true);
    const undo = getByRole('button', { name: 'Undo' });
    undo.focus();
    fireEvent.click(undo);
    expect(onChange).toHaveBeenLastCalledWith(three);
    await waitFor(() => expect(document.activeElement).toBe(getByRole('button', { name: 'Clear all' })));
  });

  it('keeps showing a filter on an unknown field so it can be removed', () => {
    const onChange = vi.fn();
    const { getByRole } = render(<FilterBar fields={fields} defaultValue={[{ field: 'region', op: 'eq', value: 'North' }]} onChange={onChange} />);
    fireEvent.click(getByRole('button', { name: 'Remove filter region: is North' }));
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it('reads out extra politely', () => {
    const { getByText } = render(<FilterBar fields={fields} extra="4 of 10" />);
    const live = getByText('4 of 10');
    expect(live.getAttribute('role')).toBe('status');
    expect(live.getAttribute('aria-live')).toBe('polite');
  });

  it('folds chips behind "+N filters" with maxChips', () => {
    const { getByRole, queryByRole } = render(<FilterBar fields={fields} defaultValue={three} maxChips={1} />);
    expect(queryByRole('button', { name: /^Remove filter Title/ })).toBeNull();
    const more = getByRole('button', { name: '+2 filters' });
    expect(more.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(more);
    expect(getByRole('button', { name: /^Remove filter Title/ })).toBeTruthy();
    expect(getByRole('button', { name: 'Show fewer' }).getAttribute('aria-expanded')).toBe('true');
  });

  it('waits searchDebounce ms before onSearch; Enter sends at once; a controlled value follows', () => {
    vi.useFakeTimers();
    try {
      const onSearch = vi.fn();
      function Controlled() {
        const [q, setQ] = useState('');
        return (
          <FilterBar
            fields={fields}
            searchValue={q}
            searchDebounce={300}
            onSearch={(t) => {
              setQ(t);
              onSearch(t);
            }}
          />
        );
      }
      const { getByRole } = render(<Controlled />);
      const box = getByRole('textbox', { name: 'Search' });
      fireEvent.change(box, { target: { value: 'ch' } });
      fireEvent.change(box, { target: { value: 'chair' } });
      expect(box.value).toBe('chair');
      expect(onSearch).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(300));
      expect(onSearch).toHaveBeenCalledTimes(1);
      expect(onSearch).toHaveBeenLastCalledWith('chair');
      fireEvent.change(box, { target: { value: 'desk' } });
      fireEvent.keyDown(box, { key: 'Enter' });
      expect(onSearch).toHaveBeenLastCalledWith('desk');
      act(() => vi.advanceTimersByTime(300));
      expect(onSearch).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('asks once more before deleting a saved filter; the save box has a label', async () => {
    const onDelete = vi.fn();
    const saved = [{ key: 's1', label: 'Mine', value: three }];
    const { getByRole, findByRole } = render(<FilterBar fields={fields} defaultValue={three} savedFilters={saved} onDeleteSavedFilter={onDelete} onSaveFilter={() => {}} />);
    const trigger = getByRole('button', { name: /Saved filters/ });
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    fireEvent.click(trigger);
    await findByRole('dialog', { name: 'Saved filters' });
    expect(getByRole('textbox', { name: 'Save current filters' })).toBeTruthy();
    fireEvent.click(getByRole('button', { name: 'Remove Mine' }));
    expect(onDelete).not.toHaveBeenCalled();
    fireEvent.click(getByRole('button', { name: 'Delete? Mine' }));
    expect(onDelete).toHaveBeenCalledWith('s1');
  }, 15000);

  it('names the option group and the condition select of the editor', async () => {
    const { getByRole, findByRole } = render(<FilterBar fields={fields} defaultValue={[three[0]]} />);
    fireEvent.click(getByRole('button', { name: /Status/, expanded: false }));
    await findByRole('dialog', { name: 'Status' });
    expect(getByRole('group', { name: 'Status is' })).toBeTruthy();
    expect(getByRole('combobox', { name: 'Status: Condition' })).toBeTruthy();
  }, 15000);
});
