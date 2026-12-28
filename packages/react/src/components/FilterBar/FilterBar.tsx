import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Bookmark, ChevronDown, ChevronLeft, Plus, Search, Trash2, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import Button from '../Button/Button.tsx';
import Checkbox from '../Checkbox/Checkbox.tsx';
import DatePicker from '../DatePicker/DatePicker.tsx';
import { useControlled } from '../Form/context.ts';
import Input from '../Input/Input.tsx';
import InputNumber from '../InputNumber/InputNumber.tsx';
import { FloatingTrigger } from '../Popover/Popover.tsx';
import Select from '../Select/Select.tsx';
import { describeValue, isComplete, operatorsOf } from '@klaveriuzent/essential-ui-core/FilterBar/filters.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps, SlotProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { DateRangeValue } from '../DatePicker/RangePicker.tsx';
import type { Placement } from '../Popover/Popover.tsx';
import type { Filter, FilterField } from '@klaveriuzent/essential-ui-core/FilterBar/filters.js';
import type { HTMLAttributes, KeyboardEvent, ReactNode, RefObject } from 'react';

/** Parts of a FilterBar (classNames / styles keys; data-slot="filter-bar-<part>"; popup takes only the class). */
export type FilterBarPart = 'root' | 'search' | 'chip' | 'add' | 'clear' | 'actions' | 'saved' | 'popup';

/** One applied filter { field, op, value }; all filters must match (AND). */
export type FilterBarFilter = Filter;

/** A choice of a select field. */
export interface FilterBarOption {
  /** Value put in the filter */
  value: unknown;
  /** Text in the list and on the chip (text reads best: chips join the labels) */
  label?: ReactNode;
}

/**
 * A field that can be filtered. type sets the conditions: text (contains, notContains, eq, startsWith), number
 * (eq, ne, gt, gte, lt, lte, between), select (in, notIn; needs options), date (between, on, before, after).
 * R is the row type getValue reads (for applyFilters).
 */
export interface FilterBarField<R = unknown> extends Omit<FilterField<R>, 'options'> {
  /** Choices of a select field */
  options?: FilterBarOption[];
  /** Icon in the field list of "+ Filter" */
  icon?: ReactNode;
}

/** A saved set of filters. */
export interface FilterBarSavedFilter {
  /** Unique key (onDeleteSavedFilter receives it) */
  key: string;
  /** Name in the menu */
  label: ReactNode;
  /** The filters it applies */
  value: Filter[];
}

/** What chipRender receives besides the filter. */
export interface FilterBarChipInfo {
  /** The filter's field */
  field: FilterBarField;
  /** The condition label, e.g. "is" */
  operator: string;
  /** The value as text, e.g. "Pending, Approved +1" */
  text: string;
}

export interface FilterBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'className' | 'style' | 'children'>, PartProps<FilterBarPart> {
  /** Fields that can be filtered; operators limits the conditions, searchable: false leaves a field out of the search. @default [] */
  fields?: FilterBarField[];
  /** Active filters (controlled); all must match (AND) */
  value?: Filter[] | null;
  /** Active filters at the start (uncontrolled). @default [] */
  defaultValue?: Filter[];
  /** When a filter is added, changed, or removed */
  onChange?(filters: Filter[]): void;
  /** A search box on the left. @default true */
  search?: boolean | { placeholder?: string };
  /** Search text (controlled) */
  searchValue?: string | null;
  /** Search text at the start (uncontrolled). @default '' */
  defaultSearchValue?: string;
  /** Search text changed: on every keystroke, or after searchDebounce ms of no typing */
  onSearch?: (text: string) => void;
  /** Waits this many ms after the last keystroke before calling onSearch (Enter and clearing call it at once). @default 0 */
  searchDebounce?: number;
  /** Shows at most this many chips; the rest fold behind a "+N filters" button. @default all */
  maxChips?: number;
  /** Shows the saved filters menu */
  savedFilters?: FilterBarSavedFilter[];
  /** Lets users save the active filters under a name */
  onSaveFilter?(label: string, filters: Filter[]): void;
  /** A delete button on each saved filter */
  onDeleteSavedFilter?: (key: string) => void;
  /** Content on the right, e.g. the result count; read out politely by screen readers when it changes */
  extra?: ReactNode;
  /** Texts, incl. ops (condition labels) */
  locale?: ComponentLocaleProp<'FilterBar'>;
  /** Own content of a filter chip; clicking it still opens the editor and × still removes it */
  chipRender?(filter: Filter, info: FilterBarChipInfo): ReactNode;
}

