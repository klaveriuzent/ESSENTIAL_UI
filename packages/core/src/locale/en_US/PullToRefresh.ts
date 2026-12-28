// English texts of PullToRefresh: enUS.PullToRefresh (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  lang: 'en',
  pull: 'Pull to refresh',
  release: 'Release to refresh',
  refreshing: 'Refreshing…',
  done: 'Updated',
  refresh: 'Refresh',
  error: 'Could not refresh',
  retry: 'Try again',
  lastUpdated: (time: string) => `Last updated at ${time}`,
  staleSince: (time: string) => `The data shown is from ${time}.`,
} satisfies NonNullable<LocalePack['PullToRefresh']>;
