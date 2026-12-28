import { useContext, useEffect, useId, useRef, useState } from 'react';
import { X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { ROUNDED, cx, unless } from '@klaveriuzent/essential-ui-core/cx.js';
import { FIELD_SIZES, FormItemContext, fieldBox, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { addTags, duplicateIndex, hasSeparator, insertTag, leftoverText, rejectionMessage, splitTokens } from '@klaveriuzent/essential-ui-core/TagInput/tagInputUtils.js';
import { describedBy } from '@klaveriuzent/essential-ui-core/Input/count.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { ChangeEvent, ClipboardEvent, HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { FieldBaseProps } from '../Input/Input.tsx';
import type { RejectedTag } from '@klaveriuzent/essential-ui-core/TagInput/tagInputUtils.js';
export type { RejectedTag };

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { X };

const DEFAULT_LOCALE = {
  remove: (tag: string) => `Remove tag ${tag}`,
  duplicate: (tag: string) => `"${tag}" is already in the list`,
  invalid: (tag: string) => `"${tag}" is not valid; check how it is written`,
  max: (n: number) => `At most ${n} items; remove one first`,
  duplicates: (n: number) => `${n} entries are already in the list`,
  invalids: (n: number) => `${n} entries are not valid; check how they are written`,
  overflow: (n: number, max: number) => `${n} entries not added: at most ${max} items`,
  full: (n: number) => `At most ${n} items. Remove a tag to add another.`,
  added: (tag: string, count: number, max?: number) => (max ? `Tag ${tag} added, ${count} of ${max}` : `Tag ${tag} added`),
  addedMany: (n: number, count: number, max?: number) => (max ? `${n} tags added, ${count} of ${max}` : `${n} tags added`),
  removed: (tag: string) => `Tag ${tag} removed`,
  restored: (tag: string) => `Tag ${tag} restored`,
  confirmRemove: (tag: string) => `Press Backspace again to remove tag ${tag}`,
  undo: 'Undo',
  count: (n: number, max?: number) => (max ? `${n} of ${max} items` : `${n} items`),
  list: 'Tags',
};

// min-h (not h): a focused chip shows its whole text and may wrap to more lines
const CHIP = {
  small: 'min-h-5 text-xs pl-1.5',
  middle: 'min-h-6 text-sm pl-2',
  large: 'min-h-7 text-sm pl-2.5',
};
const MIN_H = { small: 'min-h-6', middle: 'min-h-8', large: 'min-h-10' };
/** How long the chip an entry duplicates stays marked (ms). */
const FLASH_MS = 1500;
const NO_TAGS: string[] = [];
/** Removed tags kept for undo. */
const UNDO_LIMIT = 20;

/** What tagRender receives for each chip. */
export interface TagInputTagRenderProps {
  value: string;
  index: number;
  closable: boolean;
  /** Removes the tag */
  onClose: () => void;
  /** The chip is marked: the next Backspace removes it, or a typed entry duplicates it */
  highlighted?: boolean;
}

/** Parts of a TagInput (data-slot="tag-input-<part>"). */
export type TagInputPart = 'root' | 'box' | 'prefix' | 'tag' | 'remove' | 'input' | 'error' | 'count' | 'hint' | 'undo';

export interface TagInputProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'placeholder' | 'prefix' | 'className' | 'style'>,
    FieldBaseProps,
    PartProps<TagInputPart> {
  /** The tags */
  value?: string[] | null;
  /** The tags. @default [] */
  defaultValue?: string[];
  /** Receives the array of strings */
  onChange?: (tags: string[]) => void;
  /** Characters that end a tag; Enter and new lines always do. Pasted text is cut at them. @default [','] */
  tokenSeparators?: string[];
  /** Returns true, false or a message. A rejected entry stays in the field to fix and its message shows below */
  validate?: (tag: string) => boolean | string | undefined;
  /** Most tags allowed */
  maxCount?: number;
  /** Show how many tags there are ("3/6" with maxCount). @default false */
  showCount?: boolean;
  /** 'A' and 'a' count as different. @default false */
  caseSensitive?: boolean;
  /** Leftover text becomes a tag when leaving the field. @default true */
  addOnBlur?: boolean;
  /** className / title per chip, e.g. a color for outside addresses */
  tagProps?: (tag: string, index: number) => { className?: string; title?: string } | null | undefined;
  /** Rejected entries with their reason ('invalid', 'duplicate', 'max') */
  onReject?: (rejected: RejectedTag[]) => void;
  /** Icon at the start */
  prefix?: ReactNode;
  /** Text when empty */
  placeholder?: string;
  /** Texts: remove(tag), duplicate(tag), invalid(tag), max(n), full(n), added(...), removed(tag), undo, ... */
  locale?: ComponentLocaleProp<'TagInput'>;
  /** Draw a chip yourself; call onClose to remove it */
  tagRender?: (props: TagInputTagRenderProps) => ReactNode;
  /** Name of the input for screen readers */
  'aria-label'?: string;
}

/**
 * Field that turns typed text into chips: type and press Enter or a separator. Pasting
 * "a, b; c" adds every part at once. onChange receives the array of strings.
 * Adding and removing are announced; Backspace in the empty field first marks the last chip and
 * removes it on the second press; Ctrl+Z (or the Undo button) brings a removed tag back.
 *
 * @param {string[]} value / defaultValue
 * @param {(tags: string[]) => void} onChange
 * @param {string[]} tokenSeparators   characters that end a tag (default [',']; Enter and new lines always do)
 * @param {(tag) => boolean|string} validate   false or a message rejects the tag (it stays in the field to fix)
 * @param {number} maxCount
 * @param {boolean} showCount          show "3/6" (default false)
 * @param {boolean} caseSensitive      'A' and 'a' count as different tags (default: not)
 * @param {boolean} addOnBlur          leaving the field turns the leftover text into a tag (default true)
 * @param {(tag, index) => object} tagProps   per-chip { className, title } (e.g. a color per domain)
 * @param {(rejected: {value, reason, message?}[]) => void} onReject
 * @param {({ value, index, closable, onClose, highlighted }) => ReactNode} tagRender   draw a chip yourself
 * @param {object} classNames / styles   class / style per part: root, box, prefix, tag, remove, input, error,
 *                                       count, hint, undo (parts carry data-slot="tag-input-<part>")
 * Other props (data-*, ...) reach the outer element; aria-describedby reaches the input. Defaults for
 * every TagInput can come from <ConfigProvider components={{ TagInput: {...} }}>.
 */
export default function TagInput(props: TagInputProps) {
  const {
    value: valueProp,
    defaultValue = [],
    onChange,
    tokenSeparators = [','],
    validate,
    maxCount,
    showCount = false,
    caseSensitive = false,
    addOnBlur = true,
    tagProps,
    tagRender,
    onReject,
    placeholder,
    prefix,
    locale: localeProp,
    size: _size, // resolved below, so a preset size sits under the Form size
    status: statusProp,
    disabled: _disabled,
    id: idProp,
    variant: _variant,
    className,
    style,
    classNames,
    styles,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedBy,
    ...rest // data-* and other attributes reach the outer element
  } = useComponentProps('TagInput', props);
  const { X } = useIcons(ICONS);
  const locale = useComponentLocale('TagInput', DEFAULT_LOCALE, localeProp);
  const preset = useFieldPreset('TagInput');
  const { size, disabled, status, id, variant } = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
  const item = useContext(FormItemContext);
  const slot = slots('tag-input', { className, style, classNames, styles });
  const [rawTags, setTags] = useControlled<string[] | null>(valueProp, defaultValue);
  const tags = Array.isArray(rawTags) ? rawTags : NO_TAGS;
  const [text, setText] = useState('');
  // message for entries that could not become tags; alert = an invalid entry (urgent), else polite
  const [message, setMessage] = useState<{ text: string; alert: boolean } | null>(null);
  const [live, setLive] = useState(''); // polite announcement (added / removed / restored / ...)
  const [armed, setArmed] = useState<number | null>(null); // chip the next Backspace removes
  const [flash, setFlash] = useState<number | null>(null); // chip a typed entry duplicates
  const [removedStack, setRemovedStack] = useState<{ tag: string; index: number }[]>([]);
  const [showUndo, setShowUndo] = useState(false);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const removeRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const focusAfter = useRef<number | null>(null); // index whose × gets focus once the removal shows
  const flashTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const liveTick = useRef(false);
  const uid = useId();
  const s = FIELD_SIZES[size];
  const full = maxCount !== undefined && tags.length >= maxCount;
  const max = maxCount;
  // the mark holds only while it is on the last chip (the value may change from outside)
  const armedAt = armed !== null && armed === tags.length - 1 ? armed : null;

  useEffect(() => () => clearTimeout(flashTimer.current), []);

  // after a × removal: focus the × of the chip that took its place, else the input
  useEffect(() => {
    const i = focusAfter.current;
    if (i === null) return;
    focusAfter.current = null;
    // only when focus was lost with the removed ×, not when it moved on meanwhile
    const active = document.activeElement;
    if (active && active !== document.body && !rootRef.current?.contains(active)) return;
    (removeRefs.current[i] ?? inputRef.current)?.focus();
  }, [tags]);

  /** Polite announcement; the same text twice is still read (a trailing no-break space toggles). */
  const say = (t: string) => {
    liveTick.current = !liveTick.current;
    setLive(t + (liveTick.current ? '\u00a0' : ''));
  };

  const commit = (next: string[]) => {
    setTags(next);
    onChange?.(next);
  };

  const markDuplicate = (value: string) => {
    const i = duplicateIndex(tags, value, caseSensitive);
    if (i < 0) return;
    clearTimeout(flashTimer.current);
    setFlash(i);
    flashTimer.current = setTimeout(() => setFlash(null), FLASH_MS);
  };

  /** Adds the tokens; returns the text that should stay in the field (invalid entries and those over the limit). */
  const add = (tokens: string[]) => {
    if (!tokens.length) return '';
    const r = addTags(tags, tokens, { validate, maxCount, caseSensitive });
    setArmed(null);
    if (r.added.length) {
      commit(r.tags);
      setShowUndo(false);
    }
    const msg = rejectionMessage(r.rejected, maxCount, locale);
    setMessage(msg);
    if (r.rejected.length) {
      onReject?.(r.rejected);
      const dup = r.rejected.find((x) => x.reason === 'duplicate');
      if (dup) markDuplicate(dup.value);
    }
    const parts: string[] = [];
    if (r.added.length === 1) parts.push(locale.added(r.added[0], r.tags.length, max));
    else if (r.added.length > 1) parts.push(locale.addedMany(r.added.length, r.tags.length, max));
    // an invalid entry is announced by its alert; duplicates and overflow only politely
    if (msg && !msg.alert) parts.push(msg.text);
    if (parts.length) say(parts.join('. '));
    return leftoverText(r.rejected);
  };

  const remove = (i: number, focusNext: boolean) => {
    if (disabled || i < 0 || i >= tags.length) return;
    const tag = tags[i];
    commit(tags.filter((_, k) => k !== i));
    setRemovedStack((st) => [...st, { tag, index: i }].slice(-UNDO_LIMIT));
    setShowUndo(true);
    setMessage(null);
    setArmed(null);
    setFlash(null);
    say(locale.removed(tag));
    if (focusNext) focusAfter.current = i;
    else inputRef.current?.focus();
  };

  const undo = () => {
    if (disabled) return false;
    const st = [...removedStack];
    while (st.length) {
      const last = st.at(-1)!;
      if (duplicateIndex(tags, last.tag, caseSensitive) >= 0) {
        st.pop(); // already back (e.g. typed again)
        continue;
      }
      if (full) {
        // no room: keep it for a later undo
        setRemovedStack(st);
        setMessage({ text: locale.max(maxCount ?? 0), alert: false });
        say(locale.max(maxCount ?? 0));
        return true;
      }
      st.pop();
      setRemovedStack(st);
      commit(insertTag(tags, last.tag, last.index));
      setShowUndo(st.length > 0);
      setMessage(null);
      setArmed(null);
      say(locale.restored(last.tag));
      inputRef.current?.focus();
      return true;
    }
    setRemovedStack([]);
    setShowUndo(false);
    return false;
  };

  const onInput = (e: ChangeEvent<HTMLInputElement>) => {
    const t = e.target.value;
    setMessage(null);
    setArmed(null);
    setShowUndo(false);
    if (hasSeparator(t, tokenSeparators)) {
      // a separator typed at the end ends the tag; text after it stays to keep typing
      const parts = splitTokens(t, tokenSeparators);
      const endsWithSep = tokenSeparators.some((sep) => t.endsWith(sep));
      const done = endsWithSep ? parts : parts.slice(0, -1);
      const restText = endsWithSep ? '' : (parts.at(-1) ?? '');
      const left = add(done);
      setText([left, restText].filter(Boolean).join(', '));
    } else setText(t);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // keys of an input method (Japanese, Chinese, ...) belong to the word being composed
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter') {
      if (text.trim()) {
        e.preventDefault();
        setText(add(splitTokens(text, tokenSeparators)));
      }
    } else if (e.key === 'Backspace' && text === '' && tags.length && !disabled) {
      e.preventDefault();
      const last = tags.length - 1;
      // first press marks the last chip, the second removes it
      if (armedAt === last) remove(last, false);
      else {
        setArmed(last);
        say(locale.confirmRemove(tags[last]));
      }
    } else if (e.key === 'Escape') {
      if (message || armedAt !== null || showUndo) e.stopPropagation(); // the field used the key; a dialog around it stays open
      setMessage(null);
      setArmed(null);
      setShowUndo(false);
    } else if (!['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) setArmed(null);
  };

  // Ctrl+Z / Cmd+Z from the empty input or a chip's × brings back the last removed tag
  const onBoxKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'z' || !removedStack.length) return;
    if (e.target === inputRef.current && text !== '') return; // the browser undoes the typing
    if (undo()) e.preventDefault();
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (!hasSeparator(pasted, tokenSeparators)) return;
    e.preventDefault();
    setShowUndo(false);
    setText(add(splitTokens(text + pasted, tokenSeparators)));
  };

  const invalid = !!message?.alert;
  const shownStatus = invalid ? 'error' : status;
  const base = id ?? `tag-input-${uid}`;
  const messageId = `${base}-error`;
  const hintId = `${base}-hint`;
  const countId = `${base}-count`;
  const lastRemoved = removedStack.at(-1);
  const undoVisible = showUndo && !!lastRemoved && !disabled;

  return (
    <div {...rest} ref={rootRef} {...slot('root', 'w-full')}>
      <div
        aria-disabled={disabled || undefined}
        onClick={() => inputRef.current?.focus()}
        onKeyDown={onBoxKeyDown}
        {...slot(
          'box',
          cx(
            'flex w-full cursor-text flex-wrap items-center gap-1 py-0.5 pr-1 pl-1',
            MIN_H[size],
            s.text,
            // a rounded-* class on the field itself shapes the box (as before parts existed)
            fieldBox({ status: shownStatus, disabled, variant, rounded: unless(className, 'rounded-md', ROUNDED) }),
            disabled && 'cursor-not-allowed'
          )
        )}
      >
        {prefix && <span {...slot('prefix', 'flex shrink-0 items-center pl-1 text-ink/65 dark:text-ink-dark/65 [&_svg]:size-4')}>{prefix}</span>}
        {tags.length > 0 && (
          // display: contents keeps the chips in the box's own flex wrap
          <div role="list" aria-label={ariaLabel ? `${locale.list}: ${ariaLabel}` : locale.list} className="contents">
            {tags.map((tag, i) => {
              const highlighted = armedAt === i || flash === i;
              if (tagRender)
                return (
                  <div key={`${tag}-${i}`} role="listitem" className="contents">
                    {tagRender({ value: tag, index: i, closable: !disabled, onClose: () => remove(i, false), highlighted })}
                  </div>
                );
              const extra = tagProps?.(tag, i) ?? {};
              return (
                <div
                  key={`${tag}-${i}`}
                  role="listitem"
                  title={extra.title}
                  data-highlighted={highlighted || undefined}
                  {...slot(
                    'tag',
                    cx(
                      'group/tag flex max-w-full items-center gap-0.5 rounded bg-black/5 dark:bg-white/10',
                      disabled ? 'pr-2' : 'pr-0.5',
                      armedAt === i && 'ring-2 ring-danger',
                      flash === i && armedAt !== i && 'ring-2 ring-warning',
                      CHIP[size],
                      extra.className
                    )
                  )}
                >
                  {/* the whole text shows (wrapping) while the chip has focus or is marked */}
                  <span className="truncate group-focus-within/tag:whitespace-normal group-focus-within/tag:[overflow-wrap:anywhere] group-data-[highlighted]/tag:whitespace-normal group-data-[highlighted]/tag:[overflow-wrap:anywhere]">
                    {tag}
                  </span>
                  {!disabled && (
                    <button
                      type="button"
                      ref={(el) => {
                        removeRefs.current[i] = el;
                      }}
                      aria-label={locale.remove(tag)}
                      onClick={(e) => {
                        e.stopPropagation();
                        remove(i, true);
                      }}
                      {...slot(
                        'remove',
                        // before: a 24 px tall hit area also on small chips
                        "relative flex min-w-6 shrink-0 cursor-pointer items-center justify-center self-stretch rounded px-1 text-ink/65 outline-none before:absolute before:inset-x-0 before:top-1/2 before:h-6 before:-translate-y-1/2 before:content-[''] hover:bg-black/10 hover:text-ink focus-visible:ring-2 focus-visible:ring-primary dark:text-ink-dark/65 dark:hover:bg-white/15 dark:hover:text-ink-dark"
                      )}
                    >
                      <X className="size-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <input
          ref={inputRef}
          id={id}
          value={text}
          disabled={disabled}
          readOnly={full && !text}
          placeholder={tags.length ? undefined : placeholder}
          aria-label={ariaLabel}
          aria-invalid={shownStatus === 'error' || undefined}
          aria-required={item.required || undefined}
          aria-describedby={describedBy(ariaDescribedBy, item.describedBy, message && messageId, full && hintId, showCount && countId)}
          onChange={onInput}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            setArmed(null);
            if (addOnBlur && text.trim()) setText(add(splitTokens(text, tokenSeparators)));
          }}
          {...slot(
            'input',
            cx('h-6 min-w-[6ch] flex-1 bg-transparent px-1 outline-none placeholder:text-ink/65 disabled:cursor-not-allowed dark:placeholder:text-ink-dark/65', invalid && 'text-danger')
          )}
        />
        {showCount && (
          <span id={countId} {...slot('count', cx('shrink-0 px-1 text-xs tabular-nums', full ? 'text-ink dark:text-ink-dark' : 'text-ink/65 dark:text-ink-dark/65'))}>
            <span aria-hidden="true">{maxCount !== undefined ? `${tags.length}/${maxCount}` : tags.length}</span>
            <span className="sr-only">{locale.count(tags.length, max)}</span>
          </span>
        )}
      </div>
      {message && (
        // only an invalid entry is urgent (alert); duplicates and overflow are read through the polite region
        <p key={message.alert ? 'alert' : 'note'} id={messageId} role={message.alert ? 'alert' : undefined} {...slot('error', cx('mt-1 text-xs', message.alert ? 'text-danger dark:text-danger-light' : 'text-ink/75 dark:text-ink-dark/75'))}>
          {message.text}
        </p>
      )}
      {full && !disabled && (
        // linked to the input while full; shown while the field has focus
        <p id={hintId} {...slot('hint', cx('mt-1 text-xs text-ink/75 dark:text-ink-dark/75', !focused && 'sr-only'))}>
          {locale.full(maxCount ?? 0)}
        </p>
      )}
      {undoVisible && (
        <p {...slot('undo', 'mt-1 flex flex-wrap items-center gap-x-2 text-xs text-ink/75 dark:text-ink-dark/75')}>
          <span>{locale.removed(lastRemoved.tag)}</span>
          <button
            type="button"
            onClick={() => undo()}
            className="-my-1 inline-flex min-h-6 cursor-pointer items-center rounded px-1 font-medium text-primary underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary dark:text-primary-light"
          >
            {locale.undo}
          </button>
        </p>
      )}
      <span aria-live="polite" aria-atomic="true" className="sr-only">
        {live}
      </span>
    </div>
  );
}
