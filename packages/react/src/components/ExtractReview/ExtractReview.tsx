import { useEffect, useId, useRef, useState } from 'react';
import { Check, Eye, EyeOff, Loader2, Pencil, RotateCcw, WandSparkles, X, ZoomIn, ZoomOut } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import Button from '../Button/Button.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { useControlled } from '../Form/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import {
  acceptAbove,
  blockingFields,
  boxStyle,
  checkEdited,
  confidenceLevel,
  countDecisions,
  decisionOf,
  editText,
  pendingAbove,
  resultValues,
} from '@klaveriuzent/essential-ui-core/ExtractReview/extractReviewUtils.js';
import type { HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { EditError, ExtractedField, FieldDecision, FieldDecisions, ReviewStatus } from '@klaveriuzent/essential-ui-core/ExtractReview/extractReviewUtils.js';

export type { FieldDecision, FieldDecisions, ReviewStatus };

/** Parts of an ExtractReview (classNames / styles keys; data-slot="extract-review-<part>"). */
export type ExtractReviewPart = 'root' | 'preview' | 'box' | 'panel' | 'header' | 'body' | 'field' | 'label' | 'value' | 'actions' | 'footer';

/** Confidence level of a field. */
export type ConfidenceLevel = 'high' | 'medium' | 'low';

/** One field your extraction returned. */
export interface ExtractReviewField extends ExtractedField {
  /** Unique key (the key in decisions and in the submitted values) */
  key: string;
  /** Field name */
  label: string;
  /** The value read from the document */
  value?: unknown;
  /** Confidence between 0 and 1 */
  confidence?: number | null;
  /** Source box in percent of the page (0–100) */
  bbox?: { x: number; y: number; w: number; h: number };
  /** Type for editing: number / money read 1,250,000 back as a number and refuse other text; date is edited as dd/mm/yyyy (loose typing) and saved as yyyy-mm-dd; npwp needs 15 or 16 digits. @default 'text' */
  type?: 'text' | 'number' | 'money' | 'date' | 'npwp';
  /** Formats the value for display */
  render?: (value: unknown) => ReactNode;
  /** Own check of a corrected value (after the type check); return a message to keep the edit box open */
  validate?: (value: unknown) => ReactNode | null | undefined | false;
}

/** The document shown on the left. */
export interface ExtractReviewDocument {
  /** URL of the page image or PDF */
  src: string;
  /** image (boxes line up exactly) or pdf (in a frame). @default 'image' */
  type?: 'image' | 'pdf';
  /** Accessible name of the document */
  alt?: string;
}

/** What fieldRender gets besides the field. */
export interface ExtractReviewFieldInfo {
  /** The decision made so far ({ status: 'pending' } without one) */
  decision: FieldDecision;
  /** Confidence level */
  level: ConfidenceLevel;
  /** The value to show: the corrected one when edited, else the extracted one */
  value: unknown;
}

export interface ExtractReviewProps<T extends ExtractReviewField = ExtractReviewField>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onSubmit' | 'defaultValue' | 'title' | 'className' | 'style' | 'children'>,
    PartProps<ExtractReviewPart> {
  /** A page image (boxes line up exactly) or a PDF in a frame */
  document?: ExtractReviewDocument;
  /** Your own preview instead of document; boxes are placed over it */
  preview?: ReactNode;
  /** What the app's OCR / AI service read: value, a 0–1 confidence, the source bbox in percent of the page, type for editing (number / money read 1,250,000), render for display. @default [] */
  fields?: T[];
  /** Decision per field ({ [key]: { status, value? } }) */
  value?: FieldDecisions;
  /** Decision per field at the start. @default {} */
  defaultValue?: FieldDecisions;
  /** Every decision, with all decisions */
  onChange?: (decisions: FieldDecisions) => void;
  /** Confidence for "accept all" and the high level. @default 0.85 */
  threshold?: number;
  /** Values of the accepted and edited fields */
  onSubmit?: (values: Record<string, unknown>, decisions: FieldDecisions) => void;
  /** Height of the document area. @default 520 */
  previewHeight?: number | string;
  /** Panel title. @default locale.title */
  title?: ReactNode;
  /** Texts: title, document, reviewed(done, total), acceptAbove(n, pct), accept, edit, reject, undo, save, cancel, submit(n), status, level, unknownConfidence, was, empty, noSource, dateHint, invalidDate(suggestion?), invalidNumber, invalidNpwp, needsReview(n), acceptedAll(n), undoAll, close, loading, error, retry, noFields, zoomIn, zoomOut, hideDocument, showDocument */
  locale?: ComponentLocaleProp<'ExtractReview'>;
  /** Own content of a field row (label, confidence, value); the Accept / Edit / Reject buttons and the edit box stay */
  fieldRender?: { f(field: T, info: ExtractReviewFieldInfo): ReactNode }['f'];
  /** Pending fields that must get a decision before onSubmit runs: low confidence only, every pending field, or none. Submitting earlier lists them with links. @default 'low' */
  requireReview?: 'low' | 'all' | 'none';
  /** The document is still being read: the panel shows a loading state */
  loading?: boolean;
  /** Reading failed: true for the default text or your own message; shown with "Try again" when onRetry is set */
  error?: ReactNode;
  /** Shows a "Try again" button next to error */
  onRetry?: () => void;
  /** Shown when fields is empty. @default locale.noFields */
  empty?: ReactNode;
  /** Start with the document hidden (e.g. on narrow screens), so the fields come first. @default false */
  defaultPreviewCollapsed?: boolean;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, Eye, EyeOff, Loader2, Pencil, RotateCcw, WandSparkles, X, ZoomIn, ZoomOut };

const DEFAULT_LOCALE = {
  title: 'Extracted fields',
  document: 'Document',
  reviewed: (done, total) => `${done} of ${total} reviewed`,
  acceptAbove: (n, pct) => `Accept ${n} at ${pct}% or more`,
  accept: 'Accept',
  edit: 'Edit',
  reject: 'Reject',
  undo: 'Undo',
  save: 'Save',
  cancel: 'Cancel',
  submit: (n) => `Use ${n} ${n === 1 ? 'field' : 'fields'}`,
  status: { accepted: 'Accepted', edited: 'Edited', rejected: 'Rejected', pending: 'To review' },
  level: { high: 'high confidence', medium: 'medium confidence', low: 'low confidence' },
  unknownConfidence: 'confidence unknown',
  was: 'was',
  empty: 'empty',
  noSource: 'No source marked',
  dateHint: 'Format: dd/mm/yyyy',
  invalidDate: (suggestion) => (suggestion ? `This date does not exist. Did you mean ${suggestion}?` : 'Enter the date as dd/mm/yyyy, e.g. 03/12/2026'),
  invalidNumber: 'Enter a number, e.g. 1,250,000.50',
  invalidNpwp: 'An NPWP has 15 or 16 digits',
  needsReview: (n) => `${n} ${n === 1 ? 'field needs' : 'fields need'} a decision first:`,
  acceptedAll: (n) => `${n} ${n === 1 ? 'field' : 'fields'} accepted`,
  undoAll: 'Undo all',
  close: 'Close',
  loading: 'Reading the document…',
  error: 'The document could not be read.',
  retry: 'Try again',
  noFields: 'No fields were read. Fill them in yourself.',
  zoomIn: 'Zoom in on the document',
  zoomOut: 'Zoom out of the document',
  hideDocument: 'Hide document',
  showDocument: 'Show document',
} satisfies ComponentLocale<'ExtractReview'>;

// colors per confidence level for the source boxes and the badges
const LEVEL: Record<ConfidenceLevel, { box: string; dot: string; text: string }> = {
  high: { box: 'border-success bg-success/10', dot: 'bg-success', text: 'text-success dark:text-success-light' },
  medium: { box: 'border-amber-700 bg-warning/15 dark:border-warning', dot: 'bg-warning', text: 'text-amber-700 dark:text-warning' },
  low: { box: 'border-danger bg-danger/10', dot: 'bg-danger', text: 'text-danger dark:text-danger-light' },
};

// no confidence given: neutral colors (it still counts as low for requireReview, so someone looks at it)
const UNKNOWN = { box: 'border-ink/60 bg-ink/5 dark:border-ink-dark/60 dark:bg-ink-dark/5', dot: 'bg-ink/50 dark:bg-ink-dark/50', text: 'text-ink/65 dark:text-ink-dark/65' };
const hasConfidence = (c: number | null | undefined): c is number => typeof c === 'number' && !Number.isNaN(c);

const STATUS_TAG: Record<Exclude<ReviewStatus, 'pending'>, string> = {
  accepted: 'bg-success/12 text-success-strong dark:text-success-light',
  edited: 'bg-primary/12 text-primary-strong dark:text-primary-light',
  rejected: 'bg-danger/10 text-danger-strong dark:text-danger-light',
};

const iconButton = (tone: 'accept' | 'reject' | 'neutral') =>
  cx(
    'flex size-9 cursor-pointer items-center justify-center rounded-md transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none pointer-coarse:size-11',
    tone === 'accept' && 'text-success hover:bg-success/12 dark:text-success-light',
    tone === 'reject' && 'text-danger hover:bg-danger/10 dark:text-danger-light',
    tone === 'neutral' && 'text-ink/65 hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark'
  );

const show = (field: ExtractReviewField, value: unknown): ReactNode => {
  if (value === undefined || value === null || value === '') return null;
  return field.render ? field.render(value) : String(value);
};

/**
 * Review of fields filled automatically from a document (e.g. a vendor quotation read by an AI or
 * OCR service of your app): the document on the left with a box on each field's source, the fields
 * on the right with their confidence, to accept, correct or reject one by one, or all at once above
 * a threshold. Pointing at a field lights up its box, and the other way round.
 *
 * The component does not read documents itself; give it what your extraction returned.
 *
 * @param {{ src, type?: 'image' | 'pdf', alt? }} document   page image (boxes line up exactly) or a PDF in a frame
 * @param {React.ReactNode} preview   your own preview instead of `document`; boxes are placed over it
 * @param {{ key, label, value, confidence, bbox?: { x, y, w, h }, type?: 'text'|'number'|'money'|'date'|'npwp', validate?, render? }[]} fields
 *                                    bbox in percent of the page (0–100)
 * @param {object} value / defaultValue / onChange(decisions)   { [key]: { status, value? } }
 * @param {number} threshold          confidence for "accept all" and the high level (default 0.85)
 * @param {(values, decisions) => void} onSubmit   values of the accepted and corrected fields
 * @param {number|string} previewHeight   height of the document area (default 520)
 * @param {'low'|'all'|'none'} requireReview   pending fields that need a decision before onSubmit (default 'low')
 * @param {boolean} loading / {ReactNode} error / {() => void} onRetry / {ReactNode} empty   loading, failed and empty states
 * @param {boolean} defaultPreviewCollapsed   start with the document hidden (default false)
 * @param {(field, info: { decision, level, value }) => ReactNode} fieldRender   own content of a field row (label,
 *                                    confidence and value); the Accept / Edit / Reject buttons and the edit box stay
 * @param {object} classNames / styles   class / style per part: root, preview, box, panel, header, body, field,
 *                                    label, value, actions, footer (parts carry data-slot="extract-review-<part>")
 * Defaults for every ExtractReview can come from <ConfigProvider components={{ ExtractReview: {...} }}>.
 */
export default function ExtractReview<T extends ExtractReviewField = ExtractReviewField>(props: ExtractReviewProps<T>) {
  const {
    document: doc,
    preview,
    fields = [],
    value: valueProp,
    defaultValue = {},
    onChange,
    threshold = 0.85,
    onSubmit,
    previewHeight = 520,
    title,
    fieldRender,
    requireReview = 'low',
    loading = false,
    error,
    onRetry,
    empty,
    defaultPreviewCollapsed = false,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('ExtractReview', props);
  const slot = slots('extract-review', { className, style, classNames, styles });
  const { Check, Eye, EyeOff, Loader2, Pencil, RotateCcw, WandSparkles, X, ZoomIn, ZoomOut } = useIcons(ICONS);
  const locale = useComponentLocale('ExtractReview', DEFAULT_LOCALE, localeProp);
  const [decisions, setDecisionsState] = useControlled(valueProp, defaultValue);
  const [hot, setHot] = useState<string | null>(null); // field key under the pointer or focus
  const [editing, setEditing] = useState<{ key: string; text: string; error?: ReactNode } | null>(null);
  const [tried, setTried] = useState(false); // submit was pressed while fields still needed a decision
  const [bulk, setBulk] = useState<string[] | null>(null); // keys accepted by the last "accept all"
  const [boxStop, setBoxStop] = useState<string | null>(null); // the one box in the Tab order
  const [zoom, setZoom] = useState(1);
  const [collapsed, setCollapsed] = useState(defaultPreviewCollapsed);
  const rowRefs = useRef<Partial<Record<string, HTMLLIElement | null>>>({});
  const boxRefs = useRef<Partial<Record<string, HTMLButtonElement | null>>>({});
  const headerRef = useRef<HTMLDivElement | null>(null);
  const summaryRef = useRef<HTMLDivElement | null>(null);
  // focus to move after the next render: a row, an action button in a row, or a header control
  const focusNext = useRef<{ key?: string; action: string } | null>(null);
  const baseId = useId();

  useEffect(() => {
    const next = focusNext.current;
    if (!next) return;
    focusNext.current = null;
    if (next.action === 'accept-all' || next.action === 'undo-all') {
      const el = headerRef.current?.querySelector<HTMLElement>(`[data-action="${next.action}"]`) ?? rowRefs.current[fields[0]?.key ?? ''];
      return el?.focus();
    }
    if (next.action === 'summary') return summaryRef.current?.focus();
    const row = next.key == null ? null : rowRefs.current[next.key];
    const target = next.action === 'row' ? row : row?.querySelector<HTMLElement>(`[data-action="${next.action}"]`);
    (target ?? row)?.focus();
  });

  const setDecisions = (next: FieldDecisions) => {
    setDecisionsState(next);
    onChange?.(next);
  };
  const decide = (key: string, decision: FieldDecision | null) => {
    const next = { ...decisions };
    if (decision) next[key] = decision;
    else delete next[key];
    setDecisions(next);
  };

  const levels = { high: threshold, low: Math.min(0.6, threshold) };
  const counts = countDecisions(fields, decisions);
  const above = pendingAbove(fields, decisions, threshold);
  const values = resultValues(fields, decisions);
  const usable = Object.keys(values).length;
  const blocking = blockingFields(fields, decisions, requireReview, levels);
  const busy = loading || !!error;

  const errorText = (e: EditError): string =>
    e.code === 'date' ? locale.invalidDate(e.suggestion) : e.code === 'npwp' ? locale.invalidNpwp : locale.invalidNumber;

  const saveEdit = () => {
    if (!editing) return;
    const field = fields.find((f) => f.key === editing.key);
    const checked = checkEdited(editing.text, field?.type);
    if ('error' in checked) return setEditing({ ...editing, error: errorText(checked.error) });
    const own = field?.validate?.(checked.value);
    if (own) return setEditing({ ...editing, error: own });
    decide(editing.key, { status: 'edited', value: checked.value });
    setEditing(null);
    focusNext.current = { key: editing.key, action: 'undo' };
  };
  const cancelEdit = () => {
    if (editing) focusNext.current = { key: editing.key, action: 'edit' };
    setEditing(null);
  };

  const acceptAll = () => {
    const next = acceptAbove(fields, decisions, threshold);
    setBulk(Object.keys(next).filter((k) => decisionOf(decisions, k).status === 'pending'));
    setDecisions(next);
    focusNext.current = { action: 'undo-all' };
  };
  const undoAll = () => {
    const next = { ...decisions };
    for (const k of bulk ?? []) if (next[k]?.status === 'accepted') delete next[k];
    setDecisions(next);
    setBulk(null);
    focusNext.current = { action: 'accept-all' };
  };

  const submit = () => {
    if (busy) return;
    if (blocking.length) {
      setTried(true);
      focusNext.current = { action: 'summary' };
      return;
    }
    onSubmit?.(values, decisions);
  };

  const scroll = (el: Element | null | undefined) => el?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  // a box picked by click or Enter: the field row takes focus (and is read out), not only scrolled to
  const focusRow = (key: string) => {
    setHot(key);
    const row = rowRefs.current[key];
    row?.focus({ preventScroll: true });
    scroll(row);
  };
  const focusBox = (key: string) => {
    setHot(key);
    if (boxRefs.current[key]) setBoxStop(key);
    scroll(boxRefs.current[key]);
  };

  const boxed = fields.filter((f) => boxStyle(f.bbox));
  const stop = boxed.some((f) => f.key === boxStop) ? boxStop : (boxed[0]?.key ?? null);
  // the boxes are one Tab stop; arrows move between them
  const onBoxKey = (e: KeyboardEvent<HTMLButtonElement>, key: string) => {
    const i = boxed.findIndex((f) => f.key === key);
    const to =
      e.key === 'ArrowRight' || e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? boxed.length - 1 : null;
    if (to == null) return;
    e.preventDefault();
    const target = boxed[(to + boxed.length) % boxed.length];
    if (!target) return;
    setBoxStop(target.key);
    boxRefs.current[target.key]?.focus();
  };

  // plain text of a value for screen reader names
  const plain = (f: ExtractReviewField, v: unknown): string => {
    if (v === undefined || v === null || v === '') return locale.empty;
    const r = f.render ? f.render(v) : v;
    return typeof r === 'string' || typeof r === 'number' ? String(r) : String(v);
  };

  const height = typeof previewHeight === 'number' ? `${previewHeight}px` : previewHeight;
  const previewId = `${baseId}-doc`;
  // part classes once per render, not per field
  const boxBase = slot.cls('box', 'absolute cursor-pointer rounded-[3px] border-2 transition-[background-color,box-shadow,opacity] focus-visible:outline-none');
  const boxUserStyle = styles?.box;
  const fieldBase = slot.cls('field', 'flex items-start gap-3 px-4 py-2.5 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary');
  const fieldStyle = slot.sty('field');
  const labelProps = slot('label', 'flex items-center gap-2 text-xs text-ink/65 dark:text-ink-dark/65');
  const valueBase = slot.cls('value', 'mt-0.5 font-medium break-words');
  const valueStyle = slot.sty('value');
  const actionsProps = slot('actions', 'flex shrink-0 items-center gap-0.5 pt-1');
  const toolButton = cx(iconButton('neutral'), 'disabled:cursor-not-allowed disabled:opacity-40');

  return (
    <div {...rest} {...slot('root', 'grid gap-4 text-sm text-ink lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] dark:text-ink-dark')}>
      {/* document with the source boxes */}
      <div className={cx('flex min-w-0 flex-col gap-1.5', collapsed && 'lg:hidden')}>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-expanded={!collapsed}
            aria-controls={previewId}
            onClick={() => setCollapsed((c) => !c)}
            className="flex min-h-9 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-medium text-ink/75 hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none pointer-coarse:min-h-11 dark:text-ink-dark/75 dark:hover:bg-white/10"
          >
            {collapsed ? <Eye className="size-4" aria-hidden="true" /> : <EyeOff className="size-4" aria-hidden="true" />}
            {collapsed ? locale.showDocument : locale.hideDocument}
          </button>
          {!collapsed && (
            <div className="ml-auto flex items-center gap-0.5">
              <button type="button" className={toolButton} aria-label={locale.zoomOut} title={locale.zoomOut} disabled={zoom <= 0.5} onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}>
                <ZoomOut className="size-4" />
              </button>
              <span className="w-11 text-center text-xs text-ink/65 tabular-nums dark:text-ink-dark/65">{Math.round(zoom * 100)}%</span>
              <button type="button" className={toolButton} aria-label={locale.zoomIn} title={locale.zoomIn} disabled={zoom >= 3} onClick={() => setZoom((z) => Math.min(3, z + 0.25))}>
                <ZoomIn className="size-4" />
              </button>
            </div>
          )}
        </div>
        <div
          id={previewId}
          hidden={collapsed}
          {...slot('preview', 'overflow-auto rounded-lg border border-line bg-page dark:border-line-dark dark:bg-page-dark', { maxHeight: height })}
        >
          <div className="relative" style={zoom === 1 ? undefined : { width: `${zoom * 100}%` }}>
            {preview ??
              (doc?.type === 'pdf' ? (
                <iframe src={doc.src} title={doc.alt ?? locale.document} className="block w-full border-0 bg-white" style={{ height }} />
              ) : (
                <img src={doc?.src} alt={doc?.alt ?? locale.document} className="block h-auto w-full bg-white select-none" draggable={false} />
              ))}
            {boxed.map((f) => {
              const pos = boxStyle(f.bbox);
              if (!pos) return null;
              const level = confidenceLevel(f.confidence, levels);
              const status = decisionOf(decisions, f.key).status;
              const on = hot === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  ref={(el) => {
                    boxRefs.current[f.key] = el;
                  }}
                  tabIndex={f.key === stop ? 0 : -1}
                  aria-label={`${f.label}: ${show(f, f.value) ?? locale.empty}, ${hasConfidence(f.confidence) ? `${Math.round(Number(f.confidence) * 100)}% ${locale.level[level]}` : locale.unknownConfidence}, ${locale.status[status]}`}
                  onPointerEnter={() => setHot(f.key)}
                  onPointerLeave={() => setHot((h) => (h === f.key ? null : h))}
                  onFocus={() => {
                    setHot(f.key);
                    setBoxStop(f.key);
                  }}
                  onKeyDown={(e) => onBoxKey(e, f.key)}
                  onClick={() => focusRow(f.key)}
                  data-slot="extract-review-box"
                  className={cx(
                    boxBase,
                    // to review: dashed in the confidence color; accepted / edited: solid green; rejected: faint
                    status === 'rejected'
                      ? 'border-dashed border-ink/40 bg-transparent opacity-50 dark:border-ink-dark/40'
                      : status === 'pending'
                        ? cx('border-dashed', (hasConfidence(f.confidence) ? LEVEL[level] : UNKNOWN).box)
                        : 'border-solid border-success bg-success/15',
                    on && 'z-10 opacity-100 ring-4 ring-primary/30'
                  )}
                  style={boxUserStyle ? { ...pos, ...boxUserStyle } : pos}
                >
                  {on && (
                    <span className="pointer-events-none absolute bottom-full left-0 mb-1 rounded bg-neutral-800 px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap text-white shadow dark:bg-neutral-600">
                      {f.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* fields to review */}
      <div {...slot('panel', 'flex min-w-0 flex-col overflow-hidden rounded-lg border border-line bg-surface dark:border-line-dark dark:bg-surface-dark', { maxHeight: height })}>
        <div ref={headerRef} {...slot('header', 'border-b border-line px-4 py-3 dark:border-line-dark')}>
          <div className="flex items-center gap-2">
            <WandSparkles className="size-4 text-primary dark:text-primary-light" aria-hidden="true" />
            <h3 className="font-semibold">{title ?? locale.title}</h3>
            <span className="ml-auto text-xs text-ink/65 dark:text-ink-dark/65" aria-live="polite" aria-atomic="true">
              {locale.reviewed(counts.reviewed, counts.total)}
            </span>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10" aria-hidden="true">
            <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${counts.total ? (counts.reviewed / counts.total) * 100 : 0}%` }} />
          </div>
          {above > 0 && !busy && (
            <Button data-action="accept-all" size="small" className="mt-2.5" icon={<Check />} onClick={acceptAll}>
              {locale.acceptAbove(above, Math.round(threshold * 100))}
            </Button>
          )}
          {bulk && bulk.length > 0 && (
            <div role="status" className="mt-2.5 flex items-center gap-2 rounded-md bg-success/10 px-2.5 py-1 text-xs">
              <Check className="size-3.5 shrink-0 text-success dark:text-success-light" aria-hidden="true" />
              <span className="flex-1">{locale.acceptedAll(bulk.length)}</span>
              <Button data-action="undo-all" size="small" type="text" icon={<RotateCcw />} onClick={undoAll}>
                {locale.undoAll}
              </Button>
              <button
                type="button"
                className={iconButton('neutral')}
                aria-label={locale.close}
                title={locale.close}
                onClick={() => {
                  setBulk(null);
                  focusNext.current = { key: fields[0]?.key, action: 'row' };
                }}
              >
                <X className="size-4" />
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div role="status" aria-busy="true" className="flex min-h-0 flex-1 flex-col gap-3 px-4 py-4">
            <span className="flex items-center gap-2 text-ink/65 dark:text-ink-dark/65">
              <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              {locale.loading}
            </span>
            {[0, 1, 2].map((i) => (
              <span key={i} className="block h-9 rounded-md bg-black/[0.05] motion-safe:animate-pulse dark:bg-white/[0.06]" aria-hidden="true" />
            ))}
          </div>
        ) : error ? (
          <div role="alert" className="flex flex-col items-start gap-2 px-4 py-4">
            <span className="text-danger-strong dark:text-danger-light">{error === true ? locale.error : error}</span>
            {onRetry && (
              <Button size="small" icon={<RotateCcw />} onClick={onRetry}>
                {locale.retry}
              </Button>
            )}
          </div>
        ) : fields.length === 0 ? (
          <p className="px-4 py-4 text-ink/65 dark:text-ink-dark/65">{empty ?? locale.noFields}</p>
        ) : (
          <ul {...slot('body', 'min-h-0 flex-1 divide-y divide-line overflow-y-auto dark:divide-line-dark')}>
            {fields.map((f, i) => {
              const d = decisionOf(decisions, f.key);
              const level = confidenceLevel(f.confidence, levels);
              const on = hot === f.key;
              const isEditing = editing?.key === f.key;
              const current = d.status === 'edited' ? d.value : f.value;
              const shown = show(f, current);
              const known = hasConfidence(f.confidence);
              const tone = known ? LEVEL[level] : UNKNOWN;
              const pct = known ? `${Math.round(Number(f.confidence) * 100)}%` : null;
              const confidenceText = pct ? `${pct} ${locale.level[level]}` : locale.unknownConfidence;
              const hintId = `${baseId}-h${i}`;
              const errId = `${baseId}-e${i}`;
              const editError = isEditing ? editing.error : null;
              return (
                <li
                  key={f.key}
                  ref={(el) => {
                    rowRefs.current[f.key] = el;
                  }}
                  tabIndex={-1}
                  aria-label={`${f.label}: ${plain(f, current)}, ${confidenceText}, ${locale.status[d.status]}`}
                  onPointerEnter={() => setHot(f.key)}
                  onPointerLeave={() => setHot((h) => (h === f.key ? null : h))}
                  onFocus={() => focusBox(f.key)}
                  data-slot="extract-review-field"
                  className={cx(fieldBase, on ? 'bg-primary/[0.06]' : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]')}
                  style={fieldStyle}
                >
                  <div className="min-w-0 flex-1">
                    {fieldRender && !isEditing ? (
                      fieldRender(f, { decision: d, level, value: current })
                    ) : (
                      <>
                        <div {...labelProps}>
                          <span className="truncate">{f.label}</span>
                          <span className={cx('flex shrink-0 items-center gap-1 tabular-nums', tone.text)} title={known ? locale.level[level] : undefined}>
                            <span className={cx('size-1.5 rounded-full', tone.dot)} aria-hidden="true" />
                            {pct ? (
                              <>
                                {pct}
                                <span className="sr-only"> {locale.level[level]}</span>
                              </>
                            ) : (
                              locale.unknownConfidence
                            )}
                          </span>
                          {!f.bbox && <span className="shrink-0 italic">· {locale.noSource}</span>}
                          {d.status !== 'pending' && (
                            <span className={cx('ml-auto shrink-0 rounded px-1.5 py-px text-[11px] font-medium', STATUS_TAG[d.status])}>{locale.status[d.status]}</span>
                          )}
                        </div>
                        {isEditing ? (
                          <form
                            className="mt-1"
                            noValidate
                            onSubmit={(e) => {
                              e.preventDefault();
                              saveEdit();
                            }}
                          >
                            <div className="flex flex-wrap items-center gap-1.5">
                              <input
                                autoFocus
                                value={editing.text}
                                onChange={(e) => setEditing({ key: f.key, text: e.target.value })}
                                onKeyDown={(e) => e.key === 'Escape' && cancelEdit()}
                                aria-label={f.label}
                                aria-invalid={editError ? true : undefined}
                                aria-describedby={cx(editError ? errId : null, f.type === 'date' && hintId) || undefined}
                                inputMode={f.type === 'number' || f.type === 'money' ? 'decimal' : f.type === 'npwp' ? 'numeric' : undefined}
                                placeholder={f.type === 'date' ? 'dd/mm/yyyy' : undefined}
                                className={cx(
                                  'h-9 min-w-0 flex-1 basis-32 rounded-md border bg-surface px-2 text-sm ring-2 outline-none dark:bg-surface-dark',
                                  editError ? 'border-danger ring-danger/20' : 'border-primary ring-primary/20'
                                )}
                              />
                              <Button size="small" type="primary" htmlType="submit">
                                {locale.save}
                              </Button>
                              <Button size="small" onClick={cancelEdit}>
                                {locale.cancel}
                              </Button>
                            </div>
                            {f.type === 'date' && (
                              <p id={hintId} className="mt-1 text-xs text-ink/65 dark:text-ink-dark/65">
                                {locale.dateHint}
                              </p>
                            )}
                            {editError && (
                              <p id={errId} role="alert" className="mt-1 text-xs text-danger-strong dark:text-danger-light">
                                {editError}
                              </p>
                            )}
                          </form>
                        ) : (
                          <p data-slot="extract-review-value" className={cx(valueBase, d.status === 'rejected' && 'line-through')} style={valueStyle}>
                            {shown ?? <span className="font-normal text-ink/65 italic dark:text-ink-dark/65">{locale.empty}</span>}
                          </p>
                        )}
                        {d.status === 'edited' && !isEditing && (
                          <p className="text-xs text-ink/65 dark:text-ink-dark/65">
                            {locale.was}: <span className="line-through">{show(f, f.value) ?? locale.empty}</span>
                          </p>
                        )}
                      </>
                    )}
                  </div>
                  {!isEditing && (
                    <div {...actionsProps}>
                      {d.status === 'pending' ? (
                        <>
                          <button
                            type="button"
                            data-action="accept"
                            className={iconButton('accept')}
                            aria-label={`${locale.accept}: ${f.label}`}
                            title={locale.accept}
                            onClick={() => {
                              decide(f.key, { status: 'accepted' });
                              focusNext.current = { key: f.key, action: 'undo' };
                            }}
                          >
                            <Check className="size-4" />
                          </button>
                          <button
                            type="button"
                            data-action="edit"
                            className={iconButton('neutral')}
                            aria-label={`${locale.edit}: ${f.label}`}
                            title={locale.edit}
                            onClick={() => setEditing({ key: f.key, text: editText(f.value, f.type) })}
                          >
                            <Pencil className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            data-action="reject"
                            className={iconButton('reject')}
                            aria-label={`${locale.reject}: ${f.label}`}
                            title={locale.reject}
                            onClick={() => {
                              decide(f.key, { status: 'rejected' });
                              focusNext.current = { key: f.key, action: 'undo' };
                            }}
                          >
                            <X className="size-4" />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          data-action="undo"
                          className={iconButton('neutral')}
                          aria-label={`${locale.undo}: ${f.label}`}
                          title={locale.undo}
                          onClick={() => {
                            decide(f.key, null);
                            focusNext.current = { key: f.key, action: 'accept' };
                          }}
                        >
                          <RotateCcw className="size-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {onSubmit && (
          <div {...slot('footer', 'flex flex-col items-stretch gap-2 border-t border-line px-4 py-2.5 dark:border-line-dark')}>
            {tried && blocking.length > 0 && (
              <div ref={summaryRef} tabIndex={-1} role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-xs focus-visible:outline-2 focus-visible:outline-danger">
                <p className="font-medium text-danger-strong dark:text-danger-light">{locale.needsReview(blocking.length)}</p>
                <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                  {blocking.map((f) => (
                    <li key={f.key}>
                      <button
                        type="button"
                        className="cursor-pointer text-primary-strong underline underline-offset-2 hover:no-underline focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none dark:text-primary-light"
                        onClick={() => focusRow(f.key)}
                      >
                        {f.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex justify-end">
              <Button type="primary" disabled={busy || (!usable && !blocking.length)} onClick={submit}>
                {locale.submit(usable)}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
