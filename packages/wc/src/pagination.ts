/*
 * <eui-pagination>: the Pagination component as a custom element.
 *   <eui-pagination total="230"></eui-pagination>
 *   <eui-pagination current="3" total="230" page-size="20" show-size-changer show-quick-jumper></eui-pagination>
 *   <eui-pagination simple total="120"></eui-pagination>
 *
 * Props (same names as React): current / default-current, page-size / default-page-size, total,
 * show-size-changer (default: when total > 50), page-size-options (JSON, default [10, 20, 50, 100]),
 * show-quick-jumper, simple ("< 3 / 12 >"), variant ('outlined' | 'pills' | 'minimal'), size
 * ('default' | 'small'), align ('start' | 'center' | 'end'), hide-on-single-page, disabled, locale
 * (JSON, the Pagination texts), show-total (the item count text as a template: {from}, {to} and
 * {total} are filled in, e.g. show-total="{from}-{to} of {total} items"; show-total="true" uses the locale's
 * "1–10 of 230"). Functions, as JS properties
 * only: showTotal(total, [from, to]) -> string | Node (instead of the template), itemRender(page, type, originalElement) -> Node (replace a
 * button; type is 'page' | 'prev' | 'next' | 'jump-prev' | 'jump-next'; return originalElement to keep it).
 *
 * Events:
 *   change            { current, pageSize }: a page or page size was chosen. Cancelable: when no
 *                     listener cancels it the element moves there itself (plain HTML pages); frameworks
 *                     that bind `current` cancel it and set `current` (controlled, as in React).
 *   show-size-change  { current, pageSize }: the page size select changed (then `change` follows).
 * A new `current` / `page-size` (attribute or property) moves the pager there.
 *
 * Parts (data-slot="pagination-<part>", classNames / styles keys): root (the <nav>), total, prev,
 * next, item, item-active, jump, simple, page-of, size-changer, quick-jumper. Page buttons are
 * native buttons (Tab, Enter, Space); the current one has aria-current="page"; Enter in the
 * "Go to" / simple field jumps (leaving the field does not), a page that does not exist shows a message
 * instead. A new page is read out to screen readers ("Page 4 of 20"). When a page change disables or
 * removes the focused button (next on the last page, a ••• button), the focus moves to the current page.
 */
import { pageItems, pageJump, pageRange } from '@klaveriuzent/essential-ui-core/Pagination/pageItems.js';
import { PAGINATION_PARTS, paginationLook, paginationRootClass } from '@klaveriuzent/essential-ui-core/recipes/pagination.js';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from '@klaveriuzent/essential-ui-core/icons.js';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import paginationTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Pagination.js';
import { EuiElement } from './base.ts';
import type { ElementProps, EventDefs, PropDefs } from './base.ts';
import { h, setAttrs, setStyle, svgIcon } from './dom.ts';
import type { Child, PartProps, StyleMap } from './dom.ts';
import { setProps } from './portal.ts';
import './input.ts';
import './select.ts';

/** Kind of button passed to itemRender. */
export type PaginationItemType = 'page' | 'prev' | 'next' | 'jump-prev' | 'jump-next';
/** detail of the change / show-size-change events */
export interface PaginationChangeDetail {
  current: number;
  pageSize: number;
}
/** The Pagination texts (locale prop). */
export interface PaginationLocale {
  itemsPerPage?: string;
  pageSize?: string;
  jumpTo?: string;
  prevPage?: string;
  nextPage?: string;
  prev5?: string;
  next5?: string;
  prevText?: string;
  nextText?: string;
  pageOf?: (current: number, count: number) => string;
  /** accessible name of the <nav> */
  ariaLabel?: string;
  /** accessible name of the simple form's page field */
  pageLabel?: string;
  /** show-total="true": the item count */
  totalText?: (from: number, to: number, total: number) => string;
  /** under a page field when the typed page does not exist */
  jumpInvalid?: (count: number) => string;
}

let uid = 0;

/** The inner element events that must not look like the pager's own. */
const INNER_EVENTS = ['input', 'change', 'press-enter', 'open-change', 'search'];

