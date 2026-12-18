/*
 * <eui-card>: the Card component as a custom element.
 *   <eui-card title="Purchase request PR-0012" variant="outlined" tools='["collapse","reload"]'>
 *     <a slot="extra" href="/pr/12">Open</a>
 *     Office chairs, 12 pcs, for CV Beta Mandiri.
 *     <eui-button slot="actions" type="text">Approve</eui-button>
 *     <eui-button slot="actions" type="text" danger>Reject</eui-button>
 *   </eui-card>
 * Props: title (text; taken off the host so the browser shows no tooltip), variant, color, bordered,
 * size, loading, hoverable, tools (JSON array of 'collapse' | 'maximize' | 'reload' | 'close'),
 * collapsed (controlled: the card shows this value and only reports clicks), default-collapsed,
 * tool-labels (JSON, the screen reader names of the tool buttons).
 * Slots: the children are the body; slot="title" (instead of the title attribute), slot="extra" (right
 * of the header). Actions: every child with slot="actions" becomes one cell of the bottom action bar,
 * in order (write slot="actions" on each action, not on a wrapper around them).
 * Parts: root, header, title, extra, tools, body, actions, action (data-slot="card", "card-header", ...).
 * Events:
 *   `collapse`  detail { collapsed }: the collapse tool was pressed (onCollapse)
 *   `reload`    detail { waitUntil(promise) }: the reload tool was pressed (onReload). Pass a promise
 *               to waitUntil and the card shows its loading placeholder until the promise settles:
 *               card.addEventListener('reload', (e) => e.detail.waitUntil(fetchRows()))
 *   `close`     detail { event }, cancelable: preventDefault() keeps the card (onClose); otherwise the
 *               card renders nothing from then on.
 * The maximize tool fills the window like a dialog (role="dialog", focus kept inside, page scroll
 * locked); Esc or a click on the backdrop restores it.
 */
import {
  CARD_PARTS,
  cardActionsClass,
  cardBodyClass,
  cardHeaderClass,
  cardRootLook,
  cardTitleClass,
  cardToolsClass,
  cardVariant,
} from '@klaveriuzent/essential-ui-core/recipes/card.js';
import { ChevronDown, ChevronUp, Maximize, Minimize, RotateCcw, X } from '@klaveriuzent/essential-ui-core/icons.js';
import { openOverlay } from '@klaveriuzent/essential-ui-core/overlay.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { EuiElement } from './base.ts';
import type { CloseDetail, ElementProps, EventDefs, PropDefs } from './base.ts';
import { h, setAttrs, svgIcon } from './dom.ts';
import type { IconShapes } from './dom.ts';
import cardTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Card.js';

/** detail of the collapse event: the new collapsed state */
export interface CardCollapseDetail {
  collapsed: boolean;
}
/** detail of the reload event: waitUntil(promise) shows the loading state until the promise settles */
export interface CardReloadDetail {
  waitUntil(promise: PromiseLike<unknown>): void;
}

/** A tool button of the header. */
type CardTool = 'collapse' | 'maximize' | 'reload' | 'close';

/** Icon per tool: [normal, flipped] (folded / maximized). */
const TOOL_ICONS: Record<CardTool, [IconShapes, IconShapes]> = { collapse: [ChevronUp, ChevronDown], maximize: [Maximize, Minimize], reload: [RotateCcw, RotateCcw], close: [X, X] };

/**
 * Puts `kids` into `parent` in this order and takes out the elements of `all` that are not in `kids`.
 */
function arrange(parent: HTMLElement, kids: (HTMLElement | Text)[], all: (HTMLElement | Text | null | undefined)[]): void {
  for (const k of all) if (k && !kids.includes(k) && k.parentNode === parent) parent.removeChild(k);
  kids.forEach((k, i) => {
    if (parent.childNodes[i] !== k) parent.insertBefore(k, parent.childNodes[i] ?? null);
  });
}

