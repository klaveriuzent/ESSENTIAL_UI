import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Loader2, Undo2, WandSparkles, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import Button from '../Button/Button.tsx';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { FIELD_SIZES, fieldBox, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { parseQuery } from '@klaveriuzent/essential-ui-core/SmartFilter/smartFilterUtils.js';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp, LocaleGlobal } from '../ConfigProvider/context.ts';
import type { FieldBaseProps } from '../Input/Input.tsx';
import type { Filter } from '@klaveriuzent/essential-ui-core/FilterBar/filters.js';
import type { ParsedQuery, SmartFilterField, SmartFilterPart as QueryPart } from '@klaveriuzent/essential-ui-core/SmartFilter/smartFilterUtils.js';
import type { HTMLAttributes, ReactNode } from 'react';

export type { SmartFilterField };

/** Parts of a SmartFilter (classNames / styles keys; data-slot="smart-filter-<part>"). */
export type SmartFilterPart = 'root' | 'label' | 'field' | 'input' | 'clear' | 'preview' | 'sentence' | 'mark' | 'chips' | 'chip' | 'source' | 'examples' | 'example';

/** A piece of the typed text; `filter` is the index of the filter it became. */
export type SmartFilterTextPart = QueryPart;

/** What onApply receives. */
export interface SmartFilterResult {
  /** The recognized filters, minus those the user removed */
  filters: Filter[];
  /** The words that matched nothing, for the plain text search */
  search: string;
  /** The typed text */
  text: string;
}

/** What the app's own reader (`parse`) returns. */
export interface SmartFilterParsed {
  /** Ready for FilterBar / applyFilters */
  filters: Filter[];
  /** The words that matched nothing */
  search?: string;
  /** The text split into recognized and plain pieces */
  parts?: SmartFilterTextPart[];
}

/** What `parse` receives besides the text. */
export interface SmartFilterParseContext {
  /** The fields */
  fields: SmartFilterField[];
  /** "Today" */
  now: Date;
  /** The built-in reading of the same text */
  builtIn: ParsedQuery;
  /** Aborted when the text changes, the time limit (parseTimeout) runs out or the box goes away; pass it on to fetch */
  signal?: AbortSignal;
}

/** What chipRender receives besides the filter. */
export interface SmartFilterChipInfo {
  /** The filter's field */
  field: SmartFilterField | undefined;
  /** The built-in chip text, e.g. "Amount > 100,000,000" */
  text: string;
}

export interface SmartFilterProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'className' | 'style' | 'children' | 'placeholder'>,
    Omit<FieldBaseProps, 'status'>,
    PartProps<SmartFilterPart> {
  /** FilterBar field definitions; fields and options may carry synonyms, smartDefault: true takes values given without a field name. @default [] */
  fields?: SmartFilterField[];
  /** Enter or Apply: the recognized filters (minus those the user removed), the leftover words for the search, and the text */
  onApply?(result: SmartFilterResult): void;
  /** The app's own reader (e.g. an AI model through your server), called after a typing pause with the built-in result (builtIn); if it fails the built-in result stays */
  parse?: (text: string, ctx: SmartFilterParseContext) => Promise<SmartFilterParsed | null | undefined>;
  /** Typing pause before parse runs (ms). @default 600 */
  parseDelay?: number;
  /** Time limit of parse (ms): after it the built-in reading stays, with a message and Try again; 0 = no limit. @default 10000 */
  parseTimeout?: number;
  /** Visible label above the box (also names it for screen readers) */
  label?: ReactNode;
  /** Clickable example sentences while the box is empty */
  examples?: string[];
  /** The typed text (controlled) */
  value?: string;
  /** The typed text at the start (uncontrolled). @default '' */
  defaultValue?: string;
  /** The typed text changed */
  onChange?: (text: string) => void;
  /** "Today" for relative dates (this month, last week). @default when opened */
  now?: Date;
  /** Number language: id = "M" means billion (miliar), en = million. Default: guessed from the text */
  lang?: 'id' | 'en';
  /** Extra words to ignore, e.g. ["po", "orders"] */
  stopWords?: string[];
  /** Text of the empty box */
  placeholder?: string;
  /** Texts: placeholder, understood, search, apply, examples, nothing, reading, parseError, remove, ariaLabel, sourceCustom, sourceBuiltIn, recognized, removed, restored, undo, retry, timeout, offline, ops */
  locale?: ComponentLocaleProp<'SmartFilter'>;
  /** Own content of a recognized-filter chip; the × button stays */
  chipRender?(filter: Filter, info: SmartFilterChipInfo): ReactNode;
  /** Name of the box for screen readers */
  'aria-label'?: string;
}

