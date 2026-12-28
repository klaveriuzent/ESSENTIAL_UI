/*
 * Compare: the logic shared by the React component and <eui-compare>, with no framework in it.
 * Two layers of the same size on top of each other (before over after); a divider at `value` percent
 * shows the before layer on one side and the after layer on the other.
 */

/** horizontal: before on the left, after on the right (the divider moves sideways); vertical: before on top. */
export type CompareLayout = 'horizontal' | 'vertical';

/** A position as a whole-ish percent 0..100 (anything else: the fallback). */
export function comparePercent(v: unknown, fallback = 50): number {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  if (typeof n !== 'number' || !Number.isFinite(n)) return fallback;
  return Math.round(Math.min(100, Math.max(0, n)) * 100) / 100;
}

/** clip-path of the before layer: only the part before the divider shows. */
export const compareClip = (value: number, layout: CompareLayout = 'horizontal'): string =>
  layout === 'vertical' ? `inset(0 0 ${100 - value}% 0)` : `inset(0 ${100 - value}% 0 0)`;

/** The position under a pointer, from the box of the compare area. */
export function pointerPercent(clientX: number, clientY: number, box: { left: number; top: number; width: number; height: number }, layout: CompareLayout = 'horizontal'): number {
  const size = layout === 'vertical' ? box.height : box.width;
  if (!(size > 0)) return 50;
  const at = layout === 'vertical' ? clientY - box.top : clientX - box.left;
  return comparePercent((at / size) * 100);
}

/**
 * The new position for a key on the handle, or null for other keys. Arrows move by `step`, PageUp / PageDown
 * by 10 steps, Home / End to the ends. Up and PageUp always go the same way: horizontal, like any slider, they
 * raise the value (the divider moves right); vertical, they move the divider up (towards before, on top).
 */
export function compareKey(key: string, value: number, step = 1, layout: CompareLayout = 'horizontal'): number | null {
  const s = step > 0 ? step : 1;
  const up = layout === 'vertical' ? -1 : 1;
  const moves: Record<string, number> = { ArrowLeft: -s, ArrowRight: s, ArrowUp: up * s, ArrowDown: -up * s, PageUp: up * s * 10, PageDown: -up * s * 10 };
  if (key in moves) return comparePercent(value + moves[key]);
  if (key === 'Home') return 0;
  if (key === 'End') return 100;
  return null;
}

/** A press that moved less than this (px) is a tap or click, not a drag. */
export const COMPARE_TAP_SLOP = 6;

/** Whether a press from (x0, y0) released at (x1, y1) was a tap: it moves the divider to that point. */
export const compareIsTap = (x0: number, y0: number, x1: number, y1: number): boolean => Math.hypot(x1 - x0, y1 - y0) < COMPARE_TAP_SLOP;

const INTERACTIVE = 'a[href],button,input,select,textarea,label,summary,iframe,video[controls],audio[controls],[contenteditable]:not([contenteditable="false"]),[tabindex],[role="button"],[role="link"],[role="slider"],[role="checkbox"],[role="menuitem"],[role="tab"],[role="textbox"]';

/**
 * Whether a tap on `target` belongs to the content (a link, button, field, map control, the handle itself) and
 * so must not move the divider. Looks from the target up to `root` only.
 */
export function compareTapIgnored(target: EventTarget | null, root: Element | null): boolean {
  const el = target as Element | null;
  if (!el || typeof el.closest !== 'function') return true;
  const hit = el.closest(INTERACTIVE);
  return !!hit && hit !== root && (!root || root.contains(hit));
}

/** A label as plain text for the screen reader text, or the fallback ("Before" / "After"). */
const sideText = (label: unknown, fallback: string): string => (typeof label === 'string' && label.trim() !== '') || typeof label === 'number' ? String(label) : fallback;

/** Screen reader value of the slider: how much of each side shows, e.g. "2024 30%, 2026 70%". */
export function compareValueText(value: number, beforeLabel: unknown, afterLabel: unknown, texts: { before?: string; after?: string } = {}): string {
  const v = Math.round(value);
  return `${sideText(beforeLabel, texts.before ?? 'Before')} ${v}%, ${sideText(afterLabel, texts.after ?? 'After')} ${100 - v}%`;
}

/** Screen reader name of the slider: the label, with both side labels when they are text ("Comparison position: 2024 / 2026"). */
export function compareName(label: string, beforeLabel: unknown, afterLabel: unknown): string {
  const b = sideText(beforeLabel, '');
  const a = sideText(afterLabel, '');
  return b && a ? `${label}: ${b} / ${a}` : label;
}
