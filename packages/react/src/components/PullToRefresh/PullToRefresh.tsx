import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, createIcon } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { inScrolledArea, pullDistance, pullIntent, pullProgress, pullState, withTimeout } from '@klaveriuzent/essential-ui-core/PullToRefresh/pullUtils.js';
import type { PullState } from '@klaveriuzent/essential-ui-core/PullToRefresh/pullUtils.js';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, ReactNode } from 'react';

export type { PullState };

/** What a custom indicator gets besides the state. */
export interface PullIndicatorInfo {
  /** How far it is pulled (px) */
  distance: number;
  /** Share of the way to the threshold, 0..1 */
  progress: number;
}

/** Parts of a PullToRefresh (classNames / styles keys; data-slot="pull-to-refresh-<part>"). */
export type PullToRefreshPart = 'root' | 'bar' | 'status' | 'refresh' | 'indicator' | 'content';

export interface PullToRefreshProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>, PartProps<PullToRefreshPart> {
  /** Called when released past the threshold; the indicator spins until the Promise settles */
  onRefresh?: () => PromiseLike<unknown> | void;
  /** Pull distance that triggers a refresh (px). @default 64 */
  threshold?: number;
  /** Farthest pull (px). @default 120 */
  maxPull?: number;
  /** How long the done state shows (ms). @default 600 */
  completeDelay?: number;
  /** Also pull with a mouse drag (desktop). @default false */
  mouse?: boolean;
  /** Turn off pulling and the refresh button. @default false */
  disabled?: boolean;
  /** Show a Refresh button at the top at all times, so touch and mouse users can refresh without the pull gesture.
   *  false: the button only shows when it gets keyboard focus. @default true */
  showButton?: boolean;
  /** A refresh that has not settled after this many ms counts as failed (0: no limit). @default 15000 */
  timeout?: number;
  /** When the data shown was last loaded; shows "Last updated at 09.41" next to the button and in the error.
   *  Without it, the time of the last successful refresh is used in the error. */
  lastUpdated?: Date | number;
  /** Called when a refresh fails or runs past `timeout` (the error shows in the component either way) */
  onError?: (error: unknown) => void;
  /** Draw your own indicator */
  indicator?: (state: PullState, info: PullIndicatorInfo) => ReactNode;
  /** Height of the scroll area (or set it with className) */
  height?: number | string;
  /** Texts: pull, release, refreshing, done, refresh, error, retry, lastUpdated, staleSince */
  locale?: ComponentLocaleProp<'PullToRefresh'>;
  /** The scrolling content */
  children?: ReactNode;
}

/** The latest props / state, read by the listeners added once. */
interface LiveState {
  distance: number;
  refreshing: boolean;
  done: boolean;
  disabled: boolean;
  threshold: number;
  maxPull: number;
  onRefresh: PullToRefreshProps['onRefresh'];
  completeDelay: number;
  timeout: number;
  onError: PullToRefreshProps['onError'];
}

const ArrowDown = createIcon('ArrowDown', [
  ['path', { d: 'M12 5v14' }],
  ['path', { d: 'm19 12-7 7-7-7' }],
]);

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ArrowDown, Check, Loader2 };

const DEFAULT_LOCALE = {
  lang: 'en',
  pull: 'Pull to refresh',
  release: 'Release to refresh',
  refreshing: 'Refreshing…',
  done: 'Updated',
  refresh: 'Refresh',
  error: 'Could not refresh',
  retry: 'Try again',
  lastUpdated: (time: string) => `Last updated at ${time}`,
  staleSince: (time: string) => `The data shown is from ${time}.`,
};

/** Hour and minute in the locale's format (09.41 in Indonesian); '' for a missing or invalid time. */
const clock = (when: Date | number | null | undefined, lang: string): string => {
  if (when == null) return '';
  const d = new Date(when);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' });
};

/**
 * A scroll area that refreshes when pulled down from its top, e.g. a list of pending approvals.
 * Touch pulls always work; mouse drags only with `mouse`. A Refresh button at the top (always shown, or only on
 * keyboard focus with showButton={false}) refreshes without the gesture, and the state is announced. A failed or
 * timed-out refresh keeps the content, says so and offers Try again.
 *
 * @param {() => Promise} onRefresh   the indicator spins until it settles
 * @param {number} threshold          pull distance that triggers a refresh (64)
 * @param {number} maxPull            the indicator never goes further (120)
 * @param {number} completeDelay      ms the "done" state stays (600)
 * @param {boolean} mouse             also pull with a mouse drag (desktop)
 * @param {boolean} disabled
 * @param {boolean} showButton        Refresh button always shown (true) or only on keyboard focus
 * @param {number} timeout            ms before a refresh counts as failed (15000; 0 = no limit)
 * @param {Date|number} lastUpdated   when the data shown was loaded ("Last updated at …")
 * @param {(error) => void} onError   a refresh failed or timed out
 * @param {(state, { distance, progress }) => ReactNode} indicator   draw your own indicator
 * @param {number|string} height      the scroll area's height (or size it with className)
 * @param {object} classNames / styles   class / style per part: root (the scroll area), refresh (the keyboard
 *                                       button), bar (the row with the button), status (its text), indicator,
 *                                       content (data-slot="pull-to-refresh-<part>")
 * Defaults for every PullToRefresh can come from <ConfigProvider components={{ PullToRefresh: {...} }}>.
 */
