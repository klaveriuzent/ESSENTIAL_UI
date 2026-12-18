/*
 * Press-and-hold, shared by the React and Web Components buttons: a progress from 0 to 1 that rises
 * while the button is held and, when it is let go early, runs back (reset), stays (pause) or runs back
 * at the holding speed (drain). Reaching 1 completes the hold. Plus the fill's inline style and the
 * text shown while holding.
 */

/** Which way the fill grows: toward the right, left, top or bottom edge, or out from the middle. */
export type HoldDirection = 'right' | 'left' | 'up' | 'down' | 'center';

/** What happens when the button is let go early: back to empty quickly, stay where it is, or run back at the holding speed. */
export type HoldRelease = 'reset' | 'pause' | 'drain';

/** Settings of a press-and-hold button (the framework layers add their text and callbacks). */
export interface HoldOptions {
  /** How long to hold, in ms. @default 1000 */
  duration?: number;
  /** Which way the fill grows. @default 'right' */
  direction?: HoldDirection;
  /** Fill color, any CSS color. @default the text color at 25% */
  color?: string;
  /** Letting go early: reset, pause or drain. @default 'reset' */
  release?: HoldRelease;
  /** Short vibration when the hold completes, where the device supports it. @default true */
  vibrate?: boolean;
}

/** HoldOptions with every setting filled in. */
export interface HoldSettings {
  duration: number;
  direction: HoldDirection;
  color: string | undefined;
  release: HoldRelease;
  vibrate: boolean;
}

export const HOLD_DURATION = 1000;
/** How long a reset takes to run back from full, in ms. */
const RESET_MS = 200;
const DIRECTIONS: HoldDirection[] = ['right', 'left', 'up', 'down', 'center'];
const RELEASES: HoldRelease[] = ['reset', 'pause', 'drain'];

/**
 * The settings of a `hold` value: a number (the duration in ms), true / '' (the defaults), or an
 * object. Anything else (0, false, null, undefined) means no hold: null.
 */
export function holdSettings(hold: unknown): HoldSettings | null {
  let o: HoldOptions;
  if (typeof hold === 'number') {
    if (!(hold > 0)) return null;
    o = { duration: hold };
  } else if (hold === true || hold === '' || hold === 'true') o = {};
  else if (typeof hold === 'string' && Number(hold) > 0) o = { duration: Number(hold) };
  else if (hold && typeof hold === 'object') o = hold as HoldOptions;
  else return null;
  const duration = Number(o.duration);
  return {
    duration: duration > 0 ? duration : HOLD_DURATION,
    direction: DIRECTIONS.includes(o.direction as HoldDirection) ? (o.direction as HoldDirection) : 'right',
    color: typeof o.color === 'string' && o.color ? o.color : undefined,
    release: RELEASES.includes(o.release as HoldRelease) ? (o.release as HoldRelease) : 'reset',
    vibrate: o.vibrate !== false,
  };
}

// progress kept to 0..1 (NaN counts as 0)
const clamp01 = (progress: number): number => Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));

/**
 * Inline style of the fill at a progress (0..1): a clip that grows the chosen way, in the chosen color.
 */
export function holdFillStyle(progress: number, direction: HoldDirection = 'right', color?: string): { clipPath: string; background: string } {
  const p = clamp01(progress);
  const rest = `${Math.round((1 - p) * 10000) / 100}%`;
  const clipPath =
    direction === 'center'
      ? `circle(${Math.round(p * 7100) / 100}% at 50% 50%)` // 71% reaches the corners
      : direction === 'left'
        ? `inset(0 0 0 ${rest})`
        : direction === 'up'
          ? `inset(${rest} 0 0 0)`
          : direction === 'down'
            ? `inset(0 0 ${rest} 0)`
            : `inset(0 ${rest} 0 0)`;
  return { clipPath, background: color ?? 'color-mix(in srgb, currentColor 25%, transparent)' };
}

