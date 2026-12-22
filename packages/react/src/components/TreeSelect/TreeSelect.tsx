import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { ChevronDown, CircleX, Search, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useEscapeLayer } from '../../lib/overlay.ts';
import { FIELD_SIZES, fieldBox, nameProps, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import Tree from '../Tree/Tree.tsx';
import { conductCheck, indexTree, parentKeys, summarizeChecked, textOfTitle, toggleCheck } from '@klaveriuzent/essential-ui-core/Tree/treeUtils.js';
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
  /** Texts: empty, clear, remove(label), more(n) */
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
const ICONS = { ChevronDown, CircleX, Search, X };

const DEFAULT_LOCALE: ComponentLocale<'TreeSelect'> = { empty: 'No data', clear: 'Clear', remove: (label) => `Remove ${label}`, more: (n) => `+${n}` };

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
  const { ChevronDown, CircleX, Search, X } = useIcons(ICONS);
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
  const fullChecked = useMemo(() => (treeCheckable ? index.order.filter((k) => conductCheck(index, chosen).checked.has(k)) : []), [treeCheckable, index, chosen]);

  const [open, setOpen] = useState(false);
  useEscapeLayer(open);
  const [search, setSearch] = useState('');
  const [pos, setPos] = useState<PopupPos | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const treeId = useId();
  const s = FIELD_SIZES[size];

  const labelOf = (k: TreeKey): ReactNode => {
    const node = index.byKey.get(k)?.node;
    return node ? (node.label ?? node.title) : String(k);
  };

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

  const focusField = () => (searchable ? inputRef.current : triggerRef.current)?.focus();

  const onTreeSelect = (keys: TreeKey[], { node }: { node: N }) => {
    if (multiple) {
      emit(keys);
      setSearch('');
    } else {
      // picking the chosen node again keeps it (a single field is cleared with allowClear)
      emit(keys.length ? keys[0] : node.key);
      close();
      focusField();
    }
  };

  const onTreeCheck = (keys: TreeKey[]) => {
    emit(summarizeChecked(index, new Set(keys), showCheckedStrategy));
    setSearch('');
  };

  const remove = (k: TreeKey, e?: { stopPropagation(): void }) => {
    e?.stopPropagation();
    if (treeCheckable) {
      const next = toggleCheck(index, fullChecked, k, false);
      emit(summarizeChecked(index, next.checked, showCheckedStrategy));
    } else emit(chosen.filter((x) => x !== k));
  };

  const clear = (e: ReactMouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (multiple) emit([]);
    else {
      setValue(null);
      onChange?.(undefined, undefined);
    }
  };

  const focusTree = () => popupRef.current?.querySelector<HTMLElement>('[role="tree"]')?.focus();

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (!open && ['ArrowDown', 'Enter', ' '].includes(e.key) && !(e.key === ' ' && searchable)) {
      e.preventDefault();
      openList();
      requestAnimationFrame(focusTree);
      return;
    }
    if (open && e.key === 'ArrowDown') {
      e.preventDefault();
      focusTree();
    } else if (open && (e.key === 'Escape' || e.key === 'Tab')) close();
    else if (e.key === 'Backspace' && multiple && !search && chosen.length) remove(chosen.at(-1)!, e);
  };

  // keys typed in the tree that belong to the field
  const onTreeKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      focusField();
    } else if (e.key === 'Tab') close();
  };

  const hasValue = chosen.length > 0;
  const shownTags = maxTagCount != null ? chosen.slice(0, maxTagCount) : chosen;
  const hiddenCount = chosen.length - shownTags.length;
  const matcher = filterTreeNode ? (node: N) => filterTreeNode(search, node) : (node: N) => textOfTitle(node.title).toLowerCase().includes(search.trim().toLowerCase());

  // the combobox role and its state sit on the div, or on the search input when there is one
  const combo = { role: 'combobox', 'aria-expanded': open, 'aria-controls': treeId, 'aria-haspopup': 'tree', 'aria-invalid': status === 'error' || undefined } as const;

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
      onKeyDown={onTreeKeyDown}
      locale={{ empty: notFoundContent ?? locale.empty }}
      aria-label={ariaLabel}
    />
  );

  return (
    <>
      <div
        {...rest}
        ref={triggerRef}
        {...(searchable ? {} : { id, tabIndex: disabled ? -1 : 0, ...combo, ...nameProps(ariaLabel, ariaLabelledby, labelId), 'aria-disabled': disabled || undefined })}
        onClick={() => (open && !searchable ? close() : (openList(), inputRef.current?.focus()))}
        onKeyDown={onKeyDown}
        {...slot(
          'root',
          cx(
            'group/field relative flex w-full cursor-pointer items-center gap-1 pr-8 outline-none',
            multiple ? 'min-h-8 flex-wrap py-0.5 pl-1' : cx(s.h, s.pl),
            s.text,
            fieldBox({ status, disabled, variant, active: open, rounded: 'rounded-md' }),
            disabled && 'cursor-not-allowed'
          )
        )}
      >
        {multiple &&
          shownTags.map((k) => (
            <span key={String(k)} {...slot('tag', 'flex h-6 max-w-full items-center gap-1 rounded bg-black/5 pr-1 pl-2 text-sm dark:bg-white/10')}>
              <span className="truncate">{labelOf(k)}</span>
              {!disabled && (
                <button
                  type="button"
                  aria-label={locale.remove(textOfTitle(labelOf(k)))}
                  onClick={(e) => remove(k, e)}
                  className="cursor-pointer text-ink/65 hover:text-ink dark:text-ink-dark/65 dark:hover:text-ink-dark"
                >
                  <X className="size-3" />
                </button>
              )}
            </span>
          ))}
        {multiple && hiddenCount > 0 && (
          <span {...slot('more', 'flex h-6 items-center rounded bg-black/5 px-2 text-sm text-ink/65 dark:bg-white/10 dark:text-ink-dark/65')}>{locale.more(hiddenCount)}</span>
        )}

        {searchable ? (
          <span className={cx('relative flex min-w-[4ch] flex-1 items-center', multiple && 'pl-1')}>
            {!multiple && !search && hasValue && <span {...slot('value', 'pointer-events-none absolute inset-0 truncate leading-6')}>{labelOf(chosen[0])}</span>}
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
              onFocus={() => !open && openList()}
              {...slot('search', 'h-6 w-full min-w-0 bg-transparent outline-none')}
            />
          </span>
        ) : hasValue ? (
          <span {...slot('value', 'flex-1 truncate')}>{labelOf(chosen[0])}</span>
        ) : (
          <span {...slot('placeholder', 'flex-1 truncate text-ink/65 dark:text-ink-dark/65')}>{placeholder}</span>
        )}

        <span {...slot('arrow', 'pointer-events-none absolute top-1/2 right-2.5 flex -translate-y-1/2 text-ink/65 dark:text-ink-dark/65 [&_svg]:size-4')}>
          {open && searchable ? <Search /> : <ChevronDown className={cx('transition-transform', open && 'rotate-180')} />}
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
            // keep focus in the search field while clicking in the tree
            onMouseDown={(e) => searchable && e.preventDefault()}
            {...slot(
              'popup',
              'z-[1050] overflow-hidden rounded-md border border-line bg-surface p-1 text-sm text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
              { position: 'fixed', left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom }
            )}
          >
            {popupRender ? popupRender(tree) : tree}
          </div>,
          document.body
        )}
    </>
  );
}
