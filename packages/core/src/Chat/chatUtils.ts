/*
 * Logic of Chat and Conversations: grouping messages into day blocks and runs of one sender, the day
 * divider label, the short time in a conversation list, searching conversations, and where the unread
 * line goes. No DOM, so it is tested with node:test.
 */
import { dayBucket, toDate } from '../time.ts';
import type { DateInput } from '../time.ts';
import { matchesAccept } from '../Upload/uploadUtils.ts';
import type { PickedFile } from '../Upload/uploadUtils.ts';

/** The fields of a message these helpers read. */
export interface ChatMessageLike {
  key: string | number;
  /** Who wrote it: a name, or { name } */
  author?: string | { name: string } | null;
  /** When it was sent */
  time?: DateInput;
  /** 'system' = a centered note ("Rina joined"), never part of a run */
  type?: string;
}

/** One row of the message list: a day divider, or a message with its place in a run of one sender. */
export type ChatRow<T> =
  | { type: 'day'; key: string; time: DateInput }
  | { type: 'unread'; key: string }
  | {
      type: 'message';
      key: string | number;
      message: T;
      /** First message of a run of one sender (shows the name) */
      first: boolean;
      /** Last message of a run (shows the avatar and the bubble's tail) */
      last: boolean;
    };

/** Name of a message author. */
export const authorName = (author: ChatMessageLike['author']): string => (typeof author === 'string' ? author : (author?.name ?? ''));

const midnight = (d: Date): number => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Same calendar day (local time). */
export function sameDay(a: DateInput, b: DateInput): boolean {
  return midnight(toDate(a)) === midnight(toDate(b));
}

/**
 * The rows of a message list, in message order: a day divider before the first message of each day,
 * an 'unread' line before `unreadFrom` (a message key), and each message marked first / last of its run.
 * A run is messages of one sender on one day with at most `gap` ms between two of them (default 5 minutes).
 * Messages without a valid time never start a day; system messages break runs. Keys are compared as
 * text (1 and '1' are the same message), and day dividers get unique keys even when messages are not in
 * time order.
 */
export function groupMessages<T extends ChatMessageLike>(messages: readonly T[], options: { gap?: number; unreadFrom?: string | number | null } = {}): ChatRow<T>[] {
  const { gap = 5 * 6e4, unreadFrom } = options;
  const rows: ChatRow<T>[] = [];
  let lastDay: number | null = null;
  let prev: T | null = null;
  let prevRow: Extract<ChatRow<T>, { type: 'message' }> | null = null;
  const dayKeys = new Map<number, number>();
  const timeOf = (x: T): number => (x.time == null ? NaN : +toDate(x.time));
  for (const m of messages) {
    let newDay = false;
    const at = timeOf(m);
    if (!Number.isNaN(at)) {
      const day = midnight(new Date(at));
      if (day !== lastDay) {
        const seen = dayKeys.get(day) ?? 0;
        dayKeys.set(day, seen + 1);
        rows.push({ type: 'day', key: seen ? `day-${day}-${seen}` : `day-${day}`, time: day });
        lastDay = day;
        newDay = true;
      }
    }
    const unread = unreadFrom != null && String(m.key) === String(unreadFrom);
    if (unread) rows.push({ type: 'unread', key: 'unread' });
    const system = m.type === 'system';
    const joins =
      !system &&
      !newDay &&
      !unread &&
      prev != null &&
      prev.type !== 'system' &&
      authorName(prev.author) === authorName(m.author) &&
      (Number.isNaN(timeOf(prev)) || Number.isNaN(at) || at - timeOf(prev) <= gap);
    if (joins && prevRow) prevRow.last = false;
    const row = { type: 'message' as const, key: m.key, message: m, first: !joins, last: true };
    rows.push(row);
    prev = m;
    prevRow = row;
  }
  return rows;
}

/** Texts dayLabel / listTime use for the two nearest days. */
export interface ChatDayTexts {
  today: string;
  yesterday: string;
}

/**
 * Text of a day divider: "Today", "Yesterday", the weekday within the last week ("Monday"), else the
 * date ("3 Dec 2026"; the year is left out in the current year).
 */