export class EuiCard extends EuiElement {
  static override part = 'card';
  static override preset = 'Card';
  static override defaultTexts = { Card: cardTexts };
  static override events = {
    collapse: "import('./card.js').CardCollapseDetail",
    reload: "import('./card.js').CardReloadDetail",
    close: "import('./base.js').CloseDetail",
  } satisfies EventDefs;
  static override props = {
    title: { type: 'string', consume: true },
    variant: { type: 'string', tsType: "'elevated' | 'outlined' | 'borderless' | 'filled' | 'accent'" },
    color: { type: 'string', default: 'primary' },
    bordered: { type: 'boolean' },
    size: { type: 'string', default: 'default', tsType: "'default' | 'small'" },
    loading: { type: 'boolean', default: false },
    hoverable: { type: 'boolean', default: false },
    tools: { type: 'json', tsType: "Array<'collapse' | 'maximize' | 'reload' | 'close'>" },
    collapsed: { type: 'boolean' },
    defaultCollapsed: { type: 'boolean', attribute: 'default-collapsed', default: false },
    toolLabels: {
      type: 'json',
      attribute: 'tool-labels',
      tsType: '{ collapse?: string; expand?: string; maximize?: string; restore?: string; reload?: string; close?: string }',
    },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts). title is an HTMLElement member: not declared.
  declare variant: 'elevated' | 'outlined' | 'borderless' | 'filled' | 'accent' | undefined;
  declare color: string;
  declare bordered: boolean | undefined;
  declare size: 'default' | 'small';
  declare loading: boolean;
  declare hoverable: boolean;
  declare tools: Array<'collapse' | 'maximize' | 'reload' | 'close'> | undefined;
  declare collapsed: boolean | undefined;
  declare defaultCollapsed: boolean;
  declare toolLabels: { collapse?: string; expand?: string; maximize?: string; restore?: string; reload?: string; close?: string } | undefined;

  // Internal state (`declare`: set in the constructor or on the first render)
  /** collapsed state while `collapsed` is not set */
  declare _inner: boolean | undefined;
  declare _maximized: boolean;
  /** reload promises still running */
  declare _reloading: number;
  declare _closed: boolean;
  /** action nodes in order, and the internal slot name / cell of each */
  declare _actionOrder: Node[];
  declare _actionIds: WeakMap<Node, string>;
  declare _actionCells: Map<Node, HTMLElement>;
  declare _actionSeq: number;
  declare _toolButtons: Partial<Record<CardTool, HTMLButtonElement>>;
  /** ends the maximized overlay (focus trap, scroll lock, Esc) */
  declare _releaseOverlay: (() => void) | undefined;
  // made on the first render
  declare _root: HTMLDivElement | undefined;
  declare _backdrop: HTMLDivElement;
  declare _header: HTMLDivElement;
  declare _title: HTMLDivElement;
  declare _titleText: Text;
  declare _extra: HTMLDivElement;
  declare _tools: HTMLSpanElement;
  declare _body: HTMLDivElement;
  declare _skeleton: HTMLDivElement;
  declare _actionsBar: HTMLUListElement;

  constructor() {
    super();
    this._inner = undefined;
    this._maximized = false;
    this._reloading = 0;
    this._closed = false;
    this._actionOrder = [];
    this._actionIds = new WeakMap();
    this._actionCells = new Map();
    this._actionSeq = 0;
    this._toolButtons = {};
  }

  override disconnected(): void {
    this._restore();
  }

  // ---------- actions: each node with slot="actions" gets its own slot (and so its own cell)

  _isAction(node: Node): boolean {
    return node.nodeType === 1 && (node as Element).getAttribute('slot') === 'actions';
  }

  override _slotNameOf(node: Node): string {
    if (!this._isAction(node)) return super._slotNameOf(node);
    let id = this._actionIds.get(node);
    if (!id) {
      id = `actions:${++this._actionSeq}`;
      this._actionIds.set(node, id);
    }
    if (!this._actionOrder.includes(node)) this._actionOrder.push(node);
    return id;
  }

  /**
   * Keeps the order of actions a framework inserts before another action.
   */
  override insertBefore<T extends Node>(node: T, ref: Node | null): T {
    if (this._ready && !this._internal && !this._managed.has(node)) {
      const added: Node[] = node.nodeType === 11 ? [...node.childNodes] : [node];
      const at = ref ? this._actionOrder.indexOf(ref) : -1;
      if (at >= 0) {
        const actions = added.filter((n) => this._isAction(n));
        this._actionOrder = this._actionOrder.filter((n) => !actions.includes(n));
        this._actionOrder.splice(this._actionOrder.indexOf(ref as Node), 0, ...actions);
      }
      const result = super.insertBefore(node, ref && this._actionIds.has(ref) ? null : ref);
      this.requestUpdate(); // a header, extra or action bar may appear
      return result;
    }
    return super.insertBefore(node, ref);
  }