/** Percent done and seconds left, for the text shown while holding. */
export interface HoldState {
  /** 0 to 100 */
  percent: number;
  /** seconds left, one decimal */
  remaining: number;
}

// whole percent rounded down, so 100 only once the hold is complete (not at 0.995); the small
// epsilon keeps float noise such as 0.29 * 100 = 28.999... at 29
const percentOf = (progress: number): number => {
  const p = clamp01(progress);
  return p >= 1 ? 100 : Math.min(99, Math.floor(p * 100 + 1e-9));
};

export function holdState(progress: number, duration: number): HoldState {
  const p = clamp01(progress);
  return { percent: percentOf(p), remaining: Math.round(((1 - p) * duration) / 100) / 10 };
}

/** A text template with {percent} and {seconds} filled in, e.g. 'Hold… {seconds}s'. */
export function holdText(template: string, state: HoldState): string {
  return template.replace(/\{percent\}/g, String(state.percent)).replace(/\{seconds\}/g, state.remaining.toFixed(1));
}

export interface HoldCallbacks {
  /** The progress moved, or holding started / stopped: redraw. */
  onChange: (progress: number, holding: boolean) => void;
  /** Holding started. */
  onStart?: () => void;
  /** Let go before the end, at this percent. */
  onCancel?: (percent: number) => void;
  /** The percent (0 to 100, whole numbers) changed. */
  onProgress?: (percent: number) => void;
  /** The hold reached the end. */
  onComplete: () => void;
}

export interface Hold {
  /** Start (or go on) holding. */
  press: () => void;
  /** Let go. */
  release: () => void;
  /** Stop at once and empty the fill, e.g. when the button turns disabled. */
  reset: () => void;
  /** Stop the frames (unmount). */
  destroy: () => void;
  readonly progress: number;
  readonly holding: boolean;
}

/**
 * The hold of one button. `settings` is read on every frame, so changed props apply at once.
 */
export function createHold(settings: () => HoldSettings, cb: HoldCallbacks): Hold {
  let progress = 0;
  let holding = false;
  let frame = 0;
  let last = -1; // time of the previous frame; -1 = the next frame starts the clock
  let percent = 0;

  const report = () => {
    cb.onChange(progress, holding);
    const p = percentOf(progress);
    if (p !== percent) {
      percent = p;
      cb.onProgress?.(p);
    }
  };
  const schedule = () => {
    if (!frame && typeof requestAnimationFrame !== 'undefined') frame = requestAnimationFrame(tick);
  };
  const stop = () => {
    if (frame && typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(frame);
    frame = 0;
  };

  function tick(now: number) {
    frame = 0;
    const s = settings();
    const dt = last < 0 ? 0 : Math.max(0, now - last);
    last = now;
    if (holding) progress = Math.min(1, progress + dt / s.duration);
    else if (s.release === 'drain') progress = Math.max(0, progress - dt / s.duration);
    else if (s.release === 'reset') progress = Math.max(0, progress - dt / RESET_MS);
    if (holding && progress >= 1) {
      holding = false;
      progress = 0;
      last = -1;
      report();
      if (s.vibrate) {
        try {
          navigator.vibrate?.(15);
        } catch {
          // not allowed here: no vibration
        }
      }
      cb.onComplete();
      return;
    }
    report();
    if (holding || (progress > 0 && s.release !== 'pause')) schedule();
    else last = -1;
  }

  return {
    press() {
      if (holding) return;
      holding = true;
      last = -1;
      cb.onStart?.();
      cb.onChange(progress, true);
      stop();
      schedule();
    },
    release() {
      if (!holding) return;
      holding = false;
      cb.onCancel?.(percentOf(progress));
      cb.onChange(progress, false);
      last = -1;
      stop();
      schedule();
    },
    reset() {
      stop();
      const changed = holding || progress > 0;
      holding = false;
      progress = 0;
      last = -1;
      if (changed) report();
    },
    destroy() {
      stop();
      holding = false;
    },
    get progress() {
      return progress;
    },
    get holding() {
      return holding;
    },
  };
}
