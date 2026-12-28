import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { ChevronDown, ChevronLeft, ChevronRight, CircleAlert, Clock, Ellipsis, Plus, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import Avatar from '../Avatar/Avatar.tsx';
import Tag from '../Tag/Tag.tsx';
import Dropdown from '../Dropdown/Dropdown.tsx';
import type { DropdownMenuEntry } from '../Dropdown/Dropdown.tsx';
import { useControlled } from '../Form/context.ts';
import { cardKeyAction, coverBackground, itemsOf, moveItem, moveVerdict, nextColumnIndex, positionOf, wipLevel } from '@klaveriuzent/essential-ui-core/KanbanBoard/kanban.js';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { CSSProperties, FocusEvent as ReactFocusEvent, HTMLAttributes, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';

/** Parts of a KanbanBoard (classNames / styles keys; data-slot="kanban-board-<part>"). */
export type KanbanBoardPart = 'root' | 'column' | 'column-header' | 'column-title' | 'count' | 'wip' | 'list' | 'card' | 'card-menu' | 'add' | 'empty' | 'lane' | 'lane-header' | 'folded' | 'notice';

/** Key of a column, a lane or a card. */
export type KanbanKey = string | number;

/** A board column. */
export interface KanbanColumn {
  /** Column key; an item belongs to the column whose key is in its columnField */
  key: KanbanKey;
  /** Column title */
  title: ReactNode;
  /** Theme color name (primary, success, ...) or a CSS color: the dot, or the tint with variant colored */
  color?: string;
  /** Work-in-progress limit: a bar under the title, red when exceeded */
  limit?: number;
}

/** A swimlane (one row of cells). */
export interface KanbanLane {
  /** Lane key; an item belongs to the lane whose key is in its laneField */
  key: KanbanKey;
  /** Lane title */
  title: ReactNode;
  /** Theme color name or a CSS color of the dot */
  color?: string;
}

/** A tag on a built-in card. */
export interface KanbanTag {
  /** Tag text */
  label: string;
  /** Tag color (a Tag color) */
  color?: string;
}

/** The fields a built-in card shows (with the default field names). Any other field passes through. */
export interface KanbanItem {
  /** Card key (the field named by rowKey) */
  key?: KanbanKey;
  /** Column key (the field named by columnField) */
  column?: KanbanKey;
  /** Lane key (the field named by laneField) */
  lane?: KanbanKey;
  /** Card title */
  title?: ReactNode;
  /** Text under the title (two lines at most) */
  description?: ReactNode;
  /** Tags above the title: strings or { label, color } */
  tags?: Array<string | KanbanTag>;
  /** Names of the people on the card (avatars) */
  assignees?: string[];
  /** One name, used when assignees is not given */
  assignee?: string;
  /** Due date 'YYYY-MM-DD', red when past */
  due?: string;
  /** Progress 0-100 (a bar) */
  progress?: number;
  /** Cover on top: a color or an image URL */
  cover?: string;
  /** Stripe color on the card's left (the field named by colorField) */
  color?: string;
}

/** What onChange gets about the move. */
export interface KanbanMoveInfo<T> {
  /** The moved item (as in the new array) */
  item: T | undefined;
  /** Column it came from */
  from: KanbanKey | undefined;
  /** Column it went to */
  to: KanbanKey | undefined;
  /** Lane it came from (with lanes) */
  fromLane?: KanbanKey;
  /** Lane it went to (with lanes) */
  toLane?: KanbanKey;
  /** Its position in the target cell */
  index: number | undefined;
  /** The items before the move: give them back to items to undo it, or when saving it fails */
  previous?: T[];
}

/** Column look. */
export type KanbanBoardVariant = 'filled' | 'outlined' | 'colored' | 'minimal';
/** Card look. */
export type KanbanCardVariant = 'elevated' | 'outlined' | 'filled' | 'accent';

export interface KanbanBoardProps<T extends object = KanbanItem>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'className' | 'style' | 'children'>,
    PartProps<KanbanBoardPart> {
  /** Board columns; limit = work-in-progress limit (a bar under the title, red when exceeded). @default [] */
  columns?: KanbanColumn[];
  /** Cards in one array; each names its column in columnField. Built-in card fields: title, description, tags, assignees, due, progress, cover, color */
  items?: T[];
  /** Starting cards when items is not controlled. @default [] */
  defaultItems?: T[];
  /** After a card moved, with the new array */
  onChange?: { f(items: T[], info: KanbanMoveInfo<T>): void }['f'];
  /**
   * Return false, or a text with the reason, to refuse a move; the board then says why on screen and to screen readers.
   * from is where the card was picked up. While a card moves with the arrow keys it is asked for each column on the
   * way (refused columns are passed over), so keep it free of side effects.
   */
  canMove?: { f(item: T, from: KanbanKey | undefined, to: KanbanKey, lanes: { fromLane?: KanbanKey; toLane?: KanbanKey }): boolean | string }['f'];
  /** Key field name. @default 'key' */
  rowKey?: string;
  /** Column field name. @default 'column' */
  columnField?: string;
  /** Swimlanes: one row per lane; cards keep their lane in laneField */
  lanes?: KanbanLane[];
  /** Lane field name. @default 'lane' */
  laneField?: string;
  /** board = columns side by side, list = columns stacked as groups (narrow screens), auto = list while the board is narrower than 576px. @default 'board' */
  layout?: 'board' | 'list' | 'auto';
  /** Column style: filled, outlined, colored, minimal. @default 'filled' */
  variant?: KanbanBoardVariant;
  /** Card style, chosen apart from the columns: elevated, outlined, filled, accent (thick colored stripe). @default 'elevated' */
  cardVariant?: KanbanCardVariant;
  /** small = tighter cards and text. @default 'default' */
  size?: 'default' | 'small';
  /** Item field holding a color for a stripe on the card's left (e.g. priority). @default 'color' */
  colorField?: string;
  /** Columns (and swimlane rows) fold; a folded column still takes cards. @default false */
  collapsible?: boolean;
  /** Folded columns (controlled) */
  collapsedColumns?: KanbanKey[];
  /** Folded columns at the start. @default [] */
  defaultCollapsedColumns?: KanbanKey[];
  /** When a column is folded or unfolded, with the folded keys */
  onCollapse?: (keys: KanbanKey[]) => void;
  /** Shows "+ Add card" at the bottom of every column / cell */
  onAddItem?: (column: KanbanKey, lane: KanbanKey | undefined) => void;
  /** A visible actions button on every card with "Move to" (columns, lanes) and "Move up / down": moving without dragging. @default true */
  cardMenu?: boolean;
  /** Own card content (replaces the built-in fields). Dragging, keys and clicks keep working on the card (presses on its own buttons and links stay with them) */
  itemRender?: { f(item: T, place: { column: KanbanColumn | undefined; lane: KanbanKey | undefined }): ReactNode }['f'];
  /** Own column title (replaces the title, color dot and count); columnExtra and the fold button stay */
  columnHeaderRender?: { f(column: KanbanColumn, count: number, items: T[]): ReactNode }['f'];
  /** When a card is clicked or tapped (not dragged), or Enter is pressed on a focused card. Space still picks the card up to move it with the arrow keys */
  onItemClick?: { f(item: T): void }['f'];
  /** Content at the right of a column title, e.g. a total */
  columnExtra?: { f(column: KanbanColumn, items: T[]): ReactNode }['f'];
  /** 'auto' = columns share the board's width (at least 12rem, then it scrolls); or a fixed width. @default 'auto' */
  columnWidth?: 'auto' | number | (string & {});
  /** Max height of the card lists (they scroll beyond it) */
  height?: number | string;
  /** No dragging. @default false */
  disabled?: boolean;
  /** Texts, incl. screen reader announcements */
  locale?: ComponentLocaleProp<'KanbanBoard'>;
}

/** Where a dragged card would drop. */
interface DropTarget {
  column: KanbanKey;
  lane: KanbanKey | undefined;
  index: number;
}

/** Where a card sits: its column, lane and index in that cell. */
interface Place {
  column: KanbanKey;
  lane: KanbanKey | undefined;
  index: number;
}

/** A field of an item by name (the board's field names are props). */
const fieldOf = (it: object | undefined, name: string): unknown => (it as Record<string, unknown> | undefined)?.[name];
/** A field that holds a column / lane key (the board puts only keys there). */
const keyField = (it: object, name: string) => fieldOf(it, name) as KanbanKey | undefined;

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, ChevronLeft, ChevronRight, CircleAlert, Clock, Ellipsis, Plus, X };

const THEME: string[] = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];
const colorVar = (c: string): string => (THEME.includes(c) ? `var(--color-${c})` : c);
const DRAG_THRESHOLD = 5; // px the pointer must travel before a press becomes a drag
const LONG_PRESS = 300; // ms a finger or pen rests on a card before it can be dragged (a quicker swipe scrolls the page)
const AUTO_LIST_WIDTH = 576; // px: layout="auto" stacks the columns below this board width
// presses that start on these (inside a card) belong to them: no drag, no onItemClick
const OWN_CONTROLS = 'button, a[href], input, select, textarea, label, [role="button"], [role="menuitem"], [contenteditable="true"], [data-kanban-no-drag]';

