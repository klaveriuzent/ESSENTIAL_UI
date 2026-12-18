// English texts of NotificationCenter: enUS.NotificationCenter (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  title: 'Notifications',
  markAllRead: 'Mark all as read',
  all: 'All',
  unread: 'Unread',
  viewAll: 'View all notifications',
  empty: "You're all caught up",
  emptyUnread: 'No unread notifications',
  today: 'Today',
  yesterday: 'Yesterday',
  week: 'Earlier this week',
  older: 'Older',
  newCount: (n: number) => `${n} new`,
  lang: 'en',
} satisfies NonNullable<LocalePack['NotificationCenter']>;
