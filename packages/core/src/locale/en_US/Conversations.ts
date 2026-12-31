// English texts of Conversations: enUS.Conversations (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  search: 'Search conversations',
  empty: 'No conversations yet',
  noMatch: 'No conversations found',
  noMatchFor: (query: string) => `No conversations found for "${query}"`,
  clearSearch: 'Clear search',
  results: (n: number) => (n === 1 ? '1 conversation' : `${n} conversations`),
  unread: (n: number) => (n === 1 ? '1 unread message' : `${n} unread messages`),
  pinned: 'Pinned',
  muted: 'Muted',
  online: 'Online',
  today: 'Today',
  yesterday: 'Yesterday',
  more: (title: string) => `More for ${title}`,
  delete: 'Delete',
  deleted: (title: string) => `"${title}" deleted`,
  undo: 'Undo',
  loading: 'Loading conversations',
  label: 'Conversations',
  loadError: 'Conversations could not be loaded',
  retry: 'Reload',
  lang: 'en',
} satisfies NonNullable<LocalePack['Conversations']>;
