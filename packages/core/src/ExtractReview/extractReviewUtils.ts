/*
 * Review state for ExtractReview, kept free of React so tests/core/extractReview.test.js can run it.
 * A decision per field key: { status: 'pending' | 'accepted' | 'edited' | 'rejected', value? }.
 */

/** Review status of one field. */
export type ReviewStatus = 'pending' | 'accepted' | 'edited' | 'rejected';

/** The decision made on one field; `value` is the corrected value of an edited field. */
export interface FieldDecision {
  status: ReviewStatus;
  value?: unknown;
}

/** Decisions per field key. */
export type FieldDecisions = Record<string, FieldDecision>;

/** The fields of an extracted field read here; other fields pass through untouched. */
export interface ExtractedField {
  key: string;
  value?: unknown;
  confidence?: number | null;
}

/** 'high' | 'medium' | 'low' for a confidence between 0 and 1. */
export function confidenceLevel(
  confidence: number | null | undefined,
  { high = 0.85, low = 0.6 }: { high?: number; low?: number } = {},
): 'high' | 'medium' | 'low' {
  if (confidence == null || Number.isNaN(confidence)) return 'low';
  if (confidence >= high) return 'high';
  if (confidence >= low) return 'medium';
  return 'low';
}

/** The decision of a field, pending when none was made. */
export const decisionOf = (decisions: FieldDecisions | null | undefined, key: string): FieldDecision => decisions?.[key] ?? { status: 'pending' };

/** Accepts every pending field at or above the threshold; decisions already made are kept. */
export function acceptAbove(fields: ExtractedField[], decisions: FieldDecisions = {}, threshold = 0.85): FieldDecisions {
  const next: FieldDecisions = { ...decisions };
  for (const f of fields) {
    if (decisionOf(decisions, f.key).status === 'pending' && (f.confidence ?? 0) >= threshold) next[f.key] = { status: 'accepted' };
  }
  return next;
}

/** How many fields wait at or above the threshold (for the "accept all" button). */
export const pendingAbove = (fields: ExtractedField[], decisions: FieldDecisions | null | undefined, threshold = 0.85): number =>
  fields.filter((f) => decisionOf(decisions, f.key).status === 'pending' && (f.confidence ?? 0) >= threshold).length;

/** Counts per status, plus total and reviewed (everything not pending). */
export function countDecisions(
  fields: ExtractedField[],
  decisions: FieldDecisions = {},
): Record<ReviewStatus | 'total' | 'reviewed', number> {
  const out: Record<ReviewStatus | 'total', number> & { reviewed?: number } = { total: fields.length, pending: 0, accepted: 0, edited: 0, rejected: 0 };
  for (const f of fields) out[decisionOf(decisions, f.key).status] += 1;
  out.reviewed = out.total - out.pending;
  return out as Record<ReviewStatus | 'total' | 'reviewed', number>;
}

/** The values to use: accepted fields keep the extracted value, edited ones the corrected value. */
export function resultValues(fields: ExtractedField[], decisions: FieldDecisions = {}): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const d = decisionOf(decisions, f.key);
    if (d.status === 'accepted') out[f.key] = f.value;
    else if (d.status === 'edited') out[f.key] = d.value;
  }
  return out;
}

const clamp = (n: unknown): number => Math.min(100, Math.max(0, Number(n) || 0));

/** CSS position of a source box given in percent of the page: { left, top, width, height }. */
export function boxStyle(
  bbox: { x?: number; y?: number; w?: number; h?: number } | null | undefined,
): { left: string; top: string; width: string; height: string } | null {
  if (!bbox) return null;
  const left = clamp(bbox.x);
  const top = clamp(bbox.y);
  return { left: `${left}%`, top: `${top}%`, width: `${Math.min(clamp(bbox.w), 100 - left)}%`, height: `${Math.min(clamp(bbox.h), 100 - top)}%` };
}

