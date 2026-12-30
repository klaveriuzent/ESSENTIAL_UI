// Sidebar menu, user and notifications of the warehouse app, handed to the shared Shell frame:
// <Shell app={WH_APP} menu={WH_MENU} user={WH_USER} notifications={WH_NOTIFICATIONS} ...>
import { ArrowLeftRightIcon, Badge, BoxesIcon, ClipboardCheckIcon, GaugeIcon, PackagePlusIcon, SettingsIcon } from '@/components';
import { BELOW_MIN_COUNT, NOW } from './_data.js';

// counted from the stock data, so the badge, the notification and the stock page always agree
const BELOW_MIN_TEXT = `${BELOW_MIN_COUNT} barang rendah atau habis`;

export const WH_APP = 'Portal Gudang';

export const WH_MENU = [
  {
    type: 'group',
    label: 'Gudang',
    children: [
      { key: 'wh-dashboard', label: 'Beranda', icon: <GaugeIcon /> },
      { key: 'wh-stock', label: 'Stok barang', icon: <BoxesIcon />, extra: <Badge count={BELOW_MIN_COUNT} title={BELOW_MIN_TEXT} label={BELOW_MIN_TEXT} /> },
      { key: 'wh-opname', label: 'Stok opname', icon: <ClipboardCheckIcon /> },
      { key: 'wh-transfer', label: 'Transfer gudang', icon: <ArrowLeftRightIcon /> },
      { key: 'wh-receipt', label: 'Penerimaan barang', icon: <PackagePlusIcon /> },
    ],
  },
  {
    type: 'group',
    label: 'Lainnya',
    children: [{ key: 'wh-settings', label: 'Pengaturan', icon: <SettingsIcon /> }],
  },
];

export const WH_USER = { name: 'Dimas Wicaksono', description: 'Kepala Gudang Pusat' };

export const WH_NOTIFICATIONS = [
  { key: 1, type: 'warning', title: `${BELOW_MIN_TEXT}, perlu dipesan ulang`, time: NOW - 35 * 6e4 },
  { key: 2, avatar: { name: 'Lina Marlina' }, title: 'Lina Marlina menerima TRF-2026-0085 di Gudang Cabang Jakarta', time: NOW - 4 * 36e5 },
  { key: 3, type: 'info', title: 'Jadwal stok opname Rak C: 5 Des 2026', time: NOW - 28 * 36e5, read: true },
];

/** Letterhead of printed warehouse documents (delivery note, count sheet). */
export const WH_COMPANY = {
  name: 'PT Contoh Sejahtera',
  address: 'Jl. Industri Raya No. 12, Bekasi 17530',
  contact: 'Telp. (021) 555 0123 · gudang@contoh.example',
  logo: (
    <svg viewBox="0 0 48 48" className="size-12 shrink-0" aria-hidden="true">
      <rect width="48" height="48" rx="10" fill="#1e3a8a" />
      <path d="M12 20 24 13l12 7v15H12Z" fill="#93c5fd" />
      <path d="M19 35v-8h10v8" fill="#1e3a8a" />
    </svg>
  ),
};
