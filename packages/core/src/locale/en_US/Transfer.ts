// English texts of Transfer: enUS.Transfer (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  items: (n) => `${n} ${n === 1 ? 'item' : 'items'}`,
  selected: (n, total) => `${n}/${total} ${total === 1 ? 'item' : 'items'}`,
  searchPlaceholder: 'Search',
  notFound: 'No data',
  selectAll: 'Select all',
  moveRight: 'Move to the right',
  moveLeft: 'Move to the left',
  remove: (title) => `Remove ${title}`,
} satisfies NonNullable<LocalePack['Transfer']>;