export class EuiPagination extends EuiElement {
  static override part = 'pagination';
  static override preset = 'Pagination';
  static override defaultTexts = { Pagination: paginationTexts };
  static override events = {
    change: "import('./pagination.js').PaginationChangeDetail",
    'show-size-change': "import('./pagination.js').PaginationChangeDetail",
  } satisfies EventDefs;
  static override props = {
    current: { type: 'number' },
    defaultCurrent: { type: 'number', attribute: 'default-current', default: 1 },
    pageSize: { type: 'number', attribute: 'page-size' },
    defaultPageSize: { type: 'number', attribute: 'default-page-size', default: 10 },
    total: { type: 'number', default: 0 },
    showSizeChanger: { type: 'boolean', attribute: 'show-size-changer' },
    pageSizeOptions: { type: 'json', attribute: 'page-size-options', default: [10, 20, 50, 100], tsType: 'number[]' },
    showQuickJumper: { type: 'boolean', attribute: 'show-quick-jumper', default: false },
    showTotal: { type: 'json', attribute: 'show-total', tsType: 'boolean | string | ((total: number, range: [number, number]) => string | Node)' },
    simple: { type: 'boolean', default: false },
    variant: { type: 'string', default: 'outlined', tsType: "'outlined' | 'pills' | 'minimal'" },
    size: { type: 'string', default: 'default', tsType: "'default' | 'small'" },
    align: { type: 'string', default: 'end', tsType: "'start' | 'center' | 'end'" },
    hideOnSinglePage: { type: 'boolean', attribute: 'hide-on-single-page', default: false },
    disabled: { type: 'boolean', default: false },
    itemRender: { type: 'json', attribute: false, tsType: "(page: number, type: import('./pagination.js').PaginationItemType, originalElement: HTMLElement) => Node" },
    locale: { type: 'json', tsType: "import('./pagination.js').PaginationLocale" },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts)
  declare current: number | undefined;
  declare defaultCurrent: number;
  declare pageSize: number | undefined;
  declare defaultPageSize: number;
  declare total: number;
  declare showSizeChanger: boolean | undefined;
  declare pageSizeOptions: number[];
  declare showQuickJumper: boolean;
  declare showTotal: boolean | string | ((total: number, range: [number, number]) => string | Node) | undefined;
  declare simple: boolean;
  declare variant: 'outlined' | 'pills' | 'minimal';
  declare size: 'default' | 'small';
  declare align: 'start' | 'center' | 'end';
  declare hideOnSinglePage: boolean;
  declare disabled: boolean;
  declare itemRender: ((page: number, type: PaginationItemType, originalElement: HTMLElement) => Node) | undefined;
  declare locale: PaginationLocale | undefined;

  // Internal state
  /** the page and size shown; a new current / pageSize prop replaces them */
  declare _page: number | undefined;
  declare _size: number | undefined;
  declare _seenCurrent: number | undefined;
  declare _seenSize: number | undefined;
  /** what the user typed in the jumper / simple field; null = not typing */
  declare _jump: string | null;
  /** the typed page does not exist (a message shows under the field) */
  declare _jumpError: boolean;
  /** a page change started inside the pager: the focus may need a new place after the render */
  declare _refocus: boolean;
  /** the page count and current page of the last render (for the buttons' click handlers) */
  declare _view: { current: number; count: number; pageSize: number } | undefined;
  // made on the first render
  declare _nav: HTMLElement | undefined;
  /** buttons by key (prev, next, page:N, jump-prev, jump-next), reused between renders so focus stays */
  declare _buttons: Map<string, HTMLButtonElement>;
  declare _total: HTMLSpanElement;
  declare _pageOf: HTMLSpanElement;
  declare _live: HTMLSpanElement;
  declare _jumpMsg: HTMLSpanElement;
  declare _simple: HTMLSpanElement;
  declare _simpleInput: HTMLElement & { value?: unknown };
  declare _simpleCount: HTMLSpanElement;
  declare _sizer: HTMLElement;
  declare _jumper: HTMLSpanElement;
  declare _jumperText: Text;
  declare _jumperInput: HTMLElement & { value?: unknown };

  constructor() {
    super();
    this._jump = null;
    this._jumpError = false;
    this._refocus = false;
    this._buttons = new Map();
  }