type SmartFilterLocale = ComponentLocale<'SmartFilter'>;

// built-in icons; a ConfigProvider `icons` map may replace them
// the small × / Undo button inside the box
const CLEAR = 'flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-ink/65 hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark';
const ICONS = { Loader2, Undo2, WandSparkles, X };

const DEFAULT_LOCALE = {
  placeholder: 'e.g. "orders over 100m"',
  understood: 'Understood as',
  search: 'Search',
  apply: 'Apply',
  applyEmpty: 'Type what you are looking for first',
  examples: 'Try',
  nothing: 'No filters recognized; the text will be searched as typed.',
  reading: 'Reading…',
  parseError: 'The custom reading failed; showing the built-in one.',
  remove: 'Remove',
  clear: 'Clear text',
  cleared: 'Text cleared. Press Ctrl+Z to bring it back.',
  undoClear: 'Bring the text back',
  ariaLabel: 'Smart filter',
  sourceCustom: 'Read by AI',
  sourceBuiltIn: 'Read automatically',
  recognized: (n: number) => (n === 1 ? '1 filter recognized' : `${n} filters recognized`),
  removed: (text: string) => `Removed: ${text}`,
  restored: (text: string) => `Restored: ${text}`,
  undo: 'Undo',
  retry: 'Try again',
  timeout: 'The custom reading took too long; showing the built-in one.',
  offline: 'You are offline; showing the built-in reading.',
  ops: {
    contains: 'contains',
    notContains: "doesn't contain",
    eq: '=',
    startsWith: 'starts with',
    ne: '≠',
    gt: '>',
    gte: '≥',
    lt: '<',
    lte: '≤',
    between: 'between',
    in: 'is',
    notIn: 'is not',
    on: 'on',
    before: 'before',
    after: 'after',
  },
};

/** Identity of a filter by its content, so a removed chip stays removed when a new reading of the same text arrives. */
const keyOf = (f: Filter) => JSON.stringify([f.field, f.op, f.value]);

const TIMEOUT = Symbol('timeout');

/** Chip text of one filter: "Amount > 100,000,000", "Date 1 Dec 2026 – 31 Dec 2026", "Status is Pending". */
function describe(filter: Filter, field: SmartFilterField | undefined, locale: SmartFilterLocale, fmt: LocaleGlobal) {
  const type = field?.type ?? 'text';
  const num = (v: unknown) => (typeof v === 'number' ? v.toLocaleString(fmt.numberLocale) : String(v));
  const date = (v: unknown) => {
    const d = new Date(`${v}T00:00:00`);
    return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleDateString(fmt.numberLocale ?? fmt.lang, { day: 'numeric', month: 'short', year: 'numeric' });
  };
  const one = (v: unknown) => {
    if (type === 'number') return num(v);
    if (type === 'date') return date(v);
    if (type === 'select') return field?.options?.find((o) => o.value === v)?.label ?? String(v);
    return `“${v}”`;
  };
  const values: unknown[] = Array.isArray(filter.value) ? filter.value : [filter.value];
  const value = filter.op === 'between' && Array.isArray(filter.value) ? `${one(filter.value[0])} – ${one(filter.value[1])}` : values.map(one).join(', ');
  const ops: Partial<Record<string, string>> = locale.ops;
  const op = filter.op === 'between' ? '' : `${ops[filter.op] ?? filter.op} `;
  return `${field?.label ?? filter.field} ${op}${value}`;
}

