import { useEffect, useId, useRef, useState } from 'react';
import { Check, Info, Loader2, WandSparkles, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import Button from '../Button/Button.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import Popover from '../Popover/Popover.tsx';
import { acceptsOnShortcut, acceptsOnTab, completionOf, confidenceLevel, percent, remaining } from '@klaveriuzent/essential-ui-core/AISuggestion/aiSuggestionUtils.js';
import type { HTMLAttributes, ReactNode } from 'react';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';

/** Parts of an AISuggestion (classNames / styles keys; data-slot="ai-suggestion-<part>"). */
export type AISuggestionPart =
  | 'root'
  | 'icon'
  | 'label'
  | 'title'
  | 'badge'
  | 'value'
  | 'confidence'
  | 'reason'
  | 'actions'
  | 'accept'
  | 'why'
  | 'dismiss'
  | 'undo'
  | 'hint'
  | 'status'
  | 'reveal';

/** Parts of an AISuggestion.Group (classNames / styles keys; data-slot="ai-suggestion-group-<part>"). */
export type AISuggestionGroupPart =
  | 'root'
  | 'header'
  | 'icon'
  | 'title'
  | 'badge'
  | 'toolbar'
  | 'status'
  | 'undo'
  | 'list'
  | 'item'
  | 'item-title'
  | 'value'
  | 'confidence'
  | 'actions'
  | 'accept'
  | 'why'
  | 'dismiss'
  | 'empty';

export interface AISuggestionProps<V = unknown>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'className' | 'style' | 'children'>,
    PartProps<AISuggestionPart> {
  /** The suggested value (passed to onAccept) */
  value?: V;
  /** How to show the suggested value. @default the value as text */
  label?: ReactNode;
  /** The current value: shown as a correction "old → new" */
  current?: unknown;
  /** Why, shown in the Why? popover; a short text (up to 80 characters) also shows in the inline line */
  reason?: ReactNode;
  /** Where it comes from, shown in the Why? popover, e.g. "12 similar POs" */
  source?: ReactNode;
  /** Confidence 0–1, shown in words with the percentage ("High confidence (92%)") */
  confidence?: number;
  /** When accepted; "Accepted: <value>" then shows in its place */
  onAccept?: { f(value: V | undefined): void }['f'];
  /** When the user undoes an accept; previous is `current`, or the bound input's text before the accept. Shows the Undo button */
  onUndo?: { f(value: V | undefined, previous: unknown): void }['f'];
  /** When dismissed; the suggestion then hides */
  onDismiss?: () => void;
  /** inline: a slim line under a field; callout: a box with a title. @default 'inline' */
  variant?: 'inline' | 'callout';
  /** Callout heading. @default locale.suggestion */
  title?: ReactNode;
  /** Input id: Alt+Enter accepts, Tab accepts once the user has typed the start of the suggestion, Escape dismisses */
  for?: string;
  /** Controlled visibility */
  open?: boolean;
  /** Show a message in place of the suggestion: loading, error (with Try again when onRetry is set) or empty */
  status?: 'loading' | 'error' | 'empty';
  /** "Try again" on status="error" */
  onRetry?: () => void;
  /** onRequest: show a "Show AI suggestion" button first, so the user decides before seeing it. @default 'auto' */
  reveal?: 'auto' | 'onRequest';
  /** Texts: suggestion, accept, dismiss, why, whyTitle, confidence, source, tabHint, shortcutHint, accepted, undo, undone, confidenceHigh/Medium/Low, loading, error, retry, empty, reveal, ... */
  locale?: ComponentLocaleProp<'AISuggestion'>;
}

/** One suggestion of an AISuggestion.Group. */
export interface AISuggestionItem {
  /** Unique key */
  key: string | number;
  /** The field or row it is for */
  title?: ReactNode;
  /** The suggested value */
  value?: unknown;
  /** How to show the value. @default the value as text */
  label?: ReactNode;
  /** The current value: shown as a correction "old → new" */
  current?: unknown;
  /** Why, shown in the Why? popover */
  reason?: ReactNode;
  /** Where it comes from */
  source?: ReactNode;
  /** Confidence 0–1 */
  confidence?: number;
}

export interface AISuggestionGroupProps<T extends AISuggestionItem = AISuggestionItem>
  extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'className' | 'style' | 'children'>,
    PartProps<AISuggestionGroupPart> {
  /** Suggestions per field or row. @default [] */
  items?: T[];
  /** When an item is accepted */
  onAccept?: { f(item: T): void }['f'];
  /** When an item is dismissed */
  onDismiss?: { f(item: T): void }['f'];
  /** Accept all at once; without it onAccept runs per item */
  onAcceptAll?: { f(items: T[]): void }['f'];
  /** When the user undoes the last accept: one item, or every item of "Accept all" at once. Shows the Undo button */
  onUndo?: { f(items: T[]): void }['f'];
  /** Box title. @default 'n AI suggestions' */
  title?: ReactNode;
  /** Draw one row's content yourself; origin is the built-in content, accept() / dismiss() decide that item */
  itemRender?: { f(item: T, info: { origin: ReactNode; accept: () => void; dismiss: () => void }): ReactNode }['f'];
  /** Texts (same keys as AISuggestion) */
  locale?: ComponentLocaleProp<'AISuggestion'>;
}

type AISuggestionTexts = ComponentLocale<'AISuggestion'>;

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, Info, Loader2, WandSparkles, X };

