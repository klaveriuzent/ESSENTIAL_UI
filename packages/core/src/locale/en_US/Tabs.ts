// English texts of Tabs: enUS.Tabs (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default { close: (label) => `Close ${label}`, tab: 'tab', add: 'Add tab' } satisfies NonNullable<LocalePack['Tabs']>;
