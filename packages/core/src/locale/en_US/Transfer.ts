// English texts of Transfer: enUS.Transfer (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  items: (n) => `${n} ${n === 1 ? 'item' : 'items'}`,
  selected: (n, total) => `${n} of ${total} selected`,
  hidden: (n) => `${n} hidden by search`,
  searchPlaceholder: 'Search',
  notFound: 'No items yet',
  noMatch: (query) => `Nothing matches "${query}"`,
  clearSearch: 'Clear search',
  selectAll: 'Select all',
  selectAllIn: (list) => `Select all in ${list}`,
  selectAllResults: (n, list) => `Select all ${n} results in ${list}`,
  moveRight: 'Move to the target list',
  moveLeft: 'Move to the source list',
  moveTo: (n, list) => (n ? `Move ${n} ${n === 1 ? 'item' : 'items'} to ${list}` : `Move to ${list}`),
  moveHint: 'Tick items first',
  moved: (n, list) => `${n} ${n === 1 ? 'item' : 'items'} moved to ${list}`,
  undo: 'Undo',
  dismiss: 'Close',
  remove: (title) => `Remove ${title}`,
  source: 'Available',
  target: 'Selected',
  range: (from, to, total) => `${from}–${to} of ${total}`,
  prevPage: 'Previous page',
  nextPage: 'Next page',
} satisfies NonNullable<LocalePack['Transfer']>;