const DEFAULT_LOCALE = {
  suggestion: 'AI suggestion',
  from: 'from',
  to: 'to',
  accept: 'Accept',
  dismiss: 'Dismiss',
  why: 'Why?',
  whyTitle: 'Why this suggestion',
  confidence: 'Confidence',
  source: 'Based on',
  tabHint: 'Tab to accept',
  suggestions: (n) => `${n} AI ${n === 1 ? 'suggestion' : 'suggestions'}`,
  acceptAll: 'Accept all',
  dismissAll: 'Dismiss all',
  allDone: 'All suggestions handled.',
  shortcutHint: 'Alt+Enter to accept',
  accepted: 'Accepted',
  dismissed: 'Dismissed',
  undo: 'Undo',
  undone: 'Accept undone',
  acceptedCount: (n) => `${n} ${n === 1 ? 'suggestion' : 'suggestions'} accepted`,
  left: (n) => `${n} ${n === 1 ? 'suggestion' : 'suggestions'} left`,
  confidenceHigh: 'High confidence',
  confidenceMedium: 'Medium confidence',
  confidenceLow: 'Low confidence',
  loading: 'Looking for an AI suggestion…',
  error: 'The AI suggestion could not be loaded.',
  retry: 'Try again',
  empty: 'No suggestion. Choose it yourself.',
  reveal: 'Show AI suggestion',
} satisfies AISuggestionTexts;

const show = (v: unknown): string => (v == null ? '' : String(v));

/** Text of a node for names and announcements: strings and numbers only. */
const nodeText = (node: ReactNode): string => (typeof node === 'string' || typeof node === 'number' ? String(node) : '');

/** "High confidence (92%)"; '' without a confidence. */
function confidenceText(confidence: number | undefined, locale: AISuggestionTexts): string {
  const level = confidenceLevel(confidence);
  if (!level) return '';
  const word = level === 'high' ? locale.confidenceHigh : level === 'medium' ? locale.confidenceMedium : locale.confidenceLow;
  return `${word} (${percent(confidence)})`;
}

// a short reason shows right in the inline line; a longer one only in the Why? popover
const SHORT_REASON = 80;

const LIVE = 'sr-only';

/** Reason, source and confidence in the "Why?" popover. */
function WhyContent({ reason, source, confidence, locale }: { reason?: ReactNode; source?: ReactNode; confidence?: number; locale: AISuggestionTexts }) {
  return (
    <div className="space-y-2 text-sm">
      {reason && <p>{reason}</p>}
      {(source || confidence != null) && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs text-ink/65 dark:text-ink-dark/65">
          {confidence != null && (
            <>
              <dt>{locale.confidence}</dt>
              <dd className="font-medium text-ink/80 tabular-nums dark:text-ink-dark/80">{confidenceText(confidence, locale)}</dd>
            </>
          )}
          {source && (
            <>
              <dt>{locale.source}</dt>
              <dd className="text-ink/80 dark:text-ink-dark/80">{source}</dd>
            </>
          )}
        </dl>
      )}
    </div>
  );
}

