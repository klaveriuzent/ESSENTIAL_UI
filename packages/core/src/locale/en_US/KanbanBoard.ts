// English texts of KanbanBoard: enUS.KanbanBoard (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  empty: 'No items',
  addCard: 'Add card',
  collapseColumn: 'Fold column',
  expandColumn: 'Unfold column',
  collapseLane: 'Fold lane',
  expandLane: 'Unfold lane',
  grabbed: (title, column) => `${title} picked up in ${column}. Use the arrow keys to move it, Space to drop, Escape to cancel.`,
  moved: (title, column, position) => `${title} moved to ${column}, position ${position}.`,
  dropped: (title, column) => `${title} dropped in ${column}.`,
  cancelled: (title) => `Move of ${title} cancelled.`,
  dragStarted: (title, column) => `${title} picked up in ${column}.`,
  refused: (title, column, reason) => (reason ? `Cannot move ${title} to ${column}: ${reason}` : `Cannot move ${title} to ${column}.`),
  dismiss: 'Close',
  cardRole: 'movable card',
  cardHint: 'Space picks the card up, the arrow keys move it, Space drops it. The actions button moves it without dragging.',
  cardActions: (title) => `Actions for ${title}`,
  moveTo: 'Move to',
  moveToLane: 'Move to lane',
  moveUp: 'Move up',
  moveDown: 'Move down',
  columnLabel: (title, count, limit) => `${title}, ${count} ${count === 1 ? 'card' : 'cards'}${limit !== undefined ? `, limit ${limit}` : ''}`,
  overLimit: 'over the limit',
  wipLabel: 'Card limit',
  overdue: 'Overdue',
} satisfies NonNullable<LocalePack['KanbanBoard']>;
