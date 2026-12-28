// English texts of Form: enUS.Form (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  field: 'This field',
  required: (name) => `${name} is required`,
  email: (name) => `${name} must be an email address, e.g. name@company.com`,
  url: (name) => `${name} must be a web address starting with https://, e.g. https://example.com`,
  number: (name) => `${name} must be a number, e.g. 1500`,
  len: (name, n, text) => `${name} must be exactly ${n}${text ? ' characters' : ''}`,
  min: (name, n, text) => `${name} must be at least ${n}${text ? ' characters' : ''}`,
  max: (name, n, text) => (text ? `${name} cannot be longer than ${n} characters` : `${name} cannot be more than ${n}`),
  pattern: (name) => `${name} is not in the expected format; check what you typed`,
  optional: 'optional', // after the label with requiredMark="optional"
  summary: (count) => (count === 1 ? '1 field needs fixing' : `${count} fields need fixing`),
  requiredHint: 'Fields marked * are required',
  resetDone: 'The form is back to its starting values.',
  undo: 'Undo',
  unsaved: 'Unsaved changes',
} satisfies NonNullable<LocalePack['Form']>;
