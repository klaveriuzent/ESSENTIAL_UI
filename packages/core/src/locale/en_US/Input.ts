// English texts of Input: enUS.Input (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  clear: 'Clear',
  search: 'Search',
  searching: 'Searching…',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  error: 'Error',
  warning: 'Warning',
  count: (n: number, max?: number) => (max ? `${n} of ${max} characters` : `${n} ${n === 1 ? 'character' : 'characters'}`),
  remaining: (n: number) => (n <= 0 ? 'Character limit reached' : `${n} ${n === 1 ? 'character' : 'characters'} left`),
} satisfies NonNullable<LocalePack['Input']>;
