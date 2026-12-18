// English texts of Scheduler: enUS.Scheduler (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  today: 'Today',
  day: 'Day',
  week: 'Week',
  view: 'View',
  prevDay: 'Previous day',
  nextDay: 'Next day',
  prevWeek: 'Previous week',
  nextWeek: 'Next week',
  resource: 'Resource',
  free: 'free',
  busy: 'booked',
  events: (n: number) => `${n} ${n === 1 ? 'booking' : 'bookings'}`,
  noResources: 'No resources',
  status: {
    tentative: 'Tentative',
    pending: 'Pending',
    confirmed: 'Confirmed',
    cancelled: 'Cancelled',
  },
} satisfies NonNullable<LocalePack['Scheduler']>;
