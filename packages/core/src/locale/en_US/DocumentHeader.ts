// English texts of DocumentHeader: enUS.DocumentHeader (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  back: 'Back',
  more: 'More actions',
  actions: 'Actions',
  confirmTitle: (action, number) => `${action}${number ? ` ${number}` : ''}?`,
  confirmContent: 'This cannot be undone.',
  confirmCancel: 'Go back',
} satisfies NonNullable<LocalePack['DocumentHeader']>;
