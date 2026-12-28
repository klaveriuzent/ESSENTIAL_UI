// English texts of Badge: enUS.Badge (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default { count: (n: string) => `${n} new`, dot: 'New items' } satisfies NonNullable<LocalePack['Badge']>;
