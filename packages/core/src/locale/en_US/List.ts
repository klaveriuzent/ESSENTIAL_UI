// English texts of List: enUS.List (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  emptyText: 'No data',
  noResultsText: 'No items match the search or filters',
  noResultsFor: (query: string) => `No items match “${query}”`,
  clearFilters: 'Clear filters',
  loadError: 'The items could not be loaded',
  retry: 'Reload',
  loadMore: 'Load more',
  allLoaded: 'All items are shown',
  loadedMore: (count: number) => (count === 1 ? '1 new item loaded' : `${count} new items loaded`),
  rangeTotal: (from: number, to: number, total: number) => `Items ${from}–${to} of ${total}`,
} satisfies NonNullable<LocalePack['List']>;