type FilterBarLocale = ComponentLocale<'FilterBar'>;
type OpLabel = (field: FilterBarField, op: string) => string;

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Bookmark, ChevronDown, ChevronLeft, Plus, Search, Trash2, X };

const DEFAULT_LOCALE = {
  search: 'Search…',
  addFilter: 'Filter',
  clearAll: 'Clear all',
  apply: 'Apply',
  remove: 'Remove',
  back: 'Back',
  value: 'Value',
  from: 'From',
  to: 'To',
  searchOptions: 'Search options',
  saved: 'Saved filters',
  noSaved: 'No saved filters yet',
  saveCurrent: 'Save current filters',
  savePlaceholder: 'Name, e.g. My pending requests',
  save: 'Save',
  label: 'Filters',
  searchLabel: 'Search',
  addFilterTitle: 'Add filter',
  operator: 'Condition',
  removeFilter: (label: string, value: string) => `Remove filter ${label}: ${value}`,
  activeCount: (count: number) => `${count} active ${count === 1 ? 'filter' : 'filters'}`,
  cleared: 'All filters cleared.',
  undo: 'Undo',
  confirmDelete: 'Delete?',
  moreFilters: (count: number) => `+${count} ${count === 1 ? 'filter' : 'filters'}`,
  fewerFilters: 'Show fewer',
  unknownField: 'Unknown field',
  ops: {
    contains: 'contains',
    notContains: "doesn't contain",
    eq: 'is',
    startsWith: 'starts with',
    ne: 'is not',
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
const NUMBER_SYMBOLS: Partial<Record<string, string>> = { eq: '=', ne: '≠' };

const panelClass = 'rounded-lg border border-line bg-surface text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark';

const FOCUSABLE = 'input:not([disabled]), button:not([disabled]), select, textarea, a[href], [tabindex]:not([tabindex="-1"])';

/**
 * Opens a dialog panel under its trigger on click. Focus moves into the panel when it opens (and when its content
 * changes, see focusKey) and back to the trigger when it closes (Esc, Apply, an outside click).
 */
interface PopProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  panel: ReactNode;
  /** Name of the dialog */
  label: string;
  /** The trigger button: focus goes back to it on close */
  triggerRef: RefObject<HTMLButtonElement | null>;
  /** A new value moves focus into the panel again (e.g. the field list turned into an editor) */
  focusKey?: string;
  placement?: Placement;
  popupClass?: string;
}

function Pop({ open, onOpenChange, children, panel, label, triggerRef, focusKey, placement = 'bottomLeft', popupClass = panelClass }: PopProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  // the panel is placed (and visible) after its first layout, so focus it on the next frame
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      const box = boxRef.current;
      if (!box || box.contains(document.activeElement)) return;
      (box.querySelector<HTMLElement>('[data-autofocus]') ?? box.querySelector<HTMLElement>(FOCUSABLE))?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [open, focusKey]);
  // closed: focus inside the panel (or lost with it) goes back to the trigger
  useLayoutEffect(() => {
    if (!open) return;
    const box = boxRef.current;
    const trigger = triggerRef.current;
    return () => {
      const active = document.activeElement;
      if (!active || active === document.body || !active.isConnected || box?.contains(active)) trigger?.focus({ preventScroll: true });
    };
  }, [open, triggerRef]);
  return (
    <FloatingTrigger
      trigger="click"
      placement={placement}
      open={open}
      onOpenChange={onOpenChange}
      arrow={false}
      role="dialog"
      zIndex={1030}
      popup={open ? <div ref={boxRef}>{panel}</div> : null}
      panelClassName={popupClass}
      panelAttrs={{ 'aria-label': label }}
    >
      {children}
    </FloatingTrigger>
  );
}

const emptyValue = (field: FilterBarField, op: string): unknown => (op === 'between' ? [null, null] : field.type === 'select' ? [] : field.type === 'number' ? null : '');

/** Operator + value form of one filter. */
interface EditorProps {
  field: FilterBarField;
  initial?: Filter;
  onApply: (filter: Filter) => void;
  onRemove?: () => void;
  onBack?: () => void;
  locale: FilterBarLocale;
  opLabel: OpLabel;
}