const DEFAULT_LOCALE = {
  empty: 'No items',
  addCard: 'Add card',
  collapseColumn: 'Fold column',
  expandColumn: 'Unfold column',
  collapseLane: 'Fold lane',
  expandLane: 'Unfold lane',
  grabbed: (title, column) => `${title} picked up in ${column}. Use the arrow keys to move it, Space to drop, Escape to cancel.`,
  moved: (title, column, position) => `${title} moved to ${column}, position ${position}.`,
  dropped: (title, column) => `${title} dropped in ${column}.`,
  cancelled: (title) => `Move of ${title} cancelled.`,
  dragStarted: (title, column) => `${title} picked up in ${column}.`,
  refused: (title, column, reason) => (reason ? `Cannot move ${title} to ${column}: ${reason}` : `Cannot move ${title} to ${column}.`),
  dismiss: 'Close',
  cardRole: 'movable card',
  cardHint: 'Space picks the card up, the arrow keys move it, Space drops it. The actions button moves it without dragging.',
  cardActions: (title) => `Actions for ${title}`,
  moveTo: 'Move to',
  moveToLane: 'Move to lane',
  moveUp: 'Move up',
  moveDown: 'Move down',
  columnLabel: (title, count, limit) => `${title}, ${count} ${count === 1 ? 'card' : 'cards'}${limit !== undefined ? `, limit ${limit}` : ''}`,
  overLimit: 'over the limit',
  wipLabel: 'Card limit',
  overdue: 'Overdue',
} satisfies ComponentLocale<'KanbanBoard'>;

/** Column (or lane cell) box per variant; minimal has none. */
const COLUMN_BOX: Record<KanbanBoardVariant, string> = {
  filled: 'rounded-lg bg-page dark:bg-white/5',
  outlined: 'rounded-lg border border-line bg-surface dark:border-line-dark dark:bg-surface-dark',
  colored: 'rounded-lg',
  minimal: '',
};

/** Card look per cardVariant (independent of the column look). */
const CARD: Record<KanbanCardVariant, string> = {
  elevated: 'bg-surface shadow-xs ring-1 ring-black/5 dark:bg-surface-dark dark:ring-white/10',
  outlined: 'bg-surface ring-1 ring-line dark:bg-surface-dark dark:ring-line-dark',
  filled: 'bg-black/[0.04] ring-1 ring-transparent dark:bg-white/[0.06]',
  accent: 'border-l-4 bg-surface shadow-xs ring-1 ring-black/5 dark:bg-surface-dark dark:ring-white/10',
};

// the local day: toISOString() would give the UTC day, a day off for part of the day east or west of UTC
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
/** '12 Dec' in the app's language (ConfigProvider locale.global), English day-month without one. */
const shortDate = (iso: string, lang: string | undefined) => {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return d.toLocaleDateString(lang ?? 'en-GB', { day: '2-digit', month: 'short' });
  } catch {
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }); // an unknown language tag
  }
};
const tagOf = (t: string | KanbanTag): KanbanTag => (typeof t === 'string' ? { label: t } : t);
const textOf = (node: ReactNode): string | undefined => (typeof node === 'string' || typeof node === 'number' ? String(node) : undefined);

