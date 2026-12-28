// Approval matrix logic for ApprovalMatrix (plain .js so node:test can check it).
//
// Value (JSON-serializable):
//   { rules: [{ key, label?, match: { type?, costCenter?, category? }, bands: [
//       { key, from, to, steps: [{ key, title, approvers: [{ name, description?, avatar? }], mode: 'all' | 'any' }] }
//   ] }] }
// A band covers amounts above `from` up to and including `to` (the first band also includes its `from`);
// to: null = no upper limit. Steps run one after another; the approvers inside a step decide in
// parallel: all of them ('all') or any one of them ('any').

export type ApprovalDimension = 'type' | 'costCenter' | 'category';
// avatar is whatever the UI layer renders (an image URL or an element), so it stays loosely typed
export interface Approver {
  name: string;
  description?: string;
  avatar?: unknown;
  [extra: string]: unknown;
}

export interface ApprovalStepInput {
  key?: string;
  title?: string | null;
  approvers?: string | Partial<Approver> | Array<string | Partial<Approver>> | null;
  mode?: 'all' | 'any';
  [extra: string]: unknown;
}
export interface ApprovalBandInput {
  key?: string;
  from?: number | string | null;
  to?: number | string | null;
  steps?: ApprovalStepInput[] | null;
  [extra: string]: unknown;
}
export interface ApprovalRuleInput {
  key?: string;
  label?: string;
  match?: Partial<Record<ApprovalDimension, string | number | Array<string | number> | null>>;
  bands?: ApprovalBandInput[] | null;
  [extra: string]: unknown;
}
/** The matrix value as stored (JSON). */
export interface ApprovalMatrixInput {
  rules?: ApprovalRuleInput[] | null;
  [extra: string]: unknown;
}

export interface ApprovalStep {
  key: string;
  title: string;
  approvers: Approver[];
  mode: 'all' | 'any';
  [extra: string]: unknown;
}
export interface ApprovalBand {
  key: string;
  from: number | null;
  to: number | null;
  steps: ApprovalStep[];
  [extra: string]: unknown;
}
export interface ApprovalRule {
  key: string;
  label?: string;
  match: Partial<Record<ApprovalDimension, string[]>>;
  bands: ApprovalBand[];
  [extra: string]: unknown;
}
/** Normalized: every part has its key and defaults. */
export interface ApprovalMatrix {
  rules: ApprovalRule[];
  [extra: string]: unknown;
}

export interface ApprovalBandIssue {
  /** The band's key. */
  key: string;
  field: 'from' | 'to' | 'steps';
  code: 'from-missing' | 'range' | 'open-middle' | 'gap' | 'overlap' | 'step-empty' | 'start' | 'end' | 'no-steps';
  level: 'error' | 'warning';
  params?: { from?: number; to?: number; index?: number };
}

export interface ApprovalMatrixIssue {
  ruleKey: string;
  /** The band's key; null for a rule issue. */
  key: string | null;
  field: 'from' | 'to' | 'steps' | null;
  code: ApprovalBandIssue['code'] | 'no-bands' | 'duplicate';
  level: 'error' | 'warning';
  params?: { from?: number; to?: number; index?: number };
}

export type ApprovalDocument = { amount?: number | string | null } & Partial<Record<ApprovalDimension, string | number | null>>;

export interface ApprovalMatch {
  rule: ApprovalRule;
  band: ApprovalBand | null;
  bandIndex: number;
}

/**
 * One approval level, in the shape ApprovalFlow `items` expects.
 */
export interface ApprovalLevel {
  key: string;
  title: string;
  approver: Approver;
  /** 1-based step number. */
  step: number;
  mode: 'all' | 'any';
  parallel?: boolean;
  /** For an 'any' step: everyone who may approve. */
  candidates?: Approver[];
}

/**
 * The document fields a rule can be limited to.
 */
export const DIMENSIONS: ApprovalDimension[] = ['type', 'costCenter', 'category'];

const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};

const list = <T,>(v: T | readonly T[] | null | undefined): NonNullable<T>[] =>
  v === null || v === undefined || (v as unknown) === ''
    ? []
    : ((Array.isArray(v) ? v : [v]) as T[]).filter((x): x is NonNullable<T> => x !== null && x !== undefined && (x as unknown) !== '');

const approverOf = (a: string | Partial<Approver>): Approver | null =>
  typeof a === 'string' ? { name: a } : a && typeof a === 'object' ? { ...a, name: String(a.name ?? '') } : null;

let seq = 0;
/**
 * A key for a new rule, band or step that stays unique within the page session.
 */
