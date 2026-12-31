import { Fragment, useEffect, useRef, useState } from 'react';
import { Check, CircleAlert, Copy, RotateCcw, WandSparkles, createIcon } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import Button from '../Button/Button.tsx';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { chunksOf, formatGeneratedAt, inlineParts, plainText, toBlocks } from '@klaveriuzent/essential-ui-core/AISummary/aiSummaryUtils.js';
import type { FocusEvent, HTMLAttributes, ReactNode } from 'react';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';

/** Parts of an AISummary (classNames / styles keys; data-slot="ai-summary-<part>"). */
export type AISummaryPart =
  | 'root'
  | 'accent'
  | 'header'
  | 'icon'
  | 'title'
  | 'badge'
  | 'actions'
  | 'body'
  | 'intro'
  | 'skeleton'
  | 'error'
  | 'empty'
  | 'stopped'
  | 'stale'
  | 'previous'
  | 'sources'
  | 'source'
  | 'footer'
  | 'time'
  | 'disclaimer'
  | 'feedback'
  | 'reasons';

/** A document the summary is based on: a name, or { title, href?, description? }. */
export type AISummarySource = string | { key?: string; title: ReactNode; href?: string; description?: string };

/** What onGenerate may return: the text, a Promise of it, text chunks as they stream in, or a ReadableStream (fetch(...).body). */
export type AISummaryResult = string | Promise<string> | AsyncIterable<string> | ReadableStream<string | Uint8Array>;

export interface AISummaryProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'className' | 'style' | 'children'>, PartProps<AISummaryPart> {
  /** The app's function that makes the summary; gets { signal } for Stop. May return a string, a Promise, an async iterable of text chunks, or a ReadableStream (fetch(...).body). Text supports ## headings, - / 1. lists, **bold** */
  onGenerate?: (options: { signal: AbortSignal }) => AISummaryResult;
  /** Make the summary as soon as it shows. @default false */
  autoGenerate?: boolean;
  /** A summary made earlier, shown as done */
  defaultText?: string;
  /** When the shown summary was made (Date, ISO string or timestamp): shows "Generated <date, time>"; a new summary made in the panel shows its own time */
  generatedAt?: Date | string | number;
  /** The data changed after the summary was made: shows a note with Regenerate, until a new summary is made */
  stale?: boolean;
  /** No summary can be made now (e.g. the document is empty); the buttons stay visible but do nothing */
  disabled?: boolean;
  /** With disabled: why, shown under the intro and read by screen readers */
  disabledReason?: string;
  /** Panel title. @default 'Summary' */
  title?: ReactNode;
  /** Shows the thumbs; called with the rating, the text and, for 'down', the reason picked from feedbackReasons. The rating can be changed */
  onFeedback?: (value: 'up' | 'down', text: string, reason?: string) => void;
  /** Reasons offered after "Not helpful"; picking one calls onFeedback('down', text, reason) */
  feedbackReasons?: string[];
  /** After a complete summary */
  onDone?: (text: string) => void;
  /** Note under the summary; false hides it (the badge then still carries it for screen readers and as a tooltip). @default true */
  disclaimer?: boolean | ReactNode;
  /** Documents the summary is based on, shown under it; href makes one a link */
  sources?: AISummarySource[];
  /** Draw one source yourself */
  renderSource?: (source: AISummarySource, index: number) => ReactNode;
  /** Extra buttons in the header, before the built-in ones */
  actions?: ReactNode;
  /** Texts: title, aiGenerated, intro, generate, regenerate, stop, stopped, copy, copied, copyFailed, good, bad, thanks, feedbackReason, error, retry, writing, done, empty, restored, showPrevious, showLatest, previousVersion, generatedAt, stale, newTab, disclaimer, sources */
  locale?: ComponentLocaleProp<'AISummary'>;
}

type SummaryState = 'idle' | 'loading' | 'streaming' | 'done' | 'stopped' | 'error' | 'empty';