/**
 * Board of columns with cards that can be dragged between and inside columns, e.g. requests moving
 * Draft → Submitted → Approved → Ordered. Items are one flat array; each names its column in `columnField`.
 * Keyboard: focus a card (Tab). Enter opens it (onItemClick; without onItemClick Enter picks it up too).
 * Space picks it up, the arrow keys move it (up / down inside the column, left / right to the next
 * column that canMove allows), Space or Enter drops it (onChange once), Escape or leaving the card puts it
 * back. Each step is announced to screen readers. Keys pressed inside the card's own controls (from
 * itemRender) are left to those controls. Every card also has an actions button ("Move to" a column or
 * lane, "Move up / down") for moving without dragging. On touch screens a card is dragged after resting
 * the finger on it briefly; a quick swipe scrolls the page. A refused move says why (canMove's text).
 *
 * Without itemRender a card shows the item's tags, title, description, assignees, due date and progress.
 *
 * @param {{key, title, color?, limit?}[]} columns   limit: work-in-progress limit (a bar under the title)
 * @param {object[]} items / defaultItems
 *        built-in card fields: title, description, tags (strings or { label, color }), assignees (names),
 *        due ('YYYY-MM-DD', red when past), progress (0-100), cover (a color or image URL), color (stripe)
 * @param {(items, { item, from, to, fromLane?, toLane?, index, previous }) => void} onChange   after a move;
 *                                       previous = the items before it (undo, or a rollback when saving fails)
 * @param {(item, from, to, { fromLane, toLane }) => boolean|string} canMove   false or a reason text refuses a move
 * @param {string} rowKey / columnField  default 'key' / 'column'
 * @param {{key, title, color?}[]} lanes  swimlanes: one row per lane, cards keep `laneField` (default 'lane')
 * @param {'board'|'list'|'auto'} layout board (default): columns side by side; list: columns stacked as
 *                                       groups, good for narrow screens; auto: list while the board is narrow
 * @param {'filled'|'outlined'|'colored'|'minimal'} variant   column look
 * @param {'elevated'|'outlined'|'filled'|'accent'} cardVariant   card look, chosen apart from the columns;
 *                                       accent = a thick stripe in the item's color (or its column's)
 * @param {'default'|'small'} size       small: tighter cards and text
 * @param {string} colorField            item field with a color for a stripe on the card's left (default 'color')
 * @param {boolean} collapsible          columns (and lanes) can be folded; a folded column still takes cards
 * @param {string[]} collapsedColumns / defaultCollapsedColumns / onCollapse(keys)
 * @param {(column, lane) => void} onAddItem   shows "+ Add card" at the bottom of every column / cell
 * @param {boolean} cardMenu             the actions button on every card (default true)
 * @param {(item, { column, lane }) => React.ReactNode} itemRender   own card content; the drag, keyboard and
 *                                       click handling stay on the card around it
 * @param {(column, count, items) => React.ReactNode} columnHeaderRender   own column title (replaces the title,
 *                                       dot and count; columnExtra and the fold button stay)
 * @param {(item) => void} onItemClick   a click or tap (not a drag), or Enter on a focused card
 * @param {(column, items) => React.ReactNode} columnExtra   content at the right of a column title
 * @param {number|string|'auto'} columnWidth   'auto' (default): columns share the width (at least 12rem)
 * @param {number|string} height         max height of the card lists (they scroll); default none
 * @param {boolean} disabled             no dragging
 * @param {object} locale                texts, incl. screen reader announcements
 * @param {object} classNames / styles   class / style per part: root, column, column-header, column-title, count,
 *                                       wip, list, card, card-menu, add, empty, lane, lane-header, folded, notice
 *                                       (parts carry data-slot="kanban-board-<part>")
 * Defaults for every KanbanBoard can come from <ConfigProvider components={{ KanbanBoard: {...} }}>.
 */