export default function PullToRefresh(props: PullToRefreshProps) {
  const {
  onRefresh,
  threshold = 64,
  maxPull = 120,
  completeDelay = 600,
  mouse = false,
  disabled = false,
  showButton = true,
  timeout = 15000,
  lastUpdated,
  onError,
  indicator,
  height,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  children,
  ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('PullToRefresh', props);
  const slot = slots('pull-to-refresh', { className, style, classNames, styles });
  const { ArrowDown, Check, Loader2 } = useIcons(ICONS);
  const locale = useComponentLocale('PullToRefresh', DEFAULT_LOCALE, localeProp);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);
  const [pulling, setPulling] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [done, setDone] = useState(false);
  const [failed, setFailed] = useState(false);
  const [lastOk, setLastOk] = useState<number | null>(null);
  const pull = useRef<{ x: number; y: number; active: boolean } | null>(null);
  const live = useRef({} as LiveState); // filled on every render, just below
  live.current = { distance, refreshing, done, disabled, threshold, maxPull, onRefresh, completeDelay, timeout, onError };
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const state = pullState({ distance, threshold, refreshing, done });
  const progress = pullProgress(distance, threshold);

  const refresh = async () => {
    const s = live.current;
    if (s.refreshing || s.disabled) return;
    live.current.refreshing = true; // a second click in the same tick must not start another refresh
    setRefreshing(true);
    setFailed(false);
    setDistance(s.threshold);
    let ok = true;
    try {
      await withTimeout(s.onRefresh?.(), s.timeout);
    } catch (error) {
      ok = false; // the content stays; the error and Try again show instead of "updated"
      live.current.onError?.(error);
    }
    if (!mounted.current) return;
    setRefreshing(false);
    if (!ok) {
      setFailed(true);
      setDistance(0);
      return;
    }
    setLastOk(Date.now());
    setDone(true);
    clearTimeout(doneTimer.current);
    doneTimer.current = setTimeout(() => {
      setDone(false);
      setDistance(0);
    }, s.completeDelay);
  };
  const doneTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(doneTimer.current), []);
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  // touch listeners are added by hand: React's are passive, and a pull must stop the page bounce
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return undefined;
    const start = (x: number, y: number, target: EventTarget | null) => {
      const s = live.current;
      if (s.disabled || s.refreshing || s.done || el.scrollTop > 0 || inScrolledArea(target, el)) return false;
      pull.current = { x, y, active: false };
      return true;
    };
    const move = (x: number, y: number, e: Event) => {
      const p = pull.current;
      if (!p) return;
      const dy = y - p.y;
      if (!p.active) {
        // up = scrolling the list, mostly sideways = e.g. a row swipe: not a pull
        const intent = el.scrollTop > 0 ? 'cancel' : pullIntent(x - p.x, dy);
        if (intent === 'cancel') pull.current = null;
        if (intent !== 'pull') return;
        p.active = true;
        setPulling(true);
      }
      if (e.cancelable) e.preventDefault();
      setDistance(pullDistance(Math.max(0, dy), live.current.maxPull));
    };
    const end = () => {
      const p = pull.current;
      pull.current = null;
      if (!p?.active) return;
      setPulling(false);
      if (live.current.distance >= live.current.threshold) refreshRef.current();
      else setDistance(0);
    };
    // the browser took the pointer away (pointercancel, capture lost): put the content back, no refresh
    const cancel = () => {
      const p = pull.current;
      pull.current = null;
      if (!p?.active) return;
      setPulling(false);
      setDistance(0);
    };

    const onTouchStart = (e: TouchEvent) => e.touches.length === 1 && start(e.touches[0].clientX, e.touches[0].clientY, e.target);
    const onTouchMove = (e: TouchEvent) => move(e.touches[0].clientX, e.touches[0].clientY, e);
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !mouse || e.button !== 0) return;
      if ((e.target as Element | null)?.closest?.('button, a, input, select, textarea')) return; // a click, not a pull
      if (start(e.clientX, e.clientY, e.target)) el.setPointerCapture?.(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') move(e.clientX, e.clientY, e);
    };
    // lostpointercapture also follows a normal pointerup; the pull is over by then, so it does nothing
    const onPointerLost = (e: PointerEvent) => e.pointerType === 'mouse' && cancel();
    const onPointerUp = (e: PointerEvent) => e.pointerType === 'mouse' && end();

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointercancel', onPointerLost);
    el.addEventListener('lostpointercapture', onPointerLost);
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', end);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointercancel', onPointerLost);
      el.removeEventListener('lostpointercapture', onPointerLost);
    };
  }, [mouse]);

  const label: string = { idle: locale.pull, pull: locale.pull, release: locale.release, refreshing: locale.refreshing, done: locale.done }[state];
  const animate = !pulling;
  const updatedAt = clock(lastUpdated, locale.lang);
  const staleAt = clock(lastUpdated ?? lastOk, locale.lang);
  const errorText = failed ? [locale.error, staleAt ? locale.staleSince(staleAt) : ''].filter(Boolean).join('. ') : '';
  const announce = failed ? errorText : state === 'refreshing' || state === 'done' ? label : '';
  const shift = distance ? { transform: `translate3d(0, ${distance}px, 0)` } : undefined;
  const shiftClass = animate && 'transition-transform duration-300 motion-reduce:transition-none';
  const barShown = !disabled && (showButton || failed);
  const buttonText = failed ? locale.retry : locale.refresh;
  // aria-disabled, not disabled: a disabled button drops keyboard focus while it loads
  const buttonProps = { type: 'button' as const, 'aria-disabled': refreshing || undefined, onClick: () => void refresh() };

  const defaultIndicator = (
    <div className="flex items-center gap-2 text-xs font-medium text-ink/65 dark:text-ink-dark/65">
      <span
        className={cx(
          'flex size-7 items-center justify-center rounded-full bg-surface shadow-sm ring-1 ring-line dark:bg-surface-dark dark:ring-line-dark',
          state === 'done' && 'text-success dark:text-success-light',
          (state === 'release' || state === 'refreshing') && 'text-primary dark:text-primary-light'
        )}
      >
        {state === 'refreshing' ? (
          <Loader2 className="size-4 animate-spin" />
        ) : state === 'done' ? (
          <Check className="size-4" />
        ) : (
          <ArrowDown className="size-4 transition-transform duration-200 motion-reduce:transition-none" style={{ transform: `rotate(${state === 'release' ? 180 : 0}deg)`, opacity: 0.75 + progress * 0.25 }} />
        )}
      </span>
      {label}
    </div>
  );

  return (
    <div ref={scrollRef} {...rest} {...slot('root', cx('relative overflow-y-auto overscroll-y-contain', mouse && !disabled && 'cursor-grab active:cursor-grabbing'), height != null ? { height } : undefined)}>
      {/* a visible way to refresh without the gesture (touch, mouse, keyboard) */}
      {barShown && (
        <div {...slot('bar', cx('flex min-h-11 items-center gap-2 px-3 py-1', shiftClass), shift)}>
          <div
            {...slot(
              'status',
              cx('min-w-0 flex-1 text-xs', failed ? 'font-medium text-danger-strong dark:text-danger-light' : 'text-ink/65 dark:text-ink-dark/65')
            )}
          >
            {failed ? errorText : updatedAt ? locale.lastUpdated(updatedAt) : null}
          </div>
          <button
            {...buttonProps}
            {...slot(
              'refresh',
              'inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-md px-3 text-sm font-medium text-primary-strong hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-disabled:cursor-default aria-disabled:opacity-60 aria-disabled:hover:bg-transparent dark:text-primary-light'
            )}
          >
            {buttonText}
          </button>
        </div>
      )}
      {/* keyboard / screen reader way to refresh when the button is not always shown */}
      {!disabled && !barShown && (
        <button
          {...buttonProps}
          {...slot(
            'refresh',
            'sr-only z-[2] cursor-pointer focus:not-sr-only focus:absolute focus:inset-x-3 focus:top-2 focus:min-h-11 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-white focus:shadow-md'
          )}
        >
          {buttonText}
        </button>
      )}
      <div aria-live="polite" className="sr-only">
        {announce}
      </div>
      <div
        aria-hidden="true"
        {...slot('indicator', cx('pointer-events-none absolute inset-x-0 top-0 flex items-end justify-center overflow-hidden', animate && 'transition-[height] duration-300 motion-reduce:transition-none'), { height: distance })}
      >
        {/* nothing drawn at rest, so no sliver of the indicator peeks out */}
        {state !== 'idle' && <div className="pb-2">{indicator ? indicator(state, { distance, progress }) : defaultIndicator}</div>}
      </div>
      <div aria-busy={refreshing || undefined} {...slot('content', cx(shiftClass), shift)}>
        {children}
      </div>
    </div>
  );
}