/** A number box value from a filter value (undefined stays undefined). */
const numberOf = (v: unknown): number | string | null | undefined => (typeof v === 'number' || typeof v === 'string' || v === null ? v : undefined);

function Editor({ field, initial, onApply, onRemove, onBack, locale, opLabel }: EditorProps) {
  const { ChevronLeft, Search, Trash2 } = useIcons(ICONS);
  const ops = operatorsOf(field);
  const [op, setOp] = useState<Filter['op']>(initial?.op ?? ops[0]);
  const [value, setValue] = useState<unknown>(initial?.value ?? emptyValue(field, initial?.op ?? ops[0]));
  const [optionQuery, setOptionQuery] = useState('');
  const name = field.label ?? field.key;
  // "Amount ≥": names the value boxes, which only show a placeholder
  const valueLabel = `${name} ${opLabel(field, op)}`;
  const draft: Filter = { field: field.key, op, value };
  const ok = isComplete(draft);
  const apply = () => ok && onApply(draft);
  const onEnter = (e: KeyboardEvent<HTMLInputElement>) => e.key === 'Enter' && (e.preventDefault(), apply());

  const changeOp = (next: string) => {
    // keep the value when its shape fits the new operator
    if ((next === 'between') !== (op === 'between')) setValue(emptyValue(field, next));
    setOp(next);
  };

  let input: ReactNode;
  // the value's shape follows the field type and operator (a list for select, [from, to] for between)
  const list = Array.isArray(value) ? value : [];
  const type = field.type ?? 'text';
  if (type === 'select') {
    const options = (field.options ?? []).filter((o) => !optionQuery || String(o.label).toLowerCase().includes(optionQuery.toLowerCase()));
    input = (
      <>
        {(field.options?.length ?? 0) > 7 && (
          <Input
            size="small"
            allowClear
            prefix={<Search className="size-3.5" />}
            placeholder={locale.searchOptions}
            aria-label={`${locale.searchOptions}: ${name}`}
            data-autofocus=""
            value={optionQuery}
            onChange={(e) => setOptionQuery(e.target.value)}
            className="mb-1"
          />
        )}
        <ul role="group" aria-label={valueLabel} className="-mx-1 max-h-56 overflow-y-auto [scrollbar-width:thin]">
          {options.map((o, i) => {
            const on = list.includes(o.value);
            return (
              <li key={String(o.value)}>
                <label className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 hover:bg-black/5 dark:hover:bg-white/10">
                  <Checkbox checked={on} data-autofocus={i === 0 ? '' : undefined} onChange={(e) => setValue(e.target.checked ? [...list, o.value] : list.filter((v) => v !== o.value))} />
                  <span className="min-w-0 truncate">{o.label}</span>
                </label>
              </li>
            );
          })}
        </ul>
      </>
    );
  } else if (type === 'number') {
    input =
      op === 'between' ? (
        <div className="flex items-center gap-2">
          <InputNumber size="small" controls={false} placeholder={locale.from} aria-label={`${valueLabel}, ${locale.from}`} data-autofocus="" value={numberOf(list[0])} onChange={(v) => setValue([v, list[1]])} onKeyDown={onEnter} />
          <span aria-hidden="true" className="text-ink/65 dark:text-ink-dark/65">–</span>
          <InputNumber size="small" controls={false} placeholder={locale.to} aria-label={`${valueLabel}, ${locale.to}`} value={numberOf(list[1])} onChange={(v) => setValue([list[0], v])} onKeyDown={onEnter} />
        </div>
      ) : (
        <InputNumber size="small" controls={false} placeholder={locale.value} aria-label={valueLabel} data-autofocus="" value={numberOf(value)} onChange={setValue} onKeyDown={onEnter} className="w-full" />
      );
  } else if (type === 'date') {
    input =
      op === 'between' ? (
        <div role="group" aria-label={valueLabel}>
          <DatePicker.RangePicker size="small" presets data-autofocus="" value={list[0] ? (list as DateRangeValue) : null} onChange={(v) => setValue(v ?? [null, null])} />
        </div>
      ) : (
        // a 'YYYY-MM-DD' text (set by the picker, or what the filter came with)
        <DatePicker size="small" aria-label={valueLabel} data-autofocus="" value={(value || null) as string | null} onChange={(v) => setValue(v ?? '')} />
      );
  } else {
    input = (
      <Input
        size="small"
        placeholder={locale.value}
        aria-label={valueLabel}
        data-autofocus=""
        value={value === null || value === undefined ? value : String(value)}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onEnter}
      />
    );
  }

  return (
    <div className="w-72 max-w-[calc(100vw-1rem)] text-sm">
      <div className="flex items-center gap-1 border-b border-line px-2 py-2 dark:border-line-dark">
        {onBack && (
          <button type="button" aria-label={locale.back} onClick={onBack} className="flex size-6 cursor-pointer items-center justify-center rounded text-ink/65 hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-4">
            <ChevronLeft />
          </button>
        )}
        <span className={cx('font-semibold', !onBack && 'pl-1')}>{field.label}</span>
        {ops.length > 1 && (
          <Select
            size="small"
            variant="borderless"
            value={op}
            aria-label={`${name}: ${locale.operator}`}
            onChange={(v) => changeOp(v as string)}
            options={ops.map((o) => ({ value: o, label: opLabel(field, o) }))}
            popupWidth={160}
            className="w-32 text-ink/70 dark:text-ink-dark/70"
          />
        )}
      </div>
      <div className="p-3">{input}</div>
      <div className="flex items-center gap-2 border-t border-line bg-page/60 px-3 py-2 dark:border-line-dark dark:bg-white/[0.03]">
        {onRemove && (
          <Button size="small" type="text" danger icon={<Trash2 />} onClick={onRemove}>
            {locale.remove}
          </Button>
        )}
        <Button size="small" type="primary" disabled={!ok} onClick={apply} className="ml-auto">
          {locale.apply}
        </Button>
      </div>
    </div>
  );
}

