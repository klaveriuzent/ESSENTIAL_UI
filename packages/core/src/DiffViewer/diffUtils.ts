/*
 * Diff math for DiffViewer, kept free of React so tests/core/diff.test.js can run it.
 */

/** One step of an edit script (diffSeq). */
export type DiffOp = { type: 'equal'; a: number; b: number } | { type: 'remove'; a: number } | { type: 'add'; b: number };

/** An edit script; `tooLarge` is set when the middle was too large to compare. */
export type DiffOps = DiffOp[] & { tooLarge?: boolean };

/** A run of text in a word diff. */
export interface WordPart {
  text: string;
  changed: boolean;
}

/** Word-level parts of a changed line pair. */
export interface WordDiff {
  old: WordPart[];
  new: WordPart[];
}

/** One side of a diff row. */
export interface DiffLine {
  num: number;
  text: string;
  parts?: WordPart[];
}

/** A row of a text diff. */
export interface DiffRow {
  type: 'equal' | 'change' | 'remove' | 'add';
  old?: DiffLine;
  new?: DiffLine;
}

/** Rows of a text diff; `tooLarge` is set when the texts were too large to compare line by line. */
export type DiffRows = DiffRow[] & { tooLarge?: boolean };

/** Shown rows, or a fold of unchanged rows starting at row index `start`. */
export type FoldedRows<R = DiffRow> = { fold: false; rows: R[] } | { fold: true; rows: R[]; start: number };

/** A field of diffFields. */
export interface DiffField {
  key: string;
  label?: unknown;
  isEqual?: (oldValue: unknown, newValue: unknown) => boolean;
}

/** Largest LCS table (cells, after trimming the shared start and end) diffSeq builds by default. */
export const MAX_DIFF_CELLS = 4000000;

/**
 * Edit script between two arrays (longest common subsequence, after trimming the shared start and
 * end so long, mostly-equal documents stay cheap).
 * Returns [{ type: 'equal' | 'remove' | 'add', a?: indexInA, b?: indexInB }] in reading order;
 * within a change, removals come before additions.
 * When the changed middle is too large to compare ((n + 1) * (m + 1) > maxCells), no table is built:
 * every old item there is removed and every new item added, and the returned array has `tooLarge: true`.
 */
export function diffSeq<T>(
  a: readonly T[],
  b: readonly T[],
  eq: (x: T, y: T) => boolean = (x, y) => x === y,
  { maxCells = MAX_DIFF_CELLS }: { maxCells?: number } = {},
): DiffOps {
  let start = 0;
  while (start < a.length && start < b.length && eq(a[start], b[start])) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && eq(a[endA - 1], b[endB - 1])) {
    endA--;
    endB--;
  }

  const n = endA - start;
  const m = endB - start;
  if ((n + 1) * (m + 1) > maxCells) {
    const ops: DiffOp[] = [];
    for (let k = 0; k < start; k++) ops.push({ type: 'equal', a: k, b: k });
    for (let k = start; k < endA; k++) ops.push({ type: 'remove', a: k });
    for (let k = start; k < endB; k++) ops.push({ type: 'add', b: k });
    for (let k = 0; k < a.length - endA; k++) ops.push({ type: 'equal', a: endA + k, b: endB + k });
    return Object.assign(ops, { tooLarge: true });
  }
  // lcs[i][j] = length of the LCS of a[start+i..endA) and b[start+j..endB)
  const lcs = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i][j] = eq(a[start + i], b[start + j]) ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }

  const ops: DiffOp[] = [];
  for (let k = 0; k < start; k++) ops.push({ type: 'equal', a: k, b: k });
  let i = 0;
  let j = 0;
  const removes: DiffOp[] = [];
  const adds: DiffOp[] = [];
  const flush = () => {
    ops.push(...removes.splice(0), ...adds.splice(0));
  };
  while (i < n || j < m) {
    if (i < n && j < m && eq(a[start + i], b[start + j])) {
      flush();
      ops.push({ type: 'equal', a: start + i, b: start + j });
      i++;
      j++;
    } else if (j < m && (i === n || lcs[i][j + 1] >= lcs[i + 1][j])) {
      adds.push({ type: 'add', b: start + j });
      j++;
    } else {
      removes.push({ type: 'remove', a: start + i });
      i++;
    }
  }
  flush();
  for (let k = 0; k < a.length - endA; k++) ops.push({ type: 'equal', a: endA + k, b: endB + k });
  return ops;
}

