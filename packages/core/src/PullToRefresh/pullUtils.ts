/*
 * Pull math for PullToRefresh, kept free of React so tests/core/mobile.test.js can run it.
 */

/**
 * Indicator distance for a finger pulled `dy` px: half speed at first, slowing towards `max`
 * so it never runs away.
 */
export function pullDistance(dy: number, max = 120): number {
  if (dy <= 0 || max <= 0) return 0;
  return max * (1 - Math.exp((-0.5 * dy) / max));
}

/** The indicator's state (see pullState). */
export type PullState = 'idle' | 'pull' | 'release' | 'refreshing' | 'done';

/**
 * The indicator's state.
 * 'idle' | 'pull' (not far enough yet) | 'release' (let go to refresh) | 'refreshing' | 'done'
 */
export function pullState({
  distance = 0,
  threshold = 64,
  refreshing = false,
  done = false,
}: {
  distance?: number;
  threshold?: number;
  refreshing?: boolean;
  done?: boolean;
}): PullState {
  if (refreshing) return 'refreshing';
  if (done) return 'done';
  if (distance <= 0) return 'idle';
  return distance >= threshold ? 'release' : 'pull';
}

/** Share of the way to the threshold, 0..1 (drives the arrow / spinner rotation). */
export const pullProgress = (distance: number, threshold = 64): number => (threshold > 0 ? Math.min(1, Math.max(0, distance / threshold)) : 0);

/**
 * What a fresh touch movement of (dx, dy) px from where it started means:
 * 'wait' (too small to tell), 'pull' (mostly down) or 'cancel' (up, or mostly sideways, e.g. a row swipe).
 */
export function pullIntent(dx: number, dy: number, slop = 4): 'wait' | 'pull' | 'cancel' {
  if (dy < 0) return 'cancel';
  if (Math.abs(dx) > dy && Math.abs(dx) >= slop) return 'cancel';
  return dy < slop ? 'wait' : 'pull';
}

/** True when `target` sits in an area inside `root` that is scrolled down: a drag down scrolls that area back up first. */
export function inScrolledArea(target: EventTarget | null, root: Element): boolean {
  for (let el = target instanceof Element ? target : null; el && el !== root; el = el.parentElement) if (el.scrollTop > 0) return true;
  return false;
}

/** The error a refresh gets when it runs past its time limit. */
export class PullTimeoutError extends Error {
  constructor(ms: number) {
    super(`Refresh took longer than ${ms} ms`);
    this.name = 'PullTimeoutError';
  }
}

/**
 * Settles like `task`, or rejects with a PullTimeoutError after `ms` (0 or less: no limit).
 * The timer is always cleared, so nothing fires after it settles.
 */
export function withTimeout<T>(task: PromiseLike<T> | T, ms: number): Promise<T> {
  const run = Promise.resolve(task);
  if (!(ms > 0) || !Number.isFinite(ms)) return run;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new PullTimeoutError(ms)), ms);
  });
  return Promise.race([run, limit]).finally(() => clearTimeout(timer));
}