/** One applied filter as a chip: click to edit, × to remove. */
interface ChipProps {
  filter: Filter;
  field: FilterBarField;
  onChange: (filter: Filter) => void;
  onRemove: () => void;
  locale: FilterBarLocale;
  opLabel: OpLabel;
  chipProps: SlotProps;
  chipRender: FilterBarProps['chipRender'];
  popupClass: string;
}

function Chip({ filter, field, onChange, onRemove, locale, opLabel, chipProps, chipRender, popupClass }: ChipProps) {
  const { X } = useIcons(ICONS);
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const name = field.label ?? field.key;
  const text = describeValue(filter, field);
  return (
    <span {...chipProps}>
      <Pop
        open={open}
        onOpenChange={setOpen}
        label={name}
        triggerRef={triggerRef}
        popupClass={popupClass}
        panel={
          <Editor
            field={field}
            initial={filter}
            locale={locale}
            opLabel={opLabel}
            onApply={(f) => {
              onChange(f);
              setOpen(false);
            }}
            onRemove={() => {
              setOpen(false);
              onRemove();
            }}
          />
        }
      >
        <button
          ref={triggerRef}
          type="button"
          data-filter-chip=""
          aria-haspopup="dialog"
          aria-expanded={open}
          className="flex max-w-80 cursor-pointer items-center gap-1 pr-1 pl-2.5 transition-colors hover:bg-primary/10 dark:hover:bg-primary/20"
        >
          {chipRender ? (
            chipRender(filter, { field, operator: opLabel(field, filter.op), text })
          ) : (
            <>
              <span className="text-ink/65 dark:text-ink-dark/65">{field.label}</span>
              <span className="text-ink/65 dark:text-ink-dark/65">{opLabel(field, filter.op)}</span>
              <span className="truncate font-medium text-primary-strong dark:text-primary-light">{text}</span>
            </>
          )}
        </button>
      </Pop>
      <RemoveButton label={locale.removeFilter(name, `${opLabel(field, filter.op)} ${text}`)} onClick={onRemove} icon={<X />} />
    </span>
  );
}

function RemoveButton({ label, onClick, icon, focusTarget }: { label: string; onClick: () => void; icon: ReactNode; focusTarget?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      data-filter-chip={focusTarget ? '' : undefined}
      onClick={onClick}
      className="flex w-7 cursor-pointer items-center justify-center text-ink/65 transition-colors hover:bg-primary/10 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-primary/20 dark:hover:text-ink-dark [&_svg]:size-3.5"
    >
      {icon}
    </button>
  );
}

/**
 * A filter on a field that `fields` does not list: shown (it still reaches onChange and the server) so it can be
 * seen and removed, but not edited.
 */
