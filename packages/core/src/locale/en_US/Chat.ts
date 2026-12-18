// English texts of Chat: enUS.Chat (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  placeholder: 'Type a message…',
  send: 'Send',
  attach: 'Attach files',
  removeFile: 'Remove file',
  reply: 'Reply',
  replyingTo: (name: string) => `Replying to ${name}`,
  cancelReply: 'Cancel reply',
  you: 'You',
  attachment: 'Attachment',
  today: 'Today',
  yesterday: 'Yesterday',
  unread: 'Unread messages',
  newMessages: (n: number) => (n === 1 ? '1 new message' : `${n} new messages`),
  loadMore: 'Load earlier messages',
  typing: (names: string[]) =>
    names.length === 1 ? `${names[0]} is typing…` : names.length === 2 ? `${names[0]} and ${names[1]} are typing…` : `${names.length} people are typing…`,
  sending: 'Sending',
  sent: 'Sent',
  delivered: 'Delivered',
  read: 'Read',
  failed: 'Not sent',
  retry: 'Retry',
  empty: 'No messages yet. Say hello.',
  lang: 'en',
} satisfies NonNullable<LocalePack['Chat']>;
