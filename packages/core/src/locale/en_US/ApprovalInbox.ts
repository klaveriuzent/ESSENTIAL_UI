// English texts of ApprovalInbox: enUS.ApprovalInbox (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  tabs: { all: 'All', urgent: 'Urgent', delegated: 'Delegated' },
  search: 'Search number, title, requester',
  selectAll: 'Select all',
  selected: (n) => `${n} selected`,
  clear: 'Clear',
  approve: 'Approve',
  reject: 'Reject',
  approveOne: (number) => `Approve ${number}`,
  rejectOne: (number) => `Reject ${number}`,
  rejectTitle: (n) => (n === 1 ? 'Reject this document?' : `Reject ${n} documents?`),
  rejectDescription: 'The requesters get your reason.',
  urgent: 'Urgent',
  from: (name) => `from ${name}`,
  by: (name) => `by ${name}`,
  empty: 'Nothing waiting for your approval',
  emptySearch: 'No documents match the search',
  delegationTitle: 'You are out of office',
  delegationText: (to, until) => `New approvals go to ${to}${until ? ` until ${until}` : ''}.`,
  endDelegation: 'End delegation',
  list: 'Documents waiting for approval',
  sla: undefined, // texts for the time-left badges (SlaBadge locale); undefined = SlaBadge's own
  reasonModal: undefined, // texts inside the reject dialog (ReasonModal locale)
} satisfies NonNullable<LocalePack['ApprovalInbox']>;
