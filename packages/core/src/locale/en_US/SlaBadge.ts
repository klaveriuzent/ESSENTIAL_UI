// English texts of SlaBadge: enUS.SlaBadge (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  left: (d) => `${d} left`,
  near: (d) => `Almost due, ${d} left`,
  overdue: (d) => `Overdue ${d}`,
  doneEarly: (d) => `Done ${d} early`,
  doneOnTime: 'Done on time',
  doneLate: (d) => `Done ${d} late`,
  due: 'Due',
  units: { d: 'd', h: 'h', m: 'm', s: 's' },
  words: { d: ['day', 'days'], h: ['hour', 'hours'], m: ['minute', 'minutes'], s: ['second', 'seconds'] },
  lang: 'en',
} satisfies NonNullable<LocalePack['SlaBadge']>;
