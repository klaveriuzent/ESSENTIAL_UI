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
} satisfies NonNullable<LocalePack['CommandPalette']>;
