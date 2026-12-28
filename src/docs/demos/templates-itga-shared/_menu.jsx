// Sidebar menu, user and notifications of the IT & GA app, on top of the shared frame (templates-shared/_shell.jsx).
import { Badge, CalendarDaysIcon, GaugeIcon, HeadsetIcon, LaptopIcon, SettingsIcon, TicketIcon } from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { NEW_TICKETS, NOW, OVERDUE_TICKET, PRIORITIES, TICKET_HASH } from './_data.js';

const MIN = 6e4;

/** The IT & GA menu; the badge on "Semua tiket" counts the new tickets (pass the live count when the page changes them). */
export const itgaMenu = (newTickets = NEW_TICKETS) => [
  {
    type: 'group',
    label: 'Layanan IT',
    children: [
      { key: 'dashboard', label: 'Ringkasan', icon: <GaugeIcon /> },
      {
        key: 'tickets',
        label: 'Tiket helpdesk',
        icon: <HeadsetIcon />,
        children: [
          { key: 'ticket-list', label: 'Semua tiket', extra: newTickets > 0 ? <Badge count={newTickets} label={`${newTickets} tiket baru`} title={`${newTickets} tiket baru`} /> : undefined },
          // "assigned to me", not "my tickets": an employee's own reported tickets would be a different list
          { key: 'ticket-mine', label: 'Ditugaskan ke saya', icon: <TicketIcon /> },
        ],
      },
      { key: 'assets', label: 'Aset IT', icon: <LaptopIcon /> },
    ],
  },
  {
    type: 'group',
    label: 'General Affairs',
    children: [{ key: 'booking', label: 'Booking ruang & alat', icon: <CalendarDaysIcon /> }],
  },
  {
    type: 'group',
    label: 'Lainnya',
    children: [{ key: 'settings', label: 'Pengaturan', icon: <SettingsIcon /> }],
  },
];

export const ITGA_MENU = itgaMenu();

export const ITGA_USER = { name: 'Dimas Prakoso', description: 'IT Support · Kantor Pusat' };

// Taken from the sample data, so the ticket, its priority and its requester match the list and the detail page.
// `href` opens the ticket (the ticket list page follows #tiket/<number>).
export const ITGA_NOTIFICATIONS = [
  ...(OVERDUE_TICKET
    ? [
        {
          key: 1,
          type: 'error',
          title: `${OVERDUE_TICKET.number} (${OVERDUE_TICKET.priority}) lewat batas waktu ${PRIORITIES[OVERDUE_TICKET.priority].hours} jam`,
          time: OVERDUE_TICKET.deadline,
          href: TICKET_HASH + OVERDUE_TICKET.number,
        },
      ]
    : []),
  { key: 2, avatar: { name: 'Sari Dewi' }, title: 'Sari Dewi membalas tiket TK-2612-0507', time: NOW - 70 * MIN, href: `${TICKET_HASH}TK-2612-0507` },
  { key: 3, type: 'info', title: 'Ruang Rapat Besar dipesan untuk Town hall Desember', time: NOW - 20 * 36e5, read: true },
];

/** Opens the ticket of a notification (used when the frame passes clicks on notifications on). */
export const openNotification = (item) => {
  if (item?.href && typeof window !== 'undefined') window.location.hash = item.href;
};

/**
 * The shared frame with the IT & GA app name, menu, user and notifications.
 * @param {number} newTickets  count for the "Semua tiket" badge (default: from the sample data)
 */
export function ItgaShell({ newTickets, ...props }) {
  return <Shell app="Service Desk" menu={itgaMenu(newTickets)} user={ITGA_USER} notifications={ITGA_NOTIFICATIONS} onNotificationClick={openNotification} {...props} />;
}
