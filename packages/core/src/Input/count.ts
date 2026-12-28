/*
 * Input / TextArea helpers shared by every framework layer: the character count, when the count is
 * announced, the field's aria-describedby and when a status icon is shown.
 */
import type { FieldStatus } from '../recipes/field.ts';

type Segmenter = { segment(text: string): Iterable<unknown> };
let segmenter: Segmenter | null | undefined;

/**
 * Number of characters in `text` as people count them.
 * Without `maxLength`: user-perceived characters (an emoji or a letter with its accent counts once).
 * With `maxLength`: the browser's own unit (UTF-16), the one the native maxlength stops at, so the
 * count reaches the limit exactly when the field stops taking text.
 */
export function charCount(text: string | null | undefined, maxLength?: number | null): number {
  const s = text == null ? '' : String(text);
  if (maxLength != null && maxLength > 0) return s.length;
  if (segmenter === undefined) {
    const Seg = (globalThis.Intl as unknown as { Segmenter?: new (locale?: string, o?: { granularity: string }) => Segmenter }).Segmenter;
    segmenter = Seg ? new Seg(undefined, { granularity: 'grapheme' }) : null;
  }
  if (!segmenter) return Array.from(s).length;
  let n = 0;
  for (const _ of segmenter.segment(s)) n++;
  return n;
}

/**
 * True when the count is close to `maxLength`, so the characters left are worth announcing:
 * the last 10 % of the limit, at least the last 5 characters.
 */
export function countNearLimit(count: number, maxLength?: number | null): boolean {
  if (maxLength == null || !(maxLength > 0)) return false;
  return maxLength - count <= Math.max(5, Math.ceil(maxLength * 0.1));
}

/** Milliseconds of quiet typing before the characters left are announced. */
export const COUNT_ANNOUNCE_DELAY = 800;

/** Ids joined for aria-describedby (empty ones dropped), or undefined when there are none. */
export function describedBy(...ids: Array<string | null | undefined | false>): string | undefined {
  const out = ids.filter((id): id is string => typeof id === 'string' && id.trim() !== '').join(' ');
  return out || undefined;
}

/**
 * Whether the field shows its own status icon: a status is set, and nothing else tells it in words
 * (no aria-describedby from the app or a form item, and the status is not a form item's).
 */
export function showStatusIcon(status: FieldStatus | undefined, hasDescription: boolean): boolean {
  return (status === 'error' || status === 'warning') && !hasDescription;
}
