// English texts of Scatter: enUS.Scatter (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  morePoints: (count: number) => `+${count} more ${count === 1 ? 'point' : 'points'} here`,
} satisfies NonNullable<LocalePack['Scatter']>;