export function dayLabel(value: DateInput, now: DateInput = new Date(), lang = 'en', texts: ChatDayTexts = { today: 'Today', yesterday: 'Yesterday' }): string {
  const d = toDate(value);
  const bucket = dayBucket(d, now);
  if (bucket === 'today') return texts.today;
  if (bucket === 'yesterday') return texts.yesterday;
  if (bucket === 'week') return d.toLocaleDateString(lang, { weekday: 'long' });
  const sameYear = d.getFullYear() === toDate(now).getFullYear();
  return d.toLocaleDateString(lang, sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Clock time of a message in the language's own form: "9:41 AM" (en), "09.41" (id). */
export const clockTime = (value: DateInput, lang = 'en'): string => toDate(value).toLocaleTimeString(lang, { hour: 'numeric', minute: '2-digit' });

/**
 * Short time in a conversation list: the clock time today, "Yesterday", the short weekday within the
 * last week ("Mon"), else a short date ("3/12/26").
 */
export function listTime(value: DateInput, now: DateInput = new Date(), lang = 'en', texts: ChatDayTexts = { today: 'Today', yesterday: 'Yesterday' }): string {
  const d = toDate(value);
  const bucket = dayBucket(d, now);
  if (bucket === 'today') return clockTime(d, lang);
  if (bucket === 'yesterday') return texts.yesterday;
  if (bucket === 'week') return d.toLocaleDateString(lang, { weekday: 'short' });
  return d.toLocaleDateString(lang, { day: 'numeric', month: 'numeric', year: '2-digit' });
}

/** The fields of a conversation matchConversations searches. */
export interface ConversationLike {
  title?: unknown;
  description?: unknown;
  pinned?: boolean;
}

/**
 * Conversations whose title or description (when they are text) contain every word of `query`,
 * ignoring case; an empty query keeps them all. Order is kept.
 */
export function matchConversations<T extends ConversationLike>(items: readonly T[], query: string): T[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [...items];
  const textOf = (v: unknown): string => (typeof v === 'string' || typeof v === 'number' ? String(v).toLowerCase() : '');
  return items.filter((it) => {
    const text = `${textOf(it.title)} ${textOf(it.description)}`;
    return words.every((w) => text.includes(w));
  });
}

/** Pinned conversations first, the rest after them; order inside each part is kept. */
export function pinnedFirst<T extends ConversationLike>(items: readonly T[]): T[] {
  return [...items.filter((it) => it.pinned), ...items.filter((it) => !it.pinned)];
}

/** A piece of message text: plain text, or a web link. */
export interface TextSegment {
  text: string;
  /** Set when the piece is an http(s) link */
  url?: string;
}

/**
 * Message text split into plain text and http(s) links, so links can be drawn as <a>. A dot, comma,
 * closing bracket or similar at the end of a link stays text ("see https://x.id/a." links "https://x.id/a").
 * Other schemes (javascript:, data:, ...) are never links.
 */
export function linkSegments(text: string): TextSegment[] {
  const out: TextSegment[] = [];
  const re = /\bhttps?:\/\/[^\s<>"']+/gi;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    let url = m[0];
    // trailing punctuation is text; a closing bracket stays when the link opened one ("…/Foo_(bar)")
    for (;;) {
      const end = url[url.length - 1];
      const pair = ({ ')': '(', ']': '[', '}': '{' } as Record<string, string>)[end];
      if ('.,;:!?'.includes(end)) url = url.slice(0, -1);
      else if (pair && url.split(pair).length <= url.split(end).length - 1) url = url.slice(0, -1);
      else break;
    }
    // nothing after the scheme ("https://..." in a sentence): plain text
    if (!/^https?:\/\/[^/?#]/i.test(url)) {
      re.lastIndex = m.index + m[0].length;
      continue;
    }
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    out.push({ text: url, url });
    last = m.index + url.length;
    re.lastIndex = last;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

/** The text a counter shows: the number, or "99+" above `max`. Nothing for 0 or less. */
export function countText(count: number | undefined, max = 99): string {
  if (!count || count <= 0) return '';
  return count > max ? `${max}+` : String(count);
}

/** Why a picked file cannot be sent: 'size' (over maxSize bytes), 'type' (not in accept), or null when it can. */
export function chatFileProblem(file: PickedFile, options: { accept?: string; maxSize?: number } = {}): 'size' | 'type' | null {
  if (!matchesAccept(file, options.accept)) return 'type';
  const { maxSize } = options;
  if (typeof maxSize === 'number' && maxSize >= 0 && (file.size ?? 0) > maxSize) return 'size';
  return null;
}

/** True while any message is still being written (a streamed answer). */
export const anyStreaming = (messages: readonly { streaming?: boolean }[] | null | undefined): boolean => !!messages?.some((m) => m?.streaming);
