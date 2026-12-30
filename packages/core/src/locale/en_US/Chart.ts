// English texts of Chart: enUS.Chart (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  column: 'Column chart',
  bar: 'Bar chart',
  line: 'Line chart',
  area: 'Area chart',
  scatter: 'Scatter chart',
  dualAxes: 'Dual axes chart',
  sCurve: 'S-curve',
  waterfall: 'Waterfall chart',
  gantt: 'Gantt chart',
  total: 'Total',
  target: 'Target',
  error: 'The chart could not be loaded.',
  retry: 'Reload',
  allHidden: 'All series are hidden.',
  showAll: 'Show all series',
  showTable: 'Show table',
  hideTable: 'Hide table',
  summary: (high: string, low: string) => `Highest: ${high}. Lowest: ${low}.`,
} satisfies NonNullable<LocalePack['Chart']>;