const ThumbsUp = createIcon('ThumbsUp', [
  ['path', { d: 'M7 10v12' }],
  ['path', { d: 'M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z' }],
]);
const ThumbsDown = createIcon('ThumbsDown', [
  ['path', { d: 'M17 14V2' }],
  ['path', { d: 'M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z' }],
]);
const StopIcon = createIcon('Stop', [['rect', { x: '6', y: '6', width: '12', height: '12', rx: '2' }]]);

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, CircleAlert, Copy, RotateCcw, Stop: StopIcon, ThumbsDown, ThumbsUp, WandSparkles };

const DEFAULT_LOCALE = {
  title: 'Summary',
  aiGenerated: 'AI-generated',
  intro: 'Get a short summary of this document: what it is about, the amounts, and what needs attention.',
  generate: 'Summarize',
  regenerate: 'Regenerate',
  stop: 'Stop',
  stopped: 'Stopped before the end.',
  copy: 'Copy',
  copied: 'Copied',
  copyFailed: 'Could not copy. Select the text and copy it yourself.',
  good: 'Helpful',
  bad: 'Not helpful',
  thanks: 'Thanks for the feedback.',
  feedbackReason: 'What was wrong?',
  error: 'The summary could not be made. Try again in a moment, or read the document itself.',
  retry: 'Try again',
  writing: 'Writing the summary…',
  done: 'The summary is ready.',
  empty: 'There is nothing to summarize yet.',
  restored: 'The previous summary is shown again.',
  showPrevious: 'Show previous version',
  showLatest: 'Show latest version',
  previousVersion: 'Previous version',
  generatedAt: (date: string): string => `Generated ${date}`,
  stale: 'The data changed after this summary was made.',
  newTab: '(opens in a new tab)',
  disclaimer: 'Made by AI and may contain mistakes. Check important figures against the document.',
  sources: 'Sources',
};

/** A source as text: a string, or { title, href?, description? }. */
function DefaultSource({ source, newTab }: { source: AISummarySource; newTab: string }) {
  if (source == null || typeof source !== 'object' || !('title' in source)) return <span className="px-2 py-0.5">{source}</span>;
  const inner = source.title;
  // a link fills the whole chip, so the hover tint covers it; it opens a new tab, which screen readers hear
  return source.href ? (
    <a href={source.href} target="_blank" rel="noreferrer" title={source.description} className="flex px-2 py-0.5 text-primary-strong hover:bg-primary/10 hover:underline dark:text-primary-light">
      {inner}
      <span className="sr-only"> {newTab}</span>
    </a>
  ) : (
    <span title={source.description} className="px-2 py-0.5">
      {inner}
    </span>
  );
}

/**
 * React keys for the source list: the source's own key, link, title text or the text itself, made unique with a
 * position suffix when two sources share one (before, every text source got the same key).
 */
function sourceKeys(sources: readonly AISummarySource[]): string[] {
  const seen = new Set<string>();
  return sources.map((s, i) => {
    const id = typeof s === 'string' ? s : (s?.key ?? s?.href ?? (typeof s?.title === 'string' ? s.title : undefined));
    let key = id === undefined ? `#${i}` : `s:${id}`;
    if (seen.has(key)) key = `${key}#${i}`;
    seen.add(key);
    return key;
  });
}

/** One line with **bold** spans. */
function Inline({ text }: { text: string }) {
  return inlineParts(text).map((p, i) => (p.bold ? <strong key={i} className="font-semibold text-ink dark:text-ink-dark">{p.text}</strong> : <Fragment key={i}>{p.text}</Fragment>));
}

const caretEl = <span className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 animate-pulse rounded-sm bg-primary motion-reduce:animate-none" aria-hidden="true" />;

