import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, createIcon } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { pullDistance, pullProgress, pullState } from '@klaveriuzent/essential-ui-core/PullToRefresh/pullUtils.js';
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
export type PullToRefreshPart = 'root' | 'refresh' | 'indicator' | 'content';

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
  /** Draw your own indicator */
  indicator?: (state: PullState, info: PullIndicatorInfo) => ReactNode;
  /** Height of the scroll area (or set it with className) */
  height?: number | string;
  /** Texts: pull, release, refreshing, done, refresh */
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
}

const ArrowDown = createIcon('ArrowDown', [
  ['path', { d: 'M12 5v14' }],
  ['path', { d: 'm19 12-7 7-7-7' }],
]);

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ArrowDown, Check, Loader2 };

const DEFAULT_LOCALE = {
  pull: 'Pull to refresh',
  release: 'Release to refresh',
  refreshing: 'Refreshing…',
  done: 'Updated',
  refresh: 'Refresh',
};

/**
 * A scroll area that refreshes when pulled down from its top, e.g. a list of pending approvals.
 * Touch pulls always work; mouse drags only with `mouse`. Keyboard and screen reader users get a
 * Refresh button at the top (shown when focused), and the state is announced.
 *
 * @param {() => Promise} onRefresh   the indicator spins until it settles
 * @param {number} threshold          pull distance that triggers a refresh (64)
 * @param {number} maxPull            the indicator never goes further (120)
 * @param {number} completeDelay      ms the "done" state stays (600)
 * @param {boolean} mouse             also pull with a mouse drag (desktop)
 * @param {boolean} disabled
 * @param {(state, { distance, progress }) => ReactNode} indicator   draw your own indicator
 * @param {number|string} height      the scroll area's height (or size it with className)
 * @param {object} classNames / styles   class / style per part: root (the scroll area), refresh (the keyboard
 *                                       button), indicator, content (data-slot="pull-to-refresh-<part>")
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
  const pull = useRef<{ y: number; active: boolean } | null>(null);
  const live = useRef({} as LiveState); // filled on every render, just below
  live.current = { distance, refreshing, done, disabled, threshold, maxPull, onRefresh, completeDelay };

  const state = pullState({ distance, threshold, refreshing, done });
  const progress = pullProgress(distance, threshold);

  const refresh = async () => {
    const s = live.current;
    if (s.refreshing) return;
    setRefreshing(true);
    setDistance(s.threshold);
    let ok = true;
    try {
      await s.onRefresh?.();
    } catch {
      ok = false; // the app shows its own error; the indicator must not say "updated"
    }
    setRefreshing(false);
    if (!ok) {
      setDistance(0);
      return;
    }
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
    const start = (y: number) => {
      const s = live.current;
      if (s.disabled || s.refreshing || s.done || el.scrollTop > 0) return false;
      pull.current = { y, active: false };
      return true;
    };
    const move = (y: number, e: Event) => {
      const p = pull.current;
      if (!p) return;
      const dy = y - p.y;
      if (!p.active) {
        if (dy < 4 || el.scrollTop > 0) {
          if (dy < 0) pull.current = null; // scrolling down the list
          return;
        }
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

    const onTouchStart = (e: TouchEvent) => e.touches.length === 1 && start(e.touches[0].clientY);
    const onTouchMove = (e: TouchEvent) => move(e.touches[0].clientY, e);
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !mouse || e.button !== 0) return;
      if (start(e.clientY)) el.setPointerCapture?.(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => e.pointerType === 'mouse' && move(e.clientY, e);
    const onPointerUp = (e: PointerEvent) => e.pointerType === 'mouse' && end();

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', end);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerUp);
    };
  }, [mouse]);

  const label: string = { idle: locale.pull, pull: locale.pull, release: locale.release, refreshing: locale.refreshing, done: locale.done }[state];
  const animate = !pulling;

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
          <ArrowDown className="size-4 transition-transform duration-200 motion-reduce:transition-none" style={{ transform: `rotate(${state === 'release' ? 180 : 0}deg)`, opacity: 0.4 + progress * 0.6 }} />
        )}
      </span>
      {label}
    </div>
  );

  return (
    <div ref={scrollRef} {...rest} {...slot('root', cx('relative overflow-y-auto overscroll-y-contain', mouse && !disabled && 'cursor-grab active:cursor-grabbing'), height != null ? { height } : undefined)}>
      {/* keyboard / screen reader way to refresh */}
      {!disabled && (
        <button
          type="button"
          onClick={() => refresh()}
          disabled={refreshing}
          {...slot(
            'refresh',
            'sr-only z-[2] cursor-pointer focus:not-sr-only focus:absolute focus:inset-x-3 focus:top-2 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-white focus:shadow-md'
          )}
        >
          {locale.refresh}
        </button>
      )}
      <div aria-live="polite" className="sr-only">
        {state === 'refreshing' || state === 'done' ? label : ''}
      </div>
      <div
        aria-hidden="true"
        {...slot('indicator', cx('pointer-events-none absolute inset-x-0 top-0 flex items-end justify-center overflow-hidden', animate && 'transition-[height] duration-300 motion-reduce:transition-none'), { height: distance })}
      >
        {/* nothing drawn at rest, so no sliver of the indicator peeks out */}
        {state !== 'idle' && <div className="pb-2">{indicator ? indicator(state, { distance, progress }) : defaultIndicator}</div>}
      </div>
      <div {...slot('content', cx(animate && 'transition-transform duration-300 motion-reduce:transition-none'), distance ? { transform: `translate3d(0, ${distance}px, 0)` } : undefined)}>
        {children}
      </div>
    </div>
  );
}
