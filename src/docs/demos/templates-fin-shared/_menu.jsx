// Sidebar menu, user and notifications of the finance app, passed to the shared Shell frame.
import { Badge, ChartPieIcon, FileCheck2Icon, FilePlus2Icon, FileTextIcon, LandmarkIcon, ReceiptTextIcon, SettingsIcon, WalletIcon } from '@/components';
import { NOW } from '../templates-shared/_data.js';
import { INVOICES } from './_data.js';

export const FIN_APP = 'Portal Keuangan';

// counted from the sample data, so the texts match the lists they lead to
const TO_VERIFY = INVOICES.filter((r) => r.status === 'verify').length;
const OVERDUE = INVOICES.filter((r) => r.status !== 'paid' && r.due < NOW).length;

/** The finance staff's menu; pass the live number of invoices to verify when the page changes it. */
export const finMenu = (toVerify = TO_VERIFY) => [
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
          { key: 'ap-queue', label: 'Antrean pembayaran', extra: toVerify > 0 ? <Badge count={toVerify} label={`${toVerify} invoice perlu verifikasi`} title={`${toVerify} invoice perlu verifikasi`} /> : undefined },
          { key: 'ap-invoice', label: 'Invoice masuk', icon: <FileTextIcon /> },
        ],
      },
      {
        key: 'reimburse',
        label: 'Penggantian biaya',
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

export const FIN_MENU = finMenu();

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
        label: 'Penggantian biaya',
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
  { key: 1, type: 'warning', title: `${OVERDUE} invoice lewat jatuh tempo`, time: NOW - 35 * 6e4 },
  { key: 2, avatar: { name: 'Sari Dewi' }, title: 'Sari Dewi menyetujui klaim RB-2026-0318', time: NOW - 4 * 36e5 },
  { key: 3, type: 'info', title: 'Realisasi anggaran November sudah ditutup', time: NOW - 30 * 36e5, read: true },
];

/** What an employee is told about: only their own claims. */
export const EMPLOYEE_NOTIFICATIONS = [
  { key: 1, type: 'warning', title: 'Klaim RB-2026-0311 perlu revisi: foto struk buram', time: NOW - 2 * 864e5 },
  { key: 2, avatar: { name: 'Sari Dewi' }, title: 'Sari Dewi menyetujui klaim RB-2026-0318', time: NOW - 4 * 36e5 },
  { key: 3, type: 'success', title: 'Klaim RB-2026-0284 sudah ditransfer', time: NOW - 25 * 864e5, read: true },
];
