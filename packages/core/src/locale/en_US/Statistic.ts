// English texts of Statistic: enUS.Statistic (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  up: 'up',
  down: 'down',
  flat: 'no change',
  better: 'better',
  worse: 'worse',
  loading: 'Loading',
  empty: 'No data',
  error: 'Could not load',
  asOf: 'As of',
  finished: 'Time is up',
  timeLeft: (d: number, h: number, m: number, s: number) =>
    (
      [
        [d, 'day'],
        [h, 'hour'],
        [m, 'minute'],
        [s, 'second'],
      ] as const
    )
      .filter(([n]) => n > 0)
      .map(([n, unit]) => `${n} ${unit}${n === 1 ? '' : 's'}`)
      .join(' ') || '0 seconds',
} satisfies NonNullable<LocalePack['Statistic']>;
