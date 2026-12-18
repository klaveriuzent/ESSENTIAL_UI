// English texts of Pagination: enUS.Pagination (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  itemsPerPage: '/ page',
  pageSize: 'Items per page',
  jumpTo: 'Go to',
  prevPage: 'Previous page',
  nextPage: 'Next page',
  prev5: 'Previous 5 pages',
  next5: 'Next 5 pages',
  // variant="minimal"
  prevText: 'Previous',
  nextText: 'Next',
  pageOf: (current: number, count: number) => `Page ${current} of ${count}`,
  // accessible names of the <nav> and of the simple form's page field
  ariaLabel: 'Pagination',
  pageLabel: 'Page',
} satisfies NonNullable<LocalePack['Pagination']>;
