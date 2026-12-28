// Data-entry bug hunt, round 2: keyboard and screen-reader behaviour of the tree, rating and date fields.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DatePicker from '@/components/DatePicker/DatePicker.tsx';
import Rate from '@/components/Rate/Rate.tsx';
import Transfer from '@/components/Transfer/Transfer.tsx';
import Tree from '@/components/Tree/Tree.tsx';
import TreeSelect from '@/components/TreeSelect/TreeSelect.tsx';

const ORG = [
  {
    key: 'hq',
    title: 'Kantor Pusat',
    children: [
      { key: 'fin', title: 'Keuangan' },
      { key: 'it', title: 'Teknologi' },
    ],
  },
];

describe('TreeSelect', () => {
  it('Backspace pressed inside the open tree does not remove the last tag', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TreeSelect aria-label="Unit" multiple treeDefaultExpandAll treeData={ORG} defaultValue={['fin', 'it']} onChange={onChange} />);
    await user.click(screen.getByRole('combobox', { name: 'Unit' }));
    const tree = screen.getByRole('tree');
    act(() => tree.focus());
    fireEvent.keyDown(tree, { key: 'Backspace' });
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Remove Teknologi' })).toBeInTheDocument();
  });

  it('Backspace in the empty search field still removes the last tag', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TreeSelect aria-label="Unit" multiple treeData={ORG} defaultValue={['fin', 'it']} onChange={onChange} />);
    await user.click(screen.getByRole('combobox', { name: 'Unit' }));
    await user.keyboard('{Backspace}');
    expect(onChange).toHaveBeenLastCalledWith(['fin'], ['Keuangan']);
  });
});

describe('Tree', () => {
  const rowOf = (name) => screen.getAllByRole('treeitem').find((r) => r.textContent === name);

  it('a branch opened by the search can be collapsed while the search is active', () => {
    render(<Tree aria-label="Org" treeData={ORG} searchValue="keu" />);
    expect(rowOf('Kantor Pusat')).toHaveAttribute('aria-expanded', 'true');
    const tree = screen.getByRole('tree');
    fireEvent.keyDown(tree, { key: 'ArrowLeft' }); // the active row is the branch
    expect(rowOf('Kantor Pusat')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Keuangan')).toBeNull();
    fireEvent.keyDown(tree, { key: 'ArrowRight' });
    expect(rowOf('Kantor Pusat')).toHaveAttribute('aria-expanded', 'true');
  });

  it('the switcher collapses a search-opened branch, and a new search opens it again', () => {
    const { rerender } = render(<Tree aria-label="Org" treeData={ORG} searchValue="keu" />);
    fireEvent.click(rowOf('Kantor Pusat').querySelector('[data-slot="tree-switcher"]'));
    expect(rowOf('Kantor Pusat')).toHaveAttribute('aria-expanded', 'false');
    rerender(<Tree aria-label="Org" treeData={ORG} searchValue="tek" />);
    expect(rowOf('Kantor Pusat')).toHaveAttribute('aria-expanded', 'true');
    expect(rowOf('Teknologi')).toBeInTheDocument();
  });
});

describe('Transfer', () => {
  // the stated contract: ticks stay when the search changes, and the move button moves every ticked item
  it('moves every ticked item, also ones the current search hides (the header count includes them)', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const data = [
      { key: 'a', title: 'Andi' },
      { key: 'b', title: 'Budi' },
      { key: 'c', title: 'Citra' },
    ];
    render(<Transfer dataSource={data} showSearch defaultSelectedKeys={['a']} onChange={onChange} />);
    const [leftSearch] = screen.getAllByRole('textbox');
    await user.type(leftSearch, 'bud');
    await user.click(screen.getByText('Budi'));
    expect(screen.getByText(/2/, { selector: 'span.tabular-nums' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Move 2 items to Selected' }));
    expect(onChange).toHaveBeenLastCalledWith(['a', 'b'], 'right', ['a', 'b']);
  });
});

describe('Rate', () => {
  it('arrow keys on a fractional value step from the shown whole star', () => {
    const onChange = vi.fn();
    render(<Rate aria-label="Nilai" value={3.7} onChange={onChange} />);
    const slider = screen.getByRole('slider', { name: 'Nilai' });
    expect(slider).toHaveAttribute('aria-valuenow', '4');
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(5);
    fireEvent.keyDown(slider, { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith(3);
  });

  it('with allowHalf, arrow keys on 3.7 step from the shown half star', () => {
    const onChange = vi.fn();
    render(<Rate aria-label="Nilai" allowHalf value={3.7} onChange={onChange} />);
    const slider = screen.getByRole('slider', { name: 'Nilai' });
    expect(slider).toHaveAttribute('aria-valuenow', '3.5');
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(4);
    fireEvent.keyDown(slider, { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith(3);
  });
});

describe('RangePicker keyboard day', () => {
  it('names the day the arrow keys moved to through aria-activedescendant (focus stays in the input)', async () => {
    const user = userEvent.setup();
    render(<DatePicker.RangePicker aria-label="Periode" defaultValue={['2026-03-30', '2026-04-05']} />);
    const input = screen.getByRole('combobox', { name: 'Periode' });
    await user.click(input);
    expect(input).toHaveAttribute('aria-controls', screen.getByRole('dialog').id);
    await user.keyboard('{ArrowRight}{ArrowRight}');
    const id = input.getAttribute('aria-activedescendant');
    expect(id).toBeTruthy();
    const cell = document.getElementById(id);
    expect(cell).toHaveAttribute('role', 'gridcell');
    expect(cell).toHaveTextContent('1');
    expect(within(screen.getByRole('grid', { name: 'April 2026' })).getAllByRole('gridcell')).toContain(cell);
  });

  it('drops aria-activedescendant when the keyboard day scrolls out of the shown months', async () => {
    const user = userEvent.setup();
    render(<DatePicker.RangePicker aria-label="Periode" defaultValue={['2026-03-30', '2026-04-05']} />);
    const input = screen.getByRole('combobox', { name: 'Periode' });
    await user.click(input);
    await user.click(screen.getAllByRole('button', { name: 'Next year' })[0]);
    expect(input).not.toHaveAttribute('aria-activedescendant');
  });
});

describe('DatePicker weekday header', () => {
  it('short weekday names that repeat (S M T W T F S) do not give React duplicate keys', async () => {
    const user = userEvent.setup();
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      render(<DatePicker aria-label="Tanggal" defaultValue="2026-03-10" locale={{ weekdays: ['S', 'M', 'T', 'W', 'T', 'F', 'S'] }} />);
      await user.click(screen.getByRole('combobox', { name: 'Tanggal' }));
      expect(screen.getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['S', 'M', 'T', 'W', 'T', 'F', 'S']);
      expect(error.mock.calls.flat().join(' ')).not.toMatch(/same key/);
    } finally {
      error.mockRestore();
    }
  });
});
