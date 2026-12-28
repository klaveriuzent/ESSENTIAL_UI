// English texts of Timeline: enUS.Timeline (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  // read by screen readers after a green / red / pending event
  finished: 'Finished',
  failed: 'Failed',
  pending: 'In progress',
  // added to the list's name when the order is reversed
  newestFirst: 'Newest first',
  label: 'Timeline',
} satisfies NonNullable<LocalePack['Timeline']>;
