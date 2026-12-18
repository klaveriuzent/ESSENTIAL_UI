import { Fragment, useRef, useState } from 'react';
import { X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { ROUNDED, cx, unless } from '@klaveriuzent/essential-ui-core/cx.js';
import { FIELD_SIZES, fieldBox, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { addTags, hasSeparator, splitTokens } from '@klaveriuzent/essential-ui-core/TagInput/tagInputUtils.js';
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
  remove: (tag: string) => `Remove ${tag}`,
  duplicate: (tag: string) => `"${tag}" is already in the list`,
  invalid: (tag: string) => `"${tag}" is not valid`,
  max: (n: number) => `At most ${n} items`,
};

const CHIP = {
  small: 'h-5 text-xs pl-1.5',
  middle: 'h-6 text-sm pl-2',
  large: 'h-7 text-sm pl-2.5',
};
const MIN_H = { small: 'min-h-6', middle: 'min-h-8', large: 'min-h-10' };

/** What tagRender receives for each chip. */
export interface TagInputTagRenderProps {
  value: string;
  index: number;
  closable: boolean;
  /** Removes the tag */
  onClose: () => void;
}

/** Parts of a TagInput (data-slot="tag-input-<part>"). */
export type TagInputPart = 'root' | 'box' | 'prefix' | 'tag' | 'remove' | 'input' | 'error';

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
  /** Texts: remove(tag), duplicate(tag), invalid(tag), max(n) */
  locale?: ComponentLocaleProp<'TagInput'>;
  /** Draw a chip yourself; call onClose to remove it */
  tagRender?: (props: TagInputTagRenderProps) => ReactNode;
  /** Name of the input for screen readers */
  'aria-label'?: string;
}

/**
 * Field that turns typed text into chips: type and press Enter or a separator. Pasting
 * "a, b; c" adds every part at once. onChange receives the array of strings.
 *
 * @param {string[]} value / defaultValue
 * @param {(tags: string[]) => void} onChange
 * @param {string[]} tokenSeparators   characters that end a tag (default [',']; Enter and new lines always do)
 * @param {(tag) => boolean|string} validate   false or a message rejects the tag (it stays in the field to fix)
 * @param {number} maxCount
 * @param {boolean} caseSensitive      'A' and 'a' count as different tags (default: not)
 * @param {boolean} addOnBlur          leaving the field turns the leftover text into a tag (default true)
 * @param {(tag, index) => object} tagProps   per-chip { className, title } (e.g. a color per domain)
 * @param {(rejected: {value, reason, message?}[]) => void} onReject
 * @param {({ value, index, closable, onClose }) => ReactNode} tagRender   draw a chip yourself
 * @param {object} classNames / styles   class / style per part: root, box, prefix, tag, remove, input, error
 *                                       (parts carry data-slot="tag-input-<part>")
 * Other props (data-*, ...) reach the outer element. Defaults for every TagInput can come from
 * <ConfigProvider components={{ TagInput: {...} }}>.
 */
