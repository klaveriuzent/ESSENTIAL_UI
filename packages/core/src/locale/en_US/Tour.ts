// English texts of Tour: enUS.Tour (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  next: 'Next',
  previous: 'Previous',
  finish: 'Finish',
  close: 'Close',
  skip: 'Skip',
  label: 'Tour',
  counter: (i: number, n: number) => `Step ${i} of ${n}`,
} satisfies NonNullable<LocalePack['Tour']>;
