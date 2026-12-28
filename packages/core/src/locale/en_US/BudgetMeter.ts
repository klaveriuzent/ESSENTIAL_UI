// English texts of BudgetMeter: enUS.BudgetMeter (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  budget: 'Budget',
  actual: 'Spent',
  committed: 'Committed',
  request: 'This request',
  remaining: 'Remaining',
  over: 'Over budget',
  overBy: (amount) => `Over budget by ${amount}`,
  nearLimit: 'Near the limit',
  used: (pct) => `${pct} used`,
  total: 'Total',
  overShort: 'Over',
  nearShort: 'Nearly used up',
  ofBudget: (amount) => `of ${amount}`,
  includesRequest: (amount) => `including this request ${amount}`,
  noBudget: 'No budget set',
} satisfies NonNullable<LocalePack['BudgetMeter']>;