  override appendChild<T extends Node>(node: T): T {
    const result = super.appendChild(node);
    if (this._ready && !this._internal && !this._managed.has(node)) this.requestUpdate();
    return result;
  }

  override removeChild<T extends Node>(node: T): T {
    const result = super.removeChild(node);
    if (this._ready && !this._internal) this.requestUpdate();
    return result;
  }

  /** The action nodes still in the card, in order. */
  _actions(): Node[] {
    this._actionOrder = this._actionOrder.filter((n) => {
      const id = this._actionIds.get(n);
      return !!id && this.slotted(id).includes(n);
    });
    return this._actionOrder;
  }

  // ---------- state

  get _isCollapsed(): boolean {
    const own = this.prop('collapsed');
    if (own !== undefined) return own;
    return this._inner ?? !!this.prop('defaultCollapsed');
  }

  _toggleCollapse(): void {
    const next = !this._isCollapsed;
    if (this.prop('collapsed') === undefined) this._inner = next;
    this.emit('collapse', { collapsed: next } satisfies CardCollapseDetail);
    this.requestUpdate();
  }

  _toggleMaximize(): void {
    if (this._maximized) this._restore();
    else {
      this._maximized = true;
      this._render();
      this._releaseOverlay = openOverlay(() => this._root, { onEscape: () => this._restore() });
    }
  }

  _restore(): void {
    if (!this._maximized) return;
    this._maximized = false;
    const release = this._releaseOverlay;
    this._releaseOverlay = undefined;
    release?.();
    if (this.isConnected) this.requestUpdate();
  }

  _reload(): void {
    const waits: PromiseLike<unknown>[] = [];
    this.emit('reload', {
      waitUntil: (promise: PromiseLike<unknown>) => {
        if (promise && typeof promise.then === 'function') waits.push(promise);
      },
    });
    for (const w of waits) {
      this._reloading++;
      const done = () => {
        this._reloading--;
        this.requestUpdate();
      };
      Promise.resolve(w).then(done, done);
    }
    if (waits.length) this.requestUpdate();
  }

  _close(e: Event): void {
    if (!this.emit('close', { event: e } satisfies CloseDetail, { cancelable: true })) return;
    this._closed = true;
    this._restore();
    this.requestUpdate();
  }

  // ---------- rendering

  _tool(name: CardTool): HTMLButtonElement {
    let b = this._toolButtons[name];
    if (!b) {
      const handlers: Record<CardTool, (e: Event) => void> = {
        collapse: () => this._toggleCollapse(),
        maximize: () => this._toggleMaximize(),
        reload: () => this._reload(),
        close: (e) => this._close(e),
      };
      b = h('button', { attrs: { type: 'button' }, className: CARD_PARTS.toolButton, on: { click: handlers[name] } });
      this._toolButtons[name] = b;
    }
    return b;
  }