/** Summary text as headings, paragraphs and lists; the caret follows the last block while streaming. */
function Blocks({ text, caret }: { text: string; caret: boolean }) {
  const blocks = toBlocks(text);
  if (!blocks.length) return caret ? <p>{caretEl}</p> : null;
  return blocks.map((b, i) => {
    const tail = caret && i === blocks.length - 1 ? caretEl : null;
    if (b.type === 'heading')
      return (
        <h4 key={i} className="mt-3 text-sm font-semibold text-ink first:mt-0 dark:text-ink-dark">
          <Inline text={b.text} />
          {tail}
        </h4>
      );
    if (b.type === 'list') {
      const List = b.ordered ? 'ol' : 'ul';
      return (
        <List key={i} className={cx('my-2 space-y-1 pl-5', b.ordered ? 'list-decimal' : 'list-disc marker:text-primary')}>
          {b.items.map((item, k) => (
            <li key={k}>
              <Inline text={item} />
              {k === b.items.length - 1 && tail}
            </li>
          ))}
        </List>
      );
    }
    return (
      <p key={i} className="my-2 first:mt-0 last:mb-0">
        <Inline text={b.text} />
        {tail}
      </p>
    );
  });
}

const iconButton =
  'flex size-7 pointer-coarse:size-11 cursor-pointer items-center justify-center rounded-md text-ink/65 transition-colors hover:bg-black/5 hover:text-ink focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:cursor-not-allowed aria-disabled:opacity-40 dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark';
const pressed = 'bg-primary/10 text-primary-strong dark:bg-primary/20 dark:text-primary-light';
const textButton = 'cursor-pointer rounded px-1 text-primary-strong underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none dark:text-primary-light';

// where focus goes when the button that had it disappears (in this order, the first one that is shown)
const FOCUS_ORDER = ['stop', 'retry', 'regenerate', 'generate'];
const isAbort = (err: unknown) => typeof err === 'object' && err !== null && 'name' in err && err.name === 'AbortError';
const timeOf = (value: Date | string | number | undefined) => (value == null || value === '' ? NaN : new Date(value).getTime());

/**
 * A summary panel for a document (a PO, a quotation, a long comment thread). The text comes from
 * `onGenerate`, a function of the app, e.g. one that asks a language model through your own server;
 * the component never calls a service itself. It may return a string, a Promise of one, an async
 * iterable of text chunks, or a ReadableStream (fetch(...).body) to show the text as it streams in.
 * It receives { signal } (an AbortSignal) so Stop can cancel the request.
 *
 * Text supports light markdown: ## headings, - / 1. lists, **bold**.
 *
 * Screen readers hear one "Writing the summary…" and then one message when it is done, stopped or failed,
 * never the text chunk by chunk. Regenerate keeps the old summary until the new one is complete: a failed
 * or stopped run brings it back, and after a new one it stays one click away ("Show previous version").
 *
 * @param {({ signal }) => string | Promise<string> | AsyncIterable<string> | ReadableStream} onGenerate
 * @param {boolean} autoGenerate     start right away instead of showing the Summarize button
 * @param {string} defaultText       a summary made earlier, shown as done
 * @param {Date|string|number} generatedAt   when the shown summary was made ("Generated <date, time>")
 * @param {boolean} stale            the data changed since: shows a note with Regenerate
 * @param {boolean} disabled / {string} disabledReason   no summary can be made now, and why
 * @param {React.ReactNode} title
 * @param {(value: 'up' | 'down', text, reason?) => void} onFeedback   shows the thumbs
 * @param {string[]} feedbackReasons reasons offered after "Not helpful"
 * @param {(text) => void} onDone    after a complete summary
 * @param {boolean|React.ReactNode} disclaimer   note under the summary (false hides it)
 * @param {(string | { key?, title, href?, description? })[]} sources   documents the summary is based on, shown under it
 * @param {(source, index) => React.ReactNode} renderSource   draw one source yourself
 * @param {React.ReactNode} actions  extra buttons in the header, before the built-in ones
 * @param {object} classNames / styles   class / style per part: root, accent, header, icon, title, badge, actions,
 *                                       body, intro, skeleton, error, empty, stopped, stale, previous, sources, source,
 *                                       footer, time, disclaimer, feedback, reasons (parts carry data-slot="ai-summary-<part>")
 * Defaults for every AISummary can come from <ConfigProvider components={{ AISummary: {...} }}>.
 */
