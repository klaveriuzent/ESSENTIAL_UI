import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import Button from '../Button/Button.tsx';
import Checkbox from '../Checkbox/Checkbox.tsx';
import CurrencyInput from '../CurrencyInput/CurrencyInput.tsx';
import { formatAmount } from '@klaveriuzent/essential-ui-core/CurrencyInput/currency.js';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { FormItemContext } from '../Form/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import Input from '../Input/Input.tsx';
import Select from '../Select/Select.tsx';
import Tag from '../Tag/Tag.tsx';
import TagInput from '../TagInput/TagInput.tsx';
import { DIMENSIONS, appendBand, bandsInOrder, matchApprovalMatrix, move, newKey, normalizeMatrix, sortBands, validateApprovalMatrix } from '@klaveriuzent/essential-ui-core/ApprovalMatrix/approvalMatrix.js';
import type { FocusEvent, HTMLAttributes, ReactNode } from 'react';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { FormItemContextValue } from '../Form/context.ts';
import type {
  ApprovalBand,
  ApprovalDimension,
  ApprovalDocument,
  ApprovalMatrix as ApprovalMatrixValue,
  ApprovalMatrixInput,
  ApprovalMatrixIssue,
  ApprovalRule,
  ApprovalStep,
} from '@klaveriuzent/essential-ui-core/ApprovalMatrix/approvalMatrix.js';

// the normalized parts get an ApprovalMatrix prefix (ApprovalStep is ApprovalFlow's step type)
export type {
  ApprovalBand as ApprovalMatrixBand,
  ApprovalBandInput,
  ApprovalDimension,
  ApprovalDocument,
  ApprovalLevel,
  ApprovalMatch,
  ApprovalMatrix as ApprovalMatrixValue,
  ApprovalMatrixInput,
  ApprovalMatrixIssue,
  ApprovalRule as ApprovalMatrixRule,
  ApprovalRuleInput,
  ApprovalStep as ApprovalMatrixStep,
  ApprovalStepInput,
  Approver,
} from '@klaveriuzent/essential-ui-core/ApprovalMatrix/approvalMatrix.js';

/** Parts of an ApprovalMatrix (classNames / styles keys; data-slot="approval-matrix-<part>"). */
export type ApprovalMatrixPart = 'root' | 'rule' | 'header' | 'band' | 'range' | 'steps' | 'step' | 'issues' | 'add-band' | 'add-rule' | 'empty' | 'undo' | 'preview';

/** A choice of a rule condition: a plain value or { label, value }. */
export type ApprovalMatrixOption = string | { label: ReactNode; value: string | number };

export interface ApprovalMatrixProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'className' | 'style' | 'children'>,
    PartProps<ApprovalMatrixPart> {
  /** The matrix (JSON-serializable). A band holds amounts over from up to and including to (the first band includes from); to: null = no upper limit */
  value?: ApprovalMatrixInput;
  /** The starting matrix when value is not controlled (same shape as value) */
  defaultValue?: ApprovalMatrixInput;
  /** Every edit, with the whole matrix (normalized, every part has a key) and its problems (validateApprovalMatrix); hold back saving while one has level 'error' */
  onChange?: (value: ApprovalMatrixValue, issues: ApprovalMatrixIssue[]) => void;
  /** Choices per rule condition. A condition can be edited only when it has choices; rules can then be added and removed. Also used for labels when read-only */
  dimensions?: Partial<Record<ApprovalDimension, ApprovalMatrixOption[]>>;
  /** A document whose rule and band are marked "Applies" */
  highlight?: ApprovalDocument;
  /** Shown as text, without inputs or buttons. @default false */
  readOnly?: boolean;
  /** A "Try a document" box on top: enter an amount (and a type etc. when dimensions has choices) to see the rule, band and steps that apply. @default false */
  showPreview?: boolean;
  /** All inputs and buttons disabled. @default false */
  disabled?: boolean;
  /** Money prefix; default from the ConfigProvider locale, else "Rp" */
  currency?: string;
  /** Decimal places of amounts. @default 0 */
  precision?: number;
  /** Own amount format (replaces currency / precision) */
  formatter?: (amount: number) => string;
  /** Group name for screen readers. @default locale.matrix */
  'aria-label'?: string;
  /** Texts: band labels (upTo, over, between), buttons, placeholders, dimensions / anyValue per condition, and issues.<code> per problem (functions get { from, to, index }) */
  locale?: ComponentLocaleProp<'ApprovalMatrix'>;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronLeft, ChevronRight, Plus, Trash2, X };

