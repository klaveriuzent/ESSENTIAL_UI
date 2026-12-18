import { Fragment, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { Check, ChevronDown, CircleX, Loader2, Search, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useEscapeLayer } from '../../lib/overlay.ts';
import { nameProps, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { cellValue, columnFilter, defaultFilter, flattenOptions, gridColumns as gridColumnsOf, selectPopupPosition, wantedPopupWidth } from '@klaveriuzent/essential-ui-core/Select/select.js';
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
import type { SelectColumn as CoreSelectColumn, SelectPopupPosition } from '@klaveriuzent/essential-ui-core/Select/select.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, ChevronDown, CircleX, Loader2, Search, X };

const DEFAULT_LOCALE = { notFound: 'No data', clear: 'Clear', remove: (label: string) => `Remove ${label}` };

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
export type SelectPart = 'root' | 'value' | 'placeholder' | 'tag' | 'search' | 'arrow' | 'clear' | 'popup' | 'header' | 'list' | 'group' | 'option' | 'empty';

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
  /** Spinner icon. @default false */
  loading?: boolean;
  /** Text when nothing matches. @default 'No data' */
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
 * @param {boolean} loading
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
  const notFoundContent = notFoundContentProp ?? locale.notFound;
  const multiple = mode === 'multiple';
  const searchable = showSearch || multiple;
  // size / disabled / variant: own prop > Form > ConfigProvider preset (not the merged props, so a preset stays under the Form)
  const preset = useFieldPreset('Select');
  const { size, disabled, status, id, variant, labelId } = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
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
  const triggerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  // groups ({ label, options }) are flattened; the options keep their own objects, the group title is looked up
  const { flat, groupOf } = flattenOptions(options);

  const tableColumns = Array.isArray(columns) && columns.length > 0 ? columns : null;
  const table = tableColumns !== null;
  // the core reads the columns' dataIndex and calls render with the option as given
  const coreColumns: CoreSelectColumn[] | null = tableColumns;
  const matches = typeof filterOption === 'function' ? filterOption : coreColumns ? columnFilter(coreColumns) : defaultFilter;
  const filtered = searchable && search && filterOption ? flat.filter((o) => matches(search, o)) : flat;
  // the combobox role and its state sit on the div, or on the search input when there is one
  const combo = {
    role: 'combobox' as const,
    'aria-expanded': open,
    'aria-controls': listId,
    'aria-haspopup': 'listbox' as const,
    'aria-activedescendant': open && filtered[active] ? `${listId}-${active}` : undefined,
    'aria-invalid': status === 'error' || undefined,
  };
  // with columns: fixed widths stay, the others share the rest; the last track holds the check mark
  const gridColumns = coreColumns ? gridColumnsOf(coreColumns) : undefined;
  const wantedWidth = wantedPopupWidth(columns, popupWidth);

  const place = useCallback(() => {
    const r = triggerRef.current?.getBoundingClientRect();
    if (!r) return;
    setPos(selectPopupPosition(r, { listHeight, wantedWidth }));
  }, [listHeight, wantedWidth]);

  const openList = () => {
    if (disabled || open) return;
    place();
    setOpen(true);
    const idx = filtered.findIndex((o) => selectedList.includes(o.value));
    setActive(Math.max(0, idx));
  };
  const close = useCallback(() => {
    setOpen(false);
    setSearch('');
  }, []);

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
    const ro = new ResizeObserver(() => place());
    if (triggerRef.current) ro.observe(triggerRef.current);
    return () => {
      ro.disconnect();
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [open, close, place]);

  // Keep the active option visible.
  useLayoutEffect(() => {
    if (open) listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const choose = (option: O | undefined) => {
    if (!option || option.disabled) return;
    if (multiple) {
      const next = selectedList.includes(option.value) ? selectedList.filter((v) => v !== option.value) : [...selectedList, option.value];
      setValue(next);
      onChange?.(next, flat.filter((o) => next.includes(o.value)));
      setSearch('');
      inputRef.current?.focus();
    } else {
      setValue(option.value);
      onChange?.(option.value, option);
      close();
      (searchable ? inputRef.current : triggerRef.current)?.focus();
    }
  };

  const clear = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const next = multiple ? [] : undefined;
    setValue(next);
    onChange?.(next, multiple ? [] : undefined);
  };

  const removeTag = (v: V, e?: { stopPropagation?: () => void }) => {
    e?.stopPropagation?.();
    const next = selectedList.filter((x) => x !== v);
    setValue(next);
    onChange?.(next, flat.filter((o) => next.includes(o.value)));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // keys of an input method (Japanese, Chinese, ...) in the search field belong to the word being composed
    if (disabled || e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (!open && ['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key) && !(e.key === ' ' && searchable)) {
      e.preventDefault();
      openList();
      return;
    }
    if (!open) {
      if (e.key === 'Backspace' && multiple && !search && selectedList.length) removeTag(selectedList[selectedList.length - 1], e);
      return;
    }
    const move = (dir: number) => {
      let i = active;
      for (let n = 0; n < filtered.length; n++) {
        i = (i + dir + filtered.length) % filtered.length;
        if (!filtered[i].disabled) break;
      }
      setActive(i);
    };
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      move(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      move(-1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(filtered[active]);
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      close();
    } else if (e.key === 'Backspace' && multiple && !search && selectedList.length) {
      removeTag(selectedList[selectedList.length - 1], e);
    }
  };

  const optionOf = (v: V) => flat.find((o) => o.value === v);
  const labelOf = (v: V): ReactNode => optionOf(v)?.label ?? String(v);
  const hasValue = selectedList.length > 0;

  const tag = (v: V) => {
    const closable = !disabled;
    if (tagRender) {
      return <Fragment key={String(v)}>{tagRender({ label: labelOf(v), value: v, option: optionOf(v), closable, onClose: (e) => removeTag(v, e) })}</Fragment>;
    }
    return (
      <span key={String(v)} {...slot('tag', SELECT_PARTS.tag)}>
        <span className={SELECT_PARTS.tagLabel}>{labelOf(v)}</span>
        {closable && (
          <button type="button" aria-label={locale.remove(String(labelOf(v)))} onClick={(e) => removeTag(v, e)} className={SELECT_PARTS.tagRemove}>
            <X className={SELECT_PARTS.tagRemoveIcon} />
          </button>
        )}
      </span>
    );
  };

  const menu = (
    <>
      {tableColumns && (
        // column titles above the rows (not options, so outside the listbox)
        <div
          aria-hidden="true"
          {...slot('header', SELECT_PARTS.header, { gridTemplateColumns: gridColumns })}
        >
          {tableColumns.map((c, i) => (
            <span key={c.key ?? i} className={selectHeaderCell(c.align)}>
              {c.title}
            </span>
          ))}
        </div>
      )}
      <ul
        id={listId}
        role="listbox"
        aria-multiselectable={multiple || undefined}
        {...slot('list', SELECT_PARTS.list, { maxHeight: (pos?.maxHeight ?? listHeight) - 2 - (table ? 33 : 0) })}
      >
        {filtered.length === 0 ? (
          <li {...slot('empty', SELECT_PARTS.empty)}>{notFoundContent}</li>
        ) : (
          filtered.flatMap((o, i) => {
            const selected = selectedList.includes(o.value);
            const group = groupOf.get(o);
            const groupTitle = group !== undefined && (i === 0 || groupOf.get(filtered[i - 1]) !== group) && (
              <li key={`group-${i}`} role="presentation" {...slot('group', SELECT_PARTS.group)}>
                {group as ReactNode /* the group's label */}
              </li>
            );
            const row = (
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
                {...slot(
                  'option',
                  selectOption({ table, grouped: group !== undefined, disabled: !!o.disabled, selected, active: i === active }),
                  table ? { gridTemplateColumns: gridColumns } : undefined
                )}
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
            return groupTitle ? [groupTitle, row] : row;
          })
        )}
      </ul>
    </>
  );

  return (
    <>
      <div
        {...rest}
        ref={triggerRef}
        {...(searchable ? {} : { id, tabIndex: disabled ? -1 : 0, ...combo, ...nameProps(ariaLabel, ariaLabelledby, labelId), 'aria-disabled': disabled || undefined })}
        onClick={() => (open && !searchable ? close() : (openList(), inputRef.current?.focus()))}
        onKeyDown={onKeyDown}
        {...slot('root', selectRoot({ multiple, size, status, disabled, variant, open }))}
      >
        {multiple && selectedList.map(tag)}

        {searchable ? (
          <span className={selectSearchBox(multiple)}>
            {!multiple && !search && hasValue && <span {...slot('value', SELECT_PARTS.searchValue)}>{labelOf(selectedList[0])}</span>}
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
                setSearch(e.target.value);
                setActive(0);
                if (!open) openList();
              }}
              onFocus={() => !open && openList()}
              {...slot('search', selectSearch({ multiple, hasValue, search }))}
            />
          </span>
        ) : hasValue ? (
          <span {...slot('value', SELECT_PARTS.value)}>{labelOf(selectedList[0])}</span>
        ) : (
          <span {...slot('placeholder', SELECT_PARTS.placeholder)}>{placeholder}</span>
        )}

        <span {...slot('arrow', SELECT_PARTS.arrow)}>
          {loading ? <Loader2 className={SELECT_PARTS.spinner} /> : open && searchable ? <Search /> : <ChevronDown />}
        </span>
        {allowClear && hasValue && !disabled && (
          <button
            type="button"
            aria-label={locale.clear}
            onClick={clear}
            {...slot('clear', SELECT_PARTS.clear)}
          >
            <CircleX />
          </button>
        )}
      </div>

      {open &&
        pos &&
        createPortal(
          // the wrapper holds the rounded corners and clips the list's scrollbar to them
          <div
            data-popup
            ref={listRef}
            {...slot(
              'popup',
              SELECT_PARTS.popup,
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
