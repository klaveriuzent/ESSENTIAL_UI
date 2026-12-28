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

/** Wait (ms) before the bar shows, so quick loads don't flash it. */
export const DELAY_MS = 200;
/** Once shown, the bar stays at least this long (ms), so it never blinks. */
export const MIN_SHOWN_MS = 300;
/** A failed load keeps the red bar this long (ms) instead of fading out like a success. */
export const ERROR_MS = 2000;
/** After this long (ms) the bar counts as stuck: it turns to the warning color and says so. */
export const TIMEOUT_MS = 30000;
/** Screen readers hear "Loading…" only when loading lasts longer than this (ms). */
export const ANNOUNCE_MS = 1000;

/** How long (ms) the bar must still stay up when loading ends after `shownMs` on screen. */
export function holdMs(shownMs: number, minMs: number = MIN_SHOWN_MS): number {
  return Math.max(0, Math.round(minMs - shownMs));
}

/**
 * Counter for several loads at once (start / done / error). `active` is how many still run; `failed`
 * is set when one of the current batch failed. A start after the batch ended begins a new batch.
 */
export interface LoadCount {
  active: number;
  failed: boolean;
}

export const LOAD_IDLE: LoadCount = { active: 0, failed: false };

export function countStart(s: LoadCount): LoadCount {
  return { active: s.active + 1, failed: s.active > 0 ? s.failed : false };
}

export function countDone(s: LoadCount): LoadCount {
  return s.active > 0 ? { active: s.active - 1, failed: s.failed } : s;
}

export function countError(s: LoadCount): LoadCount {
  return { active: Math.max(0, s.active - 1), failed: true };
}
