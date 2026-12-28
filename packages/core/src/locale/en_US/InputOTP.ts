// English texts of InputOTP: enUS.InputOTP (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  digit: (i, n) => `Character ${i} of ${n}`,
  numericDigit: (i, n) => `Digit ${i} of ${n}`,
  error: 'Error',
  warning: 'Warning',
} satisfies NonNullable<LocalePack['InputOTP']>;
