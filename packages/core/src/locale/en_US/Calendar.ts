// English texts of Calendar: enUS.Calendar (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  today: 'Today',
  month: 'Month',
  year: 'Year',
  view: 'View',
  prevMonth: 'Previous month',
  nextMonth: 'Next month',
  prevYear: 'Previous year',
  nextYear: 'Next year',
  months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  weekdaysNarrow: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
  weekdaysLong: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  weekStart: 0,
  more: (n: number) => `+${n} more`,
  events: (n: number) => `${n} ${n === 1 ? 'event' : 'events'}`,
  dayEvents: (date: string) => `Events on ${date}`,
  loading: 'Loading events…',
  noEvents: 'No events this month.',
} satisfies NonNullable<LocalePack['Calendar']>;
