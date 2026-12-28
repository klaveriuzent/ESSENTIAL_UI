// English texts of Tag: enUS.Tag (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default { close: 'Remove', remove: (tag: string) => `Remove ${tag}`, removed: (tag: string) => `${tag} removed` } satisfies NonNullable<LocalePack['Tag']>;
