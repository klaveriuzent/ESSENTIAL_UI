// English texts of SchemaForm: enUS.SchemaForm (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  submit: 'Submit',
  reset: 'Reset',
  yes: 'Yes',
  no: 'No',
  empty: '-',
  emptyLabel: 'Empty',
  upload: 'Attach file',
  signature: 'Signature',
  mustCheck: (label) => `${label} must be checked`,
  unknownType: (type) => `Unknown field type "${type}"`,
  submitFailed: 'Could not submit. Your entries are kept: try again.',
  retry: 'Try again',
  fieldsShown: (labels) => `New fields: ${labels}`,
  step: (current, total) => `Step ${current} of ${total}`,
  next: 'Next',
  back: 'Back',
  review: 'Check your entries',
  reviewHint: 'Check the entries below, then submit.',
  edit: 'Edit',
} satisfies NonNullable<LocalePack['SchemaForm']>;
