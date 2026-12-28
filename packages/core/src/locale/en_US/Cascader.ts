// English texts of Cascader: enUS.Cascader (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  notFound: 'No matches',
  clear: 'Clear',
  level: (n: number) => `Level ${n}`,
  hasChildren: 'has sub-items',
  loading: (label: string) => `Loading ${label}…`,
  loadError: (label: string) => `Could not load ${label}.`,
  retry: 'Try again',
  empty: 'No items',
  results: (n: number) => (n === 1 ? '1 result' : `${n} results`),
  selected: (path: string) => `Selected: ${path}`,
  back: (level: string) => `Back to ${level}`,
} satisfies NonNullable<LocalePack['Cascader']>;