  override render(p: ElementProps<typeof EuiPagination>): void {
    if (!this._nav) this._build();
    const nav = this._nav as HTMLElement;
    // a new current / pageSize from the app moves the pager there
    if (p.current !== this._seenCurrent) {
      this._seenCurrent = p.current;
      if (p.current !== undefined && Number.isFinite(p.current)) this._page = p.current;
    }
    if (p.pageSize !== this._seenSize) {
      this._seenSize = p.pageSize;
      if (p.pageSize !== undefined && p.pageSize > 0) this._size = p.pageSize;
    }
    this._page ??= p.defaultCurrent ?? 1;
    this._size ??= p.defaultPageSize > 0 ? p.defaultPageSize : 10;
    const pageSize = this._size;
    const total = Math.max(0, Number(p.total) || 0);
    const count = Math.max(1, Math.ceil(total / pageSize));
    const current = Math.min(Math.max(1, Math.trunc(this._page)), count);
    this._view = { current, count, pageSize };

    if (p.hideOnSinglePage && count <= 1) {
      this.drop(nav);
      return;
    }
    this.own(nav);

    const t = this.texts('Pagination', p.locale as Record<string, unknown> | undefined);
    const part = this.parts(p);
    const disabled = !!p.disabled;
    const small = p.size === 'small';
    const look = paginationLook({ size: p.size, variant: p.variant, simple: p.simple });
    this.applyPart(nav, part('root', paginationRootClass({ align: p.align, disabled })));
    setAttrs(nav, { 'aria-label': t.ariaLabel });
    const render = (page: number, type: PaginationItemType, el: HTMLElement): Node => (typeof p.itemRender === 'function' ? (p.itemRender(page, type, el) ?? el) : el);
    const kids: Node[] = [];

    const showTotal = p.showTotal as unknown;
    if (showTotal !== undefined && showTotal !== null && showTotal !== '' && showTotal !== false && showTotal !== 'false') {
      const [from, to] = pageRange(current, pageSize, total);
      const fill: Record<string, number> = { from, to, total };
      const shown =
        typeof p.showTotal === 'function'
          ? p.showTotal(total, [from, to])
          : showTotal === true || showTotal === 'true'
            ? typeof t.totalText === 'function'
              ? t.totalText(from, to, total)
              : `${from}–${to} / ${total}`
            : String(showTotal).replace(/\{(from|to|total)\}/g, (_, k: string) => String(fill[k]));
      this._total.replaceChildren(...(shown === null || shown === undefined ? [] : [shown]));
      this.applyPart(this._total, part('total', PAGINATION_PARTS.total));
      kids.push(this._total);
    }

    const arrow = (shape: typeof ChevronLeft) => svgIcon(shape, { className: PAGINATION_PARTS.arrow });
    const prev = this._button('prev', part('prev', look.prev), t.prevPage, disabled || current <= 1, look.minimal ? [arrow(ChevronLeft), t.prevText] : [arrow(ChevronLeft)], look.minimal ? 'minimal' : 'plain');
    const next = this._button('next', part('next', look.next), t.nextPage, disabled || current >= count, look.minimal ? [t.nextText, arrow(ChevronRight)] : [arrow(ChevronRight)], look.minimal ? 'minimal' : 'plain');
    const used = new Set(['prev', 'next']);
    kids.push(render(current - 1, 'prev', prev));
    const pageOf = typeof t.pageOf === 'function' ? t.pageOf(current, count) : `${current} / ${count}`;
    if (!look.minimal) {
      // "Page 4 of 20" read out when the page changes (the minimal variant shows it instead)
      if (this._live.textContent !== pageOf) this._live.textContent = pageOf;
      kids.push(this._live);
    }
    // the message is written only while it applies, so the alert is read out when it appears
    const message = !this._jumpError ? '' : typeof t.jumpInvalid === 'function' ? t.jumpInvalid(count) : `1–${count}`;
    if (this._jumpMsg.textContent !== message) this._jumpMsg.textContent = message;
    this._jumpMsg.hidden = !this._jumpError;
    const fieldState = { status: this._jumpError ? 'error' : undefined, describedby: this._jumpError ? this._jumpMsg.id : undefined };

    if (look.minimal) {
      if (this._pageOf.textContent !== pageOf) this._pageOf.textContent = pageOf;
      this.applyPart(this._pageOf, part('page-of', PAGINATION_PARTS.pageOf));
      setAttrs(this._pageOf, { 'aria-live': 'polite' });
      kids.push(this._pageOf);
    } else if (p.simple) {
      this.applyPart(this._simple, part('simple', PAGINATION_PARTS.simple));
      setProps(this._simpleInput, { size: small ? 'small' : 'middle', disabled, label: t.pageLabel, ...fieldState });
      if (this._jumpMsg.parentNode !== this._simple) this._simple.append(this._jumpMsg);
      const value = this._jump ?? String(current);
      if (this._simpleInput.value !== value) this._simpleInput.value = value;
      this._simpleCount.textContent = String(count);
      kids.push(this._simple);
    } else {
      const active = part('item', look.active);
      if (p.classNames?.['item-active']) active.className = tw(active.className ?? '', p.classNames['item-active']);
      if (p.styles?.['item-active']) active.style = { ...active.style, ...p.styles['item-active'] };
      const item = part('item', look.button);
      for (const it of pageItems(current, count)) {
        if (typeof it === 'number') {
          const key = `page:${it}`;
          const b = this._button(key, it === current ? active : item, null, disabled, [String(it)], 'page');
          setAttrs(b, { 'aria-current': it === current ? 'page' : null });
          used.add(key);
          kids.push(render(it, 'page', b));
        } else {
          const back = it === 'prev-more';
          const key = back ? 'jump-prev' : 'jump-next';
          const label = back ? t.prev5 : t.next5;
          const jp = part('jump', look.button);
          const b = this._button(key, { ...jp, className: cx('group/jump', jp.className) }, label, disabled, [h('span', { className: PAGINATION_PARTS.jumpDots, text: '•••' }), svgIcon(back ? ChevronsLeft : ChevronsRight, { className: PAGINATION_PARTS.jumpIcon })], 'jump');
          setAttrs(b, { title: label });
          used.add(key);
          kids.push(render(Math.min(Math.max(1, current + (back ? -5 : 5)), count), key, b));
        }
      }
    }
    kids.push(render(current + 1, 'next', next));
    for (const key of [...this._buttons.keys()]) if (!used.has(key)) this._buttons.delete(key);

    if (!p.simple && (p.showSizeChanger ?? total > 50)) {
      const sizes = [...new Set([...(Array.isArray(p.pageSizeOptions) ? p.pageSizeOptions : [10, 20, 50, 100]).map(Number), pageSize])].filter((n) => n > 0).sort((a, b) => a - b);
      setProps(this._sizer, {
        size: small ? 'small' : 'middle',
        disabled,
        label: t.pageSize,
        value: pageSize,
        options: sizes.map((s) => ({ label: `${s} ${t.itemsPerPage}`, value: s })),
      });
      setAttrs(this._sizer, { class: part.cls('size-changer', PAGINATION_PARTS.sizeChanger) || null });
      setStyle(this._sizer, part.sty('size-changer') as StyleMap | undefined);
      kids.push(this._sizer);
    }

    if (!p.simple && p.showQuickJumper) {
      this.applyPart(this._jumper, part('quick-jumper', PAGINATION_PARTS.quickJumper));
      if (this._jumperText.data !== t.jumpTo) this._jumperText.data = t.jumpTo;
      setProps(this._jumperInput, { size: small ? 'small' : 'middle', disabled, label: t.jumpTo, ...fieldState });
      if (this._jumpMsg.parentNode !== this._jumper) this._jumper.append(this._jumpMsg);
      const value = this._jump ?? '';
      if (this._jumperInput.value !== value) this._jumperInput.value = value;
      kids.push(this._jumper);
    }

    // in this order; anything else (an earlier itemRender result) goes
    kids.forEach((k, i) => {
      if (nav.childNodes[i] !== k) nav.insertBefore(k, nav.childNodes[i] ?? null);
    });
    while (nav.childNodes.length > kids.length) nav.lastChild?.remove();
    this._moveFocus(nav);
  }

