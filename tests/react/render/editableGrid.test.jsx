// EditableGrid: deleting rows from the keyboard, feedback after paste / delete / clear / undo, the shortcut list,
// the problem summary, grid structure, labels, new rows, focusCell, touch editing.
import { describe, expect, it, vi } from 'vitest';
import { createRef } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import EditableGrid from '@/components/EditableGrid/EditableGrid.tsx';

const columns = [
  { key: 'item', title: 'Item', required: true },
  { key: 'qty', title: 'Qty', type: 'number', min: 1 },
];
const three = [
  { key: 1, item: 'Kertas', qty: 2 },
  { key: 2, item: 'Toner', qty: 1 },
  { key: 3, item: 'Pulpen', qty: 5 },
];
const gridOf = (c) => c.querySelector('[role="grid"]');
const notice = (c) => c.querySelector('[data-slot="editable-grid-notice"]');
const activeCell = (grid) => document.getElementById(grid.getAttribute('aria-activedescendant'));

describe('EditableGrid deleting rows', () => {
  it('Ctrl+Delete deletes the active row, keeps focus on the grid on the next row and tells how to undo', () => {
    const onChange = vi.fn();
    const { container } = render(<EditableGrid columns={columns} defaultValue={three} onChange={onChange} />);
    const grid = gridOf(container);
    grid.focus();
    fireEvent.keyDown(grid, { key: 'ArrowDown' });
    fireEvent.keyDown(grid, { key: 'Delete', ctrlKey: true });
    expect(onChange.mock.calls.at(-1)[0].map((r) => r.key)).toEqual([1, 3]);
    expect(document.activeElement).toBe(grid);
    expect(activeCell(grid).textContent).toBe('Pulpen');
    expect(notice(container).getAttribute('role')).toBe('status');
    expect(notice(container).textContent).toBe('Row 2 deleted. Ctrl+Z to undo');
    fireEvent.keyDown(grid, { key: 'z', ctrlKey: true });
    expect(onChange.mock.calls.at(-1)[0].map((r) => r.key)).toEqual([1, 2, 3]);
    expect(notice(container).textContent).toBe('Change undone');
  });

  it('a footer button reachable with Tab deletes the selected rows; the last row moves the focus up', () => {
    const { container } = render(<EditableGrid columns={columns} defaultValue={three} />);
    const grid = gridOf(container);
    fireEvent.keyDown(grid, { key: 'End', ctrlKey: true });
    const button = screen.getByRole('button', { name: 'Delete row' });
    expect(button.tabIndex).not.toBe(-1);
    fireEvent.click(button);
    expect(container.querySelectorAll('[data-slot="editable-grid-row"]')).toHaveLength(2);
    expect(document.activeElement).toBe(grid);
    expect(activeCell(grid).textContent).toBe('1');
    // Shift+arrow selects two rows; both go
    fireEvent.keyDown(grid, { key: 'ArrowUp', shiftKey: true });
    fireEvent.keyDown(grid, { key: 'Backspace', metaKey: true });
    expect(container.querySelectorAll('[data-slot="editable-grid-row"]')).toHaveLength(0);
    expect(notice(container).textContent).toBe('2 rows deleted. Ctrl+Z to undo');
    expect(screen.getByRole('button', { name: 'Delete row' }).disabled).toBe(true);
  });

  it('read-only grids and allowDeleteRow={false} ignore Ctrl+Delete', () => {
    const onChange = vi.fn();
    const { container } = render(<EditableGrid columns={columns} defaultValue={three} onChange={onChange} allowDeleteRow={false} />);
    fireEvent.keyDown(gridOf(container), { key: 'Delete', ctrlKey: true });
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Delete row' })).toBeNull();
  });
});

describe('EditableGrid feedback', () => {
  it('tells what a paste did and keeps it in view until the next change', () => {
    const cols = [...columns, { key: 'total', title: 'Total', readOnly: true }];
    const { container } = render(<EditableGrid columns={cols} defaultValue={three} />);
    const grid = gridOf(container);
    fireEvent.paste(grid, { clipboardData: { getData: () => 'Map\tx\t9\textra' } });
    expect(notice(container).textContent).toBe('2 cells pasted, 1 not valid, 2 columns skipped (read-only or outside the grid)');
    fireEvent.keyDown(grid, { key: 'ArrowDown' });
    expect(notice(container).textContent).toContain('2 cells pasted');
    fireEvent.keyDown(grid, { key: 'Delete' });
    expect(notice(container).textContent).toBe('1 cell cleared. Ctrl+Z to undo');
  });

  it('announces clearing a whole selection, cut and fill down', () => {
    const { container } = render(<EditableGrid columns={columns} defaultValue={three} />);
    const grid = gridOf(container);
    fireEvent.keyDown(grid, { key: 'ArrowDown', shiftKey: true });
    fireEvent.keyDown(grid, { key: 'd', ctrlKey: true });
    expect(notice(container).textContent).toBe('1 cell filled. Ctrl+Z to undo');
    fireEvent.keyDown(grid, { key: 'a', ctrlKey: true });
    fireEvent.keyDown(grid, { key: 'Delete' });
    expect(notice(container).textContent).toBe('6 cells cleared. Ctrl+Z to undo');
  });

  it('the status line is not a live region (the cell reads its own problem)', () => {
    const { container } = render(<EditableGrid columns={columns} defaultValue={[{ key: 1, item: '', qty: 0 }]} />);
    const status = container.querySelector('[data-slot="editable-grid-status"]');
    expect(status.getAttribute('aria-live')).toBeNull();
    expect(status.getAttribute('role')).toBeNull();
    expect(status.textContent).toBe('Row 1, Item: Required');
  });
});

