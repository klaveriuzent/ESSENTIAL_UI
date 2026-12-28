/*
 * The engine behind the message and notification functions (no element of its own): one live region
 * in <body>, toasts by key (a key that is shown again updates it in place), an auto-close timer that
 * can pause (pointer over it, focus inside it), the leave animation, maxCount, and the handle that
 * closes the toast and resolves (true) once it is gone.
 *
 * The first toasts wait a moment after the live region is created (in order), so screen readers
 * already know the (empty) region when the text arrives and announce it.
 */
import { h } from './dom.ts';

/** Key of a toast: given by the caller (to update or close it later) or made up. */
export type ToastKey = string | number;

/** What the open functions return: call it to close the toast; await it to know when it closed (true). */
export type ToastHandle = (() => void) & PromiseLike<boolean>;

/** What every toast config carries. */
export interface ToastConfig {
  key?: ToastKey;
  /** seconds before it closes; 0 = stays open */
  duration?: number;
  onClick?: (e: MouseEvent) => void;
  /** called after it closed */
  onClose?: () => void;
}

/** A toast on screen. */
export interface ToastItem<C extends ToastConfig> {
  key: ToastKey;
  config: C;
  el: HTMLDivElement;
  closing: boolean;
  timer: ReturnType<typeof setTimeout> | undefined;
  resolve: ((closed: boolean) => void)[];
  /** auto-close time of this showing (ms; 0 = none) and what is left of it */
  total: number;
  remaining: number;
  started: number;
  /** why the timer is held: 'hover', 'focus' */
  holds: Set<string>;
}

/** What a kind of toast (message, notification) tells the engine. */
export interface ToastHooks<C extends ToastConfig> {
  /** made-up keys are `${prefix}-1`, ... */
  prefix: string;
  /** length of the leave animation (ms) */
  exitMs: number;
  /** the live region (not yet in the page; the engine appends it to <body>) */
  makeHost: () => HTMLDivElement;
  /** settings that apply to the region each time something opens */
  refresh?: (host: HTMLDivElement) => void;
  /** puts a new toast's element in the page */
  place: (item: ToastItem<C>, host: HTMLDivElement) => void;
  /** draws (or redraws) a toast */
  draw: (item: ToastItem<C>) => void;
  /** seconds before a toast closes (its own or the default) */
  duration: (config: C) => number;
  /** most toasts shown at once; 0 = no limit */
  maxCount: () => number;
  /** whether the pointer over it / focus inside it holds the timer */
  holdable?: (config: C) => boolean;
  /** the timer started (running, ms left of total) or stopped */
  timer?: (item: ToastItem<C>, running: boolean) => void;
  /** after a toast left the page */
  removed?: (item: ToastItem<C>) => void;
}

/** One kind of toast. */
export interface Toasts<C extends ToastConfig> {
  open: (config: C) => ToastHandle;
  close: (key: ToastKey) => void;
  /** closes one toast by key, or all of them */
  destroy: (key?: ToastKey) => void;
  /** draws every toast again (after a settings change) */
  redraw: () => void;
  /** the live region while it is in the page */
  host: () => HTMLDivElement | null;
  items: Map<ToastKey, ToastItem<C>>;
}

