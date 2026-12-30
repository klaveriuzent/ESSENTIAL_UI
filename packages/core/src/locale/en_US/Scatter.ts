// English texts of Scatter: enUS.Scatter (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  morePoints: (count: number) => `+${count} more ${count === 1 ? 'point' : 'points'} here`,
  trend: (direction: 'up' | 'down' | 'none', x: string, y: string, fit: string) =>
    direction === 'none' ? `No clear trend between ${x} and ${y} (R² ${fit}).` : `${y} tends to ${direction === 'up' ? 'rise' : 'fall'} as ${x} rises (R² ${fit}).`,
} satisfies NonNullable<LocalePack['Scatter']>;