  override render(p: ElementProps<typeof EuiCard>): void {
    if (!this._root) {
      this._root = h('div');
      this._backdrop = h('div', { attrs: { 'aria-hidden': 'true' }, className: CARD_PARTS.backdrop, on: { click: () => this._restore() } });
      this._header = h('div');
      this._title = h('div');
      this._titleText = this.mark(document.createTextNode(''));
      this._extra = h('div');
      // parts placed next to slotted content are marked, so they are not taken for content
      this._tools = this.mark(h('span'));
      this._body = h('div');
      this._skeleton = this.mark(h('div', { className: CARD_PARTS.skeleton, attrs: { 'aria-busy': 'true' } }, CARD_PARTS.skeletonLines.map((line) => h('div', { className: line }))));
      this._actionsBar = h('ul');
      this.own(this._root);
      this.slotTarget('title', this._title);
      this.slotTarget('extra', this._extra);
    }
    if (this._closed) {
      this.drop(this._backdrop);
      this.drop(this._root);
      return;
    }
    this.own(this._root);
    const part = this.parts(p);
    const small = p.size === 'small';
    const labels = this.texts('Card', p.toolLabels);
    const collapsed = this._isCollapsed;
    const maximized = this._maximized;
    const open = !collapsed || maximized;
    const busy = !!p.loading || this._reloading > 0;
    const variant = cardVariant(p.variant, p.bordered);
    const filled = variant === 'filled';
    const rootUser = cx(p.classNames?.root, p.className);

    // backdrop and root
    if (maximized) this.own(this._backdrop, this._root);
    else this.drop(this._backdrop);
    const look = cardRootLook({ variant, color: p.color, hoverable: p.hoverable, maximized, rootUser });
    this.applyPart(this._root, part('root', look.className, look.style));
    setAttrs(this._root, { role: maximized ? 'dialog' : null, 'aria-modal': maximized ? 'true' : null, tabindex: maximized ? '-1' : null });

    // header: title, extra and tools
    const tools = (Array.isArray(p.tools) ? p.tools : ([] as CardTool[])).filter((t) => Object.hasOwn(TOOL_ICONS, t));
    for (const t of tools) {
      const [icon, alt] = TOOL_ICONS[t];
      const flipped = (t === 'collapse' && collapsed) || (t === 'maximize' && maximized);
      const label = t === 'collapse' ? (collapsed ? labels.expand : labels.collapse) : t === 'maximize' ? (maximized ? labels.restore : labels.maximize) : labels[t];
      const b = this._tool(t);
      const key = `${flipped}|${t === 'reload' && this._reloading > 0}`;
      if (b.dataset.state !== key) {
        b.dataset.state = key;
        b.replaceChildren(svgIcon(flipped ? alt : icon, { className: t === 'reload' && this._reloading > 0 ? CARD_PARTS.reloading : undefined }));
      }
      setAttrs(b, { 'aria-label': label, title: label });
    }
    const slottedTitle = this.hasSlotted('title');
    const hasTitle = slottedTitle || !!p.title;
    const hasExtra = this.hasSlotted('extra');
    const hasHeader = hasTitle || hasExtra || tools.length > 0;
    this._titleText.data = slottedTitle ? '' : (p.title ?? '');
    if (slottedTitle || !p.title) this._titleText.remove();
    else if (this._titleText.parentNode !== this._title) this._title.prepend(this._titleText);
    if (hasHeader) {
      this.applyPart(this._header, part('header', cardHeaderClass({ open, filled, small })));
      this.applyPart(this._title, part('title', cardTitleClass(small)));
      const showExtra = hasExtra || tools.length > 0;
      if (showExtra) {
        this.applyPart(this._extra, part('extra', CARD_PARTS.extra));
        // the tools come after the extra content
        if (!tools.length) this._tools.remove();
        else if (this._extra.lastChild !== this._tools) this._extra.append(this._tools);
        if (tools.length) {
          this.applyPart(this._tools, part('tools', cardToolsClass(hasExtra)));
          arrange(this._tools, tools.map((t) => this._tool(t)), Object.values(this._toolButtons));
        }
      }
      arrange(this._header, showExtra ? [this._title, this._extra] : [this._title], [this._extra]);
    }

    // body: the content, or the loading placeholder
    if (open) {
      this.applyPart(this._body, part('body', cardBodyClass({ small, maximized })));
      if (busy) this._body.prepend(this._skeleton);
      else this._skeleton.remove();
    }
    // the content waits out of the page while the card is folded or loading (React unmounts it)
    this.slotTarget('default', open && !busy ? this._body : null);

    // action bar: one cell per action
    const actions = this._actions();
    const showActions = open && actions.length > 0;
    for (const [node, cell] of this._actionCells) {
      if (!actions.includes(node)) {
        cell.remove();
        this._actionCells.delete(node);
      }
    }
    if (showActions) {
      this.applyPart(this._actionsBar, part('actions', cardActionsClass(filled)));
      const cells = actions.map((node) => {
        let cell = this._actionCells.get(node);
        if (!cell) {
          cell = h('li');
          this._actionCells.set(node, cell);
        }
        this.applyPart(cell, part('action', CARD_PARTS.action));
        return cell;
      });
      arrange(this._actionsBar, cells, [...this._actionCells.values()]);
    }
    for (const node of actions) {
      const id = this._actionIds.get(node) as string;
      this.slotTarget(id, showActions ? (this._actionCells.get(node) ?? null) : null);
    }

    arrange(
      this._root,
      [hasHeader ? this._header : null, open ? this._body : null, showActions ? this._actionsBar : null].filter((x): x is HTMLDivElement | HTMLUListElement => !!x),
      [this._header, this._body, this._actionsBar]
    );
  }
}

EuiCard.define('eui-card');