const DEFAULT_LOCALE = {
  matrix: 'Approval matrix',
  bands: 'Amount bands',
  amount: 'Amount',
  approvers: 'Approvers',
  from: 'Over',
  to: 'Up to',
  noLimit: 'No limit',
  anyAmount: 'Any amount',
  upTo: (a) => `Up to ${a}`,
  over: (a) => `Over ${a}`,
  between: (a, b) => `Over ${a} up to ${b}`,
  addBand: 'Add amount band',
  removeBand: (range) => `Remove band ${range}`,
  moveUp: (range) => `Move band ${range} up`,
  moveDown: (range) => `Move band ${range} down`,
  addStep: 'Step',
  addStepFor: (range) => `Add a step to band ${range}`,
  step: (n) => `Step ${n}`,
  stepTitle: (n, range) => `Step ${n}: role${range ? `, band ${range}` : ''}`,
  stepApprovers: (n, range) => `Step ${n}: approvers${range ? `, band ${range}` : ''}`,
  removeStep: (n, range) => `Remove step ${n}${range ? `, band ${range}` : ''}`,
  stepEarlier: (n, range) => `Move step ${n} earlier${range ? `, band ${range}` : ''}`,
  stepLater: (n, range) => `Move step ${n} later${range ? `, band ${range}` : ''}`,
  titlePlaceholder: 'Role, e.g. Manager',
  approverPlaceholder: 'Name, then Enter',
  anyOne: 'Any one of them',
  parallel: 'All, in parallel',
  noSteps: 'No approval needed',
  applies: 'Applies',
  allDocuments: 'All documents',
  addRule: 'Add rule',
  removeRule: 'Remove rule',
  empty: 'No rules yet',
  undo: 'Undo',
  bandRemoved: (range) => `Band ${range} removed`,
  stepRemoved: (n) => `Step ${n} removed`,
  ruleRemoved: 'Rule removed',
  unsorted: 'The bands are not in amount order',
  sortBands: 'Sort by amount',
  preview: 'Try a document',
  previewHint: 'Enter an amount to see who approves',
  previewNone: 'No rule or band for this document',
  dimensions: { type: 'Document type', costCenter: 'Cost center', category: 'Category' },
  anyValue: { type: 'Any type', costCenter: 'Any cost center', category: 'Any category' },
  issues: {
    'from-missing': 'Enter the lower limit',
    range: 'The upper limit must be above the lower limit',
    'open-middle': 'Only the last band can be without an upper limit',
    gap: ({ from, to }) => `Gap: amounts over ${from} up to ${to} have no band`,
    overlap: ({ from, to }) => `Overlaps the band before (${from} – ${to})`,
    start: ({ to }) => `Amounts below ${to} have no band`,
    end: ({ to }) => `Amounts over ${to} have no band`,
    'no-steps': 'No approver: documents in this band are approved right away',
    'step-empty': ({ index }) => `Step ${index} needs a role or an approver`,
    'no-bands': 'Add at least one amount band',
    duplicate: 'A rule above has the same conditions, so this one is never used',
  },
} satisfies ComponentLocale<'ApprovalMatrix'>;

