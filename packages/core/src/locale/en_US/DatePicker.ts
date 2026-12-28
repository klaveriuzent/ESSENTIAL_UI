// English texts of DatePicker: enUS.DatePicker (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  placeholder: 'Select date',
  today: 'Today',
  clear: 'Clear',
  prevYear: 'Previous year',
  prevMonth: 'Previous month',
  nextMonth: 'Next month',
  nextYear: 'Next year',
  months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  weekdays: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
  format: 'YYYY-MM-DD',
  formatHint: (format: string) => `Format: ${String(format).toLowerCase()}`,
  weekStart: 0,
  weekdaysLong: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  monthsLong: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  todayMark: 'today',
  selectedMark: 'selected',
  invalid: (text: string, suggestion?: string) => (suggestion ? `${text} does not exist. Did you mean ${suggestion}?` : `${text} is not a valid date.`),
  minDate: (date: string) => `Earliest date: ${date}.`,
  maxDate: (date: string) => `Latest date: ${date}.`,
  unavailable: (date: string) => `${date} cannot be picked.`,
  chooseView: 'Choose month and year',
  prevYears: 'Previous 12 years',
  nextYears: 'Next 12 years',
} satisfies NonNullable<LocalePack['DatePicker']>;
