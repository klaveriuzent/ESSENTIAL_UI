// English texts of Gantt: enUS.Gantt (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  task: 'Task',
  day: 'Day',
  week: 'Week',
  month: 'Month',
  today: 'Today',
  start: 'Start',
  end: 'End',
  duration: (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`,
  progress: 'Progress',
  milestone: 'Milestone',
  after: 'After',
  zoom: 'Zoom',
  expand: 'Expand',
  collapse: 'Collapse',
} satisfies NonNullable<LocalePack['Gantt']>;
