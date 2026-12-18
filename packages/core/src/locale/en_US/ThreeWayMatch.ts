// English texts of ThreeWayMatch: enUS.ThreeWayMatch (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  item: 'Item',
  po: 'Purchase order',
  gr: 'Goods receipt',
  invoice: 'Invoice',
  qty: 'Qty',
  price: 'Price',
  amount: 'Amount',
  variance: 'Variance',
  status: 'Status',
  ordered: 'Ordered',
  received: 'Received',
  billed: 'Billed',
  total: 'Total',
  partial: 'Partly received',
  accept: 'Accept variance',
  statuses: {
    match: 'Match',
    tolerance: 'Within tolerance',
    mismatch: 'Mismatch',
    'missing-gr': 'No goods receipt',
    'missing-invoice': 'No invoice yet',
    accepted: 'Variance accepted',
  },
  summary: (counts, total) => `${counts.match + counts.accepted} of ${total} lines clear`,
  toleranceNote: (t) => `Tolerance: qty ${t.qtyPercent ?? 0}%, price ${t.pricePercent ?? 0}%`,
} satisfies NonNullable<LocalePack['ThreeWayMatch']>;
