// English texts of Form: enUS.Form (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  field: 'This field',
  required: (name) => `${name} is required`,
  email: (name) => `${name} is not a valid email`,
  url: (name) => `${name} is not a valid URL`,
  number: (name) => `${name} must be a number`,
  len: (name, n, text) => `${name} must be exactly ${n}${text ? ' characters' : ''}`,
  min: (name, n, text) => `${name} must be at least ${n}${text ? ' characters' : ''}`,
  max: (name, n, text) => `${name} cannot be longer than ${n}${text ? ' characters' : ''}`,
  pattern: (name) => `${name} does not match the pattern`,
  optional: 'optional', // after the label with requiredMark="optional"
} satisfies NonNullable<LocalePack['Form']>;
