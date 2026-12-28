// English texts of Alert: enUS.Alert (../en_US.ts). Import this file alone to bundle only these texts.
// success / info / warning / error: hidden prefix read before the message, so the type is not told by color alone.
import type { LocalePack } from '../id_ID.ts';

export default { close: 'Close message', success: 'Success:', info: 'Info:', warning: 'Warning:', error: 'Error:' } satisfies NonNullable<LocalePack['Alert']>;
