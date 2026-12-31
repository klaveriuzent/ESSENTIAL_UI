import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import {
  Check,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  ClipboardPaste,
  Clock,
  Copy,
  Ellipsis,
  Group,
  Link,
  Loader2,
  Maximize,
  Minus,
  Pencil,
  Plus,
  Redo2,
  Route,
  Scissors,
  SquareDashed,
  StickyNote,
  Trash2,
  Undo2,
  Ungroup,
  Unlink,
  WandSparkles,
  X,
} from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import Dropdown from '../Dropdown/Dropdown.tsx';
import FlowNote from './FlowNote.tsx';
import Minimap from './Minimap.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { IconComponent } from '../../lib/icons.tsx';
import type { CSSProperties, HTMLAttributes, KeyboardEvent, MouseEvent, PointerEvent, ReactNode, SyntheticEvent } from 'react';
import type { DropdownMenu, DropdownMenuClickInfo, DropdownMenuEntry } from '../Dropdown/Dropdown.tsx';
import type { Box, FlowEdge, FlowGroup, FlowIssue, FlowNode, FlowNote as FlowNoteData, Point, Rect } from '@klaveriuzent/essential-ui-core/FlowDiagram/flow.js';
import {
  arrangeGroups,
  boundsOf,
  boxesInRect,
  connect,
  copySelection,
  disconnectNode,
  duplicateNode,
  edgeMid,
  edgePath,
  fitView,
  freeSpot,
  groupBox,
  layoutFlowWithBends,
  nextKey,
  nodesInRect,
  pasteNodes,
  pathInfo,
  pruneGroups,
  removeEdge,
  removeNode,
  setNodeGroup,
  throughPath,
  validateFlow,
} from '@klaveriuzent/essential-ui-core/FlowDiagram/flow.js';

/** Parts of a FlowDiagram (classNames / styles keys; data-slot="flow-diagram-<part>"; edge / label are SVG). */
export type FlowDiagramPart = 'root' | 'canvas' | 'group' | 'edge' | 'label' | 'count' | 'node' | 'card' | 'caption' | 'toolbar' | 'issues' | 'inspector' | 'controls';

/** State of a step: a badge on its card. */
export type FlowNodeStatus = 'done' | 'running' | 'error' | 'waiting';

/** A step of the diagram. Own fields are kept (and reach onChange, inspector, nodeRender, ...). */
export interface FlowDiagramNode extends FlowNode {
  /** Unique key */
  key: string;
  /** Name of the step (also its screen reader label) */
  title?: string;
  /** Second line under the title */
  description?: ReactNode;
  /** Icon on the card; the first letter of the title otherwise */
  icon?: ReactNode;
  /** Theme color name or CSS color of the card icon. @default 'primary' */
  color?: string;
  /** State of the step: done | running | error | waiting */
  status?: FlowNodeStatus;
  /** Names of several exits (e.g. yes / no branches) */
  outputs?: string[];
  /** A fixed place instead of the automatic layout */
  x?: number;
  /** A fixed place instead of the automatic layout */
  y?: number;
}

/** A step offered by +: node fields without key / x / y; type becomes the key prefix. */
export interface FlowNodeTemplate {
  /** Key prefix of the new step, e.g. 'approver' -> approver-1 */
  type?: string;
  /** Name of the step */
  title?: string;
  /** Second line under the title */
  description?: ReactNode;
  /** Icon on the card and in the + menu */
  icon?: ReactNode;
  /** Theme color name or CSS color */
  color?: string;
  /** State of the step */
  status?: FlowNodeStatus;
  /** Names of several exits */
  outputs?: string[];
  /** Own fields, copied to the new step */
  [field: string]: unknown;
}

/** A link from one step (optionally one of its named outputs) to another. */
export interface FlowDiagramEdge extends FlowEdge {
  /** Text on the line */
  label?: string;
  /** An amount in the middle of the line, e.g. 12 or '3 PR' */
  count?: number | string;
}

/** A tinted box with a title behind some steps. */
export interface FlowDiagramGroup extends FlowGroup {
  /** Title of the box */
  title: string;
  /** Second line under the title */
  description?: string;
  /** Theme color name or CSS color. @default 'warning' */
  color?: string;
}

/** A free note on the canvas. */
export interface FlowDiagramNote extends FlowNoteData {
  /** Left edge, in diagram units */
  x: number;
  /** Top edge, in diagram units */
  y: number;
  /** Width. @default 200 */
  w?: number;
  /** Height. @default 120 */
  h?: number;
  /** The text; with several lines the first one is the title */
  text: string;
  /** Theme color name or CSS color. @default 'warning' */
  color?: string;
}

/** Everything the diagram shows: what onChange, canConnect and validate get. */
export interface FlowDiagramData {
  nodes: FlowDiagramNode[];
  edges: FlowDiagramEdge[];
  groups: FlowDiagramGroup[];
  notes: FlowDiagramNote[];
}

/** Steps and links (groups and notes kept when left out). */
type FlowDiagramRoute = Pick<FlowDiagramData, 'nodes' | 'edges'> & Partial<Pick<FlowDiagramData, 'groups' | 'notes'>>;

/** Fields of a note that a change sets. */
type FlowNoteFields = Partial<Pick<FlowDiagramNote, 'text' | 'x' | 'y' | 'w' | 'h' | 'color'>>;

/** What changed in a group action (action.type 'group'). */
export type FlowDiagramGroupChange =
  | { change: 'create'; group: FlowDiagramGroup }
  | { change: 'add' | 'remove'; nodes: string[]; key: string | null }
  | { change: 'edit'; key: string; title?: string; description?: string; color?: string }
  | { change: 'ungroup'; key: string };

/** What changed in a note action (action.type 'note'). */
export type FlowDiagramNoteChange =
  | { change: 'add'; note: FlowDiagramNote }
  | ({ change: 'edit' | 'move' | 'resize'; key: string } & FlowNoteFields)
  | { change: 'delete'; key: string };

/** The second argument of onChange: what the editor did. */
export type FlowDiagramAction =
  | { type: 'connect'; edge: FlowDiagramEdge }
  | { type: 'add'; node: FlowDiagramNode; edge: FlowDiagramEdge | null }
  | { type: 'duplicate'; node: FlowDiagramNode; source: string }
  | { type: 'duplicate' | 'paste'; nodes: FlowDiagramNode[]; edges: FlowDiagramEdge[]; groups: FlowDiagramGroup[]; notes: FlowDiagramNote[] }
  | { type: 'disconnect'; key: string; edges: FlowDiagramEdge[] }
  | { type: 'delete'; node?: FlowDiagramNode }
  | { type: 'delete'; edge?: FlowDiagramEdge }
  | { type: 'delete' | 'cut'; nodes: FlowDiagramNode[]; notes: FlowDiagramNote[] }
  | { type: 'move'; key: string; x: number; y: number }
  | { type: 'move'; group: string | null; keys: string[]; notes: string[] }
  | { type: 'update'; key: string; fields: Partial<FlowDiagramNode> }
  | { type: 'label'; index: number; edge: FlowDiagramEdge; label: string }
  | ({ type: 'group' } & FlowDiagramGroupChange)
  | ({ type: 'note' } & FlowDiagramNoteChange)
  | { type: 'arrange' | 'undo' | 'redo' };

/** A problem of the route: a built-in one (type set) or one of validate. */
export interface FlowDiagramIssue {
  /** 'unlinked' | 'openOutput' | 'unreachable' | 'noEnd' for the built-in rules */
  type?: FlowIssue['type'] | (string & {});
  /** The step concerned */
  key?: string;
  /** For 'openOutput': the output that leads nowhere */
  port?: string;
  /** The text shown */
  message: string;
}

/** An own problem returned by validate. */
export interface FlowDiagramCustomIssue {
  /** The step concerned (it gets the red mark) */
  key?: string;
  /** The text shown */
  message: string;
  /** Own kind of problem */
  type?: string;
}

/**
 * A context menu (nodeMenu / edgeMenu) in Dropdown's menu shape; its onClick hears only the caller's own
 * items, with `Extra` ({ node } or { edge, index }) added.
 */
export interface FlowDiagramMenu<Extra extends object = object> extends Omit<DropdownMenu, 'onClick'> {
  onClick?: (info: DropdownMenuClickInfo & Extra) => void;
}

/**
 * nodeMenu / edgeMenu: false = no menus, a function = the menu of one target (a menu, its items, or null
 * for none) built around the editor's own items.
 */
export type FlowDiagramMenuProp<T, Extra extends object> =
  | false
  | null
  | { menu(target: T, defaultItems: DropdownMenuEntry[]): FlowDiagramMenu<Extra> | DropdownMenuEntry[] | null | undefined }['menu'];

/** What the inspector panel gets besides the step. */
export interface FlowDiagramInspectorApi {
  /** Changes the step (typing without a pause is one undo step) */
  update: (fields: Partial<FlowDiagramNode>) => void;
  /** Closes the panel */
  close: () => void;
  /** Validation problems of the step */
  issues: string[];
  /** The diagram is an editor */
  editable: boolean;
}

/** What nodeRender gets besides the step. */
export interface FlowDiagramNodeRenderInfo {
  selected: boolean;
  /** Place of the step in `path` (from 1) */
  order?: number;
  status?: FlowNodeStatus;
  /** Validation problems of the step */
  issues: string[];
}

export interface FlowDiagramProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'draggable' | 'aria-label' | 'className' | 'style' | 'children'>,
    PartProps<FlowDiagramPart> {
  /** Steps. status: done | running | error | waiting. outputs: names of several exits (e.g. yes / no branches). x / y: a fixed place instead of the automatic layout. @default [] */
  nodes?: FlowDiagramNode[];
  /** Links; fromPort picks one of the source step's outputs; count shows an amount in the middle of the line, e.g. 12 or '3 PR'. @default [] */
  edges?: FlowDiagramEdge[];
  /** Free notes on the canvas, not tied to any step. With several lines, the first one is the title. In the editor: drag to move, the bottom-right corner to resize, double-click to write (Ctrl+Enter saves). @default [] */
  notes?: FlowDiagramNote[];
  /** The steps one document went through, in order: those steps are numbered, the links between them highlighted, the rest faded */
  path?: string[];
  /** A small map of the whole diagram in the bottom-left corner; click or drag on it to move there. @default false */
  minimap?: boolean;
  /** Tinted boxes with a title and description behind some steps; they follow their steps, drag a title to move them all. A step is in one group at most. @default [] */
  groups?: FlowDiagramGroup[];
  /** Height of the diagram area. @default 360 */
  height?: number | string;
  /** Editor mode: link, add, delete, undo / redo, multi-select, copy / paste, tidy up, notes. @default false */
  editable?: boolean;
  /** Every change in the editor; after the first one every step carries its x / y. action.type says what changed (group / note: action.change) */
  onChange?: { change(data: FlowDiagramData, action: FlowDiagramAction): void }['change'];
  /** Steps offered by + (node fields without key / x / y; type becomes the key prefix). @default one "New step" */
  nodeTemplates?: FlowNodeTemplate[];
  /** Return false to refuse a new link */
  canConnect?: { check(edge: FlowDiagramEdge, data: FlowDiagramData): boolean }['check'];
  /** When a step is double-clicked, e.g. to open a Drawer that edits it */
  onNodeDoubleClick?: { handle(node: FlowDiagramNode): void }['handle'];
  /** A step's right-click menu (also a long press, Shift+F10, or the Menu key), in Dropdown's menu shape; defaultItems are the editor's own items. null: no menu for that step; false: no menus at all. @default the editor items when editable */
  nodeMenu?: FlowDiagramMenuProp<FlowDiagramNode, { node: FlowDiagramNode }>;
  /** A side panel for the selected step, e.g. a form that edits it. update(fields) changes the step; issues holds the validation problems of that step. Also works without editable as a detail panel */
  inspector?: { render(node: FlowDiagramNode, api: FlowDiagramInspectorApi): ReactNode }['render'];
  /** Width of the side panel. @default 300 */
  inspectorWidth?: number;
  /** Check the route: steps with no links, outputs that lead nowhere, unreachable steps, a route with no end. A function adds your own rules */
  validate?: boolean | { check(data: FlowDiagramData): FlowDiagramCustomIssue[] | null | undefined | false }['check'];
  /** The list of problems changed, e.g. to disable a Save button */
  onValidate?: { handle(issues: FlowDiagramIssue[]): void }['handle'];
  /** A link's right-click menu, like nodeMenu. Editor items: Edit label, Delete. onClick gets { key, edge, index }. @default the editor items when editable */
  edgeMenu?: FlowDiagramMenuProp<FlowDiagramEdge, { edge: FlowDiagramEdge; index: number }>;
  /** A step's menu was asked for; for an own popup (event is null after a long press) */
  onNodeContextMenu?: { handle(node: FlowDiagramNode, event: MouseEvent<HTMLDivElement> | null): void }['handle'];
  /** Steps can be dragged to a new place. @default true */
  draggable?: boolean;
  /** After a step was dragged to a new place */
  onNodeMove?: (key: string, position: Point) => void;
  /** When a step is clicked (not dragged) */
  onNodeClick?: { handle(node: FlowDiagramNode): void }['handle'];
  /** The highlighted step */
  selectedKey?: string;
  /** Zoom, fit and Shortcuts help buttons in the corner. @default true */
  controls?: boolean;
  /** Diagram name for screen readers (the steps are also read as a list). @default 'Steps' */
  'aria-label'?: string;
  /** Button texts */
  locale?: ComponentLocaleProp<'FlowDiagram'>;
  /** Own caption under a step (in place of its title and description), e.g. the approver and a deadline */
  nodeRender?: { render(node: FlowDiagramNode, info: FlowDiagramNodeRenderInfo): ReactNode }['render'];
  /** The steps are still loading: a spinner with a message covers the canvas. @default false */
  loading?: boolean;
  /** Shown when there are no steps (with an Add step button in the editor); false hides it. @default 'No steps yet' */
  empty?: ReactNode;
  /** The steps could not be loaded: this message (e.g. with a retry button) covers the canvas, read out as an alert */
  error?: ReactNode;
}

/** Zoom and offset of the view. */
interface FlowView {
  zoom: number;
  x: number;
  y: number;
}

/** The selection of the editor. */
type FlowSelection =
  | { type: 'node'; key: string }
  | { type: 'group'; key: string }
  | { type: 'note'; key: string }
  | { type: 'nodes'; keys: string[]; notes?: string[] }
  | { type: 'edge'; index: number }
  | null;

