// English texts of SelectionBar: enUS.SelectionBar (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  selected: (n: number) => `${n} selected`,
  selectedOf: (n: number, total: number) => `${n} of ${total} selected`,
  selectAll: (total: number) => `Select all ${total}`,
  clear: 'Clear',
  label: 'Actions for the selection',
} satisfies NonNullable<LocalePack['SelectionBar']>;
