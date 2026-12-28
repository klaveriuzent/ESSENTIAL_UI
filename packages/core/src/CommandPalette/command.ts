/*
 * CommandPalette logic shared by every framework layer: ranking commands against what was typed,
 * grouping them, and keyboard shortcuts ("mod+k" = Ctrl+K, or Cmd+K on a Mac).
 */

/** What the ranking reads from a command. */
export interface CommandLike {
  key: string;
  /** Text shown (and matched first). */
  label?: unknown;
  /** Text used for matching when the label is not plain text. */
  text?: string;
  description?: unknown;
  keywords?: readonly string[];
  group?: string;
  disabled?: boolean;
}

/** A ranked command with the part of its text that matched (start, end), for highlighting. */
export interface CommandMatch<T> {
  item: T;
  score: number;
  /** [start, end) in labelText that matched, or null. */
  range: [number, number] | null;
  labelText: string;
}

const norm = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/** The plain text of a label: strings and numbers as is, anything else ''. */
export const plainText = (v: unknown): string => (typeof v === 'string' || typeof v === 'number' ? String(v) : '');

/** True when every character of `q` appears in `text` in order ("pr bru" finds "PR baru"). */
export function subsequence(text: string, q: string): boolean {
  let i = 0;
  for (const ch of text) if (ch === q[i]) i++;
  return i === q.length;
}

/**
 * Ranks the commands for a query. Empty query: every enabled-or-not command in its given order.
 * Scores: label starts with the query 100, a word of the label starts with it 80, the label holds it 60,
 * a keyword holds it 50, the description holds it 30, the label holds its letters in order 10.
 * Every word of a multi-word query must match somewhere (label, keywords or description).
 */
export function rankCommands<T extends CommandLike>(items: readonly T[], query: string, limit = 50): CommandMatch<T>[] {
  const q = norm(query.trim());
  const out: CommandMatch<T>[] = [];
  for (const item of items) {
    const labelText = item.text ?? plainText(item.label);
    if (!q) {
      out.push({ item, score: 0, range: null, labelText });
      continue;
    }
    const label = norm(labelText);
    const keywords = (item.keywords ?? []).map(norm);
    const description = norm(plainText(item.description));
    const words = q.split(/\s+/);
    const all = `${label} ${keywords.join(' ')} ${description}`;
    if (words.length > 1 && !words.every((w) => all.includes(w))) {
      if (!subsequence(label, q.replace(/\s+/g, ''))) continue;
    }
    let score = 0;
    let range: [number, number] | null = null;
    const at = label.indexOf(q);
    if (at === 0) score = 100;
    else if (at > 0 && /[\s\-_/.(]/.test(label[at - 1])) score = 80;
    else if (at > 0) score = 60;
    if (at >= 0) range = [at, at + q.length];
    else if (keywords.some((k) => k.includes(q))) score = 50;
    else if (description.includes(q)) score = 30;
    else if (words.length > 1 && words.every((w) => all.includes(w))) score = 40;
    else if (subsequence(label, q.replace(/\s+/g, ''))) score = 10;
    if (score) out.push({ item, score, range, labelText });
  }
  if (q) out.sort((a, b) => b.score - a.score || Number(!!a.item.disabled) - Number(!!b.item.disabled));
  return out.slice(0, Math.max(1, limit));
}

/** Groups matches by `group`, keeping the order in which groups first appear. Ungrouped ones form one group with name ''. */
export function groupCommands<T extends CommandLike>(matches: readonly CommandMatch<T>[]): { group: string; matches: CommandMatch<T>[] }[] {
  const order: string[] = [];
  const by = new Map<string, CommandMatch<T>[]>();
  for (const m of matches) {
    const g = m.item.group ?? '';
    if (!by.has(g)) {
      by.set(g, []);
      order.push(g);
    }
    by.get(g)!.push(m);
  }
  return order.map((group) => ({ group, matches: by.get(group)! }));
}

/** The next enabled index from `from` going `step` (+1 / -1), wrapping; -1 when none is enabled. */
export function nextEnabled(list: readonly { disabled?: boolean }[], from: number, step: 1 | -1): number {
  const n = list.length;
  for (let i = 1; i <= n; i++) {
    const at = (((from + step * i) % n) + n) % n;
    if (!list[at].disabled) return at;
  }
  return -1;
}

/** A parsed shortcut. `mod` is Ctrl, or Cmd on a Mac. */
export interface Hotkey {
  key: string;
  mod: boolean;
  ctrl: boolean;
  meta: boolean;
  shift: boolean;
  alt: boolean;
}

/** Parses "mod+k", "ctrl+shift+p", "/" (case and spaces ignored). */
export function parseHotkey(text: string): Hotkey | null {
  const parts = String(text ?? '')
    .toLowerCase()
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean);
  if (!parts.length) return null;
  const key = parts[parts.length - 1];
  const mods = new Set(parts.slice(0, -1));
  return { key, mod: mods.has('mod'), ctrl: mods.has('ctrl') || mods.has('control'), meta: mods.has('meta') || mods.has('cmd'), shift: mods.has('shift'), alt: mods.has('alt') || mods.has('option') };
}

