// English texts of Avatar: enUS.Avatar (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default { more: (n: number) => (n === 1 ? '1 more person' : `${n} more people`) } satisfies NonNullable<LocalePack['Avatar']>;