export default function TagInput(props: TagInputProps) {
  const {
    value: valueProp,
    defaultValue = [],
    onChange,
    tokenSeparators = [','],
    validate,
    maxCount,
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
    ...rest // data-* and other attributes reach the outer element
  } = useComponentProps('TagInput', props);
  const { X } = useIcons(ICONS);
  const locale = useComponentLocale('TagInput', DEFAULT_LOCALE, localeProp);
  const preset = useFieldPreset('TagInput');
  const { size, disabled, status, id, variant } = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
  const slot = slots('tag-input', { className, style, classNames, styles });
  const [rawTags, setTags] = useControlled<string[] | null>(valueProp, defaultValue);
  const tags = Array.isArray(rawTags) ? rawTags : [];
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null); // message for text that could not become a tag
  const inputRef = useRef<HTMLInputElement>(null);
  const s = FIELD_SIZES[size];
  const full = maxCount !== undefined && tags.length >= maxCount;

  const commit = (next: string[]) => {
    setTags(next);
    onChange?.(next);
  };

  /** Adds the tokens; returns the text that should stay in the field (the rejected ones). */
  const add = (tokens: string[]) => {
    if (!tokens.length) return '';
    const r = addTags(tags, tokens, { validate, maxCount, caseSensitive });
    if (r.added.length) commit(r.tags);
    if (r.rejected.length) {
      onReject?.(r.rejected);
      const first = r.rejected[0];
      setError(first.message ?? (first.reason === 'max' ? locale.max(maxCount ?? 0 /* 'max' only happens with a maxCount */) : locale[first.reason](first.value)));
    } else setError(null);
    // keep invalid text to fix; duplicates and overflow are simply dropped
    return r.rejected
      .filter((x) => x.reason === 'invalid')
      .map((x) => x.value)
      .join(', ');
  };

  const remove = (i: number) => {
    commit(tags.filter((_, k) => k !== i));
    setError(null);
    inputRef.current?.focus();
  };

  const onInput = (e: ChangeEvent<HTMLInputElement>) => {
    const t = e.target.value;
    setError(null);
    if (hasSeparator(t, tokenSeparators)) {
      // a separator typed at the end ends the tag; text after it stays to keep typing
      const parts = splitTokens(t, tokenSeparators);
      const endsWithSep = tokenSeparators.some((sep) => t.endsWith(sep));
      const done = endsWithSep ? parts : parts.slice(0, -1);
      const rest = endsWithSep ? '' : (parts.at(-1) ?? '');
      const left = add(done);
      setText([left, rest].filter(Boolean).join(', '));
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
    } else if (e.key === 'Backspace' && text === '' && tags.length) {
      e.preventDefault();
      remove(tags.length - 1);
    } else if (e.key === 'Escape' && error) {
      setError(null);
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (!hasSeparator(pasted, tokenSeparators)) return;
    e.preventDefault();
    setText(add(splitTokens(text + pasted, tokenSeparators)));
  };

  const shownStatus = error ? 'error' : status;
  const errorId = `${id ?? 'taginput'}-error`;

  return (
    <div {...rest} {...slot('root', 'w-full')}>
      <div
        aria-disabled={disabled || undefined}
        onClick={() => inputRef.current?.focus()}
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
        {tags.map((tag, i) => {
          if (tagRender) return <Fragment key={`${tag}-${i}`}>{tagRender({ value: tag, index: i, closable: !disabled, onClose: () => remove(i) })}</Fragment>;
          const extra = tagProps?.(tag, i) ?? {};
          return (
            <span
              key={`${tag}-${i}`}
              title={extra.title}
              {...slot('tag', cx('flex max-w-full items-center gap-0.5 rounded bg-black/5 dark:bg-white/10', disabled ? 'pr-2' : 'pr-0.5', CHIP[size], extra.className))}
            >
              <span className="truncate">{tag}</span>
              {!disabled && (
                <button
                  type="button"
                  aria-label={locale.remove(tag)}
                  onClick={(e) => {
                    e.stopPropagation();
                    remove(i);
                  }}
                  {...slot('remove', 'flex h-full cursor-pointer items-center rounded px-1 text-ink/65 hover:bg-black/10 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/15 dark:hover:text-ink-dark')}
                >
                  <X className="size-3" />
                </button>
              )}
            </span>
          );
        })}
        <input
          ref={inputRef}
          id={id}
          value={text}
          disabled={disabled}
          readOnly={full && !text}
          placeholder={tags.length ? undefined : placeholder}
          aria-label={ariaLabel}
          aria-invalid={shownStatus === 'error' || undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={onInput}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          onBlur={() => addOnBlur && text.trim() && setText(add(splitTokens(text, tokenSeparators)))}
          {...slot(
            'input',
            cx('h-6 min-w-[6ch] flex-1 bg-transparent px-1 outline-none placeholder:text-ink/65 disabled:cursor-not-allowed dark:placeholder:text-ink-dark/65', error && 'text-danger')
          )}
        />
      </div>
      {error && (
        <p id={errorId} role="alert" {...slot('error', 'mt-1 text-xs text-danger dark:text-danger-light')}>
          {error}
        </p>
      )}
    </div>
  );
}
