// English texts of CommentThread: enUS.CommentThread (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  placeholder: 'Write a comment… type @ to mention someone',
  replyPlaceholder: 'Write a reply…',
  send: 'Send',
  reply: 'Reply',
  cancel: 'Cancel',
  replies: (n) => (n === 1 ? '1 reply' : `${n} replies`),
  all: 'All',
  comments: 'Comments',
  activity: 'Activity',
  hint: 'Ctrl + Enter to send',
  empty: 'No comments yet. Start the conversation.',
  lang: 'en',
} satisfies NonNullable<LocalePack['CommentThread']>;
