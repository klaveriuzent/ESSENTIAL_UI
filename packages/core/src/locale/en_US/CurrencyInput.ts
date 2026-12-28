// English texts of CurrencyInput: enUS.CurrencyInput (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  min: (amount: string) => `At least ${amount}`,
  max: (amount: string) => `At most ${amount}`,
  unclear: (sample: string) => `Number format not recognized. Example: ${sample}`,
  negative: 'Negative amounts are not allowed',
  tooLong: (n: number) => `At most ${n} digits`,
} satisfies NonNullable<LocalePack['CurrencyInput']>;
