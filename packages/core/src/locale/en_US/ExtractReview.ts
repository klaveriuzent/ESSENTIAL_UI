// English texts of ExtractReview: enUS.ExtractReview (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  title: 'Extracted fields',
  document: 'Document',
  reviewed: (done, total) => `${done} of ${total} reviewed`,
  acceptAbove: (n, pct) => `Accept ${n} at ${pct}% or more`,
  accept: 'Accept',
  edit: 'Edit',
  reject: 'Reject',
  undo: 'Undo',
  save: 'Save',
  cancel: 'Cancel',
  submit: (n) => `Use ${n} ${n === 1 ? 'field' : 'fields'}`,
  status: { accepted: 'Accepted', edited: 'Edited', rejected: 'Rejected', pending: 'To review' },
  level: { high: 'high confidence', medium: 'medium confidence', low: 'low confidence' },
  was: 'was',
  empty: 'empty',
  noSource: 'No source marked',
} satisfies NonNullable<LocalePack['ExtractReview']>;