const NO_ITEM: FormItemContextValue = {};
const optionsOf = (opts: ApprovalMatrixOption[] | undefined): Array<{ label: ReactNode; value: string | number }> => (opts ?? []).map((o) => (typeof o === 'object' ? o : { label: String(o), value: String(o) }));
const muted = 'text-ink/65 dark:text-ink-dark/65';
const ISSUE_TEXT: Record<ApprovalMatrixIssue['level'], string> = { error: 'text-danger-strong dark:text-danger-light', warning: 'text-amber-700 dark:text-warning' };
// how long "Undo" stays after a removal (paused while the pointer or focus is on it)
const UNDO_MS = 8000;
// a new problem is announced once the typing has paused
const ANNOUNCE_MS = 700;
const FOCUSABLE = 'input:not([type="hidden"]):not(:disabled), [role="combobox"]:not([aria-disabled="true"]), button:not(:disabled), [tabindex="0"]';
const esc = (v: string): string => (typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(v) : v.replace(/["\\]/g, '\\$&'));
const ids = (list: Array<string | false | null | undefined>): string | undefined => list.filter(Boolean).join(' ') || undefined;

type ShownIssue = ApprovalMatrixIssue & { id: string; text: string };
interface UndoState {
  text: string;
  prev: ApprovalMatrixValue;
  focus: string[];
}

/**
 * Editor and viewer of approval rules: amount bands (rows) with the approval steps for each
 * (Supervisor, then Manager, then Director...), optionally split by document type, cost center or
 * category. Gaps, overlaps and other problems show inline. Pair it with resolveApprovalMatrix() to
 * get ApprovalFlow items for a document before it is submitted. A removed rule, band or step can be
 * brought back with "Undo" for a few seconds; focus moves to the next one.
 *
 * @param {{rules: {key?, label?, match?: {type?, costCenter?, category?}, bands: {key?, from, to, steps: {key?, title, approvers?: ({name, description?, avatar?}|string)[], mode?: 'all'|'any'}[]}[]}[]}} value / defaultValue
 *        JSON-serializable. A band covers amounts over `from` up to and including `to` (the first band
 *        includes its from); to: null = no upper limit. Steps run in order; the approvers of one step
 *        decide in parallel: all of them (mode 'all') or any one of them ('any'). A match value may be a
 *        string or an array; left out = any. Without named approvers the step title (role) is the approver.
 * @param {(value, issues) => void} onChange  every edit, with the whole (normalized) matrix and its problems
 *        (validateApprovalMatrix); hold back saving while one has level 'error'
 * @param {{type?, costCenter?, category?}} dimensions   choices per condition ((string|{label,value})[]);
 *        a condition can be edited only when it has choices, and rules can be added / removed then
 * @param {{type?, amount?, costCenter?, category?}} highlight   marks the rule and band this document falls in
 * @param {boolean} readOnly                  show as text, without inputs or buttons
 * @param {boolean} showPreview               a "Try a document" box: amount (and conditions) -> the steps that apply
 * @param {boolean} disabled
 * @param {string} currency                   prefix of amounts; default from the ConfigProvider locale, else "Rp"
 * @param {number} precision                  decimal places of amounts, default 0
 * @param {(amount) => string} formatter      own amount format (overrides currency / precision)
 * @param {object} locale                     override texts (see DEFAULT_LOCALE; issues.* per problem code)
 * @param {object} classNames / styles        class / style per part: root, rule, header, band, range, steps, step,
 *        issues, add-band, add-rule, empty, undo, preview (parts carry data-slot="approval-matrix-<part>")
 * Defaults for every ApprovalMatrix can come from <ConfigProvider components={{ ApprovalMatrix: {...} }}>.
 */
export default function ApprovalMatrix(props: ApprovalMatrixProps) {
  const {
  value,
  defaultValue,
  onChange,
  dimensions,
  highlight,
  readOnly = false,
  showPreview = false,
  disabled = false,
  currency: currencyProp,
  precision = 0,
  formatter,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabel,
  ...rest
  } = useComponentProps('ApprovalMatrix', props);
  const slot = slots('approval-matrix', { className, style, classNames, styles });
  const { ChevronLeft, ChevronRight, Plus, Trash2, X } = useIcons(ICONS);
  const locale = useComponentLocale('ApprovalMatrix', DEFAULT_LOCALE, localeProp);
  const [inner, setInner] = useState<ApprovalMatrixInput>(() => defaultValue ?? { rules: [{ key: 'r0', match: {}, bands: [{ key: 'r0-b0', from: 0, to: null, steps: [] }] }] });
  const current = value !== undefined ? value : inner;
  const matrix = useMemo(() => normalizeMatrix(current), [current]);
  const issues = useMemo(() => validateApprovalMatrix(matrix), [matrix]);
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  // steps added in this session that were not left yet: their "needs a role" problem waits until then
  const [fresh, setFresh] = useState<ReadonlySet<string>>(() => new Set());
  const [undo, setUndo] = useState<UndoState | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const focusNext = useRef<string[] | null>(null);
  const [previewDoc, setPreviewDoc] = useState<ApprovalDocument>({});
  const previewHit = useMemo(() => (showPreview && previewDoc.amount != null ? matchApprovalMatrix(matrix, previewDoc) : null), [matrix, showPreview, previewDoc]);
  // the document marked "Applies": highlight, else the one in the preview box
  const highlightHit = useMemo(() => (highlight ? matchApprovalMatrix(matrix, highlight) : null), [matrix, highlight]);
  const hit = highlight ? highlightHit : previewHit;

  const fmt = useFormatLocale();
  const currency = currencyProp === undefined ? (fmt.currencySymbol ?? 'Rp') : currencyProp;
  const sep = { group: fmt.groupSeparator ?? '.', decimal: fmt.decimalSeparator ?? ',' };
  const money = (n: number): string => (formatter ? formatter(n) : `${currency ? `${currency} ` : ''}${formatAmount(n, { precision, ...sep })}`);
  const rangeText = (b: ApprovalBand, i: number): string => {
    if (b.from === null) return b.to === null ? '…' : locale.upTo(money(b.to));
    if (i === 0 && b.from === 0) return b.to === null ? locale.anyAmount : locale.upTo(money(b.to));
    return b.to === null ? locale.over(money(b.from)) : locale.between(money(b.from), money(b.to));
  };
  const issueText = (issue: ApprovalMatrixIssue): string => {
    const t = locale.issues?.[issue.code] ?? DEFAULT_LOCALE.issues[issue.code] ?? issue.code;
    if (typeof t !== 'function') return t;
    const p = issue.params ?? {};
    return t({ from: p.from == null ? '' : money(p.from), to: p.to == null ? '' : money(p.to), index: (p.index ?? 0) + 1 });
  };

  const editable = !readOnly;
  const dims = DIMENSIONS.filter((d) => dimensions?.[d]);
  const canEditRules = editable && dims.length > 0;

  // problems as shown: with an id (aria-describedby) and their text; a fresh step's empty role waits
  const shown: ShownIssue[] = issues
    .map((x, n) => ({ ...x, id: `${uid}-issue-${n}`, text: issueText(x) }))
    .filter((x) => {
      if (x.code !== 'step-empty' || !fresh.size) return true;
      const band = matrix.rules.find((r) => r.key === x.ruleKey)?.bands.find((b) => b.key === x.key);
      const step = band?.steps[x.params?.index ?? -1];
      return !(step && fresh.has(step.key));
    });

  // ---- announce new problems once, politely, after typing pauses ----
  const [live, setLive] = useState('');
  const seen = useRef<Set<string> | null>(null);
  const pending = useRef<Set<string>>(new Set());
  // one line per problem: where it is, then its text (the same text in two bands counts twice)
  const textsKey = shown.map((x) => `${x.ruleKey}|${x.key ?? ''}|${x.code}|${x.params?.index ?? ''}\t${x.text}`).join('\n');
  useEffect(() => {
    const lines = new Set(textsKey ? textsKey.split('\n') : []);
    const before = seen.current;
    seen.current = lines;
    if (!before) return; // the first render: nothing changed yet
    // new lines wait until typing pauses; a line that went away meanwhile is not read
    for (const l of lines) if (!before.has(l)) pending.current.add(l);
    for (const l of pending.current) if (!lines.has(l)) pending.current.delete(l);
    if (!pending.current.size) return;
    const t = setTimeout(() => {
      setLive([...pending.current].map((l) => l.slice(l.indexOf('\t') + 1)).join('. '));
      pending.current.clear();
    }, ANNOUNCE_MS);
    return () => clearTimeout(t);
  }, [textsKey]);

  // ---- focus after adding / removing: the element asked for, else the next one in the list ----
  useEffect(() => {
    const list = focusNext.current;
    focusNext.current = null;
    const root = rootRef.current;
    if (!list || !root) return;
    for (const sel of list) {
      const el = root.querySelector<HTMLElement>(sel);
      const target = el && (el.matches(FOCUSABLE) ? el : el.querySelector<HTMLElement>(FOCUSABLE));
      if (target) {
        target.focus();
        return;
      }
    }
  }, [matrix]);

  // ---- undo after a removal ----
  const stopUndoTimer = () => {
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = null;
  };
  const startUndoTimer = () => {
    stopUndoTimer();
    undoTimer.current = setTimeout(() => setUndo(null), UNDO_MS);
  };
  useEffect(() => stopUndoTimer, []);

  const ruleSel = (rk: string) => `[data-am-rule="${esc(rk)}"]`;
  const bandSel = (rk: string, bk: string) => `${ruleSel(rk)} [data-am-band="${esc(bk)}"]`;
  const stepSel = (rk: string, bk: string, sk: string) => `${bandSel(rk, bk)} [data-am-step="${esc(sk)}"]`;
  const fieldSel = (scope: string, field: string) => `${scope} [data-am-field="${field}"]`;

  // ---- updates (always on the normalized matrix) ----
  const set = (next: ApprovalMatrixValue) => {
    if (value === undefined) setInner(next);
    onChange?.(next, validateApprovalMatrix(next));
  };
  const removed = (text: string, focusAfter: string[], focusOnUndo: string[]) => {
    setUndo({ text, prev: matrix, focus: focusOnUndo });
    startUndoTimer();
    focusNext.current = focusAfter;
  };
  const restore = () => {
    if (!undo) return;
    stopUndoTimer();
    setUndo(null);
    focusNext.current = undo.focus;
    set(undo.prev);
  };
  const leaveStep = (key: string) => (e: FocusEvent<HTMLElement>) => {
    if (!fresh.has(key) || e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setFresh((f) => {
      const next = new Set(f);
      next.delete(key);
      return next;
    });
  };
  const setRules = (fn: (rules: ApprovalRule[]) => ApprovalRule[]) => set({ ...matrix, rules: fn(matrix.rules) });
  const setRule = (rk: string, fn: (rule: ApprovalRule) => ApprovalRule) => setRules((rules) => rules.map((r) => (r.key === rk ? fn(r) : r)));
  const setBands = (rk: string, fn: (bands: ApprovalBand[]) => ApprovalBand[]) => setRule(rk, (r) => ({ ...r, bands: fn(r.bands) }));
  const setBand = (rk: string, bk: string, fn: (band: ApprovalBand) => ApprovalBand) => setBands(rk, (bands) => bands.map((b) => (b.key === bk ? fn(b) : b)));
  const setSteps = (rk: string, bk: string, fn: (steps: ApprovalStep[]) => ApprovalStep[]) => setBand(rk, bk, (b) => ({ ...b, steps: fn(b.steps) }));
  const setStep = (rk: string, bk: string, sk: string, patch: Partial<ApprovalStep>) => setSteps(rk, bk, (steps) => steps.map((s) => (s.key === sk ? { ...s, ...patch } : s)));

  const labelOf = (d: ApprovalDimension, v: string): ReactNode => optionsOf(dimensions?.[d]).find((o) => String(o.value) === String(v))?.label ?? v;

  const conditions = (rule: ApprovalRule, describedBy?: string) => {
    if (canEditRules) {
      return (
        <div className="flex flex-wrap items-center gap-2" data-am-field="conditions">
          {dims.map((d) => (
            <Select
              key={d}
              mode="multiple"
              size="small"
              className="w-52"
              options={optionsOf(dimensions?.[d])}
              value={rule.match[d] ?? []}
              placeholder={locale.anyValue?.[d]}
              aria-label={locale.dimensions?.[d]}
              aria-describedby={describedBy}
              disabled={disabled}
              onChange={(v: Array<string | number> | undefined) =>
                setRule(rule.key, (r) => {
                  const match = { ...r.match };
                  if (v?.length) match[d] = v.map(String);
                  else delete match[d];
                  return { ...r, match };
                })
              }
            />
          ))}
        </div>
      );
    }
    const used = DIMENSIONS.filter((d) => rule.match[d]?.length);
    if (!used.length) return <span className="text-sm font-medium">{locale.allDocuments}</span>;
    return (
      <div className="flex flex-wrap items-center gap-1.5 text-sm">
        {used.map((d) => (
          <span key={d} className="inline-flex flex-wrap items-center gap-1">
            <span className={muted}>{locale.dimensions?.[d]}:</span>
            {(rule.match[d] ?? []).map((v) => (
              <Tag key={v} color="processing">
                {labelOf(d, v)}
              </Tag>
            ))}
          </span>
        ))}
      </div>
    );
  };

  const stepsView = (band: ApprovalBand) => {
    if (!band.steps.length) return <span className={cx('text-sm', muted)}>{locale.noSteps}</span>;
    return (
      <ol {...slot('steps', 'flex flex-wrap items-center gap-1.5')}>
        {band.steps.map((s, i) => (
          <li key={s.key} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-ink/45 dark:text-ink-dark/45" />}
            <div {...slot('step', 'flex items-start gap-2 rounded-md border border-line bg-surface px-2 py-1 text-sm dark:border-line-dark dark:bg-surface-dark')}>
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary-strong dark:bg-primary/25 dark:text-primary-light" aria-hidden="true">
                {i + 1}
              </span>
              <span className="sr-only">{locale.step(i + 1)}: </span>
              <div className="min-w-0">
                <div className="font-medium">{s.title || s.approvers.map((a) => a.name).join(', ')}</div>
                {s.title && s.approvers.length > 0 && <div className={cx('text-xs', muted)}>{s.approvers.map((a) => a.name).join(', ')}</div>}
                {s.approvers.length > 1 && (
                  <div className={cx('text-xs italic', muted)}>{s.mode === 'any' ? locale.anyOne : locale.parallel}</div>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
    );
  };

  const removeStep = (rule: ApprovalRule, band: ApprovalBand, i: number) => {
    const s = band.steps[i];
    const near = band.steps[i + 1] ?? band.steps[i - 1];
    const scope = bandSel(rule.key, band.key);
    removed(locale.stepRemoved(i + 1), [near ? fieldSel(stepSel(rule.key, band.key, near.key), 'title') : fieldSel(scope, 'add-step')], [fieldSel(stepSel(rule.key, band.key, s.key), 'title')]);
    setSteps(rule.key, band.key, (st) => st.filter((x) => x.key !== s.key));
  };
  const addStep = (rule: ApprovalRule, band: ApprovalBand) => {
    const key = newKey('step');
    setFresh((f) => new Set(f).add(key));
    focusNext.current = [fieldSel(stepSel(rule.key, band.key, key), 'title')];
    setSteps(rule.key, band.key, (st) => [...st, { key, title: '', approvers: [], mode: 'all' }]);
  };

  const stepsEdit = (rule: ApprovalRule, band: ApprovalBand, range: string, bandIssues: ShownIssue[]) => (
    <ol {...slot('steps', 'flex flex-wrap items-center gap-1.5')}>
      {band.steps.map((s, i) => {
        const n = i + 1;
        const stepIssues = bandIssues.filter((x) => x.code === 'step-empty' && x.params?.index === i);
        const describedBy = ids(stepIssues.map((x) => x.id));
        return (
          <li key={s.key} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-ink/45 dark:text-ink-dark/45" />}
            <div data-am-step={s.key} onBlur={leaveStep(s.key)} {...slot('step', 'w-72 space-y-1.5 rounded-md border border-line bg-page p-2 dark:border-line-dark dark:bg-page-dark')}>
              <div className="flex items-center gap-1">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary-strong dark:bg-primary/25 dark:text-primary-light" aria-hidden="true">
                  {n}
                </span>
                <Input
                  size="small"
                  className="min-w-0 flex-1"
                  value={s.title}
                  placeholder={locale.titlePlaceholder}
                  aria-label={locale.stepTitle(n, range)}
                  aria-describedby={describedBy}
                  data-am-field="title"
                  disabled={disabled}
                  status={stepIssues.length ? 'error' : undefined}
                  onChange={(e) => setStep(rule.key, band.key, s.key, { title: e.target.value })}
                />
                <Button type="text" size="small" icon={<ChevronLeft />} aria-label={locale.stepEarlier(n, range)} title={locale.stepEarlier(n, range)} disabled={disabled || i === 0} onClick={() => setSteps(rule.key, band.key, (st) => move(st, i, i - 1))} />
                <Button
                  type="text"
                  size="small"
                  icon={<ChevronRight />}
                  aria-label={locale.stepLater(n, range)}
                  title={locale.stepLater(n, range)}
                  disabled={disabled || i === band.steps.length - 1}
                  onClick={() => setSteps(rule.key, band.key, (st) => move(st, i, i + 1))}
                />
                {/* the dangerous button keeps 8px from the move buttons */}
                <Button type="text" danger size="small" className="ml-1" icon={<X />} aria-label={locale.removeStep(n, range)} title={locale.removeStep(n, range)} disabled={disabled} onClick={() => removeStep(rule, band, i)} />
              </div>
              <TagInput
                size="small"
                value={s.approvers.map((a) => a.name)}
                placeholder={locale.approverPlaceholder}
                aria-label={locale.stepApprovers(n, range)}
                aria-describedby={describedBy}
                disabled={disabled}
                onChange={(names: string[]) => setStep(rule.key, band.key, s.key, { approvers: names.map((name) => s.approvers.find((a) => a.name === name) ?? { name }) })}
              />
              {s.approvers.length > 1 && (
                <Checkbox className="text-xs" checked={s.mode === 'any'} disabled={disabled} onChange={(e) => setStep(rule.key, band.key, s.key, { mode: e.target.checked ? 'any' : 'all' })}>
                  {locale.anyOne}
                </Checkbox>
              )}
            </div>
          </li>
        );
      })}
      <li className="flex items-center gap-1.5">
        {band.steps.length > 0 && <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-ink/45 dark:text-ink-dark/45" />}
        <Button
          type="dashed"
          size="small"
          icon={<Plus />}
          aria-label={locale.addStepFor(range)}
          aria-describedby={ids(bandIssues.filter((x) => x.code === 'no-steps').map((x) => x.id))}
          data-am-field="add-step"
          disabled={disabled}
          onClick={() => addStep(rule, band)}
        >
          {locale.addStep}
        </Button>
      </li>
    </ol>
  );

  const rangeEdit = (rule: ApprovalRule, band: ApprovalBand, bandIssues: ShownIssue[]) => {
    const err = (field: 'from' | 'to') => (bandIssues.some((x) => x.field === field && x.level === 'error') ? 'error' : undefined);
    const about = (field: 'from' | 'to') => ids(bandIssues.filter((x) => x.field === field).map((x) => x.id));
    const curr = currency || null;
    return (
      <div className="grid gap-1.5">
        <label className={cx('min-w-0 text-xs', muted)}>
          {locale.from}
          <CurrencyInput size="small" className="mt-0.5" prefix={curr} precision={precision} value={band.from} status={err('from')} aria-describedby={about('from')} data-am-field="from" disabled={disabled} onChange={(v: number | null) => setBand(rule.key, band.key, (b) => ({ ...b, from: v }))} />
        </label>
        <label className={cx('min-w-0 text-xs', muted)}>
          {locale.to}
          <CurrencyInput
            size="small"
            className="mt-0.5"
            prefix={curr}
            precision={precision}
            value={band.to}
            placeholder={locale.noLimit}
            status={err('to')}
            aria-describedby={about('to')}
            data-am-field="to"
            disabled={disabled}
            onChange={(v: number | null) => setBand(rule.key, band.key, (b) => ({ ...b, to: v }))}
          />
        </label>
      </div>
    );
  };

  // each message has an id: the fields it is about point to it with aria-describedby
  const issueList = (list: ShownIssue[]) =>
    list.length > 0 && (
      <ul {...slot('issues', 'mt-1.5 space-y-0.5 text-xs')}>
        {list.map((x) => (
          <li key={x.id} id={x.id} className={ISSUE_TEXT[x.level]}>
            {x.text}
          </li>
        ))}
      </ul>
    );

  const removeBand = (rule: ApprovalRule, i: number, range: string) => {
    const band = rule.bands[i];
    const near = rule.bands[i + 1] ?? rule.bands[i - 1];
    removed(locale.bandRemoved(range), [near ? bandSel(rule.key, near.key) : fieldSel(ruleSel(rule.key), 'add-band')], [bandSel(rule.key, band.key)]);
    setBands(rule.key, (bs) => bs.filter((b) => b.key !== band.key));
  };
  const addBand = (rule: ApprovalRule) => {
    const next = appendBand(rule.bands);
    const band = next[next.length - 1];
    focusNext.current = [fieldSel(bandSel(rule.key, band.key), 'to')];
    setBands(rule.key, () => next);
  };
  const removeRule = (i: number) => {
    const rule = matrix.rules[i];
    const near = matrix.rules[i + 1] ?? matrix.rules[i - 1];
    removed(locale.ruleRemoved, [near ? ruleSel(near.key) : '[data-am-field="add-rule"]'], [ruleSel(rule.key)]);
    setRules((rules) => rules.filter((r) => r.key !== rule.key));
  };
  const addRule = () => {
    const key = newKey('rule');
    focusNext.current = [fieldSel(ruleSel(key), 'conditions'), ruleSel(key)];
    setRules((rules) => [...rules, { key, match: {}, bands: [{ key: newKey('band'), from: 0, to: null, steps: [] }] }]);
  };

  const ruleView = (rule: ApprovalRule, ruleIndex: number) => {
    const ruleIssues = shown.filter((x) => x.ruleKey === rule.key);
    const ownIssues = ruleIssues.filter((x) => x.key === null);
    const activeRule = hit?.rule.key === rule.key;
    const unsorted = !bandsInOrder(rule.bands);
    const unsortedId = `${uid}-unsorted-${ruleIndex}`;
    return (
      <section
        key={rule.key}
        data-am-rule={rule.key}
        aria-label={rule.label ?? undefined}
        {...slot('rule', cx('overflow-hidden rounded-lg border bg-surface text-ink dark:bg-surface-dark dark:text-ink-dark', activeRule ? 'border-primary/60' : 'border-line dark:border-line-dark'))}
      >
        <header {...slot('header', 'flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-page px-3 py-2 dark:border-line-dark dark:bg-page-dark')}>
          {rule.label && <span className="text-sm font-semibold">{rule.label}</span>}
          {conditions(rule, ids(ownIssues.filter((x) => x.code === 'duplicate').map((x) => x.id)))}
          {canEditRules && matrix.rules.length > 1 && (
            <Button type="text" danger size="small" icon={<Trash2 />} className="ml-auto" aria-label={`${locale.removeRule}: ${rule.label ?? ruleIndex + 1}`} disabled={disabled} onClick={() => removeRule(ruleIndex)}>
              {locale.removeRule}
            </Button>
          )}
        </header>
        {ownIssues.length > 0 && <div className="px-3 pt-2">{issueList(ownIssues)}</div>}
        {unsorted && (
          // bands out of amount order (after editing a lower limit): one click puts them back in order
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 pt-2 text-xs">
            <span id={unsortedId} className={ISSUE_TEXT.warning}>
              {locale.unsorted}
            </span>
            {editable && (
              <Button size="small" aria-describedby={unsortedId} disabled={disabled} onClick={() => setBands(rule.key, (bs) => sortBands(bs))}>
                {locale.sortBands}
              </Button>
            )}
          </div>
        )}
        {rule.bands.length > 0 && (
          // headings for the eye; each band is a named list item with named fields
          <div aria-hidden="true" className={cx('hidden gap-x-4 border-b border-line px-3 py-1.5 text-xs font-medium md:grid md:grid-cols-[14rem_minmax(0,1fr)] dark:border-line-dark', muted)}>
            <span>{locale.amount}</span>
            <span>{locale.approvers}</span>
          </div>
        )}
        <ol aria-label={locale.bands}>
          {rule.bands.map((band, i) => {
            const bandIssues = ruleIssues.filter((x) => x.key === band.key);
            const range = rangeText(band, i);
            const active = activeRule && hit?.band?.key === band.key;
            return (
              <li
                key={band.key}
                data-am-band={band.key}
                {...slot(
                  'band',
                  cx(
                    'grid gap-x-4 gap-y-2 border-b border-line px-3 py-3 last:border-b-0 md:grid-cols-[14rem_minmax(0,1fr)_auto] dark:border-line-dark',
                    active && 'bg-primary/[0.06] dark:bg-primary/15'
                  )
                )}
              >
                <div {...slot('range', 'min-w-0')}>
                  {editable ? (
                    rangeEdit(rule, band, bandIssues)
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 text-sm font-medium tabular-nums">
                      {range}
                      {active && <Tag color="processing">{locale.applies}</Tag>}
                    </div>
                  )}
                  {editable && active && (
                    <Tag color="processing" className="mt-1.5">
                      {locale.applies}
                    </Tag>
                  )}
                  {issueList(bandIssues.filter((x) => x.field !== 'steps'))}
                </div>
                <div className="min-w-0">
                  {editable ? stepsEdit(rule, band, range, bandIssues) : stepsView(band)}
                  {issueList(bandIssues.filter((x) => x.field === 'steps'))}
                </div>
                {/* bands follow their amounts, so there is no manual reordering (it would only make overlaps) */}
                {editable && (
                  <div className="flex items-start">
                    <Button type="text" danger size="small" icon={<Trash2 />} aria-label={locale.removeBand(range)} title={locale.removeBand(range)} disabled={disabled} onClick={() => removeBand(rule, i, range)} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        {editable && (
          // full-width footer button, so the hover covers the whole bar
          <div {...slot('add-band', 'border-t border-line dark:border-line-dark')}>
            <Button type="text" block icon={<Plus />} className="h-9 rounded-none" data-am-field="add-band" disabled={disabled} onClick={() => addBand(rule)}>
              {locale.addBand}
            </Button>
          </div>
        )}
      </section>
    );
  };

  const preview = showPreview && (
    <section aria-label={locale.preview} {...slot('preview', 'space-y-2 rounded-lg border border-line bg-surface p-3 text-ink dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark')}>
      <div className="text-sm font-semibold">{locale.preview}</div>
      <div className="flex flex-wrap items-center gap-2">
        {dims.map((d) => (
          <Select
            key={d}
            size="small"
            className="w-44"
            allowClear
            options={optionsOf(dimensions?.[d])}
            value={previewDoc[d] ?? undefined}
            placeholder={locale.anyValue?.[d]}
            aria-label={locale.dimensions?.[d]}
            onChange={(v: string | number | undefined) => setPreviewDoc((doc) => ({ ...doc, [d]: v ?? null }))}
          />
        ))}
        <CurrencyInput
          size="small"
          className="w-48"
          prefix={currency || null}
          precision={precision}
          value={previewDoc.amount == null ? null : Number(previewDoc.amount)}
          aria-label={locale.amount}
          onChange={(v: number | null) => setPreviewDoc((doc) => ({ ...doc, amount: v }))}
        />
      </div>
      <div aria-live="polite">
        {previewDoc.amount == null ? (
          <p className={cx('text-sm', muted)}>{locale.previewHint}</p>
        ) : previewHit?.band ? (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-sm font-medium tabular-nums">
              {previewHit.rule.label && <span>{previewHit.rule.label} ·</span>}
              {rangeText(previewHit.band, previewHit.bandIndex)}
            </div>
            {stepsView(previewHit.band)}
          </div>
        ) : (
          <p className={cx('text-sm', muted)}>{locale.previewNone}</p>
        )}
      </div>
    </section>
  );

  return (
    <FormItemContext.Provider value={NO_ITEM}>
      <div ref={rootRef} role="group" aria-label={ariaLabel ?? locale.matrix} {...rest} {...slot('root', 'space-y-3')}>
        {preview}
        {matrix.rules.length ? matrix.rules.map(ruleView) : <p {...slot('empty', cx('text-sm', muted))}>{locale.empty}</p>}
        {/* without conditions there is one rule at most; an empty matrix can still start it */}
        {(canEditRules || (editable && matrix.rules.length === 0)) && (
          <Button
            className={slot.cls('add-rule')}
            style={slot.sty('add-rule')}
            type="dashed"
            block
            icon={<Plus />}
            data-am-field="add-rule"
            disabled={disabled}
            onClick={addRule}
          >
            {locale.addRule}
          </Button>
        )}
        {/* the "removed" note with Undo; a status region, so the removal is announced without moving focus */}
        <div role="status" className="sticky bottom-2 z-10" style={undo ? undefined : { marginTop: 0 }}>
          {undo && (
            <div
              {...slot('undo', 'flex items-center justify-between gap-3 rounded-md border border-line bg-surface px-3 py-1.5 text-sm text-ink shadow-md dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark')}
              onMouseEnter={stopUndoTimer}
              onMouseLeave={startUndoTimer}
              onFocus={stopUndoTimer}
              onBlur={startUndoTimer}
            >
              <span>{undo.text}</span>
              <Button type="link" size="small" onClick={restore}>
                {locale.undo}
              </Button>
            </div>
          )}
        </div>
        {/* new problems, read once after typing pauses */}
        <div className="sr-only" aria-live="polite" data-am-live="">
          {live}
        </div>
      </div>
    </FormItemContext.Provider>
  );
}