/** The physical key code of a one-letter or one-digit hotkey key ("k" -> "KeyK", "1" -> "Digit1"), or ''. */
function codeOf(key: string): string {
  if (/^[a-z]$/.test(key)) return `Key${key.toUpperCase()}`;
  if (/^[0-9]$/.test(key)) return `Digit${key}`;
  return '';
}

/**
 * Whether a keydown matches a shortcut. The key is compared by the character it types; on a keyboard layout
 * that types no Latin letter there (Cyrillic, Greek, Arabic...), the physical key (`e.code`) is used instead,
 * so Ctrl+K still works. A Latin layout such as Dvorak keeps its own letters.
 */
export function matchHotkey(e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'> & { code?: string }, hotkey: Hotkey | null, mac = false): boolean {
  if (!hotkey || !e.key) return false;
  const wantCtrl = hotkey.ctrl || (hotkey.mod && !mac);
  const wantMeta = hotkey.meta || (hotkey.mod && mac);
  if (!!e.ctrlKey !== wantCtrl || !!e.metaKey !== wantMeta || !!e.shiftKey !== hotkey.shift || !!e.altKey !== hotkey.alt) return false;
  const key = e.key.toLowerCase();
  if (key === hotkey.key) return true;
  // a single character that is not plain ASCII: a non-Latin layout, fall back to the physical key
  const code = codeOf(hotkey.key);
  return !!code && key.length === 1 && key.charCodeAt(0) > 127 && e.code === code;
}

/** Whether the shortcut has Ctrl, Cmd or Alt in it (so it can't be typed as text). */
export function hotkeyHasModifier(hotkey: Hotkey | null): boolean {
  return !!hotkey && (hotkey.mod || hotkey.ctrl || hotkey.meta || hotkey.alt);
}

/** Whether keys pressed in this element type text: inputs that take text, textarea, select, contenteditable. */
export function isTypingTarget(target: unknown): boolean {
  const el = target as { tagName?: string; type?: string; isContentEditable?: boolean; readOnly?: boolean } | null;
  if (!el || typeof el !== 'object') return false;
  if (el.isContentEditable) return true;
  const tag = String(el.tagName ?? '').toUpperCase();
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag !== 'INPUT') return false;
  const type = String(el.type ?? 'text').toLowerCase();
  return !['button', 'submit', 'reset', 'checkbox', 'radio', 'range', 'color', 'file', 'image', 'hidden'].includes(type);
}

/** What the page-wide hotkey listener should do with a keydown: 'toggle' the palette, 'block' it (a held key: keep the browser's own action away) or 'skip'. */
export function hotkeyAction(
  e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'> & { code?: string; repeat?: boolean; defaultPrevented?: boolean; isComposing?: boolean; target?: unknown },
  hotkey: Hotkey | null,
  mac = false
): 'toggle' | 'block' | 'skip' {
  // another handler (an editor's own Ctrl+K) already took it, or an IME is composing
  if (e.defaultPrevented || e.isComposing) return 'skip';
  if (!matchHotkey(e, hotkey, mac)) return 'skip';
  // "/" or "?" without Ctrl / Cmd / Alt is plain typing inside a text field
  if (!hotkeyHasModifier(hotkey) && isTypingTarget(e.target)) return 'skip';
  // holding the keys down must not open and close it again and again
  return e.repeat ? 'block' : 'toggle';
}

