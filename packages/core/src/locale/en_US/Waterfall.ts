// English texts of Waterfall: enUS.Waterfall (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  increase: 'Increase',
  decrease: 'Decrease',
  total: 'Total',
  runningTotal: 'Running total',
  summary: (from: string, to: string, change: string) => `From ${from} to ${to} (${change})`,
} satisfies NonNullable<LocalePack['Waterfall']>;
