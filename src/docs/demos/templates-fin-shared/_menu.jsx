// Sidebar menu, user and notifications of the finance app, passed to the shared Shell frame.
import { Badge, ChartPieIcon, FileCheck2Icon, FilePlus2Icon, FileTextIcon, LandmarkIcon, ReceiptTextIcon, SettingsIcon, WalletIcon } from '@/components';
import { NOW } from '../templates-shared/_data.js';

export const FIN_APP = 'Finance Portal';

export const FIN_MENU = [
  {
    type: 'group',
    label: 'Menu utama',
    children: [
      { key: 'budget', label: 'Anggaran', icon: <ChartPieIcon /> },
      {
        key: 'ap',
        label: 'Hutang usaha',
        icon: <LandmarkIcon />,
        children: [
          { key: 'ap-queue', label: 'Antrean pembayaran', extra: <Badge count={7} /> },
          { key: 'ap-invoice', label: 'Invoice masuk', icon: <FileTextIcon /> },
        ],
      },
      {
        key: 'reimburse',
        label: 'Reimbursement',
        icon: <ReceiptTextIcon />,
        children: [
          { key: 'reimburse-new', label: 'Ajukan klaim', icon: <FilePlus2Icon /> },
          { key: 'reimburse-list', label: 'Klaim saya', icon: <FileCheck2Icon /> },
        ],
      },
    ],
  },
  {
    type: 'group',
    label: 'Lainnya',
    children: [
      { key: 'cash', label: 'Kas & bank', icon: <WalletIcon /> },
      { key: 'settings', label: 'Pengaturan', icon: <SettingsIcon /> },
    ],
  },
];

/**
 * Menu of an employee who only files claims: each role sees only the pages it may open
 * (FIN_MENU above is the finance staff's menu).
 */
export const EMPLOYEE_MENU = [
  {
    type: 'group',
    label: 'Menu utama',
    children: [
      {
        key: 'reimburse',
        label: 'Reimbursement',
        icon: <ReceiptTextIcon />,
        children: [
          { key: 'reimburse-new', label: 'Ajukan klaim', icon: <FilePlus2Icon /> },
          { key: 'reimburse-list', label: 'Klaim saya', icon: <FileCheck2Icon /> },
        ],
      },
    ],
  },
  {
    type: 'group',
    label: 'Lainnya',
    children: [{ key: 'settings', label: 'Pengaturan', icon: <SettingsIcon /> }],
  },
];

/** Finance staff (payables, budget) and an employee filing a claim. */
export const FIN_USER = { name: 'Lestari Wulandari', description: 'Staf Keuangan' };
export const EMPLOYEE = { name: 'Andi Pratama', description: 'Penjualan · Cabang Jakarta' };

export const FIN_NOTIFICATIONS = [
  { key: 1, type: 'warning', title: '3 invoice lewat jatuh tempo', time: NOW - 35 * 6e4 },
  { key: 2, avatar: { name: 'Sari Dewi' }, title: 'Sari Dewi menyetujui klaim RB-2026-0318', time: NOW - 4 * 36e5 },
  { key: 3, type: 'info', title: 'Realisasi anggaran November sudah ditutup', time: NOW - 30 * 36e5, read: true },
];

/** What an employee is told about: only their own claims. */
export const EMPLOYEE_NOTIFICATIONS = [
  { key: 1, type: 'warning', title: 'Klaim RB-2026-0311 perlu revisi: foto struk buram', time: NOW - 2 * 864e5 },
  { key: 2, avatar: { name: 'Sari Dewi' }, title: 'Sari Dewi menyetujui klaim RB-2026-0318', time: NOW - 4 * 36e5 },
  { key: 3, type: 'success', title: 'Klaim RB-2026-0284 sudah ditransfer', time: NOW - 25 * 864e5, read: true },
];
