// English texts of Notification: enUS.Notification (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  close: 'Close',
  closeAll: 'Close all',
  region: 'Notifications',
  // read before the title by screen readers (the icon says it to everyone else)
  success: 'Success',
  info: 'Info',
  warning: 'Warning',
  error: 'Error',
} satisfies NonNullable<LocalePack['Notification']>;
