import { useEffect, useRef, useState } from 'react';
import { formatCountdown, toDate } from '@klaveriuzent/essential-ui-core/time.js';
import { useNow } from '../../lib/useNow.ts';
import type { ComponentType, ReactNode } from 'react';
import type { StatisticCountdownProps, StatisticProps } from './Statistic.tsx';

const REDUCE = '(prefers-reduced-motion: reduce)';

/** True while the user asks for less motion: the SSS format then ticks once a second. */
function useReducedMotion() {
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(REDUCE).matches);
  useEffect(() => {
    const mq = typeof window !== 'undefined' ? window.matchMedia?.(REDUCE) : undefined;
    if (!mq) return undefined;
    const on = () => setReduced(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  return reduced;
}

/**
 * Statistic.Countdown: a Statistic counting down to `value` (a deadline).
 *
 * @param {Date|string|number} value     the deadline
 * @param {string} format                 D, H/HH, m/mm, s/ss, SSS and [text]; default 'HH:mm:ss'
 * @param {() => void} onFinish           once, when it reaches zero; also once at mount when the deadline has already passed
 * @param {(remaining: number) => void} onChange   on every tick, with the ms left
 * @param {ReactNode} finishedText        shown at zero instead of the time (default: locale "Time is up"); null keeps the time
 * @param {boolean} paused                stops the display; the deadline does not move
 * Other props (title, prefix, suffix, valueStyle, variant, icon, color, loading, ...) go to Statistic.
 */
export default function Countdown({
  Statistic,
  finishedLabel,
  timeLeft,
  value,
  format = 'HH:mm:ss',
  onFinish,
  onChange,
  finishedText,
  paused = false,
  ...rest
}: StatisticCountdownProps & { Statistic: ComponentType<StatisticProps>; finishedLabel: ReactNode; timeLeft: (d: number, h: number, m: number, s: number) => string }) {
  const end = toDate(value).getTime();
  const reduced = useReducedMotion();
  // milliseconds change 30 times a second: too much motion when the user asks for less (WCAG 2.2.2)
  const fast = /S/.test(format) && !reduced;
  const [stopped, setStopped] = useState(false);
  const now = useNow(fast ? 33 : 1000, !stopped && !paused);
  const remaining = Number.isNaN(end) ? 0 : Math.max(0, end - now);
  const done = remaining === 0;
  useEffect(() => {
    setStopped(done);
  }, [done]);

  // false at mount: a deadline that has already passed still calls onFinish once
  const finished = useRef(false);
  useEffect(() => {
    onChange?.(remaining);
    if (done && !finished.current) onFinish?.();
    finished.current = done;
  }, [remaining]); // eslint-disable-line react-hooks/exhaustive-deps

  const endText = finishedText === undefined ? finishedLabel : finishedText;
  const showEnd = done && endText !== null && endText !== false;
  // the same time in words for screen readers ("2 hours 5 minutes 33 seconds"); seconds only when the format shows them
  const total = Math.floor(remaining / 1000);
  const seconds = /s/i.test(format.replace(/\[[^\]]*\]/g, ''));
  const inWords = () => timeLeft(Math.floor(total / 86400), Math.floor(total / 3600) % 24, Math.floor(total / 60) % 60, seconds ? total % 60 : 0);
  const clock = () => (
    // role="timer" is silent while it ticks; it is read when the user reaches it
    <span role="timer">
      <span aria-hidden="true">{formatCountdown(remaining, format)}</span>
      <span className="sr-only">{inWords()}</span>
    </span>
  );
  return (
    <>
      <Statistic {...rest} value={remaining} formatter={() => (showEnd ? endText : clock())} />
      {/* announced once, politely, when the time is up; the ticking seconds are never announced */}
      <span className="sr-only" role="status">
        {done && endText !== null && endText !== false ? endText : ''}
      </span>
    </>
  );
}
