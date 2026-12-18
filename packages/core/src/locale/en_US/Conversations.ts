// English texts of Conversations: enUS.Conversations (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  search: 'Search conversations',
  empty: 'No conversations yet',
  noMatch: 'No conversations found',
  unread: (n: number) => (n === 1 ? '1 unread message' : `${n} unread messages`),
  pinned: 'Pinned',
  muted: 'Muted',
  online: 'Online',
  today: 'Today',
  yesterday: 'Yesterday',
  lang: 'en',
} satisfies NonNullable<LocalePack['Conversations']>;
