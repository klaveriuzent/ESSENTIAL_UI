// English texts of Funnel: enUS.Funnel (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  conversion: 'Conversion',
  ofFirst: 'Of first stage',
  stage: 'Stage',
  next: (percent: string) => `${percent} continue`,
  ariaLabel: 'Funnel chart',
} satisfies NonNullable<LocalePack['Funnel']>;
