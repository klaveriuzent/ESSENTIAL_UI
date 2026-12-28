/*
 * ApprovalFlow logic shared by the UI packages: grouping parallel approvers into one step, working out
 * missing statuses, and formatting decision times.
 */
import { toDate } from '../time.ts';

/** The fields of a level this logic reads. */
export interface ApprovalFlowLevel {
  status?: string;
  /** 1-based step number; levels with the same step and parallel: true form one step */
  step?: number;
  parallel?: boolean;
  /** 'all': everyone must approve; 'any': one approval is enough */
  mode?: 'all' | 'any';
}

/** One step of the flow: one level, or several parallel levels. */
export interface ApprovalFlowGroup<T> {
  /** The levels, each with its worked-out status */
  members: Array<T & { status: string }>;
  /** Index of the first member in the items array */
  first: number;
  /** Several approvers decide this step together */
  parallel: boolean;
  /** 'all' or 'any' for a parallel step or an 'any' level with several candidates; undefined for a plain level */
  mode?: 'all' | 'any';
  /** The status of the whole step */
  status: string;
}

const OPENING = ['pending', 'rejected', 'revision'];
const DONE = ['approved', 'skipped'];

/** The status of a step from its members' statuses. */
function stepStatus(statuses: string[], mode: 'all' | 'any' | undefined): string {
  if (statuses.length === 1) return statuses[0];
  if (statuses.includes('rejected')) return 'rejected';
  if (statuses.includes('revision')) return 'revision';
  if (mode === 'any' && statuses.includes('approved')) return 'approved';
  if (statuses.every((s) => s === statuses[0])) return statuses[0];
  if (statuses.includes('pending')) return 'pending';
  if (statuses.every((s) => DONE.includes(s))) return 'approved';
  if (statuses.includes('stopped')) return 'stopped';
  return 'waiting';
}

/**
 * Groups the levels into steps and fills in missing statuses. Neighbouring levels with parallel: true
 * and the same step form one step. A missing status is 'pending' in the first open step, 'waiting'
 * after it, and 'stopped' after (or beside) a rejection; in an 'any' step that someone already approved
 * it is 'skipped'. Given statuses are kept.
 */
export function groupApprovalSteps<T extends ApprovalFlowLevel>(items: readonly T[] | null | undefined): Array<ApprovalFlowGroup<T>> {
  const groups: Array<{ members: T[]; first: number }> = [];
  (items ?? []).forEach((item, i) => {
    const prev = groups.at(-1);
    const head = prev?.members[0];
    if (prev && item?.parallel && head?.parallel && item.step !== undefined && item.step === head.step) prev.members.push(item);
    else groups.push({ members: [item], first: i });
  });
  let state: 'clear' | 'open' | 'stopped' = 'clear';
  return groups.map(({ members, first }) => {
    const parallel = members.length > 1;
    const mode = members[0]?.mode;
    const given = members.map((m) => m?.status).filter((s): s is string => !!s);
    let fill: string;
    if (state === 'stopped' || given.includes('rejected')) fill = 'stopped';
    else if (state === 'open') fill = 'waiting';
    else if (parallel && mode === 'any' && given.includes('approved')) fill = 'skipped';
    else fill = 'pending';
    const filled = members.map((m) => ({ ...m, status: m?.status || fill }));
    const statuses = filled.map((m) => m.status);
    if (statuses.includes('rejected')) state = 'stopped';
    else if (state === 'clear' && statuses.some((s) => OPENING.includes(s))) state = 'open';
    // a single 'any' level stands for several candidates (resolveApprovalMatrix)
    const candidates = (members[0] as { candidates?: unknown[] } | undefined)?.candidates;
    const shownMode = parallel ? (mode ?? 'all') : mode === 'any' && Array.isArray(candidates) && candidates.length > 1 ? 'any' : undefined;
    return { members: filled, first, parallel, mode: shownMode, status: stepStatus(statuses, mode) };
  });
}

/** Index of the step that is waiting for a decision now (the first with a pending level), or -1. */
export const currentStepIndex = (groups: ReadonlyArray<ApprovalFlowGroup<unknown>>): number => groups.findIndex((g) => g.members.some((m) => m.status === 'pending'));

const ISO = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;

/** A Date or an ISO date string ('2026-11-11', '2026-11-11T09:12'); other values are plain text. */
export const isDateValue = (value: unknown): value is Date | string => value instanceof Date || (typeof value === 'string' && ISO.test(value.trim()));

/**
 * A decision time as text in the given language: day, short month and time ("11 Nov 09.12"); the year
 * shows when it is not the year of `now`. A date without a time shows no time. null for a value that is
 * not a date (isDateValue) or an invalid date. dateTime is the value for a <time dateTime> attribute.
 */
export function formatApprovalTime(value: unknown, lang = 'en', now: Date | number | string = new Date()): { text: string; dateTime: string } | null {
  if (!isDateValue(value)) return null;
  const raw = typeof value === 'string' ? value.trim() : value;
  const d = toDate(raw);
  if (Number.isNaN(+d)) return null;
  const dateOnly = typeof raw === 'string' && raw.length === 10;
  const sameYear = d.getFullYear() === toDate(now).getFullYear();
  const text = d.toLocaleString(lang, {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
    ...(dateOnly ? {} : { hour: '2-digit', minute: '2-digit' }),
  });
  return { text, dateTime: typeof raw === 'string' ? raw : d.toISOString() };
}
