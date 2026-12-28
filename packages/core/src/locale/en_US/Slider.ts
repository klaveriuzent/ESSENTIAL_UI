// English texts of Slider: enUS.Slider (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default { start: 'Minimum', end: 'Maximum', startOf: (label: string) => `${label} (min)`, endOf: (label: string) => `${label} (max)` } satisfies NonNullable<LocalePack['Slider']>;
