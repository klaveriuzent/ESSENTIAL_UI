// Sidebar menu, user and notifications of the common pages, on top of the shared frame (templates-shared/_shell.jsx).
import { Badge, BoxesIcon, ChartColumnIcon, GaugeIcon, HistoryIcon, InboxIcon, SettingsIcon, ShieldCheckIcon } from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { APPROVALS, HOUR, NOW } from './_data.js';

export const COMMON_APP = 'Portal Kantor';

/** The menu; pass the live number of waiting documents when the page changes it. */
export const commonMenu = (waiting = APPROVALS.length) => [
  {
    type: 'group',
    label: 'Menu utama',
    children: [
      { key: 'dashboard', label: 'Beranda', icon: <GaugeIcon /> },
      { key: 'approval-inbox', label: 'Persetujuan', icon: <InboxIcon />, extra: waiting > 0 ? <Badge count={waiting} label={`${waiting} dokumen menunggu persetujuan`} title={`${waiting} dokumen menunggu persetujuan`} /> : undefined },
      { key: 'report', label: 'Laporan pembelian', icon: <ChartColumnIcon /> },
    ],
  },
  {
    type: 'group',
    label: 'Master data',
    children: [{ key: 'master-items', label: 'Barang', icon: <BoxesIcon /> }],
  },
  {
    type: 'group',
    label: 'Administrasi',
    children: [
      { key: 'users', label: 'Pengguna & hak akses', icon: <ShieldCheckIcon /> },
      { key: 'audit-log', label: 'Riwayat aktivitas', icon: <HistoryIcon /> },
      { key: 'settings', label: 'Pengaturan', icon: <SettingsIcon /> },
    ],
  },
];

export const COMMON_MENU = commonMenu();

export const COMMON_USER = { name: 'Hana Puspita', description: 'Administrator Sistem' };

export const COMMON_NOTIFICATIONS = [
  { key: 1, type: 'warning', title: 'PO-2026-000781 lewat batas waktu persetujuan', time: NOW - 25 * 6e4 },
  { key: 2, avatar: { name: 'Galih Saputro' }, title: 'Galih Saputro mengubah harga Toner printer laser', time: NOW - 2 * HOUR },
  { key: 3, type: 'info', title: '2 undangan pengguna belum diterima', time: NOW - 20 * HOUR, read: true },
];

/** The shared frame with the app name, menu, user and notifications of the common pages; `waiting` is the live approval count. */
export function CommonShell({ waiting, ...props }) {
  return <Shell app={COMMON_APP} menu={waiting === undefined ? COMMON_MENU : commonMenu(waiting)} user={COMMON_USER} notifications={COMMON_NOTIFICATIONS} {...props} />;
}
