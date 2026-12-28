// English texts of VendorScorecard: enUS.VendorScorecard (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  score: 'Score',
  grade: 'Grade',
  weight: 'Weight',
  trend: 'Trend',
  vendor: 'Vendor',
  rank: 'Rank',
  overall: 'Overall',
  notScored: 'Not scored',
  best: 'Best in this criterion',
  // delta: the change as a number (for the sign); text: the same change formatted for the number locale
  change: (delta, text = String(delta)) => (delta === 0 ? 'No change since last period' : `${delta > 0 ? '+' : ''}${text} since last period`),
  of: (max) => `of ${max}`,
  tableLabel: 'Vendor comparison',
  open: (name) => `Open scorecard of ${name}`,
  scoredOf: (scored, total) => `scored ${scored} of ${total}`,
  notRanked: 'Not ranked: not fully scored',
  tie: 'tie',
  empty: 'No vendors to compare yet.',
  loading: 'Loading vendor data…',
  howCalculated: (max, bands) => `How it is calculated: overall = Σ(score ÷ ${max} × weight) ÷ Σ weight × 100; criteria not scored are left out. Grades: ${bands}.`,
  trendSummary: (name, values, change) => `Trend ${name}: ${values} (${change})`,
} satisfies NonNullable<LocalePack['VendorScorecard']>;
