// English texts of NotificationCenter: enUS.NotificationCenter (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  title: 'Notifications',
  markAllRead: 'Mark all as read',
  all: 'All',
  unread: 'Unread',
  viewAll: 'View all notifications',
  empty: 'No notifications yet',
  emptyUnread: 'No unread notifications',
  today: 'Today',
  yesterday: 'Yesterday',
  week: 'Last 7 days',
  older: 'Older',
  newCount: (n: number) => `${n} new`,
  unreadCount: (n: number) => `${n} unread`,
  announce: (n: number) => (n === 1 ? '1 new notification' : `${n} new notifications`),
  markedAllRead: 'All marked as read',
  undo: 'Undo',
  loading: 'Loading notifications',
  error: "Couldn't load notifications",
  retry: 'Try again',
  lang: 'en',
} satisfies NonNullable<LocalePack['NotificationCenter']>;
