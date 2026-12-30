// SelectionBar on its own and as the bulk actions of a Table (rowSelection.actions).
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import SelectionBar from '@/components/SelectionBar/SelectionBar.tsx';
import Table from '@/components/Table/Table.tsx';

describe('SelectionBar', () => {
  it('hidden at 0; count, select all, clear, Esc', () => {
    const onClear = vi.fn();
    const onSelectAll = vi.fn();
    const { container, rerender } = render(<SelectionBar count={0} total={10} onClear={onClear} onSelectAll={onSelectAll} />);
    expect(container.querySelector('[data-slot="selection-bar"]').getAttribute('aria-hidden')).toBe('true');
    rerender(<SelectionBar count={3} total={10} onClear={onClear} onSelectAll={onSelectAll} />);
    const bar = screen.getByRole('toolbar');
    expect(within(bar).getByText('3 of 10 selected')).toBeTruthy();
    fireEvent.click(within(bar).getByRole('button', { name: 'Select all 10' }));
    expect(onSelectAll).toHaveBeenCalled();
    fireEvent.click(within(bar).getByRole('button', { name: 'Clear selection' }));
    fireEvent.keyDown(bar, { key: 'Escape' });
    expect(onClear).toHaveBeenCalledTimes(2);
    rerender(<SelectionBar count={10} total={10} onSelectAll={onSelectAll} />);
    expect(screen.queryByRole('button', { name: 'Select all 10' })).toBeNull();
  });

  it('an async action spins until it settles', async () => {
    let finish;
    const onClick = vi.fn(() => new Promise((r) => (finish = r)));
    render(<SelectionBar count={1} actions={[{ key: 'a', label: 'Approve', onClick }]} />);
    const btn = screen.getByRole('button', { name: /Approve/ });
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalled();
    expect(btn.getAttribute('aria-busy') === 'true' || btn.querySelector('svg, [role=status]')).toBeTruthy();
    await act(async () => finish());
  });

  it('placement bottom renders into <body> as a popup', () => {
    render(<SelectionBar count={2} placement="bottom" />);
    const bar = screen.getByRole('toolbar');
    expect(bar.closest('[data-popup]')).toBeTruthy();
    expect(bar.className).toContain('fixed');
  });
});

