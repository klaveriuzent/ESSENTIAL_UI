import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import {
  ANNOUNCE_MS,
  DELAY_MS,
  ERROR_MS,
  LOAD_IDLE,
  MIN_SHOWN_MS,
  START,
  TIMEOUT_MS,
  approach,
  countDone,
  countError,
  countStart,
  finishMs,
  holdMs,
  trickle,
} from '@klaveriuzent/essential-ui-core/LoadingBar/loadingBar.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes } from 'react';

/** Parts of a LoadingBar (classNames / styles keys; data-slot="loading-bar-<part>"). */
export type LoadingBarPart = 'root' | 'bar' | 'glow';

/** How the last load ended: 'error' shows a red bar for 2 s and tells screen readers it failed. */
export type LoadingBarStatus = 'normal' | 'error';

export interface LoadingBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'color' | 'className' | 'style'>, PartProps<LoadingBarPart> {
  /** Whether something is loading. @default false */
  loading?: boolean;
  /**
   * 'error' when the load failed: the bar turns red, stays about 2 s instead of fading out like a success, and
   * screen readers hear "Failed to load" once. Always show the error message on the page too (Alert / Result).
   * Set it back to 'normal' when loading again. @default 'normal'
   */
  status?: LoadingBarStatus;
  /** true: top of the window, above the header. false: top of the nearest parent with the relative class. @default true */
  fixed?: boolean;
  /** Line thickness (px). @default 3 */
  height?: number;
  /** Line color. @default 'var(--color-primary)' */
  color?: string;
  /** Wait (ms) before showing, so very quick loads don't flash. Once shown, the bar stays at least 300 ms. @default 200 */
  delay?: number;
  /**
   * Real progress (0-100) when it is known, e.g. files loaded out of all. The bar then follows it at one
   * steady pace (no rush at the start, no jump at the end) and creeps slowly while it waits. Without it
   * the bar guesses: fast at first, slower and slower.
   */
  percent?: number;
  /**
   * After this long (ms) still loading, the bar turns to the warning color, screen readers hear that it takes
   * longer than usual, and onTimeout runs. 0 turns it off. @default 30000
   */
  timeout?: number;
  /** Called once when loading runs past `timeout`, e.g. to show a message or cancel the request. */
  onTimeout?: () => void;
  /** Tell screen readers when loading lasts over 1 s, when it is done, and when it failed. @default true */
  announce?: boolean;
  /** Name for screen readers. @default locale label ('Loading') */
  'aria-label'?: string;
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'LoadingBar'>;
}

const DEFAULT_LOCALE = {
  label: 'Loading',
  loading: 'Loading…',
  loaded: 'Loaded',
  failed: 'Failed to load',
  slow: 'Still loading. This is taking longer than usual.',
};

const DONE_MS = 450; // fill to 100%, then fade out, before the bar unmounts
const FADE_MS = 250;

type Phase = 'idle' | 'running' | 'done' | 'error';

/**
 * Thin progress line along the top of the page (or of a container) while something loads, e.g. a
 * page's data after navigation or a reload. It creeps forward while `loading` is true, then fills
 * up and fades out. Pair it with Skeleton in the content area.
 *
 * @param {boolean} loading
 * @param {string} status       'error' when the load failed: red bar for 2 s, announced once
 * @param {boolean} fixed       true: top of the window, above the header. false: top of the nearest
 *                              positioned parent (give that parent `relative`)
 * @param {number} height       line thickness in px, default 3
 * @param {string} color        default the primary color
 * @param {number} delay        ms to wait before showing (default 200); once shown it stays 300 ms or more
 * @param {number} percent      real progress 0-100 when known: followed at one steady pace
 * @param {number} timeout      ms after which a load counts as stuck (warning color, onTimeout), default 30000
 * @param {boolean} announce    tell screen readers about slow, done and failed loads, default true
 * @param {string} aria-label   default the locale label ('Loading')
 * @param {object} classNames / styles   class / style per part: root, bar, glow
 *                                       (parts carry data-slot="loading-bar-<part>")
 * Defaults for every LoadingBar can come from <ConfigProvider components={{ LoadingBar: {...} }}>.
 * Several loads at once: see useLoadingBar().
 */