  /**
   * After a page change from the pager: a focused button that is now disabled or gone would drop the focus to
   * the page, so it moves to the current page's button (simple / minimal: the arrow that still works).
   */
  _moveFocus(nav: HTMLElement): void {
    if (!this._refocus) return;
    this._refocus = false;
    const active = document.activeElement as HTMLElement | null;
    if (active && active !== document.body && !(nav.contains(active) && (active as HTMLButtonElement).disabled)) return;
    const target =
      nav.querySelector<HTMLElement>('[aria-current="page"]') ??
      nav.querySelector<HTMLElement>('[data-slot="pagination-next"]:not(:disabled), [data-slot="pagination-prev"]:not(:disabled)') ??
      nav.querySelector<HTMLElement>('button:not(:disabled)');
    target?.focus();
  }

  _build(): void {
    this._nav = h('nav');
    this._total = h('span');
    this._pageOf = h('span');
    this._live = h('span', { className: PAGINATION_PARTS.live, attrs: { 'aria-live': 'polite', 'aria-atomic': 'true' } });
    this._jumpMsg = h('span', { className: PAGINATION_PARTS.jumpError, attrs: { id: `eui-pagination-error-${++uid}`, role: 'alert' } });
    this._jumpMsg.hidden = true;
    const field = (className: string) => {
      const input = h('eui-input', {
        className,
        on: {
          input: (e) => {
            const value = String((e as CustomEvent<{ value?: unknown }>).detail?.value ?? '');
            const digits = value.replace(/\D/g, '');
            this._jump = digits;
            if (digits !== value) (input as HTMLElement & { value?: unknown }).value = digits;
            if (this._jumpError) {
              this._jumpError = false;
              this.requestUpdate();
            }
          },
          // Enter jumps; leaving the field (change) does not move the page
          'press-enter': () => this._jumpTo(),
        },
      }) as HTMLElement & { value?: unknown };
      for (const name of INNER_EVENTS) input.addEventListener(name, (e) => e.stopPropagation());
      return input;
    };
    this._simpleInput = field('w-12 text-center');
    this._simpleCount = h('span');
    this._simple = h('span', {}, [this._simpleInput, h('span', { className: 'text-ink/65 dark:text-ink-dark/65', text: '/' }), this._simpleCount]);
    this._jumperInput = field('w-14');
    this._jumperText = document.createTextNode('');
    this._jumper = h('span', {}, [this._jumperText, this._jumperInput]);
    this._sizer = h('eui-select', {
      on: {
        change: (e) => {
          const size = Number((e as CustomEvent<{ value?: unknown }>).detail?.value);
          if (size > 0) this._changeSize(size);
        },
      },
    });
    for (const name of INNER_EVENTS) this._sizer.addEventListener(name, (e) => e.stopPropagation());
    for (const n of [this._nav, this._total, this._pageOf, this._simple, this._jumper, this._sizer]) this.mark(n);
  }

