// English texts of Tree: enUS.Tree (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  empty: 'No data',
  noMatch: (search) => `Nothing matches "${search}"`,
  results: (n) => (n === 0 ? 'No results' : n === 1 ? '1 result' : `${n} results`),
  loading: 'Loading…',
  loadError: 'Could not load.',
  retry: 'Retry',
} satisfies NonNullable<LocalePack['Tree']>;