/** The ARIA name of a shortcut for aria-keyshortcuts: "mod+k" -> "Control+K" ("Meta+K" on a Mac). */
export function ariaKeyShortcut(text: string, mac = false): string {
  const names: Record<string, string> = { mod: mac ? 'Meta' : 'Control', ctrl: 'Control', control: 'Control', meta: 'Meta', cmd: 'Meta', shift: 'Shift', alt: 'Alt', option: 'Alt' };
  return String(text ?? '')
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => names[p.toLowerCase()] ?? (p.length === 1 ? p.toUpperCase() : p))
    .join('+');
}

/** Keys of recently chosen commands with `key` put first, without repeats, at most `max`. */
export function pushRecent(list: readonly string[] | null | undefined, key: string, max = 5): string[] {
  return [key, ...(list ?? []).filter((k) => k !== key)].slice(0, Math.max(0, max));
}

/** Reads the recent keys stored under `storageKey` (localStorage); [] when missing, broken or not allowed. */
export function readRecent(storageKey: string | undefined): string[] {
  if (!storageKey || typeof localStorage === 'undefined') return [];
  try {
    const list: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    return Array.isArray(list) ? list.filter((k): k is string => typeof k === 'string') : [];
  } catch {
    return [];
  }
}

/** Stores the recent keys under `storageKey`; a full or blocked storage is ignored. */
export function writeRecent(storageKey: string | undefined, list: readonly string[]): void {
  if (!storageKey || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(list));
  } catch {
    // private mode or full: the list just isn't kept
  }
}

/**
 * Merges the own matches with the extra (server) results under one limit, keeping room for the extra ones:
 * up to half the limit goes to extra results when there are any, the rest to own matches, and free room on
 * either side is used by the other. Extra results with a key already listed (or repeated) are dropped.
 */
export function mergeResults<T extends CommandLike>(own: readonly CommandMatch<T>[], extra: readonly CommandMatch<T>[], limit = 50): CommandMatch<T>[] {
  const max = Math.max(1, limit);
  const seen = new Set(own.map((m) => m.item.key));
  const more: CommandMatch<T>[] = [];
  for (const m of extra) {
    if (seen.has(m.item.key)) continue;
    seen.add(m.item.key);
    more.push(m);
  }
  const reserve = Math.min(more.length, Math.floor(max / 2));
  const ownCount = Math.min(own.length, max - reserve);
  return [...own.slice(0, ownCount), ...more.slice(0, max - ownCount)];
}

/** The keys of a shortcut for display: "mod+shift+p" -> ["Ctrl", "Shift", "P"] (["⌘", "⇧", "P"] on a Mac). */
export function shortcutKeys(text: string, mac = false): string[] {
  const names: Record<string, [string, string]> = {
    mod: ['Ctrl', '⌘'],
    ctrl: ['Ctrl', '⌃'],
    control: ['Ctrl', '⌃'],
    meta: ['Win', '⌘'],
    cmd: ['Win', '⌘'],
    shift: ['Shift', '⇧'],
    alt: ['Alt', '⌥'],
    option: ['Alt', '⌥'],
    enter: ['Enter', '↵'],
    escape: ['Esc', 'Esc'],
    esc: ['Esc', 'Esc'],
    arrowup: ['↑', '↑'],
    arrowdown: ['↓', '↓'],
  };
  return String(text ?? '')
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const n = names[p.toLowerCase()];
      return n ? n[mac ? 1 : 0] : p.length === 1 ? p.toUpperCase() : p;
    });
}

/** Whether this looks like a Mac (for "mod"). */
export function isMacPlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = nav.userAgentData?.platform ?? nav.platform ?? '';
  return /mac|iphone|ipad|ipod/i.test(platform);
}
