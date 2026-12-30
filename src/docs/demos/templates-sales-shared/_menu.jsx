// Sales app frame: the shared Shell with the sales menu, user and notifications, in Indonesian (idID).
// Copy it once into your app and give each page its menu key, title and breadcrumb.
import { Badge, ChartColumnIcon, ConfigProvider, FilePlus2Icon, FileTextIcon, GaugeIcon, SettingsIcon, SquareKanbanIcon, UsersIcon, idID } from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { NOW } from '../templates-shared/_data.js';
import { lateCount } from './_data.js';

/** The sales menu; `late` is the number of open deals past their expected close date (the Pipeline badge). */
export const salesMenu = (late = lateCount()) => [
  {
    type: 'group',
    label: 'Menu utama',
    children: [
      { key: 'dashboard', label: 'Beranda', icon: <GaugeIcon /> },
      {
        key: 'pipeline',
        label: 'Pipeline',
        icon: <SquareKanbanIcon />,
        extra: late > 0 ? <Badge count={late} color="warning" title={`${late} deal terlambat`} label={`${late} deal terlambat`} /> : null,
      },
      {
        key: 'quotation',
        label: 'Penawaran',
        icon: <FileTextIcon />,
        children: [
          { key: 'quotation-list', label: 'Daftar penawaran' },
          { key: 'quotation-new', label: 'Buat penawaran', icon: <FilePlus2Icon /> },
        ],
      },
      { key: 'customers', label: 'Pelanggan', icon: <UsersIcon /> },
    ],
  },
  {
    type: 'group',
    label: 'Lainnya',
    children: [
      { key: 'reports', label: 'Laporan', icon: <ChartColumnIcon /> },
      { key: 'settings', label: 'Pengaturan', icon: <SettingsIcon /> },
    ],
  },
];

export const SALES_USER = { name: 'Dimas Saputra', description: 'Account Manager · Kantor Pusat' };

/** The sales notifications; the first one counts the late deals. */
export const salesNotifications = (late = lateCount()) => [
  late > 0
    ? { key: 1, type: 'warning', title: `${late} deal melewati perkiraan tanggal tutup`, time: NOW - 35 * 6e4 }
    : { key: 1, type: 'success', title: 'Tidak ada deal yang melewati perkiraan tanggal tutup', time: NOW - 35 * 6e4, read: true },
  { key: 2, avatar: { name: 'Hendra Wijaya' }, title: 'Hendra Wijaya menyetujui diskon QUO-2026-0086', time: NOW - 4 * 36e5 },
  { key: 3, type: 'info', title: 'Laporan penjualan November siap', time: NOW - 30 * 36e5, read: true },
];

/** Menu and notifications with the sample data as it loads; pages that change the deals pass `late` to SalesShell. */
export const SALES_MENU = salesMenu();
export const SALES_NOTIFICATIONS = salesNotifications();

/**
 * Shell with the sales defaults; pass active, title and breadcrumb like the other templates.
 * `late`: the live number of late deals, so the menu badge and the notification follow the page's data.
 */
export function SalesShell({ late, ...props }) {
  const live = typeof late === 'number';
  return (
    <ConfigProvider locale={idID}>
      <Shell app="Portal Penjualan" menu={live ? salesMenu(late) : SALES_MENU} user={SALES_USER} notifications={live ? salesNotifications(late) : SALES_NOTIFICATIONS} {...props} />
    </ConfigProvider>
  );
}
