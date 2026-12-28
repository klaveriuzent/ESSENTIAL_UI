// English texts of Tabs: enUS.Tabs (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  close: (label) => `Close ${label}`,
  tab: 'tab',
  add: 'Add tab',
  scrollBack: 'Show earlier tabs',
  scrollForward: 'Show more tabs',
  error: 'Has errors',
  dirty: 'Unsaved changes',
} satisfies NonNullable<LocalePack['Tabs']>;