describe('EditableGrid shortcuts and problems', () => {
  it('opens the shortcut list from a visible button; the grid is described by it', () => {
    render(<EditableGrid columns={columns} defaultValue={three} aria-describedby="own" aria-labelledby="title" />);
    const grid = screen.getByRole('grid');
    const button = screen.getByRole('button', { name: 'Keyboard shortcuts' });
    const listId = button.getAttribute('aria-controls');
    expect(grid.getAttribute('aria-describedby')).toBe(`${listId} own`);
    expect(grid.getAttribute('aria-labelledby')).toBe('title');
    const list = document.getElementById(listId);
    expect(list.hidden).toBe(true);
    expect(list.textContent).toContain('Ctrl+Delete');
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(list.hidden).toBe(false);
  });

  it('counts problems and rows, and F8 / the Next problem button go to the next one', () => {
    const rows = [
      { key: 1, item: '', qty: 0 },
      { key: 2, item: 'Toner', qty: 1 },
      { key: 3, item: 'Pulpen', qty: 0 },
    ];
    const { container } = render(<EditableGrid columns={columns} defaultValue={rows} />);
    const grid = gridOf(container);
    fireEvent.keyDown(grid, { key: 'ArrowDown' });
    expect(container.querySelector('[data-slot="editable-grid-status"]').textContent).toBe('3 problems in 2 rows');
    fireEvent.keyDown(grid, { key: 'F8' });
    expect(grid.getAttribute('aria-activedescendant')).toBe(container.querySelectorAll('[data-slot="editable-grid-row"]')[2].children[2].id);
    fireEvent.click(screen.getByRole('button', { name: 'Next problem' }));
    expect(activeCell(grid)).toBe(container.querySelectorAll('[data-slot="editable-grid-row"]')[0].children[1]);
    expect(document.activeElement).toBe(grid);
    fireEvent.keyDown(grid, { key: 'F8', shiftKey: true });
    expect(activeCell(grid)).toBe(container.querySelectorAll('[data-slot="editable-grid-row"]')[2].children[2]);
  });

  it('a row added with Add row shows its empty required cells only after leaving it', () => {
    const { container } = render(<EditableGrid columns={columns} defaultValue={three} createRow={() => ({ key: 9, item: '', qty: 1 })} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add row' }));
    const last = () => container.querySelectorAll('[data-slot="editable-grid-row"]')[3];
    expect(last().children[1].getAttribute('aria-invalid')).toBeNull();
    fireEvent.keyDown(gridOf(container), { key: 'ArrowUp' });
    expect(last().children[1].getAttribute('aria-invalid')).toBe('true');
  });
});

describe('EditableGrid structure and labels', () => {
  it('the table is layout only, the row number column has a column index, and the empty grid says what to do', () => {
    const { container, rerender } = render(<EditableGrid columns={columns} defaultValue={three} aria-label="Lines" />);
    expect(container.querySelector('table').getAttribute('role')).toBe('presentation');
    expect(screen.getAllByRole('rowheader')[0].getAttribute('aria-colindex')).toBe('1');
    expect(screen.getAllByRole('columnheader')[0].getAttribute('aria-colindex')).toBe('1');
    rerender(<EditableGrid columns={columns} value={[]} />);
    expect(container.querySelector('[data-slot="editable-grid-empty"]').textContent).toBe('No rows yet. Add a row or paste from a spreadsheet');
    rerender(<EditableGrid columns={columns} value={[]} readOnly />);
    expect(container.querySelector('[data-slot="editable-grid-empty"]').textContent).toBe('No rows');
  });

  it('rowLabel names the rows in the number column, the status and the delete button', () => {
    const { container } = render(<EditableGrid columns={columns} defaultValue={[{ key: 1, item: '', qty: 2 }]} rowLabel={(row) => row.key + 10} />);
    expect(screen.getByRole('rowheader').textContent).toContain('11');
    expect(container.querySelector('[data-slot="editable-grid-status"]').textContent).toBe('Row 11, Item: Required');
    expect(screen.getByRole('button', { name: 'Delete row 11', hidden: true })).toBeTruthy();
  });

  it('focusCell selects a cell from outside and focuses the grid; an open edit is saved first', () => {
    const ref = createRef();
    const onChange = vi.fn();
    const { container } = render(<EditableGrid ref={ref} columns={columns} defaultValue={three} onChange={onChange} />);
    const grid = gridOf(container);
    fireEvent.keyDown(grid, { key: 'Enter' });
    fireEvent.change(container.querySelector('input'), { target: { value: 'Map' } });
    let ok;
    act(() => {
      ok = ref.current.focusCell(2, 'qty');
    });
    expect(ok).toBe(true);
    expect(onChange.mock.calls.at(-1)[0][0].item).toBe('Map');
    expect(document.activeElement).toBe(grid);
    expect(activeCell(grid).textContent).toBe('5');
    expect(ref.current.focusCell(9, 'qty')).toBe(false);
    expect(ref.current.focusCell(0, 'nope')).toBe(false);
  });

  it('a second tap on the active cell opens its editor on touch screens', () => {
    const { container } = render(<EditableGrid columns={columns} defaultValue={three} />);
    const cell = container.querySelectorAll('[role="gridcell"]')[2];
    fireEvent.pointerDown(cell, { button: 0, pointerType: 'touch' });
    expect(container.querySelector('input')).toBeNull();
    fireEvent.pointerDown(cell, { button: 0, pointerType: 'touch' });
    expect(container.querySelector('input')?.value).toBe('Toner');
  });
});
