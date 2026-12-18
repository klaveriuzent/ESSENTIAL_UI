/*
 * Zoom of a schedule's timeline (SCurveSchedule): the period columns get wider or narrower, the fixed columns on
 * the left stay as they are. Pure math shared by every framework layer: the zoom levels, the step to the next
 * one, the column width at a zoom, the zoom that fills a box, the scroll that keeps one spot under the pointer,
 * and how much text a column of a given width still has room for.
 */

/** The zoom levels when none are given: 50% to 200%. */
export const SCHEDULE_ZOOM_LEVELS: readonly number[] = [0.5, 0.75, 1, 1.25, 1.5, 2];

const EPS = 1e-6;

/** The levels sorted, without duplicates and without values that are not positive numbers. */
export function zoomLevels(levels?: readonly number[] | null): number[] {
  const list = (levels?.length ? levels : SCHEDULE_ZOOM_LEVELS).filter((v) => Number.isFinite(v) && v > 0);
  const sorted = [...new Set(list)].sort((a, b) => a - b);
  return sorted.length ? sorted : [1];
}

/** A zoom kept between the smallest and the largest level. */
export function clampZoom(zoom: number, levels?: readonly number[] | null): number {
  const list = zoomLevels(levels);
  if (!Number.isFinite(zoom) || zoom <= 0) return list.includes(1) ? 1 : list[0];
  return Math.min(list[list.length - 1], Math.max(list[0], zoom));
}

/**
 * The next level up (direction 1) or down (-1) from a zoom, which need not be a level itself (e.g. 0.83 after
 * fitting goes up to 1 and down to 0.75); the same zoom when there is none further that way.
 */
export function stepZoom(zoom: number, direction: 1 | -1, levels?: readonly number[] | null): number {
  const list = zoomLevels(levels);
  const next = direction > 0 ? list.find((l) => l > zoom + EPS) : [...list].reverse().find((l) => l < zoom - EPS);
  return next ?? zoom;
}

/** Whether a step up (1) or down (-1) is still possible. */
export function canStepZoom(zoom: number, direction: 1 | -1, levels?: readonly number[] | null): boolean {
  return stepZoom(zoom, direction, levels) !== zoom;
}

/** The width (whole px, at least 1) of a period column at a zoom. */
export function zoomedColumnWidth(columnWidth: number, zoom: number): number {
  return Math.max(1, Math.round(columnWidth * zoom));
}

/**
 * The zoom at which `periods` columns fill `available` px (the box width minus the fixed columns and the
 * scale), rounded down to a whole percent and kept within the levels.
 */
export function fitZoom(available: number, periods: number, columnWidth: number, levels?: readonly number[] | null): number {
  if (!(available > 0) || !(periods > 0) || !(columnWidth > 0)) return clampZoom(1, levels);
  return clampZoom(Math.max(0.01, Math.floor((available / (periods * columnWidth)) * 100 + EPS) / 100), levels);
}

/** Where to scroll after a zoom so the timeline spot at `pointer` stays put. */
export interface ZoomAnchor {
  /** scrollLeft of the scroll box before the zoom. */
  scrollLeft: number;
  /** The pointer's x inside the scroll box's view (px from its left edge). */
  pointer: number;
  /** Width of the fixed columns, which cover the left of the view; a pointer over them holds the first visible period. */
  lead: number;
  /** Period column width before and after the zoom. */
  before: number;
  after: number;
}

/** The scrollLeft after a zoom that keeps the period spot under the pointer in place (never below 0). */
export function zoomScrollLeft({ scrollLeft, pointer, lead, before, after }: ZoomAnchor): number {
  if (!(before > 0) || !(after > 0)) return Math.max(0, scrollLeft);
  const at = Math.max(lead, pointer) - lead; // the pointer's place in the visible part of the timeline
  const offset = scrollLeft + at; // ... and in the whole timeline
  return Math.max(0, (offset * after) / before - at);
}

/** How much text a period column of `width` px has room for. */
export interface ScheduleZoomDetail {
  /** The dates row: both days ('range'), only the first day ('day') or nothing ('none'). */
  dates: 'range' | 'day' | 'none';
  /** Whether the numbers in the cells fit (with `precision` decimals); without room they stay for screen readers and titles. */
  values: boolean;
}

/** What a period column of `width` px still shows (text at 11px). */
export function scheduleZoomDetail(width: number, precision = 3): ScheduleZoomDetail {
  return {
    dates: width >= 40 ? 'range' : width >= 18 ? 'day' : 'none',
    // "12.345": two digits, the point and the decimals, ~6px each, plus the cell's padding
    values: width >= (Math.max(0, precision) + 3) * 6 + 6,
  };
}

/** The month header's form for a span of `width` px: 'long' (January 2027), 'short' (Jan 27), 'narrow' (Jan) or 'none'. */
export function scheduleMonthLabel(width: number): 'long' | 'short' | 'narrow' | 'none' {
  return width >= 96 ? 'long' : width >= 52 ? 'short' : width >= 28 ? 'narrow' : 'none';
}
