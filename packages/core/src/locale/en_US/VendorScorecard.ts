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
  change: (delta, text = String(delta)) => `${delta > 0 ? '+' : ''}${text} since last period`,
  of: (max) => `of ${max}`,
} satisfies NonNullable<LocalePack['VendorScorecard']>;
