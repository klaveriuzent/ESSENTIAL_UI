/*
 * Token helpers for TagInput, free of React so tests/core/taginput.test.js can run them.
 */

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Text cut at any of the separators (a new line always counts), trimmed, empty parts dropped. */
export function splitTokens(text: unknown, separators: string[] = [',']): string[] {
  const seps = [...new Set([...separators, '\n', '\r'])].filter(Boolean);
  const re = new RegExp(seps.map(escape).join('|'));
  return String(text ?? '')
    .split(re)
    .map((t) => t.trim())
    .filter(Boolean);
}

/** True when the text holds one of the separators (so it should be cut into tags right away). */
export const hasSeparator = (text: unknown, separators: string[] = [',']): boolean => [...separators, '\n'].some((s) => s && String(text).includes(s));

/** A token addTags did not add, and why. */
export interface RejectedTag {
  value: string;
  reason: 'invalid' | 'duplicate' | 'max';
  message?: string;
}

/**
 * Adds tokens to the current tags.
 * Returns { tags, added, rejected: [{ value, reason: 'invalid' | 'duplicate' | 'max' }] }.
 * validate(value) returns true (ok), false or a message string (rejected as 'invalid').
 */
export function addTags(
  current: string[] = [],
  tokens: string[] = [],
  {
    validate,
    maxCount,
    caseSensitive = false,
  }: { validate?: (value: string) => boolean | string | undefined; maxCount?: number; caseSensitive?: boolean } = {},
): { tags: string[]; added: string[]; rejected: RejectedTag[] } {
  const tags = [...current];
  const added: string[] = [];
  const rejected: RejectedTag[] = [];
  const key = (v: string): string => (caseSensitive ? v : v.toLowerCase());
  const seen = new Set(tags.map(key));
  for (const value of tokens) {
    if (seen.has(key(value))) rejected.push({ value, reason: 'duplicate' });
    else if (maxCount !== undefined && tags.length >= maxCount) rejected.push({ value, reason: 'max' });
    else {
      const ok = validate ? validate(value) : true;
      if (ok !== true && ok !== undefined) rejected.push({ value, reason: 'invalid', message: typeof ok === 'string' ? ok : undefined });
      else {
        tags.push(value);
        added.push(value);
        seen.add(key(value));
      }
    }
  }
  return { tags, added, rejected };
}

/** Simple e-mail check for validate={isEmail}. */
export const isEmail = (v: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** Texts rejectionMessage needs (the TagInput locale has them all). */
export interface RejectionTexts {
  duplicate: (tag: string) => string;
  invalid: (tag: string) => string;
  max: (n: number) => string;
  duplicates: (n: number) => string;
  invalids: (n: number) => string;
  overflow: (n: number, max: number) => string;
}

/**
 * One message for every rejected entry, grouped by reason ("2 entries are already in the list. ...").
 * One entry of a reason keeps its own message (validate's message, or the single text).
 * `alert` is true when an entry is invalid: that part is urgent; duplicates and overflow are not.
 * Null when nothing was rejected.
 */
export function rejectionMessage(rejected: RejectedTag[], maxCount: number | undefined, texts: RejectionTexts): { text: string; alert: boolean } | null {
  if (!rejected.length) return null;
  const of = (reason: RejectedTag['reason']) => rejected.filter((r) => r.reason === reason);
  const invalid = of('invalid');
  const duplicate = of('duplicate');
  const over = of('max');
  const parts: string[] = [];
  if (invalid.length === 1) parts.push(invalid[0].message ?? texts.invalid(invalid[0].value));
  else if (invalid.length > 1) {
    // the same message from validate for every entry says what to fix; otherwise count them
    const msg = invalid[0].message;
    parts.push(msg && invalid.every((r) => r.message === msg) ? `${texts.invalids(invalid.length)}: ${msg}` : texts.invalids(invalid.length));
  }
  if (duplicate.length === 1) parts.push(texts.duplicate(duplicate[0].value));
  else if (duplicate.length > 1) parts.push(texts.duplicates(duplicate.length));
  if (over.length === 1) parts.push(texts.max(maxCount ?? 0));
  else if (over.length > 1) parts.push(texts.overflow(over.length, maxCount ?? 0));
  const text = parts.length === 1 ? parts[0] : parts.map((p) => p.replace(/[.\s]+$/, '')).join('. ');
  return { text, alert: invalid.length > 0 };
}

/** The rejected entries that stay in the field to fix or to add later: invalid ones and those over the limit. Duplicates are dropped. */
export const leftoverText = (rejected: RejectedTag[]): string =>
  rejected
    .filter((r) => r.reason !== 'duplicate')
    .map((r) => r.value)
    .join(', ');

/** Index of the tag `value` would duplicate, or -1. */
export function duplicateIndex(tags: string[], value: string, caseSensitive = false): number {
  const key = (v: string): string => (caseSensitive ? v : v.toLowerCase());
  return tags.findIndex((t) => key(t) === key(value));
}

/** `tags` with `tag` put back at `index` (clamped to the list). */
export function insertTag(tags: string[], tag: string, index: number): string[] {
  const at = Math.max(0, Math.min(Number.isFinite(index) ? index : tags.length, tags.length));
  return [...tags.slice(0, at), tag, ...tags.slice(at)];
}