export const newKey = (prefix = 'k'): string => `${prefix}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

/** One step: title (role), approvers as objects, mode 'all' | 'any'. Missing keys come from the position.
 */
export function normalizeStep(step: ApprovalStepInput | null | undefined, key: string): ApprovalStep {
  const s: ApprovalStepInput = step ?? {};
  return {
    ...s,
    key: s.key ?? key,
    title: s.title == null ? '' : String(s.title),
    approvers: list(s.approvers).map(approverOf).filter((a): a is Approver => !!(a && a.name)),
    mode: s.mode === 'any' ? 'any' : 'all',
  };
}

/**
 * One band: numeric from / to (to null = no limit), normalized steps.
 */
export function normalizeBand(band: ApprovalBandInput | null | undefined, key: string, index = 0): ApprovalBand {
  const b: ApprovalBandInput = band ?? {};
  const k = b.key ?? key;
  const from = num(b.from);
  return {
    ...b,
    key: k,
    from: from ?? (index === 0 ? 0 : null),
    to: num(b.to),
    steps: list(b.steps).map((s, i) => normalizeStep(s, `${k}-s${i}`)),
  };
}

/** Fills in keys and defaults so every part has the same shape. Keys are stable for the same input.
 */
export function normalizeMatrix(value: ApprovalMatrixInput | null | undefined): ApprovalMatrix {
  const rules = list(value?.rules).map((r, i) => {
    const k = r.key ?? `r${i}`;
    const match: ApprovalRule['match'] = {};
    for (const d of DIMENSIONS) {
      const v = list(r.match?.[d]).map(String);
      if (v.length) match[d] = v;
    }
    return { ...r, key: k, match, bands: list(r.bands).map((b, j) => normalizeBand(b, `${k}-b${j}`, j)) };
  });
  return { ...(value ?? {}), rules };
}

/**
 * Problems in one rule's bands, in band order:
 *   errors:   'from-missing', 'range' (to not above from), 'open-middle' (no upper limit before the last band),
 *             'gap' / 'overlap' with the band before (params { from, to }: the amounts affected),
 *             'step-empty' (a step without title or approver; params { index })
 *   warnings: 'start' (amounts below the first band have no rule), 'end' (amounts above the last band
 *             have no rule; params { to }), 'no-steps' (the band needs no approval)
 * Each issue: { key: band key, field: 'from' | 'to' | 'steps', code, level: 'error' | 'warning', params? }.
 */
export function validateBands(bands: ApprovalBandInput[] | null | undefined): ApprovalBandIssue[] {
  const rows = list(bands).map((b, i) => normalizeBand(b, `b${i}`, i));
  const issues: ApprovalBandIssue[] = [];
  const add = (
    b: ApprovalBand,
    field: ApprovalBandIssue['field'],
    code: ApprovalBandIssue['code'],
    level: ApprovalBandIssue['level'],
    params?: ApprovalBandIssue['params'],
  ) => issues.push({ key: b.key, field, code, level, ...(params ? { params } : {}) });
  rows.forEach((b, i) => {
    const prev = rows[i - 1];
    const last = i === rows.length - 1;
    if (b.from === null) add(b, 'from', 'from-missing', 'error');
    else if (i === 0 && b.from > 0) add(b, 'from', 'start', 'warning', { from: 0, to: b.from });
    if (b.from !== null && b.to !== null && b.to <= b.from) add(b, 'to', 'range', 'error');
    if (b.to === null && !last) add(b, 'to', 'open-middle', 'error');
    if (prev && b.from !== null) {
      if (prev.to === null) {
        // already reported as open-middle on the band before
      } else if (b.from > prev.to) add(b, 'from', 'gap', 'error', { from: prev.to, to: b.from });
      else if (b.from < prev.to) add(b, 'from', 'overlap', 'error', { from: b.from, to: prev.to });
    }
    if (last && b.to !== null) add(b, 'to', 'end', 'warning', { to: b.to });
    if (!b.steps.length) add(b, 'steps', 'no-steps', 'warning');
    b.steps.forEach((s, k) => {
      if (!s.title.trim() && !s.approvers.length) add(b, 'steps', 'step-empty', 'error', { index: k });
    });
  });
  return issues;
}

const sameMatch = (a: ApprovalRule['match'], b: ApprovalRule['match']): boolean => DIMENSIONS.every((d) => (a[d] ?? []).slice().sort().join('\u0000') === (b[d] ?? []).slice().sort().join('\u0000'));

/**
 * Problems in the whole matrix: every band issue (with its ruleKey), plus per rule
 * 'no-bands' (error) and 'duplicate' (warning: an earlier rule has the same conditions, so this one is never used).
 */
export function validateApprovalMatrix(value: ApprovalMatrixInput | null | undefined): ApprovalMatrixIssue[] {
  const { rules } = normalizeMatrix(value);
  const issues: ApprovalMatrixIssue[] = [];
  rules.forEach((r, i) => {
    if (!r.bands.length) issues.push({ ruleKey: r.key, key: null, field: null, code: 'no-bands', level: 'error' });
    if (rules.slice(0, i).some((o) => sameMatch(o.match, r.match))) issues.push({ ruleKey: r.key, key: null, field: null, code: 'duplicate', level: 'warning' });
    for (const issue of validateBands(r.bands)) issues.push({ ruleKey: r.key, ...issue });
  });
  return issues;
}

/** True when the band holds the amount: above from, up to and including to (the first band includes from).
 */
export function bandHolds(band: { from: number | null; to: number | null }, amount: number, first = false): boolean {
  if (band.from === null) return false;
  const above = first ? amount >= band.from : amount > band.from;
  return above && (band.to === null || amount <= band.to);
}

/**
 * The rule and band for a document { type, amount, costCenter, category }. Among the rules whose
 * conditions all fit, the most specific one (most conditions) wins; on a tie the first one.
 * Returns { rule, band, bandIndex } (band null when no band holds the amount) or null without a rule.
 */
export function matchApprovalMatrix(value: ApprovalMatrixInput | null | undefined, doc: ApprovalDocument = {}): ApprovalMatch | null {
  const { rules } = normalizeMatrix(value);
  let best: ApprovalRule | null = null;
  let bestScore = -1;
  for (const r of rules) {
    const dims = DIMENSIONS.filter((d) => r.match[d]?.length);
    if (!dims.every((d) => doc[d] !== undefined && doc[d] !== null && r.match[d]!.includes(String(doc[d])))) continue;
    if (dims.length > bestScore) {
      best = r;
      bestScore = dims.length;
    }
  }
  if (!best) return null;
  const rule: ApprovalRule = best;
  const amount = num(doc.amount);
  const bandIndex = amount === null ? -1 : rule.bands.findIndex((b, i) => bandHolds(b, amount, i === 0));
  return { rule, band: bandIndex < 0 ? null : rule.bands[bandIndex], bandIndex };
}

/**
 * The approval levels for a document, in the shape ApprovalFlow `items` expects:
 * { key, title, approver: { name, description?, avatar? }, step, mode, parallel? , candidates? }.
 * A step with several approvers that must all approve gives one level per approver (parallel: true);
 * an 'any' step gives one level whose name joins the candidates (options.anyJoin, default ' / ').
 * A step without named approvers uses its title as the approver name. Empty array without a match.
 */
export function resolveApprovalMatrix(
  value: ApprovalMatrixInput | null | undefined,
  doc: ApprovalDocument = {},
  { anyJoin = ' / ' }: { anyJoin?: string } = {},
): ApprovalLevel[] {
  const hit = matchApprovalMatrix(value, doc);
  if (!hit?.band) return [];
  const items: ApprovalLevel[] = [];
  hit.band.steps.forEach((s, i) => {
    const step = i + 1;
    const people: Approver[] = s.approvers.length ? s.approvers : [{ name: s.title }];
    if (s.mode === 'any' && people.length > 1) {
      items.push({ key: s.key, title: s.title, approver: { name: people.map((p) => p.name).join(anyJoin) }, step, mode: 'any', candidates: people });
    } else {
      people.forEach((p, k) =>
        items.push({
          key: people.length > 1 ? `${s.key}-${k}` : s.key,
          title: s.title,
          approver: { ...p },
          step,
          mode: s.mode,
          ...(people.length > 1 ? { parallel: true } : {}),
        })
      );
    }
  });
  return items;
}

// ---- editing helpers (immutable) ----

/**
 * Moves item `from` to index `to` (clamped); returns a new array.
 */
export function move<T>(arr: readonly T[], from: number, to: number): T[] {
  const next = arr.slice();
  if (from < 0 || from >= next.length) return next;
  const t = Math.max(0, Math.min(next.length - 1, to));
  const [it] = next.splice(from, 1);
  next.splice(t, 0, it);
  return next;
}

/**
 * A new band after the last one, open-ended: from = the last band's upper limit. A last band without
 * a limit gets one first: 10x its from, or `firstLimit` when it starts at 0.
 */
export function appendBand(bands: readonly ApprovalBand[], { firstLimit = 1_000_000 }: { firstLimit?: number } = {}): ApprovalBand[] {
  const rows = bands.slice();
  const last = rows.at(-1);
  let from = 0;
  if (last) {
    if (last.to === null) {
      const to = last.from !== null && last.from > 0 ? last.from * 10 : firstLimit;
      rows[rows.length - 1] = { ...last, to };
      from = to;
    } else from = last.to;
  }
  rows.push({ key: newKey('band'), from, to: null, steps: [] });
  return rows;
}

/**
 * True when every band starts at or above the band before it (bands without a lower limit are skipped).
 */
export function bandsInOrder(bands: readonly { from: number | null }[]): boolean {
  let last: number | null = null;
  for (const b of bands) {
    if (b.from === null) continue;
    if (last !== null && b.from < last) return false;
    last = b.from;
  }
  return true;
}

/**
 * The bands sorted by their lower limit (stable; bands without one go last); returns a new array.
 */
export function sortBands<T extends { from: number | null }>(bands: readonly T[]): T[] {
  return bands
    .map((b, i) => [b, i] as const)
    .sort(([a, i], [b, j]) => (a.from === null ? (b.from === null ? i - j : 1) : b.from === null ? -1 : a.from - b.from || i - j))
    .map(([b]) => b);
}