export default function KanbanBoard<T extends object = KanbanItem>(props: KanbanBoardProps<T>) {
  const {
  columns = [],
  items: itemsProp,
  defaultItems = [],
  onChange,
  canMove,
  rowKey = 'key',
  columnField = 'column',
  lanes,
  laneField = 'lane',
  layout = 'board',
  itemRender,
  onItemClick,
  onAddItem,
  columnExtra,
  columnWidth = 'auto',
  height,
  disabled = false,
  variant = 'filled',
  cardVariant = 'elevated',
  size = 'default',
  colorField = 'color',
  collapsible = false,
  collapsedColumns,
  defaultCollapsedColumns = [],
  onCollapse,
  cardMenu = true,
  locale: localeProp,
  columnHeaderRender,
  className,
  style,
  classNames,
  styles,
  ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('KanbanBoard', props);
  const slot = slots('kanban-board', { className, style, classNames, styles });
  const { ChevronDown, ChevronLeft, ChevronRight, CircleAlert, Clock, Ellipsis, Plus, X } = useIcons(ICONS);
  const locale = useComponentLocale('KanbanBoard', DEFAULT_LOCALE, localeProp);
  const fmt = useFormatLocale();
  const dateLang = fmt.numberLocale ?? fmt.lang;
  const uid = useId();
  const hintId = `${uid}-hint`;
  const small = size === 'small';
  const boardRef = useRef<HTMLDivElement>(null);
  // layout="auto": the list layout while the board is narrow (measured after mount, so the server renders the board)
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const el = boardRef.current;
    if (layout !== 'auto' || !el || typeof ResizeObserver === 'undefined') return undefined;
    const check = () => setNarrow(el.clientWidth > 0 && el.clientWidth < AUTO_LIST_WIDTH);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [layout]);
  const mode: 'board' | 'list' = layout === 'list' || (layout === 'auto' && narrow) ? 'list' : 'board';
  const laned = Array.isArray(lanes) && lanes.length > 0;
  // the list layout ignores lanes: cards group per column only, and a move keeps the item's lane
  const lf = laned && mode === 'board' ? laneField : undefined;
  const [items, setItems] = useControlled(itemsProp, defaultItems);
  const base = items ?? [];
  const opts = { rowKey, field: columnField, laneField: lf };
  const [collapsed, setCollapsed] = useControlled(collapsedColumns, defaultCollapsedColumns);
  const folded = collapsible ? (collapsed ?? []) : [];
  const [foldedLanes, setFoldedLanes] = useState<KanbanKey[]>([]);
  const [drag, setDrag] = useState<{ key: unknown; x: number; y: number; dx: number; dy: number; width: number; over: DropTarget | null } | null>(null);
  // keyboard: the card picked up, where it came from and where it is shown now; the move reaches onChange only when dropped
  const [held, setHeld] = useState<{ key: unknown; origin: Place; to: Place } | null>(null);
  const [armed, setArmed] = useState<unknown>(undefined); // a touch press that rested long enough to drag
  const [announce, setAnnounce] = useState('');
  const [notice, setNotice] = useState<string | null>(null); // why the last move was refused, on screen
  const press = useRef<{ item: T; x: number; y: number; rect: DOMRect; dragged: boolean; armed: boolean } | null>(null);
  const pressEnd = useRef<(() => void) | null>(null); // removes the window listeners of the current press
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      pressEnd.current?.();
    };
  }, []);
  const dragRef = useRef<typeof drag>(null); // latest drag state for the pointer-up handler
  dragRef.current = drag;
  const heldRef = useRef(held);
  heldRef.current = held;

  // what the board shows: the items, with the held card where the arrow keys took it
  const list = held ? moveItem(base, held.key, held.to.column, held.to.index, { ...opts, toLane: held.to.lane }) : base;
  const latest = useRef({ list, opts });
  latest.current = { list, opts };
  const keyOf = (it: object) => fieldOf(it, rowKey);
  const findIn = (arr: T[], key: unknown) => arr.find((it) => keyOf(it) === key);

  // the held card left the items, or the board became disabled: let it go
  const heldGone = !!held && (disabled || !findIn(base, held.key));
  useEffect(() => {
    if (heldGone) setHeld(null);
  }, [heldGone]);

  /** Sets the live region; the same text twice is still read out. */
  const say = (text: string) => setAnnounce((prev) => (prev === text ? `${text}\u00a0` : text));

  const toggleColumn = (k: KanbanKey) => {
    const next = folded.includes(k) ? folded.filter((x) => x !== k) : [...folded, k];
    setCollapsed(next);
    onCollapse?.(next);
  };
  const toggleLane = (k: KanbanKey) => setFoldedLanes((l) => (l.includes(k) ? l.filter((x) => x !== k) : [...l, k]));
  const titleOfColumn = (k: unknown): string => {
    const title = columns.find((c) => c.key === k)?.title;
    return textOf(title) ?? String(k ?? '');
  };
  const titleOfItem = (it: T): string => textOf(fieldOf(it, 'title') as ReactNode) ?? String(keyOf(it) ?? '');
  const cellOf = (arr: T[], column: unknown, lane: unknown) => itemsOf(arr, column, columnField, { laneField: lf, lane });
  const cellItems = (column: unknown, lane: unknown) => cellOf(list, column, lane);

  /** canMove's answer for a move from (from, fromLane) to (to, toLane); a move inside the same cell is always fine. */
  const verdict = (item: T, from: unknown, to: KanbanKey, fromLane: KanbanKey | undefined, toLane: KanbanKey | undefined) =>
    !canMove || (from === to && fromLane === toLane) ? ({ ok: true } as const) : moveVerdict(canMove(item, from as KanbanKey | undefined, to, { fromLane, toLane }));

  const refuse = (item: T, to: unknown, reason?: string) => {
    const text = locale.refused(titleOfItem(item), titleOfColumn(to), reason);
    setNotice(text);
    say(text);
  };

  /** Focus the card after it moved (it re-mounts in its new place); in a folded column or lane, that one's unfold button. */
  const focusCard = (key: unknown) =>
    requestAnimationFrame(() => {
      const root = boardRef.current;
      if (!mounted.current || !root) return;
      const card = root.querySelector<HTMLElement>(`[data-kanban-card="${CSS.escape(String(key))}"]`);
      if (card) return card.focus();
      const pos = positionOf(latest.current.list, key, latest.current.opts);
      if (!pos) return;
      const button =
        root.querySelector<HTMLElement>(`[data-kanban-folded][data-kanban-column="${CSS.escape(String(pos.column))}"] button`) ??
        (pos.lane !== undefined ? root.querySelector<HTMLElement>(`[data-kanban-lane-toggle="${CSS.escape(String(pos.lane))}"]`) : null);
      button?.focus();
    });

  /** Moves a card now (pointer drop, menu): canMove first, then onChange once. */
  const commit = (key: unknown, to: KanbanKey, index: number, toLane?: KanbanKey) => {
    const item = findIn(base, key);
    if (!item) return false;
    const from = keyField(item, columnField);
    const fromLane = lf ? keyField(item, lf) : undefined;
    const laneTo = lf ? (toLane !== undefined ? toLane : fromLane) : undefined;
    const v = verdict(item, from, to, fromLane, laneTo);
    if (!v.ok) {
      refuse(item, to, v.reason);
      return false;
    }
    setNotice(null);
    const target = Math.max(0, Math.min(index, cellOf(base, to, laneTo).filter((it) => keyOf(it) !== key).length));
    const before = positionOf(base, key, opts);
    if (before && before.column === to && before.lane === laneTo && before.index === target) return true; // dropped where it was
    const next = moveItem(base, key, to, target, { ...opts, toLane: laneTo });
    setItems(next);
    onChange?.(next, { item: findIn(next, key), from, to, ...(lf ? { fromLane, toLane: laneTo } : {}), index: target, previous: base });
    say(locale.moved(titleOfItem(item), titleOfColumn(to), target + 1));
    return true;
  };
  const commitRef = useRef(commit);
  commitRef.current = commit;

  /** Puts the held card back where it was picked up (Escape, focus left it, another card was taken). */
  const cancelHold = (refocus: boolean) => {
    const h = heldRef.current;
    if (!h) return;
    heldRef.current = null;
    setHeld(null);
    const item = findIn(base, h.key);
    if (item) say(locale.cancelled(titleOfItem(item)));
    if (refocus) focusCard(h.key);
  };

  /** Drops the held card where it is shown: onChange once, with where it came from. */
  const dropHeld = () => {
    const h = heldRef.current;
    if (!h) return;
    heldRef.current = null;
    setHeld(null);
    const item = findIn(base, h.key);
    if (!item) return;
    const { origin: o, to: t } = h;
    if (t.column !== o.column || t.lane !== o.lane || t.index !== o.index) {
      setItems(list);
      onChange?.(list, { item: findIn(list, h.key), from: o.column, to: t.column, ...(lf ? { fromLane: o.lane, toLane: t.lane } : {}), index: t.index, previous: base });
    }
    say(locale.dropped(titleOfItem(item), titleOfColumn(t.column)));
    focusCard(h.key);
  };

  // ---- pointer dragging (mouse, touch and pen) ----
  const laneOf = (raw: string | undefined) => (laned ? lanes.find((l) => String(l.key) === raw)?.key : undefined);
  const targetAt = (x: number, y: number, key: unknown): DropTarget | null => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-kanban-cell]');
    if (!el || !boardRef.current?.contains(el)) return null;
    const column = columns.find((c) => String(c.key) === el.dataset.kanbanColumn)?.key;
    if (column === undefined) return null;
    const lane = laneOf(el.dataset.kanbanLane);
    // a folded column has no visible cards: a drop goes to its end
    if (el.dataset.kanbanFolded) return { column, lane, index: cellItems(column, lane).filter((it) => keyOf(it) !== key).length };
    const cards = [...el.querySelectorAll<HTMLElement>('[data-kanban-card]')].filter((c) => c.dataset.kanbanCard !== String(key));
    const index = cards.filter((c) => {
      const r = c.getBoundingClientRect();
      return r.top + r.height / 2 < y;
    }).length;
    return { column, lane, index };
  };

  useEffect(() => {
    if (!drag) return undefined;
    const move = (e: PointerEvent) => {
      e.preventDefault();
      setDrag((d) => d && { ...d, x: e.clientX, y: e.clientY, over: targetAt(e.clientX, e.clientY, d.key) });
    };
    const up = () => {
      const d = dragRef.current;
      setDrag(null);
      if (d?.over) commitRef.current(d.key, d.over.column, d.over.index, d.over.lane);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const d = dragRef.current;
      setDrag(null);
      const item = d && findIn(latest.current.list, d.key);
      if (item) say(locale.cancelled(titleOfItem(item)));
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', key);
    const root = document.documentElement;
    const prev = root.style.cursor;
    root.style.cursor = 'grabbing';
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', key);
      root.style.cursor = prev;
    };
  }, [drag?.key]); // eslint-disable-line react-hooks/exhaustive-deps -- listeners live for one drag

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>, item: T) => {
    if (disabled || e.button > 0) return;
    const card = e.currentTarget;
    const t = e.target as Element;
    // a press in a portal (the card's menu) or on the card's own controls is not a drag or a card click
    if (!card.contains(t)) return;
    const own = t.closest?.(OWN_CONTROLS);
    if (own && own !== card && card.contains(own)) return;
    if (heldRef.current) cancelHold(false); // the pointer takes over from the keyboard
    const r = card.getBoundingClientRect();
    pressEnd.current?.(); // a press left over from another pointer
    // a finger or pen drags only after resting on the card, so a swipe still scrolls the page
    const slow = e.pointerType === 'touch' || e.pointerType === 'pen';
    const key = keyOf(item);
    press.current = { item, x: e.clientX, y: e.clientY, rect: r, dragged: false, armed: !slow };
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (slow) {
      timer = setTimeout(() => {
        if (!press.current) return;
        press.current.armed = true;
        if (mounted.current) setArmed(key);
      }, LONG_PRESS);
    }
    const move = (ev: PointerEvent) => {
      const p = press.current;
      if (!p || p.dragged) return;
      if (Math.hypot(ev.clientX - p.x, ev.clientY - p.y) < DRAG_THRESHOLD) return;
      if (!p.armed) return stop(); // moved before the long press: the page scrolls
      p.dragged = true;
      if (!mounted.current) return;
      setNotice(null);
      say(locale.dragStarted(titleOfItem(item), titleOfColumn(fieldOf(item, columnField))));
      setDrag({ key, x: ev.clientX, y: ev.clientY, dx: p.x - p.rect.left, dy: p.y - p.rect.top, width: p.rect.width, over: targetAt(ev.clientX, ev.clientY, key) });
    };
    // once armed, the page must not scroll under the dragged card
    const block = (ev: TouchEvent) => {
      if (press.current?.armed && ev.cancelable) ev.preventDefault();
    };
    const stop = () => {
      clearTimeout(timer);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', stop);
      window.removeEventListener('touchmove', block);
      if (pressEnd.current === stop) pressEnd.current = null;
      press.current = null;
      if (mounted.current) setArmed(undefined);
    };
    const up = () => {
      const p = press.current;
      stop();
      if (p && !p.dragged && mounted.current) onItemClick?.(p.item);
    };
    pressEnd.current = stop;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    // the browser took the pointer over (a touch scroll): no click comes from this press
    window.addEventListener('pointercancel', stop);
    if (slow) window.addEventListener('touchmove', block, { passive: false });
  };

  // ---- keyboard moving: up / down inside the cell, left / right to the next column canMove allows (same lane) ----
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>, item: T) => {
    const key = keyOf(item);
    // keys pressed inside the card's own controls (a link, a button in itemRender, the actions menu) belong to them
    if (e.target !== e.currentTarget) return;
    const isHeld = !!held && held.key === key;
    const action = cardKeyAction(e.key, { held: isHeld, clickable: !!onItemClick });
    if (!isHeld) {
      if (action === 'open') {
        e.preventDefault();
        onItemClick?.(item);
      } else if (action === 'pick' && !disabled) {
        e.preventDefault();
        const pos = positionOf(base, key, opts);
        if (!pos) return;
        const origin: Place = { column: pos.column as KanbanKey, lane: pos.lane as KanbanKey | undefined, index: pos.index };
        setHeld({ key, origin, to: origin }); // a card held before is put back
        setNotice(null);
        say(locale.grabbed(titleOfItem(item), titleOfColumn(origin.column)));
      }
      return;
    }
    const h = held as NonNullable<typeof held>;
    if (action === 'drop') {
      e.preventDefault();
      dropHeld();
      return;
    }
    if (action === 'cancel') {
      e.preventDefault();
      cancelHold(true);
      return;
    }
    if (!e.key.startsWith('Arrow')) return;
    e.preventDefault();
    // the held card is on the board, so it has a position; its fields hold the board's keys
    const pos = h.to;
    const original = findIn(base, key) ?? item;
    let to: Place | null = null;
    if (e.key === 'ArrowUp' && pos.index > 0) to = { ...pos, index: pos.index - 1 };
    else if (e.key === 'ArrowDown' && pos.index < cellItems(pos.column, pos.lane).length - 1) to = { ...pos, index: pos.index + 1 };
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      // canMove is asked from where the card was picked up; refused and folded columns are passed over
      const reasons = new Map<number, string | undefined>();
      const r = nextColumnIndex(columns.length, columns.findIndex((c) => c.key === pos.column), e.key === 'ArrowLeft' ? -1 : 1, {
        skip: (i) => folded.includes(columns[i].key),
        allowed: (i) => {
          const v = verdict(original, h.origin.column, columns[i].key, h.origin.lane, pos.lane);
          if (!v.ok) reasons.set(i, v.reason);
          return v.ok;
        },
      });
      if (r.index >= 0) {
        const column = columns[r.index].key;
        // back in the column it came from: its old place; elsewhere: the end of the column
        to =
          column === h.origin.column && pos.lane === h.origin.lane
            ? { ...h.origin }
            : { column, lane: pos.lane, index: cellItems(column, pos.lane).filter((it) => keyOf(it) !== key).length };
      } else if (r.refused >= 0) refuse(original, columns[r.refused].key, reasons.get(r.refused));
    }
    if (!to) return;
    setHeld({ ...h, to });
    setNotice(null);
    say(locale.moved(titleOfItem(item), titleOfColumn(to.column), to.index + 1));
    focusCard(key);
  };

  // focus left the held card (Tab, a click elsewhere, a dialog opened): put it back, so other cards can be taken
  const onCardBlur = (e: ReactFocusEvent<HTMLDivElement>, key: unknown) => {
    if (e.target !== e.currentTarget || heldRef.current?.key !== key) return;
    requestAnimationFrame(() => {
      if (!mounted.current || heldRef.current?.key !== key) return;
      const active = document.activeElement as HTMLElement | null;
      if (active?.dataset?.kanbanCard === String(key) && boardRef.current?.contains(active)) return; // moved and focused again
      cancelHold(false);
    });
  };

  // ---- the actions menu of a card: move without dragging ----
  const menuMove = (key: unknown, to: KanbanKey, index: number, toLane?: KanbanKey) => {
    if (commit(key, to, index, toLane)) focusCard(key);
  };
  const menuOf = (item: T): DropdownMenuEntry[] => {
    const key = keyOf(item);
    const pos = positionOf(base, key, opts);
    if (!pos) return [];
    const column = pos.column as KanbanKey;
    const lane = pos.lane as KanbanKey | undefined;
    const last = cellOf(base, column, lane).length - 1;
    const entries: DropdownMenuEntry[] = [
      {
        type: 'group',
        key: 'columns',
        label: locale.moveTo,
        children: columns.map((c, i) => ({ key: `column-${i}`, label: c.title, disabled: c.key === column, onClick: () => menuMove(key, c.key, Number.MAX_SAFE_INTEGER, lane) })),
      },
    ];
    if (lf && laned) {
      entries.push({
        type: 'group',
        key: 'lanes',
        label: locale.moveToLane,
        children: lanes.map((l, i) => ({ key: `lane-${i}`, label: l.title, disabled: l.key === lane, onClick: () => menuMove(key, column, Number.MAX_SAFE_INTEGER, l.key) })),
      });
    }
    entries.push(
      { type: 'divider' },
      { key: 'up', label: locale.moveUp, disabled: pos.index <= 0, onClick: () => menuMove(key, column, pos.index - 1, lane) },
      { key: 'down', label: locale.moveDown, disabled: pos.index >= last, onClick: () => menuMove(key, column, pos.index + 1, lane) }
    );
    return entries;
  };

  // ---- cards ----
  // the color field holds a color name or a CSS color
  const stripeColor = (item: T): string | undefined => (fieldOf(item, colorField) as string | undefined) ?? (cardVariant === 'accent' ? (columns.find((c) => c.key === fieldOf(item, columnField))?.color ?? 'primary') : undefined);
  const builtInCard = (card: T) => {
    const item = card as KanbanItem;
    const tags = (item.tags ?? []).map(tagOf);
    const overdue = item.due && item.due < todayISO();
    const people = item.assignees ?? (item.assignee ? [item.assignee] : []);
    const footer = people.length > 0 || item.due || item.progress !== undefined;
    return (
      <>
        {item.cover && (
          <div
            aria-hidden="true"
            className={cx('rounded bg-cover bg-center', small ? 'mb-1.5 h-12' : 'mb-2.5 h-20')}
            style={{ background: coverBackground(item.cover, colorVar) }}
          />
        )}
        {tags.length > 0 && (
          <div className="mb-1.5 flex flex-wrap gap-1">
            {tags.map((t) => (
              <Tag key={t.label} color={t.color ?? 'default'} className="text-[11px] leading-4">
                {t.label}
              </Tag>
            ))}
          </div>
        )}
        <div className="font-medium">{item.title}</div>
        {item.description && <div className="mt-0.5 line-clamp-2 text-ink/75 dark:text-ink-dark/75">{item.description}</div>}
        {item.progress !== undefined && (
          <div className="mt-2 flex items-center gap-2 text-xs text-ink/75 dark:text-ink-dark/75">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
              <span className={cx('block h-full rounded-full', item.progress >= 100 ? 'bg-success' : 'bg-primary')} style={{ width: `${Math.min(100, item.progress)}%` }} />
            </span>
            <span className="tabular-nums">{Math.round(item.progress)}%</span>
          </div>
        )}
        {footer && (
          <div className={cx('flex items-center justify-between gap-2', small ? 'mt-1.5' : 'mt-2.5')}>
            {people.length > 0 ? (
              <Avatar.Group max={{ count: 3 }} size={small ? 20 : 24}>
                {people.map((name) => (
                  <Avatar key={name} variant="gradient" seed={name}>
                    {name
                      .split(' ')
                      .map((w) => w[0])
                      .join('')
                      .slice(0, 2)}
                  </Avatar>
                ))}
              </Avatar.Group>
            ) : (
              <span />
            )}
            {item.due && (
              <span
                className={cx(
                  'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium [&_svg]:size-3',
                  overdue ? 'bg-danger/10 text-danger-strong dark:text-danger-light' : 'text-ink/75 dark:text-ink-dark/75'
                )}
              >
                <Clock aria-hidden="true" />
                {/* the word, not only the red color */}
                {overdue && <span>{locale.overdue} ·</span>}
                {shortDate(item.due, dateLang)}
              </span>
            )}
          </div>
        )}
      </>
    );
  };
  const cardBody = (item: T) =>
    itemRender ? itemRender(item, { column: columns.find((c) => c.key === fieldOf(item, columnField)), lane: lf ? keyField(item, lf) : undefined }) : builtInCard(item);
  // part classes once per render, not per card
  const cardBase = slot.cls('card', cx('rounded-md outline-none select-none [-webkit-touch-callout:none]', CARD[cardVariant] ?? CARD.elevated, small ? 'px-2.5 py-2 text-[13px]' : 'p-3 text-sm'));
  const cardUserStyle = styles?.card;
  const cardClass = (item: T) => cx(cardBase, cardVariant !== 'accent' && !!fieldOf(item, colorField) && 'border-l-[3px]');
  const cardStyle = (item: T): CSSProperties | undefined => {
    const c = stripeColor(item);
    return c || cardUserStyle ? { ...(c ? { borderLeftColor: colorVar(c) } : null), ...cardUserStyle } : undefined;
  };
  const countBase = 'rounded-full px-1.5 text-xs font-medium tabular-nums';
  const countClass = {
    ok: slot.cls('count', cx(countBase, 'bg-black/5 text-ink/75 dark:bg-white/10 dark:text-ink-dark/75')),
    over: slot.cls('count', cx(countBase, 'bg-danger/10 text-danger-strong dark:text-danger-light')),
  };
  const dropLine = <div aria-hidden="true" className="h-0.5 shrink-0 rounded-full bg-primary" />;
  // 24px buttons; on touch screens their hit area grows to 44px
  const iconButton =
    "relative flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-ink/75 hover:bg-black/5 hover:text-ink dark:text-ink-dark/75 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-4 pointer-coarse:before:absolute pointer-coarse:before:-inset-2.5 pointer-coarse:before:content-['']";
  const showMenu = cardMenu && !disabled;
  const menuButtonProps = slot('card-menu', cx(iconButton, '-mt-0.5 -mr-1'));

  // ---- pieces ----
  const overLimit = (col: KanbanColumn, count: number) => col.limit !== undefined && count > col.limit;
  const countBadge = (col: KanbanColumn, count: number, id?: string) => (
    <span id={id} data-slot="kanban-board-count" className={overLimit(col, count) ? countClass.over : countClass.ok} style={styles?.count}>
      {col.limit !== undefined ? `${count}/${col.limit}` : count}
      {overLimit(col, count) && <span className="sr-only">, {locale.overLimit}</span>}
    </span>
  );
  /** The name of a column region: "Submitted, 3 cards, limit 5", or the title element when the title is not text. */
  const columnName = (col: KanbanColumn, i: number, count: number) => {
    const title = textOf(col.title);
    if (title === undefined) return { 'aria-labelledby': columnHeaderRender ? `${uid}-t${i}` : `${uid}-t${i} ${uid}-n${i}` };
    return { 'aria-label': `${locale.columnLabel(title, count, col.limit)}${overLimit(col, count) ? `, ${locale.overLimit}` : ''}` };
  };
  const wipBar = (col: KanbanColumn, count: number) => {
    const w = wipLevel(count, col.limit);
    if (!w || col.limit === undefined) return null;
    return (
      <span
        role="meter"
        aria-label={locale.wipLabel}
        aria-valuemin={0}
        aria-valuemax={col.limit}
        aria-valuenow={Math.min(count, col.limit)}
        aria-valuetext={`${count}/${col.limit}${w.tone === 'over' ? `, ${locale.overLimit}` : ''}`}
        {...slot('wip', 'mx-1.5 mb-2 block h-1 overflow-hidden rounded-full bg-black/5 dark:bg-white/10')}
      >
        <span
          className={cx('block h-full rounded-full transition-[width]', w.tone === 'over' ? 'bg-danger' : w.tone === 'near' ? 'bg-warning' : 'bg-success')}
          style={{ width: `${Math.min(1, w.ratio) * 100}%` }}
        />
      </span>
    );
  };
  const tintOf = (col: KanbanColumn) => colorVar(col.color ?? 'secondary');
  const boxStyle = (col: KanbanColumn): CSSProperties | undefined => (variant === 'colored' ? { borderTop: `3px solid ${tintOf(col)}`, background: `color-mix(in srgb, ${tintOf(col)} 8%, transparent)` } : undefined);

  // part props once per render
  const headerClass = cx('flex items-center gap-2 px-1.5', small ? 'pt-0.5' : 'pt-1', variant === 'minimal' ? 'mb-2 border-b-2 pb-2' : small ? 'pb-2' : 'pb-2.5');
  const titleProps = slot('column-title', cx('min-w-0 truncate font-semibold', small ? 'text-[13px]' : 'text-sm'));
  const listClass = cx('flex min-h-16 flex-col overflow-y-auto px-0.5 pb-0.5 [scrollbar-width:thin]', small ? 'gap-1.5' : 'gap-2');
  const listStyle = slot.sty('list', height ? { maxHeight: height } : undefined);
  const addProps = slot(
    'add',
    'flex w-full cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5 pointer-coarse:min-h-11 text-left text-sm text-ink/75 transition-colors hover:bg-black/5 hover:text-ink dark:text-ink-dark/75 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-4'
  );
  const emptyProps = slot('empty', 'py-4 text-center text-xs text-ink/75 dark:text-ink-dark/75');
  const foldLabel = (text: string, col: KanbanColumn) => `${text} ${textOf(col.title) ?? ''}`.trim();
  const columnHeader = (col: KanbanColumn, i: number, count: number, colItems: T[], { withFold = true }: { withFold?: boolean } = {}) => (
    <>
      <header {...slot('column-header', headerClass, variant === 'minimal' ? { borderBottomColor: tintOf(col) } : undefined)}>
        {columnHeaderRender ? (
          <span id={`${uid}-t${i}`} className="contents">
            {columnHeaderRender(col, count, colItems)}
          </span>
        ) : (
          <>
            {col.color && variant !== 'colored' && variant !== 'minimal' && <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: colorVar(col.color) }} />}
            <span id={`${uid}-t${i}`} {...titleProps}>
              {col.title}
            </span>
            {countBadge(col, count, `${uid}-n${i}`)}
          </>
        )}
        {columnExtra && <span className="ml-auto shrink-0 text-xs text-ink/75 dark:text-ink-dark/75">{columnExtra(col, colItems)}</span>}
        {collapsible && withFold && (
          <button type="button" onClick={() => toggleColumn(col.key)} aria-label={foldLabel(locale.collapseColumn, col)} aria-expanded="true" className={cx(iconButton, !columnExtra && 'ml-auto')}>
            {mode === 'list' ? <ChevronDown /> : <ChevronLeft />}
          </button>
        )}
      </header>
      {wipBar(col, count)}
    </>
  );

  /** The droppable list of one column (and lane). */
  const cell = (col: KanbanColumn, lane: KanbanLane | undefined, extraClass?: string) => {
    const laneKey = lane?.key;
    const its = cellItems(col.key, laneKey);
    const target = drag?.over;
    const over = target?.column === col.key && target.lane === laneKey;
    let shown = 0; // index among the cards other than the dragged one, for the drop line
    const listName = [textOf(col.title), lane ? textOf(lane.title) : undefined].filter(Boolean).join(', ') || undefined;
    return (
      <div
        data-kanban-cell=""
        data-kanban-column={String(col.key)}
        data-kanban-lane={laneKey === undefined ? '' : String(laneKey)}
        data-slot="kanban-board-list"
        className={slot.cls('list', cx(listClass, over && 'rounded-md bg-primary/5', extraClass))}
        style={listStyle}
      >
        <div role="list" aria-label={listName} className="contents">
          {its.map((item) => {
            const key = keyOf(item);
            const isDragged = drag?.key === key;
            const isHeld = held?.key === key;
            const line = over && !isDragged && target.index === shown ? dropLine : null;
            if (!isDragged) shown += 1;
            return [
              line && (
                <div key={`line-${String(key)}`} aria-hidden="true">
                  {line}
                </div>
              ),
              <div
                key={String(key)}
                data-kanban-card={String(key)}
                data-kanban-held={isHeld ? '' : undefined}
                data-slot="kanban-board-card"
                tabIndex={0}
                role="listitem"
                aria-roledescription={locale.cardRole}
                aria-describedby={disabled ? undefined : hintId}
                onPointerDown={(e) => onPointerDown(e, item)}
                onKeyDown={(e) => onKeyDown(e, item)}
                onBlur={(e) => onCardBlur(e, key)}
                onContextMenu={(e) => {
                  if (press.current) e.preventDefault(); // a long press on touch screens (a right click never starts a press)
                }}
                style={cardStyle(item)}
                className={cx(
                  cardClass(item),
                  'focus-visible:ring-2 focus-visible:ring-primary',
                  disabled ? 'cursor-default' : 'cursor-grab touch-manipulation',
                  isDragged && 'opacity-40',
                  isHeld && 'shadow-md ring-2 ring-primary',
                  armed === key && !isDragged && 'shadow-md ring-2 ring-primary/40'
                )}
              >
                {showMenu ? (
                  <div className="flex items-start gap-1">
                    <div className="min-w-0 flex-1">{cardBody(item)}</div>
                    <Dropdown trigger={['click']} placement="bottomRight" menu={{ items: menuOf(item) }}>
                      <button type="button" aria-label={locale.cardActions(titleOfItem(item))} {...menuButtonProps}>
                        <Ellipsis aria-hidden="true" />
                      </button>
                    </Dropdown>
                  </div>
                ) : (
                  cardBody(item)
                )}
              </div>,
            ];
          })}
        </div>
        {over && target.index >= shown && dropLine}
        {its.length === 0 && !over && <div {...emptyProps}>{locale.empty}</div>}
        {onAddItem && (
          <button type="button" onClick={() => onAddItem(col.key, laneKey)} {...addProps}>
            <Plus aria-hidden="true" />
            {locale.addCard}
          </button>
        )}
      </div>
    );
  };

  /** A folded column: a slim bar (board) or a header-only group (list); it still takes dropped cards. */
  const foldedColumn = (col: KanbanColumn, i: number, count: number) =>
    mode === 'list' ? (
      <section
        key={col.key}
        data-kanban-cell=""
        data-kanban-folded="1"
        data-kanban-column={String(col.key)}
        data-kanban-lane=""
        {...columnName(col, i, count)}
        {...slot('folded', cx('p-2', COLUMN_BOX[variant]), boxStyle(col))}
      >
        <header className="flex items-center gap-2 px-1.5">
          <span id={`${uid}-t${i}`} className="min-w-0 truncate text-sm font-semibold">
            {col.title}
          </span>
          {countBadge(col, count, `${uid}-n${i}`)}
          <button type="button" onClick={() => toggleColumn(col.key)} aria-label={foldLabel(locale.expandColumn, col)} aria-expanded="false" className={cx(iconButton, 'ml-auto')}>
            <ChevronRight />
          </button>
        </header>
      </section>
    ) : (
      <section
        key={col.key}
        data-kanban-cell=""
        data-kanban-folded="1"
        data-kanban-column={String(col.key)}
        data-kanban-lane=""
        {...columnName(col, i, count)}
        {...slot('folded', cx('flex w-11 shrink-0 flex-col items-center gap-2 py-2', COLUMN_BOX[variant], drag?.over?.column === col.key && 'ring-2 ring-primary/30'), boxStyle(col))}
      >
        <button type="button" onClick={() => toggleColumn(col.key)} aria-label={foldLabel(locale.expandColumn, col)} aria-expanded="false" className={iconButton}>
          <ChevronRight />
        </button>
        {countBadge(col, count, `${uid}-n${i}`)}
        <span id={`${uid}-t${i}`} className="text-sm font-semibold whitespace-nowrap [writing-mode:vertical-rl]">
          {col.title}
        </span>
      </section>
    );

  const dragged = drag && findIn(list, drag.key);
  const columnPad = variant === 'minimal' ? 'px-0.5' : 'p-2';

  let body: ReactNode;
  if (laned && mode === 'board') {
    // swimlanes: column titles once, then one row of cells per lane
    const template = `repeat(${columns.length}, minmax(12rem, 1fr))`;
    const laneProps = slot('lane');
    const laneHeaderProps = slot('lane-header', 'mb-2 flex items-center gap-2 border-b border-line pb-1.5 dark:border-line-dark');
    body = (
      <div className="min-w-fit space-y-3">
        <div className={cx('grid', small ? 'gap-3' : 'gap-4')} style={{ gridTemplateColumns: template }}>
          {columns.map((col, i) => (
            <div key={col.key} {...slot('column', cx(columnPad, variant === 'minimal' ? '' : COLUMN_BOX[variant], 'pb-0'), boxStyle(col))}>
              {columnHeader(col, i, itemsOf(list, col.key, columnField).length, itemsOf(list, col.key, columnField), { withFold: false })}
            </div>
          ))}
        </div>
        {lanes.map((lane) => {
          const laneItems = list.filter((it) => fieldOf(it, laneField) === lane.key);
          const isFolded = foldedLanes.includes(lane.key);
          return (
            <section key={lane.key} aria-label={textOf(lane.title)} {...laneProps}>
              <header {...laneHeaderProps}>
                <button
                  type="button"
                  data-kanban-lane-toggle={String(lane.key)}
                  onClick={() => toggleLane(lane.key)}
                  aria-expanded={!isFolded}
                  aria-label={`${isFolded ? locale.expandLane : locale.collapseLane} ${textOf(lane.title) ?? ''}`.trim()}
                  className={iconButton}
                >
                  {isFolded ? <ChevronRight /> : <ChevronDown />}
                </button>
                {lane.color && <span aria-hidden="true" className="size-2 rounded-full" style={{ background: colorVar(lane.color) }} />}
                <span className="text-sm font-semibold">{lane.title}</span>
                <span className="rounded-full bg-black/5 px-1.5 text-xs font-medium text-ink/75 tabular-nums dark:bg-white/10 dark:text-ink-dark/75">{laneItems.length}</span>
              </header>
              {!isFolded && (
                <div className={cx('grid', small ? 'gap-3' : 'gap-4')} style={{ gridTemplateColumns: template }}>
                  {columns.map((col) => (
                    <div key={col.key} {...slot('column', cx(columnPad, COLUMN_BOX[variant]), variant === 'colored' ? { background: `color-mix(in srgb, ${tintOf(col)} 6%, transparent)` } : undefined)}>
                      {cell(col, lane)}
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    );
  } else if (mode === 'list') {
    // columns stacked as groups (lanes are ignored here); a group folds to its header
    body = (
      <div className={cx('flex flex-col', small ? 'gap-2' : 'gap-3')}>
        {columns.map((col, i) => {
          const colItems = itemsOf(list, col.key, columnField);
          if (folded.includes(col.key)) return foldedColumn(col, i, colItems.length);
          return (
            <section key={col.key} {...columnName(col, i, colItems.length)} {...slot('column', cx(columnPad, COLUMN_BOX[variant]), boxStyle(col))}>
              {columnHeader(col, i, colItems.length, colItems)}
              {cell(col, undefined)}
            </section>
          );
        })}
      </div>
    );
  } else {
    body = (
      <div className={cx('flex', small ? 'gap-3' : 'gap-4')}>
        {columns.map((col, i) => {
          const colItems = itemsOf(list, col.key, columnField);
          if (folded.includes(col.key)) return foldedColumn(col, i, colItems.length);
          return (
            <section
              key={col.key}
              {...columnName(col, i, colItems.length)}
              {...slot('column', cx('flex flex-col', columnPad, COLUMN_BOX[variant], columnWidth === 'auto' ? 'min-w-48 flex-1 basis-0' : 'shrink-0'), { ...(columnWidth === 'auto' ? {} : { width: columnWidth }), ...boxStyle(col) })}
            >
              {columnHeader(col, i, colItems.length, colItems)}
              {cell(col, undefined, 'flex-1')}
            </section>
          );
        })}
      </div>
    );
  }

  return (
    <div ref={boardRef} data-layout={mode} {...rest} {...slot('root', 'overflow-x-auto pb-2 [scrollbar-width:thin]')}>
      {notice && (
        // a refused move, on screen until closed or the next move
        <div {...slot('notice', 'sticky left-0 mb-2 flex items-start gap-2 rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger-strong dark:text-danger-light [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0')}>
          <CircleAlert aria-hidden="true" />
          <span className="min-w-0 flex-1">{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label={locale.dismiss} className={iconButton}>
            <X aria-hidden="true" />
          </button>
        </div>
      )}
      {body}
      <span id={hintId} hidden>
        {locale.cardHint}
      </span>
      {drag &&
        dragged &&
        createPortal(
          // the card under the pointer while dragging
          <div
            aria-hidden="true"
            className={cx(cardClass(dragged), 'pointer-events-none fixed z-[1050] rotate-2 text-ink shadow-xl dark:text-ink-dark')}
            style={{ left: drag.x - drag.dx, top: drag.y - drag.dy, width: drag.width, ...cardStyle(dragged) }}
          >
            {showMenu ? (
              <div className="flex items-start gap-1">
                <div className="min-w-0 flex-1">{cardBody(dragged)}</div>
                <span className="size-6 shrink-0" />
              </div>
            ) : (
              cardBody(dragged)
            )}
          </div>,
          document.body
        )}
      <div aria-live="assertive" className="sr-only">
        {announce}
      </div>
    </div>
  );
}