export default function AISummary(props: AISummaryProps) {
  const {
    onGenerate,
    autoGenerate = false,
    defaultText,
    generatedAt,
    stale = false,
    disabled = false,
    disabledReason,
    title,
    onFeedback,
    feedbackReasons,
    onDone,
    disclaimer = true,
    sources,
    renderSource,
    actions,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    onFocus,
    onBlur,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('AISummary', props);
  const slot = slots('ai-summary', { className, style, classNames, styles });
  const { Check, CircleAlert, Copy, RotateCcw, Stop: StopIcon, ThumbsDown, ThumbsUp, WandSparkles } = useIcons(ICONS);
  const locale = useComponentLocale('AISummary', DEFAULT_LOCALE, localeProp);
  const fmt = useFormatLocale();
  const [text, setText] = useState(defaultText ?? '');
  const [state, setState] = useState<SummaryState>(defaultText ? 'done' : 'idle');
  const [previous, setPrevious] = useState<string | null>(null); // the summary before the last Regenerate
  const [viewPrevious, setViewPrevious] = useState(false);
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [live, setLive] = useState(''); // what the hidden status region says
  const [madeAt, setMadeAt] = useState<Date | null>(null); // when a summary made in this panel was done
  const [freshSinceStale, setFreshSinceStale] = useState(false);
  const [restored, setRestored] = useState(false); // the text shown is the summary from before a failed Regenerate
  const controller = useRef<AbortController | null>(null);
  const run = useRef(0);
  const backup = useRef<{ text: string; state: 'done' | 'stopped' } | null>(null); // shown again when a Regenerate fails or stops
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mounted = useRef(false);
  const rootRef = useRef<HTMLElement | null>(null);
  const focusInside = useRef(false);

  // the same message twice in a row is still announced (a trailing no-break space makes the text differ)
  const announce = (msg: string) => setLive((prev) => (prev === msg ? `${msg}\u00a0` : msg));

  const busy = state === 'loading' || state === 'streaming';

  /** A run ended without a new summary: bring back the one from before Regenerate, or keep what came so far. */
  const endWithout = (kind: 'error' | 'empty' | 'stopped', partial: string) => {
    const old = backup.current;
    if (kind === 'stopped' && old) {
      backup.current = null;
      setText(old.text);
      setState(old.state);
      announce(`${locale.stopped} ${locale.restored}`);
      return;
    }
    // error / empty keep the backup, so Try again can still fall back to it
    const shown = old ? old.text : partial;
    setText(shown);
    setRestored(Boolean(old));
    if (kind === 'stopped') setState(shown ? 'stopped' : 'idle');
    else setState(kind);
    const msg = kind === 'error' ? locale.error : kind === 'empty' ? locale.empty : locale.stopped;
    announce(old && kind !== 'stopped' ? `${msg} ${locale.restored}` : msg);
  };

  const generate = async () => {
    if (disabled || busy) return;
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    const ticket = ++run.current;
    // keep the summary on screen until the new one is complete; after a failed run the backup is what is shown
    if (state === 'done' || state === 'stopped') backup.current = text ? { text, state } : null;
    else if (state !== 'error' && state !== 'empty') backup.current = null;
    setText('');
    setViewPrevious(false);
    setFeedback(null);
    setReason(null);
    setCopyState('idle');
    setRestored(false);
    setState('loading');
    announce(locale.writing);
    let acc = '';
    try {
      for await (const chunk of chunksOf(onGenerate?.({ signal: ctrl.signal }))) {
        if (ctrl.signal.aborted || ticket !== run.current) return;
        acc += chunk;
        setText(acc);
        setState('streaming');
      }
      if (ticket !== run.current) return;
      if (!acc.trim()) {
        endWithout('empty', '');
        return;
      }
      const old = backup.current;
      backup.current = null;
      if (old) setPrevious(old.text);
      setState('done');
      setMadeAt(new Date());
      setFreshSinceStale(true);
      announce(locale.done);
      onDone?.(acc);
    } catch (err) {
      if (ticket !== run.current) return;
      endWithout(ctrl.signal.aborted || isAbort(err) ? 'stopped' : 'error', acc);
    }
  };

  const stop = () => {
    controller.current?.abort();
    run.current += 1; // ignore whatever is still on its way
    endWithout('stopped', text);
  };

  useEffect(() => {
    mounted.current = true;
    if (autoGenerate && !defaultText && !disabled) generate();
    return () => {
      mounted.current = false;
      controller.current?.abort();
      run.current += 1; // a run still in flight must not touch state after unmount
      clearTimeout(copyTimer.current);
    };
    // only on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // a new generatedAt from the app wins over the time of a summary made in the panel
  const generatedKey = timeOf(generatedAt);
  useEffect(() => {
    setMadeAt(null);
  }, [generatedKey]);

  // stale turned on again: show the note even if a summary was made earlier
  useEffect(() => {
    if (stale) setFreshSinceStale(false);
  }, [stale]);

  const shownText = viewPrevious && previous != null ? previous : text;
  const hasText = !busy && text !== '';
  const showStale = stale && !freshSinceStale && hasText && !viewPrevious;

  useEffect(() => {
    if (showStale) announce(locale.stale);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showStale]);

  // the button that had focus may be gone (Summarize, Stop, Regenerate): move focus to what took its place
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !focusInside.current || typeof document === 'undefined') return;
    const active = document.activeElement;
    if (active && active !== document.body && active.isConnected) return;
    for (const key of FOCUS_ORDER) {
      const el = root.querySelector<HTMLElement>(`[data-ai-summary-focus="${key}"]`);
      if (el && !(el as HTMLButtonElement).disabled) {
        el.focus();
        return;
      }
    }
    root.querySelector<HTMLElement>('[data-ai-summary-focus="title"]')?.focus();
  });

  const handleFocus = (e: FocusEvent<HTMLElement>) => {
    focusInside.current = true;
    onFocus?.(e);
  };
  const handleBlur = (e: FocusEvent<HTMLElement>) => {
    onBlur?.(e);
    const next = e.relatedTarget as Node | null;
    if (next && rootRef.current?.contains(next)) return;
    if (next) {
      focusInside.current = false;
      return;
    }
    // no next element: either the focused button was removed (keep tracking) or the user clicked elsewhere
    const target = e.target;
    queueMicrotask(() => {
      if (target.isConnected && document.activeElement !== target) focusInside.current = false;
    });
  };

  const copy = async () => {
    let ok = false;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('no clipboard');
      await navigator.clipboard.writeText(plainText(shownText));
      ok = true;
    } catch {
      ok = false;
    }
    if (!mounted.current) return;
    setCopyState(ok ? 'copied' : 'failed');
    announce(ok ? locale.copied : locale.copyFailed);
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopyState('idle'), ok ? 1500 : 5000);
  };

  const rate = (v: 'up' | 'down') => {
    if (feedback === v) return;
    setFeedback(v);
    setReason(null);
    announce(locale.thanks);
    onFeedback?.(v, text);
  };

  const pickReason = (r: string) => {
    if (reason === r) return;
    setReason(r);
    announce(locale.thanks);
    onFeedback?.('down', text, r);
  };

  const finished = state === 'done' || state === 'stopped';
  const keysOfSources = sources ? sourceKeys(sources) : [];
  const disabledNote = disabled && typeof disabledReason === 'string' && disabledReason.trim() ? disabledReason : undefined;
  const stamp = generatedAt != null ? formatGeneratedAt(madeAt ?? generatedAt, fmt.numberLocale || fmt.lang) : '';
  const disclaimerText = disclaimer === true ? locale.disclaimer : disclaimer;
  const showBody = state === 'streaming' || hasText;
  const showFeedback = Boolean(onFeedback) && finished && !viewPrevious;
  const showFooter = showBody && Boolean(disclaimer || showFeedback || stamp || (previous != null && !busy));
  const regenerateButton = (
    <button
      type="button"
      onClick={generate}
      className={iconButton}
      aria-label={locale.regenerate}
      title={disabledNote ?? locale.regenerate}
      aria-disabled={disabled || undefined}
      data-ai-summary-focus="regenerate"
    >
      <RotateCcw className="size-4" />
    </button>
  );

  return (
    <section
      ref={rootRef}
      aria-label={typeof title === 'string' ? title : locale.title}
      {...rest}
      onFocus={handleFocus}
      onBlur={handleBlur}
      {...slot('root', 'relative overflow-hidden rounded-lg border border-primary/25 bg-surface text-sm text-ink dark:border-primary/30 dark:bg-surface-dark dark:text-ink-dark')}
    >
      {/* the only live region: one message when a run starts and one when it ends, never the text itself */}
      <span role="status" className="sr-only">
        {live}
      </span>
      {/* a thin brand line on top marks AI content at a glance */}
      <span aria-hidden="true" {...slot('accent', 'absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-primary via-sky-400 to-violet-500')} />
      <header {...slot('header', 'flex items-center gap-2 px-4 pt-3.5 pb-2')}>
        <span {...slot('icon', 'flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary-strong dark:bg-primary/20 dark:text-primary-light')}>
          <WandSparkles className="size-4" />
        </span>
        <h3 tabIndex={-1} data-ai-summary-focus="title" {...slot('title', 'font-semibold focus:outline-none')}>
          {title ?? locale.title}
        </h3>
        {(showBody || busy) && (
          <span title={typeof disclaimerText === 'string' ? disclaimerText : locale.disclaimer} {...slot('badge', 'rounded-full bg-primary/10 px-2 py-px text-xs font-medium text-primary-strong dark:bg-primary/20 dark:text-primary-light')}>
            {locale.aiGenerated}
            {/* without the note under the summary, screen readers still hear it with the badge */}
            {!disclaimer && <span className="sr-only">. {locale.disclaimer}</span>}
          </span>
        )}
        <div {...slot('actions', 'ml-auto flex items-center gap-0.5')}>
          {actions}
          {busy && (
            <button type="button" onClick={stop} className={iconButton} aria-label={locale.stop} title={locale.stop} data-ai-summary-focus="stop">
              <StopIcon className="size-4" />
            </button>
          )}
          {hasText && (
            <>
              <button
                type="button"
                onClick={copy}
                className={iconButton}
                aria-label={locale.copy}
                title={copyState === 'copied' ? locale.copied : copyState === 'failed' ? locale.copyFailed : locale.copy}
              >
                {copyState === 'copied' ? <Check className="size-4 text-success" /> : copyState === 'failed' ? <CircleAlert className="size-4 text-danger" /> : <Copy className="size-4" />}
              </button>
              {regenerateButton}
            </>
          )}
        </div>
      </header>

      <div aria-busy={busy} {...slot('body', 'px-4 pb-3.5 leading-relaxed text-ink/85 dark:text-ink-dark/85')}>
        {(state === 'idle' || (state === 'empty' && !text)) && (
          <div {...slot(state === 'empty' ? 'empty' : 'intro', 'flex flex-wrap items-center gap-3')}>
            <div className="min-w-0 flex-1 text-ink/65 dark:text-ink-dark/65">
              <p>{state === 'empty' ? locale.empty : locale.intro}</p>
              {disabledNote && <p className="mt-1 text-xs">{disabledNote}</p>}
            </div>
            <Button type="primary" icon={<WandSparkles />} onClick={generate} disabled={disabled} disabledReason={disabledNote} data-ai-summary-focus="generate">
              {locale.generate}
            </Button>
          </div>
        )}
        {state === 'loading' && (
          <div aria-hidden="true" {...slot('skeleton', 'space-y-2 py-1')}>
            {['w-11/12', 'w-full', 'w-3/4'].map((w) => (
              <div key={w} className={cx('h-3 animate-pulse rounded bg-skeleton motion-reduce:animate-none dark:bg-skeleton-dark', w)} />
            ))}
          </div>
        )}
        {viewPrevious && previous != null && <p {...slot('previous', 'mb-2 text-xs font-medium text-ink/65 dark:text-ink-dark/65')}>{locale.previousVersion}</p>}
        {showBody && <Blocks text={shownText} caret={state === 'streaming'} />}
        {state === 'stopped' && !viewPrevious && <p {...slot('stopped', 'mt-2 text-xs text-ink/65 italic dark:text-ink-dark/65')}>{locale.stopped}</p>}
        {state === 'empty' && text !== '' && (
          <p {...slot('empty', 'mt-2 flex items-center gap-1.5 text-xs text-ink/65 dark:text-ink-dark/65')}>
            <CircleAlert className="size-3.5 shrink-0" />
            {locale.empty} {locale.restored}
          </p>
        )}
        {state === 'error' && (
          <div {...slot('error', cx('flex flex-wrap items-center gap-3 rounded-md bg-danger/[0.07] px-3 py-2 text-danger-strong dark:text-danger-light', text && 'mt-3'))}>
            <CircleAlert className="size-4 shrink-0" />
            <span className="min-w-0 flex-1">
              {locale.error}
              {restored && text ? ` ${locale.restored}` : ''}
            </span>
            <Button size="small" onClick={generate} disabled={disabled} disabledReason={disabledNote} data-ai-summary-focus="retry">
              {locale.retry}
            </Button>
          </div>
        )}
        {showStale && (
          <div {...slot('stale', 'mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md bg-warning/15 px-3 py-2 text-xs text-ink dark:text-ink-dark')}>
            <CircleAlert className="size-4 shrink-0 text-warning" />
            <span className="min-w-0 flex-1">{locale.stale}</span>
            <Button size="small" icon={<RotateCcw />} onClick={generate} disabled={disabled} disabledReason={disabledNote}>
              {locale.regenerate}
            </Button>
          </div>
        )}
        {copyState === 'failed' && <p className="mt-2 text-xs text-danger-strong dark:text-danger-light">{locale.copyFailed}</p>}
        {showBody && sources && sources.length > 0 && (
          <div {...slot('sources', 'mt-3 flex flex-wrap items-center gap-1.5 text-xs')}>
            <span className="text-ink/65 dark:text-ink-dark/65">{locale.sources}:</span>
            <ul className="contents">
              {sources.map((s, i) => (
                <li
                  key={keysOfSources[i]}
                  {...slot('source', 'inline-flex overflow-hidden rounded-md border border-line bg-page/60 text-ink/80 dark:border-line-dark dark:bg-white/5 dark:text-ink-dark/80')}
                >
                  {renderSource ? renderSource(s, i) : <DefaultSource source={s} newTab={locale.newTab} />}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {showFooter && (
        <footer {...slot('footer', 'flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line px-4 py-2 text-xs text-ink/65 dark:border-line-dark dark:text-ink-dark/65')}>
          {disclaimer && <span {...slot('disclaimer', 'min-w-0 flex-1')}>{disclaimerText}</span>}
          {stamp && !viewPrevious && <span {...slot('time', 'whitespace-nowrap')}>{locale.generatedAt(stamp)}</span>}
          {previous != null && !busy && (
            <button type="button" className={textButton} onClick={() => setViewPrevious((v) => !v)} aria-pressed={viewPrevious}>
              {viewPrevious ? locale.showLatest : locale.showPrevious}
            </button>
          )}
          {showFeedback && (
            <span {...slot('feedback', 'ml-auto flex items-center gap-1')}>
              {feedback && <span>{locale.thanks}</span>}
              {(
                [
                  ['up', ThumbsUp, locale.good],
                  ['down', ThumbsDown, locale.bad],
                ] as const
              ).map(([v, Icon, label]) => (
                <button key={v} type="button" aria-label={label} title={label} aria-pressed={feedback === v} onClick={() => rate(v)} className={cx(iconButton, feedback === v && pressed)}>
                  <Icon className="size-4" />
                </button>
              ))}
            </span>
          )}
          {showFeedback && feedback === 'down' && feedbackReasons && feedbackReasons.length > 0 && (
            <div role="group" aria-label={locale.feedbackReason} {...slot('reasons', 'flex w-full flex-wrap items-center gap-1.5 pt-1')}>
              <span>{locale.feedbackReason}</span>
              {feedbackReasons.map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={reason === r}
                  onClick={() => pickReason(r)}
                  className={cx(
                    'cursor-pointer rounded-full border border-line px-2 py-0.5 hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none dark:border-line-dark dark:hover:bg-white/10',
                    reason === r && pressed
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
          )}
        </footer>
      )}
    </section>
  );
}
