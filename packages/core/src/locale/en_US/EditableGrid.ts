// English texts of EditableGrid: enUS.EditableGrid (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  addRow: 'Add row',
  deleteRow: 'Delete row',
  undo: 'Undo',
  redo: 'Redo',
  rowNumber: '#',
  total: 'Total',
  errors: (n) => `${n} ${n === 1 ? 'problem' : 'problems'}`,
  noErrors: 'No problems',
  required: 'Required',
  number: 'Enter a number',
  date: 'Enter a date (dd/mm/yyyy)',
  option: 'Pick one of the options',
  min: (v) => `At least ${v}`,
  max: (v) => `At most ${v}`,
  cellLabel: (row, column) => `Row ${row}, ${column}`,
  edited: 'edited',
  newRow: 'new row',
  hint: 'Enter or F2 to edit, Ctrl+C / Ctrl+V to copy and paste (also from a spreadsheet), Ctrl+D to fill down, Ctrl+Z to undo',
} satisfies NonNullable<LocalePack['EditableGrid']>;