/** Text typed in an edit box turned back into the field's type (numbers accept 1.250.000 / 1,250,000). */
export function parseEdited(text: unknown, type?: string): string | number {
  const t = String(text ?? '').trim();
  if (type === 'number' || type === 'money') {
    const digits = t.replace(/[^\d,.-]/g, '');
    const normalized = /,\d{1,2}$/.test(digits) ? digits.replace(/\./g, '').replace(',', '.') : digits.replace(/[.,](?=\d{3}(\D|$))/g, '');
    const n = Number(normalized);
    return Number.isFinite(n) && normalized !== '' ? n : t;
  }
  return t;
}

/** Why a corrected value was refused: `suggestion` is a close valid value in the edit-box format (dates only). */
export interface EditError {
  code: 'date' | 'number' | 'npwp';
  suggestion?: string;
}

const pad2 = (n: number): string => String(n).padStart(2, '0');
const daysIn = (y: number, m: number): number => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** A date value shown in the edit box as dd/mm/yyyy (ISO yyyy-mm-dd strings and Date objects; anything else as text). */
export function formatDateInput(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return `${pad2(value.getDate())}/${pad2(value.getMonth() + 1)}/${value.getFullYear()}`;
  const s = value == null ? '' : String(value);
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : s;
}

/** The text to put in the edit box for a field's current value. */
export const editText = (value: unknown, type?: string): string => (type === 'date' ? formatDateInput(value) : value == null ? '' : String(value));

/** Loose date typing (03/12/2026, 3-12-26, 3.12.2026, 03122026, 2026-12-03) to ISO yyyy-mm-dd, or an error with a suggestion. */
export function parseDateInput(text: unknown): { value: string } | { error: EditError } {
  const t = String(text ?? '').trim();
  let d: number, m: number, y: number;
  let parts = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(t);
  if (parts) [y, m, d] = [Number(parts[1]), Number(parts[2]), Number(parts[3])];
  else {
    parts = /^(\d{1,2})[\s/.-]+(\d{1,2})[\s/.-]+(\d{2}|\d{4})$/.exec(t) ?? /^(\d{2})(\d{2})(\d{4})$/.exec(t);
    if (!parts) return { error: { code: 'date' } };
    [d, m, y] = [Number(parts[1]), Number(parts[2]), Number(parts[3])];
    if (parts[3].length === 2) y += 2000;
  }
  if (m < 1 || m > 12 || d < 1) return { error: { code: 'date' } };
  const last = daysIn(y, m);
  if (d > last) return { error: { code: 'date', suggestion: `${pad2(last)}/${pad2(m)}/${y}` } };
  return { value: `${y}-${pad2(m)}-${pad2(d)}` };
}

/**
 * Text typed in an edit box checked and turned into the field's type. Empty text is allowed (a cleared field).
 * number / money: digits with . or , separators and an optional Rp / IDR prefix; date: see parseDateInput;
 * npwp: 15 or 16 digits, kept as typed.
 */
export function checkEdited(text: unknown, type?: string): { value: string | number } | { error: EditError } {
  const t = String(text ?? '').trim();
  if (t === '') return { value: '' };
  if (type === 'number' || type === 'money') {
    const bare = t.replace(/^(rp|idr)\.?/i, '').replace(/\s/g, '');
    if (!/^-?[\d.,]*\d[\d.,]*$/.test(bare)) return { error: { code: 'number' } };
    const n = parseEdited(bare, type);
    return typeof n === 'number' ? { value: n } : { error: { code: 'number' } };
  }
  if (type === 'date') return parseDateInput(t);
  if (type === 'npwp') {
    const digits = t.replace(/\D/g, '');
    return /^[\d\s.-]+$/.test(t) && (digits.length === 15 || digits.length === 16) ? { value: t } : { error: { code: 'npwp' } };
  }
  return { value: t };
}

/** Pending fields that must get a decision before submitting: 'low' = low confidence only, 'all' = every pending field, 'none' = none. */
export function blockingFields<F extends ExtractedField>(
  fields: F[],
  decisions: FieldDecisions | null | undefined,
  requireReview: 'low' | 'all' | 'none' = 'low',
  levels?: { high?: number; low?: number },
): F[] {
  if (requireReview === 'none') return [];
  return fields.filter((f) => decisionOf(decisions, f.key).status === 'pending' && (requireReview === 'all' || confidenceLevel(f.confidence, levels) === 'low'));
}
