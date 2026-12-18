// English texts of SmartFilter: enUS.SmartFilter (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  placeholder: 'Describe what you are looking for, e.g. "orders over 100m this month, pending"',
  understood: 'Understood as',
  search: 'Search',
  apply: 'Apply',
  examples: 'Try',
  nothing: 'No filters recognized; the text will be searched as typed.',
  reading: 'Reading…',
  parseError: 'The custom reading failed; showing the built-in one.',
  remove: 'Remove',
  ariaLabel: 'Smart filter',
  ops: {
    contains: 'contains',
    notContains: "doesn't contain",
    eq: '=',
    startsWith: 'starts with',
    ne: '≠',
    gt: '>',
    gte: '≥',
    lt: '<',
    lte: '≤',
    between: 'between',
    in: 'is',
    notIn: 'is not',
    on: 'on',
    before: 'before',
    after: 'after',
  },
} satisfies NonNullable<LocalePack['SmartFilter']>;
