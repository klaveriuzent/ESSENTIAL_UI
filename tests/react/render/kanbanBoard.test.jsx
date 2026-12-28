import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import KanbanBoard from '@/components/KanbanBoard/KanbanBoard.tsx';

const COLUMNS = [
  { key: 'draft', title: 'Draft' },
  { key: 'submitted', title: 'Submitted' },
  { key: 'approved', title: 'Approved' },
  { key: 'ordered', title: 'Ordered', limit: 1 },
];
const ITEMS = [
  { key: 'a', column: 'draft', title: 'Card A' },
  { key: 'b', column: 'draft', title: 'Card B' },
  { key: 'c', column: 'ordered', title: 'Card C' },
];
const cardOf = (title) => screen.getByText(title).closest('[data-kanban-card]');
const columnOf = (title) => cardOf(title).closest('[data-kanban-column]').dataset.kanbanColumn;
const noDraftToOrdered = (item, from, to) => !(from === 'draft' && to === 'ordered');

describe('KanbanBoard keyboard moves', () => {
  it('checks canMove from where the card was picked up and calls onChange once, on drop', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<KanbanBoard columns={COLUMNS} defaultItems={ITEMS} canMove={noDraftToOrdered} onChange={onChange} />);
    cardOf('Card A').focus();
    await user.keyboard(' ');
    for (let i = 0; i < 3; i += 1) {
      await user.keyboard('{ArrowRight}');
      await waitFor(() => expect(document.activeElement).toBe(cardOf('Card A')));
    }
    // Ordered refused from Draft: the card stays in Approved and the board says why
    expect(columnOf('Card A')).toBe('approved');
    expect(screen.getAllByText('Cannot move Card A to Ordered.')).toHaveLength(2); // on screen and in the live region
    expect(onChange).not.toHaveBeenCalled();
    await user.keyboard(' ');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(expect.any(Array), expect.objectContaining({ from: 'draft', to: 'approved', index: 0, previous: ITEMS }));
  }, 15000);

  it('passes over a column canMove refuses', async () => {
    const user = userEvent.setup();
    render(<KanbanBoard columns={COLUMNS} defaultItems={ITEMS} canMove={(item, from, to) => to !== 'submitted'} />);
    cardOf('Card B').focus();
    await user.keyboard(' {ArrowRight}');
    expect(columnOf('Card B')).toBe('approved');
  });

  it('Escape puts the card back without onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<KanbanBoard columns={COLUMNS} defaultItems={ITEMS} onChange={onChange} />);
    cardOf('Card A').focus();
    await user.keyboard(' {ArrowRight}');
    await waitFor(() => expect(document.activeElement).toBe(cardOf('Card A')));
    await user.keyboard('{Escape}');
    expect(columnOf('Card A')).toBe('draft');
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('Move of Card A cancelled.')).toBeInTheDocument();
  });

  it('leaving the held card puts it back, so another card can be picked up', async () => {
    const user = userEvent.setup();
    render(
      <>
        <KanbanBoard columns={COLUMNS} defaultItems={ITEMS} cardMenu={false} />
        <button type="button">Elsewhere</button>
      </>
    );
    cardOf('Card A').focus();
    await user.keyboard(' {ArrowRight}');
    await waitFor(() => expect(document.activeElement).toBe(cardOf('Card A')));
    screen.getByRole('button', { name: 'Elsewhere' }).focus();
    await waitFor(() => expect(columnOf('Card A')).toBe('draft'));
    expect(cardOf('Card A')).not.toHaveAttribute('data-kanban-held');
    cardOf('Card B').focus();
    await user.keyboard(' ');
    expect(cardOf('Card B')).toHaveAttribute('data-kanban-held');
  });
});