/** Text split into lines; a final newline does not make an extra empty line. */
export function splitLines(text: unknown): string[] {
  const s = String(text ?? '').replace(/\r\n?/g, '\n');
  if (s === '') return [];
  return (s.endsWith('\n') ? s.slice(0, -1) : s).split('\n');
}

/** Words, spaces and punctuation as separate tokens, so a changed word is highlighted on its own. */
export const tokenize = (line: unknown): string[] => String(line).split(/(\s+|[^\p{L}\p{N}_\s])/u).filter((t) => t !== '');

/**
 * Word-level parts of a changed line pair:
 * { old: [{ text, changed }], new: [{ text, changed }] }, neighbouring parts merged.
 */
export function wordDiff(oldLine: unknown, newLine: unknown): WordDiff {
  const a = tokenize(oldLine);
  const b = tokenize(newLine);
  const out: WordDiff = { old: [], new: [] };
  const push = (side: keyof WordDiff, text: string, changed: boolean) => {
    const list = out[side];
    const last = list[list.length - 1];
    if (last && last.changed === changed) last.text += text;
    else list.push({ text, changed });
  };
  for (const op of diffSeq(a, b)) {
    if (op.type === 'equal') {
      push('old', a[op.a], false);
      push('new', b[op.b], false);
    } else if (op.type === 'remove') push('old', a[op.a], true);
    else push('new', b[op.b], true);
  }
  // whitespace alone between two changed parts reads better as part of the change
  for (const side of ['old', 'new'] as const) {
    const list = out[side];
    for (let k = 1; k < list.length - 1; k++) {
      if (!list[k].changed && /^\s+$/.test(list[k].text) && list[k - 1].changed && list[k + 1].changed) {
        list[k - 1].text += list[k].text + list[k + 1].text;
        list.splice(k, 2);
        k--;
      }
    }
  }
  return out;
}

const wordsOf = (line: unknown): string[] => tokenize(line).filter((t) => !/^\s+$/.test(t));

/** similarity of two token lists */
const alike = (a: string[], b: string[]): number => {
  if (!a.length && !b.length) return 1;
  const shared = diffSeq(a, b).filter((o) => o.type === 'equal').length;
  return (2 * shared) / (a.length + b.length);
};

/** How alike two lines are, 0..1: shared words (in order) against all words. */
export function similarity(x: unknown, y: unknown): number {
  return alike(wordsOf(x), wordsOf(y));
}

/** Most line pairs (removed x added) pairLines compares; larger change blocks are not paired. */
export const MAX_PAIR_CHECKS = 10000;

/**
 * Pairs the removed and added lines of one change block: each removed line goes with the most
 * alike added line after the previous pair (in order), when they share at least `min` of their words.
 * Returns [[removeIndex, addIndex], ...] as positions in the two lists.
 * Large blocks are left unpaired (oldLines.length * newLines.length > maxChecks), and pairing stops
 * once the word comparisons together pass maxCells, so huge changes stay quick.
 */
