// English texts of ApprovalFlow: enUS.ApprovalFlow (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  approved: 'Approved',
  rejected: 'Rejected',
  revision: 'Revision requested',
  pending: 'Waiting for approval',
  waiting: 'Not their turn yet',
  skipped: 'Skipped',
  stopped: 'Stopped',
  all: 'All must approve',
  any: 'One approval is enough',
  position: (n, total) => `Step ${n} of ${total}`,
  onBehalfOf: (name) => `on behalf of ${name}`,
  waitingFor: (d) => `waiting ${d}`,
  units: { d: 'd', h: 'h', m: 'm', s: 's' },
  empty: 'No approval flow for this document yet',
  emptyHint: 'The approvers show up once the document is submitted.',
  lang: 'en',
} satisfies NonNullable<LocalePack['ApprovalFlow']>;
