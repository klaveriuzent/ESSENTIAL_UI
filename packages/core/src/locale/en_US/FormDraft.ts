// English texts of FormDraft: enUS.FormDraft (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  lang: 'en',
  found: 'You have an unsent draft of this form.',
  savedAgo: (when: string) => `Saved ${when}.`,
  restore: 'Continue draft',
  discard: 'Discard',
  saving: 'Saving draft...',
  saved: (time: string) => `Draft saved ${time}`,
  restored: 'Draft restored',
} satisfies NonNullable<LocalePack['FormDraft']>;
