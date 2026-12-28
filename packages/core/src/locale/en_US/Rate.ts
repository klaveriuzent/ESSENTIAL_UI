// English texts of Rate: enUS.Rate (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  // name when there is no aria-label / aria-labelledby / Form.Item label
  label: 'Rating',
  // screen reader value: the number already uses the locale's decimal separator
  valueText: (value: string, count: number) => `${value} of ${count} stars`,
  empty: 'Not rated',
  // tooltip on the chosen star when clicking it again clears the value
  clearHint: 'Click again to clear',
} satisfies NonNullable<LocalePack['Rate']>;
