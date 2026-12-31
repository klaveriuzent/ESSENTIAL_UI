// English texts of DiffViewer: enUS.DiffViewer (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  before: 'Before',
  after: 'After',
  field: 'Field',
  noChanges: 'No changes',
  emptyValue: 'empty',
  empty: 'Nothing to compare',
  unchanged: (n) => `${n} unchanged ${n === 1 ? 'line' : 'lines'}`,
  unchangedFields: (n) => `${n} unchanged ${n === 1 ? 'field' : 'fields'}`,
  added: 'added',
  removed: 'removed',
  changed: 'changed',
  tooLarge: 'Too large to compare line by line: every old line is shown as removed and every new line as added. Compare it in smaller parts to see the exact changes.',
  prevChange: 'Previous change',
  nextChange: 'Next change',
  changeOf: (i, n) => `Change ${i} of ${n}`,
} satisfies NonNullable<LocalePack['DiffViewer']>;
