// English texts of Splitter: enUS.Splitter (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  resize: 'Resize panels',
  resizeBetween: (a: number, b: number) => `Resize panels ${a} and ${b}`,
  collapse: 'Collapse panel',
  expand: 'Expand panel',
  moveLeft: 'Move divider left',
  moveRight: 'Move divider right',
  moveUp: 'Move divider up',
  moveDown: 'Move divider down',
} satisfies NonNullable<LocalePack['Splitter']>;
