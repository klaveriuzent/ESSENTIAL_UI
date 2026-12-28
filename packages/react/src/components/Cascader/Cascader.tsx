import { useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { ChevronDown, ChevronLeft, ChevronRight, CircleX, Loader2, Search } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useEscapeLayer } from '../../lib/overlay.ts';
import { FIELD_SIZES, FormItemContext, fieldBox, nameProps, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { textOf } from '@klaveriuzent/essential-ui-core/Select/textOf.js';
import { Highlight } from '../AutoComplete/AutoComplete.tsx';
import { nextEnabled } from '@klaveriuzent/essential-ui-core/AutoComplete/autoCompleteUtils.js';
import { columnsOf, findByPrefix, findPath, hasChildren, pathKey, pathText, samePath, searchPaths } from '@klaveriuzent/essential-ui-core/Cascader/cascaderUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { CSSProperties, HTMLAttributes, KeyboardEvent, MouseEvent, ReactNode } from 'react';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { FieldBaseProps } from '../Input/Input.tsx';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, ChevronLeft, ChevronRight, CircleX, Loader2, Search };

const EMPTY: never[] = [];

const DEFAULT_LOCALE = {
  notFound: 'No matches',
  clear: 'Clear',
  level: (n: number) => `Level ${n}`,
  hasChildren: 'has sub-items',
  loading: (label: string) => `Loading ${label}…`,
  loadError: (label: string) => `Could not load ${label}.`,
  retry: 'Try again',
  empty: 'No items',
  results: (n: number) => (n === 1 ? '1 result' : `${n} results`),
  selected: (path: string) => `Selected: ${path}`,
  back: (level: string) => `Back to ${level}`,
};

// below this window width the popup shows one column at a time with a Back button
const NARROW = 480;
// hover expand waits this long, so a pointer crossing other rows on its way does not switch the column
const HOVER_DELAY = 150;

/** A lazy load in progress or done: the path of the option, its children when the load started, and its state. */
interface LoadState {
  key: string;
  path: CascaderValue[];
  before: unknown;
  status: 'loading' | 'error' | 'done';
}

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
export type CascaderPart = 'root' | 'value' | 'placeholder' | 'search' | 'arrow' | 'clear' | 'popup' | 'column' | 'list' | 'option' | 'empty' | 'status';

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
  /**
   * Called for an isLeaf: false option without children; add its children to options. A spinner shows meanwhile.
   * Return a Promise to get a "Could not load / Try again" message when it rejects, and "No items" when it resolves
   * without children
   */
  loadData?: { f(selectedOptions: O[]): void | Promise<unknown> }['f'];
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
  /** Names of the levels for screen readers and the Back button, e.g. ['Company', 'Plant', 'Warehouse']. Default: locale.level(n) */
  levelNames?: string[];
  /** Texts: notFound, clear, level(n), hasChildren, loading(label), loadError(label), retry, empty, results(n), selected(path), back(level) */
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
 * @param {(selectedOptions) => void|Promise} loadData   lazy levels: called for an option with isLeaf: false
 *                                   and no children yet; add its children to `options` to show them. A returned
 *                                   Promise that rejects shows "Try again"; one that resolves without children "No items"
 * @param {string[]} levelNames       names of the levels (screen readers, Back button on narrow screens)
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
    levelNames,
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
    'aria-describedby': ariaDescribedby,
    ...rest // data-* and other attributes reach the outer element
  } = useComponentProps('Cascader', props);
  const slot = slots('cascader', {
    className,
    style,
    classNames: popupClassName ? { ...classNames, popup: cx(popupClassName, classNames?.popup) } : classNames,
    styles: popupStyle ? { ...styles, popup: { ...popupStyle, ...styles?.popup } } : styles,
  });
  const { ChevronDown, ChevronLeft, ChevronRight, CircleX, Loader2, Search } = useIcons(ICONS);
  const locale = useComponentLocale('Cascader', DEFAULT_LOCALE, localeProp);
  const preset = useFieldPreset('Cascader');
  const { size, disabled, status, id, variant, labelId } = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
  const item = useContext(FormItemContext);
  const [rawValue, setValue] = useControlled<CascaderValue[] | null>(valueProp, defaultValue);
  const value = Array.isArray(rawValue) ? rawValue : EMPTY;
  const selected = useMemo(() => findPath(options, value), [options, value]);
  const s = FIELD_SIZES[size];

  const [open, setOpen] = useState(false);
  const [activePath, setActivePath] = useState<CascaderValue[]>([]);
  const [focusCol, setFocusCol] = useState(0);
  const [search, setSearch] = useState('');
  const [searchActive, setSearchActive] = useState(0);
  const [load, setLoad] = useState<LoadState | null>(null);
  // text for the polite live region: loading, load errors, search counts, the picked path
  const [live, setLive] = useState('');
  const [pos, setPos] = useState<{ left: number; minWidth: number; width?: number; top?: number; bottom?: number; maxHeight: number; narrow: boolean } | null>(null);
  useEscapeLayer(open);

  const triggerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const typed = useRef<{ text: string; timer?: ReturnType<typeof setTimeout> }>({ text: '' });
  const skipFocusOpen = useRef(false);
  const baseId = useId();
  const optId = (col: number, i: number) => `${baseId}-c${col}-${i}`;
  const valueId = `${baseId}-value`;
  const narrow = !!pos?.narrow;

  useEffect(() => {
    mounted.current = true;
    const t = typed.current;
    return () => {
      mounted.current = false;
      clearTimeout(hoverTimer.current);
      clearTimeout(t.timer);
    };
  }, []);

  // the same text twice in a row still gets read: a no-break space makes it differ
  const announce = useCallback((text: string) => setLive((prev) => (prev === text ? `${text}\u00a0` : text)), []);
  const levelName = (i: number) => levelNames?.[i] ?? locale.level(i + 1);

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

  // the option a lazy load belongs to, while it still has a level below and no children yet
  const loadOption = useMemo(() => {
    if (!load) return undefined;
    const found = findPath(options, load.path);
    return found.length === load.path.length ? found[found.length - 1] : undefined;
  }, [load, options]);
  const loadStatus = load && loadOption && hasChildren(loadOption) && !loadOption.children?.length ? load.status : null;

  // children arrived (or the option became a leaf / went away): the load is over; children set to a new empty list: done
  useEffect(() => {
    if (!load) return;
    if (!loadOption || !hasChildren(loadOption) || loadOption.children?.length) setLoad(null);
    else if (load.status === 'loading' && loadOption.children !== load.before) setLoad({ ...load, status: 'done' });
  }, [load, loadOption]);

  // tell screen readers what the spinner / the message in the popup says
  const loadLabel = loadOption ? textOf(loadOption.label ?? loadOption.value) : '';
  useEffect(() => {
    if (!loadStatus) return;
    announce(loadStatus === 'loading' ? locale.loading(loadLabel) : loadStatus === 'error' ? locale.loadError(loadLabel) : `${loadLabel}: ${locale.empty}`);
    // announce once per load step, not on every locale object
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadStatus, load?.key, loadLabel, announce]);

  // the message pane after the columns: loading / could not load / no items, for the expanded option
  const paneStatus = !searching && load && loadStatus && load.key === pathKey(activePath) ? loadStatus : null;
  const paneCount = columns.length + (paneStatus ? 1 : 0);
  // narrow screens show one column at a time: the keyboard column (or the message pane after the last column)
  const view = Math.max(0, Math.min(focusCol, paneCount - 1));
  // the column that holds the option being loaded, for aria-busy and its spinner
  const busyCol = loadStatus === 'loading' && load && samePath(load.path.slice(0, -1), activePath.slice(0, load.path.length - 1)) ? load.path.length - 1 : -1;

  const place = useCallback(() => {
    const r = triggerRef.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom;
    const up = below < Math.min(listHeight, 200) + 8 && r.top > below;
    const room = (up ? r.top : below) - 12;
    const isNarrow = window.innerWidth < NARROW;
    const width = isNarrow ? Math.max(0, Math.min(Math.max(r.width, 288), window.innerWidth - 16)) : undefined;
    const w = width ?? popupRef.current?.offsetWidth ?? 0;
    setPos({
      left: Math.max(8, Math.min(r.left, window.innerWidth - w - 8)),
      minWidth: r.width,
      width,
      top: up ? undefined : r.bottom + 4,
      bottom: up ? window.innerHeight - r.top + 4 : undefined,
      maxHeight: Math.max(120, Math.min(listHeight, room)),
      narrow: isNarrow,
    });
  }, [listHeight]);

  // the popup grows as columns open: keep it inside the window
  useLayoutEffect(() => {
    if (open) place();
  }, [open, place, paneCount, searching]);

  const close = useCallback(() => {
    clearTimeout(hoverTimer.current);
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

  // keep the newest column and the keyboard-active row in view (the popup scrolls sideways when columns do not fit)
  useLayoutEffect(() => {
    if (!open) return;
    const root = popupRef.current;
    if (!root) return;
    const into = { block: 'nearest', inline: 'nearest' } as const;
    if (!searching) root.querySelector(`[data-level="${paneCount - 1}"]`)?.scrollIntoView?.(into);
    const sel = searching ? `[data-search="${searchActive}"]` : `[data-col="${focusCol}"][data-active="true"]`;
    root.querySelector(sel)?.scrollIntoView?.(into);
  }, [open, searching, searchActive, focusCol, activePath, paneCount, pos?.narrow]);

  // how many results the search found
  useEffect(() => {
    if (!open || !searching) return;
    announce(results.length ? locale.results(results.length) : textOf(notFoundContent) || locale.notFound);
    // only when the count changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, searching, results.length, announce]);

  const commit = (path: CascaderValue[]) => {
    setValue(path);
    const opts = findPath(options, path);
    onChange?.(path, opts);
    if (opts.length) announce(locale.selected(pathText(opts, separator)));
  };

  const focusField = () => (showSearch ? inputRef.current : triggerRef.current)?.focus();

  /** Starts loadData for option `o` at `path`; a returned Promise ends the spinner (error / no items). */
  const startLoad = (o: O, path: CascaderValue[]) => {
    if (!loadData) return;
    const key = pathKey(path);
    setLoad({ key, path, before: o.children, status: 'loading' });
    const settle = (next: LoadState['status']) => {
      if (mounted.current) setLoad((prev) => (prev && prev.key === key && prev.status === 'loading' ? { ...prev, status: next } : prev));
    };
    let result: void | Promise<unknown>;
    try {
      result = loadData(findPath(options, path));
    } catch {
      settle('error');
      return;
    }
    if (result && typeof (result as Promise<unknown>).then === 'function') (result as Promise<unknown>).then(() => settle('done'), () => settle('error'));
  };

  const retry = () => {
    if (load && loadOption) startLoad(loadOption, load.path);
  };

  /** Opens / picks option `o` of column `col`. */
  const pick = (o: O | undefined, col: number, { fromHover = false } = {}) => {
    if (!o || o.disabled) return;
    const next = [...activePath.slice(0, col), o.value];
    setActivePath(next);
    setFocusCol(col);
    if (hasChildren(o)) {
      if (!o.children?.length && !(load?.status === 'loading' && load.key === pathKey(next))) startLoad(o, next);
      // one column at a time: move on to the level below
      if (narrow && !fromHover) setFocusCol(col + 1);
      if (changeOnSelect && !fromHover) commit(next);
      return;
    }
    if (fromHover) return;
    commit(next);
    close();
    focusField();
  };
  const pickRef = useRef(pick);
  pickRef.current = pick;

  /** Back from column `from` to the one before it (narrow screens, ArrowLeft, Esc on narrow screens). */
  const goBack = (from: number) => {
    if (from <= 0) return;
    setActivePath(activePath.slice(0, from));
    setFocusCol(from - 1);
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
      if (e.key === 'Escape') {
        e.preventDefault();
        // one column at a time: Esc steps back a level first, like the Back button
        if (narrow && !searching && view > 0) {
          goBack(view);
          return;
        }
      }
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
    const activate = (n: number) => n !== -1 && list[n] && setActivePath([...activePath.slice(0, focusCol), list[n].value]);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      activate(nextEnabled(list, idx, e.key === 'ArrowDown' ? 1 : -1));
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      activate(e.key === 'Home' ? nextEnabled(list, -1, 1) : nextEnabled(list, list.length, -1));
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
        goBack(focusCol);
      }
    } else if (e.key === 'Enter' || (e.key === ' ' && !showSearch)) {
      e.preventDefault();
      // the message pane of a failed load: Enter tries again
      if (!current && paneStatus === 'error' && focusCol >= columns.length) {
        retry();
        return;
      }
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
    } else if (!showSearch && e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // type-ahead: letters jump to the next option that starts with them; the same letter again cycles
      const t = typed.current;
      clearTimeout(t.timer);
      t.text += e.key;
      t.timer = setTimeout(() => {
        t.text = '';
      }, 500);
      const query = /^(.)\1+$/u.test(t.text) ? t.text[0] : t.text;
      const n = findByPrefix(list, query, query.length === 1 ? idx : Math.max(0, idx));
      if (n !== -1) {
        e.preventDefault();
        activate(n);
      }
    }
  };

  const clear = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    commit([]);
    setActivePath([]);
    // back to the field, without opening the list on the way
    skipFocusOpen.current = true;
    focusField();
    skipFocusOpen.current = false;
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
    // the search input hides the chosen path from its own value: point at it, so focus reads it
    'aria-describedby': cx(showSearch && hasValue && !search && valueId, ariaDescribedby, item.describedBy) || undefined,
    'aria-required': item.required || undefined,
    'aria-invalid': status === 'error' || undefined,
  };

  const row = (active: boolean, chosen: boolean, disabledRow: boolean | undefined) =>
    cx(
      'flex items-center gap-2 rounded-md px-3 py-1.5 [@media(pointer:coarse)]:min-h-11',
      size === 'large' && 'min-h-11',
      disabledRow ? 'cursor-not-allowed opacity-40' : 'cursor-pointer',
      chosen && 'font-medium text-primary dark:text-primary-light',
      // tint plus a 3 px bar in the primary color, so the active row stands out at 3:1
      active && !disabledRow && 'bg-primary/10 shadow-[inset_3px_0_0_var(--color-primary)] dark:bg-primary-light/15 dark:shadow-[inset_3px_0_0_var(--color-primary-light)]',
      !active && !disabledRow && 'hover:bg-black/[0.03] dark:hover:bg-white/5'
    );

  const colHeight = pos ? Math.max(120, pos.maxHeight - (narrow && view > 0 ? 44 : 0)) : undefined;
  const paneClass = cx(narrow ? 'w-full' : 'w-44', 'flex shrink-0 flex-col items-center justify-center gap-2 p-3 text-center');

  const columnList = (list: O[], col: number) => (
    <ul
      key={col}
      role="listbox"
      aria-label={levelName(col)}
      aria-busy={busyCol === col || undefined}
      data-level={col}
      {...slot('column', cx(narrow ? 'w-full' : 'w-44', 'shrink-0 overflow-auto border-r border-line p-1 [scrollbar-width:thin] last:border-r-0 dark:border-line-dark', narrow && 'border-r-0'), { maxHeight: colHeight })}
    >
      {list.map((o, i) => {
        const active = activePath[col] === o.value;
        const chosen = value[col] === o.value && value.slice(0, col).every((v, k) => v === activePath[k]);
        const kids = hasChildren(o);
        const spinning = busyCol === col && load?.path[col] === o.value && !o.children?.length;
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
            onMouseEnter={() => {
              if (expandTrigger !== 'hover' || !kids || o.disabled) return;
              // a short wait, so crossing rows on the way to the next column does not switch it
              clearTimeout(hoverTimer.current);
              hoverTimer.current = setTimeout(() => pickRef.current(o, col, { fromHover: true }), HOVER_DELAY);
            }}
            onMouseLeave={() => clearTimeout(hoverTimer.current)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              clearTimeout(hoverTimer.current);
              pick(o, col);
            }}
            {...slot('option', row(active, chosen, o.disabled))}
          >
            <span className="min-w-0 flex-1 truncate">{optionRender ? optionRender(o, { level: col, active, chosen }) : (o.label ?? o.value)}</span>
            {kids && <span className="sr-only">, {locale.hasChildren}</span>}
            {spinning ? (
              <Loader2 aria-hidden className="size-3.5 shrink-0 animate-spin text-ink/65 dark:text-ink-dark/65" />
            ) : (
              kids && <ChevronRight aria-hidden className="size-3.5 shrink-0 text-ink/65 dark:text-ink-dark/65" />
            )}
          </li>
        );
      })}
    </ul>
  );

  const pane = paneStatus && (
    <div key="pane" data-level={columns.length} {...slot('status', paneClass, { minHeight: 96, maxHeight: colHeight })}>
      {paneStatus === 'loading' ? (
        <>
          <Loader2 aria-hidden className="size-4 animate-spin text-ink/65 dark:text-ink-dark/65" />
          <span className="text-ink/65 dark:text-ink-dark/65">{locale.loading(loadLabel)}</span>
        </>
      ) : paneStatus === 'error' ? (
        <>
          <span className="text-danger">{locale.loadError(loadLabel)}</span>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={retry}
            className="min-h-8 cursor-pointer rounded-md px-3 font-medium text-primary outline-none hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-primary dark:text-primary-light [@media(pointer:coarse)]:min-h-11"
          >
            {locale.retry}
          </button>
        </>
      ) : (
        <span className="text-ink/65 dark:text-ink-dark/65">{locale.empty}</span>
      )}
    </div>
  );

  // built only while the popup is open
  const menu = !(open && pos) ? null : searching ? (
    results.length === 0 ? (
      // no listbox around the message: a listbox holds options only
      <div {...slot('list', 'w-full p-1')}>
        <div {...slot('empty', 'px-3 py-3 text-center text-ink/65 dark:text-ink-dark/65')}>{notFoundContent ?? locale.notFound}</div>
      </div>
    ) : (
      <ul role="listbox" aria-label={ariaLabel} {...slot('list', 'w-full overflow-auto p-1 [scrollbar-width:thin]', { maxHeight: pos?.maxHeight })}>
        {results.map((r, i) => (
          <li
            key={r.text + i}
            id={`${baseId}-s${i}`}
            data-search={i}
            role="option"
            // the same meaning as in the columns: the path that is the current value
            aria-selected={samePath(r.path.map((o) => o.value), value)}
            aria-disabled={r.disabled || undefined}
            title={r.text}
            onMouseEnter={() => !r.disabled && setSearchActive(i)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => pickResult(r)}
            {...slot('option', cx(row(i === searchActive, false, r.disabled), 'whitespace-nowrap'))}
          >
            <span className="truncate">
              <Highlight text={r.text} query={search} />
            </span>
          </li>
        ))}
      </ul>
    )
  ) : narrow ? (
    <>
      {view > 0 && (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => goBack(view)}
          className="flex min-h-11 w-full shrink-0 cursor-pointer items-center gap-1 border-b border-line px-3 text-left text-primary outline-none hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-primary dark:border-line-dark dark:text-primary-light [&_svg]:size-4"
        >
          <ChevronLeft aria-hidden />
          {locale.back(levelName(view - 1))}
        </button>
      )}
      {view < columns.length ? columnList(columns[view], view) : pane}
    </>
  ) : (
    <>
      {columns.map((list, col) => columnList(list, col))}
      {pane}
    </>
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
                <span id={valueId} {...slot('value', valueClass)}>
                  {shownText}
                </span>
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
              onFocus={() => !open && !skipFocusOpen.current && show()}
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
              // a 24 px target around the 16 px icon; shown on hover, on focus inside the field and on touch screens
              'absolute top-1/2 right-1 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded bg-surface text-ink/65 opacity-0 group-focus-within/field:opacity-100 group-hover/field:opacity-100 hover:text-ink/70 focus-visible:opacity-100 dark:bg-surface-dark dark:text-ink-dark/65 dark:hover:text-ink-dark/70 [@media(hover:none)]:opacity-100 [&_svg]:size-4'
            )}
          >
            <CircleX />
          </button>
        )}
      </div>
      <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {live}
      </span>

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
                // columns that do not fit scroll sideways inside the popup, never the page
                'z-[1050] flex overflow-x-auto overflow-y-hidden rounded-md border border-line bg-surface text-sm text-ink shadow-lg [scrollbar-width:thin] dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
                (popupRender || (narrow && !searching)) && 'flex-col' // what popupRender adds goes below the columns
              ),
              { position: 'fixed', left: pos.left, top: pos.top, bottom: pos.bottom, width: pos.width, minWidth: searching && !pos.width ? pos.minWidth : undefined, maxWidth: 'calc(100vw - 16px)' }
            )}
          >
            {popupRender ? popupRender(<div className={cx('flex min-w-0 overflow-x-auto [scrollbar-width:thin]', narrow && !searching && 'flex-col')}>{menu}</div>) : menu}
          </div>,
          document.body
        )}
    </>
  );
}