  /** A button reused by key; `kind` keeps buttons of another layout from being reused. */
  _button(key: string, look: PartProps, label: string | null, off: boolean, kids: Child[], kind: string): HTMLButtonElement {
    const id = `${key}|${kind}|${kids.map((k) => (typeof k === 'string' ? k : '')).join('')}`;
    let b = this._buttons.get(key);
    if (!b || (b as HTMLButtonElement & { _euiId?: string })._euiId !== id) {
      b = h('button', { attrs: { type: 'button' }, on: { click: () => this._activate(key) } }, kids);
      (b as HTMLButtonElement & { _euiId?: string })._euiId = id;
      this.mark(b);
      this._buttons.set(key, b);
    }
    this.applyPart(b, look);
    setAttrs(b, { type: 'button', 'aria-label': label, disabled: off });
    return b;
  }

  _activate(key: string): void {
    const v = this._view;
    if (!v) return;
    if (key === 'prev') this._go(v.current - 1);
    else if (key === 'next') this._go(v.current + 1);
    else if (key === 'jump-prev') this._go(v.current - 5);
    else if (key === 'jump-next') this._go(v.current + 5);
    else if (key.startsWith('page:')) this._go(Number(key.slice(5)));
  }

  _jumpTo(): void {
    const n = pageJump(this._jump, this._view?.count ?? 1);
    this._jumpError = n === 'invalid';
    if (n !== 'invalid') this._jump = null;
    if (typeof n === 'number') this._go(n);
    this.requestUpdate();
  }

  _changeSize(size: number): void {
    const v = this._view;
    if (!v || size === v.pageSize) return;
    this.emit('show-size-change', { current: v.current, pageSize: size } satisfies PaginationChangeDetail);
    this._go(v.current, size);
  }

  /** Moves to `page` (and `size`): fires change; takes it itself unless a listener cancelled it. */
  _go(page: number, size?: number): void {
    const v = this._view;
    if (!v || this.prop('disabled')) return;
    const pageSize = size ?? v.pageSize;
    const total = Math.max(0, Number(this.prop('total')) || 0);
    const count = Math.max(1, Math.ceil(total / pageSize));
    const next = Math.min(Math.max(1, page), count);
    if (next === v.current && pageSize === v.pageSize) return;
    if (this._nav?.contains(document.activeElement)) this._refocus = true;
    this._jump = null;
    this._jumpError = false;
    if (!this.emit('change', { current: next, pageSize } satisfies PaginationChangeDetail, { cancelable: true })) {
      this.requestUpdate();
      return;
    }
    this._page = next;
    this._size = pageSize;
    this.requestUpdate();
  }
}

EuiPagination.define('eui-pagination');