export function pairLines(
  oldLines: readonly string[],
  newLines: readonly string[],
  min = 0.4,
  { maxChecks = MAX_PAIR_CHECKS, maxCells = MAX_DIFF_CELLS }: { maxChecks?: number; maxCells?: number } = {},
): [number, number][] {
  const pairs: [number, number][] = [];
  if (oldLines.length * newLines.length > maxChecks) return pairs;
  const next = newLines.map(wordsOf);
  let budget = maxCells;
  let from = 0;
  for (let i = 0; i < oldLines.length; i++) {
    const a = wordsOf(oldLines[i]);
    let best = -1;
    let score = min;
    for (let k = from; k < next.length; k++) {
      budget -= (a.length + 1) * (next[k].length + 1);
      if (budget < 0) return pairs;
      const s = alike(a, next[k]);
      if (s >= score && (best === -1 || s > score)) {
        best = k;
        score = s;
      }
    }
    if (best !== -1) {
      pairs.push([i, best]);
      from = best + 1;
    }
  }
  return pairs;
}

/**
 * Rows for showing a text diff.
 * Each row: { type: 'equal' | 'change' | 'remove' | 'add', old?: { num, text, parts? }, new?: { num, text, parts? } }.
 * In a change block, alike removed and added lines are paired as 'change' rows with the changed
 * words marked (parts); lines with no partner are shown side by side without word marks, and the
 * leftovers are plain 'remove' / 'add' rows.
 * When the texts are too large to compare line by line (see diffSeq), the returned array has
 * `tooLarge: true`: every old line is shown removed and every new line added.
 */
export function diffRows(
  oldText: unknown,
  newText: unknown,
  { ignoreWhitespace = false, words = true, maxCells = MAX_DIFF_CELLS }: { ignoreWhitespace?: boolean; words?: boolean; maxCells?: number } = {},
): DiffRows {
  const a = splitLines(oldText);
  const b = splitLines(newText);
  const norm = ignoreWhitespace ? (s: string) => s.replace(/\s+/g, ' ').trim() : (s: string) => s;
  const ops = diffSeq(a, b, (x, y) => norm(x) === norm(y), { maxCells });

  const rows: DiffRow[] = [];
  let removes: number[] = [];
  let adds: number[] = [];
  const line = (lines: string[], i: number, parts?: WordPart[]): DiffLine => ({ num: i + 1, text: lines[i], ...(parts && { parts }) });
  // unpaired lines between two pairs: side by side while both sides have one, then alone
  const zip = (rs: number[], ds: number[]) => {
    for (let k = 0; k < Math.max(rs.length, ds.length); k++) {
      const r = rs[k];
      const d = ds[k];
      if (r !== undefined && d !== undefined) rows.push({ type: 'change', old: line(a, r), new: line(b, d) });
      else if (r !== undefined) rows.push({ type: 'remove', old: line(a, r) });
      else rows.push({ type: 'add', new: line(b, d!) });
    }
  };
  const flush = () => {
    const pairs = words ? pairLines(removes.map((r) => a[r]), adds.map((d) => b[d])) : removes.slice(0, adds.length).map((_, k): [number, number] => [k, k]);
    let ri = 0;
    let di = 0;
    for (const [pr, pd] of pairs) {
      zip(removes.slice(ri, pr), adds.slice(di, pd));
      const r = removes[pr];
      const d = adds[pd];
      const parts = words ? wordDiff(a[r], b[d]) : null;
      rows.push({ type: 'change', old: line(a, r, parts?.old), new: line(b, d, parts?.new) });
      ri = pr + 1;
      di = pd + 1;
    }
    zip(removes.slice(ri), adds.slice(di));
    removes = [];
    adds = [];
  };
  for (const op of ops) {
    if (op.type === 'equal') {
      flush();
      rows.push({ type: 'equal', old: { num: op.a + 1, text: a[op.a] }, new: { num: op.b + 1, text: b[op.b] } });
    } else if (op.type === 'remove') removes.push(op.a);
    else adds.push(op.b);
  }
  flush();
  if (ops.tooLarge) return Object.assign(rows, { tooLarge: true });
  return rows;
}