/** What a context menu belongs to: a step / group / note key, a link index, or a diagram point on the canvas. */
type MenuTarget = { kind: 'node' | 'group' | 'note'; key: string } | { kind: 'edge'; key: number } | { kind: 'canvas'; key: Point };

/** The open context menu, at x / y in the view. */
type OpenMenu = MenuTarget & { x: number; y: number; keyboard: boolean; id: number };

/** A press in progress: what it drags. */
type FlowDrag =
  | { type: 'box'; start: Point; origin: Point; moved: boolean }
  | { type: 'click' | 'node'; key: string; start: Point; origin?: Point; moved: boolean; additive?: boolean }
  | { type: 'pan'; start: Point; origin: Point; moved: boolean }
  | {
      type: 'group';
      key: string | null;
      start: Point;
      origins: Map<string, Point>;
      noteOrigins?: Map<string, Box>;
      last?: Map<string, Point>;
      lastNotes?: Map<string, Box>;
      moved: boolean;
    }
  | { type: 'link'; from: string; port: string | null; moved: boolean }
  | { type: 'note' | 'resize'; key: string; start: Point; origin: Box; moved: boolean };

/** A link being drawn from an output dot. */
interface Linking extends Point {
  from: string;
  port: string | null;
  over: string | undefined;
}

/** A copy with its groups and notes. */
type FlowClipboard = FlowDiagramData;

type PasteResult = NonNullable<ReturnType<typeof pasteNodes<FlowDiagramNode, FlowDiagramEdge, FlowDiagramGroup, FlowDiagramNote>>>;

/** Drops false / null / undefined entries (a typed filter(Boolean)). */
const present = <T,>(x: T | false | null | undefined): x is T => Boolean(x);

type Tone = 'idle' | 'done' | 'running' | 'error' | 'selected';
type StatusIcons = Record<'Check' | 'Clock' | 'Loader2' | 'X', IconComponent>;

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, CircleAlert, CircleCheck, CircleHelp, ClipboardPaste, Clock, Copy, Ellipsis, Group, Link, Loader2, Maximize, Minus, Pencil, Plus, Redo2, Route, Scissors, SquareDashed, StickyNote, Trash2, Undo2, Ungroup, Unlink, WandSparkles, X };

const THEME = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];
const colorVar = (c: string): string => (THEME.includes(c) ? `var(--color-${c})` : c);
const fgVar = (c: string): string => (THEME.includes(c) ? `var(--fg-${c})` : c);

// node geometry (diagram units): a square card with the label below it, inside a box of BOX_W x BOX_H
const CARD = 56;
const TOUCH = 44; // room each + after an output takes on touch
const BOX_W = 148;
const BOX_H = 96;
const CARD_X = (BOX_W - CARD) / 2;
const COL_GAP = 180;
const MIN_ZOOM = 0.3;
const NARROW = 640; // below this width a fit stops at FIT_MIN_ZOOM and the rest is reached by panning
const FIT_MIN_ZOOM = 0.6;
const NUDGE = 10; // Shift+arrow moves the selected steps this far (diagram units)
const MAX_ZOOM = 2;
const HISTORY = 50;
const LONG_PRESS = 500; // ms a finger rests on a step before its menu opens
const NONE: never[] = []; // stable default, so the prop-sync effect does not run on every render
const NOTE_W = 200;
const NOTE_H = 120;
// copied steps, shared by every diagram on the page: clip = { nodes, edges, pastes }
const shared: { clip: (FlowClipboard & { pastes: number }) | null } = { clip: null };

// icon: drawn with the diagram's icon set (I)
// the spoken name of a status comes from locale.status
const STATUS: Record<FlowNodeStatus, { badge: string; icon: (I: StatusIcons) => ReactNode }> = {
  done: { badge: 'bg-success text-white', icon: (I) => <I.Check strokeWidth={3} /> },
  running: { badge: 'bg-primary text-white', icon: (I) => <I.Loader2 className="animate-spin" strokeWidth={3} /> },
  error: { badge: 'bg-danger text-white', icon: (I) => <I.X strokeWidth={3} /> },
  waiting: { badge: 'bg-gray-400 text-white dark:bg-gray-500', icon: (I) => <I.Clock strokeWidth={3} /> },
};

const DEFAULT_LOCALE: ComponentLocale<'FlowDiagram'> = {
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  fit: 'Fit to view',
  steps: 'Steps',
  addStep: 'Add step',
  addAfter: 'Add a step after',
  undo: 'Undo',
  redo: 'Redo',
  remove: 'Delete',
  newStep: 'New step',
  duplicate: 'Duplicate',
  disconnect: 'Remove links',
  addToGroup: 'Add to group',
  newGroup: 'New group',
  removeFromGroup: 'Remove from group',
  editGroup: 'Edit title',
  groupColor: 'Color',
  ungroup: 'Ungroup',
  groupTitle: 'Group title',
  groupDescription: 'Description (optional)',
  close: 'Close',
  editLabel: 'Edit label',
  label: 'Label',
  issueCount: (n) => `${n} ${n === 1 ? 'issue' : 'issues'}`,
  noIssues: 'No issues',
  issueUnlinked: 'Not linked to any step',
  issueOpenOutput: (port) => `Output "${port}" leads nowhere`,
  issueUnreachable: 'Cannot be reached from the start',
  issueNoEnd: 'The route never ends',
  copy: 'Copy',
  cut: 'Cut',
  paste: 'Paste',
  selectAll: 'Select all',
  tidy: 'Tidy up',
  addHere: 'Add a step here',
  addNote: 'Add note',
  editNote: 'Edit note',
  notePlaceholder: 'Write a note...',
  minimap: 'Map of the diagram',
  copyItems: (n) => `Copy ${n} items`,
  duplicateItems: (n) => `Duplicate ${n} items`,
  deleteItems: (n) => `Delete ${n} items`,
  status: { done: 'Done', running: 'Running', error: 'Failed', waiting: 'Waiting' },
  leadsTo: (targets) => `leads to: ${targets}`,
  connectTo: 'Connect to',
  outgoing: 'Outgoing links',
  select: 'Select',
  noTargets: 'No other steps',
  loading: 'Loading the diagram...',
  empty: 'No steps yet',
  shortcuts: 'Shortcuts',
  moreActions: 'More actions',
  hint: 'Arrow keys move the view, plus and minus zoom, 0 fits. Shift+F10 opens the menu of a step.',
  keys: {
    pan: 'Arrow keys: move the view',
    zoom: '+ / - / 0: zoom in, zoom out, fit',
    move: 'Shift + arrow keys: move the selected step',
    menu: 'Shift+F10 or the Menu key: menu of a step (connect, links, delete)',
    undo: 'Ctrl+Z / Ctrl+Y: undo / redo',
    remove: 'Delete: delete the selection',
    copy: 'Ctrl+C / X / V / D: copy, cut, paste, duplicate; Ctrl+A: select all',
  },
  colors: { primary: 'Blue', info: 'Cyan', success: 'Green', warning: 'Yellow', danger: 'Red', secondary: 'Gray' },
};

/** Output ports of a node: its `outputs` names, or one unnamed port. */
const outputsOf = (node: FlowDiagramNode | undefined): (string | null)[] => (node?.outputs?.length ? node.outputs : [null]);

const GROUP_COLORS = ['warning', 'primary', 'info', 'success', 'danger', 'secondary'] as const;
const ISSUE_TEXT: Partial<Record<string, 'issueUnlinked' | 'issueUnreachable' | 'issueNoEnd'>> = { unlinked: 'issueUnlinked', unreachable: 'issueUnreachable', noEnd: 'issueNoEnd' };
const groupHeader = (g: FlowDiagramGroup, editing: boolean): number => (editing ? 66 : g.description ? 52 : 36);
const groupInput =
  'w-full rounded border border-line bg-surface px-1.5 py-0.5 outline-none select-text focus:border-primary dark:border-line-dark dark:bg-surface-dark';

const toolButton =
  'flex size-8 pointer-coarse:size-11 cursor-pointer items-center justify-center text-ink/65 transition-colors hover:bg-black/5 hover:text-ink disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-4';

/**
 * Diagram of steps joined by curved arrows, e.g. an approval route that branches on the amount, or
 * a process (request → order → receipt → invoice) with the state of every step. Laid out left to
 * right on its own; drag the background to pan, Ctrl + wheel or the buttons to zoom, drag a step to
 * move it. Edges that go back (loops) run below the diagram.
 *
 * With `editable` it becomes an editor: drag from a step's output dot to another step to link them,
 * use + (after an open output, or in the toolbar) to add a step from `nodeTemplates`, click a step or
 * a link and press Delete to remove it, Ctrl+Z / Ctrl+Y to undo / redo. Every change reaches
 * `onChange({ nodes, edges }, action)`; after the first edit every step carries its x / y.
 *
 * A step has a context menu (right-click, a long press on touch screens, Shift+F10 or the Menu key):
 * in the editor it offers add after, duplicate, remove links, groups and delete; `nodeMenu` adds own items.
 *
 * `groups` draw a tinted box with a title (and description) behind some steps, e.g. the part of a
 * route a department handles. The box follows its steps; dragging its header moves them all. In the
 * editor a step's menu puts it in a group, and a group's menu (or a double-click on its title)
 * edits the title, description and color.
 *
 * `inspector` renders a side panel for the selected step (e.g. a form that edits it through update),
 * `validate` marks problems (unlinked steps, open outputs, unreachable steps, no end, plus own rules)
 * and lists them in a corner badge, and in the editor a double-click on a link edits its label.
 *
 * More editor tools: Shift+click or Shift+drag on the canvas selects several steps (Ctrl+A all), which
 * then move, copy (Ctrl+C / X / V, also between diagrams), duplicate (Ctrl+D), group or delete together;
 * Tidy up lays the steps out again; `notes` are free notes on the canvas; a right-click on the canvas
 * adds a step or a note there, pastes, selects all or tidies up. For watching a process, `edge.count`
 * shows an amount on a link, `path` highlights the way one document went, and `minimap` adds a map.
 *
 * @param {{key, title, description?, icon?, color?, status?, outputs?, x?, y?}[]} nodes
 *        status: 'done' | 'running' | 'error' | 'waiting'; outputs: names of several output ports
 *        (e.g. ['yes', 'no']) shown on the right of the card; x / y: fixed position instead of the layout
 * @param {{from, to, fromPort?, label?, count?}[]} edges   fromPort: one of the source's outputs; count: amount on the link
 * @param {{key, title, description?, color?, nodes: string[]}[]} groups   boxes behind steps (color default warning)
 * @param {{key, x, y, w?, h?, text, color?}[]} notes   free notes on the canvas (first line of several is the title)
 * @param {string[]} path               step keys in the order one document went through them: those steps are
 *        numbered, the links between them highlighted, the rest faded
 * @param {boolean} minimap             small map of the whole diagram in the bottom-left corner
 * @param {number|string} height         default 360
 * @param {boolean} editable             link, add, delete, undo (see above)
 * @param {({nodes, edges, groups}, action) => void} onChange   action: { type: 'connect'|'add'|'duplicate'|'disconnect'|'delete'|'move'|'update'|'label'|'group'|'note'|'paste'|'cut'|'arrange'|'undo'|'redo', ... }
 * @param {object[]} nodeTemplates       steps offered by + : node fields without key / x / y (default: one "New step")
 * @param {(edge, {nodes, edges}) => boolean} canConnect   return false to refuse a new link
 * @param {boolean} draggable            steps can be moved by dragging (default true)
 * @param {(key, {x, y}) => void} onNodeMove   after a step was dragged to a new place
 * @param {(node) => void} onNodeClick
 * @param {(node) => void} onNodeDoubleClick   e.g. open a drawer to edit the step
 * @param {false | (node, defaultItems) => menu | items | null} nodeMenu   context menu of a step, in Dropdown's
 *        `menu` shape; defaultItems are the editor's items (empty when not editable), to spread where they fit.
 *        menu.onClick gets { key, node, ... } for own items only. null: no menu for that step; false: none at all
 * @param {(node, event) => void} onNodeContextMenu   a step's menu was asked for (own popup instead of nodeMenu)
 * @param {false | (edge, defaultItems) => menu | items | null} edgeMenu   the same for a link; onClick gets { key, edge, index }
 * @param {(node, { update, close, issues, editable }) => ReactNode} inspector   side panel for the selected step;
 *        update(fields) changes the step (typing in a row is one undo step)
 * @param {number} inspectorWidth       default 300
 * @param {boolean | ({nodes, edges, groups}) => {key?, message}[]} validate   check the route: true for the
 *        built-in rules, a function adds own issues to them
 * @param {(issues) => void} onValidate   the list of issues changed: [{ type?, key?, port?, message }]
 * @param {string} selectedKey           highlights one step
 * @param {boolean} controls             zoom / fit buttons (default true)
 * @param {object} locale
 * @param {(node, { selected, order, status, issues }) => ReactNode} nodeRender   own caption under a step (in place of
 *        its title and description); the step card, its links and every click / drag / key stay as they are
 * @param {object} classNames / styles   class / style per part: root, canvas, group, edge, label, count, node, card,
 *        caption, toolbar, issues, inspector, controls (data-slot="flow-diagram-<part>"; edge / label are SVG)
 * Defaults for every FlowDiagram can come from <ConfigProvider components={{ FlowDiagram: {...} }}>.
 */
