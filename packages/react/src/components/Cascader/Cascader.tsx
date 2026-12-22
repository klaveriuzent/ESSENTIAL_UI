import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { ChevronDown, ChevronRight, CircleX, Loader2, Search } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useEscapeLayer } from '../../lib/overlay.ts';
import { FIELD_SIZES, fieldBox, nameProps, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { textOf } from '@klaveriuzent/essential-ui-core/Select/textOf.js';
import { Highlight } from '../AutoComplete/AutoComplete.tsx';
import { nextEnabled } from '@klaveriuzent/essential-ui-core/AutoComplete/autoCompleteUtils.js';
import { columnsOf, findPath, hasChildren, searchPaths } from '@klaveriuzent/essential-ui-core/Cascader/cascaderUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { CSSProperties, HTMLAttributes, KeyboardEvent, MouseEvent, ReactNode } from 'react';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { FieldBaseProps } from '../Input/Input.tsx';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, ChevronRight, CircleX, Loader2, Search };

const EMPTY: never[] = [];

const DEFAULT_LOCALE = {
  notFound: 'No matches',
  clear: 'Clear',
  level: (n: number) => `Level ${n}`,
};

/** A value of one level of the path. */
export type CascaderValue = string | number;

/** An option of the tree; isLeaf: false = its children load through loadData. Extra fields stay on it. */
export interface CascaderOptionType {
  value: CascaderValue;
  /** What the column and the field show. Default: the value */
  label?: ReactNode;
  /** The next level (options of the same type) */
  children?: this[];
  /** Cannot be picked */
  disabled?: boolean;
  /** false: has children that loadData loads */
  isLeaf?: boolean;
}

/** showSearch as an object: own matching and the number of results. */
export interface CascaderShowSearch<O extends CascaderOptionType = CascaderOptionType> {
  /** Whether a full path matches the typed text */
  filter?: { f(query: string, path: O[]): boolean }['f'];
  /** Most results shown. @default 50 */
  limit?: number;
}

/** A search result: the options of a full path, its text and whether it can be picked. */
interface CascaderSearchResult<O> {
  path: O[];
  text: string;
  disabled: boolean;
}

/** Parts of a Cascader (data-slot="cascader-<part>"); list is the search results. */
export type CascaderPart = 'root' | 'value' | 'placeholder' | 'search' | 'arrow' | 'clear' | 'popup' | 'column' | 'list' | 'option' | 'empty';

export interface CascaderProps<O extends CascaderOptionType = CascaderOptionType>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'placeholder' | 'className' | 'style'>,
    FieldBaseProps,
    PartProps<CascaderPart> {
  /** The option tree; isLeaf: false = its children load through loadData. @default [] */
  options?: O[];
  /** The chosen value path, e.g. [company, plant, warehouse] */
  value?: CascaderValue[] | null;
  /** The chosen value path, e.g. [company, plant, warehouse]. @default [] */
  defaultValue?: CascaderValue[];
  /** Receives the path and the options along it */
  onChange?: { f(path: CascaderValue[], selectedOptions: O[]): void }['f'];
  /** Open the next column on click or on hover. @default 'click' */
  expandTrigger?: 'click' | 'hover';
  /** Any level can be picked, not only the last one. @default false */
  changeOnSelect?: boolean;
  /** Type to search every full path ("A / B / C"); the matching part is bold. filter for your own matching, limit for the number of results. @default false */
  showSearch?: boolean | CascaderShowSearch<O>;
  /** What the field shows for the current choice. Default: the labels joined by the separator */
  displayRender?: { f(labels: ReactNode[], selectedOptions: O[]): ReactNode }['f'];
  /** Called for an isLeaf: false option without children; add its children to options. A spinner shows meanwhile */
  loadData?: { f(selectedOptions: O[]): void }['f'];
  /** Label separator in the field and search results. @default ' / ' */
  separator?: string;
  /** Clear button. @default false */
  allowClear?: boolean;
  /** Text when empty */
  placeholder?: ReactNode;
  /** Text when a search finds nothing. @default 'No matches' */
  notFoundContent?: ReactNode;
  /** Max height of each column (px). @default 256 */
  listHeight?: number;
  /** Texts: notFound, clear, level(n) */
  locale?: ComponentLocaleProp<'Cascader'>;
  /** Content of an option row in a column; level = the column level (from 0) */
  optionRender?: { f(option: O, info: { level: number; active: boolean; chosen: boolean }): ReactNode }['f'];
  /** Wraps the columns, e.g. to add a button below them */
  popupRender?: (menu: ReactNode) => ReactNode;
  /** Same as classNames.popup / styles.popup */
  popupClassName?: string;
  /** Same as classNames.popup / styles.popup */
  popupStyle?: CSSProperties;
  /** Name for screen readers when there is no label (inside a Form.Item its label is used) */
  'aria-label'?: string;
  /** Id of the element that names the field */
  'aria-labelledby'?: string;
}

/**
 * Pick one item from a tree of options, one column per level (e.g. company → plant → warehouse).
 * The value is the path of values; onChange receives (path, selectedOptions).
 *
 * @param {{value, label, children?, disabled?, isLeaf?}[]} options
 * @param {any[]} value / defaultValue
 * @param {(path, selectedOptions) => void} onChange
 * @param {'click'|'hover'} expandTrigger   open the next column on click (default) or on hover
 * @param {boolean} changeOnSelect   any level can be the answer, not only the last one
 * @param {boolean|{filter?, limit?}} showSearch   type to search every full path ("A / B / C")
 * @param {(labels: ReactNode[], selectedOptions) => ReactNode} displayRender   what the field shows
 * @param {(selectedOptions) => void} loadData   lazy levels: called for an option with isLeaf: false
 *                                   and no children yet; add its children to `options` to show them
 * @param {boolean} allowClear
 * @param {string} separator          between labels, in the field and in search results (default ' / ')
 * @param {(option, { level, active, chosen }) => ReactNode} optionRender   content of an option row in a column
 * @param {(menu: ReactNode) => ReactNode} popupRender   wrap the columns, e.g. to add a footer
 * @param {string} popupClassName / {object} popupStyle   same as classNames.popup / styles.popup
 * @param {object} classNames / styles   class / style per part: root, value, placeholder, search, arrow, clear, popup,
 *                                       column, list (search results), option, empty (data-slot="cascader-<part>")
 * Other props (data-*, ...) reach the outer element. Defaults for every Cascader can come from
 * <ConfigProvider components={{ Cascader: {...} }}>.
 */
export default function Cascader<O extends CascaderOptionType = CascaderOptionType>(props: CascaderProps<O>) {
  const {
    options = [],
    value: valueProp,
    defaultValue = [],
    onChange,
    expandTrigger = 'click',
    changeOnSelect = false,
    showSearch = false,
    displayRender,
    loadData,
    allowClear = false,
    separator = ' / ',
    placeholder,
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
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    ...rest // data-* and other attributes reach the outer element
  } = useComponentProps('Cascader', props);
  const slot = slots('cascader', {
    className,
    style,
    classNames: popupClassName ? { ...classNames, popup: cx(popupClassName, classNames?.popup) } : classNames,
    styles: popupStyle ? { ...styles, popup: { ...popupStyle, ...styles?.popup } } : styles,
  });
  const { ChevronDown, ChevronRight, CircleX, Loader2, Search } = useIcons(ICONS);
  const locale = useComponentLocale('Cascader', DEFAULT_LOCALE, localeProp);
  const preset = useFieldPreset('Cascader');
  const { size, disabled, status, id, variant, labelId } = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
  const [rawValue, setValue] = useControlled<CascaderValue[] | null>(valueProp, defaultValue);
  const value = Array.isArray(rawValue) ? rawValue : EMPTY;
  const selected = useMemo(() => findPath(options, value), [options, value]);
  const s = FIELD_SIZES[size];

  const [open, setOpen] = useState(false);
  const [activePath, setActivePath] = useState<CascaderValue[]>([]);
  const [focusCol, setFocusCol] = useState(0);
  const [search, setSearch] = useState('');
  const [searchActive, setSearchActive] = useState(0);
  const [loadingValue, setLoadingValue] = useState<CascaderValue | null>(null);
  const [pos, setPos] = useState<{ left: number; minWidth: number; top?: number; bottom?: number; maxHeight: number } | null>(null);
  useEscapeLayer(open);

  const triggerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const baseId = useId();
  const optId = (col: number, i: number) => `${baseId}-c${col}-${i}`;

  const searching = !!showSearch && search.trim() !== '';
  const searchOpts: CascaderShowSearch<O> = typeof showSearch === 'object' ? showSearch : {};
  const results = useMemo(
    () =>
      searching
        ? (searchPaths(options, search, {
            changeOnSelect,
            separator,
            limit: searchOpts.limit ?? 50,
            filter: searchOpts.filter,
          }))
        : [],
    [searching, options, search, changeOnSelect, separator, searchOpts.limit, searchOpts.filter]
  );
  const columns = columnsOf(options, activePath);

  // a lazily loaded option shows its spinner until its children arrive
  const loadingOption = loadingValue ? findPath(options, activePath).find((o) => o.value === loadingValue) : undefined;
  useEffect(() => {
    if (loadingValue && loadingOption?.children?.length) setLoadingValue(null);
  }, [loadingValue, loadingOption]);

  const place = useCallback(() => {
    const r = triggerRef.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom;
    const up = below < Math.min(listHeight, 200) + 8 && r.top > below;
    const room = (up ? r.top : below) - 12;
    const w = popupRef.current?.offsetWidth ?? 0;
    setPos({
      left: Math.max(8, Math.min(r.left, window.innerWidth - w - 8)),
      minWidth: r.width,
      top: up ? undefined : r.bottom + 4,
      bottom: up ? window.innerHeight - r.top + 4 : undefined,
      maxHeight: Math.max(120, Math.min(listHeight, room)),
    });
  }, [listHeight]);

  // the popup grows as columns open: keep it inside the window
  useLayoutEffect(() => {
    if (open) place();
  }, [open, place, columns.length, searching]);

  const close = useCallback(() => {
    setOpen(false);
    setSearch('');
  }, []);

  const show = () => {
    if (disabled || open) return;
    setActivePath(value);
    setFocusCol(Math.max(0, value.length - 1));
    setSearchActive(0);
    place();
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e: globalThis.MouseEvent) => {
      const t = e.target as Node | null;
      if (!triggerRef.current?.contains(t) && !popupRef.current?.contains(t)) close();
    };
    const onMove = (e: Event) => {
      if (!popupRef.current?.contains(e.target as Node | null)) place();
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

  // keep the keyboard-active row in view
  useLayoutEffect(() => {
    if (!open) return;
    const sel = searching ? `[data-search="${searchActive}"]` : `[data-col="${focusCol}"][data-active="true"]`;
    popupRef.current?.querySelector(sel)?.scrollIntoView({ block: 'nearest' });
  }, [open, searching, searchActive, focusCol, activePath]);

  const commit = (path: CascaderValue[]) => {
    setValue(path);
    onChange?.(path, findPath(options, path));
  };

  const focusField = () => (showSearch ? inputRef.current : triggerRef.current)?.focus();

  /** Opens / picks option `o` of column `col`. */
  const pick = (o: O | undefined, col: number, { fromHover = false } = {}) => {
    if (!o || o.disabled) return;
    const next = [...activePath.slice(0, col), o.value];
    setActivePath(next);
    setFocusCol(col);
    if (hasChildren(o)) {
      if (!o.children?.length && loadData && loadingValue !== o.value) {
        setLoadingValue(o.value);
        loadData(findPath(options, next));
      }
      if (changeOnSelect && !fromHover) commit(next);
      return;
    }
    if (fromHover) return;
    commit(next);
    close();
    focusField();
  };

  const pickResult = (r: CascaderSearchResult<O> | undefined) => {
    if (!r || r.disabled) return;
    commit(r.path.map((o) => o.value));
    close();
    focusField();
  };

  const activeIndex = (col: number) => (columns[col] ?? []).findIndex((o) => o.value === activePath[col]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key) && !(e.key === ' ' && showSearch)) {
        e.preventDefault();
        show();
      }
      return;
    }
    if (e.key === 'Escape' || e.key === 'Tab') {
      if (e.key === 'Escape') e.preventDefault();
      close();
      return;
    }
    if (searching) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const n = nextEnabled(results, searchActive, e.key === 'ArrowDown' ? 1 : -1);
        if (n !== -1) setSearchActive(n);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        pickResult(results[searchActive]);
      }
      return;
    }
    const list = columns[focusCol] ?? [];
    const idx = activeIndex(focusCol);
    const current = list[idx];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const n = nextEnabled(list, idx, e.key === 'ArrowDown' ? 1 : -1);
      if (n !== -1) setActivePath([...activePath.slice(0, focusCol), list[n].value]);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (current && hasChildren(current)) {
        if (current.children?.length) {
          const first = nextEnabled(current.children, -1, 1);
          if (first !== -1) {
            setActivePath([...activePath.slice(0, focusCol + 1), current.children[first].value]);
            setFocusCol(focusCol + 1);
          }
        } else pick(current, focusCol);
      }
    } else if (e.key === 'ArrowLeft') {
      if (focusCol > 0) {
        e.preventDefault();
        setActivePath(activePath.slice(0, focusCol));
        setFocusCol(focusCol - 1);
      }
    } else if (e.key === 'Enter' || (e.key === ' ' && !showSearch)) {
      e.preventDefault();
      if (!current) return;
      if (hasChildren(current) && !changeOnSelect) {
        // same as ArrowRight: go one level deeper
        if (current.children?.length) {
          const first = nextEnabled(current.children, -1, 1);
          if (first !== -1) {
            setActivePath([...activePath.slice(0, focusCol + 1), current.children[first].value]);
            setFocusCol(focusCol + 1);
          }
        } else pick(current, focusCol);
      } else {
        commit(activePath.slice(0, focusCol + 1));
        close();
      }
    }
  };

  const clear = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    commit([]);
    setActivePath([]);
  };

  const labels: ReactNode[] = selected.map((o) => o.label ?? o.value);
  const hasValue = selected.length > 0;
  const shownText = hasValue
    ? displayRender
      ? displayRender(labels, selected)
      : labels.map((l, i) => (
          <span key={i}>
            {i > 0 && separator}
            {l}
          </span>
        ))
    : null;
  const activeId = !open ? undefined : searching ? (results.length ? `${baseId}-s${searchActive}` : undefined) : activeIndex(focusCol) >= 0 ? optId(focusCol, activeIndex(focusCol)) : undefined;

  const comboProps = {
    role: 'combobox' as const,
    'aria-expanded': open,
    'aria-haspopup': 'listbox' as const,
    'aria-controls': open ? `${baseId}-popup` : undefined,
    'aria-activedescendant': activeId,
    ...nameProps(ariaLabel, ariaLabelledby, labelId),
    'aria-invalid': status === 'error' || undefined,
  };

  const row = (active: boolean, chosen: boolean, disabledRow: boolean | undefined) =>
    cx(
      'flex items-center gap-2 rounded-md px-3 py-1.5',
      disabledRow ? 'cursor-not-allowed opacity-40' : 'cursor-pointer',
      chosen && 'font-medium text-primary dark:text-primary-light',
      active && !disabledRow && 'bg-black/5 dark:bg-white/10',
      !active && !disabledRow && 'hover:bg-black/[0.03] dark:hover:bg-white/5'
    );

  // built only while the popup is open
  const menu = !(open && pos) ? null : searching ? (
    <ul role="listbox" aria-label={ariaLabel} {...slot('list', 'w-full overflow-auto p-1 [scrollbar-width:thin]', { maxHeight: pos?.maxHeight })}>
      {results.length === 0 ? (
        <li {...slot('empty', 'px-3 py-3 text-center text-ink/65 dark:text-ink-dark/65')}>{notFoundContent ?? locale.notFound}</li>
      ) : (
        results.map((r, i) => (
          <li
            key={r.text + i}
            id={`${baseId}-s${i}`}
            data-search={i}
            role="option"
            aria-selected={i === searchActive}
            aria-disabled={r.disabled || undefined}
            onMouseEnter={() => !r.disabled && setSearchActive(i)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => pickResult(r)}
            {...slot('option', cx(row(i === searchActive, false, r.disabled), 'whitespace-nowrap'))}
          >
            <span className="truncate">
              <Highlight text={r.text} query={search} />
            </span>
          </li>
        ))
      )}
    </ul>
  ) : (
    columns.map((list, col) => (
      <ul
        key={col}
        role="listbox"
        aria-label={locale.level(col + 1)}
        {...slot('column', 'w-44 shrink-0 overflow-auto border-r border-line p-1 [scrollbar-width:thin] last:border-r-0 dark:border-line-dark', { maxHeight: pos?.maxHeight })}
      >
        {list.map((o, i) => {
          const active = activePath[col] === o.value;
          const chosen = value[col] === o.value && value.slice(0, col).every((v, k) => v === activePath[k]);
          const kids = hasChildren(o);
          return (
            <li
              key={String(o.value)}
              id={optId(col, i)}
              data-col={col}
              data-active={active}
              role="option"
              aria-selected={chosen}
              aria-disabled={o.disabled || undefined}
              title={textOf(o.label) || undefined}
              onMouseEnter={() => expandTrigger === 'hover' && kids && pick(o, col, { fromHover: true })}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(o, col)}
              {...slot('option', row(active, chosen, o.disabled))}
            >
              <span className="min-w-0 flex-1 truncate">{optionRender ? optionRender(o, { level: col, active, chosen }) : (o.label ?? o.value)}</span>
              {loadingValue === o.value && !o.children?.length ? (
                <Loader2 className="size-3.5 shrink-0 animate-spin text-ink/65 dark:text-ink-dark/65" />
              ) : (
                kids && <ChevronRight className="size-3.5 shrink-0 text-ink/65 dark:text-ink-dark/65" />
              )}
            </li>
          );
        })}
      </ul>
    ))
  );

  const valueClass = cx('pointer-events-none absolute inset-0 truncate leading-6', open && 'opacity-50');
  const placeholderClass = 'text-ink/65 dark:text-ink-dark/65';

  return (
    <>
      <div
        {...rest}
        ref={triggerRef}
        id={showSearch ? undefined : id}
        tabIndex={disabled || showSearch ? -1 : 0}
        aria-disabled={disabled || undefined}
        {...(showSearch ? {} : comboProps)}
        onClick={() => (open && !showSearch ? close() : (show(), inputRef.current?.focus()))}
        onKeyDown={onKeyDown}
        {...slot(
          'root',
          cx(
            'group/field relative flex w-full cursor-pointer items-center gap-1 pr-8 outline-none',
            s.h,
            s.pl,
            s.text,
            fieldBox({ status, disabled, variant, active: open, rounded: 'rounded-md' }),
            disabled && 'cursor-not-allowed'
          )
        )}
      >
        {showSearch ? (
          <span className="relative flex min-w-0 flex-1 items-center">
            {!search &&
              (hasValue ? (
                <span {...slot('value', valueClass)}>{shownText}</span>
              ) : (
                <span {...slot('placeholder', cx('pointer-events-none absolute inset-0 truncate leading-6', placeholderClass))}>{placeholder}</span>
              ))}
            <input
              ref={inputRef}
              id={id}
              value={search}
              disabled={disabled}
              autoComplete="off"
              aria-autocomplete="list"
              {...comboProps}
              onChange={(e) => {
                setSearch(e.target.value);
                // the same results the list shows (custom filter and limit included), so Enter picks the row marked first
                setSearchActive(Math.max(0, nextEnabled(searchPaths(options, e.target.value, { changeOnSelect, separator, limit: searchOpts.limit ?? 50, filter: searchOpts.filter }), -1, 1)));
                if (!open) show();
              }}
              onFocus={() => !open && show()}
              {...slot('search', 'h-6 w-full min-w-0 bg-transparent outline-none')}
            />
          </span>
        ) : hasValue ? (
          <span {...slot('value', 'flex-1 truncate')}>{shownText}</span>
        ) : (
          <span {...slot('placeholder', cx('flex-1 truncate', placeholderClass))}>{placeholder}</span>
        )}

        <span {...slot('arrow', 'pointer-events-none absolute top-1/2 right-2.5 flex -translate-y-1/2 text-ink/65 dark:text-ink-dark/65 [&_svg]:size-4')}>
          {open && showSearch ? <Search /> : <ChevronDown />}
        </span>
        {allowClear && hasValue && !disabled && (
          <button
            type="button"
            aria-label={locale.clear}
            onClick={clear}
            {...slot(
              'clear',
              'absolute top-1/2 right-2.5 flex -translate-y-1/2 cursor-pointer bg-surface text-ink/65 opacity-0 group-hover/field:opacity-100 hover:text-ink/70 focus-visible:opacity-100 dark:bg-surface-dark dark:text-ink-dark/65 dark:hover:text-ink-dark/70 [@media(hover:none)]:opacity-100 [&_svg]:size-4'
            )}
          >
            <CircleX />
          </button>
        )}
      </div>

      {open &&
        pos &&
        createPortal(
          <div
            data-popup
            ref={popupRef}
            id={`${baseId}-popup`}
            {...slot(
              'popup',
              cx(
                'z-[1050] flex overflow-hidden rounded-md border border-line bg-surface text-sm text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
                popupRender && 'flex-col' // what popupRender adds goes below the columns
              ),
              { position: 'fixed', left: pos.left, top: pos.top, bottom: pos.bottom, minWidth: searching ? pos.minWidth : undefined, maxWidth: 'calc(100vw - 16px)' }
            )}
          >
            {popupRender ? popupRender(<div className="flex min-w-0">{menu}</div>) : menu}
          </div>,
          document.body
        )}
    </>
  );
}
