/*
 * Positioning for floating popups (Tooltip, Popover, Popconfirm, Dropdown).
 * Placement names: top, topLeft, topRight, bottom, bottomLeft, bottomRight,
 * left, leftTop, leftBottom, right, rightTop, rightBottom.
 */

/** The side of the trigger a popup sits on. */
export type Side = 'top' | 'bottom' | 'left' | 'right';
/** Where a popup sits next to its trigger. */
export type Placement = Side | 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight' | 'leftTop' | 'leftBottom' | 'rightTop' | 'rightBottom';
/** The trigger's box, e.g. from getBoundingClientRect(). */
export type AnchorRect = Pick<DOMRect, 'top' | 'left' | 'right' | 'bottom' | 'width' | 'height'>;

/** Result of computePosition(). */
export interface PopupPosition {
  top: number;
  left: number;
  /** The placement used, after a flip. */
  placement: Placement;
  side: Side;
  /** Arrow offset from the popup's left edge (top / bottom placements). */
  arrowX: number | undefined;
  /** Arrow offset from the popup's top edge (left / right placements). */
  arrowY: number | undefined;
}

const OPPOSITE: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
const MARGIN = 8; // keep this much space from the viewport edge

/** 'topLeft' -> ['top', 'Left']; 'right' -> ['right', ''] */
function split(placement: string): [Side, string] {
  const side = (['top', 'bottom', 'left', 'right'] as const).find((s) => placement.startsWith(s)) ?? 'top';
  return [side, placement.slice(side.length)];
}

function place(rect: AnchorRect, w: number, h: number, side: Side, align: string, gap: number): { top: number; left: number } {
  let top: number;
  let left: number;
  if (side === 'top' || side === 'bottom') {
    top = side === 'top' ? rect.top - gap - h : rect.bottom + gap;
    left = align === 'Left' ? rect.left : align === 'Right' ? rect.right - w : rect.left + rect.width / 2 - w / 2;
  } else {
    left = side === 'left' ? rect.left - gap - w : rect.right + gap;
    top = align === 'Top' ? rect.top : align === 'Bottom' ? rect.bottom - h : rect.top + rect.height / 2 - h / 2;
  }
  return { top, left };
}

const fits = ({ top, left }: { top: number; left: number }, w: number, h: number): boolean =>
  top >= MARGIN && left >= MARGIN && top + h <= window.innerHeight - MARGIN && left + w <= window.innerWidth - MARGIN;

/** Room between the trigger and the edge of the screen on that side, so the popup does not cover the trigger. */
const hasRoom = ({ top, left }: { top: number; left: number }, w: number, h: number, side: Side): boolean =>
  side === 'top' ? top >= MARGIN : side === 'left' ? left >= MARGIN : side === 'bottom' ? top + h <= window.innerHeight - MARGIN : left + w <= window.innerWidth - MARGIN;

/**
 * Where to put a popup of size (w, h) next to `rect`.
 * Flips to the opposite side when it does not fit, then keeps it inside the viewport. With `turn`, a popup that
 * would cover the trigger on both of those sides goes to a side at a right angle, when there is room.
 * Returns { top, left, placement, arrowX?, arrowY } (arrow offsets are relative to the popup).
 */
export function computePosition(rect: AnchorRect, w: number, h: number, placement: Placement | (string & {}) = 'top', gap = 8, turn = false): PopupPosition {
  let [side, align] = split(placement);
  let pos = place(rect, w, h, side, align, gap);
  if (!fits(pos, w, h)) {
    const flipped = place(rect, w, h, OPPOSITE[side], align, gap);
    if (fits(flipped, w, h)) {
      side = OPPOSITE[side];
      pos = flipped;
    } else if (!hasRoom(pos, w, h, side)) {
      // moving it along the edge would lay it over the trigger: any side with room is better
      if (hasRoom(flipped, w, h, OPPOSITE[side])) {
        side = OPPOSITE[side];
        pos = flipped;
      } else if (turn) {
        const across: Side[] = side === 'top' || side === 'bottom' ? ['right', 'left'] : ['top', 'bottom'];
        for (const s of across) {
          const turned = place(rect, w, h, s, '', gap);
          if (!hasRoom(turned, w, h, s)) continue;
          side = s;
          align = '';
          pos = turned;
          break;
        }
      }
    }
  }
  const left = Math.max(MARGIN, Math.min(pos.left, window.innerWidth - w - MARGIN));
  const top = Math.max(MARGIN, Math.min(pos.top, window.innerHeight - h - MARGIN));
  const clamp = (v: number, size: number) => Math.max(12, Math.min(v, size - 12));
  return {
    top,
    left,
    placement: (side + align) as Placement,
    side,
    // the arrow points at the trigger's center even when the popup was shifted to stay on screen
    arrowX: side === 'top' || side === 'bottom' ? clamp(rect.left + rect.width / 2 - left, w) : undefined,
    arrowY: side === 'left' || side === 'right' ? clamp(rect.top + rect.height / 2 - top, h) : undefined,
  };
}

/** Inline style + class for a small rotated-square arrow on the given side of the popup. */
export function arrowStyle(
  pos: Pick<PopupPosition, 'side' | 'arrowX' | 'arrowY'> | null | undefined,
  size = 8
): { style: { display: string }; className?: undefined } | { style: Partial<Record<'width' | 'height' | 'top' | 'left' | 'right' | 'bottom', number>>; className: string } {
  if (!pos) return { style: { display: 'none' } };
  const half = size / 2;
  const style = { width: size, height: size };
  // computePosition sets arrowX / arrowY for the matching sides
  const ax = pos.arrowX as number;
  const ay = pos.arrowY as number;
  if (pos.side === 'top') Object.assign(style, { bottom: -half, left: ax - half });
  if (pos.side === 'bottom') Object.assign(style, { top: -half, left: ax - half });
  if (pos.side === 'left') Object.assign(style, { right: -half, top: ay - half });
  if (pos.side === 'right') Object.assign(style, { left: -half, top: ay - half });
  return { style, className: 'absolute rotate-45' };
}