/**
 * A search box that reads a sentence into filters, e.g. "PO di atas 100 juta bulan ini status
 * menunggu" -> Amount > 100,000,000, Date this month, Status is Pending. The result uses the same
 * { field, op, value } filters as FilterBar, so it can fill a FilterBar and applyFilters.
 *
 * The built-in reading is rule based and runs in the browser (Indonesian and English). For a
 * smarter reading, pass `parse`: an async function of yours (e.g. calling a language model through
 * your own server) returning { filters, search?, parts? }. The component never calls a service itself.
 *
 * @param {object[]} fields          FilterBar field definitions; fields / options may add `synonyms`,
 *                                   one field per type may set `smartDefault` for unnamed values
 * @param {(result: { filters, search, text }) => void} onApply   Enter or the Apply button
 * @param {(text, ctx: { fields, now, builtIn }) => Promise<{ filters, search?, parts? }>} parse
 * @param {number} parseDelay        ms of typing pause before `parse` runs (default 600)
 * @param {number} parseTimeout      ms `parse` may take (default 10000); then the built-in reading stays, with Try again.
 *                                   `parse` also gets an AbortSignal (ctx.signal) for fetch
 * @param {ReactNode} label          visible label above the box
 * @param {string[]} examples        sentences shown as clickable chips while the box is empty
 * @param {string} value / defaultValue / onChange(text)   the typed text
 * @param {Date} now                 "today" for relative dates (default: now)
 * @param {'id'|'en'} lang           number words; default: guessed from the text ("M" = miliar in id)
 * @param {string[]} stopWords       extra words to ignore, e.g. ['po', 'pesanan']
 * @param {(filter, { field, text }) => ReactNode} chipRender   own content of a recognized-filter chip (× stays)
 * @param {object} classNames / styles   class / style per part: root, field, input, clear, preview, sentence,
 *                                   mark, chips, chip, examples, example (parts carry data-slot="smart-filter-<part>")
 * Defaults for every SmartFilter can come from <ConfigProvider components={{ SmartFilter: {...} }}>; its size /
 * disabled / variant rank below a surrounding Form.
 */
