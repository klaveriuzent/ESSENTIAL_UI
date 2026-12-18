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
} satisfies NonNullable<LocalePack['KanbanBoard']>;
