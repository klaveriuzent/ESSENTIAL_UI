// English texts of Badge: enUS.Badge (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default { count: (n: string) => (/\+$/.test(n) ? `more than ${n.slice(0, -1)} new` : `${n} new`), dot: 'New items' } satisfies NonNullable<LocalePack['Badge']>;