// 24 px high chips; on touch screens the hit area grows to 44 px without moving the layout
const chipButton =
  "relative inline-flex h-6 min-w-6 cursor-pointer items-center justify-center gap-1 rounded-md px-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11 pointer-coarse:after:-translate-1/2 pointer-coarse:after:content-['']";
const quietChip = 'text-ink/75 hover:bg-black/5 hover:text-ink dark:text-ink-dark/75 dark:hover:bg-white/10 dark:hover:text-ink-dark';
const acceptChip = 'text-primary-strong hover:bg-primary/10 dark:text-primary-light';
const badgeClass = 'rounded bg-primary/15 px-1 py-px text-[10px] font-medium text-primary-strong dark:text-primary-light';

/** The suggested value, or "current → suggested" for a correction. */
function Value({ current, label, locale }: { current: unknown; label: ReactNode; locale: AISuggestionTexts }) {
  if (current == null || current === '') return <span className="font-medium text-ink dark:text-ink-dark">{label}</span>;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {/* del / ins are not announced by most screen readers: "from Rp 1.000 to Rp 1.200" */}
      <span className="sr-only">{locale.from} </span>
      <del className="text-ink/65 decoration-danger/60 dark:text-ink-dark/65">{show(current)}</del>
      <span aria-hidden="true" className="text-ink/65 dark:text-ink-dark/65">
        →
      </span>
      <span className="sr-only"> {locale.to} </span>
      <ins className="font-medium text-ink no-underline dark:text-ink-dark">{label}</ins>
    </span>
  );
}

type FocusTarget = 'field' | 'undo' | 'accept' | null;

/**
 * A value suggested by an AI or rules service of your app, next to the field or row it is for:
 * accept it, dismiss it, or read why. The component only shows what you give it and marks it as an AI suggestion.
 *
 * With `for` (the id of an input), Alt+Enter in that input accepts the suggestion, Tab accepts it once the user
 * has typed its start (Tab in an empty input only moves on), and Escape dismisses it. The shortcut hint is
 * linked to the input with aria-describedby.
 *
 * After accept, "Accepted: <value>" shows in the same place, with Undo when onUndo is set.
 *
 * @param {*} value                 the suggested value, passed to onAccept
 * @param {React.ReactNode} label   how to show it (default: the value as text)
 * @param {*} current               the field's current value: shows a correction "current → suggested"
 * @param {React.ReactNode} reason  why, shown in the "Why?" popover (a short text also in the line)
 * @param {React.ReactNode} source  where it comes from, e.g. "12 similar POs"
 * @param {number} confidence       0–1, shown in words with the percentage
 * @param {(value) => void} onAccept
 * @param {(value, previous) => void} onUndo   undo an accept: restore previous
 * @param {() => void} onDismiss
 * @param {'inline'|'callout'} variant   inline: a slim line under a field; callout: a box with a title
 * @param {React.ReactNode} title   callout heading
 * @param {string} for              id of the input to bind Alt+Enter / Tab / Escape to
 * @param {boolean} open            controlled visibility (default: hides itself after dismiss)
 * @param {'loading'|'error'|'empty'} status   a message in place of the suggestion
 * @param {() => void} onRetry      "Try again" on status="error"
 * @param {'auto'|'onRequest'} reveal   onRequest: a "Show AI suggestion" button first
 * @param {object} classNames / styles   class / style per part: root, icon, label, title, badge, value, confidence,
 *                                       reason, actions, accept, why, dismiss, undo, hint, status, reveal
 *                                       (data-slot="ai-suggestion-<part>")
 * Defaults for every AISuggestion can come from <ConfigProvider components={{ AISuggestion: {...} }}>.
 */
