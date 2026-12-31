import { Fragment, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { Check, ChevronDown, CircleX, Loader2, Search, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useEscapeLayer } from '../../lib/overlay.ts';
import { FormItemContext, nameProps, useControlled, useFieldPreset, useFieldProps, useLabelFor } from '../Form/context.ts';
import {
  cellValue,
  columnFilter,
  defaultFilter,
  edgeIndex,
  flattenOptions,
  gridColumns as gridColumnsOf,
  isTypeAheadKey,
  optionRuns,
  selectPopupPosition,
  selectStatusText,
  splitTags,
  stepIndex,
  TYPE_AHEAD_PAUSE,
  typeAhead,
  wantedPopupWidth,
} from '@klaveriuzent/essential-ui-core/Select/select.js';
import { textOf } from '@klaveriuzent/essential-ui-core/Select/textOf.js';
import {
  SELECT_PARTS,
  selectCell,
  selectHeaderCell,
  selectOption,
  selectRoot,
  selectSearch,
  selectSearchBox,
} from '@klaveriuzent/essential-ui-core/recipes/select.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { CSSProperties, HTMLAttributes, Key, KeyboardEvent, MouseEvent, ReactNode } from 'react';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { FieldBaseProps } from '../Input/Input.tsx';
import type { SelectColumn as CoreSelectColumn, SelectPopupPosition, TypeAheadState } from '@klaveriuzent/essential-ui-core/Select/select.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, ChevronDown, CircleX, Loader2, Search, X };

const DEFAULT_LOCALE = {
  notFound: 'No data',
  noMatch: (search: string) => `Nothing matches "${search}"`,
  clear: 'Clear selection',
  remove: (label: string) => `Remove ${label}`,
  loading: 'Loading…',
  loadFailed: 'Could not load the options.',
  retry: 'Try again',
  results: (n: number) => (n === 1 ? '1 result' : `${n} results`),
  added: (label: string) => `${label} added`,
  removed: (label: string) => `${label} removed`,
  cleared: 'Selection cleared',
  undoHint: 'Press Ctrl+Z to undo.',
  restored: 'Selection restored',
  more: (n: number) => `+${n}`,
  moreLabel: (n: number, labels: string) => `${n} more: ${labels}`,
};

/**
 * One option: value, label (what the field shows once chosen), disabled. Extra fields stay on it and
 * reach optionRender / columns / onChange. (A type alias, so it fits the core option shape.)
 */
export type SelectOptionType = {
  /** Value of the option */
  value: string | number;
  /** Text of the option and of the field once chosen */
  label: ReactNode;
  /** Cannot be chosen */
  disabled?: boolean;
};

/** A group of options with a title. */
export type SelectOptionGroup<O extends SelectOptionType = SelectOptionType> = {
  /** Title above the group */
  label: ReactNode;
  options: O[];
};

/** The value: one option value, or an array of them in multiple mode (null / undefined: nothing chosen). */
export type SelectValue<O extends SelectOptionType = SelectOptionType> = O['value'] | O['value'][];

/** A column of a lookup list (columns). */
export interface SelectColumn<O extends SelectOptionType = SelectOptionType> {
  /** Column title */
  title?: ReactNode;
  /** Field of the option shown in the column; an array is a path */
  dataIndex?: string | string[];
  /** Width in px; without it the column shares the rest */
  width?: number;
  align?: 'left' | 'center' | 'right';
  /** React key; dataIndex / index without it */
  key?: Key;
  /** Content of the cell */
  render?: { f(value: unknown, option: O, index: number): ReactNode }['f'];
}

/** What tagRender receives for each chosen value (multiple mode). */
export interface SelectTagRenderProps<O extends SelectOptionType = SelectOptionType> {
  label: ReactNode;
  value: O['value'];
  /** The option of the value; undefined for a value not in options */
  option: O | undefined;
  closable: boolean;
  /** Removes the value */
  onClose: (e?: { stopPropagation(): void }) => void;
}

/** Parts of a Select (data-slot="select-<part>"). */
export type SelectPart =
  | 'root'
  | 'value'
  | 'placeholder'
  | 'tag'
  | 'more'
  | 'search'
  | 'arrow'
  | 'clear'
  | 'popup'
  | 'header'
  | 'list'
  | 'group'
  | 'option'
  | 'empty'
  | 'loading'
  | 'error';

export interface SelectProps<O extends SelectOptionType = SelectOptionType>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'placeholder' | 'className' | 'style'>,
    FieldBaseProps,
    PartProps<SelectPart> {
  /** Options; an item shaped { label, options } becomes a group with a title. @default [] */
  options?: (O | SelectOptionGroup<O>)[];
  /** Selected value; an array in multiple mode */
  value?: SelectValue<O> | null;
  /** Selected value; an array in multiple mode */
  defaultValue?: SelectValue<O> | null;
  /** Called when the selection changes: the value (an array in multiple mode) and its option(s); undefined when cleared */
  onChange?: { f(value: SelectValue<O> | undefined, option: O | O[] | undefined): void }['f'];
  /** Multiple selection */
  mode?: 'multiple';
  /** Type to filter (always on in multiple). @default false */
  showSearch?: boolean;
  /** false = no filtering, or your own function. @default true */
  filterOption?: boolean | { f(input: string, option: O): boolean }['f'];
  /** Clear button. @default false */
  allowClear?: boolean;
  /** Placeholder text */
  placeholder?: ReactNode;
  /** Options are loading: a spinner, a "Loading…" row in the list (read out) and aria-busy. @default false */
  loading?: boolean;
  /** Loading the options failed: true shows the built-in text, or give your own; the search text stays */
  loadError?: ReactNode;
  /** Shows a "Try again" button next to loadError (Enter in an empty list retries too) */
  onRetry?: () => void;
  /** Called with the search text while typing (showSearch / multiple), e.g. to load options from a server */
  onSearch?: (text: string) => void;
  /** Called when the list opens or closes */
  onOpenChange?: (open: boolean) => void;
  /** Multiple mode: tags shown before a "+n" tag that names the rest for screen readers */
  maxTagCount?: number;
  /** Text when nothing matches. @default 'No data' (while searching: 'Nothing matches "…"') */
  notFoundContent?: ReactNode;
  /** Max list height. @default 256 */
  listHeight?: number;
  /** Show the options as table rows with these columns (a master-data lookup); search covers every column */
  columns?: SelectColumn<O>[];
  /** List width in px. Default: the field's width; with columns: the columns' widths */
  popupWidth?: number;
  /** Content of each option row (without columns), e.g. name + city + rating */
  optionRender?: { f(option: O, info: { selected: boolean; index: number }): ReactNode }['f'];
  /** Wrap the list with extra content, e.g. an "Add vendor" button under it */
  popupRender?: (menu: ReactNode) => ReactNode;
  /** Draw the chosen values yourself in multiple mode; onClose removes one */
  tagRender?: { f(props: SelectTagRenderProps<O>): ReactNode }['f'];
  /** Same as classNames.popup / styles.popup */
  popupClassName?: string;
  /** Same as classNames.popup / styles.popup */
  popupStyle?: CSSProperties;
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'Select'>;
  /** Name for screen readers when there is no label (inside a Form.Item its label is used) */
  'aria-label'?: string;
  /** Id of the element that names the field */
  'aria-labelledby'?: string;
  /** Ids of elements that describe the field (help, error); a Form.Item adds its own */
  'aria-describedby'?: string;
  /** Marks the field required for screen readers (inside a required Form.Item it is set for you) */
  'aria-required'?: boolean | 'true' | 'false';
  /** Marks the value invalid (status="error" sets it too) */
  'aria-invalid'?: boolean | 'true' | 'false' | 'grammar' | 'spelling';
}

/**
 * Dropdown select.
 * onChange receives (value, option) — value is an array in multiple mode.
 *
 * @param {{label, value, disabled?}[]} options   an entry { label, options: [...] } is a group with a title
 * @param {any} value
 * @param {any} defaultValue
 * @param {(value, option) => void} onChange
 * @param {'multiple'} mode
 * @param {boolean} showSearch      type to filter the options (always on in multiple mode)
 * @param {boolean|(input, option) => boolean} filterOption
 * @param {boolean} allowClear
 * @param {boolean} loading         spinner + a "Loading…" row (read out), aria-busy on the list
 * @param {React.ReactNode} loadError  loading failed: true = built-in text; onRetry adds "Try again"
 * @param {(text) => void} onSearch   the search text while typing
 * @param {(open) => void} onOpenChange
 * @param {number} maxTagCount       multiple mode: tags before a "+n" tag
 * @param {React.ReactNode} notFoundContent
 * @param {number} listHeight        max height of the dropdown list
 * @param {{title, dataIndex, width?, align?, render?}[]} columns   show the options as table rows with
 *        these columns (a lookup list, e.g. code / name / unit / last price); search covers every column.
 *        Each option still needs value and label (the label is what the field shows once chosen)
 * @param {number} popupWidth        dropdown width in px (with columns default: the columns' widths, at least the field's)
 * @param {(option, { selected, index }) => ReactNode} optionRender   content of an option row (without columns)
 * @param {(menu: ReactNode) => ReactNode} popupRender   wrap the list, e.g. to add an "Add new" footer
 * @param {({ label, value, option, closable, onClose }) => ReactNode} tagRender   a chosen tag in multiple mode
 * @param {string} popupClassName / {object} popupStyle   same as classNames.popup / styles.popup
 * @param {object} classNames / styles   class / style per part: root, value, placeholder, tag, search, arrow, clear,
 *                                       popup, header, list, group, option, empty (parts carry data-slot="select-<part>")
 * Defaults for every Select can come from <ConfigProvider components={{ Select: {...} }}>.
 *
 * Keyboard: ArrowDown / ArrowUp / Enter / Space open; arrows move past disabled options; Home / End
 * jump to the first / last option and typing a letter jumps to a matching option (without search);
 * Enter chooses; Esc and Tab close; Backspace removes the last tag (multiple); Ctrl+Z puts back what
 * Backspace, a tag's × or the clear button removed. Enter / Space on a × or the clear button only remove.
 */
export default function Select<O extends SelectOptionType = SelectOptionType>(props: SelectProps<O>) {
  const {
    locale: localeProp,
    options = [],
    value: valueProp,
    defaultValue,
    onChange,
    mode,
    showSearch = false,
    filterOption = true,
    allowClear = false,
    loading = false,
    loadError,
    onRetry,
    onSearch,
    onOpenChange,
    maxTagCount,
    placeholder,
    notFoundContent: notFoundContentProp,
    listHeight = 256,
    columns,
    popupWidth,
    optionRender,
    popupRender,
    tagRender,
    popupClassName,
    popupStyle,
    size: _size, // resolved below, so a preset size sits under the Form size
    status: statusProp,
    disabled: _disabled,
    id: idProp,
    variant: _variant,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    'aria-required': ariaRequired,
    'aria-invalid': ariaInvalid,
    className,
    style,
    classNames,
    styles,
    ...rest // data-* and other attributes reach the outer element
  } = useComponentProps('Select', props);
  const slot = slots('select', {
    className,
    style,
    classNames: popupClassName ? { ...classNames, popup: cx(popupClassName, classNames?.popup) } : classNames,
    styles: popupStyle ? { ...styles, popup: { ...popupStyle, ...styles?.popup } } : styles,
  });
  const { Check, ChevronDown, CircleX, Loader2, Search, X } = useIcons(ICONS);
  const locale = useComponentLocale('Select', DEFAULT_LOCALE, localeProp);
  const multiple = mode === 'multiple';
  const searchable = showSearch || multiple;
  // size / disabled / variant: own prop > Form > ConfigProvider preset (not the merged props, so a preset stays under the Form)
  const preset = useFieldPreset('Select');
  const { size, disabled, status, id, variant, labelId } = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
  // help / error ids and required of the Form.Item around it, for the combobox
  const item = useContext(FormItemContext);
  type V = O['value'];
  const [value, setValue] = useControlled<SelectValue<O> | null | undefined>(valueProp, defaultValue ?? (multiple ? [] : undefined));
  // the mode decides the shape: an array in multiple mode, one value otherwise
  const selectedList: V[] = multiple ? ((value ?? []) as V[]) : value === undefined || value === null ? [] : [value as V];

  const [open, setOpen] = useState(false);
  // Esc is handled in onKeyDown; registering keeps a Modal around the Select from closing too.
  useEscapeLayer(open);
  const [search, setSearch] = useState('');
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<SelectPopupPosition | null>(null);
  // what the live region says after an action (added, removed, cleared); '' = the list's own state
  const [said, setSaid] = useState('');
  const triggerRef = useRef<HTMLDivElement>(null);
  // the combobox of a select without search (the search input is the combobox otherwise)
  const comboRef = useRef<HTMLSpanElement>(null);
  // a <label for> does not reach the combobox (not a native field): read its text and act on its click here
  const forLabel = useLabelFor(searchable || ariaLabel || ariaLabelledby || labelId ? undefined : id, comboRef);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  // focus put back on the search input after a remove / clear must not open the list
  const quietFocus = useRef(false);
  const typed = useRef<TypeAheadState>({ text: '', at: 0 });
  // the value before the last remove / clear, put back by Ctrl+Z
  const undoRef = useRef<{ value: SelectValue<O> | undefined } | null>(null);
  const listId = useId();
  const valueId = `${listId}-value`;

  // groups ({ label, options }) are flattened; the options keep their own objects, the group title is looked up
  const { flat, groupOf } = flattenOptions(options);

  const tableColumns = Array.isArray(columns) && columns.length > 0 ? columns : null;
  const table = tableColumns !== null;
  // the core reads the columns' dataIndex and calls render with the option as given
  const coreColumns: CoreSelectColumn[] | null = tableColumns;
  const matches = typeof filterOption === 'function' ? filterOption : coreColumns ? columnFilter(coreColumns) : defaultFilter;
  const filterBy = (text: string) => (searchable && text && filterOption ? flat.filter((o) => matches(text, o)) : flat);
  const filtered = filterBy(search);
  const hasError = loadError !== undefined && loadError !== null && loadError !== false && loadError !== '';
  const errorNode: ReactNode = loadError === true ? locale.loadFailed : loadError;
  const errorText = hasError ? (loadError === true ? locale.loadFailed : textOf(loadError) || locale.loadFailed) : undefined;
  const notFoundContent = notFoundContentProp ?? (searchable && search ? locale.noMatch(search) : locale.notFound);

  const optionOf = (v: V) => flat.find((o) => o.value === v);
  const labelOf = (v: V): ReactNode => optionOf(v)?.label ?? String(v);
  const labelText = (v: V): string => textOf(labelOf(v)) || String(v);
  const hasValue = selectedList.length > 0;
  const showClear = allowClear && hasValue && !disabled;

  // the combobox role and its state sit on the inner span, or on the search input when there is one
  const describedBy =
    [...new Set([!multiple && searchable && hasValue && !search ? valueId : '', ariaDescribedby, item.describedBy].flatMap((x) => (x ? x.split(/\s+/) : [])).filter(Boolean))].join(' ') ||
    undefined;
  const combo = {
    role: 'combobox' as const,
    'aria-expanded': open,
    // only while the list is in the page (a closed list has no element to point at)
    'aria-controls': open ? listId : undefined,
    'aria-haspopup': 'listbox' as const,
    'aria-activedescendant': open && filtered[active] ? `${listId}-${active}` : undefined,
    'aria-invalid': ariaInvalid ?? (status === 'error' || undefined),
    'aria-required': ariaRequired ?? (item.required || undefined),
    'aria-describedby': describedBy,
  };
  // with columns: fixed widths stay, the others share the rest; the last track holds the check mark
  const gridColumns = coreColumns ? gridColumnsOf(coreColumns) : undefined;
  const wantedWidth = wantedPopupWidth(columns, popupWidth);

  const place = useCallback(() => {
    const r = triggerRef.current?.getBoundingClientRect();
    if (!r) return;
    setPos(selectPopupPosition(r, { listHeight, wantedWidth }));
  }, [listHeight, wantedWidth]);

  /** Opens the list; `at` = the option to highlight (default: the chosen one, else the first that can be chosen). */
  const openList = (at?: number) => {
    if (disabled || open) return;
    place();
    setOpen(true);
    setSaid('');
    const idx = filtered.findIndex((o) => selectedList.includes(o.value));
    setActive(at !== undefined && at >= 0 ? at : Math.max(0, idx >= 0 ? idx : edgeIndex(filtered, 1)));
  };
  const close = useCallback(() => {
    setOpen(false);
    setSearch('');
  }, []);

  // onOpenChange once per change (after the render that shows it)
  const lastOpen = useRef(false);
  useEffect(() => {
    if (lastOpen.current === open) return;
    lastOpen.current = open;
    onOpenChange?.(open);
  });

  // a Select that becomes disabled while open closes
  useEffect(() => {
    if (disabled && open) close();
  }, [disabled, open, close]);

  // Close on outside click; follow the trigger on scroll/resize.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: globalThis.MouseEvent) => {
      const t = e.target as Node | null;
      if (!triggerRef.current?.contains(t) && !listRef.current?.contains(t)) close();
    };
    const onMove = (e: Event) => {
      if (!listRef.current?.contains(e.target as Node | null)) place();
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', onMove, true);
    // the trigger grows when chosen tags wrap to a new line (mode="multiple"); keep the list below it
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => place());
    if (ro && triggerRef.current) ro.observe(triggerRef.current);
    return () => {
      ro?.disconnect();
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [open, close, place]);

  // Keep the active option visible.
  useLayoutEffect(() => {
    if (open) listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }, [active, open]);

  /** Focus back on the combobox (the search input, without opening the list). */
  const focusField = () => {
    if (!searchable) {
      comboRef.current?.focus();
      return;
    }
    const el = inputRef.current;
    if (!el || (typeof document !== 'undefined' && document.activeElement === el)) return;
    quietFocus.current = true;
    try {
      el.focus();
    } finally {
      quietFocus.current = false;
    }
  };

  const optionsOf = (list: V[]) => flat.filter((o) => list.includes(o.value));

  const choose = (option: O | undefined) => {
    if (!option || option.disabled) return;
    undoRef.current = null;
    if (multiple) {
      const had = selectedList.includes(option.value);
      const next = had ? selectedList.filter((v) => v !== option.value) : [...selectedList, option.value];
      setValue(next);
      onChange?.(next, optionsOf(next));
      setSearch('');
      // the search is cleared, so the whole list shows again: keep the highlight on the option just chosen
      setActive(Math.max(0, flat.indexOf(option)));
      setSaid((had ? locale.removed : locale.added)(labelText(option.value)));
      inputRef.current?.focus();
    } else {
      setValue(option.value);
      onChange?.(option.value, option);
      setSaid('');
      close();
      focusField();
    }
  };

  /** Remembers the value for Ctrl+Z. */
  const keepForUndo = () => {
    undoRef.current = { value: multiple ? [...selectedList] : selectedList[0] };
  };

  const clear = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    keepForUndo();
    const next = multiple ? [] : undefined;
    setValue(next);
    onChange?.(next, multiple ? [] : undefined);
    setSaid(`${locale.cleared}. ${locale.undoHint}`);
    focusField();
  };

  const removeTag = (v: V, e?: { stopPropagation?: () => void }) => {
    e?.stopPropagation?.();
    if (!selectedList.includes(v)) return;
    keepForUndo();
    const next = selectedList.filter((x) => x !== v);
    setValue(next);
    onChange?.(next, optionsOf(next));
    setSaid(`${locale.removed(labelText(v))}. ${locale.undoHint}`);
    focusField();
  };

  /** Ctrl+Z: puts back the value from before the last remove / clear. */
  const undo = (): boolean => {
    const prev = undoRef.current;
    if (!prev) return false;
    undoRef.current = null;
    setValue(prev.value);
    if (multiple) {
      const list = (prev.value ?? []) as V[];
      onChange?.(list, optionsOf(list));
    } else onChange?.(prev.value, prev.value === undefined || prev.value === null ? undefined : optionOf(prev.value as V));
    setSaid(locale.restored);
    return true;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // keys of an input method (Japanese, Chinese, ...) in the search field belong to the word being composed
    if (disabled || e.nativeEvent.isComposing || e.keyCode === 229) return;
    // keys on a tag's ×, the clear button or anything else inside (popupRender content) are theirs; Esc still closes the list
    if (e.target !== (searchable ? inputRef.current : comboRef.current)) {
      if (open && e.key === 'Escape') close();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'z' && !search && undoRef.current) {
      e.preventDefault();
      undo();
      return;
    }
    // without search: Home / End jump to the ends, typing jumps to a matching option
    if (!searchable && (e.key === 'Home' || e.key === 'End')) {
      e.preventDefault();
      const i = edgeIndex(filtered, e.key === 'Home' ? 1 : -1);
      if (!open) openList(i);
      else if (i >= 0) setActive(i);
      return;
    }
    const now = Date.now();
    const typing = typed.current.text !== '' && now - typed.current.at <= TYPE_AHEAD_PAUSE;
    if (!searchable && isTypeAheadKey(e) && (e.key !== ' ' || typing)) {
      e.preventDefault();
      const from = open ? active : filtered.findIndex((o) => selectedList.includes(o.value));
      const r = typeAhead(filtered, typed.current, e.key, from, now);
      typed.current = r.state;
      if (r.index >= 0) {
        if (open) setActive(r.index);
        else openList(r.index);
      }
      return;
    }
    if (!open && ['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key) && !(e.key === ' ' && searchable)) {
      e.preventDefault();
      openList();
      return;
    }
    if (!open) {
      if (e.key === 'Backspace' && multiple && !search && selectedList.length) removeTag(selectedList[selectedList.length - 1], e);
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(stepIndex(filtered, active, e.key === 'ArrowDown' ? 1 : -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[active]) choose(filtered[active]);
      else if (hasError && onRetry && !loading) onRetry();
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      close();
    } else if (e.key === 'Backspace' && multiple && !search && selectedList.length) {
      removeTag(selectedList[selectedList.length - 1], e);
    }
  };

  const tag = (v: V) => {
    const closable = !disabled;
    if (tagRender) {
      return <Fragment key={String(v)}>{tagRender({ label: labelOf(v), value: v, option: optionOf(v), closable, onClose: (e) => removeTag(v, e) })}</Fragment>;
    }
    return (
      <span key={String(v)} {...slot('tag', SELECT_PARTS.tag)}>
        <span className={SELECT_PARTS.tagLabel} title={labelText(v)}>
          {labelOf(v)}
        </span>
        {closable && (
          <button type="button" aria-label={locale.remove(labelText(v))} onClick={(e) => removeTag(v, e)} className={SELECT_PARTS.tagRemove}>
            <X className={SELECT_PARTS.tagRemoveIcon} />
          </button>
        )}
      </span>
    );
  };
  // maxTagCount: the rest is one "+n" tag that names them for screen readers
  const { shown: shownTags, rest: moreTags } = multiple ? splitTags(selectedList, maxTagCount) : { shown: [], rest: [] };
  const moreLabels = moreTags.map(labelText).join(', ');

  const statusText = selectStatusText({ open, loading, error: errorText, search: searchable ? search : '', count: filtered.length }, locale);
  const live = said || statusText;

  const row = (o: O, i: number, grouped: boolean) => {
    const selected = selectedList.includes(o.value);
    return (
      <li
        key={String(o.value)}
        id={`${listId}-${i}`}
        data-index={i}
        role="option"
        aria-selected={selected}
        aria-disabled={o.disabled || undefined}
        onMouseEnter={() => !o.disabled && setActive(i)}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => choose(o)}
        {...slot('option', selectOption({ table, grouped, disabled: !!o.disabled, selected, active: i === active }), table ? { gridTemplateColumns: gridColumns } : undefined)}
      >
        {tableColumns && coreColumns ? (
          tableColumns.map((c, ci) => (
            <span key={c.key ?? ci} className={selectCell(c.align)}>
              {cellValue(o, coreColumns[ci], i) as ReactNode /* render's result, or the field's value */}
            </span>
          ))
        ) : optionRender ? (
          <span className={SELECT_PARTS.optionContent}>{optionRender(o, { selected, index: i })}</span>
        ) : (
          <span className={SELECT_PARTS.optionLabel}>{o.label}</span>
        )}
        {selected ? <Check strokeWidth={2.5} className={SELECT_PARTS.check} /> : table && <span />}
      </li>
    );
  };

  const menu = (
    <>
      {tableColumns && (
        // column titles above the rows (not options, so outside the listbox)
        <div aria-hidden="true" {...slot('header', SELECT_PARTS.header, { gridTemplateColumns: gridColumns })}>
          {tableColumns.map((c, i) => (
            <span key={c.key ?? i} className={selectHeaderCell(c.align)}>
              {c.title}
            </span>
          ))}
        </div>
      )}
      {/* loading / load error: outside the listbox (not options); the live region reads them */}
      {loading && (
        <div {...slot('loading', SELECT_PARTS.loading)}>
          <Loader2 className={SELECT_PARTS.spinner} />
          {locale.loading}
        </div>
      )}
      {hasError && !loading && (
        <div {...slot('error', SELECT_PARTS.error)}>
          <span>{errorNode}</span>
          {onRetry && (
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onRetry()} className={SELECT_PARTS.retry}>
              {locale.retry}
            </button>
          )}
        </div>
      )}
      <ul
        id={listId}
        role="listbox"
        aria-multiselectable={multiple || undefined}
        aria-busy={loading || undefined}
        {...nameProps(ariaLabel ?? forLabel, ariaLabelledby, labelId)}
        {...slot('list', SELECT_PARTS.list, { maxHeight: (pos?.maxHeight ?? listHeight) - 2 - (table ? 33 : 0) })}
      >
        {filtered.length === 0
          ? !loading &&
            !hasError && (
              <li role="presentation" {...slot('empty', SELECT_PARTS.empty)}>
                {notFoundContent}
              </li>
            )
          : optionRuns(filtered, groupOf).map((run) =>
              run.grouped ? (
                // a group: named by its title, its options inside
                <li key={`group-${run.start}`} role="group" aria-labelledby={`${listId}-g${run.start}`}>
                  <div id={`${listId}-g${run.start}`} {...slot('group', SELECT_PARTS.group)}>
                    {run.group as ReactNode /* the group's label */}
                  </div>
                  <ul role="none" className={SELECT_PARTS.groupList}>
                    {run.options.map((o, k) => row(o, run.start + k, true))}
                  </ul>
                </li>
              ) : (
                <Fragment key={`run-${run.start}`}>{run.options.map((o, k) => row(o, run.start + k, false))}</Fragment>
              )
            )}
      </ul>
    </>
  );

  return (
    <>
      <div
        {...rest}
        ref={triggerRef}
        onClick={() => {
          if (disabled) return;
          if (open && !searchable) close();
          else {
            openList();
            (searchable ? inputRef.current : comboRef.current)?.focus();
          }
        }}
        onKeyDown={onKeyDown}
        {...slot('root', selectRoot({ multiple, size, status, disabled, variant, open, clearable: showClear }))}
      >
        {multiple && shownTags.map(tag)}
        {moreTags.length > 0 && (
          <span {...slot('more', SELECT_PARTS.more)} title={moreLabels}>
            <span aria-hidden="true">{locale.more(moreTags.length)}</span>
            <span className={SELECT_PARTS.srOnly}>{locale.moreLabel(moreTags.length, moreLabels)}</span>
          </span>
        )}

        {searchable ? (
          <span className={selectSearchBox(multiple)}>
            {/* the chosen label is drawn over the input; the input reads it through aria-describedby */}
            {!multiple && !search && hasValue && (
              <span id={valueId} aria-hidden="true" title={labelText(selectedList[0])} {...slot('value', SELECT_PARTS.searchValue)}>
                {labelOf(selectedList[0])}
              </span>
            )}
            {!search && !hasValue && placeholder && (
<span {...slot('placeholder', SELECT_PARTS.searchPlaceholder)}>{placeholder}</span>
            )}
            <input
              ref={inputRef}
              id={id}
              value={search}
              disabled={disabled}
              autoComplete="off"
              aria-autocomplete="list"
              {...combo}
              aria-label={ariaLabel}
              aria-labelledby={ariaLabelledby}
              onChange={(e) => {
                const text = e.target.value;
                openList();
                setSearch(text);
                setSaid('');
                setActive(Math.max(0, edgeIndex(filterBy(text), 1)));
                onSearch?.(text);
              }}
              onFocus={() => {
                if (!quietFocus.current && !open) openList();
              }}
              {...slot('search', selectSearch({ multiple, hasValue, search }))}
            />
          </span>
        ) : (
          <span
            ref={comboRef}
            id={id}
            tabIndex={disabled ? -1 : 0}
            {...combo}
            {...nameProps(ariaLabel ?? forLabel, ariaLabelledby, labelId)}
            aria-disabled={disabled || undefined}
            className={SELECT_PARTS.combo}
          >
            {hasValue ? (
              <span title={labelText(selectedList[0])} {...slot('value', SELECT_PARTS.value)}>
                {labelOf(selectedList[0])}
              </span>
            ) : (
              <span {...slot('placeholder', SELECT_PARTS.placeholder)}>{placeholder}</span>
            )}
          </span>
        )}

        <span {...slot('arrow', SELECT_PARTS.arrow)}>{loading ? <Loader2 className={SELECT_PARTS.spinner} /> : open && searchable ? <Search /> : <ChevronDown />}</span>
        {showClear && (
          <button type="button" aria-label={locale.clear} onClick={clear} {...slot('clear', SELECT_PARTS.clear)}>
            <CircleX />
          </button>
        )}
        <span role="status" aria-live="polite" aria-atomic="true" className={SELECT_PARTS.srOnly}>
          {live}
        </span>
      </div>

      {open &&
        pos &&
        createPortal(
          // the wrapper holds the rounded corners and clips the list's scrollbar to them
          <div
            data-popup
            ref={listRef}
            {...slot('popup', SELECT_PARTS.popup, { position: 'fixed', left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom })}
          >
            {popupRender ? popupRender(menu) : menu}
          </div>,
          document.body
        )}
    </>
  );
}
