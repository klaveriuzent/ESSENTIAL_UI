import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { ChevronDown, CircleX, Loader2, Search, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useEscapeLayer } from '../../lib/overlay.ts';
import { FIELD_SIZES, fieldBox, nameProps, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import Tree from '../Tree/Tree.tsx';
import { conductCheck, indexTree, lockedKeys, parentKeys, searchTree, summarizeChecked, textOfTitle, toggleCheck } from '@klaveriuzent/essential-ui-core/Tree/treeUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp, ComponentSize, FieldStatus, FieldVariant } from '../ConfigProvider/context.ts';
import type { TreeDataNode } from '../Tree/Tree.tsx';
import type { CSSProperties, HTMLAttributes, KeyboardEvent, MouseEvent as ReactMouseEvent, ReactNode } from 'react';
import type { TreeKey } from '@klaveriuzent/essential-ui-core/Tree/treeUtils.js';

/** Parts of a TreeSelect (classNames / styles keys; data-slot="tree-select-<part>"). */
export type TreeSelectPart = 'root' | 'tag' | 'more' | 'value' | 'placeholder' | 'search' | 'arrow' | 'clear' | 'popup' | 'tree';

/** A node of a TreeSelect: a Tree node, optionally with its own label for the field. */
export interface TreeSelectDataNode extends TreeDataNode {
  /** Text shown in the field and passed to onChange (default: the title) */
  label?: ReactNode;
}

/** The value of a TreeSelect: a node key, or keys with multiple / treeCheckable. */
export type TreeSelectValue = TreeKey | TreeKey[];

export interface TreeSelectProps<N extends TreeSelectDataNode = TreeSelectDataNode>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'placeholder' | 'className' | 'style'>,
    PartProps<TreeSelectPart> {
  /** Nested nodes, same as Tree. @default [] */
  treeData?: N[];
  /** The chosen node's key; an array with multiple / treeCheckable */
  value?: TreeSelectValue | null;
  /** The chosen node's key at the start; an array with multiple / treeCheckable */
  defaultValue?: TreeSelectValue | null;
  /** Receives the value and its titles */
  onChange?: (value: TreeSelectValue | undefined, labels: ReactNode | ReactNode[] | undefined) => void;
  /** Pick several nodes, shown as tags. @default false */
  multiple?: boolean;
  /** Cascading checkboxes. @default false */
  treeCheckable?: boolean;
  /** What the value holds with treeCheckable: 'child' only leaves, 'parent' a fully checked parent replaces its children, 'all' everything. @default 'child' */
  showCheckedStrategy?: 'child' | 'parent' | 'all';
  /** Type to filter the tree (always on with multiple). @default false */
  showSearch?: boolean;
  /** Custom match */
  filterTreeNode?: { bivarianceHack(search: string, node: N): boolean }['bivarianceHack'];
  /** Open every branch at the start. @default false */
  treeDefaultExpandAll?: boolean;
  /** Branches open at the start */
  treeDefaultExpandedKeys?: TreeKey[];
  /** Guide lines in the tree. @default false */
  treeLine?: boolean;
  /** Icons in the tree */
  treeIcon?: ReactNode | { bivarianceHack(node: N): ReactNode }['bivarianceHack'];
  /** Tags shown; the rest fold into +n */
  maxTagCount?: number;
  /** Clear button. @default false */
  allowClear?: boolean;
  /** Text when empty */
  placeholder?: ReactNode;
  /** Dropdown max height (px). @default 300 */
  listHeight?: number;
  /** Dropdown min width (px) */
  popupWidth?: number;
  /** Same as Select; can be set once on Form. @default 'middle' */
  size?: ComponentSize;
  /** Same as Select; can be set once on Form */
  status?: FieldStatus;
  /** Same as Select; can be set once on Form. @default 'outlined' */
  variant?: FieldVariant;
  /** Same as Select; can be set once on Form. @default false */
  disabled?: boolean;
  /** Texts: empty, clear, remove(label), more(n), moreLabel(n, labels), removed(label), cleared, results(n), loading, error, retry */
  locale?: ComponentLocaleProp<'TreeSelect'>;
  /** Content of each tree row title */
  treeTitleRender?: { bivarianceHack(node: N): ReactNode }['bivarianceHack'];
  /** Shown when the tree or the search result is empty. @default 'No data' */
  notFoundContent?: ReactNode;
  /** Wraps the tree, e.g. to add a button below it */
  popupRender?: (menu: ReactNode) => ReactNode;
  /** Same as classNames.popup */
  popupClassName?: string;
  /** Same as styles.popup */
  popupStyle?: CSSProperties;
  /** The tree data is loading: a spinner in the field and "Loading…" in the dropdown. @default false */
  loading?: boolean;
  /** Loading the tree data failed: true shows the locale text, a node shows itself (in the dropdown, instead of the tree) */
  error?: boolean | ReactNode;
  /** Adds a "Retry" button to the error message */
  onRetry?: () => void;
  /** Loads the children of a node with isLeaf: false when it opens (same as Tree's loadData) */
  loadData?: { bivarianceHack(node: N): Promise<unknown> | void }['bivarianceHack'];
  /** Field name for screen readers */
  'aria-label'?: string;
}

/** Where the dropdown sits (fixed position). */
interface PopupPos {
  left: number;
  width: number;
  top: number | undefined;
  bottom: number | undefined;
  maxHeight: number;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, CircleX, Loader2, Search, X };

const DEFAULT_LOCALE: ComponentLocale<'TreeSelect'> = {
  empty: 'No data',
  clear: 'Clear',
  remove: (label) => `Remove ${label}`,
  more: (n) => `+${n}`,
  moreLabel: (n, labels) => `${n} more: ${labels}. Show all`,
  removed: (label) => `${label} removed`,
  cleared: 'Selection cleared',
  results: (n) => (n === 0 ? 'No results' : n === 1 ? '1 result' : `${n} results`),
  loading: 'Loading…',
  error: 'The data could not be loaded.',
  retry: 'Retry',
};

/**
 * A field whose dropdown is a tree: pick a cost center, an organization unit or a material category.
 * The value is the chosen node's key (an array with multiple / treeCheckable).
 *
 * @param {object[]} treeData          same nodes as Tree
 * @param {string|string[]} value / defaultValue
 * @param {(value, labels) => void} onChange
 * @param {boolean} multiple           pick several nodes, shown as tags
 * @param {boolean} treeCheckable      checkboxes; checking a parent checks its subtree
 * @param {'all'|'parent'|'child'} showCheckedStrategy   treeCheckable: which checked keys make up
 *        the value: every one, a fully checked parent instead of its children, or only the leaves
 * @param {boolean} showSearch         type to filter the tree (always on with multiple / treeCheckable)
 * @param {(search, node) => boolean} filterTreeNode
 * @param {boolean} treeDefaultExpandAll
 * @param {string[]} treeDefaultExpandedKeys
 * @param {boolean} treeLine           guide lines in the tree
 * @param {number} maxTagCount         tags shown before a "+n" tag
 * @param {number} listHeight          max height of the dropdown (default 300)
 * @param {number} popupWidth
 * @param {(node) => ReactNode} treeTitleRender   content of a tree row
 * @param {ReactNode} notFoundContent  shown when the tree (or the search) has no nodes
 * @param {(menu: ReactNode) => ReactNode} popupRender   wrap the tree, e.g. to add a footer
 * @param {string} popupClassName / {object} popupStyle   same as classNames.popup / styles.popup
 * @param {boolean} loading            spinner in the field, "Loading…" in the dropdown
 * @param {boolean|ReactNode} error    failed to load: a message in the dropdown (true = the locale text)
 * @param {() => void} onRetry         adds a "Retry" button to the error message
 * @param {(node) => Promise} loadData  loads the children of a node with isLeaf: false when it opens
 * @param {object} classNames / styles   class / style per part: root, tag, more, value, placeholder, search, arrow,
 *                                       clear, popup, tree (parts carry data-slot="tree-select-<part>")
 * Other props (data-*, ...) reach the outer element. Defaults for every TreeSelect can come from
 * <ConfigProvider components={{ TreeSelect: {...} }}>.
 */
export default function TreeSelect<N extends TreeSelectDataNode = TreeSelectDataNode>(props: TreeSelectProps<N>) {
  const {
    treeData = [],
    value: valueProp,
    defaultValue,
    onChange,
    multiple: multipleProp = false,
    treeCheckable = false,
    showCheckedStrategy = 'child',
    showSearch = false,
    filterTreeNode,
    treeDefaultExpandAll = false,
    treeDefaultExpandedKeys,
    treeLine = false,
    treeIcon,
    treeTitleRender,
    allowClear = false,
    placeholder,
    notFoundContent,
    maxTagCount,
    listHeight = 300,
    popupWidth,
    popupRender,
    popupClassName,
    popupStyle,
    loading = false,
    error,
    onRetry,
    loadData,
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
  } = useComponentProps('TreeSelect', props);
  const slot = slots('tree-select', {
    className,
    style,
    classNames: popupClassName ? { ...classNames, popup: cx(popupClassName, classNames?.popup) } : classNames,
    styles: popupStyle ? { ...styles, popup: { ...popupStyle, ...styles?.popup } } : styles,
  });
  const { ChevronDown, CircleX, Loader2, Search, X } = useIcons(ICONS);
  const locale = useComponentLocale('TreeSelect', DEFAULT_LOCALE, localeProp);
  const multiple = multipleProp || treeCheckable;
  const searchable = showSearch || multiple;
  const preset = useFieldPreset('TreeSelect');
  const { size, disabled, status, id, variant, labelId } = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
  const [value, setValue] = useControlled<TreeSelectValue | null | undefined>(valueProp, defaultValue ?? (multiple ? [] : undefined));
  // multiple / treeCheckable keep an array, a single field one key
  const chosen = useMemo((): TreeKey[] => (multiple ? ((value ?? []) as TreeKey[]) : value === undefined || value === null ? [] : [value as TreeKey]), [multiple, value]);

  const index = useMemo(() => indexTree(treeData), [treeData]);
  const [expanded, setExpanded] = useState<TreeKey[]>(() => treeDefaultExpandedKeys ?? (treeDefaultExpandAll ? parentKeys(index) : []));
  // checkable: the full check state behind the (possibly summarized) value
  const fullChecked = useMemo(() => {
    if (!treeCheckable) return [];
    const { checked } = conductCheck(index, chosen);
    return index.order.filter((k) => checked.has(k));
  }, [treeCheckable, index, chosen]);
  // values no press can change (their row is disabled): the tags have no remove button, and Clear keeps them
  const locked = useMemo(() => (treeCheckable ? lockedKeys(index) : new Set<TreeKey>()), [treeCheckable, index]);

  const [open, setOpen] = useState(false);
  useEscapeLayer(open);
  const [search, setSearch] = useState('');
  const [pos, setPos] = useState<PopupPos | null>(null);
  // "+n" pressed: every tag is shown
  const [showAll, setShowAll] = useState(false);
  // text for the polite live region (search results, removed tags, loading)
  const [announce, setAnnounce] = useState('');
  const triggerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const clearRef = useRef<HTMLButtonElement>(null);
  // a tag button that disappeared (removed, or "+n" expanded): the index of the tag to focus after the render
  const focusTagAt = useRef<number | null>(null);
  // focus is moved back to the field by the component: do not open the dropdown for that focus
  const returning = useRef(false);
  const treeId = useId();
  const popupId = useId();
  const s = FIELD_SIZES[size];

  const labelOf = (k: TreeKey): ReactNode => {
    const node = index.byKey.get(k)?.node;
    return node ? (node.label ?? node.title) : String(k);
  };
  const textOf = (k: TreeKey) => textOfTitle(labelOf(k));

  const place = useCallback(() => {
    const r = triggerRef.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom;
    const up = below < Math.min(listHeight, 220) + 8 && r.top > below;
    const room = (up ? r.top : below) - 12;
    const width = Math.min(Math.max(r.width, popupWidth ?? 0), window.innerWidth - 16);
    setPos({
      left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)),
      width,
      top: up ? undefined : r.bottom + 4,
      bottom: up ? window.innerHeight - r.top + 4 : undefined,
      maxHeight: Math.max(120, Math.min(listHeight, room)),
    });
  }, [listHeight, popupWidth]);

  const openList = () => {
    if (disabled || open) return;
    place();
    setOpen(true);
  };
  const close = useCallback(() => {
    setOpen(false);
    setSearch('');
  }, [setSearch]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e: MouseEvent) => !triggerRef.current?.contains(e.target as Node | null) && !popupRef.current?.contains(e.target as Node | null) && close();
    const onMove = (e: Event) => !popupRef.current?.contains(e.target as Node | null) && place();
    document.addEventListener('mousedown', onDown);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', onMove, true);
    const ro = new ResizeObserver(() => place());
    if (triggerRef.current) ro.observe(triggerRef.current);
    return () => {
      ro.disconnect();
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [open, close, place]);

  const emit = (next: TreeSelectValue | undefined) => {
    setValue(next);
    onChange?.(next, multiple ? (next as TreeKey[]).map(labelOf) : next === undefined ? undefined : labelOf(next as TreeKey));
  };

  // back to the field without opening the dropdown again
  const focusField = () => {
    const el = searchable ? inputRef.current : triggerRef.current;
    if (!el || el === document.activeElement) return;
    returning.current = true;
    el.focus();
    returning.current = false;
  };

  // after a tag button disappeared: focus the tag now at that place (or the one before it), else the field
  useEffect(() => {
    const i = focusTagAt.current;
    if (i === null) return;
    focusTagAt.current = null;
    const buttons = triggerRef.current?.querySelectorAll<HTMLButtonElement>('[data-tag-remove]');
    const next = buttons?.length ? buttons[Math.min(i, buttons.length - 1)] : undefined;
    if (next) next.focus();
    else focusField();
  });

  // the number of matches, told to screen readers a moment after typing stops
  const query = search.trim();
  const resultCount = useMemo(() => {
    if (!query) return null;
    const test = filterTreeNode ? (node: N) => filterTreeNode(search, node) : (node: N) => textOfTitle(node.title).toLowerCase().includes(query.toLowerCase());
    return searchTree(index, test).matched.size;
  }, [index, query, search, filterTreeNode]);
  const resultsText = resultCount === null ? null : locale.results(resultCount);
  useEffect(() => {
    if (!open || resultsText === null || loading || error) return undefined;
    const t = setTimeout(() => setAnnounce(resultsText), 400);
    return () => clearTimeout(t);
  }, [open, resultsText, loading, error]);
  // loading / failure while the dropdown is open
  const errorText = error === true ? locale.error : typeof error === 'string' ? error : null;
  useEffect(() => {
    if (!open) return;
    if (loading) setAnnounce(locale.loading);
    else if (errorText) setAnnounce(errorText);
  }, [open, loading, errorText, locale.loading]);

  const onTreeSelect = (keys: TreeKey[], { node }: { node: N }) => {
    // multiple keeps the search text, so several matches can be picked in a row
    if (multiple) emit(keys);
    else {
      // picking the chosen node again keeps it (a single field is cleared with allowClear)
      emit(keys.length ? keys[0] : node.key);
      close();
      focusField();
    }
  };

  const onTreeCheck = (keys: TreeKey[]) => emit(summarizeChecked(index, new Set(keys), showCheckedStrategy));

  const remove = (k: TreeKey, e?: { stopPropagation(): void }, refocus = false) => {
    e?.stopPropagation();
    const at = shownTags.filter((x) => !locked.has(x)).indexOf(k);
    if (treeCheckable) {
      const next = toggleCheck(index, fullChecked, k, false);
      emit(summarizeChecked(index, next.checked, showCheckedStrategy));
    } else emit(chosen.filter((x) => x !== k));
    setAnnounce(locale.removed(textOf(k)));
    if (refocus) focusTagAt.current = Math.max(0, at);
  };

  const clear = (e: ReactMouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (multiple) emit(summarizeChecked(index, new Set(fullChecked.filter((k) => locked.has(k))), showCheckedStrategy));
    else {
      setValue(null);
      onChange?.(undefined, undefined);
    }
    setAnnounce(locale.cleared);
    // the button goes away: keep the focus on the field
    focusField();
  };

  // the tree, or the Retry button when loading failed
  const focusPopup = () => (popupRef.current?.querySelector<HTMLElement>('[role="tree"]') ?? popupRef.current?.querySelector<HTMLElement>('[data-retry]'))?.focus();

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    // keys on the tag, "+n" and clear buttons belong to those buttons (Enter / Space press them)
    if (e.target !== e.currentTarget && e.target !== inputRef.current) return;
    if (!open && ['ArrowDown', 'Enter', ' '].includes(e.key) && !(e.key === ' ' && searchable)) {
      e.preventDefault();
      openList();
      requestAnimationFrame(focusPopup);
      return;
    }
    if (open && e.key === 'ArrowDown') {
      e.preventDefault();
      focusPopup();
    } else if (open && (e.key === 'Escape' || e.key === 'Tab')) close();
    else if (e.key === 'Backspace' && multiple && !search) {
      const last = chosen.findLast((k) => !locked.has(k));
      if (last !== undefined) remove(last, e);
    }
  };

  // keys typed in the dropdown that belong to the field
  const onPopupKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      focusField();
    } else if (e.key === 'Tab') {
      // the dropdown sits at the end of the page: leave it from the field, so Tab goes on after the field
      // and Shift+Tab lands on the field itself
      close();
      if (e.shiftKey) {
        e.preventDefault();
        focusField();
      } else if (clearRef.current) clearRef.current.focus();
      else focusField();
    } else if (searchable && e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // typing in the tree goes on in the search field
      e.preventDefault();
      setSearch((t) => t + e.key);
      focusField();
    }
  };

  const hasValue = chosen.length > 0;
  const shownTags = maxTagCount != null && !showAll ? chosen.slice(0, maxTagCount) : chosen;
  const hiddenTags = chosen.slice(shownTags.length);
  const hiddenNames = hiddenTags.map(textOf).join(', ');
  const matcher = filterTreeNode ? (node: N) => filterTreeNode(search, node) : (node: N) => textOfTitle(node.title).toLowerCase().includes(search.trim().toLowerCase());
  const showClear = allowClear && !disabled && chosen.some((k) => !locked.has(k));
  const shown = open && !!pos;

  // the combobox role and its state sit on the div, or on the search input when there is one;
  // aria-controls (the dropdown holding the tree) only while that dropdown is in the page
  const combo = {
    role: 'combobox',
    'aria-expanded': open,
    'aria-controls': shown ? popupId : undefined,
    'aria-haspopup': 'tree',
    'aria-invalid': status === 'error' || undefined,
    'aria-busy': loading || undefined,
  } as const;

  const tree = (
    <Tree
      id={treeId}
      className={slot.cls('tree')}
      style={slot.sty('tree')}
      treeData={treeData}
      height={(pos?.maxHeight ?? listHeight) - 10}
      showLine={treeLine}
      icon={treeIcon}
      titleRender={treeTitleRender}
      expandedKeys={expanded}
      onExpand={setExpanded}
      searchValue={search}
      filterTreeNode={search ? matcher : undefined}
      multiple={multiple}
      selectable={!treeCheckable}
      selectedKeys={treeCheckable ? [] : chosen}
      onSelect={onTreeSelect}
      checkable={treeCheckable}
      checkedKeys={fullChecked}
      onCheck={onTreeCheck}
      onKeyDown={onPopupKeyDown}
      loadData={loadData}
      announceResults={false}
      locale={{ empty: notFoundContent ?? locale.empty, noMatch: () => notFoundContent ?? locale.empty }}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabel ? undefined : (ariaLabelledby ?? labelId)}
    />
  );

  const body = loading ? (
    <div className="flex items-center justify-center gap-2 px-3 py-4 text-ink/65 dark:text-ink-dark/65">
      <Loader2 aria-hidden="true" className="size-4 animate-spin" />
      {locale.loading}
    </div>
  ) : error ? (
    <div className="grid justify-items-center gap-2 px-3 py-4 text-center">
      <span className="text-danger dark:text-danger-light">{error === true ? locale.error : error}</span>
      {onRetry && (
        <button
          type="button"
          data-retry
          onClick={() => {
            focusField();
            onRetry();
          }}
          onKeyDown={onPopupKeyDown}
          className="min-h-8 cursor-pointer rounded-md border border-line px-3 text-sm hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none dark:border-line-dark dark:hover:bg-white/10"
        >
          {locale.retry}
        </button>
      )}
    </div>
  ) : (
    tree
  );

  return (
    <>
      <div
        {...rest}
        ref={triggerRef}
        {...(searchable ? {} : { id, tabIndex: disabled ? -1 : 0, ...combo, ...nameProps(ariaLabel, ariaLabelledby, labelId), 'aria-disabled': disabled || undefined })}
        onClick={() => (open && !searchable ? close() : (openList(), inputRef.current?.focus()))}
        onKeyDown={onKeyDown}
        onBlur={(e) => {
          // focus left the field for somewhere other than the dropdown (e.g. Tab from a tag button)
          const to = e.relatedTarget as Node | null;
          if (open && to && !triggerRef.current?.contains(to) && !popupRef.current?.contains(to)) close();
        }}
        {...slot(
          'root',
          cx(
            'group/field relative flex w-full cursor-pointer items-center gap-1 outline-none',
            showClear ? 'pr-14' : 'pr-8',
            multiple ? 'min-h-8 flex-wrap py-0.5 pl-1' : cx(s.h, s.pl),
            s.text,
            fieldBox({ status, disabled, variant, active: open, rounded: 'rounded-md' }),
            disabled && 'cursor-not-allowed'
          )
        )}
      >
        {multiple &&
          shownTags.map((k) => (
            <span key={String(k)} {...slot('tag', 'flex h-6 max-w-full items-center gap-0.5 rounded bg-black/5 pl-2 text-sm dark:bg-white/10')}>
              <span className={cx('truncate', (disabled || locked.has(k)) && 'pr-2')} title={textOf(k)}>
                {labelOf(k)}
              </span>
              {!disabled && !locked.has(k) && (
                <button
                  type="button"
                  data-tag-remove
                  aria-label={locale.remove(textOf(k))}
                  onClick={(e) => remove(k, e, true)}
                  className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-ink/65 hover:bg-black/5 hover:text-ink focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </span>
          ))}
        {multiple &&
          hiddenTags.length > 0 &&
          (disabled ? (
            <span title={hiddenNames} {...slot('more', 'flex h-6 items-center rounded bg-black/5 px-2 text-sm text-ink/65 dark:bg-white/10 dark:text-ink-dark/65')}>
              <span aria-hidden="true">{locale.more(hiddenTags.length)}</span>
              <span className="sr-only">{locale.moreLabel(hiddenTags.length, hiddenNames)}</span>
            </span>
          ) : (
            <button
              type="button"
              title={hiddenNames}
              aria-label={locale.moreLabel(hiddenTags.length, hiddenNames)}
              onClick={(e) => {
                e.stopPropagation();
                focusTagAt.current = shownTags.filter((k) => !locked.has(k)).length;
                setShowAll(true);
              }}
              {...slot(
                'more',
                'flex h-6 min-w-6 cursor-pointer items-center justify-center rounded bg-black/5 px-2 text-sm text-ink/65 hover:bg-black/10 hover:text-ink focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none dark:bg-white/10 dark:text-ink-dark/65 dark:hover:bg-white/15 dark:hover:text-ink-dark'
              )}
            >
              {locale.more(hiddenTags.length)}
            </button>
          ))}

        {searchable ? (
          <span className={cx('relative flex min-w-[4ch] flex-1 items-center', multiple && 'pl-1')}>
            {!multiple && !search && hasValue && (
              <span title={textOf(chosen[0])} {...slot('value', 'pointer-events-none absolute inset-0 truncate leading-6')}>
                {labelOf(chosen[0])}
              </span>
            )}
            {!search && !hasValue && placeholder && (
              <span {...slot('placeholder', 'pointer-events-none absolute inset-0 truncate leading-6 text-ink/65 dark:text-ink-dark/65')}>{placeholder}</span>
            )}
            <input
              ref={inputRef}
              id={id}
              value={search}
              disabled={disabled}
              autoComplete="off"
              {...combo}
              aria-label={ariaLabel}
              aria-labelledby={ariaLabelledby}
              onChange={(e) => {
                setSearch(e.target.value);
                if (!open) openList();
              }}
              onFocus={() => !returning.current && !open && openList()}
              {...slot('search', 'h-6 w-full min-w-0 bg-transparent outline-none')}
            />
          </span>
        ) : hasValue ? (
          <span title={textOf(chosen[0])} {...slot('value', 'flex-1 truncate')}>
            {labelOf(chosen[0])}
          </span>
        ) : (
          <span {...slot('placeholder', 'flex-1 truncate text-ink/65 dark:text-ink-dark/65')}>{placeholder}</span>
        )}

        <span {...slot('arrow', 'pointer-events-none absolute top-1/2 right-2.5 flex -translate-y-1/2 text-ink/65 dark:text-ink-dark/65 [&_svg]:size-4')}>
          {loading ? <Loader2 className="animate-spin" /> : open && searchable ? <Search /> : <ChevronDown className={cx('transition-transform', open && 'rotate-180')} />}
        </span>
        {showClear && (
          <button
            ref={clearRef}
            type="button"
            aria-label={locale.clear}
            onClick={clear}
            {...slot(
              'clear',
              'absolute top-1/2 right-7 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-ink/65 hover:bg-black/5 hover:text-ink focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-4'
            )}
          >
            <CircleX />
          </button>
        )}
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {announce}
      </span>

      {shown &&
        createPortal(
          <div
            data-popup
            id={popupId}
            ref={popupRef}
            aria-busy={loading || undefined}
            // keep focus in the search field while clicking in the tree
            onMouseDown={(e) => searchable && e.preventDefault()}
            {...slot(
              'popup',
              'z-[1050] overflow-hidden rounded-md border border-line bg-surface p-1 text-sm text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
              { position: 'fixed', left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom }
            )}
          >
            {popupRender ? popupRender(body) : body}
          </div>,
          document.body
        )}
    </>
  );
}
