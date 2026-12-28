// English texts of TreeSelect: enUS.TreeSelect (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  empty: 'No data',
  clear: 'Clear',
  remove: (label) => `Remove ${label}`,
  more: (n) => `+${n}`,
  moreLabel: (n, labels) => `${n} more: ${labels}. Show all`,
  removed: (label) => `${label} removed`,
  cleared: 'Selection cleared',
  results: (n) => (n === 0 ? 'No results' : n === 1 ? '1 result' : `${n} results`),
  loading: 'Loading…',
  error: 'The data could not be loaded.',
  retry: 'Retry',
} satisfies NonNullable<LocalePack['TreeSelect']>;