export default function FlowDiagram(props: FlowDiagramProps) {
  const {
  nodes: nodesProp = NONE,
  edges: edgesProp = NONE,
  groups: groupsProp = NONE,
  notes: notesProp = NONE,
  path,
  minimap = false,
  height = 360,
  editable = false,
  onChange,
  nodeTemplates,
  canConnect,
  draggable = true,
  onNodeMove,
  onNodeClick,
  onNodeDoubleClick,
  nodeMenu,
  onNodeContextMenu,
  edgeMenu,
  inspector,
  inspectorWidth = 300,
  validate,
  onValidate,
  selectedKey,
  controls = true,
  locale: localeProp,
  nodeRender,
  loading = false,
  empty,
  error,
  'aria-label': ariaLabel,
  className,
  style,
  classNames,
  styles,
  ...rest // id, data-* reach the root element
  } = useComponentProps('FlowDiagram', props);
  const slot = slots('flow-diagram', { className, style, classNames, styles });
  const { Check, CircleAlert, CircleCheck, CircleHelp, ClipboardPaste, Clock, Copy, Ellipsis, Group, Link, Loader2, Maximize, Minus, Pencil, Plus, Redo2, Route, Scissors, SquareDashed, StickyNote, Trash2, Undo2, Ungroup, Unlink, WandSparkles, X } = useIcons(ICONS);
  const locale = useComponentLocale('FlowDiagram', DEFAULT_LOCALE, localeProp);
  const templates: FlowNodeTemplate[] = nodeTemplates?.length ? nodeTemplates : [{ title: locale.newStep }];
  const viewRef = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<FlowDiagramData>({ nodes: nodesProp, edges: edgesProp, groups: groupsProp, notes: notesProp });
  const [moved, setMoved] = useState<Record<string, Point>>({}); // key -> { x, y } while / after dragging (read-only mode keeps it here)
  const [view, setView] = useState<FlowView | null>(null); // { zoom, x, y }
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [sel, setSel] = useState<FlowSelection>(null); // { type: 'node' | 'group' | 'note', key } | { type: 'nodes', keys } | { type: 'edge', index }
  const selectedKeys = sel?.type === 'node' ? [sel.key] : sel?.type === 'nodes' ? sel.keys : NONE;
  const selectedNotes = sel?.type === 'note' ? [sel.key] : sel?.type === 'nodes' ? (sel.notes ?? NONE) : NONE;
  const multi = selectedKeys.length + selectedNotes.length > 1;
  /** A selection of steps `ks` and notes `ns`: one of them alone, or several. */
  const asSelection = (ks: string[], ns: string[] = []): FlowSelection =>
    ks.length + ns.length > 1 ? { type: 'nodes', keys: ks, notes: ns } : ks.length ? { type: 'node', key: ks[0] } : ns.length ? { type: 'note', key: ns[0] } : null;
  const selectKeys = (ks: string[], ns: string[] = []) => setSel(asSelection(ks, ns));
  const [box, setBox] = useState<Rect | null>(null); // selection rectangle while Shift-dragging: { x0, y0, x1, y1 }
  const [noteLive, setNoteLive] = useState<Record<string, Box>>({}); // key -> { x, y, w, h } while a note is dragged or resized
  const [editingNote, setEditingNote] = useState<string | null>(null);
  const [editingGroup, setEditingGroup] = useState<string | null>(null); // key of the group whose title is being edited
  const editingRef = useRef<string | null>(null);
  const [editingEdge, setEditingEdge] = useState<number | null>(null); // index of the link whose label is being edited
  const editingEdgeRef = useRef<number | null>(null);
  editingEdgeRef.current = editingEdge;
  editingRef.current = editingGroup;
  const [linking, setLinking] = useState<Linking | null>(null); // { from, port, x, y, over }
  const history = useRef<{ past: FlowDiagramData[]; future: FlowDiagramData[]; merge?: string | null; mergeTimer?: ReturnType<typeof setTimeout> }>({ past: [], future: [] });
  const drag = useRef<FlowDrag | null>(null);
  const [menu, setMenu] = useState<OpenMenu | null>(null); // open context menu: { key, x, y (in the view), keyboard, id }
  const menuRef = useRef<HTMLDivElement>(null);
  const lastDown = useRef(-Infinity); // time of the last press on a step: tells a right-click from Shift+F10
  const pressTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined); // long press on touch screens
  const longPressed = useRef(false);

  // new nodes / edges / groups from the parent replace the ones shown (a controlled editor passes back what it got)
  useEffect(() => {
    setData({ nodes: nodesProp, edges: edgesProp, groups: groupsProp, notes: notesProp });
    setMoved({});
  }, [nodesProp, edgesProp, groupsProp, notesProp]);
  const { nodes, edges } = data;
  const groups = data.groups ?? NONE;
  const notes = data.notes ?? NONE;
  const noteBox = (n: FlowDiagramNote): Box => noteLive[n.key] ?? { x: n.x ?? 0, y: n.y ?? 0, w: n.w ?? NOTE_W, h: n.h ?? NOTE_H };
  const pathData = path?.length ? pathInfo(edges, path) : null;

  // ---- layout ----
  const keys = nodes.map((n) => n.key);
  const { positions: layout, bends } = useMemo(() => layoutFlowWithBends(keys, edges, { colGap: COL_GAP }), [nodes, edges]); // eslint-disable-line react-hooks/exhaustive-deps -- keys follow nodes
  const selectable = editable || !!inspector;
  const placedByHand = (n: FlowDiagramNode) => !!moved[n.key] || (n.x !== undefined && n.y !== undefined);
  const posOf = (n: FlowDiagramNode): Point => moved[n.key] ?? (n.x !== undefined && n.y !== undefined ? { x: n.x, y: n.y } : layout.get(n.key) ?? { x: 0, y: 0 });
  const positions = new Map(nodes.map((n) => [n.key, posOf(n)]));
  const byKey = new Map(nodes.map((n) => [n.key, n]));
  const boxes = new Map(groups.map((g) => [g.key, groupBox(g, positions, { w: BOX_W, h: BOX_H, header: groupHeader(g, editingGroup === g.key) })]));
  const lowest = Math.max(0, ...[...positions.values()].map((p) => p.y + CARD));
  const loopCount = edges.filter((e) => positions.has(e.from) && positions.has(e.to) && positions.get(e.to)!.x - positions.get(e.from)!.x < BOX_W / 2).length;
  const hasLoop = loopCount > 0;
  const loopY = lowest + 64;
  let loops = 0; // each loop gets its own lane below the diagram, so loops and their labels do not overlap

  const portOut = (n: FlowDiagramNode, port: string | null | undefined): Point => {
    const p = positions.get(n.key)!;
    const outs = outputsOf(n);
    const i = Math.max(0, outs.indexOf(port ?? null));
    return { x: p.x + CARD_X + CARD, y: p.y + (CARD * (i + 1)) / (outs.length + 1) };
  };
  const portIn = (n: FlowDiagramNode): Point => {
    const p = positions.get(n.key)!;
    return { x: p.x + CARD_X, y: p.y + CARD / 2 };
  };

  // ---- editing: every change goes through commit (history + onChange) ----
  const commit = (next: FlowDiagramRoute, action: FlowDiagramAction, { merge: mergeKey, freeze = true }: { merge?: string; freeze?: boolean } = {}) => {
    // freeze every step where it is now, so adding / removing one does not reshuffle the others
    const merged = { groups, notes, ...next };
    const fixed: FlowDiagramData = {
      ...merged,
      nodes: freeze ? merged.nodes.map((n) => (n.x !== undefined && n.y !== undefined ? n : { ...n, ...(positions.get(n.key) ?? {}) })) : merged.nodes,
      groups: pruneGroups(merged.groups, merged.nodes.map((n) => n.key)),
    };
    const h = history.current;
    // typing in the inspector: changes to the same step without a pause are one undo step
    if (!(mergeKey && h.merge === mergeKey)) h.past = [...h.past, data].slice(-HISTORY);
    clearTimeout(h.mergeTimer);
    h.merge = mergeKey ?? null;
    if (mergeKey) h.mergeTimer = setTimeout(() => (h.merge = null), 1500);
    h.future = [];
    setData(fixed);
    setMoved({});
    setNoteLive({});
    onChange?.(fixed, action);
  };
  const undo = () => {
    const h = history.current;
    if (!h.past.length) return;
    h.merge = null;
    h.future = [data, ...h.future];
    const prev = h.past.at(-1)!;
    h.past = h.past.slice(0, -1);
    setData(prev);
    setMoved({});
    setSel(null);
    onChange?.(prev, { type: 'undo' });
  };
  const redo = () => {
    const h = history.current;
    if (!h.future.length) return;
    h.past = [...h.past, data];
    const next = h.future[0];
    h.future = h.future.slice(1);
    setData(next);
    setMoved({});
    setSel(null);
    onChange?.(next, { type: 'redo' });
  };
  const removeSelected = () => {
    if (!sel) return;
    if (sel.type === 'node') commit(removeNode(data, sel.key), { type: 'delete', node: byKey.get(sel.key) });
    else if (sel.type === 'nodes') return deleteSteps(sel.keys, sel.notes ?? []);
    else if (sel.type === 'note') return deleteNote(sel.key);
    else if (sel.type === 'group') commit({ nodes, edges, groups: groups.filter((g) => g.key !== sel.key) }, { type: 'group', change: 'ungroup', key: sel.key });
    else commit({ nodes, edges: removeEdge(edges, sel.index) }, { type: 'delete', edge: edges[sel.index] });
    setSel(null);
  };
  const deleteStep = (key: string) => {
    commit(removeNode(data, key), { type: 'delete', node: byKey.get(key) });
    setSel(null);
  };
  const duplicateStep = (key: string) => {
    const next = duplicateNode(data, key, positions, { w: BOX_W, h: BOX_H });
    if (!next) return;
    commit({ nodes: next.nodes, edges: next.edges }, { type: 'duplicate', node: next.node, source: key });
    setSel({ type: 'node', key: next.node.key });
  };
  const disconnectStep = (key: string) => {
    const next = disconnectNode(data, key);
    commit({ nodes, edges: next.edges }, { type: 'disconnect', key, edges: next.removed });
  };
  const updateNode = (key: string, fields: Partial<FlowDiagramNode>) => {
    const { key: _key, ...rest } = fields;
    commit({ nodes: nodes.map((n) => (n.key === key ? { ...n, ...rest } : n)), edges }, { type: 'update', key, fields: rest }, { merge: `update:${key}` });
  };
  const editEdgeLabel = (index: number) => {
    setSel({ type: 'edge', index });
    setEditingEdge(index);
  };
  const deleteEdge = (index: number) => {
    commit({ nodes, edges: removeEdge(edges, index) }, { type: 'delete', edge: edges[index] });
    setSel(null);
  };
  const saveLabel = (index: number, value: string) => {
    if (editingEdgeRef.current !== index) return; // already saved or cancelled
    editingEdgeRef.current = null;
    setEditingEdge(null);
    const edge = edges[index];
    const label = value.trim();
    if (!edge || label === (edge.label ?? '')) return;
    const { label: _old, ...rest } = edge;
    commit({ nodes, edges: edges.map((e, i) => (i === index ? (label ? { ...rest, label } : rest) : e)) }, { type: 'label', index, edge, label });
  };
  // ---- several items (steps and notes): delete, copy / cut / paste, duplicate ----
  const without = (ks: string[], ns: string[]) => {
    const set = new Set(ks);
    const noteSet = new Set(ns);
    return { nodes: nodes.filter((n) => !set.has(n.key)), edges: edges.filter((e) => !set.has(e.from) && !set.has(e.to)), notes: notes.filter((n) => !noteSet.has(n.key)) };
  };
  const deleteSteps = (ks: string[], ns: string[] = []) => {
    commit(without(ks, ns), { type: 'delete', nodes: nodes.filter((n) => ks.includes(n.key)), notes: notes.filter((n) => ns.includes(n.key)) });
    setSel(null);
  };
  // a copy holds the steps with their links, the groups whose steps are all in it, and the notes
  const copySteps = (ks: string[], ns: string[] = []) => {
    if (ks.length || ns.length) shared.clip = { ...copySelection(data, ks, ns, positions), pastes: 0 };
  };
  const cutSteps = (ks: string[], ns: string[] = []) => {
    if (!ks.length && !ns.length) return;
    shared.clip = { ...copySelection(data, ks, ns, positions), pastes: -1 }; // the first paste lands where they were
    commit(without(ks, ns), { type: 'cut', nodes: shared.clip.nodes, notes: shared.clip.notes });
    setSel(null);
  };
  const commitPaste = (next: PasteResult, type: 'paste' | 'duplicate') => {
    commit(
      { nodes: next.nodes, edges: next.edges, groups: next.groups, notes: next.notes },
      { type, nodes: next.added, edges: next.addedEdges, groups: next.addedGroups, notes: next.addedNotes }
    );
    selectKeys(
      next.added.map((n) => n.key),
      next.addedNotes.map((n) => n.key)
    );
  };
  const pasteSteps = (at?: Point) => {
    if (!shared.clip) return;
    shared.clip.pastes += 1;
    const next = pasteNodes(data, shared.clip, at ? { at } : { offset: 32 * shared.clip.pastes });
    if (next) commitPaste(next, 'paste');
  };
  const duplicateSteps = (ks: string[], ns: string[] = []) => {
    if (ks.length === 1 && !ns.length) return duplicateStep(ks[0]);
    const next = pasteNodes(data, copySelection(data, ks, ns, positions), { offset: 32 });
    if (next) commitPaste(next, 'duplicate');
  };
  /**
   * Lays the steps out again: without groups they go back to the automatic layout (and lose their
   * x / y); with groups that layout is tidied so every group stays together, with room for its header.
   */
  const tidyUp = () => {
    if (groups.length) {
      const placed = arrangeGroups(layout, groups, { rowGap: 120, before: (g) => groupHeader(g, false) + 8, after: 16 });
      commit({ nodes: nodes.map((n) => ({ ...n, ...placed.get(n.key) })), edges }, { type: 'arrange' });
    } else commit({ nodes: nodes.map(({ x: _x, y: _y, ...n }) => n), edges }, { type: 'arrange' }, { freeze: false });
    setView(null); // fit again once laid out
  };

  // ---- notes: every change is an action { type: 'note', change: 'add' | 'edit' | 'move' | 'resize' | 'delete', ... } ----
  const setNotes = (next: FlowDiagramNote[], action: FlowDiagramNoteChange) => commit({ nodes, edges, notes: next }, { type: 'note', ...action });
  const addNote = (at: Point) => {
    const note: FlowDiagramNote = { key: nextKey(notes.map((n) => n.key), 'note'), x: Math.round(at.x), y: Math.round(at.y), w: NOTE_W, h: NOTE_H, text: '' };
    setNotes([...notes, note], { change: 'add', note });
    setSel({ type: 'note', key: note.key });
    setEditingNote(note.key);
  };
  const editNote = (key: string, fields: FlowNoteFields, change: 'edit' | 'move' | 'resize' = 'edit') => setNotes(notes.map((n) => (n.key === key ? { ...n, ...fields } : n)), { change, key, ...fields });
  const deleteNote = (key: string) => {
    setNotes(notes.filter((n) => n.key !== key), { change: 'delete', key });
    setSel(null);
  };
  const viewCenter = (): Point => ({ x: (size.w / 2 - v.x) / v.zoom, y: (size.h / 2 - v.y) / v.zoom });

  // groups: every change is an action { type: 'group', change: 'create' | 'add' | 'remove' | 'edit' | 'ungroup', ... }
  const setGroups = (next: FlowDiagramGroup[], action: FlowDiagramGroupChange) => commit({ nodes, edges, groups: next }, { type: 'group', ...action });
  const moveToGroup = (nodeKeys: string | string[], groupKey: string | null) =>
    setGroups(([] as string[]).concat(nodeKeys).reduce((gs, k) => setNodeGroup(gs, k, groupKey), groups), { change: groupKey == null ? 'remove' : 'add', nodes: ([] as string[]).concat(nodeKeys), key: groupKey });
  const newGroupWith = (nodeKeys: string | string[]) => {
    const ks = ([] as string[]).concat(nodeKeys);
    const group: FlowDiagramGroup = { key: nextKey(groups.map((g) => g.key), 'group'), title: locale.newGroup, nodes: ks };
    setGroups([...ks.reduce((gs, k) => setNodeGroup(gs, k, null), groups), group], { change: 'create', group });
    setSel({ type: 'group', key: group.key });
    setEditingGroup(group.key);
  };
  const editGroup = (key: string, fields: { title?: string; description?: string; color?: string }) => setGroups(groups.map((g) => (g.key === key ? { ...g, ...fields } : g)), { change: 'edit', key, ...fields });
  const ungroup = (key: string) => {
    setGroups(groups.filter((g) => g.key !== key), { change: 'ungroup', key });
    setSel(null);
  };
  const saveGroupForm = (form: HTMLFormElement, g: FlowDiagramGroup) => {
    if (editingRef.current !== g.key) return; // already saved or cancelled
    editingRef.current = null;
    setEditingGroup(null);
    const title = (form.elements.namedItem('title') as HTMLInputElement).value.trim();
    const description = (form.elements.namedItem('description') as HTMLInputElement).value.trim();
    if (title !== (g.title ?? '') || description !== (g.description ?? '')) editGroup(g.key, { title, description: description || undefined });
  };
  /** Adds a step from a template, after (from, port) when given, else in the middle of the view. */
  const addStep = (template: FlowNodeTemplate, from?: string, port?: string | null, place?: Point) => {
    const { type, ...fields } = template;
    const key = nextKey(keys, type ?? 'step');
    let at: Point;
    if (place) at = { x: Math.round(place.x - BOX_W / 2), y: Math.round(place.y - CARD / 2) };
    else if (from !== undefined) {
      const p = positions.get(from)!;
      at = { x: p.x + COL_GAP, y: p.y };
    } else {
      at = { x: Math.round((size.w / 2 - v.x) / v.zoom - BOX_W / 2), y: Math.round((size.h / 2 - v.y) / v.zoom - CARD / 2) };
    }
    const node: FlowDiagramNode = { ...fields, key, ...freeSpot(positions, at, { w: BOX_W, h: BOX_H }) };
    const edge: FlowDiagramEdge | null = from !== undefined ? { from, to: key, ...(port != null ? { fromPort: port } : {}) } : null;
    commit({ nodes: [...nodes, node], edges: edge ? [...edges, edge] : edges }, { type: 'add', node, edge });
    setSel({ type: 'node', key });
  };
  const templateMenu = (from?: string, port?: string | null): DropdownMenu => ({
    items: templates.map((t, i) => ({ key: String(i), label: t.title, icon: t.icon })),
    onClick: ({ key }) => addStep(templates[Number(key)], from, port),
  });

  // ---- viewport: follow the container's size; fit once at the start ----
  useLayoutEffect(() => {
    const el = viewRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const fit = useCallback(() => {
    if (!size.w) return;
    // the places of long edges count too, so no line is cut off at the edge
    const all = new Map(positions);
    bends.forEach((pts, i) => pts.forEach((p, j) => all.set(`bend${i}-${j}`, p)));
    boxes.forEach((b, k) => {
      if (!b) return;
      all.set(`group-${k}-a`, { x: b.x, y: b.y });
      all.set(`group-${k}-b`, { x: b.x + b.w - BOX_W, y: b.y + b.h - BOX_H });
    });
    notes.forEach((n) => {
      const b = noteBox(n);
      all.set(`note-${n.key}-a`, { x: b.x, y: b.y });
      all.set(`note-${n.key}-b`, { x: b.x + b.w - BOX_W, y: b.y + b.h - BOX_H });
    });
    const extra = hasLoop ? 72 + 22 * Math.max(0, loopCount - 1) : 0;
    const bounds = boundsOf(all, BOX_W, BOX_H, extra);
    const padding = editable ? 48 : 32;
    const fitted = fitView(bounds, size.w, size.h, { minZoom: size.w < NARROW ? FIT_MIN_ZOOM : MIN_ZOOM, padding });
    // too big to fit at a readable size: start at the top-left corner instead of the middle
    if (bounds.width * fitted.zoom > size.w - padding * 2) fitted.x = padding - bounds.x * fitted.zoom;
    if (bounds.height * fitted.zoom > size.h - padding * 2) fitted.y = padding - bounds.y * fitted.zoom;
    setView(fitted);
  }, [size.w, size.h, nodes, edges, groups, notes, moved]); // eslint-disable-line react-hooks/exhaustive-deps -- positions follow these
  useEffect(() => {
    if (!view && size.w) fit();
  }, [size.w, view, fit]);
  const v = view ?? { zoom: 1, x: 0, y: 0 };
  const toDiagram = (clientX: number, clientY: number): Point => {
    const r = viewRef.current!.getBoundingClientRect();
    return { x: (clientX - r.left - v.x) / v.zoom, y: (clientY - r.top - v.y) / v.zoom };
  };

  const zoomAt = (factor: number, cx0 = size.w / 2, cy0 = size.h / 2) =>
    setView((cur) => {
      const c = cur ?? v;
      const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, c.zoom * factor));
      const k = zoom / c.zoom;
      return { zoom, x: cx0 - (cx0 - c.x) * k, y: cy0 - (cy0 - c.y) * k };
    });

  // Ctrl / ⌘ + wheel zooms at the pointer; a plain wheel keeps scrolling the page
  useEffect(() => {
    const el = viewRef.current;
    if (!el) return undefined;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.1 : 1 / 1.1, e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  });

  // ---- pointer: the background pans, a step moves, an output dot draws a new link ----
  const nodeUnder = (clientX: number, clientY: number): string | undefined => {
    const el = document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>('[data-flow-node]');
    return el && viewRef.current?.contains(el) ? el.dataset.flowNode : undefined;
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>, nodeKey?: string) => {
    if (e.button > 0) return;
    const start = { x: e.clientX, y: e.clientY };
    const additive = editable && (e.shiftKey || e.ctrlKey || e.metaKey);
    if (nodeKey === undefined && editable && e.shiftKey) {
      // Shift-drag on the canvas draws a selection rectangle
      drag.current = { type: 'box', start, origin: toDiagram(e.clientX, e.clientY), moved: false };
    } else if (nodeKey !== undefined && additive) {
      drag.current = { type: 'click', key: nodeKey, start, moved: false, additive: true };
    } else if (nodeKey !== undefined && draggable && multi && selectedKeys.includes(nodeKey)) {
      // dragging one of several selected items moves them all
      drag.current = multiDrag(start);
    } else if (nodeKey !== undefined && draggable) {
      drag.current = { type: 'node', key: nodeKey, start, origin: positions.get(nodeKey)!, moved: false };
    } else if (nodeKey === undefined) {
      drag.current = { type: 'pan', start, origin: { x: v.x, y: v.y }, moved: false };
    } else {
      drag.current = { type: 'click', key: nodeKey, start, moved: false };
    }
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  /** Drag of the whole selection: its steps and its notes. */
  const multiDrag = (start: Point): FlowDrag => ({
    type: 'group',
    key: null,
    start,
    origins: new Map(selectedKeys.map((k) => [k, positions.get(k)!])),
    noteOrigins: new Map(selectedNotes.map((k) => [k, noteBox(notes.find((n) => n.key === k)!)])),
    moved: false,
  });
  const startLink = (e: PointerEvent<HTMLSpanElement>, from: string, port: string | null) => {
    if (e.button > 0) return;
    e.stopPropagation();
    e.preventDefault();
    drag.current = { type: 'link', from, port, moved: true };
    setLinking({ from, port, ...toDiagram(e.clientX, e.clientY), over: undefined });
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    if (d.type === 'link') {
      const over = nodeUnder(e.clientX, e.clientY);
      setLinking((l) => l && { ...l, ...toDiagram(e.clientX, e.clientY), over: over !== l.from ? over : undefined });
      return;
    }
    const dx = e.clientX - d.start.x;
    const dy = e.clientY - d.start.y;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    d.moved = true;
    clearTimeout(pressTimer.current);
    if (d.type === 'pan') setView({ ...v, x: d.origin.x + dx, y: d.origin.y + dy });
    else if (d.type === 'box') setBox({ x0: d.origin.x, y0: d.origin.y, ...(({ x, y }) => ({ x1: x, y1: y }))(toDiagram(e.clientX, e.clientY)) });
    else if (d.type === 'note') setNoteLive({ [d.key]: { ...d.origin, x: Math.round(d.origin.x + dx / v.zoom), y: Math.round(d.origin.y + dy / v.zoom) } });
    else if (d.type === 'resize') setNoteLive({ [d.key]: { ...d.origin, w: Math.max(120, Math.round(d.origin.w + dx / v.zoom)), h: Math.max(56, Math.round(d.origin.h + dy / v.zoom)) } });
    else if (d.type === 'group') {
      const last = new Map([...d.origins].map(([k, o]) => [k, { x: Math.round(o.x + dx / v.zoom), y: Math.round(o.y + dy / v.zoom) }]));
      d.last = last;
      setMoved((m) => ({ ...m, ...Object.fromEntries(last) }));
      if (d.noteOrigins?.size) {
        d.lastNotes = new Map([...d.noteOrigins].map(([k, o]) => [k, { ...o, x: Math.round(o.x + dx / v.zoom), y: Math.round(o.y + dy / v.zoom) }]));
        setNoteLive(Object.fromEntries(d.lastNotes));
      }
    } else if (d.type === 'node') {
      const origin = d.origin!; // a node drag always starts at the step's place
      const next = { x: Math.round(origin.x + dx / v.zoom), y: Math.round(origin.y + dy / v.zoom) };
      setMoved((m) => ({ ...m, [d.key]: next }));
    }
  };
  const onPointerUp = () => {
    clearTimeout(pressTimer.current);
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.type === 'link') {
      const to = linking?.over;
      setLinking(null);
      if (to !== undefined) connectTo(d.from, d.port, to);
      return;
    }
    if (d.type === 'node' && d.moved) {
      const pos = moved[d.key];
      if (editable && pos) commit({ nodes: nodes.map((n) => (n.key === d.key ? { ...n, ...pos } : n)), edges }, { type: 'move', key: d.key, ...pos });
      onNodeMove?.(d.key, pos);
    }
    if ((d.type === 'node' || d.type === 'click') && !d.moved) {
      if (d.additive) setSel((cur) => toggled(cur, d.key, 'node'));
      else if (selectable) setSel({ type: 'node', key: d.key });
      onNodeClick?.(byKey.get(d.key)!);
    }
    if (d.type === 'box') {
      setBox(null);
      if (d.moved && box)
        selectKeys(
          nodesInRect(positions, box, { cardX: CARD_X, w: CARD, h: CARD }),
          boxesInRect(new Map(notes.map((n) => [n.key, noteBox(n)])), box)
        );
      else setSel(null);
    }
    if ((d.type === 'note' || d.type === 'resize') && d.moved && noteLive[d.key]) {
      const b = noteLive[d.key];
      if (d.type === 'note') editNote(d.key, { x: b.x, y: b.y }, 'move');
      else editNote(d.key, { w: b.w, h: b.h }, 'resize');
    }
    if (d.type === 'group' && d.moved && d.last) {
      const last = d.last;
      const lastNotes = d.lastNotes ?? new Map<string, Box>();
      if (editable)
        commit(
          {
            nodes: nodes.map((n) => (last.has(n.key) ? { ...n, ...last.get(n.key) } : n)),
            edges,
            notes: notes.map((n) => (lastNotes.has(n.key) ? { ...n, x: lastNotes.get(n.key)!.x, y: lastNotes.get(n.key)!.y } : n)),
          },
          { type: 'move', group: d.key, keys: [...last.keys()], notes: [...lastNotes.keys()] }
        );
      last.forEach((pos, k) => onNodeMove?.(k, pos));
    }
    if (d.type === 'pan' && !d.moved) setSel(null);
  };
  /** A new link from (from, port) to step `to`, by drag or from the step's menu; canConnect may refuse it. */
  const linkOf = (from: string, port: string | null, to: string): FlowDiagramEdge => ({ from, to, ...(port != null ? { fromPort: port } : {}) });
  const connectTo = (from: string, port: string | null, to: string) => {
    const edge = linkOf(from, port, to);
    if (canConnect && canConnect(edge, data) === false) return;
    const next = connect(edges, edge);
    if (next) commit({ nodes, edges: next }, { type: 'connect', edge });
  };
  /** Shift+arrow: the selected steps and notes move by (dx, dy); a drag without the pointer. */
  const nudge = (dx: number, dy: number) => {
    const ks = selectedKeys.filter((k) => positions.has(k));
    const ns = selectedNotes.filter((k) => notes.some((n) => n.key === k));
    if (!ks.length && !ns.length) return false;
    const last = new Map(ks.map((k) => [k, { x: positions.get(k)!.x + dx, y: positions.get(k)!.y + dy }]));
    if (editable) {
      const nodesNext = nodes.map((n) => (last.has(n.key) ? { ...n, ...last.get(n.key) } : n));
      const notesNext = notes.map((n) => (ns.includes(n.key) ? { ...n, x: (n.x ?? 0) + dx, y: (n.y ?? 0) + dy } : n));
      const action: FlowDiagramAction = ks.length === 1 && !ns.length ? { type: 'move', key: ks[0], ...last.get(ks[0])! } : { type: 'move', group: null, keys: ks, notes: ns };
      commit({ nodes: nodesNext, edges, notes: notesNext }, action, { merge: `nudge:${[...ks, ...ns].join(',')}` });
    } else if (ks.length) setMoved((m) => ({ ...m, ...Object.fromEntries(last) }));
    last.forEach((pos, k) => onNodeMove?.(k, pos));
    return true;
  };
  /** The selection `cur` with item `key` (a 'node' or a 'note') added or taken out. */
  const toggled = (cur: FlowSelection, key: string, kind: 'node' | 'note'): FlowSelection => {
    const ks = cur?.type === 'node' ? [cur.key] : cur?.type === 'nodes' ? cur.keys : [];
    const ns = cur?.type === 'note' ? [cur.key] : cur?.type === 'nodes' ? (cur.notes ?? []) : [];
    const flip = (list: string[]) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);
    return kind === 'node' ? asSelection(flip(ks), ns) : asSelection(ks, flip(ns));
  };
  const onNotePress = (e: PointerEvent<HTMLElement>, note: FlowDiagramNote, mode: 'move' | 'resize') => {
    startLongPress(e, editable ? (x, y) => openMenu({ kind: 'note', key: note.key }, x, y, false) : null);
    if (e.button > 0 || !editable) return;
    if (mode === 'move' && (e.shiftKey || e.ctrlKey || e.metaKey)) {
      setSel((cur) => toggled(cur, note.key, 'note'));
      return;
    }
    if (mode === 'move' && draggable && multi && selectedNotes.includes(note.key)) {
      drag.current = multiDrag({ x: e.clientX, y: e.clientY });
      e.currentTarget.setPointerCapture?.(e.pointerId);
      return;
    }
    setSel({ type: 'note', key: note.key });
    if (mode === 'move' && !draggable) return;
    drag.current = { type: mode === 'resize' ? 'resize' : 'note', key: note.key, start: { x: e.clientX, y: e.clientY }, origin: noteBox(note), moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onGroupPointerDown = (e: PointerEvent<HTMLDivElement>, g: FlowDiagramGroup) => {
    e.stopPropagation();
    startLongPress(e, editable ? (x, y) => openMenu({ kind: 'group', key: g.key }, x, y, false) : null);
    if (e.button > 0) return;
    if (editable) setSel({ type: 'group', key: g.key });
    if (!draggable) return;
    const origins = new Map(g.nodes.filter((k) => positions.has(k)).map((k) => [k, positions.get(k)!]));
    drag.current = { type: 'group', key: g.key, start: { x: e.clientX, y: e.clientY }, origins, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.target as Node)) return; // keys in the (portaled) context menu
    if ((e.target as Element).closest('input, textarea, select, [contenteditable], [data-flow-panel]')) return; // typing, or inside the side panel
    const mod = e.ctrlKey || e.metaKey;
    if (editable && mod && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
      return;
    }
    if (editable && mod && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      redo();
      return;
    }
    if (editable && mod) {
      const k = e.key.toLowerCase();
      const run = (
        {
          a: () => selectKeys(keys, notes.map((n) => n.key)),
          c: selectedKeys.length || selectedNotes.length ? () => copySteps(selectedKeys, selectedNotes) : null,
          x: selectedKeys.length || selectedNotes.length ? () => cutSteps(selectedKeys, selectedNotes) : null,
          v: shared.clip ? () => pasteSteps() : null,
          d: selectedKeys.length || selectedNotes.length ? () => duplicateSteps(selectedKeys, selectedNotes) : null,
        } as Partial<Record<string, (() => void) | null>>
      )[k];
      if (run) {
        e.preventDefault();
        run();
        return;
      }
    }
    if (editable && (e.key === 'Delete' || e.key === 'Backspace') && sel) {
      e.preventDefault();
      removeSelected();
      return;
    }
    if (e.key === 'Escape') {
      setHelpOpen(false);
      setSel(null);
      setBox(null);
      setLinking(null);
      drag.current = null;
      return;
    }
    const arrow = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Partial<Record<string, [number, number]>>)[e.key];
    if (arrow && e.shiftKey && draggable && nudge(arrow[0] * NUDGE, arrow[1] * NUDGE)) {
      e.preventDefault();
      return;
    }
    const step = 40;
    const move = ({ ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] } as Partial<Record<string, [number, number]>>)[e.key];
    if (move) {
      e.preventDefault();
      setView({ ...v, x: v.x + move[0], y: v.y + move[1] });
    } else if (e.key === '+' || e.key === '=') zoomAt(1.2);
    else if (e.key === '-') zoomAt(1 / 1.2);
    else if (e.key === '0') fit();
  };

  // ---- edges ----
  const edgeTone = (e: FlowDiagramEdge): Tone => {
    const a = byKey.get(e.from)?.status;
    const b = byKey.get(e.to)?.status;
    if (b === 'running' && (a === 'done' || !a)) return 'running';
    if (a === 'done' && (b === 'done' || b === 'running')) return 'done';
    if (b === 'error' && a === 'done') return 'error';
    return 'idle';
  };
  const STROKE: Record<Tone, string> = {
    idle: 'stroke-ink/55 dark:stroke-ink-dark/55',
    done: 'stroke-success dark:stroke-success-light',
    running: 'stroke-primary dark:stroke-primary-light flow-edge-running',
    error: 'stroke-danger dark:stroke-danger-light',
    selected: 'stroke-primary dark:stroke-primary-light',
  };
  const ARROW: Record<Tone, string> = {
    idle: 'fill-ink/55 dark:fill-ink-dark/55',
    done: 'fill-success dark:fill-success-light',
    running: 'fill-primary dark:fill-primary-light',
    error: 'fill-danger dark:fill-danger-light',
    selected: 'fill-primary dark:fill-primary-light',
  };
  const markerId = `flow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const hintId = `${markerId}-hint`;
  const helpId = `${markerId}-keys`;
  const [helpOpen, setHelpOpen] = useState(false);
  const linkedOut = new Set(edges.map((e) => `${e.from}\u0000${e.fromPort ?? ''}`));

  const describe = (n: FlowDiagramNode) => [n.title, n.status && STATUS[n.status] && locale.status?.[n.status]].filter(Boolean).join(', ');
  const titleOf = (k: string) => byKey.get(k)?.title || k;
  /** How a link is read out: "A → B, label". */
  const edgeName = (e: FlowDiagramEdge) => `${titleOf(e.from)} → ${titleOf(e.to)}${e.fromPort ? ` (${e.fromPort})` : ''}${e.label ? `, ${e.label}` : ''}`;
  /** "leads to: B (label), C" for the step's screen reader label. */
  const leadsTo = (n: FlowDiagramNode) => {
    const to = edges.filter((e) => e.from === n.key && byKey.has(e.to)).map((e) => `${titleOf(e.to)}${e.label ? ` (${e.label})` : ''}`);
    return to.length ? locale.leadsTo(to.join(', ')) : '';
  };
  const h = history.current;

  // ---- context menus: right-click, long press (touch), Shift+F10 / the Menu key ----
  const hasMenus = nodeMenu !== false && (!!nodeMenu || editable);
  const colorDot = (c: string) => <span aria-hidden="true" className="!size-3 shrink-0 rounded-full" style={{ background: colorVar(c) }} />;
  const defaultItems = (n: FlowDiagramNode): DropdownMenuEntry[] => {
    if (!editable) return [];
    const outs = outputsOf(n);
    const port = outs.find((o) => !linkedOut.has(`${n.key}\u0000${o ?? ''}`)) ?? outs[0];
    const add = (t: FlowNodeTemplate) => () => addStep(t, n.key, port);
    const current = groups.find((g) => g.nodes.includes(n.key));
    const others = groups.filter((g) => g !== current);
    // linking without dragging: Connect to > (output >) step
    const targets = (o: string | null, i: number): DropdownMenuEntry[] => {
      const list = nodes.filter((t) => t.key !== n.key);
      if (!list.length) return [{ key: `flow:connect:${i}:none`, label: locale.noTargets, disabled: true }];
      return list.map((t) => {
        const edge = linkOf(n.key, o, t.key);
        const exists = !connect(edges, edge);
        return {
          key: `flow:connect:${i}:${t.key}`,
          label: t.title || t.key,
          icon: exists ? <Check /> : undefined,
          disabled: exists || (!!canConnect && canConnect(edge, data) === false),
          onClick: () => connectTo(n.key, o, t.key),
        };
      });
    };
    const connectItem: DropdownMenuEntry = {
      key: 'flow:connect',
      label: locale.connectTo,
      icon: <Link />,
      children: outs.length > 1 ? outs.map((o, i) => ({ key: `flow:connect:${i}`, label: o ?? '', children: targets(o, i) })) : targets(outs[0], 0),
    };
    // the links that leave this step: select, edit the label, delete
    const out = edges.map((e, i) => [e, i] as const).filter(([e]) => e.from === n.key && byKey.has(e.to));
    const linksItem: DropdownMenuEntry | null = out.length
      ? {
          key: 'flow:links',
          label: locale.outgoing,
          icon: <Route />,
          children: out.map(([e, i]) => ({
            key: `flow:link:${i}`,
            label: `→ ${titleOf(e.to)}${e.fromPort ? ` (${e.fromPort})` : ''}${e.label ? `: ${e.label}` : ''}`,
            children: [
              { key: `flow:link:${i}:select`, label: locale.select, icon: <SquareDashed />, onClick: () => setSel({ type: 'edge', index: i }) },
              { key: `flow:link:${i}:label`, label: locale.editLabel, icon: <Pencil />, onClick: () => editEdgeLabel(i) },
              { key: `flow:link:${i}:delete`, label: locale.remove, icon: <Trash2 />, danger: true, onClick: () => deleteEdge(i) },
            ],
          })),
        }
      : null;
    return ([
      templates.length > 1
        ? { key: 'flow:add', label: locale.addAfter, icon: <Plus />, children: templates.map((t, i) => ({ key: `flow:add:${i}`, label: t.title, icon: t.icon, onClick: add(t) })) }
        : { key: 'flow:add', label: locale.addAfter, icon: <Plus />, onClick: add(templates[0]) },
      { key: 'flow:duplicate', label: locale.duplicate, icon: <Copy />, extra: 'Ctrl+D', onClick: () => duplicateStep(n.key) },
      { key: 'flow:copy', label: locale.copy, icon: <ClipboardPaste />, extra: 'Ctrl+C', onClick: () => copySteps([n.key]) },
      { key: 'flow:cut', label: locale.cut, icon: <Scissors />, extra: 'Ctrl+X', onClick: () => cutSteps([n.key]) },
      { type: 'divider' },
      connectItem,
      linksItem,
      { key: 'flow:disconnect', label: locale.disconnect, icon: <Unlink />, disabled: !edges.some((e) => e.from === n.key || e.to === n.key), onClick: () => disconnectStep(n.key) },
      { type: 'divider' },
      {
        key: 'flow:group',
        label: locale.addToGroup,
        icon: <Group />,
        children: [
          ...others.map((g) => ({ key: `flow:group:${g.key}`, label: g.title || g.key, icon: colorDot(g.color ?? 'warning'), onClick: () => moveToGroup([n.key], g.key) })),
          ...(others.length ? [{ type: 'divider' as const }] : []),
          { key: 'flow:group-new', label: locale.newGroup, icon: <Plus />, onClick: () => newGroupWith([n.key]) },
        ],
      },
      current && { key: 'flow:group-remove', label: locale.removeFromGroup, icon: <Ungroup />, onClick: () => moveToGroup([n.key], null) },
      { type: 'divider' },
      { key: 'flow:delete', label: locale.remove, icon: <Trash2 />, danger: true, extra: 'Del', onClick: () => deleteStep(n.key) },
    ] satisfies (DropdownMenuEntry | null | undefined)[]).filter(present);
  };
  /** The menu of a step in Dropdown's shape, or null. */
  /** A caller's menu (nodeMenu / edgeMenu) around the editor's items, in Dropdown's shape, or null. */
  const buildMenu = <T, X extends object>(custom: FlowDiagramMenuProp<T, X> | undefined, target: T, defaults: DropdownMenuEntry[], extra: X): DropdownMenu | null => {
    if (custom === false) return null;
    if (!custom) return defaults.length ? { items: defaults } : null;
    const own = custom(target, defaults);
    const items = Array.isArray(own) ? own : own?.items;
    if (!items?.length) return null;
    // the editor's items run their own onClick; the caller's onClick hears only its own items
    const onClick = !Array.isArray(own) && own?.onClick ? (info: DropdownMenuClickInfo) => !String(info.key).startsWith('flow:') && own.onClick?.({ ...info, ...extra }) : undefined;
    return { ...(Array.isArray(own) ? {} : own), items, onClick };
  };
  const menuOf = (n: FlowDiagramNode | undefined) => (n && hasMenus ? buildMenu(nodeMenu, n, defaultItems(n), { node: n }) : null);
  /** The editor's menu for several selected steps. */
  const multiMenuOf = (ks: string[], ns: string[]): DropdownMenu => ({
    items: ([
      { key: 'copy', label: locale.copyItems(ks.length + ns.length), icon: <ClipboardPaste />, extra: 'Ctrl+C', onClick: () => copySteps(ks, ns) },
      { key: 'duplicate', label: locale.duplicateItems(ks.length + ns.length), icon: <Copy />, extra: 'Ctrl+D', onClick: () => duplicateSteps(ks, ns) },
      { key: 'cut', label: locale.cut, icon: <Scissors />, extra: 'Ctrl+X', onClick: () => cutSteps(ks, ns) },
      { type: 'divider' },
      ks.length > 0 && {
        key: 'group',
        label: locale.addToGroup,
        icon: <Group />,
        children: [
          ...groups.map((g) => ({ key: `group:${g.key}`, label: g.title || g.key, icon: colorDot(g.color ?? 'warning'), onClick: () => moveToGroup(ks, g.key) })),
          ...(groups.length ? [{ type: 'divider' as const }] : []),
          { key: 'group-new', label: locale.newGroup, icon: <Plus />, onClick: () => newGroupWith(ks) },
        ],
      },
      ks.length > 0 && { type: 'divider' },
      { key: 'delete', label: locale.deleteItems(ks.length + ns.length), icon: <Trash2 />, danger: true, extra: 'Del', onClick: () => deleteSteps(ks, ns) },
    ] satisfies DropdownMenuEntry[]).filter(Boolean),
  });
  /** The editor's menu on the empty canvas, at diagram point `at`. */
  const canvasMenuOf = (at: Point): DropdownMenu => ({
    items: [
      templates.length > 1
        ? { key: 'add', label: locale.addHere, icon: <Plus />, children: templates.map((t, i) => ({ key: `add:${i}`, label: t.title, icon: t.icon, onClick: () => addStep(t, undefined, undefined, at) })) }
        : { key: 'add', label: locale.addHere, icon: <Plus />, onClick: () => addStep(templates[0], undefined, undefined, at) },
      { key: 'note', label: locale.addNote, icon: <StickyNote />, onClick: () => addNote({ x: at.x - NOTE_W / 2, y: at.y - 20 }) },
      { key: 'paste', label: locale.paste, icon: <ClipboardPaste />, extra: 'Ctrl+V', disabled: !shared.clip, onClick: () => pasteSteps(at) },
      { type: 'divider' },
      { key: 'all', label: locale.selectAll, icon: <SquareDashed />, extra: 'Ctrl+A', disabled: !nodes.length && !notes.length, onClick: () => selectKeys(keys, notes.map((n) => n.key)) },
      { key: 'tidy', label: locale.tidy, icon: <WandSparkles />, disabled: !nodes.length, onClick: tidyUp },
    ],
  });
  /** The editor's menu of a note. */
  const noteMenuOf = (n: FlowDiagramNote | undefined): DropdownMenu | null =>
    n && editable
      ? {
          items: [
            { key: 'edit', label: locale.editNote, icon: <Pencil />, onClick: () => setEditingNote(n.key) },
            {
              key: 'color',
              label: locale.groupColor,
              icon: colorDot(n.color ?? 'warning'),
              children: GROUP_COLORS.map((c) => ({ key: `color:${c}`, label: locale.colors?.[c] ?? c, icon: colorDot(c), onClick: () => editNote(n.key, { color: c }) })),
            },
            { type: 'divider' },
            { key: 'delete', label: locale.remove, icon: <Trash2 />, danger: true, extra: 'Del', onClick: () => deleteNote(n.key) },
          ],
        }
      : null;
  const hasEdgeMenus = edgeMenu !== false && (!!edgeMenu || editable);
  const edgeMenuOf = (index: number) => {
    const edge = edges[index];
    if (!edge || !hasEdgeMenus) return null;
    const defaults: DropdownMenuEntry[] = editable
      ? [
          { key: 'flow:label', label: locale.editLabel, icon: <Pencil />, onClick: () => editEdgeLabel(index) },
          { type: 'divider' },
          { key: 'flow:delete', label: locale.remove, icon: <Trash2 />, danger: true, extra: 'Del', onClick: () => deleteEdge(index) },
        ]
      : [];
    return buildMenu(edgeMenu, edge, defaults, { edge, index });
  };
  /** The editor's menu of a group. */
  const groupMenuOf = (g: FlowDiagramGroup | undefined): DropdownMenu | null =>
    g && editable
      ? {
          items: [
            { key: 'edit', label: locale.editGroup, icon: <Pencil />, onClick: () => setEditingGroup(g.key) },
            {
              key: 'color',
              label: locale.groupColor,
              icon: colorDot(g.color ?? 'warning'),
              children: GROUP_COLORS.map((c) => ({ key: `color:${c}`, label: locale.colors?.[c] ?? c, icon: colorDot(c), onClick: () => editGroup(g.key, { color: c }) })),
            },
            { type: 'divider' },
            { key: 'ungroup', label: locale.ungroup, icon: <Ungroup />, extra: 'Del', onClick: () => ungroup(g.key) },
          ],
        }
      : null;
  const openMenu = (target: MenuTarget, clientX: number, clientY: number, keyboard: boolean) => {
    const r = viewRef.current!.getBoundingClientRect();
    if (editable) {
      if (target.kind === 'edge') setSel({ type: 'edge', index: target.key });
      else if (multi && ((target.kind === 'node' && selectedKeys.includes(target.key)) || (target.kind === 'note' && selectedNotes.includes(target.key)))) {
        // keep the selection: the menu acts on all of it
      } else if (target.kind !== 'canvas') setSel({ type: target.kind, key: target.key });
    }
    setMenu((m) => ({ ...target, x: clientX - r.left, y: clientY - r.top, keyboard, id: (m?.id ?? 0) + 1 }));
  };
  const closeMenu = () => {
    const keyboard = menu?.keyboard;
    setMenu(null);
    if (keyboard) viewRef.current?.focus({ preventScroll: true });
  };
  /** Shared by steps and groups: opens at the cursor, or under `anchor` when it came from the keyboard. */
  const onContextMenuOf = (e: MouseEvent<Element>, target: MenuTarget, anchor: Element | null) => {
    clearTimeout(pressTimer.current);
    if (longPressed.current) {
      // the long-press timer opened it already (some touch browsers also send contextmenu)
      e.preventDefault();
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    drag.current = null; // Ctrl+click on a Mac is a menu, not a click
    // no press just before: it came from the keyboard, so open under the item and focus the first entry
    const keyboard = e.timeStamp - lastDown.current > 1500;
    if (keyboard) {
      // under the item, or in the middle of the diagram for the canvas menu
      const c = anchor?.getBoundingClientRect();
      const r = viewRef.current!.getBoundingClientRect();
      openMenu(target, c ? c.left : r.left + size.w / 2, c ? c.bottom + 4 : r.top + size.h / 2, true);
    } else openMenu(target, e.clientX, e.clientY, false);
  };
  const onStepContextMenu = (e: MouseEvent<HTMLDivElement>, n: FlowDiagramNode) => {
    const m = menuOf(n);
    if (!m && !onNodeContextMenu) return; // the browser's own menu
    if (!longPressed.current) onNodeContextMenu?.(n, e);
    if (m) onContextMenuOf(e, { kind: 'node', key: n.key }, e.currentTarget);
    else e.preventDefault();
  };
  const onCanvasContextMenu = (e: MouseEvent<HTMLDivElement>) => {
    if (!editable || (e.target as Element).closest('[data-flow-node], [data-flow-panel], button, input, textarea')) return;
    const keyboard = e.timeStamp - lastDown.current > 1500;
    onContextMenuOf(e, { kind: 'canvas', key: keyboard ? viewCenter() : toDiagram(e.clientX, e.clientY) }, null);
  };
  const onGroupContextMenu = (e: MouseEvent<HTMLDivElement>, g: FlowDiagramGroup) => {
    if (!editable || editingGroup === g.key) return;
    onContextMenuOf(e, { kind: 'group', key: g.key }, e.currentTarget.firstElementChild ?? e.currentTarget);
  };
  // focus that follows a press is not a selection of its own: the pointer handlers already chose (keeps Shift+click and multi-drag)
  const byPointer = (e: SyntheticEvent) => e.timeStamp - lastDown.current < 500;
  /** On touch screens a press held still for LONG_PRESS ms opens the menu (`open(clientX, clientY)`). */
  const startLongPress = (e: PointerEvent<Element>, open: ((clientX: number, clientY: number) => void) | null) => {
    lastDown.current = e.timeStamp;
    longPressed.current = false;
    clearTimeout(pressTimer.current);
    if (e.pointerType === 'mouse' || e.button > 0 || !open) return;
    const { clientX, clientY } = e;
    pressTimer.current = setTimeout(() => {
      longPressed.current = true;
      drag.current = null; // not a click and not a drag any more
      open(clientX, clientY);
    }, LONG_PRESS);
  };
  const stepLongPress = (n: FlowDiagramNode) =>
    hasMenus || onNodeContextMenu
      ? (x: number, y: number) => {
          onNodeContextMenu?.(n, null);
          if (menuOf(n)) openMenu({ kind: 'node', key: n.key }, x, y, false);
        }
      : null;
  useEffect(() => () => clearTimeout(pressTimer.current), []);
  // opened from the keyboard: the first item takes the focus once the menu is placed
  useEffect(() => {
    if (!menu?.keyboard) return undefined;
    const id = requestAnimationFrame(() => menuRef.current?.querySelector<HTMLElement>('[role=menuitem]:not([aria-disabled])')?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(id);
  }, [menu]);
  const openMenuItems = !menu
    ? null
    : menu.kind === 'group'
      ? groupMenuOf(groups.find((g) => g.key === menu.key))
      : menu.kind === 'edge'
        ? edgeMenuOf(menu.key)
        : menu.kind === 'canvas'
          ? canvasMenuOf(menu.key)
          : multi && (menu.kind === 'note' ? selectedNotes : selectedKeys).includes(menu.key)
            ? multiMenuOf(selectedKeys, selectedNotes)
            : menu.kind === 'note'
              ? noteMenuOf(notes.find((n) => n.key === menu.key))
              : menuOf(byKey.get(menu.key));

  // ---- validation ----
  const issues = validate
    ? [...validateFlow(data), ...((typeof validate === 'function' && validate(data)) || [])].map(
        (it: { type?: string; key?: string; port?: string; message?: string }): FlowDiagramIssue => ({
          ...it,
          // the built-in issues always have a port (openOutput) or a text key (the other types)
          message: it.message ?? (it.type === 'openOutput' ? locale.issueOpenOutput(it.port!) : locale[ISSUE_TEXT[it.type!]!]),
        })
      )
    : NONE;
  const issuesOf = new Map<string, string[]>();
  for (const it of issues) if (it.key !== undefined) issuesOf.set(it.key, [...(issuesOf.get(it.key) ?? []), it.message]);
  const issuesSig = JSON.stringify(issues.map((it) => [it.type, it.key, it.port, it.message]));
  const issuesRef = useRef(issues);
  issuesRef.current = issues;
  useEffect(() => {
    if (validate) onValidate?.(issuesRef.current);
  }, [issuesSig]); // eslint-disable-line react-hooks/exhaustive-deps -- the signature stands for the list
  /** Selects and centers the step of an issue. */
  const showIssue = (it: FlowDiagramIssue) => {
    const p = it.key !== undefined && positions.get(it.key);
    if (!p || it.key === undefined) return;
    setSel({ type: 'node', key: it.key });
    setView({ ...v, x: (size.w - (panelOpen ? inspectorWidth : 0)) / 2 - (p.x + BOX_W / 2) * v.zoom, y: size.h / 2 - (p.y + CARD / 2) * v.zoom });
    viewRef.current?.querySelector<HTMLElement>(`[data-flow-node="${CSS.escape(String(it.key))}"]`)?.focus({ preventScroll: true });
  };

  // ---- side panel of the selected step ----
  const inspected = inspector && sel?.type === 'node' ? byKey.get(sel.key) : undefined;
  const panelOpen = !!inspected;
  // the issues badge sits top right; when the editor toolbar (top left) leaves no room beside it, e.g.
  // on a phone, it moves below the toolbar instead of covering its buttons
  const toolbarRef = useRef<HTMLDivElement>(null);
  const issuesBoxRef = useRef<HTMLDivElement>(null);
  const [issuesBelow, setIssuesBelow] = useState(false);
  useLayoutEffect(() => {
    const bar = toolbarRef.current;
    const badge = issuesBoxRef.current;
    const room = size.w - (panelOpen ? inspectorWidth : 0);
    setIssuesBelow(!!bar && !!badge && size.w > 0 && bar.offsetWidth + badge.offsetWidth + 12 * 2 + 8 > room);
  }, [size.w, panelOpen, inspectorWidth, issues.length, editable, validate]);
  // a step selected under the panel slides into view
  useEffect(() => {
    const p = inspected && positions.get(inspected.key);
    if (!p || !size.w) return;
    const right = (p.x + BOX_W) * v.zoom + v.x;
    const room = size.w - inspectorWidth - 16;
    if (right > room) setView({ ...v, x: v.x - (right - room) });
  }, [inspected?.key]); // eslint-disable-line react-hooks/exhaustive-deps -- only when another step is opened
  const labelAt: Point[] = []; // label place of every link, filled while drawing them (for the label editor)
  const midAt: { x: number; y: number; tone: Tone; faded: boolean | null }[] = []; // middle of every link and its tone, for the amount pill
  // part classes once per render, not per step / link
  const groupBase = slot.cls('group', 'absolute rounded-xl border');
  const groupStyle = styles?.group;
  const edgeProps = slot('edge');
  const labelBase = slot.cls('label', 'fill-ink/75 stroke-page text-[11px] [paint-order:stroke] dark:fill-ink-dark/75 dark:stroke-page-dark');
  // a halo in the canvas color behind the text; zoomed out the text keeps at least 9px on screen
  const labelStyle = { strokeWidth: 3, strokeLinejoin: 'round' as const, ...(v.zoom < 1 ? { fontSize: Math.max(11, 9 / v.zoom) } : {}), ...slot.sty('label') };
  const countBase = slot.cls(
    'count',
    'pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border bg-surface px-1.5 text-[10px] leading-4 font-medium whitespace-nowrap tabular-nums shadow-sm dark:bg-surface-dark'
  );
  const countStyle = styles?.count;
  const nodeBase = slot.cls('node', 'absolute transition-opacity');
  const nodeStyle = styles?.node;
  const cardBase = slot.cls(
    'card',
    'relative mx-auto flex items-center justify-center rounded-xl border bg-surface shadow-sm ring-offset-2 [-webkit-touch-callout:none] ring-offset-page outline-none dark:bg-surface-dark dark:ring-offset-page-dark focus-visible:ring-2 focus-visible:ring-primary'
  );
  const cardStyle = styles?.card;
  const captionProps = slot('caption', 'mt-2 px-1 text-center leading-tight');

  return (
    <div
      {...rest}
      ref={viewRef}
      role="group"
      aria-label={ariaLabel ?? locale.steps}
      aria-describedby={cx(hintId, rest['aria-describedby']) || undefined}
      aria-busy={loading || undefined}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerDown={(e) => {
        startLongPress(e, editable ? (x, y) => openMenu({ kind: 'canvas', key: toDiagram(x, y) }, x, y, false) : null);
        onPointerDown(e);
      }}
      onContextMenu={onCanvasContextMenu}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      {...slot(
        'root',
        cx(
          // a finger on the background pans sideways and still scrolls the page; steps and notes take every touch
          'relative touch-pan-y overflow-hidden rounded-lg border border-line bg-page outline-none select-none focus-visible:ring-2 focus-visible:ring-primary/30 dark:border-line-dark dark:bg-page-dark',
          linking ? 'cursor-crosshair' : drag.current?.type === 'pan' ? 'cursor-grabbing' : 'cursor-grab'
        ),
        {
          height,
          // dotted canvas that moves and scales with the diagram
          backgroundImage: 'radial-gradient(circle, color-mix(in srgb, currentColor 16%, transparent) 1px, transparent 1.2px)',
          backgroundSize: `${20 * v.zoom}px ${20 * v.zoom}px`,
          backgroundPosition: `${v.x}px ${v.y}px`,
        }
      )}
    >
      <div {...slot('canvas', 'absolute top-0 left-0 origin-top-left', { transform: `translate(${v.x}px, ${v.y}px) scale(${v.zoom})` })}>
        {groups.map((g) => {
          const b = boxes.get(g.key);
          if (!b) return null;
          const color = g.color ?? 'warning';
          const selected = sel?.type === 'group' && sel.key === g.key;
          const editing = editingGroup === g.key;
          return (
            <div
              key={g.key}
              role="group"
              aria-label={g.title}
              onContextMenu={(e) => onGroupContextMenu(e, g)}
              data-slot="flow-diagram-group"
              className={cx(groupBase, selected && 'ring-2 ring-primary/40')}
              style={{
                left: b.x,
                top: b.y,
                width: b.w,
                height: b.h,
                background: `color-mix(in srgb, ${colorVar(color)} 7%, transparent)`,
                borderColor: `color-mix(in srgb, ${colorVar(color)} 38%, transparent)`,
                ...groupStyle,
              }}
            >
              {editing ? (
                <form
                  className="flex flex-col gap-1 px-2 pt-2"
                  onPointerDown={(e) => e.stopPropagation()}
                  onSubmit={(e) => {
                    e.preventDefault();
                    saveGroupForm(e.currentTarget, g);
                  }}
                  onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && saveGroupForm(e.currentTarget, g)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      saveGroupForm(e.currentTarget, g);
                      viewRef.current?.focus({ preventScroll: true });
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      e.stopPropagation();
                      editingRef.current = null;
                      setEditingGroup(null);
                      viewRef.current?.focus({ preventScroll: true });
                    }
                  }}
                >
                  <input name="title" defaultValue={g.title} autoFocus aria-label={locale.groupTitle} placeholder={locale.groupTitle} className={cx(groupInput, 'text-[15px] font-semibold')} />
                  <input name="description" defaultValue={g.description ?? ''} aria-label={locale.groupDescription} placeholder={locale.groupDescription} className={cx(groupInput, 'text-xs')} />
                </form>
              ) : (
                <div
                  role={editable ? 'button' : undefined}
                  tabIndex={editable ? 0 : undefined}
                  aria-label={editable ? `${locale.editGroup}: ${g.title ?? ''}` : undefined}
                  aria-haspopup={editable ? 'menu' : undefined}
                  onPointerDown={(e) => onGroupPointerDown(e, g)}
                  onDoubleClick={() => editable && setEditingGroup(g.key)}
                  onFocus={(e) => editable && !byPointer(e) && setSel({ type: 'group', key: g.key })}
                  onKeyDown={(e) => {
                    if (editable && e.key === 'Enter') {
                      e.preventDefault();
                      e.stopPropagation();
                      setEditingGroup(g.key);
                    }
                  }}
                  className={cx(
                    'touch-none rounded-t-xl px-3 pt-2 pb-1 outline-none focus-visible:ring-2 focus-visible:ring-primary',
                    draggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
                  )}
                >
                  <div className="truncate text-[15px] leading-6 font-semibold" style={{ color: fgVar(color) }}>
                    {g.title}
                  </div>
                  {g.description && <div className="truncate text-xs text-ink/65 dark:text-ink-dark/65">{g.description}</div>}
                </div>
              )}
            </div>
          );
        })}
        {notes.map((n) => (
          <FlowNote
            key={n.key}
            note={n}
            box={noteBox(n)}
            colorVar={colorVar}
            selected={selectedNotes.includes(n.key)}
            editable={editable}
            editing={editingNote === n.key}
            draggable={draggable}
            placeholder={locale.notePlaceholder}
            editLabel={locale.editNote}
            onPress={(e) => onNotePress(e, n, 'move')}
            onResizePress={(e) => onNotePress(e, n, 'resize')}
            onEdit={() => setEditingNote(n.key)}
            onSave={(text) => {
              setEditingNote(null);
              if (text !== (n.text ?? '')) editNote(n.key, { text });
              viewRef.current?.focus({ preventScroll: true });
            }}
            onCancel={() => {
              setEditingNote(null);
              viewRef.current?.focus({ preventScroll: true });
            }}
            onContextMenu={(e) => editable && editingNote !== n.key && onContextMenuOf(e, { kind: 'note', key: n.key }, e.currentTarget)}
            onFocus={(e) => editable && !byPointer(e) && setSel({ type: 'note', key: n.key })}
          />
        ))}
        <svg className="pointer-events-none absolute top-0 left-0 overflow-visible" width="1" height="1" aria-hidden="true">
          <defs>
            {Object.entries(ARROW).map(([tone, cls]) => (
              <marker key={tone} id={`${markerId}-${tone}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,1 L9,5 L0,9 z" className={cls} />
              </marker>
            ))}
          </defs>
          {edges.map((e, i) => {
            const from = byKey.get(e.from);
            const to = byKey.get(e.to);
            if (!from || !to) return null;
            const a = portOut(from, e.fromPort);
            const b = portIn(to);
            const selected = sel?.type === 'edge' && sel.index === i;
            const walked = pathData?.walked.has(i);
            const tone = selected ? 'selected' : pathData ? (walked ? 'done' : 'idle') : edgeTone(e);
            const faded = pathData && !walked && !selected;
            const forward = b.x - a.x > 24;
            const lane = forward ? loopY : loopY + 22 * loops++;
            // a long edge follows its own places through the columns it crosses (until a step is moved by hand)
            const via = forward && bends.has(i) && !placedByHand(from) && !placedByHand(to) ? bends.get(i) : null;
            const points = via ? [a, ...via.map((p) => ({ x: p.x + BOX_W / 2, y: p.y + CARD / 2 })), b] : null;
            const mid = points ? points[Math.floor(points.length / 2)] : edgeMid(a, b);
            const d = points ? throughPath(points) : edgePath(a, b, { loopY: lane });
            const center = forward ? mid : { x: (a.x + b.x) / 2, y: lane };
            midAt[i] = { ...center, tone, faded };
            labelAt[i] = { x: center.x, y: center.y - (e.count != null ? 14 : 6) };
            return (
              <g key={i} {...edgeProps}>
                <path d={d} fill="none" strokeWidth={selected ? 2.5 : walked ? 2.25 : 1.75} className={cx(STROKE[tone], faded && 'opacity-30')} markerEnd={`url(#${markerId}-${tone})`} />
                {(editable || hasEdgeMenus) && (
                  // wide invisible twin: easy to click
                  <path
                    d={d}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={14}
                    style={{ pointerEvents: 'stroke', cursor: editable ? 'pointer' : 'context-menu' }}
                    onPointerDown={(ev) => {
                      ev.stopPropagation();
                      startLongPress(ev, edgeMenuOf(i) ? (x, y) => openMenu({ kind: 'edge', key: i }, x, y, false) : null);
                      if (ev.button > 0) return;
                      if (editable) setSel({ type: 'edge', index: i });
                      viewRef.current?.focus();
                    }}
                    onDoubleClick={() => editable && setEditingEdge(i)}
                    onContextMenu={(ev) => edgeMenuOf(i) && onContextMenuOf(ev, { kind: 'edge', key: i }, ev.currentTarget)}
                  />
                )}
                {e.label && editingEdge !== i && (
                  <text x={labelAt[i].x} y={labelAt[i].y} textAnchor="middle" data-slot="flow-diagram-label" className={cx(labelBase, faded && 'opacity-40')} style={labelStyle}>
                    {e.label}
                  </text>
                )}
              </g>
            );
          })}
          {linking &&
            (() => {
              const a = portOut(byKey.get(linking.from)!, linking.port);
              const target = linking.over !== undefined ? portIn(byKey.get(linking.over)!) : { x: linking.x, y: linking.y };
              return (
                <path
                  d={target.x - a.x > 24 ? edgePath(a, target) : `M${a.x},${a.y} L${target.x},${target.y}`}
                  fill="none"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  className="stroke-primary dark:stroke-primary-light"
                />
              );
            })()}
        </svg>
        {edges.map((e, i) => {
          if (e.count == null || !midAt[i]) return null;
          const { x, y, tone, faded } = midAt[i];
          const color = ({ done: 'success', running: 'primary', error: 'danger', selected: 'primary' } as Partial<Record<Tone, string>>)[tone];
          return (
            <span
              key={`count-${i}`}
              data-slot="flow-diagram-count"
              className={cx(countBase, !color && 'border-line text-ink/65 dark:border-line-dark dark:text-ink-dark/65', faded && 'opacity-40')}
              style={{ left: x, top: y, ...(color ? { color: fgVar(color), borderColor: `color-mix(in srgb, ${colorVar(color)} 40%, transparent)` } : {}), ...countStyle }}
            >
              {typeof e.count === 'number' ? e.count.toLocaleString() : e.count}
            </span>
          );
        })}
        {box && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute rounded border border-primary bg-primary/10"
            style={{ left: Math.min(box.x0, box.x1), top: Math.min(box.y0, box.y1), width: Math.abs(box.x1 - box.x0), height: Math.abs(box.y1 - box.y0) }}
          />
        )}
        {editingEdge !== null && labelAt[editingEdge] && (
          <input
            key={editingEdge}
            autoFocus
            defaultValue={edges[editingEdge]?.label ?? ''}
            placeholder={locale.label}
            aria-label={edges[editingEdge] ? `${locale.editLabel}: ${edgeName(edges[editingEdge])}` : locale.editLabel}
            className={cx(groupInput, 'absolute text-center text-xs shadow-sm')}
            style={{ left: labelAt[editingEdge].x - 70, top: labelAt[editingEdge].y - 16, width: 140 }}
            onPointerDown={(e) => e.stopPropagation()}
            onBlur={(e) => saveLabel(editingEdge, e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                saveLabel(editingEdge, e.currentTarget.value);
                viewRef.current?.focus({ preventScroll: true });
              } else if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                editingEdgeRef.current = null;
                setEditingEdge(null);
                viewRef.current?.focus({ preventScroll: true });
              }
            }}
          />
        )}

        {nodes.map((n) => {
          const p = positions.get(n.key)!;
          const st = n.status && STATUS[n.status];
          const color = n.color ?? 'primary';
          const outs = outputsOf(n);
          const selected = selectedKey === n.key || selectedKeys.includes(n.key);
          const order = pathData?.order.get(n.key);
          const target = linking?.over === n.key;
          const interactive = onNodeClick || selectable || hasMenus || onNodeContextMenu;
          return (
            <div key={n.key} data-slot="flow-diagram-node" className={cx(nodeBase, pathData && !order && 'opacity-35')} style={{ left: p.x, top: p.y, width: BOX_W, ...nodeStyle }}>
              <div
                data-flow-node={n.key}
                role={interactive ? 'button' : 'img'}
                tabIndex={interactive ? 0 : undefined}
                aria-label={[order && `${order}.`, describe(n), leadsTo(n), ...(issuesOf.get(n.key) ?? [])].filter(Boolean).join(' ')}
                aria-pressed={interactive ? selected : undefined}
                aria-haspopup={hasMenus ? 'menu' : undefined}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  startLongPress(e, stepLongPress(n));
                  onPointerDown(e, n.key);
                }}
                onContextMenu={(e) => onStepContextMenu(e, n)}
                onDoubleClick={() => onNodeDoubleClick?.(n)}
                onKeyDown={(e) => {
                  if (interactive && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    e.stopPropagation();
                    if (selectable) setSel({ type: 'node', key: n.key });
                    onNodeClick?.(n);
                  }
                }}
                onFocus={(e) => selectable && !byPointer(e) && setSel({ type: 'node', key: n.key })}
                data-slot="flow-diagram-card"
                className={cx(
                  cardBase,
                  'touch-none',
                  target
                    ? 'border-primary ring-4 ring-primary/25'
                    : selected
                      ? cx('ring-2', issuesOf.has(n.key) ? 'border-danger ring-danger/30' : 'border-primary ring-primary/30')
                      : issuesOf.has(n.key)
                        ? 'border-danger border-dashed'
                        : n.status === 'running'
                        ? 'border-primary dark:border-primary-light'
                        : n.status === 'error'
                          ? 'border-danger'
                          : 'border-line dark:border-line-dark',
                  n.status === 'waiting' && 'opacity-60',
                  draggable ? 'cursor-grab active:cursor-grabbing' : interactive ? 'cursor-pointer' : 'cursor-default'
                )}
                style={cardStyle ? { width: CARD, height: CARD, ...cardStyle } : { width: CARD, height: CARD }}
              >
                <span
                  className="flex size-9 items-center justify-center rounded-lg [&_svg]:size-5"
                  style={{ color: fgVar(color), background: `color-mix(in srgb, ${colorVar(color)} 14%, transparent)` }}
                >
                  {n.icon ?? <span className="text-sm font-semibold">{String(n.title ?? '?').charAt(0)}</span>}
                </span>
                {issuesOf.has(n.key) && (
                  <span
                    title={issuesOf.get(n.key)!.join('\n')}
                    className="absolute -top-1.5 -left-1.5 flex size-[18px] items-center justify-center rounded-full bg-danger text-[11px] leading-none font-bold text-white ring-2 ring-page dark:ring-page-dark"
                  >
                    !
                  </span>
                )}
                {order && (
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-1.5 -left-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-none font-semibold text-white ring-2 ring-page dark:ring-page-dark"
                  >
                    {order}
                  </span>
                )}
                {st && (
                  <span aria-hidden="true" className={cx('absolute -top-1.5 -right-1.5 flex size-[18px] items-center justify-center rounded-full ring-2 ring-page dark:ring-page-dark [&_svg]:size-2.5', st.badge)}>
                    {st.icon({ Check, Clock, Loader2, X })}
                  </span>
                )}
                {/* input dot */}
                <span aria-hidden="true" className="absolute top-1/2 -left-1 size-2 -translate-y-1/2 rounded-full border border-line bg-surface dark:border-line-dark dark:bg-surface-dark" />
                {/* output dots: in the editor, drag from one to another step to link them */}
                {outs.map((name, i) => (
                  <span
                    key={name ?? i}
                    aria-hidden="true"
                    onPointerDown={editable ? (e) => startLink(e, n.key, name) : undefined}
                    className={cx(
                      'absolute -translate-y-1/2 rounded-full bg-ink/40 dark:bg-ink-dark/50',
                      editable ? '-right-1.5 size-3 cursor-crosshair hover:bg-primary hover:ring-4 hover:ring-primary/20 dark:hover:bg-primary-light' : '-right-1 size-2'
                    )}
                    style={{ top: `${((i + 1) / (outs.length + 1)) * 100}%` }}
                  >
                    {name && <span className="pointer-events-none absolute bottom-full left-3 text-[10px] leading-none whitespace-nowrap text-ink/65 dark:text-ink-dark/65">{name}</span>}
                  </span>
                ))}
              </div>
              {/* the menu of the selected step, for those who do not know right-click / Shift+F10 */}
              {hasMenus && sel?.type === 'node' && sel.key === n.key && (
                <button
                  type="button"
                  aria-label={`${locale.moreActions}: ${n.title ?? n.key}`}
                  title={locale.moreActions}
                  aria-haspopup="menu"
                  className="absolute flex size-6 cursor-pointer items-center justify-center rounded-md border border-line bg-surface text-ink/65 shadow-sm hover:border-primary hover:text-primary dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark/65 [&_svg]:size-3.5"
                  style={{ left: CARD_X - 32, top: CARD / 2 - 12 }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    onNodeContextMenu?.(n, null);
                    if (menuOf(n)) openMenu({ kind: 'node', key: n.key }, r.left, r.bottom + 4, true);
                  }}
                >
                  <Ellipsis />
                </button>
              )}
              {/* + after every output that has no link yet */}
              {editable &&
                outs.map((name, i) => {
                  if (linkedOut.has(`${n.key}\u0000${name ?? ''}`)) return null;
                  const port = (CARD * (i + 1)) / (outs.length + 1);
                  // on touch the + of several outputs stand 44 apart, each with a slanted line back to its output;
                  // three or more take turns in two columns, so they stay beside their own step
                  const staggered = outs.length > 2;
                  const touch = CARD / 2 + (i - (outs.length - 1) / 2) * (staggered ? TOUCH / 2 : TOUCH);
                  const reach = 16 + (staggered && i % 2 ? TOUCH : 0);
                  return (
                    <div
                      key={`add-${name ?? i}`}
                      className="absolute top-(--add-y) flex items-center pointer-coarse:top-(--add-touch-y)"
                      style={{ left: CARD_X + CARD + 6, '--add-y': `${port - 10}px`, '--add-touch-y': `${touch - 10}px` } as CSSProperties}
                      onPointerDown={(e) => e.stopPropagation()}
                    >
                      <span aria-hidden="true" className="h-px w-4 bg-ink/25 pointer-coarse:hidden dark:bg-ink-dark/30" />
                      <svg aria-hidden="true" width={reach} height={20} className="pointer-events-none hidden shrink-0 overflow-visible stroke-ink/25 pointer-coarse:block dark:stroke-ink-dark/30">
                        <line x1={0} y1={10 + port - touch} x2={reach} y2={10} />
                      </svg>
                      <Dropdown menu={templateMenu(n.key, name)} trigger={['click']} placement="bottomLeft">
                        <button
                          type="button"
                          aria-label={`${locale.addAfter} ${n.title}${name ? ` (${name})` : ''}`}
                          title={locale.addStep}
                          className="relative flex size-5 cursor-pointer pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-11 pointer-coarse:after:-translate-1/2 items-center justify-center rounded-md border border-line bg-surface text-ink/65 transition-colors hover:border-primary hover:text-primary dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark/65 dark:hover:text-primary-light [&_svg]:size-3"
                        >
                          <Plus strokeWidth={2.5} />
                        </button>
                      </Dropdown>
                    </div>
                  );
                })}
              <div {...captionProps}>
                {nodeRender ? (
                  nodeRender(n, { selected, order, status: n.status, issues: issuesOf.get(n.key) ?? [] })
                ) : (
                  <>
                    <div className="truncate text-[13px] font-semibold">{n.title}</div>
                    {n.description && <div className="truncate text-[11px] text-ink/65 dark:text-ink-dark/65">{n.description}</div>}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {menu && openMenuItems && (
        // the step's context menu, anchored at a zero-size point (the cursor, or under the step)
        <div className="pointer-events-none absolute size-0" style={{ left: menu.x, top: menu.y }} onPointerDown={(e) => e.stopPropagation()}>
          <Dropdown key={menu.id} open trigger={[]} menu={openMenuItems} onOpenChange={(o: boolean) => !o && closeMenu()} popupRender={(node: ReactNode) => <div ref={menuRef}>{node}</div>}>
            <span />
          </Dropdown>
        </div>
      )}

      {editable && (
        // editor toolbar: add a step, undo / redo, delete the selection
        <div
          ref={toolbarRef}
          {...slot('toolbar', 'absolute top-3 left-3 flex items-center divide-x divide-line overflow-hidden rounded-md border border-line bg-surface shadow-sm dark:divide-line-dark dark:border-line-dark dark:bg-surface-dark')}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <Dropdown menu={templateMenu()} trigger={['click']} placement="bottomLeft">
            <button type="button" className={cx(toolButton, 'w-auto pointer-coarse:w-auto gap-1.5 px-2.5 text-sm font-medium')}>
              <Plus />
              {locale.addStep}
            </button>
          </Dropdown>
          <button type="button" title={locale.undo} aria-label={locale.undo} disabled={!h.past.length} onClick={undo} className={toolButton}>
            <Undo2 />
          </button>
          <button type="button" title={locale.redo} aria-label={locale.redo} disabled={!h.future.length} onClick={redo} className={toolButton}>
            <Redo2 />
          </button>
          <button type="button" title={locale.addNote} aria-label={locale.addNote} onClick={() => addNote({ x: viewCenter().x - NOTE_W / 2, y: viewCenter().y - NOTE_H / 2 })} className={toolButton}>
            <StickyNote />
          </button>
          <button type="button" title={locale.tidy} aria-label={locale.tidy} disabled={!nodes.length} onClick={tidyUp} className={toolButton}>
            <WandSparkles />
          </button>
          <button
            type="button"
            title={locale.remove}
            aria-label={locale.remove}
            disabled={!sel}
            onClick={removeSelected}
            className={cx(toolButton, 'hover:text-danger dark:hover:text-danger-light')}
          >
            <Trash2 />
          </button>
        </div>
      )}

      {validate && (
        <div
          ref={issuesBoxRef}
          {...slot('issues', cx('absolute right-3', issuesBelow ? 'top-14' : 'top-3'), panelOpen ? { right: inspectorWidth + 12 } : undefined)}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {issues.length ? (
            <Dropdown
              trigger={['click']}
              placement="bottomRight"
              menu={
                {
                  items: issues.map((it, i) => {
                    const node = it.key !== undefined ? byKey.get(it.key) : undefined;
                    return {
                      key: String(i),
                      label: node ? `${node.title}: ${it.message}` : it.message,
                      icon: <CircleAlert />,
                      disabled: !node,
                    };
                  }),
                  onClick: ({ key }) => showIssue(issues[Number(key)]),
                } satisfies DropdownMenu
              }
            >
              <button
                type="button"
                className="flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-danger/35 bg-surface px-2.5 text-sm font-medium shadow-sm transition-colors hover:bg-danger/5 dark:bg-surface-dark [&_svg]:size-4"
                style={{ color: fgVar('danger') }}
              >
                <CircleAlert />
                {locale.issueCount(issues.length)}
              </button>
            </Dropdown>
          ) : (
            <span
              className="flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-sm shadow-sm dark:border-line-dark dark:bg-surface-dark [&_svg]:size-4"
              style={{ color: fgVar('success') }}
            >
              <CircleCheck />
              {locale.noIssues}
            </span>
          )}
        </div>
      )}

      {inspected && (
        <aside
          data-flow-panel
          aria-label={inspected.title}
          {...slot('inspector', 'absolute top-0 right-0 bottom-0 z-[2] flex max-w-full touch-auto flex-col border-l border-line bg-surface shadow-lg select-text dark:border-line-dark dark:bg-surface-dark', { width: inspectorWidth })}
          onPointerDown={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-2.5 border-b border-line px-4 py-3 dark:border-line-dark">
            <span
              className="flex size-8 shrink-0 items-center justify-center rounded-md [&_svg]:size-4"
              style={{ color: fgVar(inspected.color ?? 'primary'), background: `color-mix(in srgb, ${colorVar(inspected.color ?? 'primary')} 14%, transparent)` }}
            >
              {inspected.icon ?? <span className="text-sm font-semibold">{String(inspected.title ?? '?').charAt(0)}</span>}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">{inspected.title}</div>
              {inspected.description && <div className="truncate text-xs text-ink/65 dark:text-ink-dark/65">{inspected.description}</div>}
            </div>
            <button type="button" title={locale.close} aria-label={locale.close} onClick={() => setSel(null)} className={cx(toolButton, 'rounded-md')}>
              <X />
            </button>
          </div>
          {issuesOf.has(inspected.key) && (
            <ul className="space-y-1 border-b border-line bg-danger/5 px-4 py-2.5 text-xs dark:border-line-dark dark:bg-danger/10" style={{ color: fgVar('danger') }}>
              {issuesOf.get(inspected.key)!.map((m) => (
                <li key={m} className="flex items-start gap-1.5 [&_svg]:mt-px [&_svg]:size-3.5 [&_svg]:shrink-0">
                  <CircleAlert />
                  {m}
                </li>
              ))}
            </ul>
          )}
          <div className="flex-1 overflow-y-auto overscroll-contain p-4 [scrollbar-width:thin]">
            {inspector?.(inspected, {
              update: (fields) => updateNode(inspected.key, fields),
              close: () => setSel(null),
              issues: issuesOf.get(inspected.key) ?? [],
              editable,
            })}
          </div>
        </aside>
      )}

      {minimap && size.w > 0 && (
        <Minimap
          label={locale.minimap}
          view={v}
          size={size}
          items={[
            ...groups.map((g) => boxes.get(g.key) && { ...boxes.get(g.key)!, color: colorVar(g.color ?? 'warning') }).filter(present),
            ...notes.map((n) => ({ ...noteBox(n), color: colorVar(n.color ?? 'warning') })),
            ...nodes.map((n) => ({ x: positions.get(n.key)!.x + CARD_X, y: positions.get(n.key)!.y, w: CARD, h: CARD, color: colorVar(n.color ?? 'primary'), round: true })),
          ]}
          onCenter={(x, y) => setView({ ...v, x: size.w / 2 - x * v.zoom, y: size.h / 2 - y * v.zoom })}
        />
      )}

      {controls && (
        <div
          {...slot(
            'controls',
            'absolute right-3 bottom-3 flex flex-col divide-y divide-line overflow-hidden rounded-md border border-line bg-surface shadow-sm dark:divide-line-dark dark:border-line-dark dark:bg-surface-dark',
            panelOpen ? { right: inspectorWidth + 12 } : undefined
          )}
          onPointerDown={(e) => e.stopPropagation()}
        >

          {(
            [
              [locale.zoomIn, <Plus key="i" />, () => zoomAt(1.2)],
              [locale.zoomOut, <Minus key="o" />, () => zoomAt(1 / 1.2)],
              [locale.fit, <Maximize key="f" />, fit],
            ] satisfies [string, ReactNode, () => void][]
          ).map(([label, icon, onClick]) => (
            <button key={label} type="button" title={label} aria-label={label} onClick={onClick} className={toolButton}>
              {icon}
            </button>
          ))}
          <button
            type="button"
            title={locale.shortcuts}
            aria-label={locale.shortcuts}
            aria-expanded={helpOpen}
            aria-controls={helpOpen ? helpId : undefined}
            onClick={() => setHelpOpen((o) => !o)}
            className={toolButton}
          >
            <CircleHelp />
          </button>
        </div>
      )}
      {controls && helpOpen && (
        // the keys of the diagram; Esc or the ? button closes it
        <div
          id={helpId}
          role="region"
          aria-label={locale.shortcuts}
          className="absolute right-14 bottom-3 z-[3] max-h-[calc(100%-24px)] w-72 max-w-[calc(100%-68px)] touch-auto overflow-y-auto rounded-md border border-line bg-surface p-3 text-xs shadow-lg select-text dark:border-line-dark dark:bg-surface-dark"
          style={panelOpen ? { right: inspectorWidth + 56 } : undefined}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="mb-1.5 text-sm font-semibold">{locale.shortcuts}</div>
          <ul className="space-y-1 text-ink/75 dark:text-ink-dark/75">
            {[
              locale.keys?.pan,
              locale.keys?.zoom,
              draggable && (editable || selectable) && locale.keys?.move,
              (hasMenus || hasEdgeMenus) && locale.keys?.menu,
              editable && locale.keys?.undo,
              editable && locale.keys?.remove,
              editable && locale.keys?.copy,
            ]
              .filter(present)
              .map((t) => (
                <li key={t}>{t}</li>
              ))}
          </ul>
        </div>
      )}

      {!loading && !error && empty !== false && !nodes.length && !notes.length && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-sm text-ink/65 dark:text-ink-dark/65">
          <div>{empty ?? locale.empty}</div>
          {editable && (
            <div className="pointer-events-auto" onPointerDown={(e) => e.stopPropagation()}>
              <Dropdown menu={templateMenu()} trigger={['click']} placement="bottom">
                <button
                  type="button"
                  className="flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-line bg-surface px-3 font-medium text-ink shadow-sm hover:border-primary hover:text-primary dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark [&_svg]:size-4"
                >
                  <Plus />
                  {locale.addStep}
                </button>
              </Dropdown>
            </div>
          )}
        </div>
      )}
      {(loading || error) && (
        <div
          role={error && !loading ? 'alert' : 'status'}
          className="absolute inset-0 z-[4] flex items-center justify-center gap-2 bg-page/80 p-4 text-center text-sm dark:bg-page-dark/80 [&_svg]:size-4 [&_svg]:shrink-0"
          style={error && !loading ? { color: fgVar('danger') } : undefined}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {loading ? (
            <>
              <Loader2 className="animate-spin" />
              {locale.loading}
            </>
          ) : (
            <>
              <CircleAlert />
              <div>{error}</div>
            </>
          )}
        </div>
      )}

      <p id={hintId} className="sr-only">
        {locale.hint}
      </p>
      {/* the number of problems, read out when it changes */}
      {editable && (
        <div role="status" className="sr-only" data-flow-issues="">
          {issues.length > 0 ? locale.issueCount(issues.length) : locale.noIssues}
        </div>
      )}
      {/* the selected link, read out */}
      <div role="status" className="sr-only">
        {sel?.type === 'edge' && edges[sel.index] ? edgeName(edges[sel.index]) : ''}
      </div>

      {/* the same steps as text, for screen readers */}
      <ol className="sr-only">
        {nodes.map((n) => (
          <li key={n.key}>
            {describe(n)}
            {edges
              .filter((e) => e.from === n.key && byKey.has(e.to))
              .map((e) => ` → ${e.label ? `${e.label}: ` : ''}${titleOf(e.to)}`)
              .join('')}
          </li>
        ))}
      </ol>
    </div>
  );
}
