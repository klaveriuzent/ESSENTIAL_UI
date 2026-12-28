import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import KanbanBoard from '@/components/KanbanBoard/KanbanBoard.tsx';
import LineItems from '@/components/LineItems/LineItems.tsx';
import ThreeWayMatch from '@/components/ThreeWayMatch/ThreeWayMatch.tsx';

const COLUMNS = [
  { key: 'todo', title: 'To do' },
  { key: 'done', title: 'Done' },
];
const ITEMS = [
  { key: 'a', column: 'todo', title: 'Card A' },
  { key: 'b', column: 'todo', title: 'Card B' },
];

describe('KanbanBoard keyboard', () => {
  it('Enter opens a card when onItemClick is set; Space picks it up and arrows move it', async () => {
    const user = userEvent.setup();
    const onItemClick = vi.fn();
    const onChange = vi.fn();
    render(<KanbanBoard columns={COLUMNS} defaultItems={ITEMS} onItemClick={onItemClick} onChange={onChange} />);
    const card = screen.getByText('Card A').closest('[data-kanban-card]');
    card.focus();
    await user.keyboard('{Enter}');
    expect(onItemClick).toHaveBeenCalledWith(expect.objectContaining({ key: 'a' }));
    expect(card).not.toHaveAttribute('data-kanban-held');

    await user.keyboard(' ');
    expect(card).toHaveAttribute('data-kanban-held');
    await user.keyboard('{ArrowRight}');
    // onChange only once the card is dropped
    expect(onChange).not.toHaveBeenCalled();
    const moved = await screen.findByText('Card A');
    moved.closest('[data-kanban-card]').focus();
    await user.keyboard(' ');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(expect.any(Array), expect.objectContaining({ from: 'todo', to: 'done' }));
    expect(onItemClick).toHaveBeenCalledTimes(1);
  });

  it('without onItemClick Enter still picks the card up', async () => {
    const user = userEvent.setup();
    render(<KanbanBoard columns={COLUMNS} defaultItems={ITEMS} />);
    const card = screen.getByText('Card B').closest('[data-kanban-card]');
    card.focus();
    await user.keyboard('{Enter}');
    expect(card).toHaveAttribute('data-kanban-held');
    await user.keyboard('{Escape}');
    expect(card).not.toHaveAttribute('data-kanban-held');
  });
});

describe('LineItems stacked layout', () => {
  it('shows each line as a block with its fields and the totals', () => {
    render(<LineItems layout="stacked" defaultValue={[{ key: '1', item: 'Safety helmet with a long name', qty: 2, unit: 'Pcs', price: 1000 }]} units={['Pcs']} taxRate={0.1} currency="" />);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByRole('textbox', { name: 'Item, row 1' })).toHaveValue('Safety helmet with a long name');
    expect(screen.getByText('Total').nextSibling).toHaveTextContent('2.200');
  });
});

describe('ThreeWayMatch.Badge', () => {
  const lines = [
    { key: '1', item: 'A', po: { qty: 1, price: 100 }, gr: { qty: 1 }, invoice: { qty: 1, price: 100 } },
    { key: '2', item: 'B', po: { qty: 1, price: 100 }, gr: { qty: 1 }, invoice: { qty: 1, price: 150 } },
  ];
  it('shows the overall result with its summary', () => {
    render(<ThreeWayMatch.Badge lines={lines} showCount />);
    const badge = screen.getByText('Mismatch').closest('span');
    expect(badge).toHaveAttribute('title', '1 of 2 lines clear');
    expect(badge).toHaveTextContent('1/2');
  });
  it('takes a given status', () => {
    render(<ThreeWayMatch.Badge status="accepted" />);
    expect(screen.getByText('Variance accepted')).toBeInTheDocument();
  });
});
