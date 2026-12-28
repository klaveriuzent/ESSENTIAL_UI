/*
 * Affix math: whether content sticks to the top or bottom of its scroll area, and where.
 * Pure function on rectangles, so every framework layer (and the tests) share it; plus the scroll padding
 * that keeps a focused field from hiding behind the stuck content.
 */

export interface AffixRect {
  top: number;
  bottom: number;
  /** Width, used with maxCoverage. */
  width?: number;
}

export interface AffixState {
  /** Stuck or not. */
  affixed: boolean;
  /** Fixed-position offsets in viewport pixels when stuck. */
  top?: number;
  bottom?: number;
}

export interface AffixOptions {
  /**
   * The largest share (0–1) of the scroll area the stuck content may cover; content that would cover more
   * (e.g. when zoomed in on a small screen) scrolls with the page instead. 1 or more: always stick.
   */
  maxCoverage?: number;
}

/** Default share of the scroll area stuck content may cover. */
export const AFFIX_MAX_COVERAGE = 0.25;

/** Whether content of this size may stick in this area (true when a size is unknown). */
export function affixFits(content: AffixRect, target: AffixRect, maxCoverage: number = AFFIX_MAX_COVERAGE): boolean {
  if (!(maxCoverage < 1)) return true;
  const areaH = target.bottom - target.top;
  const h = content.bottom - content.top;
  if (!(areaH > 0) || !(h > 0)) return true;
  const share = content.width && target.width ? (h * Math.min(content.width, target.width)) / (areaH * target.width) : h / areaH;
  return share <= Math.max(0, maxCoverage);
}

/**
 * Where the content goes.
 * @param placeholder The rectangle of the content's normal place in the page.
 * @param target The rectangle of the scroll area (the window: { top: 0, bottom: innerHeight }).
 * @param viewportHeight window.innerHeight, to turn a bottom edge into a CSS `bottom`.
 * @param offsetTop Stick when the content would go higher than this distance from the area's top.
 * @param offsetBottom Stick when the content would go lower than this distance from the area's bottom.
 * @param options maxCoverage: content too large for the area does not stick (left out: no limit).
 */
export function affixState(placeholder: AffixRect, target: AffixRect, viewportHeight: number, offsetTop?: number, offsetBottom?: number, options?: AffixOptions): AffixState {
  if (options?.maxCoverage !== undefined && !affixFits(placeholder, target, options.maxCoverage)) return { affixed: false };
  const useTop = offsetTop !== undefined || offsetBottom === undefined;
  const top = offsetTop ?? 0;
  if (useTop && placeholder.top - target.top < top) return { affixed: true, top: target.top + top };
  if (offsetBottom !== undefined && target.bottom - placeholder.bottom < offsetBottom) {
    return { affixed: true, bottom: viewportHeight - target.bottom + offsetBottom };
  }
  return { affixed: false };
}

/** Room one stuck element needs at the top or bottom of its scroll area (px). */
export interface ScrollRoom {
  top?: number;
  bottom?: number;
}

const rooms = new WeakMap<HTMLElement, { base: { top: string; bottom: string }; owners: Map<object, ScrollRoom> }>();

/**
 * Reserves (or, with null, gives back) room at the edges of a scroll area through `scroll-padding`, so the
 * browser scrolls a focused field clear of stuck content. Several owners on one area: the largest wins; the
 * area's own inline value comes back when the last owner leaves.
 */
export function reserveScrollRoom(area: HTMLElement, owner: object, room: ScrollRoom | null): void {
  let entry = rooms.get(area);
  if (!room) {
    if (!entry?.owners.delete(owner)) return;
  } else {
    if (!entry) {
      entry = { base: { top: area.style.scrollPaddingTop, bottom: area.style.scrollPaddingBottom }, owners: new Map() };
      rooms.set(area, entry);
    }
    entry.owners.set(owner, room);
  }
  let top = 0;
  let bottom = 0;
  for (const r of entry.owners.values()) {
    top = Math.max(top, r.top ?? 0);
    bottom = Math.max(bottom, r.bottom ?? 0);
  }
  area.style.scrollPaddingTop = top > 0 ? `${Math.ceil(top)}px` : entry.base.top;
  area.style.scrollPaddingBottom = bottom > 0 ? `${Math.ceil(bottom)}px` : entry.base.bottom;
  if (!entry.owners.size) rooms.delete(area);
}
