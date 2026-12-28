// English texts of QRCode: enUS.QRCode (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  label: 'QR code',
  expired: 'QR code expired',
  refresh: 'Refresh',
  scanned: 'Scanned',
  loading: 'Loading',
  tooLong: 'Text too long for a QR code',
  expiresIn: (time: string) => `Valid for ${time}`,
  expiring: 'QR code expires soon',
  extend: 'Extend',
} satisfies NonNullable<LocalePack['QRCode']>;
