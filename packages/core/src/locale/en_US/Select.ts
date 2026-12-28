// English texts of Select: enUS.Select (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  notFound: 'No data',
  noMatch: (search: string) => `Nothing matches "${search}"`,
  clear: 'Clear selection',
  remove: (label: string) => `Remove ${label}`,
  loading: 'Loading…',
  loadFailed: 'Could not load the options.',
  retry: 'Try again',
  results: (n: number) => (n === 1 ? '1 result' : `${n} results`),
  added: (label: string) => `${label} added`,
  removed: (label: string) => `${label} removed`,
  cleared: 'Selection cleared',
  undoHint: 'Press Ctrl+Z to undo.',
  restored: 'Selection restored',
  more: (n: number) => `+${n}`,
  moreLabel: (n: number, labels: string) => `${n} more: ${labels}`,
} satisfies NonNullable<LocalePack['Select']>;
