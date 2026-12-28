// English texts of Tiny: enUS.Tiny (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  roleDescription: 'tiny chart',
  up: 'up',
  down: 'down',
  flat: 'flat',
  trend: (direction: string, change: string, period: string, last: string) => `Trend ${direction}${change ? ` ${change}` : ''}${period ? ` over ${period}` : ''}, last ${last}`,
  lastValue: (last: string) => `Last value ${last}`,
  point: (n: number) => `Point ${n}`,
  value: 'Value',
  empty: 'No data yet',
} satisfies NonNullable<LocalePack['Tiny']>;
