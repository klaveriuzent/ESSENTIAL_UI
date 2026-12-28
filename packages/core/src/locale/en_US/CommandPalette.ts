// English texts of CommandPalette: enUS.CommandPalette (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  placeholder: 'Type a command or search...',
  label: 'Command palette',
  emptyText: 'No results',
  searching: 'Searching...',
  navigate: 'to move',
  choose: 'to open',
  close: 'to close',
  results: (n: number) => `${n} ${n === 1 ? 'result' : 'results'}`,
  searchLabel: 'Search commands',
  listLabel: 'Results',
  noResultsHint: (query: string) => `Nothing matches "${query}". Try other words.`,
  clear: 'Clear search',
  searchError: 'Could not load results from the server.',
  retry: 'Try again',
  recent: 'Recently used',
  trigger: 'Search commands',
} satisfies NonNullable<LocalePack['CommandPalette']>;
