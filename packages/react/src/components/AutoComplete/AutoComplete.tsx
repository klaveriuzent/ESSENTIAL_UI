import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { CircleX, Loader2 } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useEscapeLayer } from '../../lib/overlay.ts';
import { FIELD_SIZES, fieldBox, innerInput, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { filterOptions, firstActive, nextEnabled, normalizeOptions, splitMatch, suggestionState } from '@klaveriuzent/essential-ui-core/AutoComplete/autoCompleteUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { CSSProperties, ChangeEvent, FocusEventHandler, HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { FieldBaseProps } from '../Input/Input.tsx';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleX, Loader2 };

const DEFAULT_LOCALE = {
  notFound: 'No suggestions. You can still use what you typed',
  loading: 'Searching…',
  clear: 'Clear text',
  count: (count: number) => (count === 1 ? '1 suggestion' : `${count} suggestions`),
  error: 'Suggestions could not be loaded. Your text is kept.',
  retry: 'Try again',
};

// a screen reader hears the list state once it settles, not on every key
const ANNOUNCE_DELAY = 400;

const iconSlot = 'flex shrink-0 items-center text-ink/65 dark:text-ink-dark/65 [&_svg]:size-4';

/** Props of Highlight. */
export interface HighlightProps {
  /** The label; only text and numbers get the bold match */
  text: ReactNode;
  /** The typed text */
  query: string;
}

/** Label with the typed text in bold; non-text labels are shown as they are. */
export function Highlight({ text, query }: HighlightProps): ReactNode {
  if (typeof text !== 'string' && typeof text !== 'number') return text;
  return splitMatch(text, query).map((p, i) =>
    p.match ? (
      <mark key={i} className="bg-transparent font-semibold text-primary dark:text-primary-light">
        {p.text}
      </mark>
    ) : (
      <span key={i}>{p.text}</span>
    )
  );
}

/** A suggestion: value (the text it fills in), label, a small description under it, disabled. Extra fields stay on it. */
export type AutoCompleteOptionType = {
  /** The text the suggestion fills in */
  value: string | number;
  /** What the row shows. Default: the value */
  label?: ReactNode;
  /** Small text under the label */
  description?: ReactNode;
  /** Cannot be picked */
  disabled?: boolean;
};

/** A suggestion as callbacks get it: an option of `options`, or { value, label } made from a plain string / number. */
export type AutoCompleteItem<O extends AutoCompleteOptionType = AutoCompleteOptionType> = O | { value: string | number; label: string | number; description?: undefined; disabled?: undefined };

/** Parts of an AutoComplete (data-slot="auto-complete-<part>"). */
export type AutoCompletePart = 'root' | 'prefix' | 'input' | 'loading' | 'clear' | 'popup' | 'list' | 'option' | 'label' | 'description' | 'empty' | 'error' | 'retry';

export interface AutoCompleteProps<O extends AutoCompleteOptionType = AutoCompleteOptionType>
  extends Omit<HTMLAttributes<HTMLSpanElement>, 'defaultValue' | 'onChange' | 'onSelect' | 'onFocus' | 'onBlur' | 'placeholder' | 'prefix' | 'className' | 'style'>,
    FieldBaseProps,
    PartProps<AutoCompletePart> {
  /** Suggestions; description shows small under the label. @default [] */
  options?: (O | string | number)[];
  /** The text in the field (free, need not come from options) */
  value?: string | null;
  /** The text in the field (free, need not come from options). @default '' */
  defaultValue?: string;
  /** Receives the text */
  onChange?: (text: string) => void;
  /** When a suggestion is picked */
  onSelect?: { f(value: AutoCompleteItem<O>['value'], option: AutoCompleteItem<O>): void }['f'];
  /** Called whenever the text changes, e.g. to search a server */
  onSearch?: (text: string) => void;
  /** true: label contains the text; false: show options as given (server results). @default true */
  filterOption?: boolean | { f(input: string, option: AutoCompleteItem<O>): boolean }['f'];
  /** Spinner while results are on the way; old results stay dimmed under a "Searching…" row. @default false */
  loading?: boolean;
  /** Suggestions failed to load: the list shows this message (true = the built-in one) and a retry button instead of "no suggestions". The typed text stays */
  error?: boolean | ReactNode;
  /** The retry button of `error` (also Enter in the field). Default: calls onSearch again with the typed text */
  onRetry?: (text: string) => void;
  /** Up / down fill the field with the highlighted suggestion; Esc brings back the typed text. @default false */
  backfill?: boolean;
  /** Bold the matching text in string labels. @default true */
  highlight?: boolean;
  /** Enter picks the first suggestion where the typed text starts a word, without moving to it first; other free text stays as typed. @default true */
  defaultActiveFirstOption?: boolean;
  /** Esc while the list is closed empties the field. @default false */
  clearOnEscape?: boolean;
  /** The list opens when the field gets focus (with suggestions to show). false = only on typing, click or arrow down. @default true */
  openOnFocus?: boolean;
  /** Clear button. @default false */
  allowClear?: boolean;
  /** Icon at the start */
  prefix?: ReactNode;
  /** Text when empty */
  placeholder?: string;
  /** List content when nothing matches; null = the list stays closed */
  notFoundContent?: ReactNode;
  /** Max list height (px). @default 256 */
  listHeight?: number;
  /** Texts: notFound, loading, clear, count, error, retry */
  locale?: ComponentLocaleProp<'AutoComplete'>;
  /** Content of a suggestion row; query = the typed text */
  optionRender?: { f(option: AutoCompleteItem<O>, info: { active: boolean; index: number; query: string }): ReactNode }['f'];
  /** Wraps the suggestion list, e.g. to add a button below it */
  popupRender?: (menu: ReactNode) => ReactNode;
  /** Same as classNames.popup / styles.popup */
  popupClassName?: string;
  /** Same as classNames.popup / styles.popup */
  popupStyle?: CSSProperties;
  /** Name of the input (form submit) */
  name?: string;
  /** Name of the field and the list for screen readers */
  'aria-label'?: string;
  /** Id of the element that names the field and the list. Default inside Form.Item: its label */
  'aria-labelledby'?: string;
  /** Focus of the input */
  onFocus?: FocusEventHandler<HTMLInputElement>;
  /** Blur of the input */
  onBlur?: FocusEventHandler<HTMLInputElement>;
}

/**
 * Free text field with suggestions below it. The value is whatever is typed; picking a suggestion
 * fills it in. onChange receives the text.
 *
 * @param {(string|{value, label?, description?, disabled?})[]} options
 * @param {string} value / defaultValue
 * @param {(text: string) => void} onChange
 * @param {(value, option) => void} onSelect
 * @param {(text: string) => void} onSearch   called as the user types, e.g. to load options from a server
 * @param {boolean|(input, option) => boolean} filterOption   true (default): label contains the text;
 *                                false: show options as given (they come from onSearch already filtered)
 * @param {boolean} loading       a spinner while onSearch results are on the way
 * @param {boolean|ReactNode} error   loading failed: message + retry button (onRetry, default onSearch again)
 * @param {boolean} backfill      moving through the list with the arrow keys fills the field
 * @param {boolean} allowClear
 * @param {boolean} highlight     bold the typed text inside each suggestion (default true)
 * @param {React.ReactNode} prefix
 * @param {number} listHeight     max height of the list
 * @param {boolean} defaultActiveFirstOption   Enter picks the first suggestion where the typed text starts a word
 * @param {boolean} clearOnEscape  Esc with the list closed empties the field
 * @param {boolean} openOnFocus    the list opens on focus (default true)
 * @param {(option, { active, index, query }) => ReactNode} optionRender   content of a suggestion row
 * @param {(menu: ReactNode) => ReactNode} popupRender   wrap the list, e.g. to add a footer
 * @param {string} popupClassName / {object} popupStyle   same as classNames.popup / styles.popup
 * @param {object} classNames / styles   class / style per part: root, prefix, input, loading, clear, popup, list,
 *                                       option, label, description, empty (parts carry data-slot="auto-complete-<part>")
 * Other props (data-*, ...) reach the outer box. Defaults for every AutoComplete can come from
 * <ConfigProvider components={{ AutoComplete: {...} }}>.
 */
export default function AutoComplete<O extends AutoCompleteOptionType = AutoCompleteOptionType>(props: AutoCompleteProps<O>) {
  const {
    options: optionsProp = [],
    value: valueProp,
    defaultValue = '',
    onChange,
    onSelect,
    onSearch,
    onFocus,
    onBlur,
    filterOption = true,
    loading = false,
    error,
    onRetry,
    clearOnEscape = false,
    openOnFocus = true,
    backfill = false,
    allowClear = false,
    highlight = true,
    defaultActiveFirstOption = true,
    placeholder,
    prefix,
    notFoundContent,
    listHeight = 256,
    optionRender,
    popupRender,
    popupClassName,
    popupStyle,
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
    name,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledbyProp,
    ...rest // data-* and other attributes reach the outer box
  } = useComponentProps('AutoComplete', props);
  const slot = slots('auto-complete', {
    className,
    style,
    classNames: popupClassName ? { ...classNames, popup: cx(popupClassName, classNames?.popup) } : classNames,
    styles: popupStyle ? { ...styles, popup: { ...popupStyle, ...styles?.popup } } : styles,
  });
  const { CircleX, Loader2 } = useIcons(ICONS);
  const locale = useComponentLocale('AutoComplete', DEFAULT_LOCALE, localeProp);
  const preset = useFieldPreset('AutoComplete');
  const { size, disabled, status, id, variant, labelId } = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
  const [rawValue, setValue] = useControlled<string | null>(valueProp, defaultValue);
  const text = rawValue ?? '';
  const s = FIELD_SIZES[size];

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [typed, setTyped] = useState(text); // what the user typed (backfill may show another text)
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number; maxHeight: number } | null>(null);
  const [said, setSaid] = useState(''); // text of the live region

  const boxRef = useRef<HTMLSpanElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const optionId = (i: number) => `${listId}-o${i}`;
  const retryRef = useRef<HTMLButtonElement>(null);
  const ariaLabelledby = ariaLabelledbyProp ?? (ariaLabel ? undefined : labelId);

  // plain strings / numbers become { value, label } (options never hold null)
  const options = useMemo((): AutoCompleteItem<O>[] => normalizeOptions(optionsProp), [optionsProp]);
  const shown = useMemo(() => filterOptions(options, typed, filterOption), [options, typed, filterOption]);
  const query = highlight ? typed : '';
  const failed = error !== undefined && error !== null && error !== false && error !== '';
  const canRetry = !!(onRetry || onSearch);
  const state = suggestionState({ loading, error: failed, count: shown.length, typed });
  // the list shows the results, a status row, or both (old results dimmed while searching); notFoundContent null = closed
  const listOpen = !!(open && pos && (state === 'count' || state === 'loading' || state === 'error' || (state === 'notFound' && notFoundContent !== null)));
  const showList = listOpen && state !== 'error' && shown.length > 0;
  useEscapeLayer(listOpen);

  const place = useCallback(() => {
    const r = boxRef.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom;
    const up = below < Math.min(listHeight, 200) + 8 && r.top > below;
    const room = (up ? r.top : below) - 12;
    setPos({
      left: r.left,
      width: r.width,
      top: up ? undefined : r.bottom + 4,
      bottom: up ? window.innerHeight - r.top + 4 : undefined,
      maxHeight: Math.max(80, Math.min(listHeight, room)),
    });
  }, [listHeight]);

  const show = () => {
    if (disabled) return;
    place();
    setOpen(true);
  };
  const close = useCallback(() => {
    setOpen(false);
    setActive(-1);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node | null;
      if (!boxRef.current?.contains(t) && !listRef.current?.contains(t)) close();
    };
    const onMove = (e: Event) => {
      if (!listRef.current?.contains(e.target as Node | null)) place();
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', onMove, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [open, close, place]);

  // a value set from outside (e.g. a Form reset) becomes the search text while the list is closed
  useEffect(() => {
    if (!open) setTyped(text);
  }, [text, open]);

  // the first suggestion that starts a word with the typed text is ready for Enter as soon as the list changes
  useEffect(() => {
    if (!open) return;
    setActive(defaultActiveFirstOption ? firstActive(shown, typed) : -1);
  }, [shown, typed, open, defaultActiveFirstOption]);

  // what a screen reader hears: searching, N suggestions, nothing found or the error, once it settles
  const errorText = typeof error === 'string' ? error : locale.error;
  const message = !listOpen
    ? ''
    : state === 'error'
      ? errorText
      : state === 'loading'
        ? locale.loading
        : state === 'count'
          ? typeof locale.count === 'function'
            ? locale.count(shown.length)
            : String(shown.length)
          : state === 'notFound'
            ? typeof notFoundContent === 'string'
              ? notFoundContent
              : locale.notFound
            : '';
  useEffect(() => {
    if (!message) {
      setSaid('');
      return undefined;
    }
    const t = setTimeout(() => setSaid(message), ANNOUNCE_DELAY);
    return () => clearTimeout(t);
  }, [message]);

  useLayoutEffect(() => {
    if (open && active >= 0) listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const setText = (t: string) => {
    setValue(t);
    onChange?.(t);
  };

  const onInput = (e: ChangeEvent<HTMLInputElement>) => {
    const t = e.target.value;
    setTyped(t);
    setText(t);
    onSearch?.(t);
    show();
  };

  const choose = (o: AutoCompleteItem<O> | undefined) => {
    if (!o || o.disabled) return;
    const t = String(o.value);
    setTyped(t);
    setText(t);
    onSelect?.(o.value, o);
    close();
  };

  const move = (dir: number) => {
    if (!showList) return;
    const next = nextEnabled(shown, active, dir);
    if (next === -1) return;
    setActive(next);
    if (backfill) {
      setValue(String(shown[next].value));
      onChange?.(String(shown[next].value));
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // keys of an input method (Japanese, Chinese, ...) belong to the word being composed
    if (disabled || e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) return show();
      move(e.key === 'ArrowDown' ? 1 : -1);
    } else if (e.key === 'Enter') {
      if (showList && active >= 0 && shown[active]) {
        e.preventDefault();
        choose(shown[active]);
      } else if (listOpen && state === 'error' && canRetry) {
        e.preventDefault();
        retry();
      }
    } else if (e.key === 'Escape') {
      if (listOpen) {
        e.preventDefault();
        if (backfill && text !== typed) setText(typed); // undo the backfilled text
        close();
      } else {
        if (open) close();
        if (clearOnEscape && text !== '') {
          // second Esc: empty the field; a Modal around it stays open
          e.preventDefault();
          e.stopPropagation();
          clear();
        }
      }
    } else if (e.key === 'Tab') {
      // Tab reaches the retry button of a failed search; otherwise it leaves and closes the list
      if (!e.shiftKey && listOpen && state === 'error' && retryRef.current) {
        e.preventDefault();
        retryRef.current.focus();
      } else close();
    }
  };

  const retry = () => {
    inputRef.current?.focus(); // the button goes away once a new search starts
    if (onRetry) onRetry(typed);
    else onSearch?.(typed);
  };

  const onRetryKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
      inputRef.current?.focus();
    } else if (e.key === 'Tab') {
      // back to the field (the popup sits at the end of the page); a second Tab moves on
      e.preventDefault();
      if (!e.shiftKey) close();
      inputRef.current?.focus();
    }
  };

  const clear = () => {
    setTyped('');
    setText('');
    onSearch?.('');
    inputRef.current?.focus();
  };

  const statusRow = 'flex items-center justify-center gap-2 px-3 py-3 text-center text-ink/65 dark:text-ink-dark/65';

  // built only while the list is open; rows that are not options sit outside the listbox
  const menu = listOpen && (
    <>
      {state === 'error' && (
        <div {...slot('error', 'flex flex-col items-center gap-2 px-3 py-3 text-center text-danger dark:text-danger-light')}>
          <span>{failed && error !== true ? error : locale.error}</span>
          {canRetry && (
            <button
              ref={retryRef}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={retry}
              onKeyDown={onRetryKeyDown}
              {...slot(
                'retry',
                'inline-flex min-h-8 cursor-pointer items-center justify-center rounded-md border border-line px-3 text-sm font-medium text-ink pointer-coarse:min-h-11 hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:border-line-dark dark:text-ink-dark dark:hover:bg-white/10'
              )}
            >
              {locale.retry}
            </button>
          )}
        </div>
      )}
      {state === 'loading' && (
        <div {...slot('empty', cx(statusRow, shown.length > 0 && 'border-b border-line py-2 dark:border-line-dark'))}>
          <span aria-hidden="true" className="flex">
            <Loader2 className="size-4 animate-spin" />
          </span>
          {locale.loading}
        </div>
      )}
      {state === 'notFound' && <div {...slot('empty', statusRow)}>{notFoundContent ?? locale.notFound}</div>}
      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
          aria-busy={loading || undefined}
          {...slot('list', cx('overflow-auto p-1 [scrollbar-width:thin]', loading && 'opacity-60'), { maxHeight: (pos?.maxHeight ?? listHeight) - 2 })}
        >
          {shown.map((o, i) => (
            <li
              key={`${String(o.value)}-${i}`}
              id={optionId(i)}
              data-index={i}
              role="option"
              aria-selected={i === active}
              aria-disabled={o.disabled || undefined}
              onMouseEnter={() => !o.disabled && setActive(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(o)}
              {...slot(
                'option',
                cx(
                  'flex flex-col justify-center rounded-md px-3 py-1.5 pointer-coarse:min-h-11',
                  o.disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer',
                  // the active row: a tint plus a primary bar at the start (not just a grey)
                  i === active &&
                    !o.disabled &&
                    'bg-primary/10 shadow-[inset_2px_0_0_var(--color-primary)] forced-colors:outline forced-colors:outline-1 dark:bg-primary-light/15 dark:shadow-[inset_2px_0_0_var(--color-primary-light)]'
                )
              )}
            >
              {optionRender ? (
                optionRender(o, { active: i === active, index: i, query: typed })
              ) : (
                <>
                  <span {...slot('label', 'min-w-0 [overflow-wrap:anywhere]')}>
                    <Highlight text={o.label} query={query} />
                  </span>
                  {o.description && <span {...slot('description', 'min-w-0 text-xs [overflow-wrap:anywhere] text-ink/65 dark:text-ink-dark/65')}>{o.description}</span>}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );

  return (
    <>
      <span
        {...rest}
        ref={boxRef}
        {...slot('root', cx('flex w-full items-center gap-2', s.h, s.px, s.text, fieldBox({ status, disabled, variant, active: !!listOpen, rounded: 'rounded-md' })))}
      >
        {prefix && <span {...slot('prefix', iconSlot)}>{prefix}</span>}
        <input
          ref={inputRef}
          id={id}
          name={name}
          value={text}
          disabled={disabled}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledbyProp}
          aria-autocomplete="list"
          aria-expanded={listOpen}
          aria-controls={showList ? listId : undefined}
          aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
          aria-invalid={status === 'error' || undefined}
          onChange={onInput}
          onKeyDown={onKeyDown}
          onFocus={(e) => {
            if (openOnFocus && (options.length || failed)) show();
            onFocus?.(e);
          }}
          onBlur={onBlur}
          onClick={() => !open && show()}
          {...slot('input', innerInput)}
        />
        {loading && (
          <span aria-hidden="true" {...slot('loading', iconSlot)}>
            <Loader2 className="animate-spin" />
          </span>
        )}
        {allowClear && text !== '' && !disabled && (
          <button
            type="button"
            aria-label={locale.clear}
            onClick={clear}
            {...slot('clear', cx(iconSlot, '-mx-1 size-6 cursor-pointer justify-center rounded hover:text-ink/70 focus-visible:outline-2 focus-visible:outline-primary dark:hover:text-ink-dark/70'))}
          >
            <CircleX />
          </button>
        )}
        <span role="status" className="sr-only">
          {said}
        </span>
      </span>

      {listOpen &&
        pos &&
        createPortal(
          <div
            data-popup
            ref={listRef}
            {...slot(
              'popup',
              'z-[1050] overflow-hidden rounded-md border border-line bg-surface text-sm text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
              { position: 'fixed', left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom }
            )}
          >
            {popupRender ? popupRender(menu) : menu}
          </div>,
          document.body
        )}
    </>
  );
}