function UnknownChip({ filter, onRemove, locale, opLabel, chipProps }: { filter: Filter; onRemove: () => void; locale: FilterBarLocale; opLabel: OpLabel; chipProps: SlotProps }) {
  const { X } = useIcons(ICONS);
  const field: FilterBarField = { key: filter.field, label: filter.field };
  const text = describeValue(filter, field);
  return (
    <span {...chipProps} title={locale.unknownField}>
      <span className="flex max-w-80 items-center gap-1 pr-1 pl-2.5 italic">
        <span className="text-ink/65 dark:text-ink-dark/65">{filter.field}</span>
        <span className="text-ink/65 dark:text-ink-dark/65">{opLabel(field, filter.op)}</span>
        <span className="truncate font-medium">{text}</span>
        <span className="sr-only">({locale.unknownField})</span>
      </span>
      <RemoveButton label={locale.removeFilter(filter.field, `${opLabel(field, filter.op)} ${text}`)} onClick={onRemove} icon={<X />} focusTarget />
    </span>
  );
}

/** "+ Filter": pick a field, then fill in its editor. */
interface AddFilterProps {
  fields: FilterBarField[];
  onAdd: (filter: Filter) => void;
  locale: FilterBarLocale;
  opLabel: OpLabel;
  addProps: SlotProps;
  popupClass: string;
  count: number;
  triggerRef: RefObject<HTMLButtonElement | null>;
}

function AddFilter({ fields, onAdd, locale, opLabel, addProps, popupClass, count, triggerRef }: AddFilterProps) {
  const { Plus } = useIcons(ICONS);
  const [open, setOpen] = useState(false);
  const [field, setField] = useState<FilterBarField | null>(null);
  const toggle = (v: boolean) => {
    setOpen(v);
    if (!v) setField(null);
  };
  const panel = field ? (
    <Editor
      key={field.key}
      field={field}
      locale={locale}
      opLabel={opLabel}
      onBack={() => setField(null)}
      onApply={(f) => {
        onAdd(f);
        toggle(false);
      }}
    />
  ) : (
    <ul className="max-h-72 w-56 overflow-y-auto py-1 text-sm [scrollbar-width:thin]">
      {fields.map((f) => (
        <li key={f.key}>
          <button type="button" onClick={() => setField(f)} className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/10 [&_svg]:size-4 [&_svg]:text-ink/45 dark:[&_svg]:text-ink-dark/45">
            {f.icon}
            {f.label}
          </button>
        </li>
      ))}
    </ul>
  );
  return (
    <Pop open={open} onOpenChange={toggle} panel={panel} label={field ? (field.label ?? field.key) : locale.addFilterTitle} triggerRef={triggerRef} focusKey={field?.key ?? ''} popupClass={popupClass}>
      <button ref={triggerRef} type="button" aria-haspopup="dialog" aria-expanded={open} {...addProps}>
        <Plus />
        <span>{locale.addFilter}</span>
        {count > 0 && (
          <>
            <span aria-hidden="true" className="min-w-5 rounded-full bg-primary/10 px-1.5 text-center text-xs leading-5 font-medium text-primary-strong dark:bg-primary/20 dark:text-primary-light">
              {count}
            </span>
            <span className="sr-only">, {locale.activeCount(count)}</span>
          </>
        )}
      </button>
    </Pop>
  );
}

/** Saved filter sets: apply, delete, or save the current filters under a name. */
interface SavedFiltersProps {
  saved: FilterBarSavedFilter[];
  current: Filter[];
  onApply: (filters: Filter[]) => void;
  onSave: FilterBarProps['onSaveFilter'];
  onDelete: FilterBarProps['onDeleteSavedFilter'];
  locale: FilterBarLocale;
  savedProps: SlotProps;
  popupClass: string;
}

