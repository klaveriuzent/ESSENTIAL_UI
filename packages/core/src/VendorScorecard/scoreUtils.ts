/*
 * Scoring math for VendorScorecard, kept free of React so tests/core/purchasing.test.js can run it.
 *
 * criteria: [{ key, label, weight }]   weights in any unit (they are normalized)
 * scores:   { [criterionKey]: number } on a 0..max scale (default 5)
 */

/** A scoring criterion; weights in any unit (they are normalized). */
export interface ScoreCriterion {
  key: string;
  label?: unknown;
  weight?: number;
}

/** Scores per criterion key, on a 0..max scale. */
export type Scores = Record<string, number | null | undefined>;

/** A grade band: [minimum score, grade]. */
export type GradeBand = [number, string];

/** The fields of a vendor read here; other fields pass through untouched. */
export interface ScoredVendor {
  scores?: Scores;
}

/** A vendor as returned by rankVendors. */
export type RankedVendor<V> = V & {
  score: number | null;
  grade: string | null;
  rank: number | null;
  best: Record<string, boolean>;
  /** Criteria with a score */
  scored: number;
  /** All criteria */
  total: number;
  /** The rank is shared with another vendor */
  tied: boolean;
};

/** Default grades on a 0..100 score: [minimum, grade]. */
export const DEFAULT_GRADES: GradeBand[] = [
  [85, 'A'],
  [70, 'B'],
  [55, 'C'],
  [0, 'D'],
];

/**
 * Weighted score on 0..100. Criteria without a score are left out (and their weight with them).
 * Returns null when nothing was scored.
 */
export function weightedScore(scores: Scores = {}, criteria: ScoreCriterion[] = [], max = 5): number | null {
  let sum = 0;
  let weights = 0;
  for (const c of criteria) {
    const v = scores[c.key];
    if (!Number.isFinite(v)) continue;
    const w = Number.isFinite(c.weight) ? (c.weight as number) : 1;
    sum += (Math.min(max, Math.max(0, v as number)) / max) * w;
    weights += w;
  }
  return weights > 0 ? Math.round((sum / weights) * 1000) / 10 : null;
}

/** How many criteria carry a score: { scored, total }. */
export function scoredCount(scores: Scores = {}, criteria: ScoreCriterion[] = []): { scored: number; total: number } {
  let scored = 0;
  for (const c of criteria) if (Number.isFinite(scores?.[c.key])) scored++;
  return { scored, total: criteria.length };
}

/** Grade bands as text, highest first: 'A ≥ 85, B ≥ 70, C ≥ 55, D < 55' (fmt formats the numbers). */
export function gradeBandsText(grades: GradeBand[] = DEFAULT_GRADES, fmt: (n: number) => string = String): string {
  const sorted = [...grades].sort((a, b) => b[0] - a[0]);
  return sorted
    .map(([min, g], i) => (i === sorted.length - 1 && i > 0 && min <= 0 ? `${g} < ${fmt(sorted[i - 1][0])}` : `${g} ≥ ${fmt(min)}`))
    .join(', ');
}

/** Grade letter for a 0..100 score. */
export function gradeOf(score: number | null | undefined, grades: GradeBand[] = DEFAULT_GRADES): string | null {
  if (score === null || score === undefined) return null;
  const sorted = [...grades].sort((a, b) => b[0] - a[0]);
  return (sorted.find(([min]) => score >= min) ?? sorted[sorted.length - 1])[1];
}

/** Weights as shares of 100 (rounded), e.g. [3, 1] -> [75, 25]. */
export function weightShares(criteria: ScoreCriterion[] = []): number[] {
  const weightOf = (c: ScoreCriterion): number => (Number.isFinite(c.weight) ? (c.weight as number) : 1);
  const total = criteria.reduce((s, c) => s + weightOf(c), 0) || 1;
  return criteria.map((c) => Math.round((weightOf(c) / total) * 100));
}

/**
 * Vendors with their score, grade and rank (1 = best; equal scores share a rank and are `tied`), best first.
 * Each row also says how many criteria were scored ({ scored, total }). With `rankIncomplete: false` a vendor
 * missing a score gets no rank and goes after the ranked ones.
 * Also marks, per criterion, which vendors hold the best value: best: { [criterionKey]: true } (nobody when all
 * values are equal).
 */
export function rankVendors<V extends ScoredVendor>(
  vendors: V[] = [],
  criteria: ScoreCriterion[] = [],
  { max = 5, grades = DEFAULT_GRADES, rankIncomplete = true }: { max?: number; grades?: GradeBand[]; rankIncomplete?: boolean } = {},
): RankedVendor<V>[] {
  const rows = vendors.map((v) => {
    const score = weightedScore(v.scores, criteria, max);
    return { ...v, score, grade: gradeOf(score, grades), ...scoredCount(v.scores, criteria), tied: false } as RankedVendor<V>;
  });
  const ranked = (r: RankedVendor<V>): boolean => r.score !== null && (rankIncomplete || r.scored === r.total);
  rows.sort((a, b) => Number(ranked(b)) - Number(ranked(a)) || (b.score ?? -1) - (a.score ?? -1));
  let rank = 0;
  let last: number | null | undefined;
  rows.forEach((r, i) => {
    if (r.score !== last) rank = i + 1;
    last = r.score;
    r.rank = ranked(r) ? rank : null;
  });
  const counts = new Map<number, number>();
  for (const r of rows) if (r.rank !== null) counts.set(r.rank, (counts.get(r.rank) ?? 0) + 1);
  for (const r of rows) r.tied = r.rank !== null && (counts.get(r.rank) ?? 0) > 1;
  for (const c of criteria) {
    const values = rows.map((r) => r.scores?.[c.key]).filter((v): v is number => Number.isFinite(v));
    const top = values.length ? Math.max(...values) : null;
    // all equal: nothing stands out, so nobody is marked best
    const differs = values.length > 1 && Math.min(...values) !== top;
    for (const r of rows) {
      r.best ??= {};
      r.best[c.key] = differs && r.scores?.[c.key] === top;
    }
  }
  return rows;
}

/** Change between the last two history points: { value, delta } (delta null with fewer than two). */
export function trendOf(
  history: (number | { score?: number | null } | null | undefined)[] = [],
): { value: number | null; delta: number | null } {
  const pts = history.map((h) => (typeof h === 'number' ? h : h?.score)).filter((v): v is number => Number.isFinite(v));
  if (!pts.length) return { value: null, delta: null };
  return { value: pts[pts.length - 1], delta: pts.length > 1 ? Math.round((pts[pts.length - 1] - pts[pts.length - 2]) * 10) / 10 : null };
}