describe('SelectionBar behaviour', () => {
  it('focus goes back to the element used before the bar when it closes, never to <body>', async () => {
    function Demo() {
      const [n, setN] = useState(2);
      return (
        <div>
          <input type="checkbox" aria-label="row" />
          <SelectionBar count={n} onClear={() => setN(0)} />
        </div>
      );
    }
    render(<Demo />);
    const box = screen.getByRole('checkbox', { name: 'row' });
    box.focus();
    const clear = screen.getByRole('button', { name: 'Clear selection' });
    act(() => clear.focus());
    fireEvent.click(clear);
    await waitFor(() => expect(document.activeElement).toBe(box));
  });

  it('uses returnFocus when the earlier element is gone', async () => {
    function Demo() {
      const [n, setN] = useState(1);
      const [rows, setRows] = useState(true);
      return (
        <div>
          <button type="button">header</button>
          {rows && <input type="checkbox" aria-label="row" />}
          <SelectionBar
            count={n}
            returnFocus={() => screen.getByRole('button', { name: 'header' })}
            actions={[{ key: 'del', label: 'Delete', onClick: () => { setRows(false); setN(0); } }]}
          />
        </div>
      );
    }
    render(<Demo />);
    screen.getByRole('checkbox', { name: 'row' }).focus();
    const del = screen.getByRole('button', { name: 'Delete' });
    act(() => del.focus());
    fireEvent.click(del);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'header' })));
  });

  it('the live region stays outside the bar and says when the selection is cleared', () => {
    const { rerender } = render(<SelectionBar count={0} />);
    const live = document.querySelector('[data-slot="selection-bar-live"]');
    expect(live.getAttribute('aria-live')).toBe('polite');
    expect(live.closest('[role="toolbar"]')).toBeNull();
    rerender(<SelectionBar count={1} />);
    expect(live.textContent).toBe('1 selected');
    rerender(<SelectionBar count={0} />);
    expect(live.textContent).toBe('Selection cleared');
  });

  it('Esc clears and Undo brings the selection back', () => {
    function Demo() {
      const [keys, setKeys] = useState([1, 2, 3]);
      const [prev, setPrev] = useState([]);
      return (
        <SelectionBar
          count={keys.length}
          onClear={() => {
            setPrev(keys);
            setKeys([]);
          }}
          onRestore={() => setKeys(prev)}
        />
      );
    }
    render(<Demo />);
    fireEvent.keyDown(screen.getByRole('toolbar'), { key: 'Escape' });
    expect(screen.getByText('Selection cleared', { selector: '[data-slot="selection-bar-count"]' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByText('3 selected', { selector: '[data-slot="selection-bar-count"]' })).toBeTruthy();
  });

  it('danger actions come last after a separator; confirm: true asks with the count', async () => {
    render(
      <SelectionBar
        count={12}
        actions={[
          { key: 'del', label: 'Delete', danger: true, confirm: true, onClick: () => {} },
          { key: 'ok', label: 'Approve', onClick: () => {} },
        ]}
      />
    );
    const bar = screen.getByRole('toolbar');
    const names = within(bar).getAllByRole('button').map((b) => b.textContent);
    expect(names.indexOf('Approve')).toBeLessThan(names.indexOf('Delete'));
    expect(within(bar).getByRole('separator')).toBeTruthy();
    fireEvent.click(within(bar).getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('Delete 12 items?')).toBeTruthy();
    // the confirm button names the action too, instead of a bare "OK"
    expect(screen.queryByRole('button', { name: 'OK' })).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Delete' }).length).toBe(2);
  });

  it('reports a failed or partly failed action with Retry, and locks the bar while busy', async () => {
    let fail;
    const onClick = vi.fn(() => new Promise((_, r) => (fail = r)));
    const other = vi.fn();
    const { rerender } = render(<SelectionBar count={3} onClear={() => {}} actions={[{ key: 'a', label: 'Send', onClick }, { key: 'b', label: 'Export', onClick: other }]} />);
    fireEvent.click(screen.getByRole('button', { name: /Send/ }));
    fireEvent.click(screen.getByRole('button', { name: /Send/ }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Export' }).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Clear selection' }).disabled).toBe(true);
    await act(async () => fail(new Error('x')));
    await waitFor(() => expect(document.querySelector('[data-slot="selection-bar-status"]').textContent).toContain('The action failed'));
    expect(screen.getByRole('button', { name: 'Export' }).disabled).toBe(false);
    rerender(<SelectionBar count={3} actions={[{ key: 'a', label: 'Send', onClick: () => Promise.resolve({ ok: 8, failed: 2 }) }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(document.querySelector('[data-slot="selection-bar-status"]').textContent).toContain('8 succeeded, 2 failed'));
    expect(document.querySelector('[data-slot="selection-bar-live"]').textContent).toBe('8 succeeded, 2 failed');
  });

  it('shows hidden-by-filter and page scope texts; buttons are described by the count', () => {
    const { rerender } = render(<SelectionBar count={5} total={20} hiddenCount={2} onSelectAll={() => {}} actions={[{ key: 'a', label: 'Send' }]} />);
    expect(screen.getByText('2 hidden by filters')).toBeTruthy();
    const send = screen.getByRole('button', { name: 'Send' });
    expect(document.getElementById(send.getAttribute('aria-describedby')).textContent).toBe('5 selected');
    rerender(<SelectionBar count={10} total={230} paged pageSelected={10} onSelectAll={() => {}} />);
    expect(screen.getByText('10 on this page selected', { selector: '[data-slot="selection-bar-count"]' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Select all 230 on every page' })).toBeTruthy();
  });

  it('arrow keys move between buttons; Alt+A jumps into the bar', () => {
    render(
      <div>
        <button type="button">outside</button>
        <SelectionBar count={1} onClear={() => {}} actions={[{ key: 'a', label: 'One' }, { key: 'b', label: 'Two' }]} />
      </div>
    );
    const outside = screen.getByRole('button', { name: 'outside' });
    outside.focus();
    fireEvent.keyDown(outside, { key: 'a', code: 'KeyA', altKey: true });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'One' }));
    fireEvent.keyDown(document.activeElement, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Two' }));
    fireEvent.keyDown(document.activeElement, { key: 'End' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Clear selection' }));
  });
});

describe('Table rowSelection.actions', () => {
  const data = Array.from({ length: 12 }, (_, i) => ({ key: i + 1, name: `Row ${i + 1}`, off: i === 0 }));
  const columns = [{ title: 'Name', dataIndex: 'name' }];

  it('shows the bar while rows are selected and passes keys and rows to actions', () => {
    const onApprove = vi.fn();
    const onChange = vi.fn();
    const { container } = render(
      <Table
        dataSource={data}
        columns={columns}
        pagination={{ pageSize: 5 }}
        rowSelection={{
          defaultSelectedRowKeys: [3],
          onChange,
          getCheckboxProps: (r) => ({ disabled: r.off }),
          actions: [{ key: 'ok', label: 'Approve', onClick: onApprove }],
          barExtra: (rows) => <span>{rows.length} rows</span>,
        }}
      />
    );
    const bar = screen.getByRole('toolbar');
    expect(bar.getAttribute('data-slot')).toBe('selection-bar');
    expect(container.querySelector('[data-slot="table"]').contains(bar)).toBe(true);
    expect(within(bar).getByText('1 rows')).toBeTruthy();
    fireEvent.click(within(bar).getByRole('button', { name: 'Approve' }));
    expect(onApprove).toHaveBeenCalledWith([3], [data[2]]);
    fireEvent.click(within(bar).getByRole('button', { name: 'Select all 12 on every page' }));
    const keys = onChange.mock.calls.at(-1)[0];
    expect(keys).toHaveLength(11);
    expect(keys).not.toContain(1);
    fireEvent.click(within(screen.getByRole('toolbar')).getByRole('button', { name: 'Clear selection' }));
    expect(onChange.mock.calls.at(-1)[0]).toEqual([]);
  });
  it('select all and the total follow the filters; hidden selected rows are named', () => {
    const onChange = vi.fn();
    render(
      <Table
        dataSource={data}
        columns={[{ title: 'Name', dataIndex: 'name', key: 'name', filters: [{ text: 'Row 1x', value: 'x' }], onFilter: (v, r) => r.key >= 10, defaultFilteredValue: ['x'] }]}
        rowSelection={{ defaultSelectedRowKeys: [2, 11], onChange, actions: [{ key: 'ok', label: 'Approve' }] }}
      />
    );
    const bar = screen.getByRole('toolbar');
    expect(within(bar).getByText('1 hidden by filters')).toBeTruthy();
    fireEvent.click(within(bar).getByRole('button', { name: 'Select all 3' }));
    expect(onChange.mock.calls.at(-1)[0].sort((a, b) => a - b)).toEqual([2, 10, 11, 12]);
  });
});
