// English texts of TimePicker: enUS.TimePicker (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  placeholder: 'Select time',
  startPlaceholder: 'Start time',
  endPlaceholder: 'End time',
  selectTime: 'Select time',
  hour: 'Hour',
  minute: 'Min',
  second: 'Sec',
  period: 'AM/PM',
  am: 'AM',
  pm: 'PM',
  now: 'Now',
  ok: 'OK',
  clear: 'Clear',
  /** Between hours and minutes in the field: ':' or '.' (both can be typed; values keep ':') */
  separator: ':',
  invalid: (text: string) => `${text} is not a valid time. Example: 08:30.`,
  minTime: (time: string) => `Earliest time: ${time}.`,
  maxTime: (time: string) => `Latest time: ${time}.`,
  unavailable: (time: string) => `${time} cannot be picked.`,
} satisfies NonNullable<LocalePack['TimePicker']>;
