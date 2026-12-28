/*
 * Option and text-match helpers for AutoComplete (also used by Cascader search), free of React so
 * tests/core/autocomplete.test.js can run them.
 */
import { textOf } from '../Select/textOf.ts';

/** The fields of an option read here; other fields pass through untouched. */
export interface AutoCompleteOption {
  value?: unknown;
  label?: unknown;
  disabled?: boolean;
}

/** Options as { value, label }: plain strings become { value: s, label: s }. */
export function normalizeOptions<O extends AutoCompleteOption>(options?: readonly (O | string | number)[]): (O | { value: string | number; label: string | number })[];
export function normalizeOptions<O extends AutoCompleteOption>(
  options?: readonly (O | string | number | null | undefined)[],
): (O | { value: string | number | null | undefined; label: string | number | null | undefined })[];
export function normalizeOptions<O extends AutoCompleteOption>(
  options: readonly (O | string | number | null | undefined)[] = [],
): (O | { value: string | number | null | undefined; label: string | number | null | undefined })[] {
  return options.map((o) => (o !== null && typeof o === 'object' ? { ...o, label: o.label ?? o.value } : { value: o, label: o }));
}

/** Default filter: the option's label (or value) contains the typed text, ignoring case. */
export function defaultFilter(input: unknown, option: AutoCompleteOption): boolean {
  const q = String(input ?? '').trim().toLowerCase();
  if (!q) return true;
  return (textOf(option.label) || String(option.value ?? '')).toLowerCase().includes(q);
}

/**
 * The options to show for the typed text. filterOption: true (default filter), false (all) or a
 * function (it gets the input as given, e.g. the typed string).
 */
export function filterOptions<O extends AutoCompleteOption, I = unknown>(
  options: O[],
  input: I,
  filterOption: boolean | ((input: I, option: O) => boolean) = true,
): O[] {
  if (filterOption === false) return options;
  const fn = typeof filterOption === 'function' ? filterOption : defaultFilter;
  return options.filter((o) => fn(input, o));
}

/**
 * Text split around every case-insensitive occurrence of `query`:
 * splitMatch('Baja ringan', 'ja') -> [{ text: 'Ba', match: false }, { text: 'ja', match: true }, { text: ' ringan', match: false }].
 */
export function splitMatch(text: unknown, query: unknown): { text: string; match: boolean }[] {
  const s = String(text ?? '');
  const q = String(query ?? '').trim();
  if (!q) return [{ text: s, match: false }];
  const parts: { text: string; match: boolean }[] = [];
  const lower = s.toLowerCase();
  const needle = q.toLowerCase();
  let at = 0;
  for (let i = lower.indexOf(needle); i !== -1; i = lower.indexOf(needle, at)) {
    if (i > at) parts.push({ text: s.slice(at, i), match: false });
    parts.push({ text: s.slice(i, i + q.length), match: true });
    at = i + q.length;
  }
  if (at < s.length) parts.push({ text: s.slice(at), match: false });
  return parts.length ? parts : [{ text: s, match: false }];
}

/** Next enabled index from `from` in direction `dir` (wraps); -1 when every option is disabled. */
export function nextEnabled(list: readonly ({ disabled?: boolean } | null | undefined)[], from: number, dir: number): number {
  const n = list.length;
  if (!n) return -1;
  let i = from;
  for (let k = 0; k < n; k++) {
    i = (((i + dir) % n) + n) % n;
    if (!list[i]?.disabled) return i;
  }
  return -1;
}

/** The typed text starts a word of `text` (ignoring case): at its start or after a space / sign. */
export function startsWord(text: unknown, typed: unknown): boolean {
  const q = String(typed ?? '').trim().toLowerCase();
  if (!q) return false;
  const s = String(text ?? '').toLowerCase();
  for (let i = s.indexOf(q); i !== -1; i = s.indexOf(q, i + 1)) {
    if (i === 0 || !/[\p{L}\p{N}]/u.test(s[i - 1])) return true;
  }
  return false;
}

/**
 * The option Enter picks without moving first (defaultActiveFirstOption): the first enabled option where the typed
 * text starts a word of its label or value, so Enter does not swap free text for an unrelated suggestion. -1 when the
 * typed text is empty or no option matches that way.
 */
export function firstActive(list: readonly (AutoCompleteOption | null | undefined)[], typed: unknown): number {
  if (!String(typed ?? '').trim()) return -1;
  return list.findIndex((o) => !!o && !o.disabled && (startsWord(textOf(o.label), typed) || startsWord(o.value, typed)));
}

/** What the suggestion list says: searching, failed, N suggestions, nothing found, or nothing (''). */
export type SuggestionState = 'loading' | 'error' | 'count' | 'notFound' | '';

/**
 * The state the list shows and a screen reader hears. An error wins over loading and results (the old results are
 * not shown under an error); loading wins over "nothing found"; results stay with loading (they are dimmed).
 */
export function suggestionState({ loading = false, error = false, count = 0, typed = '' }: { loading?: boolean; error?: boolean; count?: number; typed?: string }): SuggestionState {
  if (error) return 'error';
  if (loading) return 'loading';
  if (count > 0) return 'count';
  return typed.trim() !== '' ? 'notFound' : '';
}