export default function SmartFilter(props: SmartFilterProps) {
  const {
    fields = [],
    onApply,
    parse,
    parseDelay = 600,
    parseTimeout = 10000,
    label,
    examples,
    value: valueProp,
    defaultValue = '',
    onChange,
    now,
    lang,
    stopWords,
    placeholder,
    chipRender,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    'aria-label': ariaLabel,
    size: _size,
    disabled: _disabled,
    variant: _variant,
    ...rest // id, data-* reach the root element
  } = useComponentProps('SmartFilter', props);
  const slot = slots('smart-filter', { className, style, classNames, styles });
  const { Loader2, Undo2, WandSparkles, X } = useIcons(ICONS);
  const locale = useComponentLocale('SmartFilter', DEFAULT_LOCALE, localeProp);
  const fmt = useFormatLocale();
  const preset = useFieldPreset('SmartFilter');
  const { size, disabled, variant } = useFieldProps({ size: props.size, disabled: props.disabled, variant: props.variant, preset });
  const s = FIELD_SIZES[size];
  const [text, setTextState] = useControlled(valueProp, defaultValue);
  const [dropped, setDropped] = useState(() => new Set<string>()); // filters removed from the preview, by content
  const [lastRemoved, setLastRemoved] = useState<{ key: string; text: string } | null>(null); // what Undo brings back
  const [cleared, setCleared] = useState<{ text: string; dropped: Set<string> } | null>(null); // the sentence Esc or × took away
  const [notice, setNotice] = useState(''); // "Removed: …" / "Restored: …" for the live region
  const [custom, setCustom] = useState<{ text: string; result: SmartFilterParsed } | null>(null); // { text, result } from `parse`
  const [reading, setReading] = useState(false);
  const [failed, setFailed] = useState<'error' | 'timeout' | 'offline' | null>(null);
  const [attempt, setAttempt] = useState(0); // Try again runs `parse` once more
  const [announced, setAnnounced] = useState('');
  const [hot, setHot] = useState<number | null>(null); // filter index under the pointer (chip <-> sentence)
  const previewId = useId();
  const inputId = useId();
  const [mountedAt] = useState(() => new Date()); // "today" when no `now` is given
  const latest = useRef(0);
  const immediate = useRef(false); // Try again skips the typing pause
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const focusAfter = useRef<{ at: number } | { key: string } | null>(null); // where focus goes after a chip is removed or restored

  const byKey = useMemo((): Partial<Record<string, SmartFilterField>> => Object.fromEntries(fields.map((f) => [f.key, f])), [fields]);
  const builtIn = useMemo(() => parseQuery(text, fields, { now: now ?? mountedAt, lang, stopWords }), [text, fields, now, mountedAt, lang, stopWords]);
  const isCustom = !!custom && custom.text === text;
  const result = isCustom ? { parts: [{ text }], search: '', ...custom.result } : builtIn;
  const all = result.filters ?? [];
  const isDropped = (f: Filter | undefined) => !!f && dropped.has(keyOf(f));
  const kept = all.filter((f) => byKey[f.field] && !isDropped(f));

  // typing keeps the removed chips removed (they are known by content); clearing the box or picking an example starts over
  const setText = (t: string, fresh = false) => {
    setTextState(t);
    if (fresh || !t.trim()) {
      setDropped(new Set());
      setLastRemoved(null);
    }
    if (t) setCleared(null);
    setNotice('');
    setFailed(null);
    onChange?.(t);
  };

  // Esc and × empty the box; Ctrl+Z or the Undo button bring the sentence back, with the chips that were removed
  const clear = () => {
    setCleared({ text, dropped });
    setText('');
    inputRef.current?.focus();
  };
  const undoClear = () => {
    if (!cleared) return;
    setText(cleared.text);
    setDropped(cleared.dropped);
    setCleared(null);
    inputRef.current?.focus();
  };

  // the app's own reader, after a pause in typing; a newer text, the time limit or unmounting aborts an older call
  useEffect(() => {
    if (!parse || !text.trim()) return undefined;
    const ticket = ++latest.current;
    const controller = typeof AbortController === 'undefined' ? undefined : new AbortController();
    let limit: ReturnType<typeof setTimeout> | undefined;
    const delay = immediate.current ? 0 : parseDelay;
    immediate.current = false;
    const timer = setTimeout(async () => {
      setReading(true);
      setFailed(null);
      try {
        const run = Promise.resolve(parse(text, { fields, now: now ?? new Date(), builtIn, signal: controller?.signal }));
        run.catch(() => undefined); // a late rejection after the time limit is not an unhandled error
        const res =
          parseTimeout > 0
            ? await Promise.race([
                run,
                new Promise<never>((_, reject) => {
                  limit = setTimeout(() => reject(TIMEOUT), parseTimeout);
                }),
              ])
            : await run;
        if (ticket === latest.current && res) setCustom({ text, result: res });
      } catch (err) {
        if (err === TIMEOUT) controller?.abort();
        if (ticket === latest.current) setFailed(err === TIMEOUT ? 'timeout' : typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'error');
      } finally {
        clearTimeout(limit);
        if (ticket === latest.current) setReading(false);
      }
    }, delay);
    return () => {
      clearTimeout(timer);
      clearTimeout(limit);
      controller?.abort();
      if (ticket === latest.current) {
        latest.current += 1; // the answer of this call no longer counts
        setReading(false);
      }
    };
    // builtIn follows text; leaving it out avoids a second run for the same text
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, parse, parseDelay, parseTimeout, fields, now, attempt]);

  // focus after a chip is removed: the next chip's ×, else the previous one, else the input; after Undo: the restored chip's ×
  useEffect(() => {
    const want = focusAfter.current;
    if (!want) return;
    focusAfter.current = null;
    const buttons = Array.from(rootRef.current?.querySelectorAll<HTMLButtonElement>('button[data-remove]') ?? []);
    const target = 'key' in want ? buttons.find((b) => b.dataset.remove === want.key) : (buttons[want.at] ?? buttons[want.at - 1]);
    (target ?? inputRef.current)?.focus();
  }, [dropped]);

  const source = parse ? (isCustom ? locale.sourceCustom : locale.sourceBuiltIn) : '';
  const failText = failed === 'timeout' ? locale.timeout : failed === 'offline' ? locale.offline : failed ? locale.parseError : '';
  const hasText = text.trim().length > 0;
  const search = result.search ?? '';
  const canRestore = !text && !!cleared && !disabled;

  // one short live message after a pause ("Read by AI: 3 filters recognized"), not the whole preview on every keystroke
  const message = !hasText
    ? canRestore
      ? locale.cleared
      : ''
    : reading
      ? locale.reading
      : [notice, failText, `${source ? `${source}: ` : ''}${locale.recognized(kept.length)}`].filter(Boolean).join('. ');
  useEffect(() => {
    const timer = setTimeout(() => setAnnounced(message), message === locale.reading ? 0 : 700);
    return () => clearTimeout(timer);
  }, [message, locale.reading]);

  const apply = () => {
    if (disabled) return;
    onApply?.({ filters: kept, search, text });
  };

  const remove = (f: Filter, at: number, chipText: string) => {
    const key = keyOf(f);
    focusAfter.current = { at };
    setDropped((d) => new Set(d).add(key));
    setLastRemoved({ key, text: chipText });
    setNotice(locale.removed(chipText));
  };

  const undo = () => {
    if (!lastRemoved) return;
    const { key, text: chipText } = lastRemoved;
    focusAfter.current = { key };
    setDropped((d) => {
      const next = new Set(d);
      next.delete(key);
      return next;
    });
    setLastRemoved(null);
    setNotice(locale.restored(chipText));
  };

  // part classes once per render, not per chip
  const markBase = 'rounded px-0.5 text-ink underline decoration-primary/60 decoration-2 underline-offset-4 transition-colors dark:text-ink-dark';
  const markClass = { on: slot.cls('mark', cx(markBase, 'bg-primary/20')), off: slot.cls('mark', cx(markBase, 'bg-primary/[0.08]')) };
  const markStyle = slot.sty('mark');
  const chipBase = 'inline-flex items-center gap-1 rounded-full border py-0.5 pr-0.5 pl-2.5 text-xs transition-colors';
  const chipClass = {
    on: slot.cls('chip', cx(chipBase, 'border-primary bg-primary/15 text-ink dark:text-ink-dark')),
    off: slot.cls('chip', cx(chipBase, 'border-primary/30 bg-primary/[0.06] text-ink/85 dark:text-ink-dark/85')),
  };
  const chipStyle = slot.sty('chip');
  const exampleProps = slot(
    'example',
    'cursor-pointer rounded-full border border-line bg-surface px-2.5 py-0.5 text-ink/75 transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark/75 dark:hover:text-primary-light'
  );
  const smallButton =
    'cursor-pointer rounded px-1.5 py-0.5 text-xs font-medium text-primary underline-offset-2 hover:underline focus-visible:underline dark:text-primary-light';
  let visible = -1; // position among the shown chips, for the focus after a removal

  return (
    <div {...rest} ref={rootRef} {...slot('root', 'w-full')}>
      {label != null && label !== false && (
        <label htmlFor={inputId} {...slot('label', 'mb-1 block text-sm font-medium text-ink dark:text-ink-dark')}>
          {label}
        </label>
      )}
      <div {...slot('field', cx(fieldBox({ disabled, variant }), 'flex items-center gap-2', s.h === 'h-6' ? 'h-8' : s.h === 'h-10' ? 'h-11' : 'h-10', 'pr-1 pl-3'))}>
        <WandSparkles className="size-4 shrink-0 text-primary dark:text-primary-light" aria-hidden="true" />
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          value={text}
          disabled={disabled}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              apply();
            } else if (e.key === 'Escape' && text) clear();
            else if (canRestore && (e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
              e.preventDefault();
              undoClear();
            }
          }}
          placeholder={placeholder ?? locale.placeholder}
          aria-label={ariaLabel ?? (label != null && label !== false ? undefined : locale.ariaLabel)}
          aria-describedby={hasText ? previewId : undefined}
          spellCheck={false}
          autoComplete="off"
          {...slot('input', cx('h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink/65 disabled:cursor-not-allowed dark:placeholder:text-ink-dark/65', s.text))}
        />
        {reading && <Loader2 className="size-4 shrink-0 animate-spin text-ink/65 dark:text-ink-dark/65" aria-hidden="true" />}
        {hasText && !disabled && (
          <button
            type="button"
            aria-label={locale.clear}
            onClick={clear}
            {...slot('clear', CLEAR)}
          >
            <X className="size-3.5" />
          </button>
        )}
        {canRestore && (
          <button type="button" aria-label={locale.undoClear} title={locale.undoClear} onClick={undoClear} {...slot('clear', CLEAR)}>
            <Undo2 className="size-3.5" />
          </button>
        )}
        <Button type="primary" size={size === 'large' ? 'middle' : 'small'} disabled={disabled || !hasText} disabledReason={disabled ? undefined : locale.applyEmpty} onClick={apply}>
          {locale.apply}
        </Button>
      </div>

      <span role="status" className="sr-only">
        {announced}
      </span>

      {hasText ? (
        <div id={previewId} {...slot('preview', 'mt-2 space-y-1.5 text-sm')}>
          {/* the sentence with the recognized pieces marked; hovering one lights up its chip */}
          <p {...slot('sentence', 'text-ink/70 dark:text-ink-dark/70')}>
            {(result.parts ?? [{ text }]).map((p, i) =>
              p.filter === undefined || isDropped(all[p.filter]) ? (
                <span key={i}>{p.text}</span>
              ) : (
                <mark
                  key={i}
                  onPointerEnter={() => setHot(p.filter ?? null)}
                  onPointerLeave={() => setHot(null)}
                  data-slot="smart-filter-mark"
                  className={hot === p.filter ? markClass.on : markClass.off}
                  style={markStyle}
                >
                  {p.text}
                </mark>
              )
            )}
          </p>
          <div {...slot('chips', 'flex flex-wrap items-center gap-1.5')}>
            {source && (
              <span {...slot('source', 'inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-xs text-ink/70 dark:border-line-dark dark:text-ink-dark/70')}>
                {isCustom && <WandSparkles className="size-3 text-primary dark:text-primary-light" aria-hidden="true" />}
                {source}
                {reading && <span aria-hidden="true">· {locale.reading}</span>}
              </span>
            )}
            <span className="text-xs text-ink/65 dark:text-ink-dark/65">{locale.understood}:</span>
            {all.map((f, i) => {
              if (!byKey[f.field] || isDropped(f)) return null;
              visible += 1;
              const at = visible;
              const chipText = describe(f, byKey[f.field], locale, fmt);
              return (
                <span
                  key={`${i}:${keyOf(f)}`}
                  onPointerEnter={() => setHot(i)}
                  onPointerLeave={() => setHot(null)}
                  // keyboard: the chip's remove button lights up the word it came from
                  onFocus={() => setHot(i)}
                  onBlur={() => setHot(null)}
                  data-slot="smart-filter-chip"
                  className={hot === i ? chipClass.on : chipClass.off}
                  style={chipStyle}
                >
                  {chipRender ? chipRender(f, { field: byKey[f.field], text: chipText }) : chipText}
                  {/* 24 px target; the negative margin keeps the chip itself small */}
                  <button
                    type="button"
                    aria-label={`${locale.remove}: ${chipText}`}
                    data-remove={keyOf(f)}
                    onClick={() => remove(f, at, chipText)}
                    className="-my-1 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink/65 hover:bg-black/10 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/15 dark:hover:text-ink-dark"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              );
            })}
            {search && (
              <span className="inline-flex items-center rounded-full border border-dashed border-line px-2.5 py-0.5 text-xs text-ink/70 dark:border-line-dark dark:text-ink-dark/70">
                {locale.search}: “{search}”
              </span>
            )}
            {kept.length === 0 && !search && <span className="text-xs text-ink/65 dark:text-ink-dark/65">{locale.nothing}</span>}
            {lastRemoved && !disabled && (
              <button type="button" onClick={undo} aria-label={`${locale.undo}: ${locale.removed(lastRemoved.text)}`} className={smallButton}>
                {locale.undo}
              </button>
            )}
          </div>
          {failed && (
            <p className="flex flex-wrap items-center gap-1 text-xs text-amber-700 dark:text-warning">
              <span>{failText}</span>
              {!disabled && !reading && (
                <button
                  type="button"
                  className={smallButton}
                  onClick={() => {
                    immediate.current = true;
                    setAttempt((n) => n + 1);
                  }}
                >
                  {locale.retry}
                </button>
              )}
            </p>
          )}
        </div>
      ) : (
        (examples?.length ?? 0) > 0 && (
          <div {...slot('examples', 'mt-2 flex flex-wrap items-center gap-1.5 text-xs')}>
            <span className="text-ink/65 dark:text-ink-dark/65">{locale.examples}:</span>
            {examples?.map((ex) => (
              <button
                key={ex}
                type="button"
                disabled={disabled}
                onClick={() => {
                  setText(ex, true);
                  inputRef.current?.focus(); // the example buttons go away; keep the focus in the box
                }}
                {...exampleProps}
              >
                {ex}
              </button>
            ))}
          </div>
        )
      )}
    </div>
  );
}