export default function LoadingBar(props: LoadingBarProps) {
  const {
    loading = false,
    status = 'normal',
    fixed = true,
    height = 3,
    color = 'var(--color-primary)',
    delay = DELAY_MS,
    percent: realPercent,
    timeout = TIMEOUT_MS,
    onTimeout,
    announce = true,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    'aria-label': ariaLabel,
    ...rest // id, data-* reach the root element
  } = useComponentProps('LoadingBar', props);
  const slot = slots('loading-bar', { className, style, classNames, styles });
  const locale = useComponentLocale('LoadingBar', DEFAULT_LOCALE, localeProp);
  const [phase, setPhase] = useState<Phase>('idle');
  const [percent, setPercent] = useState(0);
  const [finish, setFinish] = useState(200); // ms to fill the rest when done
  const [run, setRun] = useState(0); // one per shown load, restarts the timers
  const [slow, setSlow] = useState(false);
  const [message, setMessage] = useState('');
  const known = realPercent !== undefined;
  const target = useRef(0);
  target.current = realPercent ?? 0;
  const shown = useRef(0);
  shown.current = percent;
  const phaseRef = useRef<Phase>(phase);
  phaseRef.current = phase;
  const statusRef = useRef(status);
  statusRef.current = status;
  const shownAt = useRef(0);
  const announced = useRef(false); // "Loading…" was said, so "Loaded" follows
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;

  const fail = () => {
    setPhase('error');
    setPercent(100);
    setSlow(false);
  };

  useEffect(() => {
    if (!loading) {
      if (phaseRef.current !== 'running') return undefined;
      if (statusRef.current === 'error') {
        fail();
        return undefined;
      }
      // keep a bar that is on screen a moment longer, so it never blinks
      const left = holdMs(Date.now() - shownAt.current, MIN_SHOWN_MS);
      if (left <= 0) {
        setPhase('done');
        return undefined;
      }
      const t = setTimeout(() => setPhase((p) => (p === 'running' ? 'done' : p)), left);
      return () => clearTimeout(t);
    }
    let tick: ReturnType<typeof setInterval> | undefined;
    let frame = 0;
    const begin = () => {
      shownAt.current = Date.now();
      announced.current = false;
      setPhase('running');
      setRun((r) => r + 1);
      setSlow(false);
      setMessage('');
      setPercent(START);
      if (!known) {
        tick = setInterval(() => setPercent((p) => (phaseRef.current === 'running' ? trickle(p) : p)), 300);
        return;
      }
      // follow the real progress frame by frame, at one pace
      let last = performance.now();
      const step = (now: number) => {
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        setPercent((p) => (phaseRef.current === 'running' ? approach(p, target.current, dt) : p));
        frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };
    const wait = delay > 0 ? setTimeout(begin, delay) : (begin(), undefined);
    return () => {
      clearTimeout(wait);
      clearInterval(tick);
      cancelAnimationFrame(frame);
    };
  }, [loading, delay, known]);

  // status turning to 'error' shows the red bar, also when the load ended before the bar appeared
  const prevStatus = useRef<LoadingBarStatus>('normal');
  useEffect(() => {
    const was = prevStatus.current;
    prevStatus.current = status;
    if (status === 'error' && was !== 'error') fail();
  }, [status]);

  useEffect(() => {
    if (phase !== 'done') return undefined;
    const ms = known ? finishMs(shown.current) : 200;
    setFinish(ms);
    setPercent(100);
    if (announced.current) setMessage(locale.loaded);
    const t = setTimeout(
      () => {
        setPhase('idle');
        setPercent(0);
      },
      known ? ms + FADE_MS : DONE_MS
    );
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  useEffect(() => {
    if (phase !== 'error') return undefined;
    setMessage(locale.failed);
    const t = setTimeout(() => {
      setPhase('idle');
      setPercent(0);
      setMessage('');
    }, ERROR_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // while running: say "Loading…" after a second, and mark a load that runs past the timeout
  useEffect(() => {
    if (phase !== 'running') return undefined;
    const say = setTimeout(() => {
      announced.current = true;
      setMessage(locale.loading);
    }, ANNOUNCE_MS);
    const stuck =
      timeout > 0
        ? setTimeout(() => {
            setSlow(true);
            announced.current = true;
            setMessage(locale.slow);
            onTimeoutRef.current?.();
          }, timeout)
        : undefined;
    return () => {
      clearTimeout(say);
      clearTimeout(stuck);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, run, timeout]);

  const live = announce ? (
    <span role="status" className="sr-only">
      {message}
    </span>
  ) : null;

  if (phase === 'idle') return live;
  const done = phase === 'done';
  const failed = phase === 'error';
  const lineColor = failed ? 'var(--color-danger)' : slow ? 'var(--fg-warning, var(--color-warning))' : color;

  return (
    <>
      {live}
      <div
        role="progressbar"
        aria-label={ariaLabel ?? locale.label}
        aria-valuemin={known ? 0 : undefined}
        aria-valuemax={known ? 100 : undefined}
        // steps of 10: a value that changes every frame makes screen readers talk without a pause
        aria-valuenow={known ? Math.floor(percent / 10) * 10 : undefined}
        data-status={failed ? 'error' : slow ? 'slow' : undefined}
        {...rest}
        {...slot('root', cx('pointer-events-none inset-x-0 top-0 z-[1100]', fixed ? 'fixed' : 'absolute'), { height })}
      >
        <div
          {...slot('bar', 'relative h-full', {
            width: `${percent}%`,
            background: lineColor,
            opacity: done ? 0 : 1,
            // when done, fade only after the bar has reached the end. With real progress the frames move
            // it (no width transition) and the rest fills at the same steady pace (linear). A failed load
            // fills quickly and stays (no fade).
            transition: failed
              ? 'width 200ms ease-out'
              : known
                ? done
                  ? `width ${finish}ms linear, opacity ${FADE_MS}ms ease ${finish}ms`
                  : 'none'
                : done
                  ? 'width 200ms ease-out, opacity 250ms ease 200ms'
                  : 'width 300ms ease-out',
          })}
        >
          {/* soft glow at the leading edge */}
          <span {...slot('glow', 'absolute inset-y-0 end-0 w-24', { boxShadow: `0 0 10px ${lineColor}, 0 0 5px ${lineColor}` })} />
        </div>
      </div>
    </>
  );
}

/** What useLoadingBar() returns. */
export interface LoadingBarController {
  /** A load begins. Returns a function that ends it (same as done()). */
  start: () => () => void;
  /** A load ended well. */
  done: () => void;
  /** A load failed: once all running loads end, the bar shows the error. */
  error: () => void;
  /** How many loads still run. */
  active: number;
  /** Spread onto <LoadingBar>: loading while any load runs, status 'error' when one of them failed. */
  props: { loading: boolean; status: LoadingBarStatus };
}

/**
 * Counts several loads at once, so the bar ends only when the last one ends:
 *   const bar = useLoadingBar();
 *   const stop = bar.start(); fetch(url).then(stop, bar.error);
 *   <LoadingBar {...bar.props} />
 */
export function useLoadingBar(): LoadingBarController {
  const [count, setCount] = useState(LOAD_IDLE);
  const done = useCallback(() => setCount(countDone), []);
  const error = useCallback(() => setCount(countError), []);
  const start = useCallback(() => {
    setCount(countStart);
    let ended = false;
    return () => {
      if (ended) return;
      ended = true;
      setCount(countDone);
    };
  }, []);
  const loading = count.active > 0;
  const status: LoadingBarStatus = !loading && count.failed ? 'error' : 'normal';
  return useMemo(() => ({ start, done, error, active: count.active, props: { loading, status } }), [start, done, error, count.active, loading, status]);
}