function SavedFilters({ saved, current, onApply, onSave, onDelete, locale, savedProps, popupClass }: SavedFiltersProps) {
  const { Bookmark, ChevronDown, Trash2 } = useIcons(ICONS);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  // a delete asks once more ("Delete?") on the same button: saved filters have no undo
  const [confirming, setConfirming] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const nameId = useId();
  const same = (a: Filter[], b: Filter[]) => JSON.stringify(a) === JSON.stringify(b);
  const toggle = (v: boolean) => {
    setOpen(v);
    setConfirming(null);
  };
  const save = () => {
    if (!name.trim() || !current.length) return;
    onSave?.(name.trim(), current);
    setName('');
  };
  const panel = (
    <div className="w-72 max-w-[calc(100vw-1rem)] text-sm">
      <div className="border-b border-line px-3 py-2 text-xs font-medium tracking-wide text-ink/65 uppercase dark:border-line-dark dark:text-ink-dark/65">{locale.saved}</div>
      {saved.length ? (
        <ul className="max-h-60 overflow-y-auto py-1 [scrollbar-width:thin]">
          {saved.map((s) => {
            const on = same(s.value, current);
            const asking = confirming === s.key;
            const labelText = typeof s.label === 'string' || typeof s.label === 'number' ? String(s.label) : s.key;
            return (
              <li key={s.key} className="group/saved flex items-stretch">
                <button
                  type="button"
                  onClick={() => {
                    onApply(s.value);
                    toggle(false);
                  }}
                  className={cx('flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/10', on && 'font-medium text-primary dark:text-primary-light')}
                >
                  <Bookmark className={cx('size-3.5 shrink-0', on ? 'fill-current' : 'text-ink/65 dark:text-ink-dark/65')} />
                  <span className="truncate">{s.label}</span>
                  <span className="ml-auto shrink-0 text-xs font-normal text-ink/65 dark:text-ink-dark/65">{s.value.length}</span>
                </button>
                {onDelete && (
                  <button
                    type="button"
                    aria-label={asking ? `${locale.confirmDelete} ${labelText}` : `${locale.remove} ${labelText}`}
                    onClick={() => {
                      if (!asking) return setConfirming(s.key);
                      setConfirming(null);
                      onDelete(s.key);
                    }}
                    onBlur={() => asking && setConfirming(null)}
                    className={cx(
                      'flex shrink-0 cursor-pointer items-center justify-center transition hover:bg-danger/10 hover:text-danger dark:hover:text-danger-light [&_svg]:size-3.5',
                      asking
                        ? 'px-2.5 text-xs font-medium text-danger dark:text-danger-light'
                        : 'w-9 text-ink/65 opacity-60 group-hover/saved:opacity-100 focus-visible:opacity-100 dark:text-ink-dark/65 [@media(hover:none)]:opacity-100'
                    )}
                  >
                    {asking ? locale.confirmDelete : <Trash2 />}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-3 py-3 text-ink/65 dark:text-ink-dark/65">{locale.noSaved}</p>
      )}
      {onSave && (
        <div className="border-t border-line p-3 dark:border-line-dark">
          <label htmlFor={nameId} className="mb-1.5 block text-xs font-medium text-ink/65 dark:text-ink-dark/65">
            {locale.saveCurrent}
          </label>
          <div className="flex gap-2">
            <Input
              id={nameId}
              size="small"
              value={name}
              disabled={!current.length}
              placeholder={locale.savePlaceholder}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && save()}
            />
            <Button size="small" disabled={!name.trim() || !current.length} onClick={save}>
              {locale.save}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
  return (
    <Pop open={open} onOpenChange={toggle} panel={panel} label={locale.saved} triggerRef={triggerRef} focusKey={String(saved.length)} placement="bottomRight" popupClass={popupClass}>
      <button ref={triggerRef} type="button" aria-haspopup="dialog" aria-expanded={open} {...savedProps}>
        <Bookmark />
        {locale.saved}
        <ChevronDown className="!size-3.5 opacity-60" />
      </button>
    </Pop>
  );
}

/** Stable chip keys: the field plus its how-many-th filter on that field, so removing one chip keeps the others' state. */
const chipKeys = (list: Filter[]): string[] => {
  const seen: Record<string, number> = {};
  return list.map((f) => {
    const n = (seen[f.field] = (seen[f.field] ?? 0) + 1);
    return `${f.field}#${n}`;
  });
};

/**
 * A filter row for list pages: a search box, filters shown as chips ("Status is Pending, Approved"), a "+ Filter"
 * button that picks a field then its condition, and saved filter sets. Filter rows with applyFilters(rows, filters,
 * fields, search) or send the filters to the server; serializeFilters / parseFilters keep them in the page address.
 *
 * @param {{key, label, type?: 'text'|'number'|'select'|'date', options?, dataIndex?, getValue?, operators?, icon?, searchable?}[]} fields
 * @param {{field, op, value}[]} value / defaultValue    the filters
 * @param {(filters) => void} onChange
 * @param {boolean|{placeholder?}} search          a search box on the left (default true)
 * @param {string} searchValue / defaultSearchValue
 * @param {(text) => void} onSearch                      on every keystroke, or after searchDebounce ms
 * @param {number} searchDebounce                        ms to wait after typing before onSearch (default 0)
 * @param {number} maxChips                              chips shown before "+N filters" (default all)
 * @param {{key, label, value}[]} savedFilters           shows the saved filters menu
 * @param {(label, filters) => void} onSaveFilter        lets the user save the current filters
 * @param {(key) => void} onDeleteSavedFilter
 * @param {React.ReactNode} extra                        content on the right, e.g. the result count (a polite live region)
 * @param {object} locale                                texts, incl. ops labels
 * @param {(filter, { field, operator, text }) => ReactNode} chipRender   own content of a chip; clicking it still
 *                                                       opens the editor and × still removes the filter
 * @param {object} classNames / styles   class / style per part: root, search, chip, add, clear, actions, saved,
 *                                       popup (class only) (parts carry data-slot="filter-bar-<part>")
 * Defaults for every FilterBar can come from <ConfigProvider components={{ FilterBar: {...} }}>.
 */
export default function FilterBar(props: FilterBarProps) {
  const {
    fields = [],
    value: valueProp,
    defaultValue = [],
    onChange,
    search = true,
    searchValue: searchProp,
    defaultSearchValue = '',
    onSearch,
    searchDebounce = 0,
    maxChips,
    savedFilters,
    onSaveFilter,
    onDeleteSavedFilter,
    extra,
    chipRender,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('FilterBar', props);
  const slot = slots('filter-bar', { className, style, classNames, styles });
  const { Search } = useIcons(ICONS);
  const locale = useComponentLocale('FilterBar', DEFAULT_LOCALE, localeProp);
  const [filters, setFilters] = useControlled(valueProp, defaultValue);
  const [text, setText] = useControlled(searchProp, defaultSearchValue);
  // typed text while onSearch waits (searchDebounce): a controlled searchValue only catches up after the wait
  const [draft, setDraft] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // filters taken away by "Clear all", until Undo or the next change
  const [cleared, setCleared] = useState<Filter[] | null>(null);
  const [expanded, setExpanded] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const clearRef = useRef<HTMLButtonElement>(null);
  // where focus goes after the focused control disappears (a removed chip, Clear all, Undo)
  const pendingFocus = useRef<(() => HTMLElement | null | undefined) | null>(null);
  const list = filters ?? [];
  const byKey: Partial<Record<string, FilterBarField>> = Object.fromEntries(fields.map((f) => [f.key, f]));
  const ops: Partial<Record<string, string>> = locale.ops;
  const opLabel: OpLabel = (field, op) => ((field.type ?? 'text') === 'number' && NUMBER_SYMBOLS[op]) || ops[op] || op;

  useEffect(() => () => clearTimeout(timer.current), []);
  // filters came back some other way (typed, a saved set, the parent): the undo offer is stale
  useEffect(() => {
    if (list.length) setCleared(null);
  }, [list.length]);
  // after each render: move focus off <body> to where pendingFocus points
  useEffect(() => {
    const pick = pendingFocus.current;
    if (!pick) return;
    pendingFocus.current = null;
    const active = document.activeElement;
    if (active && active !== document.body && active.isConnected) return;
    pick()?.focus();
  });

  const change = (next: Filter[]) => {
    setCleared(null);
    setFilters(next);
    onChange?.(next);
  };
  const chipTargets = () => [...(rootRef.current?.querySelectorAll<HTMLElement>('[data-filter-chip]') ?? [])];
  const removeAt = (i: number) => {
    // the next chip, else the one before, else "+ Filter"
    pendingFocus.current = () => {
      const chips = chipTargets();
      return chips[i] ?? chips[i - 1] ?? addRef.current;
    };
    change(list.filter((_, j) => j !== i));
  };
  const clearAll = () => {
    pendingFocus.current = () => addRef.current;
    change([]);
    setCleared(list);
  };
  const undoClear = () => {
    if (!cleared) return;
    pendingFocus.current = () => clearRef.current ?? addRef.current;
    change(cleared);
  };

  const emitSearch = (v: string) => {
    clearTimeout(timer.current);
    setDraft(null);
    onSearch?.(v);
  };
  const typeSearch = (v: string) => {
    setText(v);
    if (searchDebounce > 0 && v !== '') {
      setDraft(v);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => emitSearch(v), searchDebounce);
    } else emitSearch(v);
  };

  const searchOpts = typeof search === 'object' ? search : {};
  // part props once per render, not per chip
  const popupClass = slot.cls('popup', panelClass);
  const chipProps = slot('chip', 'inline-flex h-8 items-stretch overflow-hidden rounded-md border border-primary/30 bg-primary/[0.06] text-sm dark:border-primary/40 dark:bg-primary/15');
  const addProps = slot(
    'add',
    'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-dashed border-line px-2.5 text-sm text-ink/70 transition-colors hover:border-primary hover:text-primary dark:border-white/20 dark:text-ink-dark/70 dark:hover:border-primary-light dark:hover:text-primary-light [&_svg]:size-4'
  );
  const savedProps = slot(
    'saved',
    'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-sm text-ink/70 transition-colors hover:bg-black/5 hover:text-ink dark:text-ink-dark/70 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-4'
  );
  const quietButton = 'h-8 cursor-pointer rounded-md px-2 text-sm text-ink/65 transition-colors hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark';
  const keys = chipKeys(list);
  const limit = maxChips !== undefined && maxChips >= 0 && list.length > maxChips ? maxChips : list.length;
  const shown = expanded ? list.length : limit;
  const folded = list.length - limit; // chips behind "+N filters" (0 = nothing to fold)
  const offerUndo = !!cleared?.length && list.length === 0;

  return (
    <div role="search" aria-label={locale.label} {...rest} ref={rootRef} {...slot('root', 'flex flex-wrap items-center gap-2')}>
      {search && (
        <Input
          allowClear
          prefix={<Search className="size-4 text-ink/65 dark:text-ink-dark/65" />}
          placeholder={searchOpts.placeholder ?? locale.search}
          aria-label={locale.searchLabel}
          value={draft ?? text ?? ''}
          onChange={(e) => typeSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && draft !== null && emitSearch(draft)}
          className={slot.cls('search', 'w-full sm:w-60')}
          style={slot.sty('search')}
        />
      )}
      {list.slice(0, shown).map((f, i) => {
        const field = byKey[f.field];
        return field ? (
          <Chip
            key={keys[i]}
            filter={f}
            field={field}
            locale={locale}
            opLabel={opLabel}
            chipProps={chipProps}
            chipRender={chipRender}
            popupClass={popupClass}
            onChange={(next) => change(list.map((x, j) => (j === i ? next : x)))}
            onRemove={() => removeAt(i)}
          />
        ) : (
          <UnknownChip key={keys[i]} filter={f} locale={locale} opLabel={opLabel} chipProps={chipProps} onRemove={() => removeAt(i)} />
        );
      })}
      {folded > 0 && (
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className={quietButton}>
          {expanded ? locale.fewerFilters : locale.moreFilters(folded)}
        </button>
      )}
      <AddFilter fields={fields} locale={locale} opLabel={opLabel} onAdd={(f) => change([...list, f])} addProps={addProps} popupClass={popupClass} count={list.length} triggerRef={addRef} />
      {list.length > 0 && (
        <button ref={clearRef} type="button" onClick={clearAll} {...slot('clear', quietButton)}>
          {locale.clearAll}
        </button>
      )}
      {/* always in the page, so screen readers hear the message when it appears */}
      <span role="status" className={offerUndo ? 'text-sm text-ink/65 dark:text-ink-dark/65' : 'sr-only'}>
        {offerUndo ? locale.cleared : ''}
      </span>
      {offerUndo && (
        <button type="button" onClick={undoClear} className={cx(quietButton, 'font-medium text-primary-strong dark:text-primary-light')}>
          {locale.undo}
        </button>
      )}
      {(savedFilters || extra) && (
        <div {...slot('actions', 'ml-auto flex items-center gap-2')}>
          {extra && (
            <span role="status" aria-live="polite" aria-atomic="true" className="text-sm text-ink/65 dark:text-ink-dark/65">
              {extra}
            </span>
          )}
          {savedFilters && (
            <SavedFilters saved={savedFilters} current={list} onApply={change} onSave={onSaveFilter} onDelete={onDeleteSavedFilter} locale={locale} savedProps={savedProps} popupClass={popupClass} />
          )}
        </div>
      )}
    </div>
  );
}
