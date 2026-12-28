// English texts of Barcode: enUS.Barcode (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  label: 'Barcode',
  invalid: 'This text cannot be made into a barcode. Use letters, digits, spaces or common punctuation.',
  invalidChar: (char: string) => `The character "${char}" cannot be used. Use letters, digits, spaces or common punctuation.`,
  empty: 'No value for the barcode yet',
} satisfies NonNullable<LocalePack['Barcode']>;
