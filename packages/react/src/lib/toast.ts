/*
 * Shared engine for the static `message` and `notification` APIs (no JSX needed).
 * One store per kind; its React root is created on the first call, appended to <body>.
 */
import { createElement, useEffect, useRef } from 'react';
import type { ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';

let seq = 0;

/** Key of a toast: given by the caller (to update or close it later) or made up. */
export type ToastKey = string | number;

/** What every toast passed to open() may carry; message / notification add their own fields. */
export interface ToastProps {
  /** Same key = update the shown toast in place */
  key?: ToastKey;
  /** Seconds before it closes by itself; 0 keeps it open */
  duration?: number;
  /** Called after it closed */
  onClose?: () => void;
}

/** Store-wide settings; message / notification add their own fields. */
export interface ToastConfig {
  /** Default seconds before a toast closes */
  duration: number;
  /** Most toasts shown at once; 0 = no limit */
  maxCount: number;
}

/** A toast in the store: its props plus the store's bookkeeping. */
export type ToastItem<P extends ToastProps> = P & {
  key: ToastKey;
  duration: number;
  /** true while it animates out */
  closing: boolean;
  /** counts updates; restarts the auto-close timer */
  version: number;
};

/** What open() returns: call it to close the toast; await it to know when it closed (resolves true). */
export type ToastHandle = (() => void) & PromiseLike<boolean>;

export interface ToastStore<P extends ToastProps, C extends ToastConfig> {
  open: (props: P) => ToastHandle;
  close: (key: ToastKey) => void;
  remove: (key: ToastKey) => void;
  /** Closes one toast by key, or all of them. */
  destroy: (key?: ToastKey) => void;
  config: (next: Partial<C>) => void;
  getConfig: () => C;
  getItems: () => ToastItem<P>[];
  subscribe: (listener: () => void) => () => void;
}

/**
 * @param Host      renders the list (reads store.items via useSyncExternalStore)
 * @param defaults  initial config, changed later with store.config()
 */
export function createToastStore<P extends ToastProps, C extends ToastConfig>(
  Host: ComponentType<{ store: ToastStore<P, C> }>,
  defaults: C,
): ToastStore<P, C> {
  let items: ToastItem<P>[] = [];
  let config: C = { ...defaults };
  let root: Root | null = null;
  let queue: [P, ToastKey][] | null = []; // toasts opened before the live region exists; null once it does
  let flushScheduled = false;
  const listeners = new Set<() => void>();
  const resolvers = new Map<ToastKey, (closed: boolean) => void>(); // key -> resolve() of the promise returned by open()

  const emit = () => listeners.forEach((l) => l());
  const set = (next: ToastItem<P>[]) => {
    items = next;
    emit();
  };

  function mount(): void {
    if (root || typeof document === 'undefined') return;
    const host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    root.render(createElement(Host, { store }));
  }

  /** A toast closed while still waiting in the first-call queue never shows: drop it and settle it. */
  function dropQueued(key: ToastKey): boolean {
    const dropped = queue?.filter(([, k]) => k === key) ?? [];
    if (!dropped.length) return false;
    queue = queue!.filter(([, k]) => k !== key);
    dropped.at(-1)![0].onClose?.();
    resolvers.get(key)?.(true);
    resolvers.delete(key);
    return true;
  }

  /** Starts the exit animation; the Host calls remove() when it ends. */
  function close(key: ToastKey): void {
    if (dropQueued(key)) return;
    if (!items.some((i) => i.key === key && !i.closing)) return;
    set(items.map((i) => (i.key === key ? { ...i, closing: true } : i)));
  }

  function remove(key: ToastKey): void {
    const item = items.find((i) => i.key === key);
    if (!item) return;
    set(items.filter((i) => i.key !== key));
    item.onClose?.();
    resolvers.get(key)?.(true);
    resolvers.delete(key);
  }

  /** Adds an item, or updates it in place when one with the same key is shown. Returns a thenable close(). */
  function open(props: P): ToastHandle {
    mount();
    const key = props.key ?? `toast-${++seq}`;
    // The first toasts wait a moment (in order), so screen readers already know the (empty) live
    // region when the content arrives and announce it. One flush, scheduled by the first entry.
    if (queue) {
      queue.push([props, key]);
      if (!flushScheduled) {
        flushScheduled = true;
        setTimeout(() => {
          const pending = queue!;
          queue = null;
          pending.forEach(([p, k]) => add(p, k));
        }, 100);
      }
    } else {
      add(props, key);
    }
    const promise = new Promise<boolean>((resolve) => {
      const prev = resolvers.get(key);
      resolvers.set(key, (v) => {
        prev?.(v);
        resolve(v);
      });
    });
    const closeFn = (() => close(key)) as ToastHandle;
    closeFn.then = (onFulfilled, onRejected) => promise.then(onFulfilled, onRejected);
    return closeFn;
  }

  function add(props: P, key: ToastKey): void {
    const existing = items.find((i) => i.key === key);
    // `version` restarts the item's auto-close timer after an update.
    const item: ToastItem<P> = { duration: config.duration, ...props, key, closing: false, version: (existing?.version ?? 0) + 1 };
    if (existing) {
      set(items.map((i) => (i.key === key ? item : i)));
      return;
    }
    let next = [...items, item];
    if (config.maxCount > 0) {
      // Too many on screen: close the oldest ones, those that would close by themselves first (a toast
      // that stays until closed, e.g. an error, is not pushed out by a short one), never the new one.
      const older = next.filter((i) => !i.closing && i.key !== key);
      const extra = Math.max(0, older.length + 1 - config.maxCount);
      const order = [...older.filter((i) => i.duration > 0), ...older.filter((i) => !(i.duration > 0))];
      const drop = new Set(order.slice(0, extra).map((i) => i.key));
      next = next.map((i) => (drop.has(i.key) ? { ...i, closing: true } : i));
    }
    set(next);
  }

  const store: ToastStore<P, C> = {
    open,
    close,
    remove,
    destroy: (key) => {
      if (key !== undefined) return close(key);
      [...new Set(queue?.map(([, k]) => k))].forEach(dropQueued);
      items.forEach((i) => close(i.key));
    },
    config: (next) => {
      config = { ...config, ...next };
      emit();
    },
    getConfig: () => config,
    getItems: () => items,
    subscribe: (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
  return store;
}

const EXIT_MS = 200;

/**
 * Runs the auto-close timer and removes the item after its exit animation. While `paused` (pointer over
 * it, focus inside it) the timer holds; it then runs on with the time that was left. An update
 * (`version`) or a new duration starts the full time again.
 */
export function useToastLifecycle<P extends ToastProps, C extends ToastConfig>(store: ToastStore<P, C>, item: ToastItem<P>, paused = false): void {
  const { key, duration, closing, version } = item;
  const left = useRef<{ version: number; duration: number; ms: number } | null>(null);
  useEffect(() => {
    if (closing || !(duration > 0)) return undefined;
    if (!left.current || left.current.version !== version || left.current.duration !== duration) left.current = { version, duration, ms: duration * 1000 };
    if (paused) return undefined;
    const run = left.current;
    const started = Date.now();
    const t = setTimeout(() => store.close(key), run.ms);
    return () => {
      clearTimeout(t);
      run.ms = Math.max(0, run.ms - (Date.now() - started));
    };
  }, [store, key, duration, closing, paused, version]);
  useEffect(() => {
    if (!closing) return undefined;
    const t = setTimeout(() => store.remove(key), EXIT_MS);
    return () => clearTimeout(t);
  }, [store, key, closing]);
}