export function createToasts<C extends ToastConfig>(hooks: ToastHooks<C>): Toasts<C> {
  let seq = 0;
  let host: HTMLDivElement | null = null;
  const items = new Map<ToastKey, ToastItem<C>>();
  // toasts opened before the live region was in the page wait a moment (in order); null once it is there
  let queue: [C, ToastKey, (closed: boolean) => void][] | null = null;

  /** The live region in <body> (made again when the page removed it). */
  function stack(): HTMLDivElement {
    if (!host || !host.isConnected) {
      host = hooks.makeHost();
      document.body.append(host);
      items.clear();
      queue = [];
      setTimeout(() => {
        const pending = queue ?? [];
        queue = null;
        for (const [config, key, resolve] of pending) add(config, key, resolve);
      }, 100);
    }
    hooks.refresh?.(host);
    return host;
  }

  function run(item: ToastItem<C>): void {
    clearTimeout(item.timer);
    item.timer = undefined;
    if (item.closing || item.total <= 0 || item.holds.size) {
      hooks.timer?.(item, false);
      return;
    }
    item.started = Date.now();
    item.timer = setTimeout(() => close(item.key), item.remaining);
    hooks.timer?.(item, true);
  }

  /** (Re)starts the auto-close timer with the full duration. */
  function startTimer(item: ToastItem<C>): void {
    const seconds = hooks.duration(item.config);
    item.total = seconds > 0 ? seconds * 1000 : 0;
    item.remaining = item.total;
    run(item);
  }

  function hold(item: ToastItem<C>, reason: string, on: boolean): void {
    if (item.closing || (on && !hooks.holdable?.(item.config))) return;
    if (on === item.holds.has(reason)) return;
    if (on) {
      if (item.timer !== undefined) {
        clearTimeout(item.timer);
        item.timer = undefined;
        item.remaining = Math.max(0, item.remaining - (Date.now() - item.started));
      }
      item.holds.add(reason);
      hooks.timer?.(item, false);
    } else {
      item.holds.delete(reason);
      run(item);
    }
  }

  function add(config: C, key: ToastKey, resolve: (closed: boolean) => void): void {
    const box = stack();
    const existing = items.get(key);
    if (existing && !existing.closing) {
      existing.config = config;
      existing.resolve.push(resolve);
      hooks.draw(existing);
      startTimer(existing);
      return;
    }
    const current = () => items.get(key);
    const el = h('div', {
      on: {
        click: (e) => current()?.config.onClick?.(e),
        // a clickable toast that has focus itself works from the keyboard too
        keydown: (e) => {
          if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget && !e.isComposing && current()?.config.onClick) {
            e.preventDefault();
            (e.currentTarget as HTMLElement).click();
          }
        },
        mouseenter: () => current() && hold(current() as ToastItem<C>, 'hover', true),
        mouseleave: () => current() && hold(current() as ToastItem<C>, 'hover', false),
        focusin: () => current() && hold(current() as ToastItem<C>, 'focus', true),
        focusout: (e) => {
          const item = current();
          if (item && !item.el.contains(e.relatedTarget as Node | null)) hold(item, 'focus', false);
        },
      },
    });
    const item: ToastItem<C> = { key, config, el, closing: false, timer: undefined, resolve: [resolve], total: 0, remaining: 0, started: 0, holds: new Set() };
    if (existing) remove(existing.key);
    items.set(key, item);
    hooks.draw(item);
    hooks.place(item, box);
    startTimer(item);
    const max = hooks.maxCount();
    if (max > 0) {
      // too many on screen: close the oldest ones, those that would close by themselves first (a toast
      // that stays until closed, e.g. an error, is not pushed out by a short one), never the new one
      const older = [...items.values()].filter((i) => !i.closing && i !== item);
      const order = [...older.filter((i) => i.total > 0), ...older.filter((i) => !(i.total > 0))];
      for (const old of order.slice(0, Math.max(0, older.length + 1 - max))) close(old.key);
    }
  }

  /** Starts the leave animation; the toast is removed when it ends. */
  function close(key: ToastKey): void {
    if (queue) {
      const waiting = queue.filter(([, k]) => k === key);
      if (waiting.length) {
        queue = queue.filter(([, k]) => k !== key);
        waiting.at(-1)?.[0].onClose?.();
        for (const [, , resolve] of waiting) resolve(true);
        return;
      }
    }
    const item = items.get(key);
    if (!item || item.closing) return;
    item.closing = true;
    clearTimeout(item.timer);
    item.timer = undefined;
    hooks.draw(item);
    hooks.timer?.(item, false);
    setTimeout(() => remove(key, item), hooks.exitMs);
  }

  function remove(key: ToastKey, only?: ToastItem<C>): void {
    const item = items.get(key);
    if (!item || (only && item !== only)) return;
    items.delete(key);
    clearTimeout(item.timer);
    item.el.remove();
    hooks.removed?.(item);
    item.config.onClose?.();
    for (const r of item.resolve) r(true);
  }

  /** Shows a toast (or updates the one with the same key). */
  function open(config: C): ToastHandle {
    const key = config.key ?? `${hooks.prefix}-${++seq}`;
    let resolve: (closed: boolean) => void = () => {};
    const promise = new Promise<boolean>((r) => {
      resolve = r;
    });
    if (typeof document !== 'undefined') {
      stack();
      if (queue) queue.push([{ ...config }, key, resolve]);
      else add({ ...config }, key, resolve);
    }
    const handle = (() => close(key)) as ToastHandle;
    handle.then = (onFulfilled, onRejected) => promise.then(onFulfilled, onRejected);
    return handle;
  }

  return {
    open,
    close,
    destroy: (key) => {
      if (key !== undefined) return close(key);
      for (const [, k] of [...(queue ?? [])]) close(k);
      for (const k of [...items.keys()]) close(k);
    },
    redraw: () => {
      if (!host?.isConnected) return;
      hooks.refresh?.(host);
      for (const item of items.values()) hooks.draw(item);
    },
    host: () => (host?.isConnected ? host : null),
    items,
  };
}