describe('KanbanBoard actions menu', () => {
  it('moves a card to another column without dragging and gives the focus back to it', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onItemClick = vi.fn();
    render(<KanbanBoard columns={COLUMNS} defaultItems={ITEMS} onChange={onChange} onItemClick={onItemClick} />);
    await user.click(screen.getByRole('button', { name: 'Actions for Card A' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Approved' }));
    expect(columnOf('Card A')).toBe('approved');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(expect.any(Array), expect.objectContaining({ from: 'draft', to: 'approved' }));
    expect(onItemClick).not.toHaveBeenCalled();
    await waitFor(() => expect(document.activeElement).toBe(cardOf('Card A')));
  });

  it('a refused move keeps the card and shows the reason until closed', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<KanbanBoard columns={COLUMNS} defaultItems={ITEMS} onChange={onChange} canMove={(item, from, to) => (to === 'ordered' ? 'Approve it first' : true)} />);
    await user.click(screen.getByRole('button', { name: 'Actions for Card A' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Ordered' }));
    expect(columnOf('Card A')).toBe('draft');
    expect(onChange).not.toHaveBeenCalled();
    const text = 'Cannot move Card A to Ordered: Approve it first';
    expect(screen.getAllByText(text).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
  });

  it('moves up and down inside the column', async () => {
    const user = userEvent.setup();
    render(<KanbanBoard columns={COLUMNS} defaultItems={ITEMS} />);
    await user.click(screen.getByRole('button', { name: 'Actions for Card B' }));
    expect(await screen.findByRole('menuitem', { name: 'Move down' })).toHaveAttribute('aria-disabled', 'true');
    await user.click(screen.getByRole('menuitem', { name: 'Move up' }));
    const draft = screen.getByRole('list', { name: 'Draft' });
    expect(within(draft).getAllByRole('listitem').map((el) => el.dataset.kanbanCard)).toEqual(['b', 'a']);
  });

  it('is left out when disabled or cardMenu is false', () => {
    const { rerender } = render(<KanbanBoard columns={COLUMNS} defaultItems={ITEMS} disabled />);
    expect(screen.queryByRole('button', { name: /^Actions for/ })).toBeNull();
    rerender(<KanbanBoard columns={COLUMNS} defaultItems={ITEMS} cardMenu={false} />);
    expect(screen.queryByRole('button', { name: /^Actions for/ })).toBeNull();
  });
});

describe('KanbanBoard structure', () => {
  it('names columns with their count and limit, and lists the cards', () => {
    render(<KanbanBoard columns={COLUMNS} defaultItems={[...ITEMS, { key: 'd', column: 'ordered', title: 'Card D' }]} />);
    expect(screen.getByRole('region', { name: 'Draft, 2 cards' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Ordered, 2 cards, limit 1, over the limit' })).toBeInTheDocument();
    expect(within(screen.getByRole('list', { name: 'Draft' })).getAllByRole('listitem')).toHaveLength(2);
    const meter = screen.getByRole('meter', { name: 'Card limit' });
    expect(meter).toHaveAttribute('aria-valuetext', '2/1, over the limit');
    expect(cardOf('Card A')).toHaveAttribute('aria-roledescription', 'movable card');
    expect(cardOf('Card A')).toHaveAttribute('aria-describedby');
  });

  it('shows the empty text next to the add button', () => {
    render(<KanbanBoard columns={COLUMNS} defaultItems={ITEMS} onAddItem={() => {}} />);
    expect(screen.getAllByText('No items')).toHaveLength(2);
    expect(screen.getAllByRole('button', { name: 'Add card' })).toHaveLength(4);
  });

  it('writes the word for an overdue card, not only the red color', () => {
    render(<KanbanBoard columns={COLUMNS} defaultItems={[{ key: 'a', column: 'draft', title: 'Late', due: '2000-01-01' }]} />);
    expect(cardOf('Late')).toHaveTextContent('Overdue');
  });

  it('layout="list" stacks the columns', () => {
    const { container } = render(<KanbanBoard columns={COLUMNS} defaultItems={ITEMS} layout="list" />);
    expect(container.firstChild).toHaveAttribute('data-layout', 'list');
  });
});
