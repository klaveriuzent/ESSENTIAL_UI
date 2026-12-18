import { useEffect, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { START, approach, finishMs, trickle } from '@klaveriuzent/essential-ui-core/LoadingBar/loadingBar.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { HTMLAttributes } from 'react';

/** Parts of a LoadingBar (classNames / styles keys; data-slot="loading-bar-<part>"). */
export type LoadingBarPart = 'root' | 'bar' | 'glow';

export interface LoadingBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'color' | 'className' | 'style'>, PartProps<LoadingBarPart> {
  /** Whether something is loading. @default false */
  loading?: boolean;
  /** true: top of the window, above the header. false: top of the nearest parent with the relative class. @default true */
  fixed?: boolean;
  /** Line thickness (px). @default 3 */
  height?: number;
  /** Line color. @default 'var(--color-primary)' */
  color?: string;
  /** Wait (ms) before showing, so very quick loads don't flash. @default 0 */
  delay?: number;
  /**
   * Real progress (0-100) when it is known, e.g. files loaded out of all. The bar then follows it at one
   * steady pace (no rush at the start, no jump at the end) and creeps slowly while it waits. Without it
   * the bar guesses: fast at first, slower and slower.
   */
  percent?: number;
  /** Name for screen readers. @default 'Loading' */
  'aria-label'?: string;
}

const DONE_MS = 450; // fill to 100%, then fade out, before the bar unmounts
const FADE_MS = 250;

/**
 * Thin progress line along the top of the page (or of a container) while something loads, e.g. a
 * page's data after navigation or a reload. It creeps forward while `loading` is true, then fills
 * up and fades out. Pair it with Skeleton in the content area. 
 *
 * @param {boolean} loading
 * @param {boolean} fixed       true: top of the window, above the header. false: top of the nearest
 *                              positioned parent (give that parent `relative`)
 * @param {number} height       line thickness in px, default 3
 * @param {string} color        default the primary color
 * @param {number} delay        ms to wait before showing, so very quick loads don't flash the bar
 * @param {number} percent      real progress 0-100 when known: followed at one steady pace
 * @param {string} aria-label   default 'Loading'
 * @param {object} classNames / styles   class / style per part: root, bar, glow
 *                                       (parts carry data-slot="loading-bar-<part>")
 * Defaults for every LoadingBar can come from <ConfigProvider components={{ LoadingBar: {...} }}>.
 */
export default function LoadingBar(props: LoadingBarProps) {
  const {
    loading = false,
    fixed = true,
    height = 3,
    color = 'var(--color-primary)',
    delay = 0,
    percent: realPercent,
    className,
    style,
    classNames,
    styles,
    'aria-label': ariaLabel = 'Loading',
    ...rest // id, data-* reach the root element
  } = useComponentProps('LoadingBar', props);
  const slot = slots('loading-bar', { className, style, classNames, styles });
  const [phase, setPhase] = useState<'idle' | 'running' | 'done'>('idle'); // idle | running | done
  const [percent, setPercent] = useState(0);
  const [finish, setFinish] = useState(200); // ms to fill the rest when done
  const known = realPercent !== undefined;
  const target = useRef(0);
  target.current = realPercent ?? 0;
  const shown = useRef(0);
  shown.current = percent;

  useEffect(() => {
    if (!loading) {
      setPhase((p) => (p === 'running' ? 'done' : p));
      return undefined;
    }
    let tick: ReturnType<typeof setInterval> | undefined;
    let frame = 0;
    const begin = () => {
      setPhase('running');
      setPercent(START);
      if (!known) {
        tick = setInterval(() => setPercent(trickle), 300);
        return;
      }
      // follow the real progress frame by frame, at one pace
      let last = performance.now();
      const step = (now: number) => {
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        setPercent((p) => approach(p, target.current, dt));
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

  useEffect(() => {
    if (phase !== 'done') return undefined;
    const ms = known ? finishMs(shown.current) : 200;
    setFinish(ms);
    setPercent(100);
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

  if (phase === 'idle') return null;
  const done = phase === 'done';

  return (
    <div
      role="progressbar"
      aria-label={ariaLabel}
      aria-busy={!done}
      aria-valuemin={known ? 0 : undefined}
      aria-valuemax={known ? 100 : undefined}
      aria-valuenow={known ? Math.round(percent) : undefined}
      {...rest}
      {...slot('root', cx('pointer-events-none inset-x-0 top-0 z-[1100]', fixed ? 'fixed' : 'absolute'), { height })}
    >
      <div
        {...slot('bar', 'relative h-full', {
          width: `${percent}%`,
          background: color,
          opacity: done ? 0 : 1,
          // when done, fade only after the bar has reached the end. With real progress the frames move
          // it (no width transition) and the rest fills at the same steady pace (linear).
          transition: known
            ? done
              ? `width ${finish}ms linear, opacity ${FADE_MS}ms ease ${finish}ms`
              : 'none'
            : done
              ? 'width 200ms ease-out, opacity 250ms ease 200ms'
              : 'width 300ms ease-out',
        })}
      >
        {/* soft glow at the leading edge */}
        <span {...slot('glow', 'absolute inset-y-0 right-0 w-24', { boxShadow: `0 0 10px ${color}, 0 0 5px ${color}` })} />
      </div>
    </div>
  );
}