/** Number of added and removed lines. */
export function countChanges(rows: readonly { type: string }[]): { added: number; removed: number } {
  let added = 0;
  let removed = 0;
  for (const r of rows) {
    if (r.type === 'change') {
      added++;
      removed++;
    } else if (r.type === 'add') added++;
    else if (r.type === 'remove') removed++;
  }
  return { added, removed };
}

/**
 * Splits rows into shown rows and folds of unchanged rows: runs of equal rows longer than
 * 2 * context (+1, so a fold always hides at least 2 rows) keep `context` rows next to each change.
 * Returns [{ fold: false, rows } | { fold: true, rows, start }] in order.
 */
export function foldRows<R extends { type: string } = DiffRow>(rows: R[], context: number | null | undefined = 3): FoldedRows<R>[] {
  if (context === Infinity || context == null) return [{ fold: false, rows }];
  const out: FoldedRows<R>[] = [];
  let k = 0;
  const push = (fold: boolean, list: R[], start?: number) => {
    if (!list.length) return;
    const last = out[out.length - 1];
    if (!fold && last && !last.fold) last.rows.push(...list);
    else out.push(fold ? { fold: true, rows: list, start: start! } : { fold: false, rows: list });
  };
  while (k < rows.length) {
    if (rows[k].type !== 'equal') {
      push(false, [rows[k]]);
      k++;
      continue;
    }
    let end = k;
    while (end < rows.length && rows[end].type === 'equal') end++;
    const run = rows.slice(k, end);
    const keepBefore = k === 0 ? 0 : context; // after a change
    const keepAfter = end === rows.length ? 0 : context; // before a change
    if (run.length - keepBefore - keepAfter >= 2) {
      push(false, run.slice(0, keepBefore));
      push(true, run.slice(keepBefore, run.length - keepAfter), k + keepBefore);
      push(false, run.slice(run.length - keepAfter));
    } else push(false, run);
    k = end;
  }
  return out;
}

/** Field-by-field comparison of two records: [{ key, label, old, new, changed }]. */
export function diffFields<F extends DiffField = DiffField>(
  oldRecord: Record<string, unknown> | null = {},
  newRecord: Record<string, unknown> | null = {},
  fields?: readonly F[],
): (F & { label: F['label'] | string; old: unknown; new: unknown; changed: boolean })[] {
  const list: readonly F[] = fields ?? ([...new Set([...Object.keys(oldRecord ?? {}), ...Object.keys(newRecord ?? {})])].map((key) => ({ key })) as F[]);
  return list.map((f) => {
    const o = oldRecord?.[f.key];
    const n = newRecord?.[f.key];
    const same = f.isEqual ? f.isEqual(o, n) : JSON.stringify(o) === JSON.stringify(n);
    return { ...f, label: f.label ?? f.key, old: o, new: n, changed: !same };
  });
}

/**
 * Indexes of the rows that start a change block (a run of added / removed rows), for "next / previous change".
 */
export function changeStarts(rows: readonly { type: string }[]): number[] {
  const out: number[] = [];
  rows.forEach((r, i) => {
    if (r.type !== 'equal' && (i === 0 || rows[i - 1].type === 'equal')) out.push(i);
  });
  return out;
}

/**
 * A record value as text: numbers with grouping ("12.450.000" in id-ID), dates as a local date (and time when
 * it is not midnight), other objects as JSON. Empty (undefined, null, '') gives ''.
 */
export function formatDiffValue(value: unknown, numberLocale = 'id-ID'): string {
  if (value === undefined || value === null || value === '') return '';
  try {
    if (typeof value === 'number') return Number.isFinite(value) ? new Intl.NumberFormat(numberLocale, { maximumFractionDigits: 10 }).format(value) : String(value);
    if (value instanceof Date) {
      if (Number.isNaN(value.getTime())) return String(value);
      const midnight = value.getHours() === 0 && value.getMinutes() === 0 && value.getSeconds() === 0;
      return value.toLocaleString(numberLocale, midnight ? { day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    }
  } catch {
    // an unknown locale tag: fall back to the plain text
    return String(value);
  }
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}
