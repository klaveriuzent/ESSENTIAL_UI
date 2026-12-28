// English texts of Steps: enUS.Steps (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  // bar type: the caption above each title
  stepLabel: (n: number) => `Step ${n}`,
  // read after each step's title by screen readers
  finish: 'Finished',
  process: 'In progress',
  wait: 'Not started',
  error: 'Failed',
} satisfies NonNullable<LocalePack['Steps']>;
