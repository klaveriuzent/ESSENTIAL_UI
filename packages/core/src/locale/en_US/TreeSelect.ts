// English texts of TreeSelect: enUS.TreeSelect (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default { empty: 'No data', clear: 'Clear', remove: (label) => `Remove ${label}`, more: (n) => `+${n}` } satisfies NonNullable<LocalePack['TreeSelect']>;