export default function AISuggestion<V = unknown>(props: AISuggestionProps<V>) {
  const {
    value,
    label,
    current,
    reason,
    source,
    confidence,
    onAccept,
    onUndo,
    onDismiss,
    variant = 'inline',
    title,
    for: forId,
    open: openProp,
    status,
    onRetry,
    reveal = 'auto',
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('AISuggestion', props);
  const slot = slots('ai-suggestion', { className, style, classNames, styles });
  const { Check, Info, Loader2, WandSparkles, X } = useIcons(ICONS);
  const locale = useComponentLocale('AISuggestion', DEFAULT_LOCALE, localeProp);
  const hintId = `${useId()}-hint`;
  const [phase, setPhase] = useState<'open' | 'accepted' | 'dismissed'>('open');
  const [revealed, setRevealed] = useState(false);
  const [fieldText, setFieldText] = useState('');
  const [announce, setAnnounce] = useState('');
  const previous = useRef<unknown>(undefined);
  const focusNext = useRef<FocusTarget>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const acceptRef = useRef<HTMLButtonElement | null>(null);
  const undoRef = useRef<HTMLButtonElement | null>(null);

  const visible = openProp ?? phase !== 'dismissed';
  const accepted = visible && phase === 'accepted';
  const asking = reveal === 'onRequest' && !revealed;
  // the suggestion itself is on screen and its keys work
  const active = visible && !accepted && !status && !asking;
  const shown = label ?? show(value);
  const valueText = nodeText(label) || show(value);
  const named = (action: string) => (valueText ? `${action}: ${valueText}` : undefined);

  const field = () => (forId && typeof document !== 'undefined' ? document.getElementById(forId) : null);

  const accept = () => {
    const el = field();
    previous.current = current !== undefined ? current : el && 'value' in el ? (el as HTMLInputElement).value : undefined;
    focusNext.current = el ? (document.activeElement === el ? null : 'field') : 'undo';
    setPhase('accepted');
    setAnnounce(`${locale.accepted}: ${valueText}`);
    onAccept?.(value);
  };
  const undo = () => {
    focusNext.current = field() ? 'field' : 'accept';
    setPhase('open');
    setAnnounce(locale.undone);
    onUndo?.(value, previous.current);
  };
  const dismiss = () => {
    const el = field();
    focusNext.current = el && document.activeElement !== el ? 'field' : null;
    setPhase('dismissed');
    onDismiss?.();
  };
  const handlers = useRef<{ accept: () => void; dismiss: () => void; value: V | undefined; active: boolean } | null>(null);
  handlers.current = { accept, dismiss, value, active };

  // move focus after accept / undo / dismiss so it never falls back to the page
  useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    if (target === 'field') field()?.focus();
    else if (target === 'undo') (undoRef.current ?? rootRef.current)?.focus();
    else acceptRef.current?.focus();
  });

  // announce a suggestion when it appears (the live region is already in the page) and status messages
  // (a suggestion is announced once per value, so Undo keeps its own message)
  const statusText = status === 'loading' ? locale.loading : status === 'error' ? locale.error : status === 'empty' ? locale.empty : '';
  const announced = useRef('');
  useEffect(() => {
    if (statusText) {
      announced.current = '';
      setAnnounce(statusText);
    } else if (active && valueText && announced.current !== valueText) {
      announced.current = valueText;
      setAnnounce(`${locale.suggestion}: ${valueText}`);
    }
  }, [statusText, active, valueText, locale.suggestion]);

  // Alt+Enter / Tab / Escape in the bound input
  useEffect(() => {
    if (!forId) return undefined;
    const el = document.getElementById(forId);
    if (!el) return undefined;
    const read = () => setFieldText('value' in el ? String((el as HTMLInputElement).value ?? '') : '');
    const onKey = (e: KeyboardEvent) => {
      const h = handlers.current;
      if (!h?.active) return;
      if (acceptsOnShortcut(e) || acceptsOnTab(e, 'value' in el ? (el as HTMLInputElement).value : undefined, h.value)) {
        e.preventDefault();
        h.accept();
      } else if (e.key === 'Escape' && !e.isComposing) h.dismiss();
    };
    el.addEventListener('keydown', onKey);
    el.addEventListener('input', read);
    el.addEventListener('focus', read);
    read();
    return () => {
      el.removeEventListener('keydown', onKey);
      el.removeEventListener('input', read);
      el.removeEventListener('focus', read);
    };
  }, [forId]);

  // link the shortcut hint to the input while the suggestion is active
  useEffect(() => {
    if (!forId || !active) return undefined;
    const el = document.getElementById(forId);
    if (!el) return undefined;
    const ids = (el.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
    if (!ids.includes(hintId)) el.setAttribute('aria-describedby', [...ids, hintId].join(' '));
    return () => {
      const left = (el.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((id) => id && id !== hintId);
      if (left.length) el.setAttribute('aria-describedby', left.join(' '));
      else el.removeAttribute('aria-describedby');
    };
  }, [forId, active, hintId]);

  if (!visible) return null;

  // the live region is the first child in every state, so it stays in the page while the content changes
  const live = (
    <span className={LIVE} role="status" aria-live="polite">
      {announce}
    </span>
  );
  const inlineRoot = 'mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink/65 dark:text-ink-dark/65';
  const icon = <WandSparkles aria-hidden="true" className={slot.cls('icon', 'size-3.5 shrink-0 text-primary dark:text-primary-light')} style={slot.sty('icon')} data-slot="ai-suggestion-icon" />;

  if (accepted) {
    return (
      <div ref={rootRef} tabIndex={-1} data-state="accepted" {...rest} {...slot('root', cx(inlineRoot, 'focus:outline-none'))}>
        {live}
        <Check aria-hidden="true" className="size-3.5 shrink-0 text-success" />
        <span {...slot('label')}>{locale.accepted}:</span>
        <span {...slot('value')}>
          <span className="font-medium text-ink dark:text-ink-dark">{shown}</span>
        </span>
        {onUndo && (
          <button type="button" ref={undoRef} onClick={undo} aria-label={named(locale.undo)} {...slot('undo', cx(chipButton, acceptChip))}>
            {locale.undo}
          </button>
        )}
      </div>
    );
  }

  if (status || asking) {
    return (
      <div ref={rootRef} data-state={status ?? 'ask'} {...rest} {...slot('root', inlineRoot)}>
        {live}
        {asking && !status ? (
          <button
            type="button"
            onClick={() => {
              focusNext.current = 'accept';
              setRevealed(true);
            }}
            {...slot('reveal', cx(chipButton, acceptChip, '-ml-1.5'))}>
            <WandSparkles aria-hidden="true" className="size-3.5" />
            {locale.reveal}
          </button>
        ) : (
          <span {...slot('status', 'inline-flex items-center gap-1.5')}>
            {status === 'loading' ? (
              <Loader2 aria-hidden="true" className="size-3.5 shrink-0 text-primary motion-safe:animate-spin dark:text-primary-light" />
            ) : status === 'error' ? (
              <Info aria-hidden="true" className="size-3.5 shrink-0 text-danger" />
            ) : (
              icon
            )}
            <span aria-hidden="true">{statusText}</span>
            {status === 'error' && onRetry && (
              <button type="button" onClick={onRetry} className={cx(chipButton, acceptChip)}>
                {locale.retry}
              </button>
            )}
          </span>
        )}
      </div>
    );
  }

  const hasWhy = reason || source || confidence != null;
  const conf = confidenceText(confidence, locale);
  const tabWorks = forId != null && !!fieldText.trim() && !!completionOf(fieldText.trim(), valueText);

  const actions = (
    <span {...slot('actions', 'inline-flex items-center gap-2')}>
      <button type="button" ref={acceptRef} onClick={accept} aria-label={named(locale.accept)} {...slot('accept', cx(chipButton, acceptChip))}>
        <Check aria-hidden="true" className="size-3.5" />
        {locale.accept}
      </button>
      {hasWhy && (
        <Popover trigger="click" placement="bottomLeft" title={locale.whyTitle} content={<WhyContent reason={reason} source={source} confidence={confidence} locale={locale} />}>
          <button type="button" {...slot('why', cx(chipButton, quietChip))}>
            <Info aria-hidden="true" className="size-3.5" />
            {locale.why}
          </button>
        </Popover>
      )}
      <button type="button" onClick={dismiss} aria-label={named(locale.dismiss) ?? locale.dismiss} title={locale.dismiss} {...slot('dismiss', cx(chipButton, 'px-1', quietChip))}>
        <X aria-hidden="true" className="size-3.5" />
      </button>
    </span>
  );

  if (variant === 'callout') {
    return (
      <div ref={rootRef} {...rest} {...slot('root', 'flex items-start gap-3 rounded-lg border border-primary/25 bg-primary/[0.05] px-3 py-2.5 text-sm dark:border-primary/30 dark:bg-primary/10')}>
        {live}
        <span {...slot('icon', 'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary-strong dark:text-primary-light')}>
          <WandSparkles aria-hidden="true" className="size-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p {...slot('title', 'flex flex-wrap items-center gap-x-1.5 text-xs font-medium text-primary-strong dark:text-primary-light')}>
            {title ?? locale.suggestion}
            {title != null && <span {...slot('badge', badgeClass)}>{locale.suggestion}</span>}
            {conf && <span {...slot('confidence', 'font-normal text-ink/65 tabular-nums dark:text-ink-dark/65')}>{conf}</span>}
          </p>
          <p {...slot('value', 'mt-0.5')}>
            <Value current={current} label={shown} locale={locale} />
          </p>
          {reason && <p {...slot('reason', 'mt-1 text-xs text-ink/65 dark:text-ink-dark/65')}>{reason}</p>}
          <div className="mt-1.5 -ml-1.5">{actions}</div>
          {forId && (
            <p id={hintId} {...slot('hint', 'mt-1 text-[11px] text-ink/65 dark:text-ink-dark/65')}>
              {tabWorks ? `${locale.tabHint} · ${locale.shortcutHint}` : locale.shortcutHint}
            </p>
          )}
        </div>
      </div>
    );
  }

  const shortReason = typeof reason === 'string' && reason.length <= SHORT_REASON ? reason : null;
  return (
    <div ref={rootRef} {...rest} {...slot('root', inlineRoot)}>
      {live}
      {icon}
      <span {...slot('label', 'font-medium text-primary-strong dark:text-primary-light')}>{locale.suggestion}:</span>
      <span {...slot('value')}>
        <Value current={current} label={shown} locale={locale} />
      </span>
      {conf && <span {...slot('confidence', 'text-ink/65 tabular-nums dark:text-ink-dark/65')}>{conf}</span>}
      {actions}
      {forId && (
        <span id={hintId} {...slot('hint', 'rounded border border-line px-1 text-[10px] text-ink/65 dark:border-line-dark dark:text-ink-dark/65')}>
          {tabWorks ? `${locale.tabHint} · ${locale.shortcutHint}` : locale.shortcutHint}
        </span>
      )}
      {shortReason && <span {...slot('reason', 'basis-full text-ink/65 dark:text-ink-dark/65')}>{shortReason}</span>}
    </div>
  );
}

/**
 * Several suggestions together, e.g. for the rows of a PR or the fields of a form, with accept all.
 * After an accept, "Accepted: …" shows under the header with Undo (when onUndo is set); after "Accept all"
 * one Undo takes back every item at once.
 *
 * @param {{ key, title, value, label?, current?, reason?, source?, confidence? }[]} items
 * @param {(item) => void} onAccept / onDismiss
 * @param {(items) => void} onAcceptAll     defaults to calling onAccept for each
 * @param {(items) => void} onUndo          undo the last accept (one item, or all of "Accept all")
 * @param {React.ReactNode} title
 * @param {(item, { origin, accept, dismiss }) => React.ReactNode} itemRender   draw a row's content yourself;
 *                                          origin is the built-in content, accept() / dismiss() decide the item
 * @param {object} classNames / styles   class / style per part: root, header, icon, title, badge, toolbar, status, undo,
 *                                       list, item, item-title, value, confidence, actions, accept, why, dismiss, empty
 *                                       (data-slot="ai-suggestion-group-<part>")
 * Defaults can come from <ConfigProvider components={{ 'AISuggestion.Group': {...} }}>.
 */
function Group<T extends AISuggestionItem = AISuggestionItem>(props: AISuggestionGroupProps<T>) {
  const {
    items = [],
    onAccept,
    onDismiss,
    onAcceptAll,
    onUndo,
    title,
    itemRender,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('AISuggestion.Group', props);
  const slot = slots('ai-suggestion-group', { className, style, classNames, styles });
  const { Check, Info, WandSparkles, X } = useIcons(ICONS);
  const locale = useComponentLocale('AISuggestion', DEFAULT_LOCALE, localeProp);
  const [decided, setDecided] = useState<Record<string | number, 'accepted' | 'dismissed'>>({});
  const [last, setLast] = useState<T[] | null>(null);
  const [announce, setAnnounce] = useState('');
  const focusNext = useRef<'undo' | 'list' | null>(null);
  const rootRef = useRef<HTMLElement | null>(null);
  const left = remaining(items, decided);

  const itemName = (item: T) => nodeText(item.title) || nodeText(item.label) || show(item.value);
  const decide = (picked: T[], how: 'accepted' | 'dismissed') => {
    setDecided((d) => {
      const next = { ...d };
      for (const item of picked) next[item.key] = how;
      return next;
    });
    const rest = left.length - picked.length;
    const what = how === 'dismissed' ? `${locale.dismissed}: ${itemName(picked[0])}` : picked.length > 1 ? locale.acceptedCount(picked.length) : `${locale.accepted}: ${itemName(picked[0])}`;
    setAnnounce(`${what}. ${rest > 0 ? locale.left(rest) : locale.allDone}`);
    if (how === 'accepted') setLast(picked);
    focusNext.current = how === 'accepted' && onUndo ? 'undo' : 'list';
  };
  const undo = () => {
    if (!last) return;
    setDecided((d) => {
      const next = { ...d };
      for (const item of last) delete next[item.key];
      return next;
    });
    setLast(null);
    setAnnounce(`${locale.undone}. ${locale.left(left.length + last.length)}`);
    focusNext.current = 'list';
    onUndo?.(last);
  };

  // keep focus inside the box when a row disappears or comes back
  useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    const root = rootRef.current;
    if (!root) return;
    const pick = (slotName: string) => root.querySelector<HTMLElement>(`[data-slot="ai-suggestion-group-${slotName}"]`);
    const el = (target === 'undo' ? pick('undo') : null) ?? pick('accept') ?? pick('empty');
    el?.focus();
  });

  // part classes once per render, not per row
  const cls = {
    item: slot('item', 'flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'),
    itemTitle: slot('item-title', 'w-full min-w-0 text-xs text-ink/65 sm:w-40 sm:shrink-0 dark:text-ink-dark/65'),
    value: slot('value', 'min-w-0 flex-1'),
    confidence: slot('confidence', 'ml-2 text-xs text-ink/65 tabular-nums dark:text-ink-dark/65'),
    actions: slot('actions', 'inline-flex items-center gap-2'),
    accept: slot('accept', cx(chipButton, acceptChip)),
    why: slot('why', cx(chipButton, 'px-1', quietChip)),
    dismiss: slot('dismiss', cx(chipButton, 'px-1', quietChip)),
  };

  const rowContent = (item: T) => {
    const accept = () => {
      decide([item], 'accepted');
      onAccept?.(item);
    };
    const dismiss = () => {
      decide([item], 'dismissed');
      onDismiss?.(item);
    };
    const titleText = nodeText(item.title);
    const valueText = nodeText(item.label) || show(item.value);
    const conf = confidenceText(item.confidence, locale);
    const origin = (
      <>
        <span {...cls.itemTitle}>{item.title}</span>
        <span {...cls.value}>
          <Value current={item.current} label={item.label ?? show(item.value)} locale={locale} />
          {conf && <span {...cls.confidence}>{conf}</span>}
        </span>
        <span {...cls.actions}>
          <button type="button" onClick={accept} aria-label={[`${locale.accept}${titleText ? ` ${titleText}` : ''}`, valueText].filter(Boolean).join(': ')} {...cls.accept}>
            <Check aria-hidden="true" className="size-3.5" />
            {locale.accept}
          </button>
          {(item.reason || item.source) && (
            <Popover trigger="click" placement="bottomRight" title={locale.whyTitle} content={<WhyContent reason={item.reason} source={item.source} confidence={item.confidence} locale={locale} />}>
              <button type="button" aria-label={titleText ? `${locale.why} ${titleText}` : locale.why} {...cls.why}>
                <Info aria-hidden="true" className="size-3.5" />
                <span className="max-sm:sr-only">{locale.why}</span>
              </button>
            </Popover>
          )}
          <button type="button" aria-label={titleText ? `${locale.dismiss} ${titleText}` : locale.dismiss} title={locale.dismiss} onClick={dismiss} {...cls.dismiss}>
            <X aria-hidden="true" className="size-3.5" />
          </button>
        </span>
      </>
    );
    return itemRender ? itemRender(item, { origin, accept, dismiss }) : origin;
  };

  const lastText = last ? (last.length > 1 ? locale.acceptedCount(last.length) : `${locale.accepted}: ${itemName(last[0])}`) : '';

  return (
    <section ref={rootRef} {...rest} {...slot('root', 'overflow-hidden rounded-lg border border-primary/25 bg-surface text-sm dark:border-primary/30 dark:bg-surface-dark')}>
      <span className={LIVE} role="status" aria-live="polite">
        {announce}
      </span>
      <header {...slot('header', 'flex flex-wrap items-center gap-2 border-b border-line bg-primary/[0.05] px-4 py-2.5 dark:border-line-dark dark:bg-primary/10')}>
        <WandSparkles aria-hidden="true" className={slot.cls('icon', 'size-4 text-primary dark:text-primary-light')} style={slot.sty('icon')} data-slot="ai-suggestion-group-icon" />
        <h3 {...slot('title', 'font-semibold')}>{title ?? locale.suggestions(items.length)}</h3>
        {title != null && <span {...slot('badge', badgeClass)}>{locale.suggestion}</span>}
        {left.length > 0 && (
          <span {...slot('toolbar', 'ml-auto flex items-center gap-1.5')}>
            <Button
              size="small"
              onClick={() => {
                const picked = left;
                decide(picked, 'dismissed');
                setAnnounce(`${locale.dismissed}: ${locale.suggestions(picked.length)}. ${locale.allDone}`);
                picked.forEach((item) => onDismiss?.(item));
              }}
            >
              {locale.dismissAll}
            </Button>
            <Button
              size="small"
              icon={<Check />}
              onClick={() => {
                const picked = left;
                decide(picked, 'accepted');
                if (onAcceptAll) onAcceptAll(picked);
                else picked.forEach((item) => onAccept?.(item));
              }}
            >
              {locale.acceptAll}
            </Button>
          </span>
        )}
      </header>
      {last && (
        <div {...slot('status', 'flex flex-wrap items-center gap-2 border-b border-line px-4 py-1.5 text-xs text-ink/75 dark:border-line-dark dark:text-ink-dark/75')}>
          <Check aria-hidden="true" className="size-3.5 shrink-0 text-success" />
          <span>{lastText}</span>
          {onUndo && (
            <button type="button" onClick={undo} aria-label={`${locale.undo}: ${lastText}`} {...slot('undo', cx(chipButton, acceptChip))}>
              {locale.undo}
            </button>
          )}
        </div>
      )}
      {left.length === 0 ? (
        <p tabIndex={-1} {...slot('empty', 'px-4 py-4 text-center text-ink/65 focus:outline-none dark:text-ink-dark/65')}>
          {locale.allDone}
        </p>
      ) : (
        <ul {...slot('list', 'divide-y divide-line dark:divide-line-dark')}>
          {left.map((item) => (
            <li key={item.key} {...cls.item}>
              {rowContent(item)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

AISuggestion.Group = Group;
