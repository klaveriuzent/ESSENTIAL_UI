// English texts of InputNumber: enUS.InputNumber (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  increase: 'Increase',
  decrease: 'Decrease',
  max: (n: string) => `Maximum ${n}`,
  min: (n: string) => `Minimum ${n}`,
  clampedMax: (n: string) => `Changed to ${n} (the maximum)`,
  clampedMin: (n: string) => `Changed to ${n} (the minimum)`,
  invalid: 'Not a valid number; the last value is kept',
  pasteInvalid: 'The pasted text has no number',
} satisfies NonNullable<LocalePack['InputNumber']>;
