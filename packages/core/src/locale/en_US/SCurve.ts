// English texts of SCurve: enUS.SCurve (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  plan: 'Plan',
  actual: 'Actual',
  today: 'Today',
  gap: 'Gap',
  ahead: (gap: string) => `Ahead by ${gap}`,
  behind: (gap: string) => `Behind by ${gap}`,
  onTrack: 'On track',
} satisfies NonNullable<LocalePack['SCurve']>;
