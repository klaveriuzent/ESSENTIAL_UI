// English texts of PrintLayout: enUS.PrintLayout (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  print: 'Print',
  pageText: (page, pages) => ['Page ', page, ' of ', pages],
  hint: 'Prints this document only, on its own pages.',
  signedBy: 'Name',
  date: 'Date',
  noItems: 'No items',
  logo: 'Company logo',
  notDated: 'to be filled in',
  preview: 'Document preview',
} satisfies NonNullable<LocalePack['PrintLayout']>;
