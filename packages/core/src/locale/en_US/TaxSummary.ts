// English texts of TaxSummary: enUS.TaxSummary (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  subtotal: 'Subtotal',
  discount: 'Discount',
  net: 'Price before VAT',
  dpp: 'Tax base',
  ppn: 'VAT',
  total: 'Total',
  pph: 'Withholding tax',
  payable: 'Amount payable',
  inWords: 'In words',
  label: 'Totals and taxes',
  inclusiveNote: 'Prices include VAT',
  deducted: 'minus',
  dppTitle: '',
  ppnTitle: 'Value added tax',
  pphTitle: 'Income tax withheld',
  discountClamped: 'Discount limited to the subtotal',
  invalidPph: (type: string) => `Unknown withholding type "${type}"; row skipped`,
  roundingNote: (mode: 'round' | 'floor' | 'ceil', precision: number) =>
    `${mode === 'floor' ? 'Rounded down' : mode === 'ceil' ? 'Rounded up' : 'Rounded'} to ${precision ? `${precision} decimal places` : 'whole units'}`,
} satisfies NonNullable<LocalePack['TaxSummary']>;
