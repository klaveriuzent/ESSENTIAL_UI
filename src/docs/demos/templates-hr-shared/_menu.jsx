// HR app frame: the shared Shell from templates-shared with the HR menu, user and notifications.
import { Badge, CalendarDaysIcon, CalendarPlusIcon, ClockIcon, GaugeIcon, SettingsIcon, UsersIcon } from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { HR_SELF, LEAVES, NOW, pendingCount } from './_data.js';

/** The HR menu; `pending` is the number of leave requests waiting for a decision (the badge). */
export const hrMenu = (pending = pendingCount()) => [
  {
    type: 'group',
    label: 'Menu utama',
    children: [
      { key: 'hr-dashboard', label: 'Beranda', icon: <GaugeIcon /> },
      {
        key: 'leave',
        label: 'Cuti',
        icon: <CalendarDaysIcon />,
        children: [
          { key: 'leave-list', label: 'Persetujuan cuti', extra: pending > 0 ? <Badge count={pending} /> : null },
          { key: 'leave-new', label: 'Ajukan cuti', icon: <CalendarPlusIcon /> },
        ],
      },
      { key: 'attendance', label: 'Kehadiran', icon: <ClockIcon /> },
      { key: 'employees', label: 'Karyawan', icon: <UsersIcon /> },
    ],
  },
  {
    type: 'group',
    label: 'Lainnya',
    children: [{ key: 'settings', label: 'Pengaturan', icon: <SettingsIcon /> }],
  },
];

const FAJAR = LEAVES.find((l) => l.employee === 'Fajar Nugroho' && l.status === 'Menunggu');

/** The HR notifications; the first one counts the waiting requests. */
export const hrNotifications = (pending = pendingCount()) => [
  pending > 0
    ? { key: 1, type: 'warning', title: `${pending} pengajuan cuti menunggu keputusan Anda`, time: NOW - 15 * 6e4 }
    : { key: 1, type: 'success', title: 'Semua pengajuan cuti sudah diputuskan', time: NOW - 15 * 6e4, read: true },
  { key: 2, avatar: { name: 'Fajar Nugroho' }, title: `${FAJAR.employee} mengajukan cuti ${FAJAR.type.toLowerCase()} ${FAJAR.days} hari kerja`, time: FAJAR.submitted },
  { key: 3, type: 'info', title: 'Rekap kehadiran November siap diunduh', time: NOW - 27 * 36e5, read: true },
];

/** Menu and notifications with the sample data as it loads; pages that change the data pass `pending` to HrShell. */
export const HR_MENU = hrMenu();
export const HR_NOTIFICATIONS = hrNotifications();

/** The HR manager who decides leave requests for every department (list and dashboard pages). */
export const HR_MANAGER = { name: HR_SELF.name, description: HR_SELF.position };
/** The employee filling in the leave form. */
export const HR_EMPLOYEE = { name: 'Rina Kartika', description: 'Staf Akuntansi' };

/**
 * Shell with the HR app name, menu and notifications; other props (active, title, breadcrumb, user) pass through.
 * `pending`: the live number of waiting leave requests, so the menu badge and the notification follow the page's data.
 */
export function HrShell({ pending, ...props }) {
  const live = typeof pending === 'number';
  return <Shell app="Portal SDM" menu={live ? hrMenu(pending) : HR_MENU} user={HR_MANAGER} notifications={live ? hrNotifications(pending) : HR_NOTIFICATIONS} {...props} />;
}
