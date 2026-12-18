// Progress math for LoadingBar (plain .js so node:test can check it).

/** Where the bar starts when loading begins (percent). */
export const START = 8;
/** The bar never reaches this while still loading: the last stretch is left for "done". */
export const CEILING = 94;

/**
 * One trickle step: fast at first, slower and slower, never past CEILING. The real duration of a
 * request is unknown, so the bar only shows that something is happening and roughly how long.
 */
export function trickle(percent: number): number {
  if (percent >= CEILING) return percent;
  const step = percent < 20 ? 10 : percent < 50 ? 4 : percent < 80 ? 2 : 0.5;
  return Math.min(CEILING, percent + step);
}

/** Speed (percent per second) of a bar that follows real progress: the same pace all the way. */
export const PACE = 35;
/** Slow creep (percent per second) while no new progress comes, so the bar never looks stuck. */
export const CREEP = 1.5;
/** How far (percent) the creep may run ahead of the real progress. */
export const CREEP_AHEAD = 8;

/**
 * One step (dt seconds) of a bar that follows real progress (`target`, 0-100): it moves toward it at
 * one steady pace, neither rushing at the start nor jumping at the end, and creeps slowly while it
 * waits. It stays between START and CEILING while loading; the last stretch is left for "done".
 */
export function approach(shown: number, target: number, dt: number): number {
  const goal = Math.min(CEILING, Math.max(START, target));
  if (shown < goal) return Math.min(goal, shown + PACE * dt);
  const creepTo = Math.min(CEILING, goal + CREEP_AHEAD);
  return shown < creepTo ? Math.min(creepTo, shown + CREEP * dt) : shown;
}

/**
 * How long (ms) the bar takes to fill the rest when loading ends: about the same pace, but at most
 * half a second, so the page is never kept waiting for the bar.
 */
export function finishMs(shown: number): number {
  return Math.round(Math.min(500, Math.max(150, ((100 - shown) / PACE) * 1000)));
}
