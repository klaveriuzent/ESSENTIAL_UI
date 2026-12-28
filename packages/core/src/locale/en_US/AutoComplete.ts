// English texts of AutoComplete: enUS.AutoComplete (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  notFound: 'No suggestions. You can still use what you typed',
  loading: 'Searching…',
  clear: 'Clear text',
  count: (count: number) => (count === 1 ? '1 suggestion' : `${count} suggestions`),
  error: 'Suggestions could not be loaded. Your text is kept.',
  retry: 'Try again',
} satisfies NonNullable<LocalePack['AutoComplete']>;
